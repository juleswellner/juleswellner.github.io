---
name: cloudflare-deploy
description: Plan and configure Cloudflare hosting (Cloudflare Pages / Workers), Wrangler settings, build output, caching headers, and domain cutover from GitHub Pages (juleswellner.github.io) to juleswellner.com. Use when setting up Cloudflare deployment, asset caching, redirects, or DNS/hosting transition.
---

# Cloudflare Deployment & Cutover

## Checklist
1. **Build & Runtime Config:** Configure Astro with `@astrojs/cloudflare` and verify local build/preview workflows with Wrangler before production cutover.
2. **Caching Strategy:** Apply long-lived immutable caching (`max-age=31536000, immutable`) to content-hashed assets and versioned media derivatives, while keeping HTML entry responses fresh (`no-cache` / `must-revalidate`).
3. **Redirects & Legacy Routes:** Configure `301` redirects for legacy paths from `juleswellner.github.io` so traffic lands on the right section.
4. **Staged Cutover:** Test thoroughly on a preview URL and mobile devices before changing `juleswellner.com` DNS/hosting records away from GitHub Pages.
