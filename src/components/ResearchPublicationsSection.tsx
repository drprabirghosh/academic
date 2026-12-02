import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PublicationCategory, ResearchPublication } from '../types';
import { normalizeDoi } from '../utils/doiService';
import {
  exportCategoryBibtex,
  exportCategoryText,
  generateIeeeReference,
} from '../utils/ieeeCitation';

const CATEGORIES: { id: PublicationCategory; label: string }[] = [
  { id: 'journals', label: 'Journals' },
  { id: 'conferences', label: 'Conferences' },
  { id: 'bookChapters', label: 'Book Chapters' },
  { id: 'patents', label: 'Patents' },
];

function triggerTextDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ResearchPublicationsSection: React.FC = () => {
  const { publications } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<PublicationCategory>('journals');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  // Public Biography section renders published records only
  const publishedList = useMemo(() => {
    return publications
      .filter((p) => p.published === true)
      .sort((a, b) => {
        if (b.year !== a.year) return b.year - a.year;
        return (b.displayOrder ?? 0) - (a.displayOrder ?? 0);
      });
  }, [publications]);

  const countsByCategory = useMemo(() => {
    const counts: Record<PublicationCategory, number> = {
      journals: 0,
      conferences: 0,
      bookChapters: 0,
      patents: 0,
    };
    for (const pub of publishedList) {
      if (counts[pub.category] !== undefined) {
        counts[pub.category] += 1;
      }
    }
    return counts;
  }, [publishedList]);

  const categoryPublications = useMemo(
    () => publishedList.filter((p) => p.category === selectedCategory),
    [publishedList, selectedCategory]
  );

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(categoryPublications.map((p) => p.year))).sort((a, b) => b - a);
    return years;
  }, [categoryPublications]);

  const filteredPublications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categoryPublications.filter((pub) => {
      if (selectedYear !== 'all' && String(pub.year) !== selectedYear) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        pub.title,
        pub.authors.join(' '),
        pub.publicationName || '',
        pub.bookTitle || '',
        pub.doi || '',
        pub.patentNumber || '',
        pub.applicationNumber || '',
        String(pub.year),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [categoryPublications, searchQuery, selectedYear]);

  const activeCategoryMeta = CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0];

  const handleCategoryChange = (cat: PublicationCategory) => {
    setSelectedCategory(cat);
    setSelectedYear('all');
    setSearchQuery('');
  };

  const handleCopySingle = async (pub: ResearchPublication) => {
    const refText = pub.referenceText || generateIeeeReference(pub);
    try {
      await navigator.clipboard.writeText(refText);
      setCopiedId(pub.id);
      setTimeout(() => setCopiedId((prev) => (prev === pub.id ? null : prev)), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleCopyAll = async () => {
    if (filteredPublications.length === 0) return;
    const text = exportCategoryText(filteredPublications);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const totalPublished = publishedList.length;

  return (
    <section
      id="research-publications"
      className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 sm:p-8 space-y-6"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            Research Publications
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Peer-reviewed journal articles, conference proceedings, book chapters, and patents in IEEE citation format.
          </p>
        </div>
        <div className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
          Total Published: <span className="font-semibold text-[var(--text-primary)]">{totalPublished}</span>
        </div>
      </div>

      {/* Category Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Publication categories"
        className="flex flex-wrap border-b border-slate-200 dark:border-slate-800 gap-1"
      >
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.id;
          const count = countsByCategory[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleCategoryChange(cat.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 -mb-px ${
                isActive
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)] dark:text-white dark:border-white'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[var(--text-primary)] hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`text-xs font-mono-tabular ${
                  isActive ? 'text-[var(--color-accent)] font-semibold' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Category Heading & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5">
          <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            {activeCategoryMeta.label}
          </h3>
          <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
            {categoryPublications.length}{' '}
            {categoryPublications.length === 1 ? 'publication' : 'publications'}
          </span>
        </div>

        {categoryPublications.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Search input */}
            <div className="relative flex-1 sm:flex-initial min-w-[210px]">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, author, year, DOI..."
                aria-label={`Search ${activeCategoryMeta.label}`}
                className="w-full pl-8 pr-7 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear publication search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Year filter */}
            {availableYears.length > 1 && (
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                aria-label="Filter by year"
                className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)]"
              >
                <option value="all">All Years</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={String(yr)}>
                    {yr}
                  </option>
                ))}
              </select>
            )}

            {/* Category Export / Copy tools */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopyAll()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedAll ? 'Copied All' : 'Copy All'}
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerTextDownload(
                    `publications_${selectedCategory}.txt`,
                    exportCategoryText(filteredPublications),
                    'text/plain;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                title="Download IEEE reference list (.txt)"
              >
                <Download className="w-3.5 h-3.5" /> .txt
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerTextDownload(
                    `publications_${selectedCategory}.bib`,
                    exportCategoryBibtex(filteredPublications),
                    'application/x-bibtex;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                title="Download BibTeX entries (.bib)"
              >
                <Download className="w-3.5 h-3.5" /> .bib
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Publications List */}
      {categoryPublications.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-md">
          <p className="text-sm text-slate-500 dark:text-slate-400">No publications added yet.</p>
        </div>
      ) : filteredPublications.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-md space-y-2">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No {activeCategoryMeta.label.toLowerCase()} match your current search or year filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedYear('all');
            }}
            className="text-xs font-medium text-[var(--color-accent)] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <ol className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredPublications.map((pub, index) => {
            const cleanDoi = pub.doi ? normalizeDoi(pub.doi) : '';
            const doiUrl = cleanDoi ? `https://doi.org/${cleanDoi}` : '';
            const refText = pub.referenceText || generateIeeeReference(pub);
            const fallbackUrl =
              !doiUrl && pub.publisherUrl && /^https?:\/\//i.test(pub.publisherUrl)
                ? pub.publisherUrl
                : '';

            return (
              <li key={pub.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                  {/* Sequential Index + Prominent Year */}
                  <div className="flex items-baseline gap-2.5 sm:w-24 shrink-0">
                    <span className="text-sm font-mono-tabular font-semibold text-slate-400 dark:text-slate-500">
                      {index + 1}.
                    </span>
                    <span className="text-sm font-mono-tabular font-semibold text-[var(--color-primary)] dark:text-sky-300">
                      {pub.year}
                    </span>
                  </div>

                  {/* IEEE Formatted Citation & Actions */}
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <p className="text-sm sm:text-[15px] text-[var(--text-primary)] leading-relaxed break-words">
                      {refText}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      {doiUrl && (
                        <a
                          href={doiUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--color-accent)] hover:underline break-all"
                        >
                          <span>DOI: {doiUrl}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </a>
                      )}
                      {fallbackUrl && (
                        <a
                          href={fallbackUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--color-accent)] hover:underline"
                        >
                          <span>Publisher Link</span>
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </a>
                      )}
                      {pub.patentStatus && pub.category === 'patents' && (
                        <span className="text-slate-500 dark:text-slate-400">
                          Status: <strong className="font-medium text-[var(--text-primary)]">{pub.patentStatus}</strong>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCopySingle(pub)}
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-[var(--text-primary)] transition-colors"
                      >
                        {copiedId === pub.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-600">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy Citation</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};
