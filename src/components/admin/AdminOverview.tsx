import React, { useState } from 'react';
import { BookOpen, Database, FileText, GraduationCap, Plus, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StudentProfile } from '../../types';

interface AdminOverviewProps {
  students: StudentProfile[];
  onNavigateTab: (tab: string) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({ students, onNavigateTab }) => {
  const { subjects, documents, blogPosts, announcements, usingSeedFallback, seedFirestoreFromStarter } = useApp();
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const publishedPosts = blogPosts.filter((p) => p.status === 'published').length;
  const draftPosts = blogPosts.filter((p) => p.status === 'draft').length;
  const pendingStudents = students.filter((s) => s.status === 'pending').length;

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      await seedFirestoreFromStarter();
      setSeedMessage('Starter academic subjects, blog posts, settings, and groups have been saved to Firestore.');
    } catch (err: unknown) {
      setSeedMessage(err instanceof Error ? err.message : 'Failed to initialize database.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
            Faculty Dashboard Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage courses, lecture notes, educational essays, student access, and site customization.
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={() => void handleSeed()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-[var(--bg-surface)] hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Database className="w-4 h-4 text-[var(--color-accent)]" />
          {seeding ? 'Syncing to Firestore...' : usingSeedFallback ? 'Initialize Firestore with Starter Content' : 'Reset / Re-sync Starter Content'}
        </button>
      </div>

      {usingSeedFallback && (
        <div className="p-4 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 text-xs text-sky-900 dark:text-sky-200 leading-relaxed">
          <strong>Initial Setup Tip:</strong> Your Firestore database currently has no saved site settings yet, so the public site is displaying starter placeholder content. Click <strong>Initialize Firestore with Starter Content</strong> above to persist the starter subjects, blog posts, and settings into Firestore so you can edit them live.
        </div>
      )}

      {seedMessage && (
        <div className="p-3.5 rounded-md border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
          {seedMessage}
        </div>
      )}

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Blog Posts', value: blogPosts.length, sub: `${publishedPosts} published · ${draftPosts} drafts`, icon: BookOpen, tab: 'blog' },
          { label: 'Subjects', value: subjects.length, sub: 'Engineering courses', icon: GraduationCap, tab: 'subjects' },
          { label: 'Documents', value: documents.length, sub: 'Notes, labs & slides', icon: FileText, tab: 'documents' },
          { label: 'Students', value: students.length, sub: `${pendingStudents} pending approval`, icon: Users, tab: 'students' },
          { label: 'Announcements', value: announcements.length, sub: 'Active notices', icon: Plus, tab: 'announcements' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="text-left p-4 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{card.label}</span>
                <Icon className="w-4 h-4 text-[var(--color-accent)]" />
              </div>
              <div className="font-display text-2xl font-semibold tabular-nums">{card.value}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{card.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
        <h2 className="font-display text-base font-semibold">Quick Actions</h2>
        <div className="flex flex-wrap gap-2.5">
          {[
            { label: 'Upload Lecture Notes', tab: 'documents' },
            { label: 'Write Blog Article', tab: 'blog' },
            { label: 'Add New Subject', tab: 'subjects' },
            { label: 'Review Student Approvals', tab: 'students' },
            { label: 'Customize Theme & Layout', tab: 'settings' },
            { label: 'Edit Academic Biography', tab: 'pages' },
          ].map((qa) => (
            <button
              key={qa.label}
              type="button"
              onClick={() => onNavigateTab(qa.tab)}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {qa.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recent Activity Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <h3 className="font-display text-base font-semibold">Recent Documents</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {documents.slice(0, 5).map((d) => (
              <div key={d.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                <div className="font-medium text-[var(--text-primary)] truncate">{d.title}</div>
                <div className="text-slate-500 font-mono-tabular">
                  {d.subjectName} · {d.visibility}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <h3 className="font-display text-base font-semibold">Recent Blog Posts</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {blogPosts.slice(0, 5).map((p) => (
              <div key={p.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                <div className="font-medium text-[var(--text-primary)] truncate">{p.title}</div>
                <div className="text-slate-500 font-mono-tabular">
                  {p.category} · {p.status}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <h3 className="font-display text-base font-semibold">Recent Registrations</h3>
          {students.length === 0 ? (
            <p className="text-xs text-slate-500">No students registered yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {students.slice(0, 5).map((st) => (
                <div key={st.uid} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                  <div className="font-medium text-[var(--text-primary)]">{st.fullName}</div>
                  <div className="text-slate-500 font-mono-tabular">
                    {st.email} · {st.status}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
