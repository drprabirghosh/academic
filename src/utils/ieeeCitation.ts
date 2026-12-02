import { ResearchPublication } from '../types';
import { normalizeDoi } from './doiService';

const SURNAME_PARTICLES = new Set([
  'de',
  'del',
  'della',
  'di',
  'da',
  'dos',
  'das',
  'du',
  'la',
  'le',
  'van',
  'von',
  'der',
  'den',
  'ter',
  'ten',
  'al',
  'el',
  'bin',
  'ibn',
]);

function formatGivenTokenToInitials(token: string): string {
  const clean = token.trim();
  if (!clean) return '';

  // Already an initial with period, e.g. "P." or "R.K."
  if (/^([A-Za-z]\.)+$/.test(clean)) {
    return clean
      .split('.')
      .filter(Boolean)
      .map((ch) => `${ch.toUpperCase()}.`)
      .join(' ');
  }

  // Hyphenated given name, e.g. "Jean-Luc" -> "J.-L."
  if (clean.includes('-')) {
    return clean
      .split('-')
      .filter(Boolean)
      .map((part) => `${part[0].toUpperCase()}.`)
      .join('-');
  }

  // Compact initials without periods like "RK"
  if (/^[A-Z]{2,3}$/.test(clean)) {
    return clean
      .split('')
      .map((ch) => `${ch}.`)
      .join(' ');
  }

  return `${clean[0].toUpperCase()}.`;
}

/**
 * Formats a single author name into IEEE style: "F. M. Lastname".
 * Handles "First Last", "Last, First Middle", "F. M. Last", and hyphenated names.
 */
