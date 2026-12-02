import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/firebase';
import { PatentStatus, PublicationCategory, ResearchPublication } from '../../types';
import { makeId } from '../../utils/helpers';
import { fetchDoiMetadata, normalizeDoi } from '../../utils/doiService';
import { generateIeeeReference } from '../../utils/ieeeCitation';

const CATEGORY_TABS: { id: PublicationCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Publications' },
  { id: 'journals', label: 'Journals' },
  { id: 'conferences', label: 'Conferences' },
  { id: 'bookChapters', label: 'Book Chapters' },
  { id: 'patents', label: 'Patents' },
];

const CATEGORY_LABEL: Record<PublicationCategory, string> = {
  journals: 'Journal',
  conferences: 'Conference',
  bookChapters: 'Book Chapter',
  patents: 'Patent',
};

const PATENT_STATUSES: PatentStatus[] = ['Filed', 'Published', 'Granted', 'Other'];

interface PubDraft {
  id: string;
  category: PublicationCategory;
  title: string;
  authors: string[];
  editors: string[];
  publicationName: string;
  bookTitle: string;
  publisher: string;
  year: number;
  volume: string;
  issue: string;
  pages: string;
  articleNumber: string;
  chapterNumber: string;
  conferenceLocation: string;
  conferenceDates: string;
  onlineDate: string;
  doi: string;
  isbn: string;
  issn: string;
  patentNumber: string;
  applicationNumber: string;
  patentAuthority: string;
  filingDate: string;
  publicationDate: string;
  grantDate: string;
  patentStatus: PatentStatus;
  referenceText: string;
  publisherUrl: string;
  notes: string;
  metadataSource: 'crossref' | 'datacite' | 'manual';
  published: boolean;
  displayOrder: number;
  createdAt?: unknown;
}

function emptyDraft(category: PublicationCategory): PubDraft {
  return {
    id: makeId('pub'),
    category,
    title: '',
    authors: [''],
    editors: [],
    publicationName: '',
    bookTitle: '',
    publisher: '',
    year: new Date().getFullYear(),
    volume: '',
    issue: '',
    pages: '',
    articleNumber: '',
    chapterNumber: '',
    conferenceLocation: '',
    conferenceDates: '',
    onlineDate: '',
    doi: '',
    isbn: '',
    issn: '',
    patentNumber: '',
    applicationNumber: '',
    patentAuthority: '',
    filingDate: '',
    publicationDate: '',
    grantDate: '',
    patentStatus: 'Filed',
    referenceText: '',
    publisherUrl: '',
    notes: '',
    metadataSource: 'manual',
    published: true,
    displayOrder: Date.now(),
  };
}

function pubToDraft(pub: ResearchPublication): PubDraft {
  return {
    id: pub.id,
    category: pub.category,
    title: pub.title || '',
    authors: pub.authors && pub.authors.length > 0 ? [...pub.authors] : [''],
    editors: pub.editors ? [...pub.editors] : [],
    publicationName: pub.publicationName || '',
    bookTitle: pub.bookTitle || '',
    publisher: pub.publisher || '',
    year: pub.year || new Date().getFullYear(),
    volume: pub.volume || '',
    issue: pub.issue || '',
    pages: pub.pages || '',
    articleNumber: pub.articleNumber || '',
    chapterNumber: pub.chapterNumber || '',
    conferenceLocation: pub.conferenceLocation || '',
    conferenceDates: pub.conferenceDates || '',
    onlineDate: pub.onlineDate || '',
    doi: pub.doi || '',
    isbn: pub.isbn || '',
    issn: pub.issn || '',
    patentNumber: pub.patentNumber || '',
    applicationNumber: pub.applicationNumber || '',
    patentAuthority: pub.patentAuthority || '',
    filingDate: pub.filingDate || '',
    publicationDate: pub.publicationDate || '',
    grantDate: pub.grantDate || '',
    patentStatus: pub.patentStatus || 'Filed',
    referenceText: pub.referenceText || generateIeeeReference(pub),
    publisherUrl: pub.publisherUrl || '',
    notes: pub.notes || '',
    metadataSource: pub.metadataSource || 'manual',
    published: pub.published,
    displayOrder: pub.displayOrder ?? Date.now(),
    createdAt: pub.createdAt,
  };
}

