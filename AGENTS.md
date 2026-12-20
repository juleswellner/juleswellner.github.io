# AGENTS.md — Jules Wellner Sculptor Portfolio (`juleswellner.com`)

## Project Mission & Context

This repository is transitioning `juleswellner.com` (historically hosted on GitHub Pages via `juleswellner/juleswellner.github.io`) to a modern, high-performance portfolio for a sculptor deployed to **Cloudflare** (Cloudflare Pages / Cloudflare Workers).

Because this setup is placed inside an existing repository during migration and planning, **do not alter or delete legacy site files or historical assets until an explicit migration plan is approved**.

- **Target Stack:** TypeScript (strict mode), Tailwind CSS, **Astro** with **`@astrojs/cloudflare`**.
- **Primary Design Goal:** Fast loading on cellular connections, multi-scale responsive imagery, and a tactile mobile browsing experience:
  - **Mobile Feed (`< 768px`):** Vertical scrollable stream showing **one primary image per artwork piece** (similar to Reddit/Facebook media feeds) with clear cues for additional perspectives.
  - **Multi-Perspective Viewer:** Fast, familiar gesture-driven inspection (horizontal swipe/carousel, angle scrubber/filmstrip, pinch/double-tap zoom, and history/back-button support) to view many angles and details of each piece.

## Standing Engineering Rules

1. **Safe Migration First:** Audit existing files, image assets, and routes before modifying or removing legacy code. Keep legacy URLs working via `301` redirects when cutting over.
2. **TypeScript Strictness:** Enable strict mode (`"strict": true`). Avoid `any` and `@ts-ignore`; define explicit interfaces for artwork pieces, perspective views, image derivatives, classes, commissions, and newsletter payloads.
3. **Tailwind CSS Discipline:** Use Tailwind utility classes and design tokens. Keep custom CSS minimal and purposeful (such as scroll-snap behavior, `touch-action` rules, and GPU-composited transitions).
4. **Multi-Scale Image Performance:**
   - Never serve raw, unresized full-resolution master photos to mobile feed cards.
   - Render responsive `srcset` / `sizes` (modern formats like AVIF/WebP with fallbacks) and always include explicit `width`, `height`, and `aspect-ratio` to prevent layout shift (`CLS = 0`).
   - Prioritize above-the-fold images (`loading="eager"`, `fetchpriority="high"`) and lazy-load below-the-fold media.
5. **Phase 2 Readiness (Without Over-Engineering Phase 1):**
   - Keep portfolio pages static/pre-rendered and fast while structuring the app so `@astrojs/cloudflare` server endpoints or form actions can later support **class sign-ups/payments**, **portrait bust commission deposits**, and **email newsletter sign-ups** with secrets stored in Cloudflare/Wrangler secrets.

## Project Skills in `.agents/skills/`

Use these project skills alongside any installed community or Cloudflare skills:

- `migrate-legacy-portfolio`: Audit existing repository assets, categories, and routes; plan migration and `301` redirects safely.
- `multi-scale-images`: Design multi-scale image derivatives (`400w`, `800w`, `1400w`, `2400w`), `srcset`/`sizes`, and low-shift loading.
- `mobile-perspective-viewer`: Build the single-image-per-piece mobile feed and fast multi-perspective angle viewer.
- `cloudflare-deploy`: Plan Cloudflare Pages/Workers setup, `wrangler` configuration, caching headers, and cutover from GitHub Pages.
- `studio-commerce-and-news`: Plan and implement class registration/payments, portrait bust commission deposits, and email newsletter sign-up.
