# Jules Wellner production cutover

Keep the registration at GoDaddy. Move DNS first, hosting second. Keep GitHub
Pages serving the old release until the new site is verified. This runbook
supersedes the launch checklist in [MIGRATION_PLAN.md](MIGRATION_PLAN.md).

## 1. Prepare the release

- Work on `migrate-to-cloudflare-using-codex`. Record the release commit and
  push the branch. Keep main and the published GitHub Pages site intact.
- Retire the Next.js publishing workflow on the migration branch before merging.
  Deploy manually with separate preview and production commands.
- Run `npm ci`, `npm run artwork:validate`, `npm run build`, and
  `npx tsc --noEmit`. Review generated metadata and the release diff.
- Check the six public routes and two analytics preference pages, all photos,
  gallery gestures and Back, contact links, Events, favicon, cache headers,
  canonical URLs, robots, sitemap, analytics exclusion and legacy redirects.
  Check the final preview on desktop and a physical phone.
- Preserve /, /about, /tile and /pottery. Keep /IMG_8314.jpg and
  /jules-portrait.jpg. Map the other 21 root photos from main at adb1787
  to optimized JPEGs. Review additional historical URLs from Search Console
  if available. Never publish the artwork-source directory.
- Preview only: `npm run deploy:preview` →
  https://juleswellner-astro-preview.pierre-312.workers.dev/ .

### Phase 1 results — 2026-12-19

Preview Worker version `5710fa30-1d92-482d-bf88-a5ea0f58ae1c`, based on
68949bc plus the Phase 1 changes in this commit. Production remains on GitHub.
The old publishing workflow was removed on the migration branch only.

- Passed isolated lockfile install, artwork validation, build, TypeScript and
  diff checks. Local generated files matched the manifest and expected widths
  for 1,467 derivatives (132 artwork views and two heroes).
- Preview returned all eight pages, favicon, both unchanged JPEGs, sitemap,
  robots, 24 permanent redirects and their targets. The preview sent noindex,
  HTML revalidated, hashed JPEGs were immutable, and an unknown URL returned 404.
- Desktop and emulated mobile Chrome opened the gallery, changed perspective,
  zoomed, returned via Back and closed via the close button. Both preference
  controls updated the cookie. Fixed a history bug discovered during testing.
- Still pending: physical phone review, production-only GA4 delivery, any
  historical URLs outside the repository inventory and the DNS account audit.

## 2. Add the domain to Cloudflare

Add juleswellner.com on the Free plan in the preview Worker's account.
Export the full GoDaddy zone before changing anything. Compare imported DNS
records including MX, TXT, SPF, DKIM, DMARC, CAA and other subdomains.
Keep the existing GitHub Pages records DNS-only. Check DNSSEC and remove
any old DS at the registrar before switching nameservers, allowing TTLs to expire.

## 3. Switch nameservers while GitHub Pages still serves the site

Replace ns33.domaincontrol.com and ns34.domaincontrol.com at GoDaddy with the
two nameservers actually assigned by Cloudflare. Wait for Active status and
verify DNS, HTTPS, www redirects and any mail services on multiple resolvers.
Do not switch hosting until the old site works through the new DNS.

## 4. Stage the production Worker

Confirm the Wrangler account and release commit. Run `npm run deploy:production`
to publish juleswellner-production separately from preview. Check the actual
workers.dev URL returned by Wrangler and repeat the release checks. No domain
bindings should be changed by this command. Record the Worker version ID.
After cutover this command publishes to the live site.

### Phase 4 deployment record

Commit `2801d2b` was staged at https://juleswellner-production.pierre-312.workers.dev/
as Worker version `897c8c2f-076d-4283-a87a-b752b9a76090`. All eight pages,
24 permanent redirects, sitemap, robots, favicon, hero URLs, cache headers
and unknown-route handling passed. Desktop and emulated touch Chrome passed
the gallery and preference checks. Physical iPhone review remains open.
The preview responded separately. GitHub Pages still served the apex and
redirected www to it. No custom domain was attached in this phase.

## 5. Switch hosting

Confirm TLS coverage before cutover. In Workers & Pages → juleswellner-production
→ Settings → Domains & Routes, add juleswellner.com as a Custom Domain,
coordinating replacement of conflicting GitHub A records. Let Cloudflare
manage the Worker DNS record and certificate. Set up a proxied www hostname
and a permanent redirect rule from www to https://juleswellner.com preserving
path and query. Replace the old www CNAME when ready. Enable HTTPS redirection.
Keep workers.dev copies out of search results. Do not point production at preview.

### Cutover record — 2026-12-19, approximately 23:39 UTC

After the four GitHub A records were removed, Cloudflare attached the apex
to juleswellner-production (commit 2801d2b, version listed above). Both
1.1.1.1 and 8.8.8.8 returned Cloudflare addresses. All eight HTTPS pages,
robots, sitemap and favicon returned 200. /DSC09367.JPG redirected with 301
to a working JPEG. Preview still returned noindex. After enabling Always Use
HTTPS, Cloudflare returned 301 for HTTP on the apex and preserved
/studies/?check=1. After proxying www and deploying the redirect rule,
both HTTP and HTTPS on www returned a single Cloudflare 301 to the HTTPS
apex, preserving /studies/?utm_source=check&test=1. The destination returned
200. Both 1.1.1.1 and 8.8.8.8 resolved www to Cloudflare.

## 6. Verify and monitor

Check apex, www, HTTP and HTTPS including a nested URL with query parameters.
Check certificates, actual redirect codes, every route, legacy JPEGs, mobile
navigation, zoom, swipe and closing, contact actions and event links. Verify
HTML revalidation, immutable hashed assets, sitemap, robots and 404 handling.
Check GA4 Realtime and DebugView per ANALYTICS.md, then opt out on each test
browser. Record the cutover time and monitor Worker errors and broken links.
Confirm preview remains independent.

## 7. Rollback and retirement

Keep GitHub Pages and its custom domain available for at least one week.
For first-launch rollback, remove conflicting Worker bindings and www rules,
then restore the DNS-only records below in Cloudflare. Keep Cloudflare
nameservers. Recheck TLS and both hosts. For later releases use Worker version
rollback after verifying the previous version includes the needed assets.

| Record | Previous value | TTL (seconds) |
| --- | --- | --- |
| A @ | 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 | 600 |
| CNAME www | juleswellner.github.io | 3600 |

Once stable, merge the migration branch with the old publishing workflow
retired. Remove the old Pages domain association when DNS no longer targets
GitHub. Enable Cloudflare DNSSEC and add the new DS at GoDaddy. Submit the
sitemap, check indexing and update the migration log.

Allow roughly 30–60 minutes for release work, 15–25 minutes for DNS setup
plus propagation, and 20–40 minutes for staging and cutover checks. Existing
registration fees continue. Static assets are free under the current model.
Monitor Worker invocations separately. No paid image service is needed.
