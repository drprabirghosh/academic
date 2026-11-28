import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Copy, Eye, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { BlogPost } from '../../types';
import { computeSeoChecklist, estimateReadingTime, makeId, slugify } from '../../utils/helpers';
import { RichContentRenderer } from '../RichContentRenderer';

export const AdminBlogManager: React.FC = () => {
  const { blogPosts, mediaItems, settings, refreshPublicData } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<string>('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const filtered = blogPosts.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchQ = !q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    const matchS = statusFilter === 'all' || p.status === statusFilter;
    return matchQ && matchS;
  });

  const startNew = () => {
    setEditing({
      id: makeId('post'),
      title: '',
      slug: '',
      subtitle: '',
      excerpt: '',
      content: '',
      category: 'Control Systems',
      tags: [],
      featuredImage: '',
      featuredImageAlt: '',
      authorName: settings.siteName,
      readingTimeMinutes: 3,
      status: 'draft',
      visibility: 'public',
      featured: false,
      allowComments: true,
      isSampleDemo: false,
      publishedDate: new Date().toISOString().slice(0, 10),
      seo: { seoTitle: '', metaDescription: '', includeInSitemap: true },
    });
    setAutosaveStatus('');
  };

  const handleSave = async (postToSave: BlogPost, isAutosave = false) => {
    if (!postToSave.title.trim()) return;
    if (!isAutosave) setSaving(true);
    const finalSlug = postToSave.slug.trim() || slugify(postToSave.title) || postToSave.id;
    const payload: BlogPost = {
      ...postToSave,
      slug: finalSlug,
      readingTimeMinutes: estimateReadingTime(postToSave.content),
    };
    try {
      await setDoc(doc(db, 'blogPosts', payload.id), {
        ...payload,
        createdAt: postToSave.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      setAutosaveStatus(isAutosave ? `Draft autosaved at ${new Date().toLocaleTimeString()}` : 'Saved to Firestore.');
      if (!isAutosave) {
        setEditing(payload);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `blogPosts/${payload.id}`);
    } finally {
      if (!isAutosave) setSaving(false);
    }
  };

  // Autosave draft every 10s while editing a draft with title & content
  useEffect(() => {
    if (!editing || !editing.title.trim() || !editing.content.trim()) return;
    const timer = setInterval(() => {
      if (editing.status === 'draft') {
        void handleSave(editing, true);
      }
    }, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const handleDuplicate = async (post: BlogPost) => {
    const newId = makeId('post');
    const copy: BlogPost = {
      ...post,
      id: newId,
      title: `${post.title} (Copy)`,
      slug: `${post.slug}-copy-${Date.now().toString().slice(-4)}`,
      status: 'draft',
      createdAt: undefined,
    };
    await handleSave(copy);
  };

  const handleDelete = async (post: BlogPost) => {
    if (!window.confirm(`Delete "${post.title}" permanently?`)) return;
    try {
      await deleteDoc(doc(db, 'blogPosts', post.id));
      await refreshPublicData();
      if (editing?.id === post.id) setEditing(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `blogPosts/${post.id}`);
    }
  };

  const insertSnippet = (snippet: string) => {
    if (!editing) return;
    const el = textareaRef.current;
    if (!el) {
      setEditing({ ...editing, content: `${editing.content}\n${snippet}` });
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = editing.content.slice(0, start) + snippet + editing.content.slice(end);
    setEditing({ ...editing, content: next });
  };

  const seoReport = editing
    ? computeSeoChecklist({
        title: editing.title,
        seoTitle: editing.seo?.seoTitle,
        metaDescription: editing.seo?.metaDescription,
        slug: editing.slug,
        content: editing.content,
        featuredImage: editing.featuredImage,
        featuredImageAlt: editing.featuredImageAlt,
      })
    : null;

  if (editing) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl font-semibold">
              {editing.title ? `Editing: ${editing.title}` : 'New Educational Article'}
            </h2>
            {autosaveStatus && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> {autosaveStatus}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700"
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(editing)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Article'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700"
            >
              Back to List
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <input
              type="text"
              value={editing.title}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  title: e.target.value,
                  slug: editing.slug || slugify(e.target.value),
                })
              }
              placeholder="Article Title *"
              className="w-full px-3.5 py-2.5 text-base font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                placeholder="url-slug"
                className="px-3 py-2 text-xs font-mono-tabular rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
              />
              <input
                type="text"
                value={editing.subtitle || ''}
                onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                placeholder="Subtitle (optional)"
                className="px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
              />
            </div>
            <textarea
              rows={2}
              value={editing.excerpt || ''}
              onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
              placeholder="Short summary / excerpt shown on article cards..."
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
            />

            {/* Rich Text / Block Toolbar */}
            <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5 bg-slate-50 dark:bg-slate-900/60">
                {[
                  { label: 'Bold', code: '**bold text**' },
                  { label: 'Italic', code: '*italic text*' },
                  { label: 'Underline', code: '__underlined__' },
                  { label: 'H2', code: '\n## Section Heading\n' },
                  { label: 'H3', code: '\n### Subheading\n' },
                  { label: 'Bullets', code: '\n- Point one\n- Point two\n' },
                  { label: 'Numbered', code: '\n1. Step one\n2. Step two\n' },
                  { label: 'Quote', code: '\n> Key engineering insight...\n' },
                  { label: 'Table', code: '\n| Parameter | Value |\n| :--- | :--- |\n| Bandwidth | 20 MHz |\n' },
                  { label: 'Code', code: '\n```python\nprint("Control response")\n```\n' },
                  { label: 'Math $$', code: '\n$$H(s) = \\frac{\\omega_n^2}{s^2 + 2\\zeta\\omega_n s + \\omega_n^2}$$\n' },
                  { label: 'Image', code: '\n![Caption](/src/assets/images/blog_control_systems_1795683086676.jpg "Figure caption")\n' },
                  { label: 'YouTube', code: '\n{{youtube:https://www.youtube.com/watch?v=dQw4w9WgXcQ}}\n' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => insertSnippet(btn.code)}
                    className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)] hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                rows={18}
                value={editing.content}
                onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                placeholder="Write article content in Markdown with equations ($...$ / $$...$$), code blocks, tables, and embeds..."
                className="w-full p-4 text-sm font-mono-tabular bg-[var(--bg-surface)] focus:outline-none"
              />
            </div>
          </div>

          {/* Right Sidebar Metadata & SEO */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-4 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <div className="font-semibold text-sm">Publishing Settings</div>
              <div>
                <label className="block mb-1 font-medium">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as BlogPost['status'] })}
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">Access Visibility</label>
                <select
                  value={editing.visibility}
                  onChange={(e) => setEditing({ ...editing, visibility: e.target.value as BlogPost['visibility'] })}
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                >
                  <option value="public">Public</option>
                  <option value="login_required">Student Login Required</option>
                  <option value="admin_only">Admin Only</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">Category</label>
                <input
                  type="text"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  list="blog-categories"
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
                <datalist id="blog-categories">
                  <option value="Control Systems" />
                  <option value="Mobile Communication" />
                  <option value="Internet of Things" />
                  <option value="Wireless Networks" />
                  <option value="Electronics" />
                  <option value="Antenna Engineering" />
                  <option value="Engineering Education" />
                  <option value="Student Projects" />
                </datalist>
              </div>
              <div>
                <label className="block mb-1 font-medium">Tags (comma separated)</label>
                <input
                  type="text"
                  value={(editing.tags || []).join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">Published Date</label>
                <input
                  type="date"
                  value={editing.publishedDate || ''}
                  onChange={(e) => setEditing({ ...editing, publishedDate: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(editing.featured)}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                />
                Featured Article
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.allowComments !== false}
                  onChange={(e) => setEditing({ ...editing, allowComments: e.target.checked })}
                />
                Enable Reader Comments
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editing.isSampleDemo)}
                  onChange={(e) => setEditing({ ...editing, isSampleDemo: e.target.checked })}
                />
                Mark as Demonstration Sample
              </label>
            </div>

            <div className="p-4 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <div className="font-semibold text-sm">Featured Image</div>
              <input
                type="text"
                value={editing.featuredImage || ''}
                onChange={(e) => setEditing({ ...editing, featuredImage: e.target.value })}
                placeholder="Image URL or choose from library"
                className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
              {mediaItems.length > 0 && (
                <select
                  value=""
                  onChange={(e) => e.target.value && setEditing({ ...editing, featuredImage: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                >
                  <option value="">Pick from Media Library...</option>
                  {mediaItems.map((m) => (
                    <option key={m.id} value={m.url}>{m.title}</option>
                  ))}
                </select>
              )}
              <input
                type="text"
                value={editing.featuredImageAlt || ''}
                onChange={(e) => setEditing({ ...editing, featuredImageAlt: e.target.value })}
                placeholder="Descriptive alt text"
                className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
            </div>

            {/* Built-in SEO Checklist */}
            <div className="p-4 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">SEO Settings</span>
                {seoReport && (
                  <span className="font-mono-tabular text-[var(--color-accent)]">
                    {seoReport.passed}/{seoReport.total} checks
                  </span>
                )}
              </div>
              <input
                type="text"
                value={editing.seo?.seoTitle || ''}
                onChange={(e) =>
                  setEditing({ ...editing, seo: { ...editing.seo, seoTitle: e.target.value } })
                }
                placeholder="SEO Title"
                className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
              <textarea
                rows={2}
                value={editing.seo?.metaDescription || ''}
                onChange={(e) =>
                  setEditing({ ...editing, seo: { ...editing.seo, metaDescription: e.target.value } })
                }
                placeholder="Meta Description (120–160 chars)"
                className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
              {seoReport && (
                <ul className="space-y-1 pt-1 text-slate-600 dark:text-slate-400">
                  {seoReport.checks.map((c) => (
                    <li key={c.label} className={c.ok ? 'text-emerald-700 dark:text-emerald-400' : ''}>
                      {c.ok ? '✓ ' : '○ '}
                      {c.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {previewOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
            <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="font-display font-semibold">Article Preview: {editing.title}</span>
                <button type="button" onClick={() => setPreviewOpen(false)} className="p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto">
                <RichContentRenderer content={editing.content} />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Blog Management</h1>
          <p className="text-xs text-slate-500">Create, edit, duplicate, schedule, and publish educational articles.</p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
        >
          <Plus className="w-4 h-4" /> New Blog Post
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="scheduled">Scheduled</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((post) => (
              <tr key={post.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/30">
                <td className="px-4 py-3 font-medium">{post.title}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{post.category}</td>
                <td className="px-4 py-3 text-xs font-mono-tabular">{post.status}</td>
                <td className="px-4 py-3 text-xs font-mono-tabular text-slate-500">{post.publishedDate}</td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setEditing(post)}
                    className="text-xs font-medium text-[var(--color-accent)] hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSave({ ...post, status: post.status === 'published' ? 'draft' : 'published' })}
                    className="text-xs text-slate-600 dark:text-slate-300 hover:underline"
                  >
                    {post.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDuplicate(post)}
                    className="text-xs text-slate-500 hover:underline"
                    title="Duplicate"
                  >
                    <Copy className="w-3.5 h-3.5 inline" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(post)}
                    className="text-xs text-red-600 hover:underline"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
