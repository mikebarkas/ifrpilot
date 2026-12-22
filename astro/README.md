# ifrpilot site (Astro)

The public site, built as static pages from Drupal's JSON:API.

## Build locally (inside DDEV)

```sh
ddev exec -d /var/www/html/astro npm install
ddev exec -d /var/www/html/astro npm run build
```

The build reads the Drupal site from `DRUPAL_BASE_URL`; inside DDEV it falls back to the project URL (`DDEV_PRIMARY_URL`). Only published content is read. The pages are written to `dist/`.

## Preview

```sh
ddev exec -d /var/www/html/astro npm run preview
```

Then open <https://ifrpilot.ddev.site:4321> (port 4321 is exposed in `.ddev/config.yaml`). Stop it with Ctrl+C. Rebuild to see content changes from Drupal.

Study material only, not for flight.
