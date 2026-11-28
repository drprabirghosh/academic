import React, { useState } from 'react';
import { Download, Eye, FileText, Lock, X } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DocumentItem } from '../types';
import { useApp } from '../context/AppContext';
import { formatBytes, isSafeUrl } from '../utils/helpers';

interface DocumentCardProps {
  documentItem: DocumentItem;
}

export const DocumentCard: React.FC<DocumentCardProps> = ({ documentItem }) => {
  const { canAccessResource, recordDocAccess } = useApp();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(documentItem.downloadUrl || null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasAccess = canAccessResource(documentItem.visibility, documentItem.allowedGroupIds);

  const fetchAuthorizedFileUrl = async (): Promise<string | null> => {
    if (documentItem.isSamplePlaceholder) return null;
    if (resolvedUrl && isSafeUrl(resolvedUrl)) return resolvedUrl;
    if (documentItem.hasInlineBlob) {
      setLoadingFile(true);
      setErrorMsg(null);
      try {
        const blobSnap = await getDoc(doc(db, 'documentBlobs', documentItem.id));
        if (blobSnap.exists()) {
          const dataUrl = blobSnap.data().dataUrl as string;
          setResolvedUrl(dataUrl);
          return dataUrl;
        }
        setErrorMsg('Document file payload was not found in protected storage.');
        return null;
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `documentBlobs/${documentItem.id}`);
      } finally {
        setLoadingFile(false);
      }
    }
    return null;
  };

  const handlePreview = async () => {
    recordDocAccess(documentItem.id);
    if (!documentItem.isSamplePlaceholder && hasAccess) {
      await fetchAuthorizedFileUrl();
    }
    setPreviewOpen(true);
  };

  const handleDownload = async () => {
    if (!hasAccess || !documentItem.allowDownload || documentItem.isSamplePlaceholder) return;
    recordDocAccess(documentItem.id);
    const url = await fetchAuthorizedFileUrl();
    if (!url) return;
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = documentItem.fileName || `${documentItem.title}.${documentItem.fileExt || 'pdf'}`;
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const isPdf =
    documentItem.mimeType === 'application/pdf' ||
    documentItem.fileExt?.toUpperCase() === 'PDF';
  const isImage =
    Boolean(documentItem.mimeType?.startsWith('image/')) ||
    ['JPG', 'JPEG', 'PNG', 'WEBP'].includes((documentItem.fileExt || '').toUpperCase());

  return (
    <>
      <article className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-5 flex flex-col justify-between gap-4 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
            <span>{documentItem.subjectName || 'Course Resource'}</span>
            {documentItem.unitTitle && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[200px]">{documentItem.unitTitle}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{documentItem.fileExt || documentItem.documentType}</span>
            <span aria-hidden="true">·</span>
            <span>{formatBytes(documentItem.fileSize)}</span>
            {documentItem.uploadDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>{documentItem.uploadDate}</span>
              </>
            )}
          </div>

          <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] leading-snug">
            {documentItem.title}
          </h3>

          {documentItem.description && (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
              {documentItem.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>{documentItem.documentType}</span>
            {documentItem.lectureNumber && (
              <>
                <span aria-hidden="true">·</span>
                <span>{documentItem.lectureNumber}</span>
              </>
            )}
            {documentItem.topic && (
              <>
                <span aria-hidden="true">·</span>
                <span>{documentItem.topic}</span>
              </>
            )}
            {documentItem.isSamplePlaceholder && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  Sample Entry (Placeholder)
                </span>
              </>
            )}
            {documentItem.visibility !== 'public' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-[var(--color-accent)]">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  {documentItem.visibility === 'login_required'
                    ? 'Student Login Required'
                    : documentItem.visibility === 'group_restricted'
                      ? 'Cohort Restricted'
                      : 'Admin Only'}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
          {hasAccess ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handlePreview()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                Preview
              </button>
              {documentItem.allowDownload && !documentItem.isSamplePlaceholder ? (
                <button
                  type="button"
                  disabled={loadingFile}
                  onClick={() => void handleDownload()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  {loadingFile ? 'Preparing...' : 'Download'}
                </button>
              ) : documentItem.isSamplePlaceholder ? (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Upload real file in Admin
                </span>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  View only
                </span>
              )}
            </div>
          ) : (
            <Link
              to="/portal"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 text-[var(--color-accent)] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Sign in to Access
            </Link>
          )}
        </div>
      </article>

      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview: ${documentItem.title}`}
        >
          <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h4 className="font-display text-lg font-semibold text-[var(--text-primary)] truncate">
                  {documentItem.title}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  {documentItem.fileName} · {documentItem.documentType}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-2 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {errorMsg && (
                <div className="p-4 rounded-md border border-red-200 bg-red-50 text-red-800 text-sm">
                  {errorMsg}
                </div>
              )}

              {documentItem.isSamplePlaceholder ? (
                <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-3">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-sm font-semibold">
                    <FileText className="w-4 h-4" />
                    Sample Document Entry (No Real File Attached Yet)
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {documentItem.description}
                  </p>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-600 dark:text-slate-300">
                    <div>
                      <dt className="font-semibold text-slate-800 dark:text-slate-200">Subject</dt>
                      <dd>{documentItem.subjectName}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-800 dark:text-slate-200">Unit &amp; Topic</dt>
                      <dd>{documentItem.unitTitle} — {documentItem.topic || 'General'}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-800 dark:text-slate-200">Academic Term</dt>
                      <dd>{documentItem.academicYear} · {documentItem.semester}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-800 dark:text-slate-200">Access Policy</dt>
                      <dd>{documentItem.visibility}</dd>
                    </div>
                  </dl>
                </div>
              ) : resolvedUrl ? (
                isPdf ? (
                  <iframe
                    src={resolvedUrl}
                    title={documentItem.title}
                    className="w-full h-[65vh] rounded border border-slate-200 dark:border-slate-800"
                  />
                ) : isImage ? (
                  <img
                    src={resolvedUrl}
                    alt={documentItem.title}
                    referrerPolicy="no-referrer"
                    className="max-h-[65vh] mx-auto rounded border border-slate-200 dark:border-slate-800 object-contain"
                  />
                ) : (
                  <div className="p-8 text-center space-y-3 border border-slate-200 dark:border-slate-800 rounded-lg">
                    <FileText className="w-10 h-10 mx-auto text-slate-400" />
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      In-browser rendering is available for PDFs and images. Click Download below to open{' '}
                      <span className="font-mono-tabular font-medium">{documentItem.fileName}</span>.
                    </p>
                    {documentItem.allowDownload && (
                      <button
                        type="button"
                        onClick={() => void handleDownload()}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
                      >
                        <Download className="w-4 h-4" />
                        Download {documentItem.fileExt || 'File'}
                      </button>
                    )}
                  </div>
                )
              ) : (
                <p className="text-sm text-slate-500">Loading document preview...</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
