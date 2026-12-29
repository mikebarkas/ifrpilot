# ifrpilot site (Astro)

The public site, built as static pages from Drupal's JSON:API.

## Build locally (inside DDEV)

```sh
ddev exec -d /var/www/html/astro npm install
ddev exec -d /var/www/html/astro npm run build
```

The build reads the Drupal site from `DRUPAL_BASE_URL`; inside DDEV it falls back to the project URL (`DDEV_PRIMARY_URL`). Only published content is read. The pages are written to `dist/`.

To build from the live Drupal, which is behind Cloudflare Access, set `DRUPAL_BASE_URL` to its address, and `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET` to an Access service token. Keep all three out of the repo. The build stops if Access rejects the token.

## Preview

```sh
ddev exec -d /var/www/html/astro npm run preview
```

Then open <https://ifrpilot.ddev.site:4321> (port 4321 is exposed in `.ddev/config.yaml`). Stop it with Ctrl+C. Rebuild to see content changes from Drupal.

## Deploy to Cloudflare Workers

The site is served by Workers as static assets from `dist/` (see `wrangler.jsonc`). Build inside DDEV, then run Wrangler on the host, from this folder, with `npx` (Node on the host; nothing to install in the project):

```sh
ddev exec -d /var/www/html/astro npm run build
ddev mutagen sync            # make sure the host has the new dist/
cd astro
npx wrangler login           # once: signs in through the browser
npx wrangler dev             # optional: preview dist/ as Workers serves it, at http://localhost:8787
npx wrangler deploy
```

Wrangler keeps the sign-in in your user folder, not in the repo, so no token or account ID is committed. Workers serves `acs.html` at `/acs` and redirects `/acs.html` and `/acs/` to it. Unknown paths get `404.html` with a 404 status.

## Icons and share image

The favicon, app icons and Open Graph image in `public/` are made by a script, from the icon mark in the script, the chart drawing in `src/components/ChartArt.astro` and the logo:

```sh
ddev exec -d /var/www/html/astro npm run images
```

Commit the files it writes.

## Images, fonts and their sources

| What | Source | License |
| --- | --- | --- |
| Logo (`src/assets/logo*.png`) and the icon mark | Made for this site | Site owner's own |
| Chart and compass drawings (`src/components/*Art.astro`), icons, `og.png` | Drawn in SVG for this site; fix and airway names are invented, not chart data | Same as the repository |
| Inter, Barlow Condensed, IBM Plex Mono | Fontsource packages (self-hosted) | SIL Open Font License 1.1 |

Study material only, not for flight.
