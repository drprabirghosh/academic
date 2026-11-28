import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Search, Trash2 } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType, storage } from '../../lib/firebase';
import { AccessVisibility, DocumentItem } from '../../types';
import { formatBytes, makeId } from '../../utils/helpers';

export const AdminDocumentManager: React.FC = () => {
  const { documents, subjects, groups, refreshPublicData } = useApp();

  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);

  // Upload state
  const [uploadSubjectId, setUploadSubjectId] = useState(subjects[0]?.id || '');
  const [uploadUnit, setUploadUnit] = useState('');
  const [uploadTopic, setUploadTopic] = useState('');
  const [uploadLectureNum, setUploadLectureNum] = useState('');
  const [uploadDocType, setUploadDocType] = useState<DocumentItem['documentType']>('Lecture Notes');
  const [uploadVisibility, setUploadVisibility] = useState<AccessVisibility>('public');
  const [uploadAllowDownload, setUploadAllowDownload] = useState(true);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const totalStorageBytes = documents.reduce((acc, d) => acc + (d.fileSize || 0), 0);

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.readAsDataURL(file);
    });

  const handleFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadStatus(null);
    const chosenSubject = subjects.find((s) => s.id === uploadSubjectId) || subjects[0];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const docId = makeId('doc');
      const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
      const safeFolder = uploadVisibility === 'public' ? 'public' : 'protected';
      const storagePath = `documents/${safeFolder}/${docId}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

      setUploadProgress(5);
      let downloadUrl = '';
      let hasInlineBlob = false;

      // Attempt Firebase Storage upload first
      try {
        const storageRef = ref(storage, storagePath);
        downloadUrl = await new Promise<string>((resolve, reject) => {
          const task = uploadBytesResumable(storageRef, file);
          const timeout = setTimeout(() => reject(new Error('Storage upload timed out')), 12000);
          task.on(
            'state_changed',
            (snap) => {
              const pct = Math.round((snap.bytesTransferred / Math.max(1, snap.totalBytes)) * 100);
              setUploadProgress(pct);
            },
            (err) => {
              clearTimeout(timeout);
              reject(err);
            },
            async () => {
              clearTimeout(timeout);
              const url = await getDownloadURL(task.snapshot.ref);
              resolve(url);
            }
          );
        });
      } catch {
        // Fallback to access-controlled Firestore documentBlobs for files <= 650 KB
        if (file.size <= 650 * 1024) {
          const dataUrl = await readFileAsDataUrl(file);
          await setDoc(doc(db, 'documentBlobs', docId), {
            id: docId,
            documentId: docId,
            visibility: uploadVisibility,
            allowedGroupIds: [],
            mimeType: file.type || 'application/octet-stream',
            fileName: file.name,
            dataUrl,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          hasInlineBlob = true;
          setUploadProgress(100);
        } else {
          setUploadProgress(null);
          setUploadStatus({
            type: 'err',
            msg: `Firebase Storage upload for "${file.name}" (${formatBytes(file.size)}) failed or is not configured with storage.rules yet. Files under 650 KB save directly to protected Firestore storage.`,
          });
          continue;
        }
      }

      const item: DocumentItem = {
        id: docId,
        title: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
        description: '',
        subjectId: chosenSubject?.id || 'general',
        subjectName: chosenSubject?.title || 'General',
        unitTitle: uploadUnit.trim(),
        topic: uploadTopic.trim(),
        lectureNumber: uploadLectureNum.trim(),
        academicYear: chosenSubject?.academicYear || '2026–27',
        semester: chosenSubject?.semester || '',
        documentType: uploadDocType,
        fileName: file.name,
        fileExt: ext,
        mimeType: file.type || 'application/octet-stream',
        fileSize: file.size,
        storagePath: downloadUrl ? storagePath : '',
        downloadUrl,
        hasInlineBlob,
        isSamplePlaceholder: false,
        tags: [uploadDocType],
        featured: false,
        visibility: uploadVisibility,
        allowDownload: uploadAllowDownload,
        allowedGroupIds: [],
        uploadDate: new Date().toISOString().slice(0, 10),
      };

      try {
        await setDoc(doc(db, 'documents', docId), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setUploadStatus({
          type: 'ok',
          msg: `Uploaded "${file.name}" successfully.`,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `documents/${docId}`);
      }
    }

    setUploadProgress(null);
    await refreshPublicData();
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;
    const subj = subjects.find((s) => s.id === editingDoc.subjectId);
    const updated: DocumentItem = {
      ...editingDoc,
      subjectName: subj?.title || editingDoc.subjectName || 'Course Resource',
    };
    try {
      await setDoc(doc(db, 'documents', updated.id), {
        ...updated,
        createdAt: editingDoc.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      setEditingDoc(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `documents/${updated.id}`);
    }
  };

  const handleDelete = async (d: DocumentItem) => {
    if (!window.confirm(`Delete "${d.title}"?`)) return;
    try {
      await deleteDoc(doc(db, 'documents', d.id));
      if (d.hasInlineBlob) {
        await deleteDoc(doc(db, 'documentBlobs', d.id)).catch(() => null);
      }
      await refreshPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `documents/${d.id}`);
    }
  };

  const filtered = documents.filter((d) => {
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      d.title.toLowerCase().includes(q) ||
      d.fileName.toLowerCase().includes(q) ||
      (d.topic || '').toLowerCase().includes(q);
    const matchS = subjectFilter === 'all' || d.subjectId === subjectFilter;
    return matchQ && matchS;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Document &amp; Lecture Notes Repository</h1>
          <p className="text-xs text-slate-500">
            Upload daily lecture notes, presentations, lab manuals, and question banks with granular access control.
          </p>
        </div>
        <div className="text-xs font-mono-tabular text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800">
          {documents.length} Files · {formatBytes(totalStorageBytes)} Used
        </div>
      </div>

      {/* Multi-File Drag & Drop Uploader */}
      <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold">Upload Educational Documents</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block mb-1 font-medium">Subject</label>
            <select
              value={uploadSubjectId}
              onChange={(e) => setUploadSubjectId(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.title} ({s.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block mb-1 font-medium">Document Type</label>
            <select
              value={uploadDocType}
              onChange={(e) => setUploadDocType(e.target.value as DocumentItem['documentType'])}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              <option value="Lecture Notes">Lecture Notes</option>
              <option value="Presentation">Presentation</option>
              <option value="Assignment">Assignment</option>
              <option value="Question Bank">Question Bank</option>
              <option value="Lab Manual">Lab Manual</option>
              <option value="Syllabus">Syllabus</option>
              <option value="Reference Material">Reference Material</option>
            </select>
          </div>
          <div>
            <label className="block mb-1 font-medium">Access Visibility</label>
            <select
              value={uploadVisibility}
              onChange={(e) => setUploadVisibility(e.target.value as AccessVisibility)}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              <option value="public">Public (Anyone)</option>
              <option value="login_required">Student Login Required</option>
              <option value="group_restricted">Group Restricted</option>
              <option value="admin_only">Admin Only</option>
            </select>
          </div>
          <input
            type="text"
            value={uploadUnit}
            onChange={(e) => setUploadUnit(e.target.value)}
            placeholder="Unit (e.g. Unit 1: Feedback)"
            className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
          <input
            type="text"
            value={uploadTopic}
            onChange={(e) => setUploadTopic(e.target.value)}
            placeholder="Topic (e.g. Bode Plot)"
            className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={uploadLectureNum}
              onChange={(e) => setUploadLectureNum(e.target.value)}
              placeholder="Lecture # (e.g. L05)"
              className="flex-1 px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <input
                type="checkbox"
                checked={uploadAllowDownload}
                onChange={(e) => setUploadAllowDownload(e.target.checked)}
              />
              Downloadable
            </label>
          </div>
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            void handleFilesUpload(e.dataTransfer.files);
          }}
          className={`block border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            dragActive
              ? 'border-[var(--color-accent)] bg-sky-50/50 dark:bg-sky-950/20'
              : 'border-slate-300 dark:border-slate-700 hover:border-slate-400'
          }`}
        >
          <input
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.jpg,.jpeg,.png,.webp"
            onChange={(e) => void handleFilesUpload(e.target.files)}
            className="hidden"
          />
          <FileUp className="w-8 h-8 mx-auto text-slate-400 mb-2" />
          <div className="text-sm font-medium text-[var(--text-primary)]">
            Drag &amp; drop lecture notes here, or click to select multiple files
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Supports PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, ZIP, JPG, PNG, WebP
          </div>
        </label>

        {uploadProgress !== null && (
          <div className="space-y-1">
            <div className="text-xs font-mono-tabular text-slate-600">Uploading... {uploadProgress}%</div>
            <div className="w-full h-2 rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-[var(--color-accent)] transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        {uploadStatus && (
          <div
            className={`p-3 rounded text-xs flex items-start gap-2 border ${
              uploadStatus.type === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
            }`}
          >
            {uploadStatus.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{uploadStatus.msg}</span>
          </div>
        )}
      </div>

      {/* Edit Metadata Drawer */}
      {editingDoc && (
        <form
          onSubmit={handleSaveEdit}
          className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold">Edit Document Metadata</h3>
            <button type="button" onClick={() => setEditingDoc(null)} className="text-xs text-slate-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input
              type="text"
              required
              value={editingDoc.title}
              onChange={(e) => setEditingDoc({ ...editingDoc, title: e.target.value })}
              placeholder="Document Title"
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
            <select
              value={editingDoc.subjectId}
              onChange={(e) => setEditingDoc({ ...editingDoc, subjectId: e.target.value })}
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
            <input
              type="text"
              value={editingDoc.unitTitle || ''}
              onChange={(e) => setEditingDoc({ ...editingDoc, unitTitle: e.target.value })}
              placeholder="Unit Title"
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
            <input
              type="text"
              value={editingDoc.topic || ''}
              onChange={(e) => setEditingDoc({ ...editingDoc, topic: e.target.value })}
              placeholder="Topic"
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
            <select
              value={editingDoc.visibility}
              onChange={(e) => setEditingDoc({ ...editingDoc, visibility: e.target.value as AccessVisibility })}
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              <option value="public">Public</option>
              <option value="login_required">Student Login Required</option>
              <option value="group_restricted">Group Restricted</option>
              <option value="admin_only">Admin Only</option>
            </select>
            <input
              type="text"
              value={(editingDoc.tags || []).join(', ')}
              onChange={(e) =>
                setEditingDoc({
                  ...editingDoc,
                  tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                })
              }
              placeholder="Tags (comma separated)"
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
          </div>
          {editingDoc.visibility === 'group_restricted' && (
            <div className="flex flex-wrap gap-3 text-xs">
              {groups.map((g) => (
                <label key={g.id} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={editingDoc.allowedGroupIds?.includes(g.id) ?? false}
                    onChange={(e) => {
                      const curr = editingDoc.allowedGroupIds || [];
                      setEditingDoc({
                        ...editingDoc,
                        allowedGroupIds: e.target.checked
                          ? [...curr, g.id]
                          : curr.filter((id) => id !== g.id),
                      });
                    }}
                  />
                  {g.name}
                </label>
              ))}
            </div>
          )}
          <textarea
            rows={2}
            value={editingDoc.description || ''}
            onChange={(e) => setEditingDoc({ ...editingDoc, description: e.target.value })}
            placeholder="Description..."
            className="w-full px-3 py-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
          <div className="flex items-center gap-4 text-xs">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={editingDoc.allowDownload}
                onChange={(e) => setEditingDoc({ ...editingDoc, allowDownload: e.target.checked })}
              />
              Allow Download
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={Boolean(editingDoc.featured)}
                onChange={(e) => setEditingDoc({ ...editingDoc, featured: e.target.checked })}
              />
              Featured on Homepage
            </label>
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
          >
            Save Changes
          </button>
        </form>
      )}

      {/* Search & Table */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search uploaded documents..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.title}</option>
          ))}
        </select>
      </div>

      <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Title / File</th>
              <th className="px-4 py-3 font-medium">Subject</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Access</th>
              <th className="px-4 py-3 font-medium">Size</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">{d.title}</div>
                  <div className="text-xs font-mono-tabular text-slate-500">{d.fileName}</div>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{d.subjectName}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{d.documentType}</td>
                <td className="px-4 py-3 text-xs font-mono-tabular">{d.visibility}</td>
                <td className="px-4 py-3 text-xs font-mono-tabular text-slate-500">{formatBytes(d.fileSize)}</td>
                <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setEditingDoc(d)}
                    className="text-xs font-medium text-[var(--color-accent)] hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(d)}
                    className="text-xs text-red-600 hover:underline"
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
