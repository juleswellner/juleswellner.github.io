import { createHash } from 'node:crypto';
import { copyFile, readdir, readFile, rm, stat, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import convertHeic from 'heic-convert';
import { parse as parseExif } from 'exifr';
import sharp, { type OutputInfo, type Sharp } from 'sharp';
import type {
  ArtworkCategory,
  ArtworkDimensions,
  ArtworkImageFormat,
  ArtworkImageSource,
  ArtworkPiece,
  ArtworkSourceRecord,
  ArtworkSourceView,
  ArtworkView,
} from '../src/data/artwork-types';

const projectRoot = process.cwd();
const sourceRoot = path.join(projectRoot, 'artwork-source');
const generatedPublicRoot = path.join(projectRoot, 'public', 'generated', 'artwork');
const generatedDataDirectory = path.join(projectRoot, 'src', 'generated');
const generatedManifestPath = path.join(generatedDataDirectory, 'artwork-manifest.ts');
const generatedCachePath = path.join(generatedDataDirectory, 'artwork-media-cache.json');
const transformationVersion = 'v2-copyright-metadata';
const copyrightNotice = 'Copyright © 2026 Jules Wellner';
const targetWidths = [400, 800, 1400, 2400];
const outputFormats: ArtworkImageFormat[] = ['avif', 'webp', 'jpeg'];
const acceptedSourceExtensions = new Set([
  '.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif', '.tif', '.tiff',
]);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const categoryNames = new Set<ArtworkCategory>(['sculpture', 'studies', 'pottery', 'tile']);

interface SourceArtwork {
  record: ArtworkSourceRecord;
  category: ArtworkCategory;
  directory: string;
  metadataPath: string;
}

interface CachedArtworkView {
  sourceHash: string;
  transformationVersion: string;
  view: ArtworkView;
}

type ArtworkMediaCache = Record<string, CachedArtworkView>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(value: unknown, field: string, filePath: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${filePath}: "${field}" must be a non-empty string.`);
  }
  return value.trim();
}

function parseArtworkRecord(value: unknown, filePath: string): ArtworkSourceRecord {
  if (!isRecord(value)) throw new Error(`${filePath}: artwork metadata must be an object.`);
  if ('slug' in value) {
    throw new Error(`${filePath}: remove the "slug" property; the piece directory name is the slug.`);
  }
  if ('views' in value) {
    throw new Error(`${filePath}: remove the "views" array; images are discovered beside artwork.json.`);
  }
  if ('order' in value) {
    throw new Error(`${filePath}: remove the "order" property; artworks are ordered by date.`);
  }
  if ('category' in value) {
    throw new Error(`${filePath}: remove the "category" property; it is derived from the parent directory.`);
  }

  const slug = path.basename(path.dirname(filePath));
  if (!slugPattern.test(slug)) throw new Error(`${filePath}: invalid artwork slug "${slug}".`);

  const category = path.basename(path.dirname(path.dirname(filePath)));
  if (!categoryNames.has(category as ArtworkCategory)) {
    throw new Error(`${filePath}: unsupported artwork category "${category}".`);
  }

  const published = value.published;
  if (published !== undefined && typeof published !== 'boolean') {
    throw new Error(`${filePath}: "published" must be a boolean when provided.`);
  }

  const title = value.title === undefined ? undefined : requireString(value.title, 'title', filePath);
  const description = value.description === undefined
    ? undefined
    : requireString(value.description, 'description', filePath);
  const date = value.date;
  if (date !== undefined) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error(`${filePath}: "date" must use YYYY-MM-DD format when provided.`);
    }
    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.valueOf()) || parsedDate.toISOString().slice(0, 10) !== date) {
      throw new Error(`${filePath}: "date" must be a valid calendar date.`);
    }
  }
  const medium = value.medium === undefined ? undefined : requireString(value.medium, 'medium', filePath);

  let dimensions: ArtworkDimensions | undefined;
  const rawDimensions = value.dimensions;
  if (rawDimensions !== undefined) {
    if (!isRecord(rawDimensions)) throw new Error(`${filePath}: "dimensions" must be an object.`);
    const parsedDimensions: ArtworkDimensions = {};
    for (const dimension of ['width', 'height', 'depth'] as const) {
      const dimensionValue = rawDimensions[dimension];
      if (dimensionValue !== undefined && (typeof dimensionValue !== 'number' || dimensionValue <= 0)) {
        throw new Error(`${filePath}: dimensions.${dimension} must be positive when provided.`);
      }
      if (typeof dimensionValue === 'number') parsedDimensions[dimension] = dimensionValue;
    }
    if (rawDimensions.unit !== undefined && typeof rawDimensions.unit !== 'string') {
      throw new Error(`${filePath}: dimensions.unit must be a string when provided.`);
    }
    if (typeof rawDimensions.unit === 'string') parsedDimensions.unit = rawDimensions.unit;
    dimensions = parsedDimensions;
  }

  const primaryView = requireString(value.primaryView, 'primaryView', filePath);
  if (primaryView.includes('/') || primaryView.includes('\\') || !acceptedSourceExtensions.has(path.extname(primaryView).toLowerCase())) {
    throw new Error(`${filePath}: "primaryView" must be an image filename in the piece folder.`);
  }

  return {
    slug,
    primaryView,
    views: [],
    ...(published === undefined ? {} : { published }),
    ...(title === undefined ? {} : { title }),
    ...(description === undefined ? {} : { description }),
    ...(date === undefined ? {} : { date }),
    ...(medium === undefined ? {} : { medium }),
    ...(dimensions === undefined ? {} : { dimensions }),
  };
}

interface PieceDirectory {
  directory: string;
  hasMetadata: boolean;
  sources: string[];
}

async function findPieces(directory: string): Promise<PieceDirectory[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.filter(entry => entry.isDirectory())
    .map(entry => findPieces(path.join(directory, entry.name))));
  const pieces = nested.flat();
  const hasMetadata = entries.some(entry => entry.isFile() && entry.name === 'artwork.json');
  const sources = entries
    .filter(entry => entry.isFile() && acceptedSourceExtensions.has(path.extname(entry.name).toLowerCase()))
    .map(entry => entry.name)
    .sort((left, right) => left.localeCompare(right, 'en', { numeric: true, sensitivity: 'base' }) || left.localeCompare(right));
  const parts = path.relative(sourceRoot, directory).split(path.sep);
  if (hasMetadata || (sources.length && parts.length === 2 && categoryNames.has(parts[0] as ArtworkCategory))) {
    pieces.push({ directory, hasMetadata, sources });
  }
  return pieces;
}

async function findSourceImages(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const matches = await Promise.all(entries.map(async (entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return findSourceImages(entryPath);
    return entry.isFile() && acceptedSourceExtensions.has(path.extname(entry.name).toLowerCase())
      ? [entryPath]
      : [];
  }));
  return matches.flat();
}

function viewIdFromSource(source: string): string {
  return path.basename(source)
    .toLowerCase()
    .replace(/\./g, '-')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function dateFromImage(sourcePath: string): Promise<string | undefined> {
  try {
    const metadata: unknown = await parseExif(sourcePath, {
      pick: ['DateTimeOriginal', 'CreateDate', 'ModifyDate'],
      reviveValues: false,
    });
    if (!isRecord(metadata)) return undefined;

    for (const tag of ['DateTimeOriginal', 'CreateDate', 'ModifyDate']) {
      const value = metadata[tag];
      if (typeof value !== 'string') continue;
      const match = /^(\d{4}):(\d{2}):(\d{2})(?:\s|$)/.exec(value.trim());
      if (match === null) continue;

      const date = `${match[1]}-${match[2]}-${match[3]}`;
      const parsed = new Date(`${date}T00:00:00.000Z`);
      if (!Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date) {
        return date;
      }
    }
  } catch {
    // Images without readable EXIF dates can still be used; the date stays optional.
  }

  return undefined;
}

async function imageInputForSharp(sourcePath: string, detectedFormat?: string): Promise<string | Buffer> {
  if (detectedFormat !== 'heif') return sourcePath;

  const input = await readFile(sourcePath);
  const decoded = await convertHeic({ buffer: input, format: 'JPEG', quality: 1 });
  return Buffer.from(decoded);
}

async function loadSourceArtworks(persistMetadata = false): Promise<SourceArtwork[]> {
  const pieces = await findPieces(sourceRoot);
  if (!pieces.length) throw new Error(`No artwork found under ${sourceRoot}.`);
  const updates: Array<() => Promise<void>> = [];

  const artworks = await Promise.all(pieces.map(async ({ directory, hasMetadata, sources }) => {
    const metadataPath = path.join(directory, 'artwork.json');
    const name = path.basename(directory).replaceAll('-', ' ');
    const raw: unknown = hasMetadata
      ? JSON.parse(await readFile(metadataPath, 'utf8'))
      : { title: name.charAt(0).toUpperCase() + name.slice(1), primaryView: sources[0] };
    const record = parseArtworkRecord(raw, metadataPath);
    const relativeDirectory = path.relative(sourceRoot, directory).split(path.sep).join('/');
    const category = path.basename(path.dirname(directory));
    const expectedDirectory = `${category}/${record.slug}`;
    if (relativeDirectory !== expectedDirectory) {
      throw new Error(`${metadataPath}: directory must be ${expectedDirectory}.`);
    }

    if (!sources.length) throw new Error(`${metadataPath}: no image files found beside artwork.json.`);
    const primarySource = record.primaryView;
    if (!sources.includes(primarySource)) {
      throw new Error(`${metadataPath}: primaryView file not found beside artwork.json: ${record.primaryView}.`);
    }
    const orderedSources = [primarySource, ...sources.filter((source) => source !== primarySource)];
    let date = record.date;
    if (date === undefined) {
      for (const source of orderedSources) {
        date = await dateFromImage(path.resolve(directory, source));
        if (date !== undefined) break;
      }
    }
    if (persistMetadata && isRecord(raw) && (!hasMetadata || (record.date === undefined && date !== undefined))) {
      const json = JSON.stringify({ ...raw, date }, null, 2) + '\n';
      updates.push(() => writeFile(metadataPath, json, { flag: hasMetadata ? 'w' : 'wx' }));
    }
    const views: ArtworkSourceView[] = orderedSources.map((source) => ({
      id: viewIdFromSource(source),
      source,
      alt: source === primarySource ? record.description ?? '' : '',
    }));
    const viewIds = new Set(views.map((view) => view.id));
    if (viewIds.size !== views.length) throw new Error(`${metadataPath}: image filenames produce duplicate view ids.`);

    return {
      record: { ...record, ...(date === undefined ? {} : { date }), views },
      category: category as ArtworkCategory,
      directory,
      metadataPath,
    };
  }));

  const ids = new Set<string>();
  const titles = new Map<string, string>();
  for (const artwork of artworks) {
    const identity = `${artwork.category}/${artwork.record.slug}`;
    if (ids.has(identity)) throw new Error(`Duplicate artwork record: ${identity}.`);
    ids.add(identity);

    // Match the gallery's displayed title when metadata omits it.
    const title = artwork.record.title ?? artwork.record.slug.replaceAll('-', ' ');
    const key = title.trim().normalize('NFC').toLowerCase();
    const previous = titles.get(key);
    if (previous !== undefined) {
      throw new Error(`Duplicate artwork title "${title}" (case-insensitive): ${previous} and ${artwork.metadataPath}.`);
    }
    titles.set(key, artwork.metadataPath);
  }

  for (const artwork of artworks) {
    for (const view of artwork.record.views) {
      const sourcePath = path.resolve(artwork.directory, view.source);
      const relativeSource = path.relative(artwork.directory, sourcePath);
      if (relativeSource.startsWith('..') || path.isAbsolute(relativeSource)) {
        throw new Error(`${artwork.metadataPath}: source path escapes the artwork folder: ${view.source}.`);
      }
      if (!acceptedSourceExtensions.has(path.extname(sourcePath).toLowerCase())) {
        throw new Error(`${artwork.metadataPath}: unsupported image extension: ${view.source}.`);
      }
      const sourceStat = await stat(sourcePath).catch(() => undefined);
      if (!sourceStat?.isFile()) throw new Error(`${artwork.metadataPath}: source file not found: ${view.source}.`);
    }
  }

  // Only persist defaults once all pieces pass validation, including title uniqueness.
  await Promise.all(updates.map(write => write()));
  return artworks.sort((left, right) => {
    const categoryOrder = left.category.localeCompare(right.category);
    if (categoryOrder !== 0) return categoryOrder;
    const leftDate = left.record.date;
    const rightDate = right.record.date;
    if (leftDate !== undefined && rightDate !== undefined) {
      const dateOrder = rightDate.localeCompare(leftDate);
      if (dateOrder !== 0) return dateOrder;
    } else if (leftDate !== undefined) {
      return -1;
    } else if (rightDate !== undefined) {
      return 1;
    }
    return left.record.slug.localeCompare(right.record.slug);
  });
}

async function encodeImage(
  imageInput: string | Buffer,
  width: number,
  format: ArtworkImageFormat,
): Promise<{ data: Buffer; info: OutputInfo }> {
  let pipeline: Sharp = sharp(imageInput)
    .rotate()
    .resize({ width, withoutEnlargement: true })
    // Set only the portfolio credit; do not copy source EXIF, GPS, IPTC, or XMP metadata.
    .withExif({
      IFD0: {
        Artist: 'Jules Wellner',
        Copyright: copyrightNotice,
      },
    });

  if (format === 'avif') pipeline = pipeline.avif({ quality: 52, effort: 5 });
  else if (format === 'webp') pipeline = pipeline.webp({ quality: 78 });
  else pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true });

  return pipeline.toBuffer({ resolveWithObject: true });
}

function viewCacheKey(category: ArtworkCategory, artwork: ArtworkSourceRecord, view: ArtworkSourceView): string {
  return `${category}/${artwork.slug}/${view.id}`;
}

function localPathFromGeneratedUrl(url: string): string | undefined {
  const prefix = '/generated/artwork/';
  if (!url.startsWith(prefix)) return undefined;
  const relativeUrl = url.slice(1);
  const localPath = path.resolve(projectRoot, 'public', relativeUrl);
  const relativePath = path.relative(generatedPublicRoot, localPath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) return undefined;
  return localPath;
}

async function cachedViewIsUsable(cacheEntry: CachedArtworkView, sourceHash: string): Promise<boolean> {
  if (cacheEntry.sourceHash !== sourceHash || cacheEntry.transformationVersion !== transformationVersion) {
    return false;
  }

  const view = cacheEntry.view;
  if (view.width <= 0 || view.height <= 0 || view.variants.jpeg.length === 0) return false;
  for (const format of outputFormats) {
    if (view.variants[format].length === 0) return false;
    for (const image of view.variants[format]) {
      const imagePath = localPathFromGeneratedUrl(image.src);
      if (imagePath === undefined || !(await stat(imagePath).then(() => true).catch(() => false))) {
        return false;
      }
    }
  }
  return true;
}

async function readMediaCache(): Promise<ArtworkMediaCache> {
  try {
    const cache: unknown = JSON.parse(await readFile(generatedCachePath, 'utf8'));
    return isRecord(cache) ? cache as ArtworkMediaCache : {};
  } catch {
    return {};
  }
}

async function generateView(
  source: ArtworkSourceView,
  outputDirectory: string,
  artworkDirectory: string,
  sourceHash: string,
  cached: CachedArtworkView | undefined,
): Promise<CachedArtworkView> {
  const sourcePath = path.resolve(artworkDirectory, source.source);
  if (cached !== undefined && await cachedViewIsUsable(cached, sourceHash)) {
    return {
      ...cached,
      view: { ...cached.view, id: source.id, alt: source.alt },
    };
  }

  const metadata = await sharp(sourcePath).metadata();
  if (metadata.width === undefined || metadata.height === undefined) {
    throw new Error(`Could not read image dimensions from ${sourcePath}.`);
  }

  const swapsAxes = metadata.orientation !== undefined && [5, 6, 7, 8].includes(metadata.orientation);
  const width = swapsAxes ? metadata.height : metadata.width;
  const height = swapsAxes ? metadata.width : metadata.height;
  const imageInput = await imageInputForSharp(sourcePath, metadata.format);
  const widths = targetWidths.filter((targetWidth) => targetWidth <= width);
  if (widths.length === 0) widths.push(width);

  const variants: ArtworkView['variants'] = { avif: [], webp: [], jpeg: [] };
  for (const format of outputFormats) {
    for (const targetWidth of widths) {
      const { data, info } = await encodeImage(imageInput, targetWidth, format);
      const fingerprint = createHash('sha256').update(data).digest('hex').slice(0, 10);
      const extension = format === 'jpeg' ? 'jpg' : format;
      const filename = `${source.id}-${info.width}-${fingerprint}.${extension}`;
      const outputPath = path.join(outputDirectory, filename);
      await mkdir(outputDirectory, { recursive: true });
      await writeFile(outputPath, data);

      const publicPath = path.relative(path.join(projectRoot, 'public'), outputPath)
        .split(path.sep)
        .join('/');
      const imageSource: ArtworkImageSource = { src: `/${publicPath}`, width: info.width };
      variants[format].push(imageSource);
    }
  }

  const jpegFallback = variants.jpeg.find((variant) => variant.width >= 800) ?? variants.jpeg.at(-1);
  if (jpegFallback === undefined) throw new Error(`No JPEG fallback generated for ${sourcePath}.`);

  return {
    sourceHash,
    transformationVersion,
    view: {
      id: source.id,
      alt: source.alt,
      width,
      height,
      fallbackSrc: jpegFallback.src,
      variants,
    },
  };
}

async function buildManifest(
  artworks: SourceArtwork[],
  previousCache: ArtworkMediaCache,
): Promise<{ manifest: ArtworkPiece[]; cache: ArtworkMediaCache }> {
  const publishedArtworks = artworks.filter(({ record }) => record.published !== false);
  const manifest: ArtworkPiece[] = [];
  const cache: ArtworkMediaCache = {};
  for (const { record, category, directory } of publishedArtworks) {
    const views: ArtworkView[] = [];
    for (const view of record.views) {
      const key = viewCacheKey(category, record, view);
      const sourcePath = path.resolve(directory, view.source);
      const sourceHash = createHash('sha256').update(await readFile(sourcePath)).digest('hex');
      const cachedBySource = Object.values(previousCache).find((entry) =>
        entry.sourceHash === sourceHash && entry.transformationVersion === transformationVersion);
      const cached = previousCache[key]?.sourceHash === sourceHash ? previousCache[key] : cachedBySource;
      const generated = await generateView(
        view,
        path.join(generatedPublicRoot, category, record.slug),
        directory,
        sourceHash,
        cached,
      );
      cache[key] = generated;
      views.push(generated.view);
    }
    manifest.push({
      slug: record.slug,
      category,
      primaryView: record.primaryView,
      views,
      ...(record.title === undefined ? {} : { title: record.title }),
      ...(record.description === undefined ? {} : { description: record.description }),
      ...(record.date === undefined ? {} : { date: record.date }),
      ...(record.medium === undefined ? {} : { medium: record.medium }),
      ...(record.dimensions === undefined ? {} : { dimensions: record.dimensions }),
    });
  }

  return { manifest, cache };
}

async function removeStaleGeneratedFiles(views: ArtworkView[]): Promise<void> {
  const expectedUrls = new Set<string>();
  for (const view of views) {
    for (const format of outputFormats) {
      for (const image of view.variants[format]) expectedUrls.add(image.src);
    }
  }

  const generatedFiles = await findSourceImages(generatedPublicRoot).catch(() => []);
  await Promise.all(generatedFiles.map(async (generatedPath) => {
    const publicUrl = `/${path.relative(path.join(projectRoot, 'public'), generatedPath).split(path.sep).join('/')}`;
    if (!expectedUrls.has(publicUrl)) await rm(generatedPath, { force: true });
  }));
}

async function seedCacheFromCurrentManifest(artworks: SourceArtwork[]): Promise<void> {
  const moduleText = await readFile(generatedManifestPath, 'utf8');
  const marker = 'export const artworkManifest: ArtworkPiece[] = ';
  const start = moduleText.indexOf(marker) + marker.length;
  const end = moduleText.lastIndexOf(';');
  if (start < marker.length || end <= start) {
    throw new Error('Could not read the existing generated artwork manifest to seed the image cache.');
  }
  const rawManifest: unknown = JSON.parse(moduleText.slice(start, end));
  if (!Array.isArray(rawManifest)) throw new Error('The existing generated artwork manifest is invalid.');
  const existingManifest = rawManifest as ArtworkPiece[];
  const cache: ArtworkMediaCache = {};

  for (const { record, category, directory } of artworks) {
    if (record.published === false) continue;
    const generatedArtwork = existingManifest.find((entry) =>
      entry.category === category && entry.slug === record.slug);
    if (generatedArtwork === undefined) {
      throw new Error(`No generated images found for ${category}/${record.slug}; run the full image build.`);
    }

    for (const view of record.views) {
      const generatedView = generatedArtwork.views.find((entry) => entry.id === view.id);
      if (generatedView === undefined) throw new Error(`No generated image found for ${record.slug}/${view.id}.`);
      const sourcePath = path.resolve(directory, view.source);
      const sourceHash = createHash('sha256').update(await readFile(sourcePath)).digest('hex');
      const cacheEntry = { sourceHash, transformationVersion, view: generatedView };
      if (!(await cachedViewIsUsable(cacheEntry, sourceHash))) {
        throw new Error(`Generated files are incomplete for ${record.slug}/${view.id}.`);
      }
      cache[viewCacheKey(category, record, view)] = cacheEntry;
    }
  }

  await mkdir(generatedDataDirectory, { recursive: true });
  await writeFile(generatedCachePath, JSON.stringify(cache, null, 2), 'utf8');
  console.log(`Cached ${Object.keys(cache).length} existing artwork views for reuse on future builds.`);
}

async function run(): Promise<void> {
  const command = process.argv[2];
  if (command !== 'validate' && command !== 'build' && command !== 'cache') {
    throw new Error('Usage: tsx scripts/build-artwork-media.ts <validate|build|cache>');
  }

  const artworks = await loadSourceArtworks(command === 'build');
  const sourceViewCount = artworks.reduce((sum, artwork) => sum + artwork.record.views.length, 0);
  console.log(`Validated ${artworks.length} artwork records and ${sourceViewCount} source views.`);
  if (command === 'validate') return;
  if (command === 'cache') return seedCacheFromCurrentManifest(artworks);

  await mkdir(generatedDataDirectory, { recursive: true });
  // Let Vite fingerprint the CSS font URLs while preserving the original public paths.
  for (const font of ['GeistVF.woff', 'GeistMonoVF.woff']) {
    await copyFile(path.join(projectRoot, 'public', 'fonts', font), path.join(generatedDataDirectory, font));
  }
  const previousCache = await readMediaCache();
  const { manifest, cache } = await buildManifest(artworks, previousCache);
  const heroes: Record<string, ArtworkView> = {};
  const publicDir = path.join(projectRoot, 'public');
  for (const source of [
    { id: 'about', source: 'jules-portrait.jpg', alt: 'Jules Wellner' },
    { id: 'tile', source: 'IMG_8314.jpg', alt: 'Tile installation' },
  ]) {
    const key = `heroes/${source.id}`;
    const hash = createHash('sha256').update(await readFile(path.join(publicDir, source.source))).digest('hex');
    cache[key] = await generateView(
      source, path.join(generatedPublicRoot, 'heroes'), publicDir, hash, previousCache[key],
    );
    heroes[source.id] = cache[key].view;
  }
  await writeFile(path.join(generatedDataDirectory, 'heroes.json'), JSON.stringify(heroes, null, 2));
  const generatedModule = [
    "import type { ArtworkPiece } from '../data/artwork-types';",
    '',
    `export const artworkManifest: ArtworkPiece[] = ${JSON.stringify(manifest, null, 2)};`,
    '',
  ].join('\n');
  await writeFile(generatedManifestPath, generatedModule, 'utf8');
  await writeFile(generatedCachePath, JSON.stringify(cache, null, 2), 'utf8');
  await removeStaleGeneratedFiles([...manifest.flatMap((piece) => piece.views), ...Object.values(heroes)]);

  const generatedViewCount = manifest.reduce((sum, artwork) => sum + artwork.views.length, 0);
  const reusedCount = Object.keys(previousCache).filter((key) => key in cache).length;
  console.log(`Prepared responsive sources for ${manifest.length} published artworks and ${generatedViewCount} views; reused ${reusedCount} cached views.`);
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
