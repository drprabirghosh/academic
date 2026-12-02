import { PublicationCategory } from '../types';

export interface DoiFetchResult {
  doi: string;
  title: string;
  authors: string[];
  editors?: string[];
  publicationName?: string;
  bookTitle?: string;
  publisher?: string;
  year?: number;
  volume?: string;
  issue?: string;
  pages?: string;
  articleNumber?: string;
  conferenceLocation?: string;
  conferenceDates?: string;
  onlineDate?: string;
  issn?: string;
  isbn?: string;
  publisherUrl?: string;
  suggestedCategory: PublicationCategory;
  source: 'crossref' | 'datacite';
  missingFields: string[];
}

const DOI_REGEX = /^10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+$/i;

export function normalizeDoi(raw: string): string {
  let cleaned = (raw || '').trim();
  if (!cleaned) return '';

  // Strip common URL & prefix forms
  cleaned = cleaned
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .trim();

  // Strip URL query/hash fragments if pasted from browser
  const qIndex = cleaned.indexOf('?');
  if (qIndex !== -1) cleaned = cleaned.slice(0, qIndex);
  const hIndex = cleaned.indexOf('#');
  if (hIndex !== -1) cleaned = cleaned.slice(0, hIndex);

  // Decode URI escapes if safe
  try {
    cleaned = decodeURIComponent(cleaned);
  } catch {
    // keep raw cleaned if malformed URI encoding
  }

  return cleaned.replace(/[.,;\s]+$/, '').trim();
}

export function isValidDoiFormat(doi: string): boolean {
  const normalized = normalizeDoi(doi);
  return DOI_REGEX.test(normalized);
}

