# Jules Wellner portfolio

The site is built with Astro, strict TypeScript, Tailwind CSS, and the Cloudflare adapter. Astro pages live in `src/pages/`.

## Artwork photos

Full-resolution artwork photos live beside each piece's `artwork.json` in `artwork-source/<category>/<piece-slug>/`. The originals are not under `public/` and are not sent to the browser. The generator creates versioned AVIF, WebP, and JPEG delivery images under `public/generated/artwork/`, plus a typed manifest under `src/generated/`. Both generated directories are ignored by Git; the original photos and metadata are tracked.

To add a piece, create a folder such as `artwork-source/sculpture/my-piece/`, place its original photos directly in that folder, and run the build. If `artwork.json` is missing, the build creates it automatically. The folder name becomes a sentence-case title (`mask` → `Mask`, `my-piece` → `My piece`), the first photo in natural filename order becomes the primary view, and the date comes from photo metadata when available. Validation checks the same defaults without writing files. New pieces are published by default.

To choose your own primary photo, title or date, supply or edit `artwork.json`:

```json
{
  "title": "Optional title",
  "date": "2025-01-01",
  "description": "Optional description.",
  "primaryView": "front.jpg"
}
```

The piece directory name is its slug, and the parent directory supplies its category; do not add `slug`, `category`, or `order` properties. Pieces are displayed in reverse chronological order by `date`; ties sort by slug, and pieces without an EXIF date appear last. Omit `title`, `date`, and `description` when they are unknown. The optional `date` uses `YYYY-MM-DD` format; only its year appears beside the title in the gallery caption. If `date` is omitted, the build reads `DateTimeOriginal`, `CreateDate`, or `ModifyDate` from the primary image's EXIF metadata, then checks other views in order if needed, and writes the inferred date into `artwork.json`. Existing dates are preserved. `primaryView` names the primary image file beside `artwork.json`. The build discovers all images in the piece folder, puts the primary image first, and sorts the remaining views by filename. JPEG, PNG, WebP, AVIF, and TIFF originals are processed by Sharp; HEIC/HEIF originals are decoded with `heic-convert` before generating the same delivery formats. Derived files include the portfolio copyright metadata but do not copy source GPS/location metadata. The description supplies the primary image's alt text; other views use empty alt text. Set the piece to `"published": false` to retain its images without generating or displaying them. Run `npm run artwork:validate` to check metadata and source files; `npm run dev` and `npm run build` prepare the generated image files automatically. The build uses 400w, 800w, 1400w, and 2400w targets without enlarging smaller originals.

## Local development

```sh
npm install
npm run dev
```

Build and run the Cloudflare Worker locally:

```sh
npm run build
npm run preview
```

## Cloudflare preview deployment

After authenticating Wrangler with `npx wrangler login`, publish the current Astro build to the separate preview Worker:

```sh
npm run deploy:preview
```

The preview is served at `https://juleswellner-astro-preview.pierre-312.workers.dev`. It is publicly reachable and does not use the production domain.


## Production

Follow [the cutover runbook](PRODUCTION_CUTOVER.md) before publishing.
`npm run deploy:production` targets only `juleswellner-production`. This
command becomes a live release once the domain is attached. Git pushes do
not publish the Astro build. Use `npm run build` to include the postbuild
legacy redirects and sitemap in the release directory.

## Sharing

A feed button shares the work at `/<category>/<slug>/`. The PhotoSwipe toolbar
shares the current angle at `/<category>/<slug>/<view-id>/`. Keep the source
filename and artwork folder stable to preserve those links. Changing the
order of photographs does not affect their IDs. Old `?artwork=slug` feed
links still work. Each shared URL opens PhotoSwipe and includes a link back
to the corresponding feed after closing the viewer.

Use `npm run build` to produce the 1200 × 630 JPEG cards in `dist/client/social`.
The preview command builds share metadata for the preview hostname. Production
builds default to juleswellner.com. Native link and file sharing depend on the
device's installed apps. No social network scripts load on the portfolio.
