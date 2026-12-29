# ifrpilot

https://ifrpilot.net: study tools for instrument rating students. Drupal is the private content backend; Astro builds the public site as static pages on Cloudflare Workers. Keep changes small, clean and explainable.

## Concept

The site does not republish FAA sources as pages: faa.gov and eCFR already publish the AIM and 14 CFR, and they are the official, current versions. The site offers tools built on those sources, each citing the official text:

- **Questions:** one checkride question per page, asked the way an examiner asks it, with a short answer first (2–4 lines), the key number or rule, the common mistake, and citations. Organized by the Instrument Rating ACS.
- **Checkride practice routes:** scenarios with a route, a briefing, preset weather and the ACS elements they exercise. Decision points come later.
- **Chat:** cited answers from the questions and FAA sources (later, through the answer service).
- **Quiz:** short quizzes per ACS task (later).

Scope: U.S., Part 91, airplane, the instrument rating checkride. No ICAO and no Part 121/135.

## Architecture

- **Drupal** (private): content editing, JSON:API, Content Moderation. Reachable only through a Cloudflare Tunnel with Cloudflare Access; no public admin, no inbound ports.
- **Astro** (public): reads Drupal's JSON:API at build time and builds static pages, JSON-LD, the sitemap and `robots.txt`. Hosted on Cloudflare Workers static assets.
- **Rebuilds:** saving content in Drupal triggers a build through a webhook. The build reaches JSON:API with a Cloudflare Access service token.
- **AI (later):** a small Worker endpoint calls the answer service, keeping the API key secret, limiting requests and checking Cloudflare Turnstile.

## Roadmap

The answer service is a separate repo, mikebarkas/aviation-rag: RAG over FAA material with FastAPI, Postgres with pgvector, LangChain and Ollama, with evals in GitHub Actions. Steps 1 to 3 are done there.

### The site, without AI first

4. **Site foundation** (#1): Drupal on DDEV, with a recipe that creates the content model (below) and Pathauto patterns; contrib is Pathauto only for now. Content entered on the site, not imported from PDFs.
5. **Questions:** the ACS terms and the first questions entered, each citing its source with a link to the official text and showing when it was last checked.
6. **Astro frontend:** static pages for the home page, ACS pages, questions and routes from JSON:API, with the URL, title and JSON-LD patterns below. Deployed to Cloudflare Workers; Drupal behind the tunnel.
7. **Practice routes, briefing first:** scenario, airports, route string, preset weather, open prompts and ACS elements. First route: central Florida, KLEE to KAAF. Start with the route string; add ForeFlight downloads (`.fpl`, an "Open in ForeFlight" link with the `foreflightmobile://` URL scheme) once export from ForeFlight is tested. Decision points follow as their own content type.

### AI features (with aviation-rag)

8. **FAA sources for the AI:** the handbooks, AIM and 14 CFR (eCFR API) stored in Drupal, split per citable unit (handbook section, AIM paragraph, CFR paragraph). Not published as pages; citations link to faa.gov and eCFR. The answer service reads them, and the questions, from Drupal's JSON:API.
9. **Chat:** a Worker endpoint calling the answer service, answering from the questions and the sources, with citations.
10. **Quiz:** the AI drafts multiple-choice questions from the oral questions as structured output (question, choices, answer, citation). Drafts arrive in Drupal as "needs review" (Content Moderation); the instructor approves each before students see it. Evals check that the citation supports the answer. Decision points also become eval cases.
11. **Site search (optional, decide later).**

### Throughout

- **Security:** prompt injection (including instructions hidden in content), output validation, OWASP Top 10 for LLM Applications. Applies to the chat and quiz from the start.
- **Deployment:** develop on local DDEV. The live Drupal runs as a container (`drupal/Dockerfile`) on a private Linux server, behind the tunnel and Access; the server setup is in mikebarkas/cloudlab. Once it is live, content is edited only there.

## Content model

Created by a recipe. The recipe runs once; later field changes go through config export and import.

- **`oral_question`** (node, label "Question", bundle class `OralQuestion extends Node`): question, short answer, key number or rule, common mistake, citations (document, paragraph, link), ACS elements, flight phase, last checked.
- **ACS** (taxonomy): Instrument Rating – Airplane ACS, FAA-S-ACS-8C. Three levels: area → task → element (`IR.I.B.K2c`), with the edition stored so a new edition can be added. Questions map to knowledge (K) elements; routes to risk management (R) and skill (S) elements.
- **`practice_route`** (node): scenario (who, why, when, aircraft and equipment), departure, destination and alternate as text (3–4 letters and digits, such as `KLEE` or `X21`), route string and altitude, preset METAR and TAF per airport, open prompts in the briefing, ACS elements, chart cycle and date checked.
- **`decision_point`** (node, later): its route, order, phase of flight, situation and weather update, the question ("Now what?"), the instructor's answer, citations, ACS elements, and links to related questions.

## Site structure

| Page | URL pattern | Title pattern |
|---|---|---|
| Home | `/` | "Instrument Checkride Review: Questions and Practice Routes" |
| ACS overview | `/acs` | "Instrument Rating ACS (FAA-S-ACS-8C): All Areas and Tasks" |
| ACS task | `/acs/ir-i-b-weather-information` | "IR.I.B Weather Information: Instrument Checkride Questions" |
| Question | `/questions/when-do-you-need-an-ifr-alternate` | "When Do You Need an IFR Alternate? (14 CFR 91.169)" |
| Practice route | `/routes/klee-to-kaaf` | "KLEE to KAAF: IFR Checkride Practice Route" |
| About | `/about` | the instructor's name and credentials |

- Paths come from Pathauto in Drupal; Astro reads them from JSON:API.
- On a question page: the heading is the question, the first paragraph is the short answer, and the meta description is the same answer.
- JSON-LD, built in Astro: `BreadcrumbList` on every page. Question pages: `WebPage` with `mainEntity` `Question` and `acceptedAnswer`, `educationalAlignment` to the ACS element, `citation`, and `dateModified` from the last-checked date. ACS task pages: `CollectionPage` with an `ItemList`. Routes: `LearningResource`. Not `QAPage`.
- `robots.txt` blocks AI crawlers for now.

## Content rules

- Every fact cites its source: document and section or paragraph (14 CFR 91.175(c), AIM 5-4-5, ACS IR.VI.B), with a link to the official text.
- Show when content was last checked. Regulations, the AIM and procedures change; dated content is the point of the site.
- Study material only, not for flight. Pages and downloads say so.
- Questions and answers are written from scratch by the instructor. Other study guides may show which topics students need, but their text, tables, layout and mnemonics are not copied or adapted.
- Route strings come from current charts, never generated or guessed. Routes state that the pilot in command checks current charts and NOTAMs. Preset weather is written for the scenario and labeled as such.
- FAA, eCFR and NTSB material is U.S. government work and free to use. Some figures in FAA handbooks are credited to third parties: check before reusing a figure.

## Stack and constraints

- Drupal 12 on DDEV; Astro; Cloudflare Workers, Tunnel and Access.
- Configuration in code (recipes, config export), so the site can be rebuilt.
- Contrib that supports Drupal 12 (checked 2026-12-17): Pathauto, Token, Metatag, Inline Entity Form. Not yet: JSON:API Extras, Simple XML Sitemap, Schema.org Metatag.
- Costs close to nothing: no paid services unless asked.
- The repo is public. Never commit secrets, `.env` files, database dumps or exported content.

## Open issues

- #21 Deploy to Cloudflare Workers on merge into `main` (roadmap step 6). Needs the live Drupal.
- #25 Production Drupal image and settings (roadmap step 6).
