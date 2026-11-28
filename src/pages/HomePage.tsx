import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, FileText, Mail, Megaphone, Search, User as UserIcon } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DocumentCard } from '../components/DocumentCard';
import { SocialLinksBar } from '../components/SocialLinksBar';
import { makeId, resolveAssetUrl } from '../utils/helpers';

export const HomePage: React.FC = () => {
  const { settings, subjects, documents, blogPosts, announcements, canAccessResource } = useApp();
  const [portraitFailed, setPortraitFailed] = useState(false);

  // Newsletter state
  const [nlName, setNlName] = useState('');
  const [nlEmail, setNlEmail] = useState('');
  const [nlHoneypot, setNlHoneypot] = useState('');
  const [nlSubmitting, setNlSubmitting] = useState(false);
  const [nlStatus, setNlStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const hero = settings.hero!;
  const maxWidth = settings.layout?.maxWidth || '1240px';

  const visibleSections = [...(settings.homepageSections || [])]
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const featuredSubjects = subjects.filter((s) => s.status === 'published' && s.featured).slice(0, 6);
  const displaySubjects = featuredSubjects.length > 0 ? featuredSubjects : subjects.slice(0, 6);

  const visibleDocs = documents.slice(0, 4);
  const publishedPosts = blogPosts.filter((p) => p.status === 'published' && canAccessResource(p.visibility));
  const leadPost = publishedPosts.find((p) => p.featured) || publishedPosts[0];
  const secondaryPosts = publishedPosts.filter((p) => p.id !== leadPost?.id).slice(0, 3);

  const visibleAnnouncements = announcements
    .filter((a) => a.status === 'published' && canAccessResource(a.visibility, a.allowedGroupIds))
    .slice(0, 3);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nlHoneypot) return; // spam trap
    const email = nlEmail.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNlStatus({ type: 'err', msg: 'Please enter a valid academic or personal email address.' });
      return;
    }
    setNlSubmitting(true);
    setNlStatus(null);
    const id = makeId('sub');
    try {
      await setDoc(doc(db, 'newsletterSubscribers', id), {
        id,
        email,
        name: nlName.trim().slice(0, 120),
        status: 'active',
        createdAt: serverTimestamp(),
      });
      setNlStatus({
        type: 'ok',
        msg: 'Subscribed to the academic dispatch list. Note: automated email delivery requires connecting an external email provider in your deployment setup.',
      });
      setNlName('');
      setNlEmail('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `newsletterSubscribers/${id}`);
    } finally {
      setNlSubmitting(false);
    }
  };

  return (
    <div>
      {visibleSections.map((section) => {
        if (section.type === 'hero') {
          return (
            <section key={section.id} className="border-b border-slate-200 dark:border-slate-800 bg-[var(--bg-surface)]">
              <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16" style={{ maxWidth }}>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                  <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
                    <div className="space-y-3">
                      <p className="text-xs font-medium tracking-wider uppercase text-slate-500 dark:text-slate-400">
                        {hero.designation}
                      </p>
                      <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[var(--text-primary)] leading-[1.12] headline-balance">
                        {hero.headline}
                      </h1>
                      <p className="text-base sm:text-lg font-medium text-[var(--color-accent)]">
                        {hero.subtitle}
                      </p>
                    </div>

                    <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                      {hero.welcomeMessage}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link
                        to={hero.primaryButtonLink || '/teaching'}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                      >
                        {hero.primaryButtonText || 'Explore Teaching Resources'}
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                      <Link
                        to={hero.secondaryButtonLink || '/biography'}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-[var(--radius-button)] border border-slate-300 dark:border-slate-700 text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        {hero.secondaryButtonText || 'Academic Biography'}
                      </Link>
                      <Link
                        to="/search"
                        className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[var(--color-accent)] whitespace-nowrap shrink-0"
                      >
                        <Search className="w-4 h-4" aria-hidden="true" />
                        Search Portal
                      </Link>
                    </div>

                    <div className="pt-2">
                      <SocialLinksBar socialLinks={settings.socialLinks} />
                    </div>
                  </div>

                  <div className="lg:col-span-5 flex items-stretch">
                    <div className="w-full rounded-[var(--radius-card)] overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 min-h-[340px] lg:min-h-[420px] relative">
                      {!portraitFailed && hero.profileImageUrl ? (
                        <img
                          src={resolveAssetUrl(hero.profileImageUrl)}
                          alt={`${settings.siteName} — ${hero.designation}`}
                          referrerPolicy="no-referrer"
                          onError={() => setPortraitFailed(true)}
                          className="w-full h-full object-cover object-top lg:absolute lg:inset-0"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-3 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
                          <UserIcon className="w-12 h-12 text-slate-400" />
                          <div className="font-display text-lg font-medium text-slate-700 dark:text-slate-200">
                            {settings.siteName}
                          </div>
                          <div className="text-xs text-slate-500">Profile Image Placeholder</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        }

        if (section.type === 'highlights' && hero.highlights?.length) {
          return (
            <section key={section.id} className="border-b border-slate-200 dark:border-slate-800 bg-[var(--bg-canvas)]">
              <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8" style={{ maxWidth }}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {hero.highlights.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-1"
                    >
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {item.label}
                      </div>
                      <div className="font-display text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                        {item.value}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.context}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.type === 'announcements' && visibleAnnouncements.length > 0) {
          return (
            <section key={section.id} className="mx-auto px-4 sm:px-6 lg:px-8 pt-12" style={{ maxWidth }}>
              <div className="flex items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[var(--color-accent)]" aria-hidden="true" />
                  <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                    {section.title}
                  </h2>
                </div>
                <Link to="/portal" className="text-xs font-medium text-[var(--color-accent)] hover:underline underline-offset-4">
                  Student Portal Notices
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {visibleAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                      {ann.publishedDate || 'Notice'}
                      {ann.subjectName ? ` · ${ann.subjectName}` : ''}
                    </div>
                    <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                      {ann.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {ann.content}
                    </p>
                    {ann.linkUrl && (
                      <Link
                        to={ann.linkUrl}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent)] hover:underline underline-offset-4 pt-1"
                      >
                        {ann.linkLabel || 'View Details'}
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (section.type === 'subjects') {
          return (
            <section key={section.id} className="mx-auto px-4 sm:px-6 lg:px-8 pt-14" style={{ maxWidth }}>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                    {section.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    Course syllabi, unit structures, and subject-wise teaching materials.
                  </p>
                </div>
                <Link
                  to="/teaching"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-accent)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  All Teaching Subjects
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displaySubjects.map((sub) => {
                  const docCount = documents.filter((d) => d.subjectId === sub.id).length;
                  return (
                    <Link
                      key={sub.id}
                      to={`/subjects/${sub.slug}`}
                      className="group bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                          <span>{sub.code} · {sub.semester || 'ECE'}</span>
                          <span>{sub.visibility === 'public' ? 'Public' : 'Protected'}</span>
                        </div>
                        <h3 className="font-display text-xl font-semibold text-[var(--text-primary)] group-hover:text-[var(--color-accent)] transition-colors">
                          {sub.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                          {sub.description}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="tabular-nums">
                          {(sub.units || []).length} Units · {docCount} Resources
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--color-accent)]">
                          Open Course <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        }

        if (section.type === 'notes') {
          return (
            <section key={section.id} className="mx-auto px-4 sm:px-6 lg:px-8 pt-14" style={{ maxWidth }}>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                    {section.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    Daily class handouts, slides, lab manuals, and study repositories.
                  </p>
                </div>
                <Link
                  to="/repository"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-accent)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Open Full Repository
                  <FileText className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {visibleDocs.map((docItem) => (
                  <DocumentCard key={docItem.id} documentItem={docItem} />
                ))}
              </div>
            </section>
          );
        }

        if (section.type === 'blog' && leadPost) {
          return (
            <section key={section.id} className="mx-auto px-4 sm:px-6 lg:px-8 pt-14" style={{ maxWidth }}>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                    {section.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    Technical articles on Control Systems, Wireless Networks, IoT, and Engineering Education.
                  </p>
                </div>
                <Link
                  to="/blog"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-accent)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  All Blog Articles
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Lead Featured Article */}
                <Link
                  to={`/blog/${leadPost.slug}`}
                  className="lg:col-span-7 group bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] overflow-hidden flex flex-col"
                >
                  {leadPost.featuredImage && (
                    <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                      <img
                        src={resolveAssetUrl(leadPost.featuredImage)}
                        alt={leadPost.featuredImageAlt || leadPost.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-200"
                      />
                    </div>
                  )}
                  <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                        {leadPost.category} · {leadPost.publishedDate} · {leadPost.readingTimeMinutes || 5} min read
                        {leadPost.isSampleDemo ? ' · Demonstration Article' : ''}
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)] group-hover:text-[var(--color-accent)] transition-colors">
                        {leadPost.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {leadPost.excerpt}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-accent)] pt-2">
                      Read Article <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>

                {/* Secondary Articles List */}
                <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                  {secondaryPosts.map((post) => (
                    <Link
                      key={post.id}
                      to={`/blog/${post.slug}`}
                      className="group p-5 bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-1.5"
                    >
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                        {post.category} · {post.publishedDate} · {post.readingTimeMinutes || 5} min read
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] group-hover:text-[var(--color-accent)] transition-colors">
                        {post.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                        {post.excerpt}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.type === 'newsletter') {
          return (
            <section key={section.id} className="mx-auto px-4 sm:px-6 lg:px-8 pt-14" style={{ maxWidth }}>
              <div className="rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-6 space-y-2">
                  <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--color-accent)]">
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    Academic Updates
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                    {section.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Receive notifications when new engineering tutorials, course syllabi, or lecture notes are published.
                  </p>
                </div>
                <form onSubmit={handleNewsletterSubmit} className="lg:col-span-6 space-y-3">
                  {/* Honeypot anti-spam field */}
                  <input
                    type="text"
                    value={nlHoneypot}
                    onChange={(e) => setNlHoneypot(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    className="hidden"
                    aria-hidden="true"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={nlName}
                      onChange={(e) => setNlName(e.target.value)}
                      placeholder="Your name (optional)"
                      aria-label="Your name"
                      className="px-3.5 py-2.5 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                    />
                    <input
                      type="email"
                      required
                      value={nlEmail}
                      onChange={(e) => setNlEmail(e.target.value)}
                      placeholder="Email address"
                      aria-label="Email address"
                      className="px-3.5 py-2.5 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="submit"
                      disabled={nlSubmitting}
                      className="px-5 py-2.5 text-sm font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      {nlSubmitting ? 'Subscribing...' : 'Subscribe to Updates'}
                    </button>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Unsubscribe anytime via Admin or Contact.
                    </span>
                  </div>
                  {nlStatus && (
                    <div
                      className={`p-3 rounded-md text-xs flex items-start gap-2 border ${
                        nlStatus.type === 'ok'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                          : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                      }`}
                    >
                      {nlStatus.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                      <span>{nlStatus.msg}</span>
                    </div>
                  )}
                </form>
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
};
