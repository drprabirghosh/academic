import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  BookMarked,
  BookOpen,
  ExternalLink,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  Moon,
  Settings,
  Shield,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import { StudentProfile } from '../types';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminBlogManager } from '../components/admin/AdminBlogManager';
import { AdminSubjectManager } from '../components/admin/AdminSubjectManager';
import { AdminDocumentManager } from '../components/admin/AdminDocumentManager';
import { AdminPageAndBioManager } from '../components/admin/AdminPageAndBioManager';
import { AdminStudentAndAccessManager } from '../components/admin/AdminStudentAndAccessManager';
import { AdminMediaAndAnnouncements } from '../components/admin/AdminMediaAndAnnouncements';
import { AdminSettingsAndSeo } from '../components/admin/AdminSettingsAndSeo';
import { AdminPublicationsManager } from '../components/admin/AdminPublicationsManager';

type AdminTab =
  | 'overview'
  | 'blog'
  | 'subjects'
  | 'documents'
  | 'pages'
  | 'publications'
  | 'students'
  | 'access'
  | 'media'
  | 'announcements'
  | 'settings'
  | 'seo';

export const AdminDashboardPage: React.FC = () => {
  const { user, authReady, isAdmin, settings, darkMode, setDarkMode, logout } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [students, setStudents] = useState<StudentProfile[]>([]);

  const loadStudents = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const snap = await getDocs(collection(db, 'studentProfiles'));
      setStudents(snap.docs.map((d) => d.data() as StudentProfile));
    } catch {
      setStudents([]);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Verifying administrator privileges...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin-login" replace />;
  }

  const navItems: { id: AdminTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'blog', label: 'Blog Management', icon: BookOpen },
    { id: 'subjects', label: 'Subjects & Units', icon: GraduationCap },
    { id: 'documents', label: 'Document Repository', icon: FileText },
    { id: 'pages', label: 'Pages & Biography', icon: LayoutTemplate },
    { id: 'publications', label: 'Research Publications', icon: BookMarked },
    { id: 'students', label: 'Students & Groups', icon: Users },
    { id: 'access', label: 'Access Control', icon: Shield },
    { id: 'media', label: 'Media Library', icon: ImageIcon },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'settings', label: 'Settings & Theme', icon: Settings },
    { id: 'seo', label: 'SEO, Inbox & Newsletter', icon: Mail },
  ];

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label || 'Overview';

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[var(--bg-surface)] border-r border-slate-200 dark:border-slate-800">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="font-display font-semibold text-base truncate">{settings.siteName}</span>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md transition-colors ${
                  active
                    ? 'bg-[var(--color-primary)] text-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <Link
            to="/"
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Public Site
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 bg-[var(--bg-surface)] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="lg:hidden p-2 rounded border border-slate-200 dark:border-slate-700"
              aria-label="Toggle admin menu"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <div className="text-xs text-slate-500 truncate">
              Admin Dashboard <span aria-hidden="true">/</span>{' '}
              <span className="font-medium text-[var(--text-primary)]">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-500 font-mono-tabular">{user.email}</span>
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded border border-slate-200 dark:border-slate-700"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/"
              className="lg:hidden px-3 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700"
            >
              Site
            </Link>
          </div>
        </header>

        {mobileNavOpen && (
          <div className="lg:hidden bg-[var(--bg-surface)] border-b border-slate-200 dark:border-slate-800 p-3 grid grid-cols-2 gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`px-3 py-2 text-xs font-medium rounded text-left ${
                  activeTab === item.id
                    ? 'bg-[var(--color-primary)] text-white dark:text-slate-950'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void logout()}
              className="col-span-2 px-3 py-2 text-xs font-medium rounded text-red-600 border border-red-200"
            >
              Sign Out
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {activeTab === 'overview' && (
            <AdminOverview students={students} onNavigateTab={(tab) => setActiveTab(tab as AdminTab)} />
          )}
          {activeTab === 'blog' && <AdminBlogManager />}
          {activeTab === 'subjects' && <AdminSubjectManager />}
          {activeTab === 'documents' && <AdminDocumentManager />}
          {activeTab === 'pages' && <AdminPageAndBioManager />}
          {activeTab === 'publications' && <AdminPublicationsManager />}
          {activeTab === 'students' && (
            <AdminStudentAndAccessManager
              students={students}
              onRefreshStudents={loadStudents}
              initialSubTab="students"
            />
          )}
          {activeTab === 'access' && (
            <AdminStudentAndAccessManager
              students={students}
              onRefreshStudents={loadStudents}
              initialSubTab="access"
            />
          )}
          {activeTab === 'media' && <AdminMediaAndAnnouncements mode="media" />}
          {activeTab === 'announcements' && <AdminMediaAndAnnouncements mode="announcements" />}
          {activeTab === 'settings' && <AdminSettingsAndSeo mode="settings" />}
          {activeTab === 'seo' && <AdminSettingsAndSeo mode="seo-inbox" />}
        </main>
      </div>
    </div>
  );
};
