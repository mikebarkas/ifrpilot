# ifrpilot

[ifrpilot.net](https://ifrpilot.net): study tools for the instrument rating checkride. Short, cited answers to checkride questions, organized by the Instrument Rating ACS, and practice routes with a briefing and preset weather.

Drupal is the content backend; Astro builds the public site as static pages.

## Spell check

Spelling is checked with [cspell](https://cspell.org): in VS Code with the Code Spell Checker extension, from the command line, and on pull requests into `dev` (`.github/workflows/spelling.yml`). All three use `cspell.json`, which lists the files to check, and `cspell-words.txt`, the project's own words.

```sh
npx cspell@10 lint --no-progress
```

For a word that is spelled correctly but unknown, such as an aviation term or a tool name, add it to `cspell-words.txt`.

## License

Code: GPL-2.0-or-later. Site content © Mike Barkas, all rights reserved.
