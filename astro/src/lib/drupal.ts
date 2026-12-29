// Reads published content from Drupal's JSON:API at build time.
//
// The Drupal URL comes from DRUPAL_BASE_URL, or inside DDEV from
// DDEV_PRIMARY_URL. Requests are anonymous, so only published content is read.
//
// The live Drupal is behind Cloudflare Access: set CF_ACCESS_CLIENT_ID and
// CF_ACCESS_CLIENT_SECRET to a service token to get through it.

const BASE_URL = (process.env.DRUPAL_BASE_URL ?? process.env.DDEV_PRIMARY_URL ?? '').replace(/\/$/, '');

export const ACS_EDITION = 'FAA-S-ACS-8C';
export const ACS_FRAMEWORK = 'FAA-S-ACS-8C Instrument Rating – Airplane Airman Certification Standards';

export interface AcsTerm {
  id: string;
  code: string;
  name: string;
  description: string;
  path: string | null;
  weight: number;
  parentId: string | null;
  level: 'area' | 'task' | 'element';
}

export interface Citation {
  text: string;
  url: string;
}

export interface Question {
  id: string;
  question: string;
  path: string;
  shortAnswer: string;
  keyRule: string | null;
  commonMistake: string | null;
  citations: Citation[];
  acsElements: AcsTerm[];
  flightPhases: string[];
  lastChecked: string;
}

/**
 * Request headers, with the Cloudflare Access service token when one is set.
 */
function requestHeaders(): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/vnd.api+json' };
  const id = process.env.CF_ACCESS_CLIENT_ID;
  const secret = process.env.CF_ACCESS_CLIENT_SECRET;
  if (Boolean(id) !== Boolean(secret)) {
    throw new Error('Set both CF_ACCESS_CLIENT_ID and CF_ACCESS_CLIENT_SECRET, or neither');
  }
  if (id && secret) {
    headers['CF-Access-Client-Id'] = id;
    headers['CF-Access-Client-Secret'] = secret;
  }
  return headers;
}

interface JsonApiResource {
  id: string;
  type: string;
  attributes: Record<string, any>;
  relationships?: Record<string, { data: any }>;
}

/**
 * Fetches every resource of a JSON:API collection, following the pages.
 */
async function fetchAll(path: string): Promise<JsonApiResource[]> {
  if (!BASE_URL) {
    throw new Error('Set DRUPAL_BASE_URL to the Drupal site, such as https://ifrpilot.ddev.site');
  }
  const headers = requestHeaders();
  const origin = new URL(BASE_URL).origin;
  const resources: JsonApiResource[] = [];
  let url: string | undefined = `${BASE_URL}${path}`;
  while (url) {
    // The headers can hold the service token: never send them to another site.
    if (new URL(url).origin !== origin) {
      throw new Error(`JSON:API link leaves ${origin}: ${url}`);
    }
    const response = await fetch(url, { headers, redirect: 'manual' });
    if (response.status >= 300 && response.status < 400) {
      throw new Error(`JSON:API request was redirected: ${response.status} ${url}. Check DRUPAL_BASE_URL and the Cloudflare Access service token.`);
    }
    if (!response.ok) {
      throw new Error(`JSON:API request failed: ${response.status} ${url}`);
    }
    const body = await response.json();
    resources.push(...body.data);
    url = body.links?.next?.href;
  }
  return resources;
}

let acsCache: Promise<Map<string, AcsTerm>> | undefined;

/**
 * All published ACS terms, by term ID.
 */
export function getAcsTerms(): Promise<Map<string, AcsTerm>> {
  acsCache ??= (async () => {
    const fields = 'name,description,field_acs_code,path,weight,parent';
    const rows = await fetchAll(`/jsonapi/taxonomy_term/acs?fields[taxonomy_term--acs]=${fields}&sort=weight`);
    const terms = new Map<string, AcsTerm>();
    for (const row of rows) {
      const code: string = row.attributes.field_acs_code;
      const parent = row.relationships?.parent?.data?.[0];
      const depth = code.split('.').length;
      terms.set(row.id, {
        id: row.id,
        code,
        name: row.attributes.name,
        description: row.attributes.description?.value ?? '',
        path: row.attributes.path?.alias ?? null,
        weight: row.attributes.weight,
        parentId: parent && parent.id !== 'virtual' ? parent.id : null,
        level: depth === 2 ? 'area' : depth === 3 ? 'task' : 'element',
      });
    }
    return terms;
  })();
  return acsCache;
}

/**
 * The ACS task a term belongs to (the term itself if it is a task).
 */
export function taskOf(term: AcsTerm, terms: Map<string, AcsTerm>): AcsTerm | null {
  let current: AcsTerm | undefined = term;
  while (current && current.level !== 'task') {
    current = current.parentId ? terms.get(current.parentId) : undefined;
  }
  return current ?? null;
}

/**
 * The anchor of an ACS area on the ACS overview page: IR.VI becomes ir-vi.
 */
export function areaAnchor(area: AcsTerm): string {
  return area.code.toLowerCase().replace(/\./g, '-');
}

let questionCache: Promise<Question[]> | undefined;

/**
 * All published questions, sorted by question.
 */
export function getQuestions(): Promise<Question[]> {
  questionCache ??= (async () => {
    const terms = await getAcsTerms();
    const fields = [
      'title', 'path', 'field_short_answer', 'field_key_rule', 'field_common_mistake',
      'field_citations', 'field_acs_elements', 'field_flight_phase', 'field_last_checked',
    ].join(',');
    const rows = await fetchAll(`/jsonapi/node/oral_question?fields[node--oral_question]=${fields}&sort=title`);
    return rows.map((row) => {
      const a = row.attributes;
      const elementIds: string[] = (row.relationships?.field_acs_elements?.data ?? []).map((r: { id: string }) => r.id);
      return {
        id: row.id,
        question: a.title,
        path: a.path.alias,
        shortAnswer: a.field_short_answer,
        keyRule: a.field_key_rule || null,
        commonMistake: a.field_common_mistake || null,
        citations: (a.field_citations ?? []).map((c: { title: string; uri: string }) => ({ text: c.title, url: c.uri })),
        acsElements: elementIds.map((id) => terms.get(id)).filter((t): t is AcsTerm => Boolean(t)),
        flightPhases: a.field_flight_phase ?? [],
        lastChecked: a.field_last_checked,
      };
    });
  })();
  return questionCache;
}

/**
 * Formats a stored date (YYYY-MM-DD) as "December 21, 2026".
 */
export function formatDate(value: string): string {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
}
