/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { AppProvider } from './context/AppContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { BiographyPage } from './pages/BiographyPage';
import { BlogPage } from './pages/BlogPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { ContactPage } from './pages/ContactPage';
import { CustomPageView } from './pages/CustomPageView';
import { HomePage } from './pages/HomePage';
import { PortalLoginPage } from './pages/PortalLoginPage';
import { RepositoryPage } from './pages/RepositoryPage';
import { SearchPage } from './pages/SearchPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { SubjectDetailPage } from './pages/SubjectDetailPage';
import { TeachingPage } from './pages/TeachingPage';

const WithLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Layout>{children}</Layout>
);

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <HashRouter>
          <Routes>
            <Route
              path="/"
              element={
                <WithLayout>
                  <HomePage />
                </WithLayout>
              }
            />
            <Route
              path="/biography"
              element={
                <WithLayout>
                  <BiographyPage />
                </WithLayout>
              }
            />
            <Route
              path="/teaching"
              element={
                <WithLayout>
                  <TeachingPage />
                </WithLayout>
              }
            />
            <Route
              path="/subjects/:slug"
              element={
                <WithLayout>
                  <SubjectDetailPage />
                </WithLayout>
              }
            />
            <Route
              path="/repository"
              element={
                <WithLayout>
                  <RepositoryPage />
                </WithLayout>
              }
            />
            <Route
              path="/blog"
              element={
                <WithLayout>
                  <BlogPage />
                </WithLayout>
              }
            />
            <Route
              path="/blog/:slug"
              element={
                <WithLayout>
                  <BlogPostPage />
                </WithLayout>
              }
            />
            <Route
              path="/page/:slug"
              element={
                <WithLayout>
                  <CustomPageView />
                </WithLayout>
              }
            />
            <Route
              path="/contact"
              element={
                <WithLayout>
                  <ContactPage />
                </WithLayout>
              }
            />
            <Route
              path="/search"
              element={
                <WithLayout>
                  <SearchPage />
                </WithLayout>
              }
            />
            <Route
              path="/login"
              element={
                <WithLayout>
                  <PortalLoginPage initialTab="student" />
                </WithLayout>
              }
            />
            <Route
              path="/register"
              element={
                <WithLayout>
                  <PortalLoginPage initialTab="register" />
                </WithLayout>
              }
            />
            <Route
              path="/admin-login"
              element={
                <WithLayout>
                  <PortalLoginPage initialTab="admin" />
                </WithLayout>
              }
            />
            <Route
              path="/portal"
              element={
                <WithLayout>
                  <StudentDashboardPage />
                </WithLayout>
              }
            />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
