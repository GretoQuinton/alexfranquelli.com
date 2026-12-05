# Alex Franquelli — Astro portfolio

This folder contains the production Astro rebuild of alexfranquelli.com. The source of truth is the `main` branch; the historical `astro-rebuild` branch is retained only for reference.

## Stack

- Astro 7
- Markdown article files in GitHub
- Pages CMS for browser-based editing
- Pagefind for static full-text archive search
- Cloudflare Workers Static Assets for hosting and Git deployments

## Current state

- 384 unique full-text article pages
- searchable `/writing` archive with publication, language, period and format filters
- Home, About, Fiction and Contact routes
- legacy `/film-tv` route retained outside primary navigation
- local preservation of recovered Squarespace imagery
- permanent legacy redirects activated only when the destination exists
- CI checks the Astro build, redirect destinations and Pagefind index

The historical archive remains incomplete. Missing article bodies or uncertain metadata stay unresolved until a verified source is available; published copy must not be invented or reconstructed.

## Development

```bash
cd astro-rebuild
npm install
npm run dev
```

Production build:

```bash
npm run build
```

The static output is written to `dist/`. `wrangler.jsonc` serves that directory through Cloudflare Workers Static Assets.

## Content workflow

Each published article is one Markdown file in `src/content/writing`. Frontmatter stores title, slug, publication, date, language, type, original URL and optional print/image metadata.

Pages CMS reads `.pages.yml` and edits the same GitHub Markdown files. Publication and date may remain blank when genuinely unconfirmed.

The master migration tracker records provenance, canonical/version decisions, build readiness and legacy redirect mappings.

## Adding an article

- Record the original publication URL in `originalUrl` only when the page is confirmed to correspond to the article and outlet. Never guess a URL.
- Set `originalUrlStatus` to `live` when the original shows the article and byline, `dead` for a missing article or unrelated replacement site, or `unchecked` for blocked, paywalled, timed-out or uncertain pages. Do not bypass access restrictions.
- Look for an archived copy for both live and dead originals. Check Wayback captures with and without www, HTTP and HTTPS. Open the capture and confirm the title, byline and full text; prefer the earliest qualifying capture. Store its exact HTTPS Wayback URL in `archiveUrl`. Request a Save Page Now capture for live originals without a qualifying copy, then verify it before recording it.
- Leave unknown URLs empty and record unresolved items in the audit report. Do not invent dates, URLs or capture timestamps.
- The production build warns, without failing, for published articles with an original URL but no status, or a dead original without an archive URL. Run `node scripts/check-publication-links.mjs --report` from this folder to produce a CSV inventory of stored link metadata, including drafts. This inventory does not replace checking the pages themselves.

## Search and redirects

Pagefind indexes article bodies after the Astro build. The `/writing` interface combines full-text results with the archive filters.

Active rules in `public/_redirects` are validated after every build by `scripts/check-redirects.mjs`. Pending legacy rules remain commented until their article destination exists.

## Umami analytics (optional)

Umami is prepared across every site page but is inactive until the
Cloudflare **build-time** environment variable `PUBLIC_UMAMI_WEBSITE_ID`
is defined. Do not put an example ID in source code.

1. In Umami, add a website with domain `alexfranquelli.com`.
2. In Websites > Edit > Tracking code, copy the `data-website-id` value.
3. In Cloudflare Workers & Pages > `alexfranquelli-com` > Settings >
   Builds > Environment variables, set `PUBLIC_UMAMI_WEBSITE_ID` to
   that website ID; then trigger a new build. Runtime-only Worker vars
   do not inject values into Astro's already-built static HTML.
4. Umami Cloud defaults to `https://cloud.umami.is/script.js`.
   For self-hosted Umami, also set the public build-time variable
   `PUBLIC_UMAMI_SCRIPT_URL` to the script URL shown by your instance.
5. The tracker is restricted to `alexfranquelli.com` and
   `www.alexfranquelli.com`, so Cloudflare preview traffic is excluded.
   Analytics will begin only when the site is served on the final domain.

The script includes `data-exclude-search="true"` to avoid collecting
archive search queries. No Umami tracker or data requests are made if
the website ID is not configured. The existing hidden, privacy-friendly
visitor total is a separate feature from Umami.

## Visitor counter

The visitor counter is intentionally **invisible** to website readers.
It starts when the feature is deployed and does not recover historical
Squarespace traffic. A small Cloudflare Worker endpoint at `/api/visits`
maintains the total: a GET reads it and a same-origin POST increments it.
A SQLite-backed Durable Object keeps the total across deployments, with
separate state for each Cloudflare Preview.

The browser stores only the next eligible counting time in localStorage,
so returning readers count at most once per browser every 24 hours. Do Not
Track and Global Privacy Control requests are not counted. No tracking ID,
IP address or personal visitor profile is saved. This is an approximate
count of visits, not a claim about unique individuals. The page sends no
counter request when a visit has already been recorded for that browser
within 24 hours. Counting failures have no visible effect.

Cloudflare Workers Static Assets still serves every route except
`/api/visits`; Wrangler provisions the Durable Object when the Worker
is deployed. Validate the Worker with `npx wrangler deploy --dry-run`.
For previews, use Cloudflare Worker Previews (`wrangler preview`) so
the preview's count remains separate from production.

## Launch safety

The preview remains blocked from indexing until the production domain is cut over. The production indexing switch is kept in a separate draft pull request and should be merged only during the custom-domain launch.

Do not change DNS merely to test repository changes. Verify the Cloudflare preview and the green GitHub build first.
