// Page titles and JSON-LD, following the patterns in CLAUDE.md.

import { ACS_FRAMEWORK, type AcsTerm, type Question } from './drupal';

export const SITE_NAME = 'ifrpilot';
export const SITE_URL = 'https://ifrpilot.net';

const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'if', 'in', 'nor', 'of', 'on', 'or', 'per', 'the', 'to', 'via', 'vs']);

/**
 * Title case for headings in titles: "When Do You Need an IFR Alternate?".
 * Words already in capitals (IFR, DA, IMC) are kept.
 */
export function titleCase(text: string): string {
  const words = text.split(' ');
  return words
    .map((word, i) => {
      const capitalize = (part: string) => (part === part.toUpperCase() ? part : part.charAt(0).toUpperCase() + part.slice(1));
      const bare = word.toLowerCase().replace(/[^a-z]/g, '');
      const first = i === 0 || /[.?:]$/.test(words[i - 1] ?? '');
      if (!first && i !== words.length - 1 && SMALL_WORDS.has(bare) && word === word.toLowerCase()) {
        return word;
      }
      return word.split('-').map(capitalize).join('-');
    })
    .join(' ');
}

/**
 * The main citation for a title: the first citation, without paragraph
 * letters, so "14 CFR 91.169(a)(2)" becomes "14 CFR 91.169".
 */
export function mainCitation(question: Question): string | null {
  const first = question.citations[0]?.text;
  return first ? first.replace(/(\([0-9a-zA-Z]+\))+$/, '').trim() : null;
}

export function questionTitle(question: Question): string {
  const citation = mainCitation(question);
  return citation ? `${titleCase(question.question)} (${citation})` : titleCase(question.question);
}

export function taskTitle(task: AcsTerm): string {
  return `${task.code} ${task.name}: Instrument Checkride Questions`;
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.name,
      item: `${SITE_URL}${crumb.path}`,
    })),
  };
}

export function questionJsonLd(question: Question) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: `${SITE_URL}${question.path}`,
    name: questionTitle(question),
    dateModified: question.lastChecked,
    mainEntity: {
      '@type': 'Question',
      name: question.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: question.shortAnswer,
      },
    },
    educationalAlignment: question.acsElements.map((element) => ({
      '@type': 'AlignmentObject',
      alignmentType: 'assesses',
      educationalFramework: ACS_FRAMEWORK,
      targetName: element.code,
      targetDescription: element.description || element.name,
    })),
    citation: question.citations.map((citation) => ({
      '@type': 'CreativeWork',
      name: citation.text,
      url: citation.url,
    })),
  };
}

export function taskJsonLd(task: AcsTerm, questions: Question[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: `${SITE_URL}${task.path}`,
    name: taskTitle(task),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: questions.map((question, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: question.question,
        url: `${SITE_URL}${question.path}`,
      })),
    },
  };
}
