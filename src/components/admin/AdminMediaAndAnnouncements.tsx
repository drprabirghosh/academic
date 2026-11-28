import React, { useState } from 'react';
import { Copy, Plus, Save, Search, Trash2, Upload } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType, storage } from '../../lib/firebase';
import { AccessVisibility, Announcement, MediaItem } from '../../types';
import { makeId, resolveAssetUrl } from '../../utils/helpers';

export const AdminMediaAndAnnouncements: React.FC<{ mode: 'media' | 'announcements' }> = ({ mode }) => {
  const { mediaItems, announcements, subjects, refreshPublicData } = useApp();

  // Media state
  const [mediaSearch, setMediaSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mediaErr, setMediaErr] = useState<string | null>(null);

  // Announcement state
  const [editingAnn, setEditingAnn] = useState<Announcement | null>(null);

  const handleUploadImages = async (files: FileList | null) => {
    if (!files) return;
    setMediaErr(null);
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const id = makeId('med');
      let url = '';
      let storagePath = '';
      try {
        storagePath = `media/${id}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const sRef = ref(storage, storagePath);
        await uploadBytes(sRef, file);
        url = await getDownloadURL(sRef);
      } catch {
        if (file.size <= 600 * 1024) {
          url = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.readAsDataURL(file);
          });
        } else {
          setMediaErr(`"${file.name}" exceeds 600 KB and Storage upload is not configured yet.`);
          continue;
        }
      }

      const item: MediaItem = {
        id,
        title: file.name.replace(/\.[^/.]+$/, ''),
        altText: file.name,
        description: '',
        category: 'Uploaded',
        url,
        storagePath,
        mimeType: file.type,
        sizeBytes: file.size,
      };
      try {
        await setDoc(doc(db, 'mediaLibrary', id), {
          ...item,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `mediaLibrary/${id}`);
      }
    }
    await refreshPublicData();
  };

  const handleDeleteMedia = async (item: MediaItem) => {
    if (!window.confirm(`Remove "${item.title}" from media library?`)) return;
    try {
      await deleteDoc(doc(db, 'mediaLibrary', item.id));
      await refreshPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `mediaLibrary/${item.id}`);
    }
  };

  const handleSaveAnn = async (ann: Announcement) => {
    if (!ann.title.trim() || !ann.content.trim()) return;
    const subj = subjects.find((s) => s.id === ann.subjectId);
    const payload: Announcement = {
      ...ann,
      subjectName: subj?.title || '',
    };
    try {
      await setDoc(doc(db, 'announcements', payload.id), {
        ...payload,
        createdAt: ann.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      setEditingAnn(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `announcements/${payload.id}`);
    }
  };

  const handleDeleteAnn = async (ann: Announcement) => {
    if (!window.confirm(`Delete announcement "${ann.title}"?`)) return;
    try {
      await deleteDoc(doc(db, 'announcements', ann.id));
      await refreshPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `announcements/${ann.id}`);
    }
  };

  if (mode === 'media') {
    const filteredMedia = mediaItems.filter((m) =>
      !mediaSearch.trim() || m.title.toLowerCase().includes(mediaSearch.toLowerCase())
    );
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold">Media Library</h1>
            <p className="text-xs text-slate-500">Manage profile photos, blog visuals, banners, and alt text.</p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950 cursor-pointer">
            <Upload className="w-4 h-4" /> Upload Images
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => void handleUploadImages(e.target.files)}
              className="hidden"
            />
          </label>
        </div>

        {mediaErr && (
          <div className="p-3 rounded text-xs bg-red-50 border border-red-200 text-red-800">{mediaErr}</div>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={mediaSearch}
            onChange={(e) => setMediaSearch(e.target.value)}
            placeholder="Search media..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMedia.map((m) => (
            <div key={m.id} className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col justify-between">
              <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-900">
                <img
                  src={resolveAssetUrl(m.url)}
                  alt={m.altText || m.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-2 text-xs">
                <div className="font-semibold text-sm">{m.title}</div>
                <div className="text-slate-500">Alt: {m.altText || 'None'}</div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(m.url);
                      setCopiedId(m.id);
                      setTimeout(() => setCopiedId(null), 1500);
                    }}
                    className="inline-flex items-center gap-1 text-[var(--color-accent)] font-medium"
                  >
                    <Copy className="w-3.5 h-3.5" /> {copiedId === m.id ? 'Copied URL' : 'Copy URL'}
                  </button>
                  <button type="button" onClick={() => void handleDeleteMedia(m)} className="text-red-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Announcements</h1>
          <p className="text-xs text-slate-500">Publish course updates, exam notices, and student portal alerts.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditingAnn({
              id: makeId('ann'),
              title: '',
              content: '',
              subjectId: '',
              linkUrl: '',
              linkLabel: '',
              visibility: 'public',
              pinned: false,
              status: 'published',
              publishedDate: new Date().toISOString().slice(0, 10),
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
        >
          <Plus className="w-4 h-4" /> New Announcement
        </button>
      </div>

      {editingAnn && (
        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4 text-xs">
          <input
            type="text"
            value={editingAnn.title}
            onChange={(e) => setEditingAnn({ ...editingAnn, title: e.target.value })}
            placeholder="Announcement Title *"
            className="w-full px-3 py-2 text-sm rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
          <textarea
            rows={3}
            value={editingAnn.content}
            onChange={(e) => setEditingAnn({ ...editingAnn, content: e.target.value })}
            placeholder="Announcement message *"
            className="w-full px-3 py-2 text-sm rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={editingAnn.subjectId || ''}
              onChange={(e) => setEditingAnn({ ...editingAnn, subjectId: e.target.value })}
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              <option value="">All Subjects / General</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
            <select
              value={editingAnn.visibility}
              onChange={(e) => setEditingAnn({ ...editingAnn, visibility: e.target.value as AccessVisibility })}
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              <option value="public">Public (Homepage + Portal)</option>
              <option value="login_required">Students Only</option>
              <option value="admin_only">Admin Only</option>
            </select>
            <input
              type="date"
              value={editingAnn.publishedDate || ''}
              onChange={(e) => setEditingAnn({ ...editingAnn, publishedDate: e.target.value })}
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleSaveAnn(editingAnn)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[var(--color-primary)] text-white dark:text-slate-950 font-medium"
            >
              <Save className="w-3.5 h-3.5" /> Save Announcement
            </button>
            <button type="button" onClick={() => setEditingAnn(null)} className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {announcements.map((a) => (
          <div key={a.id} className="p-4 rounded-lg bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-mono-tabular text-slate-500">
                {a.publishedDate} · {a.visibility} {a.subjectName ? `· ${a.subjectName}` : ''}
              </div>
              <div className="font-semibold text-sm">{a.title}</div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{a.content}</p>
            </div>
            <div className="flex gap-2 text-xs shrink-0">
              <button type="button" onClick={() => setEditingAnn(a)} className="text-[var(--color-accent)] font-medium">
                Edit
              </button>
              <button type="button" onClick={() => void handleDeleteAnn(a)} className="text-red-600">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
