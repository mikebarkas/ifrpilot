# ifrpilot

[ifrpilot.net](https://ifrpilot.net): study tools for the instrument rating checkride. Short, cited answers to checkride questions, organized by the Instrument Rating ACS, and practice routes with a briefing and preset weather.

Drupal is the content backend; Astro builds the public site as static pages.

## Drupal image

The live Drupal is private. It runs as a container on a server behind a Cloudflare Tunnel and Access; the server setup is in the [cloudlab](https://github.com/mikebarkas/cloudlab) repo. `drupal/Dockerfile` builds the image, with no content, uploads or secrets in it:

```sh
docker build --platform linux/amd64 -t mikebarkas/ifrpilot-drupal:<version> drupal
```

Use the platform of the server, which can differ from the computer that builds the image.

To publish one tag for both platforms, use a `docker-container` builder, here named `multiarch`:

```sh
docker buildx build --builder multiarch --pull --platform linux/amd64,linux/arm64 -t mikebarkas/ifrpilot-drupal:<version> --push drupal
```

Outside DDEV, `settings.php` reads these environment variables and stops if a required one is missing:

| Variable | Value |
|---|---|
| `DRUPAL_DB_HOST` | Database server |
| `DRUPAL_DB_PORT` | Optional, `3306` by default |
| `DRUPAL_DB_NAME`, `DRUPAL_DB_USER`, `DRUPAL_DB_PASSWORD` | Database name and account |
| `DRUPAL_HASH_SALT` | A long random value, such as from `openssl rand -hex 32`. Keep the same value between deploys. |
| `DRUPAL_HOST` | The site's hostname, without `https://`. Requests for other hostnames are refused. |

- Mount a volume at `/var/www/drupal/web/sites/default/files` for uploads. The rest of the code is read-only for the web server.
- The container serves HTTP on port 80 and trusts the forwarded headers of whatever connects to it. Do not publish the port: only the tunnel connector should reach it.
- Drush runs in the container as `vendor/bin/dr`. After deploying a new image: `updatedb`, `config:import`, then `cache:rebuild`.

## Spell check

Spelling is checked with [cspell](https://cspell.org): in VS Code with the Code Spell Checker extension, from the command line, and on pull requests into `dev` (`.github/workflows/spelling.yml`). All three use `cspell.json`, which lists the files to check, and `cspell-words.txt`, the project's own words.

```sh
npx cspell@10 lint --no-progress
```

For a word that is spelled correctly but unknown, such as an aviation term or a tool name, add it to `cspell-words.txt`.

## License

Code: GPL-2.0-or-later. Site content © Mike Barkas, all rights reserved.
