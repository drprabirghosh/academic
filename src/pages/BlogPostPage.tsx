import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Lock, MessageSquare, Share2 } from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { BlogComment } from '../types';
import { extractHeadings, RichContentRenderer } from '../components/RichContentRenderer';
import { makeId, resolveAssetUrl } from '../utils/helpers';

export const BlogPostPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { blogPosts, settings, user, canAccessResource } = useApp();
  const maxWidth = settings.layout?.maxWidth || '1240px';

  const post = blogPosts.find((p) => p.slug === slug);

  const [comments, setComments] = useState<BlogComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const headings = useMemo(() => (post ? extractHeadings(post.content) : []), [post]);

  useEffect(() => {
    if (!post || !post.allowComments) return;
    const loadComments = async () => {
      try {
        const q = query(
          collection(db, 'blogComments'),
          where('postId', '==', post.id),
          where('status', '==', 'approved')
        );
        const snap = await getDocs(q);
        setComments(snap.docs.map((d) => d.data() as BlogComment));
      } catch {
        setComments([]);
      }
    };
    void loadComments();
  }, [post]);

  if (!post) {
    return (
      <div className="mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4" style={{ maxWidth }}>
        <h1 className="font-display text-2xl font-semibold">Article Not Found</h1>
        <Link to="/blog" className="inline-flex items-center gap-2 text-sm text-[var(--color-accent)] hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Educational Blog
        </Link>
      </div>
    );
  }

  if (!canAccessResource(post.visibility)) {
    return (
      <div className="mx-auto px-4 sm:px-6 lg:px-8 py-16" style={{ maxWidth }}>
        <div className="max-w-lg mx-auto bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center space-y-4">
          <Lock className="w-8 h-8 mx-auto text-[var(--color-accent)]" />
          <h1 className="font-display text-2xl font-semibold">{post.title}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This educational article requires an approved student login.
          </p>
          <Link
            to="/portal"
            className="inline-block px-5 py-2.5 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
          >
            Sign in via Portal
          </Link>
        </div>
      </div>
    );
  }

  const relatedPosts = blogPosts
    .filter((p) => p.id !== post.id && p.status === 'published' && canAccessResource(p.visibility))
    .filter((p) => p.category === post.category || p.tags?.some((t) => post.tags?.includes(t)))
    .slice(0, 3);

  const shareUrl = window.location.href;

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !commentText.trim()) return;
    setSubmittingComment(true);
    const id = makeId('cmt');
    const newComment: BlogComment = {
      id,
      postId: post.id,
      authorUid: user.uid,
      authorName: user.displayName || user.email || 'Student',
      content: commentText.trim(),
      status: 'approved',
    };
    try {
      await setDoc(doc(db, 'blogComments', id), {
        ...newComment,
        createdAt: serverTimestamp(),
      });
      setComments((prev) => [...prev, newComment]);
      setCommentText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `blogComments/${id}`);
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <article className="mx-auto px-4 sm:px-6 lg:px-8 py-12" style={{ maxWidth }}>
      <div className="max-w-4xl mx-auto space-y-6 pb-8 border-b border-slate-200 dark:border-slate-800">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[var(--color-accent)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          All Articles
        </Link>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
          <span>{post.category}</span>
          <span aria-hidden="true">·</span>
          <span>Published {post.publishedDate}</span>
          <span aria-hidden="true">·</span>
          <span>{post.readingTimeMinutes || 5} min read</span>
          {post.isSampleDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 dark:text-amber-400">Demonstration Content</span>
            </>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[var(--text-primary)] leading-tight headline-balance">
          {post.title}
        </h1>

        {post.subtitle && (
          <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            {post.subtitle}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="text-sm text-slate-700 dark:text-slate-200 font-medium">
            By {post.authorName || settings.siteName}
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              LinkedIn
            </a>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              X
            </a>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Copied' : 'Copy Link'}
            </button>
          </div>
        </div>
      </div>

      {post.featuredImage && (
        <figure className="max-w-4xl mx-auto my-8">
          <img
            src={resolveAssetUrl(post.featuredImage)}
            alt={post.featuredImageAlt || post.title}
            referrerPolicy="no-referrer"
            className="w-full max-h-[480px] object-cover rounded-[var(--radius-card)] border border-slate-200 dark:border-slate-800"
          />
          {post.featuredImageAlt && (
            <figcaption className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">
              {post.featuredImageAlt}
            </figcaption>
          )}
        </figure>
      )}

      {/* Asymmetric Reading Canvas + Table of Contents */}
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 pt-4">
        <div className="lg:col-span-8 max-w-prose">
          <RichContentRenderer content={post.content} />

          {post.tags && post.tags.length > 0 && (
            <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              Topics: {post.tags.join(' · ')}
            </div>
          )}

          {/* Reader Comments */}
          {post.allowComments && (
            <section className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 space-y-6">
              <h2 className="font-display text-xl font-semibold flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[var(--color-accent)]" aria-hidden="true" />
                Discussion ({comments.length})
              </h2>

              {user && user.emailVerified ? (
                <form onSubmit={handleCommentSubmit} className="space-y-3">
                  <textarea
                    rows={3}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Ask a technical question or share feedback..."
                    required
                    className="w-full p-3 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
                  />
                  <button
                    type="submit"
                    disabled={submittingComment}
                    className="px-4 py-2 text-xs font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 disabled:opacity-50"
                  >
                    {submittingComment ? 'Posting...' : 'Post Comment'}
                  </button>
                </form>
              ) : (
                <p className="text-sm text-slate-500">
                  <Link to="/portal" className="text-[var(--color-accent)] hover:underline">
                    Sign in via the Portal
                  </Link>{' '}
                  to participate in article discussions.
                </p>
              )}

              <div className="space-y-4">
                {comments.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-1"
                  >
                    <div className="text-xs font-semibold text-[var(--text-primary)]">{c.authorName}</div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{c.content}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Margin TOC & Related Posts */}
        <aside className="lg:col-span-4 space-y-6">
          {headings.length > 0 && (
            <div className="p-5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-3 lg:sticky lg:top-24">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Table of Contents
              </div>
              <nav className="space-y-2 text-sm">
                {headings.map((h) => (
                  <a
                    key={h.id}
                    href={`#${window.location.hash.split('#')[1] || ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`block text-slate-600 dark:text-slate-300 hover:text-[var(--color-accent)] ${
                      h.level === 3 ? 'pl-3 text-xs' : 'font-medium'
                    }`}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </div>
          )}

          {relatedPosts.length > 0 && (
            <div className="p-5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Related Reading
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {relatedPosts.map((rp) => (
                  <Link key={rp.id} to={`/blog/${rp.slug}`} className="block py-2.5 first:pt-0 last:pb-0 group">
                    <div className="text-xs text-slate-500 font-mono-tabular">{rp.category}</div>
                    <div className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--color-accent)]">
                      {rp.title}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </article>
  );
};