function stripXmlAndEntities(input?: string): string {
  if (!input) return '';
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizePages(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().replace(/\s*[-–—]+\s*/g, '–');
  return trimmed || undefined;
}

function extractYearFromDateParts(dateObj?: { 'date-parts'?: number[][] }): number | undefined {
  const year = dateObj?.['date-parts']?.[0]?.[0];
  if (typeof year === 'number' && year >= 1900 && year <= 2100) {
    return year;
  }
  return undefined;
}

function formatDateParts(dateObj?: { 'date-parts'?: number[][] }): string | undefined {
  const parts = dateObj?.['date-parts']?.[0];
  if (!parts || parts.length === 0) return undefined;
  const [y, m, d] = parts;
  if (!y) return undefined;
  if (m && d) return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  if (m) return `${y}-${String(m).padStart(2, '0')}`;
  return String(y);
}

interface CrossrefPerson {
  given?: string;
  family?: string;
  name?: string;
}

function formatCrossrefPeople(people?: CrossrefPerson[]): string[] {
  if (!Array.isArray(people)) return [];
  return people
    .map((p) => {
      if (p.given && p.family) return `${p.given.trim()} ${p.family.trim()}`;
      if (p.family) return p.family.trim();
      if (p.given) return p.given.trim();
      if (p.name) return p.name.trim();
      return '';
    })
    .filter(Boolean);
}

async function fetchWithTimeout(url: string, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function mapCrossrefTypeToCategory(type?: string): PublicationCategory {
  const t = (type || '').toLowerCase();
  if (t === 'proceedings-article' || t === 'conference-paper' || t === 'proceedings') {
    return 'conferences';
  }
  if (t === 'book-chapter' || t === 'book-section' || t === 'chapter' || t === 'monograph') {
    return 'bookChapters';
  }
  if (t === 'patent') {
    return 'patents';
  }
  return 'journals';
}

function computeMissingFields(
  result: Omit<DoiFetchResult, 'missingFields'>,
  category: PublicationCategory
): string[] {
  const missing: string[] = [];
  if (!result.title) missing.push('Title');
  if (!result.authors.length) missing.push('Authors');
  if (!result.year) missing.push('Publication Year');

  if (category === 'journals') {
    if (!result.publicationName) missing.push('Journal Name');
    if (!result.volume) missing.push('Volume');
    if (!result.issue) missing.push('Issue');
    if (!result.pages && !result.articleNumber) missing.push('Pages / Article Number');
  } else if (category === 'conferences') {
    if (!result.publicationName) missing.push('Conference / Proceedings Name');
    if (!result.conferenceLocation) missing.push('Conference Location');
    if (!result.pages && !result.articleNumber) missing.push('Pages');
  } else if (category === 'bookChapters') {
    if (!result.bookTitle && !result.publicationName) missing.push('Book Title');
    if (!result.publisher) missing.push('Publisher');
    if (!result.pages) missing.push('Pages');
  }
  return missing;
}

async function fetchFromCrossref(
  doi: string,
  preferredCategory?: PublicationCategory
): Promise<DoiFetchResult> {
  const url = `https://api.crossref.org/works/${encodeURIComponent(doi)}`;
  const res = await fetchWithTimeout(url, 10000);
  if (!res.ok) {
    throw new Error(`Crossref responded with status ${res.status}`);
  }
  const json = await res.json();
  const msg = json?.message;
  if (!msg) {
    throw new Error('Crossref returned an empty metadata payload.');
  }

  const suggestedCategory = mapCrossrefTypeToCategory(msg.type);
  const effectiveCategory = preferredCategory || suggestedCategory;

  const title = stripXmlAndEntities(Array.isArray(msg.title) ? msg.title[0] : msg.title);
  const subtitle = stripXmlAndEntities(Array.isArray(msg.subtitle) ? msg.subtitle[0] : msg.subtitle);
  const fullTitle = subtitle && !title.includes(subtitle) ? `${title}: ${subtitle}` : title;

  const authors = formatCrossrefPeople(msg.author);
  const editors = formatCrossrefPeople(msg.editor);

  const containerTitle = stripXmlAndEntities(
    Array.isArray(msg['container-title']) ? msg['container-title'][0] : msg['container-title']
  );
  const eventName = stripXmlAndEntities(msg.event?.name);

  const year =
    extractYearFromDateParts(msg['published-print']) ??
    extractYearFromDateParts(msg['published-online']) ??
    extractYearFromDateParts(msg.published) ??
    extractYearFromDateParts(msg.issued) ??
    extractYearFromDateParts(msg.created);

  const onlineDate = formatDateParts(msg['published-online']);
  const conferenceStart = formatDateParts(msg.event?.start);
  const conferenceEnd = formatDateParts(msg.event?.end);
  const conferenceDates =
    conferenceStart && conferenceEnd && conferenceStart !== conferenceEnd
      ? `${conferenceStart} to ${conferenceEnd}`
      : conferenceStart;

  const pages = normalizePages(msg.page);
  const articleNumber = msg['article-number'] ? String(msg['article-number']).trim() : undefined;
  const issn = Array.isArray(msg.ISSN) && msg.ISSN.length > 0 ? String(msg.ISSN[0]) : undefined;
  const isbn = Array.isArray(msg.ISBN) && msg.ISBN.length > 0 ? String(msg.ISBN[0]) : undefined;

  const base: Omit<DoiFetchResult, 'missingFields'> = {
    doi: normalizeDoi(msg.DOI || doi),
    title: fullTitle,
    authors,
    ...(editors.length > 0 ? { editors } : {}),
    ...(suggestedCategory === 'bookChapters' || effectiveCategory === 'bookChapters'
      ? { bookTitle: containerTitle || undefined, publicationName: containerTitle || undefined }
      : { publicationName: containerTitle || eventName || undefined }),
    ...(msg.publisher ? { publisher: stripXmlAndEntities(msg.publisher) } : {}),
    ...(year ? { year } : {}),
    ...(msg.volume ? { volume: String(msg.volume).trim() } : {}),
    ...(msg.issue ? { issue: String(msg.issue).trim() } : {}),
    ...(pages ? { pages } : {}),
    ...(articleNumber ? { articleNumber } : {}),
    ...(msg.event?.location ? { conferenceLocation: stripXmlAndEntities(msg.event.location) } : {}),
    ...(conferenceDates ? { conferenceDates } : {}),
    ...(onlineDate ? { onlineDate } : {}),
    ...(issn ? { issn } : {}),
    ...(isbn ? { isbn } : {}),
    publisherUrl: msg.URL || `https://doi.org/${doi}`,
    suggestedCategory,
    source: 'crossref',
  };

  return {
    ...base,
    missingFields: computeMissingFields(base, effectiveCategory),
  };
}

interface DataCiteCreator {
  name?: string;
  givenName?: string;
  familyName?: string;
}

async function fetchFromDataCite(
  doi: string,
  preferredCategory?: PublicationCategory
): Promise<DoiFetchResult> {
  const url = `https://api.datacite.org/dois/${encodeURIComponent(doi)}`;
  const res = await fetchWithTimeout(url, 10000);
  if (!res.ok) {
    throw new Error(`DataCite responded with status ${res.status}`);
  }
  const json = await res.json();
  const attrs = json?.data?.attributes;
  if (!attrs) {
    throw new Error('DataCite returned an empty metadata payload.');
  }

  const title = stripXmlAndEntities(attrs.titles?.[0]?.title);
  const creators: DataCiteCreator[] = Array.isArray(attrs.creators) ? attrs.creators : [];
  const authors = creators
    .map((c) => {
      if (c.givenName && c.familyName) return `${c.givenName.trim()} ${c.familyName.trim()}`;
      if (c.name) {
        // DataCite often stores "Last, First"
        const parts = c.name.split(',').map((s) => s.trim());
        if (parts.length === 2 && parts[0] && parts[1]) {
          return `${parts[1]} ${parts[0]}`;
        }
        return c.name.trim();
      }
      return '';
    })
    .filter(Boolean);

  const resourceType = String(attrs.types?.resourceTypeGeneral || '').toLowerCase();
  const suggestedCategory: PublicationCategory =
    resourceType.includes('conference') || resourceType.includes('proceeding')
      ? 'conferences'
      : resourceType.includes('chapter') || resourceType.includes('book')
        ? 'bookChapters'
        : 'journals';
  const effectiveCategory = preferredCategory || suggestedCategory;

  const year =
    typeof attrs.publicationYear === 'number' && attrs.publicationYear >= 1900
      ? attrs.publicationYear
      : undefined;

  const container = attrs.container || {};
  const pages =
    container.firstPage && container.lastPage
      ? `${container.firstPage}–${container.lastPage}`
      : normalizePages(container.firstPage);

  const base: Omit<DoiFetchResult, 'missingFields'> = {
    doi: normalizeDoi(attrs.doi || doi),
    title,
    authors,
    ...(container.title ? { publicationName: stripXmlAndEntities(container.title) } : {}),
    ...(attrs.publisher ? { publisher: stripXmlAndEntities(attrs.publisher) } : {}),
    ...(year ? { year } : {}),
    ...(container.volume ? { volume: String(container.volume).trim() } : {}),
    ...(container.issue ? { issue: String(container.issue).trim() } : {}),
    ...(pages ? { pages } : {}),
    publisherUrl: attrs.url || `https://doi.org/${doi}`,
    suggestedCategory,
    source: 'datacite',
  };

  return {
    ...base,
    missingFields: computeMissingFields(base, effectiveCategory),
  };
}

export async function fetchDoiMetadata(
  rawDoi: string,
  preferredCategory?: PublicationCategory
): Promise<DoiFetchResult> {
  const doi = normalizeDoi(rawDoi);
  if (!doi) {
    throw new Error('Please enter a DOI before fetching metadata.');
  }
  if (!isValidDoiFormat(doi)) {
    throw new Error('Invalid DOI format. Expected format like 10.1109/TAP.2025.1234567 or https://doi.org/10.xxxx/...');
  }

  try {
    return await fetchFromCrossref(doi, preferredCategory);
  } catch (crossrefErr) {
    try {
      return await fetchFromDataCite(doi, preferredCategory);
    } catch (dataciteErr) {
      const msg =
        crossrefErr instanceof Error && crossrefErr.name === 'AbortError'
          ? 'Metadata lookup timed out after 10 seconds.'
          : dataciteErr instanceof Error
            ? dataciteErr.message
            : 'Unable to retrieve metadata for this DOI.';
      throw new Error(`${msg} You can still enter the publication details manually below.`);
    }
  }
}
