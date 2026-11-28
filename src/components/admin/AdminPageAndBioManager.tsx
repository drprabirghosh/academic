import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Download, Eye, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType, storage } from '../../lib/firebase';
import { AccessVisibility, BiographySection, CmsPage, PageBlock } from '../../types';
import { isSafeDownloadUrl, makeId, slugify, triggerFileDownload } from '../../utils/helpers';

export const AdminPageAndBioManager: React.FC = () => {
  const { pages, settings, documents, refreshPublicData } = useApp();
  const [subTab, setSubTab] = useState<'pages' | 'bio'>('pages');

  // CMS Pages State
  const [editingPage, setEditingPage] = useState<CmsPage | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Biography State
  const [bioSections, setBioSections] = useState<BiographySection[]>(
    settings.biography?.sections || []
  );
  const [showPlaceholderNotice, setShowPlaceholderNotice] = useState(
    settings.biography?.isPlaceholderNoticeVisible ?? true
  );
  const [cvUrl, setCvUrl] = useState(settings.biography?.cvUrl || '');
  const [cvFileName, setCvFileName] = useState(settings.biography?.cvFileName || '');
  const [cvIsPlaceholder, setCvIsPlaceholder] = useState(
    settings.biography?.cvIsPlaceholder ?? true
  );
  const [cvUploading, setCvUploading] = useState(false);
  const [bioSavedMsg, setBioSavedMsg] = useState<string | null>(null);
  const [bioErrorMsg, setBioErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!settings.biography) return;
    setBioSections(settings.biography.sections || []);
    setShowPlaceholderNotice(settings.biography.isPlaceholderNoticeVisible ?? true);
    setCvUrl(settings.biography.cvUrl || '');
    setCvFileName(settings.biography.cvFileName || '');
    setCvIsPlaceholder(settings.biography.cvIsPlaceholder ?? true);
  }, [settings.biography]);

  const startNewPage = () => {
    setEditingPage({
      id: makeId('page'),
      title: '',
      slug: '',
      subtitle: '',
      template: 'academic',
      blocks: [
        { id: makeId('blk'), type: 'heading', content: 'Section Title' },
        { id: makeId('blk'), type: 'text', content: 'Add your academic page content here...' },
      ],
      visibility: 'public',
      allowedGroupIds: [],
      showInNav: true,
      navOrder: pages.length + 1,
      parentSlug: '',
      status: 'draft',
      seo: { seoTitle: '', metaDescription: '', includeInSitemap: true },
    });
  };

  const handleSavePage = async (p: CmsPage) => {
    if (!p.title.trim()) return;
    setSaving(true);
    const payload: CmsPage = {
      ...p,
      slug: p.slug.trim() || slugify(p.title) || p.id,
    };
    try {
      await setDoc(doc(db, 'pages', payload.id), {
        ...payload,
        createdAt: p.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      setEditingPage(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `pages/${payload.id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePage = async (p: CmsPage) => {
    if (!window.confirm(`Delete page "${p.title}"?`)) return;
    try {
      await deleteDoc(doc(db, 'pages', p.id));
      await refreshPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `pages/${p.id}`);
    }
  };

  const addBlock = (type: PageBlock['type']) => {
    if (!editingPage) return;
    const blk: PageBlock = {
      id: makeId('blk'),
      type,
      content: type === 'heading' ? 'New Heading' : type === 'text' ? 'Paragraph content...' : '',
      label: type === 'button' ? 'Open Link' : undefined,
      url: type === 'button' || type === 'image' || type === 'video' ? 'https://' : undefined,
      rows:
        type === 'table'
          ? [
              ['Column 1', 'Column 2'],
              ['Item A', 'Details'],
            ]
          : undefined,
    };
    setEditingPage({ ...editingPage, blocks: [...(editingPage.blocks || []), blk] });
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    if (!editingPage?.blocks) return;
    const arr = [...editingPage.blocks];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    setEditingPage({ ...editingPage, blocks: arr });
  };

  // Biography handlers
  const persistBioSettings = async (nextBio: {
    isPlaceholderNoticeVisible: boolean;
    cvUrl: string;
    cvFileName: string;
    cvIsPlaceholder: boolean;
    sections: BiographySection[];
  }) => {
    await setDoc(doc(db, 'websiteSettings', 'global'), {
      ...settings,
      biography: {
        ...nextBio,
        sections: nextBio.sections.map((s, i) => ({ ...s, order: i + 1 })),
      },
      updatedAt: serverTimestamp(),
    });
    await refreshPublicData();
  };

  const handleCvUpload = async (file: File | null) => {
    if (!file) return;
    setCvUploading(true);
    setBioSavedMsg(null);
    setBioErrorMsg(null);

    let nextUrl = '';
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storageRef = ref(storage, `public/cv/${Date.now()}_${safeName}`);
      await Promise.race([
        uploadBytes(storageRef, file),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Storage upload timed out')), 8000)),
      ]);
      nextUrl = await getDownloadURL(storageRef);
    } catch {
      if (file.size <= 680 * 1024) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Failed to read PDF file.'));
          reader.readAsDataURL(file);
        });
        if (dataUrl.length > 945000) {
          setBioErrorMsg(
            `Upload failed: "${file.name}" base64 size exceeds the 945 KB Firestore inline limit. Deploy storage.rules, compress the PDF under 680 KB, or paste a direct PDF link below.`
          );
          setCvUploading(false);
          return;
        }
        const blobId = makeId('cv_pdf');
        try {
          await setDoc(doc(db, 'documentBlobs', blobId), {
            id: blobId,
            documentId: blobId,
            visibility: 'public',
            allowedGroupIds: [],
            mimeType: file.type || 'application/pdf',
            fileName: file.name,
            dataUrl,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          nextUrl = `blob:${blobId}`;
        } catch (blobErr: unknown) {
          const msg = blobErr instanceof Error ? blobErr.message : 'Unable to save CV file to Firestore.';
          setBioErrorMsg(`Failed to save CV PDF to Firestore: ${msg}`);
          setCvUploading(false);
          return;
        }
      } else {
        setBioErrorMsg(
          `Upload failed: "${file.name}" is ${(file.size / 1024).toFixed(0)} KB (over the 680 KB inline limit) and Firebase Storage rules (storage.rules) are not deployed yet. Either compress the PDF under 680 KB, deploy storage.rules, or paste a direct PDF URL (such as Google Drive or ./cv.pdf) below.`
        );
        setCvUploading(false);
        return;
      }
    }

    try {
      setCvUrl(nextUrl);
      setCvFileName(file.name);
      setCvIsPlaceholder(false);
      await persistBioSettings({
        isPlaceholderNoticeVisible: showPlaceholderNotice,
        cvUrl: nextUrl,
        cvFileName: file.name,
        cvIsPlaceholder: false,
        sections: bioSections,
      });
      setBioSavedMsg(`CV "${file.name}" uploaded and published! The Download CV (PDF) button is now active on the Biography page.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown Firestore error';
      setBioErrorMsg(`Could not publish CV settings to Firestore: ${msg}`);
    } finally {
      setCvUploading(false);
    }
  };

  const handleTestCvDownload = async () => {
    if (!cvUrl) return;
    setBioErrorMsg(null);
    const trimmed = cvUrl.trim();
    const name = cvFileName || 'Curriculum_Vitae.pdf';
    if (trimmed.startsWith('blob:')) {
      const snap = await getDoc(doc(db, 'documentBlobs', trimmed.slice(5)));
      if (snap.exists() && snap.data().dataUrl) {
        triggerFileDownload(String(snap.data().dataUrl), name);
      } else {
        setBioErrorMsg('CV payload not found in Firestore.');
      }
      return;
    }
    if (trimmed.startsWith('doc:')) {
      const docId = trimmed.slice(4);
      const linked = documents.find((d) => d.id === docId);
      if (linked?.downloadUrl && isSafeDownloadUrl(linked.downloadUrl)) {
        triggerFileDownload(linked.downloadUrl, linked.fileName || name);
        return;
      }
      const snap = await getDoc(doc(db, 'documentBlobs', docId));
      if (snap.exists() && snap.data().dataUrl) {
        triggerFileDownload(String(snap.data().dataUrl), linked?.fileName || name);
      } else {
        setBioErrorMsg('Linked repository document file not found.');
      }
      return;
    }
    triggerFileDownload(trimmed, name);
  };

  const handleSaveBio = async () => {
    setSaving(true);
    setBioSavedMsg(null);
    setBioErrorMsg(null);
    const hasUrl = Boolean(cvUrl.trim() && isSafeDownloadUrl(cvUrl.trim()));
    try {
      await persistBioSettings({
        isPlaceholderNoticeVisible: showPlaceholderNotice,
        cvUrl: cvUrl.trim(),
        cvFileName: cvFileName.trim() || 'Curriculum_Vitae.pdf',
        cvIsPlaceholder: hasUrl ? false : cvIsPlaceholder,
        sections: bioSections,
      });
      if (hasUrl) {
        setCvIsPlaceholder(false);
      }
      setBioSavedMsg('Biography & CV saved to Firestore.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to save biography settings.';
      setBioErrorMsg(`Failed to save Biography & CV: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  const moveBioSection = (idx: number, dir: -1 | 1) => {
    const arr = [...bioSections];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    setBioSections(arr);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Pages &amp; Academic Biography</h1>
          <p className="text-xs text-slate-500">Create custom pages using structured blocks or edit your academic CV sections.</p>
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSubTab('pages')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              subTab === 'pages' ? 'bg-[var(--bg-surface)] shadow-sm' : 'text-slate-500'
            }`}
          >
            Custom Pages ({pages.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('bio')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              subTab === 'bio' ? 'bg-[var(--bg-surface)] shadow-sm' : 'text-slate-500'
            }`}
          >
            Biography &amp; CV
          </button>
        </div>
      </div>

      {subTab === 'pages' ? (
        editingPage ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-xl font-semibold">
                {editingPage.title || 'New Custom Page'}
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSavePage(editingPage)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
                >
                  <Save className="w-3.5 h-3.5" /> Save Page
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
                  className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-4">
                <input
                  type="text"
                  value={editingPage.title}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      title: e.target.value,
                      slug: editingPage.slug || slugify(e.target.value),
                    })
                  }
                  placeholder="Page Title *"
                  className="w-full px-3.5 py-2.5 text-base font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
                />
                <input
                  type="text"
                  value={editingPage.subtitle || ''}
                  onChange={(e) => setEditingPage({ ...editingPage, subtitle: e.target.value })}
                  placeholder="Page Subtitle"
                  className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
                />

                {/* Structured Block Builder */}
                <div className="p-4 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-sm font-semibold">Content Blocks</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(['heading', 'text', 'image', 'button', 'table', 'video', 'document', 'divider'] as const).map((bType) => (
                        <button
                          key={bType}
                          type="button"
                          onClick={() => addBlock(bType)}
                          className="px-2.5 py-1 text-xs rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 capitalize"
                        >
                          + {bType}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(editingPage.blocks || []).map((blk, bIdx) => (
                    <div key={blk.id} className="p-3.5 rounded border border-slate-200 dark:border-slate-800 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-tabular uppercase text-[var(--color-accent)]">{blk.type}</span>
                        <div className="flex gap-1">
                          <button type="button" onClick={() => moveBlock(bIdx, -1)} className="p-1"><ArrowUp className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => moveBlock(bIdx, 1)} className="p-1"><ArrowDown className="w-3.5 h-3.5" /></button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingPage({
                                ...editingPage,
                                blocks: editingPage.blocks?.filter((b) => b.id !== blk.id),
                              })
                            }
                            className="p-1 text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {(blk.type === 'heading' || blk.type === 'text') && (
                        <textarea
                          rows={blk.type === 'text' ? 3 : 1}
                          value={blk.content || ''}
                          onChange={(e) => {
                            const next = [...(editingPage.blocks || [])];
                            next[bIdx] = { ...blk, content: e.target.value };
                            setEditingPage({ ...editingPage, blocks: next });
                          }}
                          className="w-full px-3 py-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                        />
                      )}

                      {(blk.type === 'image' || blk.type === 'video' || blk.type === 'button') && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <input
                            type="text"
                            value={blk.url || ''}
                            onChange={(e) => {
                              const next = [...(editingPage.blocks || [])];
                              next[bIdx] = { ...blk, url: e.target.value };
                              setEditingPage({ ...editingPage, blocks: next });
                            }}
                            placeholder="URL"
                            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                          />
                          <input
                            type="text"
                            value={blk.type === 'button' ? blk.label || '' : blk.alt || ''}
                            onChange={(e) => {
                              const next = [...(editingPage.blocks || [])];
                              next[bIdx] =
                                blk.type === 'button'
                                  ? { ...blk, label: e.target.value }
                                  : { ...blk, alt: e.target.value };
                              setEditingPage({ ...editingPage, blocks: next });
                            }}
                            placeholder={blk.type === 'button' ? 'Button Label' : 'Alt text / Title'}
                            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                          />
                        </div>
                      )}

                      {blk.type === 'document' && (
                        <select
                          value={blk.documentId || ''}
                          onChange={(e) => {
                            const next = [...(editingPage.blocks || [])];
                            next[bIdx] = { ...blk, documentId: e.target.value };
                            setEditingPage({ ...editingPage, blocks: next });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                        >
                          <option value="">Select repository document...</option>
                          {documents.map((d) => (
                            <option key={d.id} value={d.id}>{d.title}</option>
                          ))}
                        </select>
                      )}

                      {blk.type === 'table' && (
                        <textarea
                          rows={3}
                          value={(blk.rows || []).map((r) => r.join(' | ')).join('\n')}
                          onChange={(e) => {
                            const rows = e.target.value
                              .split('\n')
                              .map((line) => line.split('|').map((c) => c.trim()));
                            const next = [...(editingPage.blocks || [])];
                            next[bIdx] = { ...blk, rows };
                            setEditingPage({ ...editingPage, blocks: next });
                          }}
                          placeholder="Row 1 Col 1 | Row 1 Col 2"
                          className="w-full px-2.5 py-1.5 text-xs font-mono-tabular rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 space-y-4">
                <div className="p-4 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                  <div className="font-semibold text-sm">Page Settings</div>
                  <div>
                    <label className="block mb-1 font-medium">URL Slug</label>
                    <input
                      type="text"
                      value={editingPage.slug}
                      onChange={(e) => setEditingPage({ ...editingPage, slug: slugify(e.target.value) })}
                      className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block mb-1 font-medium">Template</label>
                    <select
                      value={editingPage.template}
                      onChange={(e) => setEditingPage({ ...editingPage, template: e.target.value as CmsPage['template'] })}
                      className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    >
                      <option value="standard">Standard Reading Width</option>
                      <option value="wide">Wide Container</option>
                      <option value="academic">Academic Monograph</option>
                      <option value="resource">Resource Layout</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-medium">Status</label>
                    <select
                      value={editingPage.status}
                      onChange={(e) => setEditingPage({ ...editingPage, status: e.target.value as 'published' | 'draft' })}
                      className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-medium">Visibility</label>
                    <select
                      value={editingPage.visibility}
                      onChange={(e) => setEditingPage({ ...editingPage, visibility: e.target.value as AccessVisibility })}
                      className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                    >
                      <option value="public">Public</option>
                      <option value="login_required">Login Required</option>
                      <option value="group_restricted">Group Restricted</option>
                      <option value="admin_only">Admin Only</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block mb-1 font-medium">Nav Order</label>
                      <input
                        type="number"
                        value={editingPage.navOrder ?? 1}
                        onChange={(e) => setEditingPage({ ...editingPage, navOrder: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 font-medium">Parent Slug</label>
                      <input
                        type="text"
                        value={editingPage.parentSlug || ''}
                        onChange={(e) => setEditingPage({ ...editingPage, parentSlug: slugify(e.target.value) })}
                        className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(editingPage.showInNav)}
                      onChange={(e) => setEditingPage({ ...editingPage, showInNav: e.target.checked })}
                    />
                    Show in Navigation Menus
                  </label>
                </div>
              </div>
            </div>

            {previewOpen && (
              <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
                <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg max-w-2xl w-full p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                    <span className="font-display font-semibold">{editingPage.title}</span>
                    <button type="button" onClick={() => setPreviewOpen(false)}><X className="w-4 h-4" /></button>
                  </div>
                  <div className="space-y-3 text-sm">
                    {(editingPage.blocks || []).map((b) => (
                      <div key={b.id}>{b.content || b.label || b.url || `[${b.type}]`}</div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={startNewPage}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
              >
                <Plus className="w-4 h-4" /> Create Custom Page
              </button>
            </div>
            <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Page Title</th>
                    <th className="px-4 py-3 font-medium">Slug</th>
                    <th className="px-4 py-3 font-medium">Visibility</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pages.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-medium">{p.title}</td>
                      <td className="px-4 py-3 text-xs font-mono-tabular text-slate-500">/page/{p.slug}</td>
                      <td className="px-4 py-3 text-xs font-mono-tabular">{p.visibility}</td>
                      <td className="px-4 py-3 text-xs font-mono-tabular">{p.status}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button type="button" onClick={() => setEditingPage(p)} className="text-xs font-medium text-[var(--color-accent)] hover:underline">
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleSavePage({
                              ...p,
                              id: makeId('page'),
                              title: `${p.title} (Copy)`,
                              slug: `${p.slug}-copy-${Date.now().toString().slice(-3)}`,
                              status: 'draft',
                              createdAt: undefined,
                            })
                          }
                          className="text-xs text-slate-500"
                        >
                          <Copy className="w-3.5 h-3.5 inline" />
                        </button>
                        <button type="button" onClick={() => void handleDeletePage(p)} className="text-xs text-red-600">
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        <div className="space-y-6">
          <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold">Curriculum Vitae (PDF) &amp; Biography Controls</h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveBio()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
              >
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Biography & CV'}
              </button>
            </div>

            {bioSavedMsg && (
              <div className="p-3 rounded text-xs bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200">
                {bioSavedMsg}
              </div>
            )}

            {bioErrorMsg && (
              <div className="p-3 rounded text-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200">
                {bioErrorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showPlaceholderNotice}
                  onChange={(e) => setShowPlaceholderNotice(e.target.checked)}
                />
                Show "Placeholder Content Notice" banner on Biography page
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  {cvUploading ? 'Uploading PDF...' : 'Upload CV PDF'}
                  <input
                    type="file"
                    accept="application/pdf"
                    disabled={cvUploading}
                    onChange={(e) => {
                      void handleCvUpload(e.target.files?.[0] || null);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
                <span className="font-mono-tabular text-slate-500 truncate max-w-[200px]">
                  {!cvUrl || cvIsPlaceholder ? 'Placeholder CV active' : cvFileName || 'CV Ready'}
                </span>
                {cvUrl && !cvIsPlaceholder && isSafeDownloadUrl(cvUrl) && (
                  <button
                    type="button"
                    onClick={() => void handleTestCvDownload()}
                    className="inline-flex items-center gap-1 text-[var(--color-accent)] hover:underline font-medium"
                  >
                    <Download className="w-3.5 h-3.5" /> Test Download
                  </button>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block mb-1 font-medium text-slate-600 dark:text-slate-300">
                  Or Direct CV PDF URL
                </label>
                <input
                  type="text"
                  value={cvUrl.startsWith('data:') || cvUrl.startsWith('blob:') || cvUrl.startsWith('doc:') ? '' : cvUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCvUrl(val);
                    setCvIsPlaceholder(!val.trim());
                  }}
                  placeholder={
                    cvUrl.startsWith('data:') || cvUrl.startsWith('blob:') || cvUrl.startsWith('doc:')
                      ? 'Uploaded / Linked CV Active'
                      : 'https://... or ./cv.pdf'
                  }
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
              <div>
                <label className="block mb-1 font-medium text-slate-600 dark:text-slate-300">
                  Or Pick from Document Repository
                </label>
                <select
                  value={cvUrl.startsWith('doc:') ? cvUrl : ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    const chosen = documents.find((d) => `doc:${d.id}` === val);
                    setCvUrl(val);
                    setCvFileName(chosen?.fileName || 'Curriculum_Vitae.pdf');
                    setCvIsPlaceholder(false);
                  }}
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                >
                  <option value="">Select uploaded repository file...</option>
                  {documents
                    .filter((d) => !d.isSamplePlaceholder)
                    .map((d) => (
                      <option key={d.id} value={`doc:${d.id}`}>
                        {d.title} ({d.fileName})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium text-slate-600 dark:text-slate-300">
                  CV Download Filename
                </label>
                <input
                  type="text"
                  value={cvFileName}
                  onChange={(e) => setCvFileName(e.target.value)}
                  placeholder="Dr_Prabir_Ghosh_CV.pdf"
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-display text-base font-semibold">Biography Sections</h3>
              <button
                type="button"
                onClick={() =>
                  setBioSections([
                    ...bioSections,
                    {
                      id: makeId('bio'),
                      title: 'New Biography Section',
                      category: 'activities',
                      content: '',
                      items: [],
                      visible: true,
                      order: bioSections.length + 1,
                    },
                  ])
                }
                className="px-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700"
              >
                + Add Section
              </button>
            </div>

            {bioSections.map((sec, idx) => (
              <div key={sec.id} className="p-5 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) => {
                      const next = [...bioSections];
                      next[idx] = { ...sec, title: e.target.value };
                      setBioSections(next);
                    }}
                    className="font-display font-semibold text-base px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] flex-1"
                  />
                  <div className="flex items-center gap-2 text-xs">
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={sec.visible}
                        onChange={(e) => {
                          const next = [...bioSections];
                          next[idx] = { ...sec, visible: e.target.checked };
                          setBioSections(next);
                        }}
                      />
                      Visible
                    </label>
                    <button type="button" onClick={() => moveBioSection(idx, -1)} className="p-1"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => moveBioSection(idx, 1)} className="p-1"><ArrowDown className="w-3.5 h-3.5" /></button>
                    <button
                      type="button"
                      onClick={() => setBioSections(bioSections.filter((s) => s.id !== sec.id))}
                      className="p-1 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={sec.content}
                  onChange={(e) => {
                    const next = [...bioSections];
                    next[idx] = { ...sec, content: e.target.value };
                    setBioSections(next);
                  }}
                  placeholder="Section narrative..."
                  className="w-full px-3 py-2 text-sm rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />

                {/* Structured Entries (Degrees, Publications, Experience, Memberships, etc.) */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Structured Entries ({(sec.items || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...bioSections];
                        const existingItems = sec.items || [];
                        next[idx] = {
                          ...sec,
                          items: [
                            ...existingItems,
                            {
                              heading: '',
                              subheading: '',
                              period: '',
                              detail: '',
                            },
                          ],
                        };
                        setBioSections(next);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Plus className="w-3 h-3" /> Add Entry
                    </button>
                  </div>

                  {(sec.items || []).map((item, itemIdx) => (
                    <div
                      key={itemIdx}
                      className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-[var(--bg-canvas)] space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-slate-400">Entry #{itemIdx + 1}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const items = [...(sec.items || [])];
                              if (itemIdx === 0) return;
                              [items[itemIdx], items[itemIdx - 1]] = [items[itemIdx - 1], items[itemIdx]];
                              const next = [...bioSections];
                              next[idx] = { ...sec, items };
                              setBioSections(next);
                            }}
                            className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                            aria-label="Move entry up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const items = [...(sec.items || [])];
                              if (itemIdx >= items.length - 1) return;
                              [items[itemIdx], items[itemIdx + 1]] = [items[itemIdx + 1], items[itemIdx]];
                              const next = [...bioSections];
                              next[idx] = { ...sec, items };
                              setBioSections(next);
                            }}
                            className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                            aria-label="Move entry down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const items = (sec.items || []).filter((_, j) => j !== itemIdx);
                              const next = [...bioSections];
                              next[idx] = { ...sec, items };
                              setBioSections(next);
                            }}
                            className="p-1 text-red-600"
                            aria-label="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={item.heading}
                          onChange={(e) => {
                            const items = [...(sec.items || [])];
                            items[itemIdx] = { ...item, heading: e.target.value };
                            const next = [...bioSections];
                            next[idx] = { ...sec, items };
                            setBioSections(next);
                          }}
                          placeholder="Degree / Role / Paper Title"
                          className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)] font-medium"
                        />
                        <input
                          type="text"
                          value={item.period || ''}
                          onChange={(e) => {
                            const items = [...(sec.items || [])];
                            items[itemIdx] = { ...item, period: e.target.value };
                            const next = [...bioSections];
                            next[idx] = { ...sec, items };
                            setBioSections(next);
                          }}
                          placeholder="Year / Period / DOI"
                          className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)] font-mono-tabular"
                        />
                      </div>

                      <input
                        type="text"
                        value={item.subheading || ''}
                        onChange={(e) => {
                          const items = [...(sec.items || [])];
                          items[itemIdx] = { ...item, subheading: e.target.value };
                          const next = [...bioSections];
                          next[idx] = { ...sec, items };
                          setBioSections(next);
                        }}
                        placeholder="University / Institution / Journal"
                        className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
                      />

                      <textarea
                        rows={2}
                        value={item.detail || ''}
                        onChange={(e) => {
                          const items = [...(sec.items || [])];
                          items[itemIdx] = { ...item, detail: e.target.value };
                          const next = [...bioSections];
                          next[idx] = { ...sec, items };
                          setBioSections(next);
                        }}
                        placeholder="Details / Research focus / Abstract..."
                        className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveBio()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
              >
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Biography & CV'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
