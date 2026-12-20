# Portfolio analytics

GA4 stream `G-7VWZR5Z902` runs on juleswellner.com and www.juleswellner.com only.
Local development and previews send nothing. Events queue until the deferred tag loads.
Very short visits can be lost. Use a single canonical hostname for session attribution.

In Admin → Data streams → Web → Enhanced measurement → Page views, turn off
page changes based on browser history events. Keep page loads enabled so viewer
history changes do not inflate page counts.

## Excluding testers

After the Astro site goes live, visit `/analytics-off` on the production site
in each browser profile. The preference page itself does not load GA4. Reload
other open tabs. The first-party cookie covers the apex and www for up to one
year, or until cookies are cleared. Visit `/analytics-on` and confirm to remove
it. A preview cookie does not apply to production.

## Local OAuth setup

Use Node 24 on the Linux desktop. In one Google Cloud project enable the
[Analytics Admin API](https://console.cloud.google.com/apis/library/analyticsadmin.googleapis.com)
and [Analytics Data API](https://console.cloud.google.com/apis/library/analyticsdata.googleapis.com).
Create a [Desktop app OAuth client](https://console.cloud.google.com/auth/clients)
and download the JSON outside the repository. For an external app in testing,
include the Analytics account as a test user. Use an account with Editor access.

Run these commands separately from the repository root. Replace the sample
filename. Login opens Google's consent screen and stores the refresh token
and client credentials in `~/.config/juleswellner-ga4/oauth.json` (mode 0600).
Keep both JSON files private. Repeat login if Google expires the authorization.

```sh
node scripts/ga4.mjs login ~/Downloads/client_secret_EXAMPLE.json
node scripts/ga4.mjs preview
node scripts/ga4.mjs apply
node scripts/ga4.mjs preview
node scripts/ga4.mjs report
```

Preview checks the stream ID and lists pending writes. Apply creates missing
definitions and key events and updates only the listed enhanced measurement
fields. Definitions and key events are property-wide. Existing entries are
preserved. If interrupted, preview again before resuming. Report lists event
counts and users for the last 28 complete days. Explorations are separate.

## Configure reporting

1. In Admin → Data display → Custom definitions, create [event-scoped dimensions](https://support.google.com/analytics/answer/14239696)
   for the parameters you will group by. Start with `artwork_slug`, `artwork_category`,
   `last_artwork`, `explored`, `vital_name`, `vital_rating` and `image_context`.
   Optional breakdowns include `artwork_title`, `artwork_year`, `feed_position`,
   `view_count`, `view_number`, `depth_percent`, `orientation` and `destination`.
2. Add [custom metrics](https://support.google.com/analytics/answer/14239619)
   for `viewing_ms`, `first_open_ms`, `opening_ms` (milliseconds), `views_seen`
   and `vital_value` (standard). Report each vital separately. LCP and INP use
   milliseconds and CLS is unitless. Do not sum scores to assess performance.
3. In Admin → Data display → Events, [mark contact events as key events](https://support.google.com/analytics/answer/13128484)
   if desired. Use `contact_email_click`, `contact_phone_click` and `contact_sms_click`.
   These represent intent only. Attribution uses the last opened category/slug
   stored in this tab on this origin. It may be absent when storage is blocked.
4. After deployment, connect Tag Assistant to production and check GA4 DebugView.
   Confirm one page view per page load. Open a multi-angle work, swipe, zoom,
   return to the first angle and close. Check the sequence below and ensure
   neither contact addresses nor numbers appear in event parameters. Review
   Enhanced Measurement outbound clicks and redact contact URLs if necessary.

## Build reports in Explore

- **Artwork interest** — Free form, rows by category and slug, columns by event
  name, values Total users. Compare users with `artwork_open` to users with
  `artwork_impression`. Impressions count once per page at 50% image visibility
  or on opening. Repeat opens count separately. Use a funnel for ordered steps.
- **Inspection** — `artwork_swipe` covers any slide change including arrows.
  `artwork_zoom` fires once per angle per opening above 105% of initial zoom.
  `artwork_complete` fires once when all angles of a multi-angle work have been seen.
  Filter `artwork_close` by `explored` to compare single-angle and multi-angle visits.
  Divide total viewing milliseconds by close count for mean foreground viewing time.
- **Discovery** — Compare `feed_depth` at 25/50/75/100% of document height with
  `feed_exit` (last artwork seen on page departure). `first_open_ms` is time since
  navigation on the first open. Compare `menu_open` with `menu_select` by destination.
  About links emit `pottery_link_click`, `tile_link_click` and `artist_reference_click`.
- **Contact** — Filter by the three contact event names and group by `last_artwork`.
  Treat missing attribution as unknown. Page exit and immediate navigation can lose events.
- **Performance** — Break down `web_vital` by name, rating, page and device.
  Compare `gallery_ready` opening time (click to loaded image and finished animation)
  with `image_error` counts by context. Abandoned opens have no ready time.

## Sharing

`share_menu_open` measures interest. `share` records a resolved native share request
and `copy_link` records a clipboard write or manual copy event. `share_intent` covers Facebook
and email clicks. Pinterest and JPEG clicks emit `pinterest_save_click` and
`photo_download_click`. `share_website` marks actions on the portfolio link.
These do not prove delivery or a completed post. Compare `method`, `content_type`
and `item_id` (site-relative path). Artwork shares include the slug, category,
title and filename-based `view_id`. Existing host and opt-out checks apply.

### Visits from shared links

In GA4 Explore, filter Session campaign to `portfolio_share` and compare Sessions
by Session source and Landing page. For a single link, break down by Session
manual ad content (the random 96-bit link ID). The medium is
`share`. Source identifies the control used (email, facebook, pinterest,
clipboard or native). Forwarding preserves the original tags. Native and
clipboard cannot reveal the destination app.

The compact `?s=` parameter contains a one-letter source code followed by a
16-character ID. The site supplies campaign fields to GA4 before the initial
page view. Earlier UTM links still work.

Each link action carries the same `share_id` as its corresponding
`share_landing` event on arrival. Use event counts for tagged page loads
(including reloads), not unique people. Manual copies of the displayed URL
reuse its ID. No persistent sharer ID is created. Photo-only actions have no
link. Stripped tags, analytics blockers and opt-outs can leave gaps.
