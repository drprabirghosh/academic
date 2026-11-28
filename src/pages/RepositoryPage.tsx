import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DocumentCard } from '../components/DocumentCard';

export const RepositoryPage: React.FC = () => {
  const { documents, subjects, settings } = useApp();
  const maxWidth = settings.layout?.maxWidth || '1240px';

  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [unitFilter, setUnitFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');

  const semesters = useMemo(
    () => Array.from(new Set(documents.map((d) => d.semester).filter(Boolean))) as string[],
    [documents]
  );
  const units = useMemo(
    () => Array.from(new Set(documents.map((d) => d.unitTitle).filter(Boolean))) as string[],
    [documents]
  );
  const tags = useMemo(
    () => Array.from(new Set(documents.flatMap((d) => d.tags || []))),
    [documents]
  );

  const filtered = documents.filter((d) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      d.title.toLowerCase().includes(q) ||
      (d.description || '').toLowerCase().includes(q) ||
      (d.topic || '').toLowerCase().includes(q) ||
      (d.subjectName || '').toLowerCase().includes(q) ||
      d.fileName.toLowerCase().includes(q);
    const matchSub = subjectFilter === 'all' || d.subjectId === subjectFilter;
    const matchSem = semesterFilter === 'all' || d.semester === semesterFilter;
    const matchUnit = unitFilter === 'all' || d.unitTitle === unitFilter;
    const matchType = typeFilter === 'all' || d.documentType === typeFilter;
    const matchTag = tagFilter === 'all' || (d.tags || []).includes(tagFilter);
    return matchSearch && matchSub && matchSem && matchUnit && matchType && matchTag;
  });

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8" style={{ maxWidth }}>
      <div className="space-y-2 pb-6 border-b border-slate-200 dark:border-slate-800 max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-accent)]">
          Lecture Notes &amp; Course Archive
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
          Document Repository
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Search and filter daily lecture notes, slide decks, laboratory manuals, assignments, and question banks. Protected resources unlock automatically when signed in with an approved student account.
        </p>
      </div>

      {/* Faceted Filters */}
      <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, topics, filenames..."
            aria-label="Search documents"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)]"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          aria-label="Filter by subject"
          className="px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.title}</option>
          ))}
        </select>
        <select
          value={semesterFilter}
          onChange={(e) => setSemesterFilter(e.target.value)}
          aria-label="Filter by semester"
          className="px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
        >
          <option value="all">All Semesters</option>
          {semesters.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by document type"
          className="px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
        >
          <option value="all">All Types</option>
          <option value="Lecture Notes">Lecture Notes</option>
          <option value="Presentation">Presentations</option>
          <option value="Assignment">Assignments</option>
          <option value="Question Bank">Question Banks</option>
          <option value="Lab Manual">Lab Manuals</option>
          <option value="Syllabus">Syllabus</option>
          <option value="Reference Material">Reference Material</option>
        </select>
        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          aria-label="Filter by unit"
          className="px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
        >
          <option value="all">All Units</option>
          {units.map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Tags:</span>
          <button
            type="button"
            onClick={() => setTagFilter('all')}
            className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
              tagFilter === 'all'
                ? 'bg-[var(--color-primary)] text-white dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            All
          </button>
          {tags.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTagFilter(t)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                tagFilter === t
                  ? 'bg-[var(--color-primary)] text-white dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        Showing {filtered.length} {filtered.length === 1 ? 'document' : 'documents'}
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 text-center bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] space-y-2">
          <p className="text-base font-medium">No documents match your filters</p>
          <p className="text-sm text-slate-500">Clear filters or sign in to view restricted materials.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((d) => (
            <DocumentCard key={d.id} documentItem={d} />
          ))}
        </div>
      )}
    </div>
  );
};
