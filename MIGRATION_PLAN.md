# Jules Wellner Portfolio Migration Plan

## Current status

**The Astro rebuild and Next.js cleanup are complete for the preview.** The preview was reviewed and approved by Jules on 2026-12-16. Package scripts and dependencies use Astro, TypeScript, Tailwind CSS, and `@astrojs/cloudflare`; no Next.js source, configuration, generated build output, or dependencies remain in the working tree. Original artwork images remain intact. The broader portfolio migration is still in progress: artwork cataloging, responsive image derivatives, the mobile feed and perspective viewer, and production cutover have not been completed.

Preview: <https://juleswellner-astro-preview.pierre-312.workers.dev/>

## Audit baseline

At the start of the audit, the repository contained a small Next.js 15 static-export site rather than the old HTML-based site or a new Astro project. Its routes were `/`, `/pottery`, `/tile`, and `/about`. The home page listed 14 photos, the pottery page listed three, and tile and About each used a full-screen image. About included contact details and an external artist link. Shared navigation linked those four routes, and Google Analytics was configured in the shared layout.

There are 19 images in `public/`, from 1998×3440 to 5712×4284 and about 211 KB to 3.1 MB each. Most are JPEGs; `IMG_0229.jpg` and `IMG_0236.jpg` are MPO files despite their `.jpg` extensions. There are no generated responsive derivatives or structured artwork records. The filenames and route usage provide a starting inventory, but image groupings, titles, descriptions, and artwork metadata need review. The repository also contains `gimp-images/s02.xcf`.

The Next.js-only app source, component, configuration, and generated build files were removed at the user's request after the Astro preview was approved. No Next.js files were retained. The original artwork masters remain intact. The Astro implementation lives in `src/`.

## Phase 1: Confirm the content inventory

- [ ] Review all images visually and group views by artwork.
- [ ] Record each piece's category, title, year, medium, dimensions, description, primary image, and ordered detail/angle views.
- [ ] Inspect `IMG_0229.jpg` and `IMG_0236.jpg` and decide how to process their MPO format.
- [x] Inventory the four routes present in the repository: `/`, `/pottery`, `/tile`, and `/about`.
- [ ] Check for legacy URLs beyond those present in the repository and map them before production cutover.
- [x] Preserve original artwork master assets.

## Phase 2: Replace the Next.js app with Astro

- [x] Add Astro, strict TypeScript, Tailwind CSS, and `@astrojs/cloudflare`.
- [ ] Define typed artwork and image-view models.
- [x] Rebuild the existing four sections in Astro with the current content and visual treatment.
- [x] Remove the unused Next.js source, configuration, and framework dependencies after the Astro preview was approved.
- [x] Preserve the `/`, `/pottery`, `/tile`, and `/about` routes. The latter three normalize to trailing-slash URLs in Astro.
- [x] Keep the existing production site unchanged while the Astro replacement was prepared and previewed.

## Phase 3: Prepare images and the browsing experience

- [ ] Generate versioned 400w, 800w, 1400w, and 2400w responsive derivatives in modern formats, retaining originals as masters.
- [ ] Use responsive `srcset` and `sizes` with modern image formats.
- [x] Add explicit dimensions and prioritize above-the-fold images; lazy-load later gallery images.
- [ ] Build a mobile feed with one primary image per artwork and clear cues for additional views.
- [ ] Build the perspective viewer for angle browsing and zoom.

## Phase 4: Validate on a Cloudflare preview

- [x] Build and deploy the preview using the Astro Cloudflare adapter and Wrangler.
- [x] Check all four routes and representative image assets on the preview URL.
- [ ] Check every image, legacy redirect, and mobile interaction on the preview URL.
- [ ] Confirm HTML stays fresh and versioned assets receive long-lived cache headers. The build currently sets immutable caching for hashed `/_astro/*` assets; HTML freshness still needs explicit review.
- [x] Review the preview against the requested existing-site look; Jules confirmed the preview looks good on 2026-12-16.

## Phase 5: Cut over and retain a rollback path

- [ ] After preview approval, configure `juleswellner.com` for Cloudflare.
- [ ] Apply the redirect map for legacy paths and bookmarks.
- [ ] Keep the old GitHub Pages deployment and original assets available until the production deployment is confirmed.

## Decisions and progress log

Record decisions, completed work, and blockers here as the phases proceed.

- **Phase 1:** Repository and route baseline recorded; image grouping, metadata, MPO handling, and any external legacy URL discovery remain.
- **Phase 2:** Astro framework migration and current-page rebuild complete for the preview. Full typed artwork records remain.
- **Phase 3:** Partial. Current pages include image dimensions and loading priorities; image derivatives, responsive sources, the one-image-per-piece feed, and perspective viewer remain.
- **Phase 4:** Preview build/deployment and initial route/image checks complete; user-approved visual review complete. Full asset, mobile interaction, and HTML caching review remain.
- **Phase 5:** Not started. Production domain cutover and legacy redirects remain.
