import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Cpu, FileText, Lock, Radio, Search, Sliders, Wifi } from 'lucide-react';
import { useApp } from '../context/AppContext';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Sliders,
  Radio,
  Cpu,
  Wifi,
  BookOpen,
};

export const TeachingPage: React.FC = () => {
  const { subjects, documents, settings, canAccessResource } = useApp();
  const maxWidth = settings.layout?.maxWidth || '1240px';

  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [programFilter, setProgramFilter] = useState('all');

  const publishedSubjects = subjects.filter((s) => s.status === 'published');

  const years = useMemo(
    () => Array.from(new Set(publishedSubjects.map((s) => s.academicYear).filter(Boolean))) as string[],
    [publishedSubjects]
  );
  const semesters = useMemo(
    () => Array.from(new Set(publishedSubjects.map((s) => s.semester).filter(Boolean))) as string[],
    [publishedSubjects]
  );
  const programs = useMemo(
    () => Array.from(new Set(publishedSubjects.map((s) => s.program).filter(Boolean))) as string[],
    [publishedSubjects]
  );

  const filtered = publishedSubjects.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.code.toLowerCase().includes(q) ||
      (s.description || '').toLowerCase().includes(q);
    const matchesYear = yearFilter === 'all' || s.academicYear === yearFilter;
    const matchesSem = semesterFilter === 'all' || s.semester === semesterFilter;
    const matchesProg = programFilter === 'all' || s.program === programFilter;
    return matchesSearch && matchesYear && matchesSem && matchesProg;
  });

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8" style={{ maxWidth }}>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-accent)]">
            Course Directory &amp; Syllabus Archive
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
            Teaching &amp; Academic Resources
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Browse engineering subjects organized by academic year, semester, program, and unit. Access lecture notes, lab manuals, and reference materials.
          </p>
        </div>
        <Link
          to="/repository"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          Browse Lecture Notes Repository
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subject or code..."
            aria-label="Search subjects"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
          />
        </div>
        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          aria-label="Filter by academic year"
          className="px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)]"
        >
          <option value="all">All Academic Years</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <select
          value={semesterFilter}
          onChange={(e) => setSemesterFilter(e.target.value)}
          aria-label="Filter by semester"
          className="px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)]"
        >
          <option value="all">All Semesters</option>
          {semesters.map((sem) => (
            <option key={sem} value={sem}>{sem}</option>
          ))}
        </select>
        <select
          value={programFilter}
          onChange={(e) => setProgramFilter(e.target.value)}
          aria-label="Filter by program"
          className="px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)]"
        >
          <option value="all">All Programs</option>
          {programs.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {/* Subject Grid */}
      {filtered.length === 0 ? (
        <div className="p-12 text-center bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] space-y-2">
          <p className="text-base font-medium text-[var(--text-primary)]">No matching subjects found</p>
          <p className="text-sm text-slate-500">Adjust your search or semester filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((sub) => {
            const Icon = ICON_MAP[sub.iconName || 'BookOpen'] || BookOpen;
            const resCount = documents.filter((d) => d.subjectId === sub.id).length;
            const accessible = canAccessResource(sub.visibility, sub.allowedGroupIds);
            return (
              <article
                key={sub.id}
                className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-10 h-10 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[var(--color-primary)]">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                      {sub.code} · {sub.academicYear}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {sub.program} · {sub.semester}
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                    {sub.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {sub.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {resCount} {resCount === 1 ? 'Resource' : 'Resources'}
                    {sub.visibility !== 'public' && (
                      <span className="inline-flex items-center gap-1 ml-2 text-[var(--color-accent)]">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        {accessible ? 'Unlocked' : 'Login Required'}
                      </span>
                    )}
                  </span>
                  <Link
                    to={`/subjects/${sub.slug}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                  >
                    View Resources
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