function draftToCitationInput(d: PubDraft): Partial<ResearchPublication> {
  return {
    category: d.category,
    title: d.title,
    authors: d.authors.map((a) => a.trim()).filter(Boolean),
    editors: d.editors.map((e) => e.trim()).filter(Boolean),
    publicationName: d.publicationName,
    bookTitle: d.bookTitle,
    publisher: d.publisher,
    year: Number(d.year) || new Date().getFullYear(),
    volume: d.volume,
    issue: d.issue,
    pages: d.pages,
    articleNumber: d.articleNumber,
    chapterNumber: d.chapterNumber,
    conferenceLocation: d.conferenceLocation,
    conferenceDates: d.conferenceDates,
    onlineDate: d.onlineDate,
    doi: normalizeDoi(d.doi),
    isbn: d.isbn,
    issn: d.issn,
    patentNumber: d.patentNumber,
    applicationNumber: d.applicationNumber,
    patentAuthority: d.patentAuthority,
    filingDate: d.filingDate,
    publicationDate: d.publicationDate,
    grantDate: d.grantDate,
    patentStatus: d.category === 'patents' ? d.patentStatus : undefined,
    publisherUrl: d.publisherUrl,
  };
}

export const AdminPublicationsManager: React.FC = () => {
  const { publications, refreshPublicData } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<PublicationCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'year_desc' | 'year_asc' | 'recent'>('year_desc');

  // Editor state
  const [draft, setDraft] = useState<PubDraft | null>(null);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [abbreviateVenue, setAbbreviateVenue] = useState(false);
  const [manualReferenceOverride, setManualReferenceOverride] = useState(false);
  const [showMetadataFields, setShowMetadataFields] = useState(true);

  // DOI retrieval state
  const [fetchingDoi, setFetchingDoi] = useState(false);
  const [doiNotice, setDoiNotice] = useState<{
    type: 'success' | 'error';
    message: string;
    missingFields?: string[];
  } | null>(null);

  // Modals & operation feedback
  const [viewingPub, setViewingPub] = useState<ResearchPublication | null>(null);
  const [deletingPub, setDeletingPub] = useState<ResearchPublication | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const countsByCategory = useMemo(() => {
    const counts: Record<PublicationCategory | 'all', number> = {
      all: publications.length,
      journals: 0,
      conferences: 0,
      bookChapters: 0,
      patents: 0,
    };
    for (const p of publications) {
      if (counts[p.category] !== undefined) counts[p.category] += 1;
    }
    return counts;
  }, [publications]);

  const filteredPublications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = publications.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      const text = [
        p.title,
        p.authors.join(' '),
        p.publicationName || '',
        p.bookTitle || '',
        p.doi || '',
        p.patentNumber || '',
        String(p.year),
      ]
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });

    list.sort((a, b) => {
      if (sortBy === 'year_asc') {
        if (a.year !== b.year) return a.year - b.year;
        return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
      }
      if (sortBy === 'recent') {
        return (b.displayOrder ?? 0) - (a.displayOrder ?? 0);
      }
      if (b.year !== a.year) return b.year - a.year;
      return (b.displayOrder ?? 0) - (a.displayOrder ?? 0);
    });
    return list;
  }, [publications, categoryFilter, searchQuery, sortBy]);

  // Live computed IEEE reference unless admin toggled manual override
  const computedReference = useMemo(() => {
    if (!draft) return '';
    return generateIeeeReference(draftToCitationInput(draft), { abbreviateVenue });
  }, [draft, abbreviateVenue]);

  const effectiveReference = manualReferenceOverride && draft ? draft.referenceText : computedReference;

  // Duplicate DOI detection
  const duplicateDoiMatch = useMemo(() => {
    if (!draft) return null;
    const norm = normalizeDoi(draft.doi).toLowerCase();
    if (!norm) return null;
    return (
      publications.find(
        (p) => p.id !== draft.id && p.doi && normalizeDoi(p.doi).toLowerCase() === norm
      ) || null
    );
  }, [draft, publications]);

  const startAdd = (category: PublicationCategory) => {
    setDraft(emptyDraft(category));
    setIsNewRecord(true);
    setManualReferenceOverride(false);
    setAbbreviateVenue(false);
    setShowMetadataFields(true);
    setDoiNotice(null);
    setErrorMsg(null);
    setStatusMsg(null);
  };

  const startEdit = (pub: ResearchPublication) => {
    setDraft(pubToDraft(pub));
    setIsNewRecord(false);
    const auto = generateIeeeReference(pub);
    setManualReferenceOverride(Boolean(pub.referenceText && pub.referenceText.trim() !== auto.trim()));
    setAbbreviateVenue(false);
    setShowMetadataFields(true);
    setDoiNotice(null);
    setErrorMsg(null);
    setStatusMsg(null);
  };

  const handleFetchDoi = async () => {
    if (!draft) return;
    setDoiNotice(null);
    setErrorMsg(null);
    setFetchingDoi(true);
    try {
      const result = await fetchDoiMetadata(draft.doi, draft.category);
      const nextDraft: PubDraft = {
        ...draft,
        doi: result.doi,
        title: result.title || draft.title,
        authors: result.authors.length > 0 ? result.authors : draft.authors,
        editors: result.editors && result.editors.length > 0 ? result.editors : draft.editors,
        publicationName: result.publicationName || draft.publicationName,
        bookTitle: result.bookTitle || draft.bookTitle,
        publisher: result.publisher || draft.publisher,
        year: result.year || draft.year,
        volume: result.volume || '',
        issue: result.issue || '',
        pages: result.pages || '',
        articleNumber: result.articleNumber || '',
        conferenceLocation: result.conferenceLocation || '',
        conferenceDates: result.conferenceDates || '',
        onlineDate: result.onlineDate || '',
        issn: result.issn || '',
        isbn: result.isbn || '',
        publisherUrl: result.publisherUrl || `https://doi.org/${result.doi}`,
        metadataSource: result.source,
      };
      setDraft(nextDraft);
      setManualReferenceOverride(false);
      setShowMetadataFields(true);
      setDoiNotice({
        type: 'success',
        message: `Metadata retrieved from ${result.source === 'crossref' ? 'Crossref' : 'DataCite'} (${result.authors.length} author${result.authors.length === 1 ? '' : 's'}). Review and verify before saving.`,
        missingFields: result.missingFields,
      });
    } catch (err) {
      setDoiNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to fetch DOI metadata.',
      });
      setShowMetadataFields(true);
    } finally {
      setFetchingDoi(false);
    }
  };

  const handleSave = async (publishNow: boolean) => {
    if (!draft) return;
    setErrorMsg(null);
    setStatusMsg(null);

    const cleanAuthors = draft.authors.map((a) => a.trim()).filter(Boolean);
    const cleanEditors = draft.editors.map((e) => e.trim()).filter(Boolean);
    const cleanTitle = draft.title.trim();
    const numericYear = Number(draft.year);

    if (!cleanTitle) {
      setErrorMsg('Publication title is required.');
      return;
    }
    if (cleanAuthors.length === 0) {
      setErrorMsg('At least one author or inventor name is required.');
      return;
    }
    if (!Number.isFinite(numericYear) || numericYear < 1900 || numericYear > 2100) {
      setErrorMsg('Please enter a valid 4-digit publication year (1900–2100).');
      return;
    }

    const finalRef = (manualReferenceOverride ? draft.referenceText : computedReference).trim();
    if (!finalRef) {
      setErrorMsg('IEEE Reference preview cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      const normalizedDoi = normalizeDoi(draft.doi);
      // Build strictly whitelisted Firestore payload omitting empty/undefined keys
      const payload: Record<string, unknown> = {
        id: draft.id,
        category: draft.category,
        title: cleanTitle.slice(0, 500),
        authors: cleanAuthors.slice(0, 40),
        year: Math.trunc(numericYear),
        referenceText: finalRef.slice(0, 2000),
        metadataSource: draft.metadataSource || 'manual',
        published: publishNow,
        displayOrder: draft.displayOrder || Date.now(),
        createdAt: !isNewRecord && draft.createdAt ? draft.createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const optStrings: [string, string, number][] = [
        ['publicationName', draft.publicationName, 300],
        ['bookTitle', draft.bookTitle, 300],
        ['publisher', draft.publisher, 200],
        ['volume', draft.volume, 40],
        ['issue', draft.issue, 40],
        ['pages', draft.pages, 60],
        ['articleNumber', draft.articleNumber, 60],
        ['chapterNumber', draft.chapterNumber, 40],
        ['conferenceLocation', draft.conferenceLocation, 200],
        ['conferenceDates', draft.conferenceDates, 100],
        ['onlineDate', draft.onlineDate, 60],
        ['doi', normalizedDoi, 200],
        ['isbn', draft.isbn, 60],
        ['issn', draft.issn, 60],
        ['patentNumber', draft.patentNumber, 100],
        ['applicationNumber', draft.applicationNumber, 100],
        ['patentAuthority', draft.patentAuthority, 160],
        ['filingDate', draft.filingDate, 60],
        ['publicationDate', draft.publicationDate, 60],
        ['grantDate', draft.grantDate, 60],
        ['publisherUrl', draft.publisherUrl, 500],
        ['notes', draft.notes, 2000],
      ];

      for (const [key, val, maxLen] of optStrings) {
        const trimmed = (val || '').trim();
        if (trimmed) {
          payload[key] = trimmed.slice(0, maxLen);
        }
      }

      if (cleanEditors.length > 0) {
        payload.editors = cleanEditors.slice(0, 20);
      }
      if (draft.category === 'patents' && draft.patentStatus) {
        payload.patentStatus = draft.patentStatus;
      }

      await setDoc(doc(db, 'researchPublications', draft.id), payload);
      await refreshPublicData();
      setStatusMsg(
        publishNow
          ? 'Publication saved and published to Biography page.'
          : 'Publication saved as draft.'
      );
      setDraft(null);
      setIsNewRecord(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save publication.';
      setErrorMsg(`Save failed: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (pub: ResearchPublication) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await updateDoc(doc(db, 'researchPublications', pub.id), {
        published: !pub.published,
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      setStatusMsg(
        !pub.published
          ? `"${pub.title}" is now published on the Biography page.`
          : `"${pub.title}" moved to Drafts.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update publication status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPub) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await deleteDoc(doc(db, 'researchPublications', deletingPub.id));
      await refreshPublicData();
      setStatusMsg(`Deleted "${deletingPub.title}".`);
      setDeletingPub(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete publication.');
    } finally {
      setDeleting(false);
    }
  };

  // Author list editing helpers
  const updateAuthorAt = (idx: number, value: string) => {
    if (!draft) return;
    const next = [...draft.authors];
    next[idx] = value;
    setDraft({ ...draft, authors: next });
  };

  const moveAuthor = (idx: number, dir: -1 | 1) => {
    if (!draft) return;
    const target = idx + dir;
    if (target < 0 || target >= draft.authors.length) return;
    const next = [...draft.authors];
    [next[idx], next[target]] = [next[target], next[idx]];
    setDraft({ ...draft, authors: next });
  };

  const removeAuthorAt = (idx: number) => {
    if (!draft) return;
    if (draft.authors.length <= 1) {
      setDraft({ ...draft, authors: [''] });
      return;
    }
    setDraft({ ...draft, authors: draft.authors.filter((_, i) => i !== idx) });
  };

  // ============================================================================
  // RENDER ADD / EDIT FORM
  // ============================================================================
  if (draft) {
    const supportsDoiFetch =
      draft.category === 'journals' ||
      draft.category === 'conferences' ||
      draft.category === 'bookChapters';

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl font-semibold">
              {isNewRecord
                ? `Add ${CATEGORY_LABEL[draft.category]} Publication`
                : `Edit ${CATEGORY_LABEL[draft.category]} Publication`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {supportsDoiFetch
                ? 'Enter a DOI to automatically retrieve citation metadata, or fill details manually below.'
                : 'Enter complete patent details below to generate a clean IEEE-style citation.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraft(null);
              setErrorMsg(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <X className="w-3.5 h-3.5" /> Cancel
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        {/* Category Switcher + DOI Lookup Panel */}
        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Publication Category
              </label>
              <select
                value={draft.category}
                onChange={(e) => {
                  setDraft({ ...draft, category: e.target.value as PublicationCategory });
                  setManualReferenceOverride(false);
                }}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
              >
                <option value="journals">Journals</option>
                <option value="conferences">Conferences</option>
                <option value="bookChapters">Book Chapters</option>
                <option value="patents">Patents</option>
              </select>
            </div>

            {supportsDoiFetch && (
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  DOI {draft.category === 'bookChapters' ? '(Optional)' : '(e.g., 10.1109/TAP.2025.1234567 or https://doi.org/...)'}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={draft.doi}
                    onChange={(e) => setDraft({ ...draft, doi: e.target.value })}
                    placeholder="10.1109/TAP.2025.1234567 or https://doi.org/10.1109/..."
                    className="flex-1 px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)] font-mono-tabular"
                  />
                  <button
                    type="button"
                    disabled={fetchingDoi || !draft.doi.trim()}
                    onClick={() => void handleFetchDoi()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-50 shrink-0"
                  >
                    {fetchingDoi ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Fetching...
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        Fetch Publication Details
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Duplicate DOI Warning */}
          {duplicateDoiMatch && (
            <div className="p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <span className="font-semibold">Duplicate DOI detected:</span> A publication with this DOI already exists (
                  <em>{duplicateDoiMatch.title}</em>, {duplicateDoiMatch.year}).
                </div>
              </div>
              <button
                type="button"
                onClick={() => startEdit(duplicateDoiMatch)}
                className="px-2.5 py-1 rounded border border-amber-400 dark:border-amber-700 font-medium hover:bg-amber-100 dark:hover:bg-amber-900/40"
              >
                Edit Existing Record
              </button>
            </div>
          )}

          {/* DOI Lookup Result Banner */}
          {doiNotice && (
            <div
              className={`p-3 rounded-md border text-xs space-y-1.5 ${
                doiNotice.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
                  : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
              }`}
            >
              <p className="font-medium">{doiNotice.message}</p>
              {doiNotice.missingFields && doiNotice.missingFields.length > 0 && (
                <p className="text-[11px] opacity-90">
                  Not provided in DOI registry ({doiNotice.missingFields.join(', ')}) — left blank so you can fill them manually if available.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Retrieved / Editable Metadata Section */}
        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-semibold text-sm text-[var(--text-primary)]">
                {draft.metadataSource !== 'manual' ? 'Retrieved Metadata' : 'Publication Metadata'}
              </h3>
              <p className="text-xs text-slate-500">
                All fields below are editable before saving.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMetadataFields((v) => !v)}
              className="text-xs font-medium text-[var(--color-accent)] hover:underline"
            >
              {showMetadataFields ? 'Collapse Metadata' : 'Edit Metadata'}
            </button>
          </div>

          {showMetadataFields && (
            <div className="space-y-4">
              {/* Title & Year */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {draft.category === 'bookChapters'
                      ? 'Chapter Title *'
                      : draft.category === 'patents'
                        ? 'Patent Title *'
                        : 'Paper Title *'}
                  </label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="Enter exact publication title"
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Publication Year *
                  </label>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    value={draft.year}
                    onChange={(e) => setDraft({ ...draft, year: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)] font-mono-tabular"
                  />
                </div>
              </div>

              {/* Ordered Authors / Inventors List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {draft.category === 'patents'
                      ? 'Inventors (exact order preserved) *'
                      : 'Authors (exact order preserved; never truncated) *'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, authors: [...draft.authors, ''] })}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent)] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Author
                  </button>
                </div>
                <div className="space-y-2">
                  {draft.authors.map((author, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-xs font-mono-tabular text-slate-400 w-5 text-right shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={author}
                        onChange={(e) => updateAuthorAt(idx, e.target.value)}
                        placeholder="e.g., Prabir Ghosh"
                        className="flex-1 px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                      />
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveAuthor(idx, -1)}
                        className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draft.authors.length - 1}
                        onClick={() => moveAuthor(idx, 1)}
                        className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAuthorAt(idx)}
                        className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Category-Specific Metadata Fields */}
              {draft.category === 'journals' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Journal Name
                    </label>
                    <input
                      type="text"
                      value={draft.publicationName}
                      onChange={(e) => setDraft({ ...draft, publicationName: e.target.value })}
                      placeholder="e.g., IEEE Transactions on Antennas and Propagation"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Volume
                    </label>
                    <input
                      type="text"
                      value={draft.volume}
                      onChange={(e) => setDraft({ ...draft, volume: e.target.value })}
                      placeholder="e.g., 73"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Issue / Number
                    </label>
                    <input
                      type="text"
                      value={draft.issue}
                      onChange={(e) => setDraft({ ...draft, issue: e.target.value })}
                      placeholder="e.g., 4"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Page Range
                    </label>
                    <input
                      type="text"
                      value={draft.pages}
                      onChange={(e) => setDraft({ ...draft, pages: e.target.value })}
                      placeholder="e.g., 1024–1036"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Article Number (if no pages)
                    </label>
                    <input
                      type="text"
                      value={draft.articleNumber}
                      onChange={(e) => setDraft({ ...draft, articleNumber: e.target.value })}
                      placeholder="e.g., 110421"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      ISSN
                    </label>
                    <input
                      type="text"
                      value={draft.issn}
                      onChange={(e) => setDraft({ ...draft, issn: e.target.value })}
                      placeholder="e.g., 0018-926X"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Online Date
                    </label>
                    <input
                      type="text"
                      value={draft.onlineDate}
                      onChange={(e) => setDraft({ ...draft, onlineDate: e.target.value })}
                      placeholder="YYYY-MM-DD"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                </div>
              )}

              {draft.category === 'conferences' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Conference / Proceedings Name
                    </label>
                    <input
                      type="text"
                      value={draft.publicationName}
                      onChange={(e) => setDraft({ ...draft, publicationName: e.target.value })}
                      placeholder="e.g., IEEE International Conference on Communications (ICC)"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Conference Location
                    </label>
                    <input
                      type="text"
                      value={draft.conferenceLocation}
                      onChange={(e) => setDraft({ ...draft, conferenceLocation: e.target.value })}
                      placeholder="e.g., Rome, Italy"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Conference Dates
                    </label>
                    <input
                      type="text"
                      value={draft.conferenceDates}
                      onChange={(e) => setDraft({ ...draft, conferenceDates: e.target.value })}
                      placeholder="e.g., May 28–June 1, 2025"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Page Range
                    </label>
                    <input
                      type="text"
                      value={draft.pages}
                      onChange={(e) => setDraft({ ...draft, pages: e.target.value })}
                      placeholder="e.g., 1–6"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Publisher
                    </label>
                    <input
                      type="text"
                      value={draft.publisher}
                      onChange={(e) => setDraft({ ...draft, publisher: e.target.value })}
                      placeholder="e.g., IEEE"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      ISBN
                    </label>
                    <input
                      type="text"
                      value={draft.isbn}
                      onChange={(e) => setDraft({ ...draft, isbn: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                </div>
              )}

              {draft.category === 'bookChapters' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Book Title
                    </label>
                    <input
                      type="text"
                      value={draft.bookTitle}
                      onChange={(e) => setDraft({ ...draft, bookTitle: e.target.value })}
                      placeholder="e.g., Advances in Networked Control Systems"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Publisher
                    </label>
                    <input
                      type="text"
                      value={draft.publisher}
                      onChange={(e) => setDraft({ ...draft, publisher: e.target.value })}
                      placeholder="e.g., Springer"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Editor(s) (semicolon-separated)
                    </label>
                    <input
                      type="text"
                      value={draft.editors.join('; ')}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          editors: e.target.value
                            .split(';')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="e.g., A. K. Verma; S. Patel"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Chapter Number
                    </label>
                    <input
                      type="text"
                      value={draft.chapterNumber}
                      onChange={(e) => setDraft({ ...draft, chapterNumber: e.target.value })}
                      placeholder="e.g., 5"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Page Range
                    </label>
                    <input
                      type="text"
                      value={draft.pages}
                      onChange={(e) => setDraft({ ...draft, pages: e.target.value })}
                      placeholder="e.g., 101–128"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      ISBN
                    </label>
                    <input
                      type="text"
                      value={draft.isbn}
                      onChange={(e) => setDraft({ ...draft, isbn: e.target.value })}
                      placeholder="e.g., 978-3-030-..."
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                </div>
              )}

              {draft.category === 'patents' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Patent Office / Authority
                    </label>
                    <input
                      type="text"
                      value={draft.patentAuthority}
                      onChange={(e) => setDraft({ ...draft, patentAuthority: e.target.value })}
                      placeholder="e.g., Indian Patent Office / USPTO"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Patent Number
                    </label>
                    <input
                      type="text"
                      value={draft.patentNumber}
                      onChange={(e) => setDraft({ ...draft, patentNumber: e.target.value })}
                      placeholder="e.g., IN 456789"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Application Number
                    </label>
                    <input
                      type="text"
                      value={draft.applicationNumber}
                      onChange={(e) => setDraft({ ...draft, applicationNumber: e.target.value })}
                      placeholder="e.g., 202431012345"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Patent Status
                    </label>
                    <select
                      value={draft.patentStatus}
                      onChange={(e) =>
                        setDraft({ ...draft, patentStatus: e.target.value as PatentStatus })
                      }
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    >
                      {PATENT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Filing Date
                    </label>
                    <input
                      type="text"
                      value={draft.filingDate}
                      onChange={(e) => setDraft({ ...draft, filingDate: e.target.value })}
                      placeholder="e.g., 2024-03-14"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Publication Date
                    </label>
                    <input
                      type="text"
                      value={draft.publicationDate}
                      onChange={(e) => setDraft({ ...draft, publicationDate: e.target.value })}
                      placeholder="e.g., 2024-09-20"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Grant Date (if granted)
                    </label>
                    <input
                      type="text"
                      value={draft.grantDate}
                      onChange={(e) => setDraft({ ...draft, grantDate: e.target.value })}
                      placeholder="e.g., 2025-11-05"
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    />
                  </div>
                </div>
              )}

              {/* Publisher / External URL & Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {draft.category === 'patents'
                      ? 'Patent Registry URL (Optional)'
                      : 'Publisher / Article URL (Optional)'}
                  </label>
                  <input
                    type="url"
                    value={draft.publisherUrl}
                    onChange={(e) => setDraft({ ...draft, publisherUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Admin Notes (Optional, internal reference)
                  </label>
                  <input
                    type="text"
                    value={draft.notes}
                    onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                    placeholder="Indexing info (e.g., SCI-E, Scopus) or notes"
                    className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live IEEE Reference Preview */}
        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[var(--color-accent)]" />
              IEEE Reference Preview
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {(draft.category === 'journals' || draft.category === 'conferences') && (
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={abbreviateVenue}
                    onChange={(e) => {
                      setAbbreviateVenue(e.target.checked);
                      setManualReferenceOverride(false);
                    }}
                  />
                  Abbreviate Venue (IEEE style)
                </label>
              )}
              <button
                type="button"
                onClick={() => {
                  if (manualReferenceOverride) {
                    setManualReferenceOverride(false);
                  } else {
                    setDraft({ ...draft, referenceText: computedReference });
                    setManualReferenceOverride(true);
                  }
                }}
                className="inline-flex items-center gap-1 text-[var(--color-accent)] hover:underline font-medium"
              >
                {manualReferenceOverride ? (
                  <>
                    <RefreshCw className="w-3 h-3" /> Reset to Auto-Generated
                  </>
                ) : (
                  <>
                    <Edit3 className="w-3 h-3" /> Edit Reference Manually
                  </>
                )}
              </button>
            </div>
          </div>

          {manualReferenceOverride ? (
            <textarea
              rows={3}
              value={draft.referenceText}
              onChange={(e) => setDraft({ ...draft, referenceText: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-canvas)] leading-relaxed"
            />
          ) : (
            <div className="p-3.5 rounded-md bg-[var(--bg-canvas)] border border-slate-200 dark:border-slate-800 text-sm text-[var(--text-primary)] leading-relaxed">
              {effectiveReference || (
                <span className="text-slate-400 italic">
                  Enter publication title, authors, and year to preview the formatted IEEE citation.
                </span>
              )}
            </div>
          )}

          {draft.doi.trim() && (
            <p className="text-xs text-[var(--color-accent)]">
              DOI: https://doi.org/{normalizeDoi(draft.doi)}
            </p>
          )}
        </div>

        {/* Save Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setDraft(null);
              setErrorMsg(null);
            }}
            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-surface)] hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            Save as Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save & Publish'}
          </button>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER PUBLICATIONS LIST / MANAGEMENT DASHBOARD
  // ============================================================================
  return (
    <div className="space-y-6">
      {/* Header & Quick Add Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">Manage Research Publications</h2>
          <p className="text-xs text-slate-500 mt-1">
            Add, import via DOI, edit, and publish Journals, Conferences, Book Chapters, and Patents to your public Biography page.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => startAdd('journals')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90"
          >
            <Plus className="w-3.5 h-3.5" /> Add Journal
          </button>
          <button
            type="button"
            onClick={() => startAdd('conferences')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-surface)] hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add Conference
          </button>
          <button
            type="button"
            onClick={() => startAdd('bookChapters')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-surface)] hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add Book Chapter
          </button>
          <button
            type="button"
            onClick={() => startAdd('patents')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-surface)] hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add Patent
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-md bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {statusMsg}
          </span>
          <button type="button" onClick={() => setStatusMsg(null)} className="p-0.5 hover:opacity-70">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 dark:border-slate-800 gap-1">
        {CATEGORY_TABS.map((tab) => {
          const active = categoryFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium border-b-2 -mb-px transition-colors ${
                active
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)] dark:text-white dark:border-white'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label} ({countsByCategory[tab.id]})
            </button>
          );
        })}
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, author, year, or DOI..."
            className="w-full pl-9 pr-8 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'year_desc' | 'year_asc' | 'recent')}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
          >
            <option value="year_desc">Year (Newest First)</option>
            <option value="year_asc">Year (Oldest First)</option>
            <option value="recent">Recently Added</option>
          </select>
        </div>
      </div>

      {/* Publications Table */}
      {filteredPublications.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {publications.length === 0
              ? 'No research publications added yet.'
              : 'No publications match your current filter or search.'}
          </p>
          <p className="text-xs text-slate-500">
            Use the buttons above to add a Journal (via DOI), Conference (via DOI), Book Chapter, or Patent.
          </p>
        </div>
      ) : (
        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-slate-500 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4 font-medium w-20">Year</th>
                  <th className="py-3 px-4 font-medium">Publication &amp; IEEE Reference</th>
                  <th className="py-3 px-4 font-medium w-44">DOI / Identifier</th>
                  <th className="py-3 px-4 font-medium w-28">Visibility</th>
                  <th className="py-3 px-4 font-medium text-right w-44">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPublications.map((pub) => {
                  const cleanDoi = pub.doi ? normalizeDoi(pub.doi) : '';
                  const identifier =
                    cleanDoi || pub.patentNumber || pub.applicationNumber || pub.isbn || '—';

                  return (
                    <tr key={pub.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                      <td className="py-3.5 px-4 align-top font-mono-tabular font-semibold text-sm text-[var(--text-primary)]">
                        <div>{pub.year}</div>
                        <div className="text-[11px] font-sans font-normal text-slate-500 mt-0.5">
                          {CATEGORY_LABEL[pub.category]}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top space-y-1 max-w-xl">
                        <div className="font-semibold text-sm text-[var(--text-primary)] leading-snug">
                          {pub.title}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {pub.referenceText}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 align-top font-mono-tabular">
                        {cleanDoi ? (
                          <a
                            href={`https://doi.org/${cleanDoi}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[var(--color-accent)] hover:underline break-all"
                          >
                            <span>{cleanDoi}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-slate-500 break-all">{identifier}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <button
                          type="button"
                          onClick={() => void handleTogglePublish(pub)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border ${
                            pub.published
                              ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                          title="Click to toggle public visibility"
                        >
                          {pub.published ? (
                            <>
                              <Eye className="w-3 h-3" /> Published
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" /> Draft
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 align-top text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingPub(pub)}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="View details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(pub)}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Edit publication"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingPub(pub)}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                            title="Delete publication"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Publication Details Modal */}
      {viewingPub && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-xs font-medium text-[var(--color-accent)]">
                  {CATEGORY_LABEL[viewingPub.category]} · {viewingPub.year} ·{' '}
                  {viewingPub.published ? 'Published' : 'Draft'}
                </span>
                <h3 className="font-display text-lg font-semibold mt-1">{viewingPub.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingPub(null)}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                IEEE Reference
              </div>
              <p className="text-sm p-3 rounded-md bg-[var(--bg-canvas)] border border-slate-200 dark:border-slate-800 leading-relaxed">
                {viewingPub.referenceText}
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs pt-1">
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Authors / Inventors</dt>
                <dd className="font-medium text-[var(--text-primary)] mt-0.5">
                  {viewingPub.authors.join(', ')}
                </dd>
              </div>
              {viewingPub.publicationName && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Journal / Conference</dt>
                  <dd className="font-medium mt-0.5">{viewingPub.publicationName}</dd>
                </div>
              )}
              {viewingPub.bookTitle && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Book Title</dt>
                  <dd className="font-medium mt-0.5">{viewingPub.bookTitle}</dd>
                </div>
              )}
              {viewingPub.volume && (
                <div>
                  <dt className="text-slate-500">Volume / Issue</dt>
                  <dd className="font-medium mt-0.5">
                    Vol. {viewingPub.volume}
                    {viewingPub.issue ? `, No. ${viewingPub.issue}` : ''}
                  </dd>
                </div>
              )}
              {(viewingPub.pages || viewingPub.articleNumber) && (
                <div>
                  <dt className="text-slate-500">Pages / Article No.</dt>
                  <dd className="font-medium mt-0.5">
                    {viewingPub.pages || viewingPub.articleNumber}
                  </dd>
                </div>
              )}
              {viewingPub.doi && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">DOI</dt>
                  <dd className="mt-0.5">
                    <a
                      href={`https://doi.org/${normalizeDoi(viewingPub.doi)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--color-accent)] hover:underline inline-flex items-center gap-1"
                    >
                      https://doi.org/{normalizeDoi(viewingPub.doi)}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </dd>
                </div>
              )}
              {viewingPub.patentAuthority && (
                <div>
                  <dt className="text-slate-500">Patent Authority</dt>
                  <dd className="font-medium mt-0.5">{viewingPub.patentAuthority}</dd>
                </div>
              )}
              {viewingPub.patentNumber && (
                <div>
                  <dt className="text-slate-500">Patent Number</dt>
                  <dd className="font-medium mt-0.5">{viewingPub.patentNumber}</dd>
                </div>
              )}
              {viewingPub.applicationNumber && (
                <div>
                  <dt className="text-slate-500">Application Number</dt>
                  <dd className="font-medium mt-0.5">{viewingPub.applicationNumber}</dd>
                </div>
              )}
              {viewingPub.patentStatus && (
                <div>
                  <dt className="text-slate-500">Patent Status</dt>
                  <dd className="font-medium mt-0.5">{viewingPub.patentStatus}</dd>
                </div>
              )}
              {viewingPub.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Admin Notes</dt>
                  <dd className="mt-0.5">{viewingPub.notes}</dd>
                </div>
              )}
            </dl>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setViewingPub(null)}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingPub;
                  setViewingPub(null);
                  startEdit(target);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Publication
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingPub && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Delete Publication?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This will permanently remove <strong>&ldquo;{deletingPub.title}&rdquo;</strong> ({deletingPub.year}) from Firestore and the public Biography page. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingPub(null)}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
