# Jules Wellner Portfolio Migration Plan

See [the production cutover runbook](PRODUCTION_CUTOVER.md) for current launch steps. The following is the historical migration record.

## Preview status at migration

**The Astro rebuild and Next.js cleanup are complete for the preview.** The preview was reviewed and approved by Jules on 2026-12-16 and redeployed with a structured artwork catalog and responsive image derivatives on 2026-12-17. Package scripts and dependencies use Astro, TypeScript, Tailwind CSS, and `@astrojs/cloudflare`; no Next.js source, configuration, generated build output, or dependencies remain in the working tree. Original artwork images are preserved under `artwork-source/`; generated derivatives are ignored by Git. The mobile feed, perspective viewer, and production cutover remain in progress.

Preview: <https://juleswellner-astro-preview.pierre-312.workers.dev/>

## Audit baseline

At the start of the audit, the repository contained a small Next.js 15 static-export site rather than the old HTML-based site or a new Astro project. Its routes were `/`, `/pottery`, `/tile`, and `/about`. The home page listed 14 photos, the pottery page listed three, and tile and About each used a full-screen image. About included contact details and an external artist link. Shared navigation linked those four routes, and Google Analytics was configured in the shared layout.

The original artwork masters were moved from `public/` into per-piece folders under `artwork-source/`, beside each piece's `artwork.json`. The image pipeline discovers 21 images across 11 artwork records (10 published pieces) and creates content-fingerprinted AVIF, WebP, and JPEG variants at responsive widths. `IMG_0229.jpg` and `IMG_0236.jpg` are MPO files despite their `.jpg` extensions; the generator decodes these and retains the originals. Each record has a temporary title and placeholder date (`2025-01-01`); only the year is displayed. Three published pieces also have explicitly marked placeholder descriptions. The repository also contains `gimp-images/s02.xcf`.

The Next.js-only app source, component, configuration, and generated build files were removed at the user's request after the Astro preview was approved. No Next.js files were retained. The original artwork masters remain intact. The Astro implementation lives in `src/`.

## Phase 1: Confirm the content inventory

- [x] Review the artwork photos and group clear multi-view sets by piece.
- [x] Create per-piece metadata records with category, order, and a primary image filename; the generator discovers the other views. Title, description, date, medium, and dimensions are optional fields.
- [x] Confirm Sharp can read the two MPO/JPEG sources and convert them into standard web image outputs while preserving the originals.
- [x] Inventory the four routes present in the repository: `/`, `/pottery`, `/tile`, and `/about`.
- [ ] Check for legacy URLs beyond those present in the repository and map them before production cutover.
- [x] Preserve original artwork master assets.

## Phase 2: Replace the Next.js app with Astro

- [x] Add Astro, strict TypeScript, Tailwind CSS, and `@astrojs/cloudflare`.
- [x] Define typed artwork, view, and generated image-variant models.
- [x] Rebuild the existing four sections in Astro with the current content and visual treatment.
- [x] Remove the unused Next.js source, configuration, and framework dependencies after the Astro preview was approved.
- [x] Preserve the `/`, `/pottery`, `/tile`, and `/about` routes. The latter three normalize to trailing-slash URLs in Astro.
- [x] Keep the existing production site unchanged while the Astro replacement was prepared and previewed.

## Phase 3: Prepare images and the browsing experience

- [x] Generate content-fingerprinted 400w, 800w, 1400w, and 2400w responsive derivatives in modern formats, retaining originals outside `public/` and ignoring derivatives in Git.
- [x] Use responsive `srcset` and `sizes` with AVIF, WebP, and JPEG fallback.
- [x] Add explicit dimensions and prioritize above-the-fold images; lazy-load later gallery images.
- [ ] Build a mobile feed with one primary image per artwork and clear cues for additional views.
- [ ] Build the perspective viewer for angle browsing and zoom.

## Phase 4: Validate on a Cloudflare preview

- [x] Build and deploy the preview using the Astro Cloudflare adapter and Wrangler.
- [x] Check all four routes and representative image assets on the preview URL. Latest deployment also returns 200 for `/favicon.ico` and generated AVIF images.
- [ ] Check every image, legacy redirect, and mobile interaction on the preview URL.
- [x] Confirm HTML stays fresh and versioned assets receive long-lived cache headers: HTML has `max-age=0, must-revalidate`; hashed generated artwork has one-year immutable caching.
- [x] Review the preview against the requested existing-site look; Jules confirmed the preview looks good on 2026-12-16.

## Phase 5: Cut over and retain a rollback path

- [ ] After preview approval, configure `juleswellner.com` for Cloudflare.
- [ ] Apply the redirect map for legacy paths and bookmarks.
- [ ] Keep the old GitHub Pages deployment and original assets available until the production deployment is confirmed.

## Decisions and progress log

Record decisions, completed work, and blockers here as the phases proceed.

- **Phase 1:** Artwork images are grouped beside per-piece metadata and auto-discovered from each piece folder; the two MPO sources are preserved and decoded by the generator. The primary image uses the piece description as its alt text; other views use empty alt text. Legacy URLs outside the current repository routes still need discovery. Metadata supports optional title, description, and ISO date; temporary titles and `2025-01-01` placeholder dates are present for each record and three descriptions are marked as placeholders.
- **Phase 2:** Astro framework migration, current-page rebuild, and typed per-piece metadata pipeline are implemented. The date is stored as `YYYY-MM-DD`; only its year appears beside the title. The date-field change was deployed to preview on 2026-12-17.
- **Phase 3:** Responsive derivatives, generated manifest, `srcset`/`sizes`, explicit dimensions, and image loading priorities are implemented. Original masters remain trackable in Git; generated outputs are ignored. The one-image-per-piece feed and perspective viewer remain.
- **Phase 4:** Preview redeployed on 2026-12-17 with auto-discovered image views, description-based primary alt text, empty alt text for other views, and the current artwork titles. Verified the home page serves the updated catalog. Full asset and mobile interaction review remain.
- **Phase 5:** Not started. Production domain cutover and legacy redirects remain.
