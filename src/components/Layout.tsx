import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SocialLinksBar } from './SocialLinksBar';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { settings, user, isAdmin, pages, darkMode, setDarkMode } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navPages = pages.filter((p) => p.status === 'published' && p.showInNav);

  const portalLink = isAdmin ? '/admin' : user ? '/portal' : '/login';
  const portalLabel = isAdmin ? 'Admin' : user ? 'Dashboard' : 'Portal';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div
          className="mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8"
          style={{ maxWidth: settings.layout?.maxWidth || '1240px' }}
        >
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            {settings.siteName}
          </Link>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300" aria-label="Primary Navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-primary)] hover:underline underline-offset-4 ${
                  isActive ? 'text-[var(--text-primary)] underline underline-offset-4' : ''
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/biography"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-primary)] hover:underline underline-offset-4 ${
                  isActive ? 'text-[var(--text-primary)] underline underline-offset-4' : ''
                }`
              }
            >
              Biography
            </NavLink>
            <NavLink
              to="/teaching"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-primary)] hover:underline underline-offset-4 ${
                  isActive ? 'text-[var(--text-primary)] underline underline-offset-4' : ''
                }`
              }
            >
              Teaching
            </NavLink>
            <NavLink
              to="/blog"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-primary)] hover:underline underline-offset-4 ${
                  isActive ? 'text-[var(--text-primary)] underline underline-offset-4' : ''
                }`
              }
            >
              Blog
            </NavLink>
            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-primary)] hover:underline underline-offset-4 ${
                  isActive ? 'text-[var(--text-primary)] underline underline-offset-4' : ''
                }`
              }
            >
              Contact
            </NavLink>
          </nav>

          {/* Zone 3: 1 primary action on desktop + mobile toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={portalLink}
              className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {portalLabel}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-[var(--bg-surface)] px-4 py-4 space-y-2">
            <div className="grid grid-cols-1 gap-1">
              {[
                { label: 'Home', to: '/' },
                { label: 'Biography', to: '/biography' },
                { label: 'Teaching Resources', to: '/teaching' },
                { label: 'Lecture Repository', to: '/repository' },
                { label: 'Educational Blog', to: '/blog' },
                { label: 'Global Search', to: '/search' },
                { label: 'Contact', to: '/contact' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 text-sm font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {item.label}
                </Link>
              ))}
              {navPages.map((p) => (
                <Link
                  key={p.id}
                  to={`/page/${p.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 text-sm font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {p.title}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <Link
                to={portalLink}
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center px-4 py-2.5 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
              >
                {portalLabel}
              </Link>
              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                className="p-2.5 rounded-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
                aria-label="Toggle dark mode"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <main className="flex-1">{children}</main>

      {/* Academic Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-[var(--bg-surface)] mt-16">
        <div
          className="mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8"
          style={{ maxWidth: settings.layout?.maxWidth || '1240px' }}
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <div className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {settings.siteName}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">
                {settings.tagline}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md">
                {settings.contactInfo?.department}
                {settings.contactInfo?.institution ? ` · ${settings.contactInfo.institution}` : ''}
              </p>
              <div className="pt-2">
                <SocialLinksBar socialLinks={settings.socialLinks} compact />
              </div>
            </div>

            <div className="md:col-span-4 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Academic Navigation
              </div>
              <ul className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-slate-600 dark:text-slate-300">
                {(settings.footer?.quickLinks || []).map((ql) => (
                  <li key={ql.to}>
                    <Link to={ql.to} className="hover:text-[var(--text-primary)] hover:underline underline-offset-4">
                      {ql.label}
                    </Link>
                  </li>
                ))}
                {navPages.map((p) => (
                  <li key={p.id}>
                    <Link
                      to={`/page/${p.slug}`}
                      className="hover:text-[var(--text-primary)] hover:underline underline-offset-4"
                    >
                      {p.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Portals &amp; Utilities
              </div>
              <div className="flex flex-col items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                <Link to="/search" className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)]">
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  Search Portal
                </Link>
                <Link to="/portal" className="hover:text-[var(--text-primary)]">
                  Student Portal
                </Link>
                <Link to="/admin" className="hover:text-[var(--text-primary)]">
                  Faculty Admin Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => setDarkMode(!darkMode)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors mt-1"
                >
                  {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  {darkMode ? 'Light Theme' : 'Dark Theme'}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <p>{settings.footer?.copyrightText}</p>
            <p className="max-w-lg sm:text-right">{settings.footer?.disclaimerText}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
