import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, FileText, GraduationCap, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DocumentCard } from '../components/DocumentCard';

export const SearchPage: React.FC = () => {
  const { subjects, documents, blogPosts, pages, settings, canAccessResource } = useApp();
  const maxWidth = settings.layout?.maxWidth || '1240px';
  const [queryText, setQueryText] = useState('');
  const [scope, setScope] = useState<'all' | 'subjects' | 'documents' | 'blog' | 'pages'>('all');

  const q = queryText.trim().toLowerCase();

  // Permission-filtered results so unauthorized users never discover restricted items
  const matchedSubjects = useMemo(
    () =>
      subjects
        .filter((s) => s.status === 'published' && canAccessResource(s.visibility, s.allowedGroupIds))
        .filter(
          (s) =>
            !q ||
            s.title.toLowerCase().includes(q) ||
            s.code.toLowerCase().includes(q) ||
            (s.description || '').toLowerCase().includes(q) ||
            (s.units || []).some((u) => u.title.toLowerCase().includes(q))
        ),
    [subjects, canAccessResource, q]
  );

  const matchedDocuments = useMemo(
    () =>
      documents
        .filter((d) => canAccessResource(d.visibility, d.allowedGroupIds))
        .filter(
          (d) =>
            !q ||
            d.title.toLowerCase().includes(q) ||
            (d.description || '').toLowerCase().includes(q) ||
            (d.topic || '').toLowerCase().includes(q) ||
            (d.tags || []).some((t) => t.toLowerCase().includes(q))
        ),
    [documents, canAccessResource, q]
  );

  const matchedPosts = useMemo(
    () =>
      blogPosts
        .filter((p) => p.status === 'published' && canAccessResource(p.visibility))
        .filter(
          (p) =>
            !q ||
            p.title.toLowerCase().includes(q) ||
            (p.excerpt || '').toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            (p.tags || []).some((t) => t.toLowerCase().includes(q))
        ),
    [blogPosts, canAccessResource, q]
  );

  const matchedPages = useMemo(
    () =>
      pages
        .filter((p) => p.status === 'published' && canAccessResource(p.visibility, p.allowedGroupIds))
        .filter(
          (p) =>
            !q ||
            p.title.toLowerCase().includes(q) ||
            (p.subtitle || '').toLowerCase().includes(q)
        ),
    [pages, canAccessResource, q]
  );

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8" style={{ maxWidth }}>
      <div className="space-y-4 pb-6 border-b border-slate-200 dark:border-slate-800 max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold">Global Academic Search</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Search across authorized subjects, lecture notes, educational blog articles, and custom pages.
        </p>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Type keywords (e.g., Control Systems, LoRaWAN, Bode, 5G)..."
            aria-label="Search portal content"
            className="w-full pl-10 pr-4 py-3 text-sm rounded-[var(--radius-button)] border border-slate-300 dark:border-slate-700 bg-[var(--bg-surface)]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 w-fit">
          {(
            [
              { id: 'all', label: 'All Results' },
              { id: 'subjects', label: `Subjects (${matchedSubjects.length})` },
              { id: 'documents', label: `Documents (${matchedDocuments.length})` },
              { id: 'blog', label: `Blog (${matchedPosts.length})` },
              { id: 'pages', label: `Pages (${matchedPages.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums ${
                scope === tab.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-10">
        {(scope === 'all' || scope === 'subjects') && matchedSubjects.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[var(--color-accent)]" /> Subjects
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {matchedSubjects.map((s) => (
                <Link
                  key={s.id}
                  to={`/subjects/${s.slug}`}
                  className="p-5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 hover:border-slate-300 space-y-1.5"
                >
                  <div className="text-xs font-mono-tabular text-slate-500">{s.code} · {s.semester}</div>
                  <div className="font-display text-lg font-semibold">{s.title}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{s.description}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {(scope === 'all' || scope === 'documents') && matchedDocuments.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold flex items-center gap-2">
              <FileText className="w-4 h-4 text-[var(--color-accent)]" /> Lecture Notes &amp; Documents
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchedDocuments.map((d) => (
                <DocumentCard key={d.id} documentItem={d} />
              ))}
            </div>
          </section>
        )}

        {(scope === 'all' || scope === 'blog') && matchedPosts.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--color-accent)]" /> Educational Blog
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchedPosts.map((p) => (
                <Link
                  key={p.id}
                  to={`/blog/${p.slug}`}
                  className="p-5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 hover:border-slate-300 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-mono-tabular text-slate-500">{p.category} · {p.publishedDate}</div>
                    <div className="font-display text-lg font-semibold">{p.title}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {(scope === 'all' || scope === 'pages') && matchedPages.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold">Custom Academic Pages</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchedPages.map((p) => (
                <Link
                  key={p.id}
                  to={`/page/${p.slug}`}
                  className="p-5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800"
                >
                  <div className="font-display text-lg font-semibold">{p.title}</div>
                  {p.subtitle && <p className="text-xs text-slate-500 mt-1">{p.subtitle}</p>}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
