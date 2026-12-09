# Jules Wellner Portfolio Migration Plan

## Audit baseline

The repository currently contains a small Next.js 15 static-export site rather than the old HTML-based site or a new Astro project. Existing routes are `/`, `/pottery`, `/tile`, and `/about`. The home page lists 14 photos, the pottery page lists three, and tile and About each use a full-screen image. About includes contact details and an external artist link. Shared navigation links those four routes, and Google Analytics is configured in the shared layout.

There are 19 images in `public/`, from 1998×3440 to 5712×4284 and about 211 KB to 3.1 MB each. Most are JPEGs; `IMG_0229.jpg` and `IMG_0236.jpg` are MPO files despite their `.jpg` extensions. There are no generated responsive derivatives or structured artwork records. The filenames and route usage provide a starting inventory, but image groupings, titles, descriptions, and artwork metadata need review. The repository also contains `gimp-images/s02.xcf`.

At the time this plan was written, the working tree already had uncommitted changes to `README.md` and untracked planning/setup files. Preserve unrelated work and keep legacy files and master assets intact during migration.

## Phase 1: Confirm the content inventory

- [ ] Review all images visually and group views by artwork.
- [ ] Record each piece's category, title, year, medium, dimensions, description, primary image, and ordered detail/angle views.
- [ ] Inspect `IMG_0229.jpg` and `IMG_0236.jpg` and decide how to process their MPO format.
- [ ] Inventory existing URLs and identify any additional legacy URLs beyond the four current routes.
- [ ] Keep original assets and legacy files intact.

## Phase 2: Set up Astro alongside the legacy site

- [ ] Add Astro, strict TypeScript, Tailwind CSS, and `@astrojs/cloudflare`.
- [ ] Define typed artwork and image-view models.
- [ ] Build the existing sections from structured content.
- [ ] Preserve `/`, `/pottery`, `/tile`, and `/about` where possible; document any changed routes and their 301 mappings.
- [ ] Keep the existing site deployable until the replacement is ready.

## Phase 3: Prepare images and the browsing experience

- [ ] Generate versioned 400w, 800w, 1400w, and 2400w responsive derivatives in modern formats, retaining originals as masters.
- [ ] Use responsive `srcset` and `sizes`, explicit image dimensions, and eager loading only for above-the-fold images.
- [ ] Build a mobile feed with one primary image per artwork and clear cues for additional views.
- [ ] Build the perspective viewer for angle browsing and zoom.

## Phase 4: Validate on a Cloudflare preview

- [ ] Build and preview using the Astro Cloudflare adapter and Wrangler.
- [ ] Check every route, image, redirect, and mobile interaction on the preview URL.
- [ ] Confirm HTML stays fresh and versioned assets receive long-lived cache headers.
- [ ] Compare the preview with the existing site before cutover.

## Phase 5: Cut over and retain a rollback path

- [ ] After preview approval, configure `juleswellner.com` for Cloudflare.
- [ ] Apply the redirect map for legacy paths and bookmarks.
- [ ] Keep the old GitHub Pages deployment and original assets available until the production deployment is confirmed.

## Decisions and progress log

Record decisions, completed work, and blockers here as the phases proceed.

- **Phase 1:** Not started; content grouping and artwork metadata still need review.
- **Phase 2:** Initial Astro implementation complete for `/`, `/pottery`, `/tile`, and `/about`. Next.js source is retained in `app/` as a reference. The Astro build is configured for Cloudflare Workers, and a repeatable preview deployment script is available.
- **Phase 3:** Not started.
- **Phase 4:** Preview Worker deployed and the four routes plus representative images returned HTTP 200. The shared navigation now uses an accessible hamburger menu; the updated homepage markup is live on the preview. Visual/mobile review remains.
- **Phase 5:** Not started.
