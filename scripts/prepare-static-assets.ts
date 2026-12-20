import { viewIdFromSource } from './view-id';
import sharp from 'sharp';
import path from 'node:path';
import heroes from '../src/generated/heroes.json';
import { socialImage } from '../src/data/artwork-types';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { artworkManifest } from '../src/generated/artwork-manifest';

const output = 'dist/client';
const site = 'https://juleswellner.com';

// Public photos on GitHub Pages (adb1787). The two hero URLs still exist.
// Keep the original case in the public URL. View IDs normalize punctuation and case.
const legacyPhotos = [
  'DSC09367.JPG',
  'DSC09368.JPG',
  'DSC09382.JPG',
  'DSC09392.JPG',
  'DSC09416.JPG',
  'DSC09424.JPG',
  'IMG_0020.jpg',
  'IMG_00256.jpg',
  'IMG_0222.jpg',
  'IMG_0226.jpg',
  'IMG_0229.jpg',
  'IMG_0236.jpg',
  'IMG_8012.jpg',
  'IMG_8025.jpg',
  'IMG_8032.jpg',
  'IMG_80862.jpg',
  'IMG_8090.jpg',
  'IMG_8306.jpg',
  'IMG_8309.jpg',
  'IMG_8310.jpg',
  'jackalope.jpg',
];

async function prepareStaticAssets() {
  const views = artworkManifest.flatMap(piece => piece.views);
  const redirects = legacyPhotos.map(filename => {
    const id = viewIdFromSource(filename);
    const matches = views.filter(view => view.id === id);
    if (matches.length !== 1) throw new Error(`Check legacy mapping for ${filename}: found ${matches.length} views`);
    const jpeg = matches[0].variants.jpeg.at(-1);
    if (!jpeg) throw new Error(`Missing JPEG for ${filename}`);
    return `/${filename} ${jpeg.src} 301`;
  });
  for (const route of ['about', 'pottery', 'tile']) {
    redirects.push(`/${route} /${route}/ 301`);
  }
  await writeFile(`${output}/_redirects`, redirects.join('\n') + '\n');

  // Preserve the entire silhouette, including tall and narrow sculptures.
  const cards = [...views, ...Object.values(heroes)];
  for (const view of cards) {
    const destination = output + socialImage(view);
    const source = destination.replace('/social/', '/generated/artwork/');
    await mkdir(path.dirname(destination), { recursive: true });
    await sharp(source)
      .resize(1200, 630, { fit: 'contain', background: 'black' })
      .keepExif()
      .jpeg({ quality: 86 })
      .toFile(destination);
  }

  const pages = (await readdir(output, { recursive: true }))
    .filter(file => file === 'index.html' || file.endsWith('/index.html'))
    // Include the artwork in search once, regardless of its number of angles.
    .filter(file => !file.startsWith('analytics-') && file.split('/').length <= 3)
    .sort()
    .map(file => `  <url><loc>${site}/${file.slice(0, -'index.html'.length)}</loc></url>`);
  await writeFile(`${output}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.join('\n')}
</urlset>
`);
  await writeFile(`${output}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
}

void prepareStaticAssets();
