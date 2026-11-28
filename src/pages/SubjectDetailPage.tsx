import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, ChevronUp, ExternalLink, Lock, Megaphone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DocumentCard } from '../components/DocumentCard';
import { isSafeUrl } from '../utils/helpers';

export const SubjectDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { subjects, documents, announcements, settings, canAccessResource } = useApp();
  const maxWidth = settings.layout?.maxWidth || '1240px';

  const [selectedUnit, setSelectedUnit] = useState('all');
  const [selectedDocType, setSelectedDocType] = useState('all');
  const [openUnitIds, setOpenUnitIds] = useState<Record<string, boolean>>({});

  const subject = subjects.find((s) => s.slug === slug);

  if (!subject) {
    return (
      <div className="mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4" style={{ maxWidth }}>
        <h1 className="font-display text-2xl font-semibold">Subject Not Found</h1>
        <p className="text-sm text-slate-500">
          This subject may have been moved, renamed, or requires portal authentication.
        </p>
        <Link
          to="/teaching"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Teaching Directory
        </Link>
      </div>
    );
  }

  const hasAccess = canAccessResource(subject.visibility, subject.allowedGroupIds);

  if (!hasAccess) {
    return (
      <div className="mx-auto px-4 sm:px-6 lg:px-8 py-16" style={{ maxWidth }}>
        <div className="max-w-xl mx-auto bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-[var(--color-accent)]">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-xs font-mono-tabular text-slate-500">
            {subject.code} · {subject.semester}
          </div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            {subject.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {subject.visibility === 'group_restricted'
              ? 'This course and its materials are restricted to approved students assigned to the designated course group.'
              : 'Access to this subject requires an approved student account. Please sign in through the Student Portal.'}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/portal"
              className="px-5 py-2.5 text-sm font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950"
            >
              Student Portal Sign In
            </Link>
            <Link
              to="/teaching"
              className="px-4 py-2.5 text-sm font-medium rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700"
            >
              Back to Subjects
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const subjectDocs = documents.filter((d) => d.subjectId === subject.id);
  const filteredDocs = subjectDocs.filter((d) => {
    const matchUnit = selectedUnit === 'all' || d.unitTitle === selectedUnit;
    const matchType = selectedDocType === 'all' || d.documentType === selectedDocType;
    return matchUnit && matchType;
  });

  const subjectAnnouncements = announcements.filter(
    (a) =>
      a.status === 'published' &&
      a.subjectId === subject.id &&
      canAccessResource(a.visibility, a.allowedGroupIds)
  );

  const visibleSections = [...(subject.sections || [])]
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const toggleUnit = (id: string) => {
    setOpenUnitIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10" style={{ maxWidth }}>
      {/* Breadcrumb & Header */}
      <div className="space-y-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <Link
          to="/teaching"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[var(--color-accent)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Teaching Resources
        </Link>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
          <span>{subject.code}</span>
          <span aria-hidden="true">·</span>
          <span>{subject.program}</span>
          <span aria-hidden="true">·</span>
          <span>{subject.semester}</span>
          <span aria-hidden="true">·</span>
          <span>{subject.academicYear}</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
          {subject.title}
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
          {subject.description}
        </p>
      </div>

      {/* Subject Announcements */}
      {subjectAnnouncements.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[var(--color-accent)]" aria-hidden="true" />
            Course Announcements
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjectAnnouncements.map((ann) => (
              <div
                key={ann.id}
                className="p-4 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-1.5"
              >
                <div className="text-xs font-mono-tabular text-slate-500">{ann.publishedDate}</div>
                <h3 className="font-semibold text-sm text-[var(--text-primary)]">{ann.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{ann.content}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Syllabus & Unit Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          {subject.syllabus && (
            <section className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 space-y-3">
              <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                Course Syllabus
              </h2>
              <div className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {subject.syllabus}
              </div>
            </section>
          )}

          {(subject.units || []).length > 0 && (
            <section className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                Unit-Wise Curriculum
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(subject.units || []).map((u) => {
                  const isOpen = openUnitIds[u.id] ?? true;
                  return (
                    <div key={u.id} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => toggleUnit(u.id)}
                        className="w-full flex items-center justify-between gap-2 text-left py-1"
                      >
                        <div>
                          <div className="text-xs font-mono-tabular text-[var(--color-accent)]">
                            Unit {u.unitNumber}
                          </div>
                          <div className="font-medium text-sm text-[var(--text-primary)]">
                            {u.title}
                          </div>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="mt-2 space-y-2 pl-2">
                          <p className="text-xs text-slate-500 dark:text-slate-400">{u.description}</p>
                          <ul className="space-y-1.5">
                            {u.topics.map((t) => (
                              <li key={t.id} className="text-xs text-slate-700 dark:text-slate-300 flex items-baseline justify-between gap-2">
                                <span>· {t.title}</span>
                                {t.duration && (
                                  <span className="font-mono-tabular text-slate-400 shrink-0">{t.duration}</span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Lecture Notes & Course Materials */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
              Course Materials &amp; Notes
            </h2>
            <div className="flex flex-wrap gap-2">
              <select
                value={selectedUnit}
                onChange={(e) => setSelectedUnit(e.target.value)}
                aria-label="Filter by unit"
                className="px-3 py-1.5 text-xs rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
              >
                <option value="all">All Units</option>
                {Array.from(new Set(subjectDocs.map((d) => d.unitTitle).filter(Boolean))).map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
              <select
                value={selectedDocType}
                onChange={(e) => setSelectedDocType(e.target.value)}
                aria-label="Filter by resource type"
                className="px-3 py-1.5 text-xs rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
              >
                <option value="all">All Types</option>
                <option value="Lecture Notes">Lecture Notes</option>
                <option value="Presentation">Presentations</option>
                <option value="Assignment">Assignments</option>
                <option value="Question Bank">Question Banks</option>
                <option value="Lab Manual">Lab Manuals</option>
                <option value="Syllabus">Syllabus</option>
              </select>
            </div>
          </div>

          {filteredDocs.length === 0 ? (
            <div className="p-8 text-center rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-sm font-medium text-[var(--text-primary)]">No documents match this filter</p>
              <p className="text-xs text-slate-500">
                Upload new lecture notes or slides for {subject.title} from Admin Dashboard → Document Management.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredDocs.map((docItem) => (
                <DocumentCard key={docItem.id} documentItem={docItem} />
              ))}
            </div>
          )}

          {/* Custom Subject Sections (Books, External Links, Lab Guidelines) */}
          {visibleSections.map((sec) => (
            <section
              key={sec.id}
              className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 space-y-3"
            >
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {sec.title}
              </h3>
              {sec.content && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {sec.content}
                </p>
              )}
              {sec.items && sec.items.length > 0 && (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sec.items.map((item, idx) => (
                    <li key={idx} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-sm">
                      <div>
                        <div className="font-medium text-[var(--text-primary)]">{item.label}</div>
                        {item.detail && <div className="text-xs text-slate-500">{item.detail}</div>}
                      </div>
                      {item.url && isSafeUrl(item.url) && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent)] hover:underline shrink-0"
                        >
                          Open <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
