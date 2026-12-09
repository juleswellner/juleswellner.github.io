# Jules Wellner portfolio

The active site is built with Astro, Tailwind CSS, and the Cloudflare adapter. The original Next.js source remains in `app/` as a reference during the migration; Astro pages live in `src/pages/`.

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