export function formatIeeeAuthor(rawName: string): string {
  const trimmed = (rawName || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';

  // Handle "Lastname, Firstname Middle" format
  if (trimmed.includes(',')) {
    const [familyRaw, givenRaw] = trimmed.split(',').map((s) => s.trim());
    if (familyRaw && givenRaw) {
      const initials = givenRaw
        .split(/\s+/)
        .filter(Boolean)
        .map(formatGivenTokenToInitials)
        .join(' ');
      return initials ? `${initials} ${familyRaw}` : familyRaw;
    }
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length === 1) return tokens[0];

  // Detect surname particles from the back (e.g. "A. B. van der Waals")
  let surnameStart = tokens.length - 1;
  while (surnameStart > 1 && SURNAME_PARTICLES.has(tokens[surnameStart - 1].toLowerCase())) {
    surnameStart -= 1;
  }

  const givenTokens = tokens.slice(0, surnameStart);
  const surname = tokens.slice(surnameStart).join(' ');
  const initials = givenTokens.map(formatGivenTokenToInitials).filter(Boolean).join(' ');
  return initials ? `${initials} ${surname}` : surname;
}

/**
 * Formats the complete author list in exact order without truncating with "et al.".
 */
export function formatIeeeAuthorList(authors: string[]): string {
  const formatted = (authors || []).map(formatIeeeAuthor).filter(Boolean);
  if (formatted.length === 0) return '';
  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]} and ${formatted[1]}`;
  return `${formatted.slice(0, -1).join(', ')}, and ${formatted[formatted.length - 1]}`;
}

const IEEE_WORD_ABBREVIATIONS: Record<string, string> = {
  transactions: 'Trans.',
  journal: 'J.',
  international: 'Int.',
  proceedings: 'Proc.',
  conference: 'Conf.',
  symposium: 'Symp.',
  communications: 'Commun.',
  communication: 'Commun.',
  engineering: 'Eng.',
  electronics: 'Electron.',
  electrical: 'Electr.',
  systems: 'Syst.',
  system: 'Syst.',
  technology: 'Technol.',
  technologies: 'Technol.',
  science: 'Sci.',
  sciences: 'Sci.',
  applications: 'Appl.',
  application: 'Appl.',
  letters: 'Lett.',
  magazine: 'Mag.',
  review: 'Rev.',
  computing: 'Comput.',
  computer: 'Comput.',
  networks: 'Netw.',
  network: 'Netw.',
  information: 'Inf.',
  processing: 'Process.',
  automatic: 'Autom.',
  automation: 'Autom.',
};

/**
 * Applies standard IEEE venue abbreviations while preserving technical acronyms (IEEE, ACM, IET, IoT, etc.).
 */
export function abbreviateVenueTitle(venue: string): string {
  const clean = (venue || '').trim();
  if (!clean) return '';

  return clean
    .split(/\s+/)
    .map((word) => {
      // Preserve technical acronyms and words with digits/uppercase sequences (e.g., IEEE, ACM, 5G, IoT)
      if (/^[A-Z0-9&\-/]{2,}$/.test(word)) return word;
      const match = word.match(/^([A-Za-z]+)(.*)$/);
      if (!match) return word;
      const [, core, trailing] = match;
      const abbr = IEEE_WORD_ABBREVIATIONS[core.toLowerCase()];
      if (!abbr) return word;
      // Avoid double periods like "Trans.."
      const cleanTrailing = trailing.startsWith('.') ? trailing.slice(1) : trailing;
      return `${abbr}${cleanTrailing}`;
    })
    .join(' ');
}

function ensureEndsWithPeriod(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return trimmed.endsWith('.') ? trimmed : `${trimmed}.`;
}

function quoteTitleWithComma(title: string): string {
  const clean = (title || '').trim().replace(/[.,]+$/, '');
  return clean ? `"${clean},"` : '';
}

export function generateIeeeReference(
  pub: Partial<ResearchPublication>,
  options?: { abbreviateVenue?: boolean }
): string {
  const category = pub.category || 'journals';
  const authorStr = formatIeeeAuthorList(pub.authors || []);
  const quotedTitle = quoteTitleWithComma(pub.title || '');
  const yearStr = pub.year ? String(pub.year) : '';
  const doi = pub.doi ? normalizeDoi(pub.doi) : '';

  const formatVenue = (raw?: string) => {
    const clean = (raw || '').trim();
    if (!clean) return '';
    return options?.abbreviateVenue ? abbreviateVenueTitle(clean) : clean;
  };

  if (category === 'journals') {
    const parts: string[] = [];
    if (authorStr) parts.push(authorStr);
    if (quotedTitle) parts.push(quotedTitle);
    const journal = formatVenue(pub.publicationName);
    if (journal) parts.push(journal);
    if (pub.volume?.trim()) parts.push(`vol. ${pub.volume.trim()}`);
    if (pub.issue?.trim()) parts.push(`no. ${pub.issue.trim()}`);
    if (pub.pages?.trim()) {
      parts.push(`pp. ${pub.pages.trim()}`);
    } else if (pub.articleNumber?.trim()) {
      parts.push(`Art. no. ${pub.articleNumber.trim()}`);
    }
    if (yearStr) parts.push(yearStr);
    if (doi) parts.push(`doi: ${doi}`);
    return ensureEndsWithPeriod(parts.join(', '));
  }

  if (category === 'conferences') {
    const parts: string[] = [];
    if (authorStr) parts.push(authorStr);
    if (quotedTitle) parts.push(quotedTitle);
    const conf = formatVenue(pub.publicationName);
    if (conf) {
      const startsWithProc = /^(in\s+)?(proc\.|proceedings)/i.test(conf);
      parts.push(startsWithProc ? (conf.toLowerCase().startsWith('in ') ? conf : `in ${conf}`) : `in Proc. ${conf}`);
    }
    if (pub.conferenceLocation?.trim()) parts.push(pub.conferenceLocation.trim());
    if (yearStr) parts.push(yearStr);
    if (pub.pages?.trim()) {
      parts.push(`pp. ${pub.pages.trim()}`);
    } else if (pub.articleNumber?.trim()) {
      parts.push(`Art. no. ${pub.articleNumber.trim()}`);
    }
    if (doi) parts.push(`doi: ${doi}`);
    return ensureEndsWithPeriod(parts.join(', '));
  }

  if (category === 'bookChapters') {
    const parts: string[] = [];
    if (authorStr) parts.push(authorStr);
    if (quotedTitle) parts.push(quotedTitle);
    const book = (pub.bookTitle || pub.publicationName || '').trim();
    if (book) parts.push(`in ${book}`);
    const editors = formatIeeeAuthorList(pub.editors || []);
    if (editors) parts.push(`${editors}, Ed.`);
    if (pub.publisher?.trim()) parts.push(pub.publisher.trim());
    if (yearStr) parts.push(yearStr);
    if (pub.chapterNumber?.trim()) parts.push(`ch. ${pub.chapterNumber.trim()}`);
    if (pub.pages?.trim()) parts.push(`pp. ${pub.pages.trim()}`);
    if (pub.isbn?.trim()) parts.push(`ISBN: ${pub.isbn.trim()}`);
    if (doi) parts.push(`doi: ${doi}`);
    return ensureEndsWithPeriod(parts.join(', '));
  }

  // Patents
  const parts: string[] = [];
  if (authorStr) parts.push(authorStr);
  if (quotedTitle) parts.push(quotedTitle);
  const patentLabel = [pub.patentAuthority?.trim(), pub.patentNumber?.trim() ? `Patent ${pub.patentNumber.trim()}` : '']
    .filter(Boolean)
    .join(' ');
  if (patentLabel) {
    parts.push(patentLabel);
  } else if (pub.applicationNumber?.trim()) {
    parts.push(`Application No. ${pub.applicationNumber.trim()}`);
  }
  if (pub.applicationNumber?.trim() && patentLabel) {
    parts.push(`Appl. No. ${pub.applicationNumber.trim()}`);
  }
  if (pub.patentStatus?.trim()) parts.push(`Status: ${pub.patentStatus.trim()}`);
  const dateToken =
    pub.grantDate?.trim() || pub.publicationDate?.trim() || pub.filingDate?.trim() || yearStr;
  if (dateToken) parts.push(dateToken);
  return ensureEndsWithPeriod(parts.join(', '));
}

export function publicationToBibtex(pub: ResearchPublication): string {
  const firstSurname = ((pub.authors?.[0] || 'author').split(/\s+/).pop() || 'author')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase();
  const citeKey = `${firstSurname}${pub.year || ''}_${pub.id.slice(-4)}`;
  const authorsBib = (pub.authors || []).join(' and ');

  const entryType =
    pub.category === 'journals'
      ? 'article'
      : pub.category === 'conferences'
        ? 'inproceedings'
        : pub.category === 'bookChapters'
          ? 'incollection'
          : 'misc';

  const lines: string[] = [`@${entryType}{${citeKey},`];
  if (authorsBib) lines.push(`  author = {${authorsBib}},`);
  if (pub.title) lines.push(`  title = {${pub.title}},`);

  if (pub.category === 'journals' && pub.publicationName) {
    lines.push(`  journal = {${pub.publicationName}},`);
  } else if (pub.category === 'conferences' && pub.publicationName) {
    lines.push(`  booktitle = {${pub.publicationName}},`);
  } else if (pub.category === 'bookChapters' && (pub.bookTitle || pub.publicationName)) {
    lines.push(`  booktitle = {${pub.bookTitle || pub.publicationName}},`);
  }

  if (pub.editors && pub.editors.length > 0) {
    lines.push(`  editor = {${pub.editors.join(' and ')}},`);
  }
  if (pub.publisher) lines.push(`  publisher = {${pub.publisher}},`);
  if (pub.year) lines.push(`  year = {${pub.year}},`);
  if (pub.volume) lines.push(`  volume = {${pub.volume}},`);
  if (pub.issue) lines.push(`  number = {${pub.issue}},`);
  if (pub.pages) lines.push(`  pages = {${pub.pages.replace(/–/g, '--')}},`);
  if (pub.isbn) lines.push(`  isbn = {${pub.isbn}},`);
  if (pub.issn) lines.push(`  issn = {${pub.issn}},`);
  if (pub.doi) lines.push(`  doi = {${normalizeDoi(pub.doi)}},`);
  if (pub.category === 'patents') {
    const how = [pub.patentAuthority, pub.patentNumber, pub.applicationNumber].filter(Boolean).join(', ');
    if (how) lines.push(`  howpublished = {${how}},`);
  }
  lines.push('}');
  return lines.join('\n');
}

export function exportCategoryText(pubs: ResearchPublication[]): string {
  return pubs.map((p, idx) => `${idx + 1}. ${p.referenceText || generateIeeeReference(p)}`).join('\n\n');
}

export function exportCategoryBibtex(pubs: ResearchPublication[]): string {
  return pubs.map(publicationToBibtex).join('\n\n');
}
