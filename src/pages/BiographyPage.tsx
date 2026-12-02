import React, { useState } from 'react';
import { Download, FileText, Info, Mail, MapPin, Clock, X } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import { SocialLinksBar } from '../components/SocialLinksBar';
import { ResearchPublicationsSection } from '../components/ResearchPublicationsSection';
import { isSafeDownloadUrl, resolveAssetUrl, triggerFileDownload } from '../utils/helpers';

export const BiographyPage: React.FC = () => {
  const { settings, documents } = useApp();
  const bio = settings.biography;
  const contact = settings.contactInfo;
  const maxWidth = settings.layout?.maxWidth || '1240px';
  const [cvModalOpen, setCvModalOpen] = useState(false);
  const [downloadingCv, setDownloadingCv] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);

  const visibleSections = [...(bio?.sections || [])]
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const hasRealCv = Boolean(bio?.cvUrl && !bio.cvIsPlaceholder && isSafeDownloadUrl(bio.cvUrl));

  const handleDownloadCv = async () => {
    if (!bio?.cvUrl) return;
    setCvError(null);
    const raw = bio.cvUrl.trim();
    const fileName = bio.cvFileName || 'Curriculum_Vitae.pdf';

    if (raw.startsWith('blob:')) {
      const blobId = raw.slice(5);
      setDownloadingCv(true);
      try {
        const snap = await getDoc(doc(db, 'documentBlobs', blobId));
        if (snap.exists() && snap.data().dataUrl) {
          triggerFileDownload(String(snap.data().dataUrl), fileName);
        } else {
          setCvError('CV PDF payload could not be found. Please re-upload from Admin Dashboard.');
        }
      } catch {
        setCvError('Unable to fetch CV PDF from database.');
      } finally {
        setDownloadingCv(false);
      }
      return;
    }

    if (raw.startsWith('doc:')) {
      const docId = raw.slice(4);
      const linked = documents.find((d) => d.id === docId);
      if (linked?.downloadUrl && isSafeDownloadUrl(linked.downloadUrl)) {
        triggerFileDownload(resolveAssetUrl(linked.downloadUrl), linked.fileName || fileName);
        return;
      }
      setDownloadingCv(true);
      try {
        const snap = await getDoc(doc(db, 'documentBlobs', docId));
        if (snap.exists() && snap.data().dataUrl) {
          triggerFileDownload(String(snap.data().dataUrl), linked?.fileName || fileName);
        } else {
          setCvError('Linked repository document file was not found.');
        }
      } catch {
        setCvError('Unable to fetch linked CV document.');
      } finally {
        setDownloadingCv(false);
      }
      return;
    }

    triggerFileDownload(resolveAssetUrl(raw), fileName);
  };

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10" style={{ maxWidth }}>
      {/* Header Profile Card */}
      <section className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 sm:p-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="aspect-[3/4] rounded-[var(--radius-card)] overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              <img
                src={resolveAssetUrl(settings.hero?.profileImageUrl)}
                alt={settings.siteName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
          <div className="md:col-span-8 lg:col-span-9 space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-accent)]">
                Academic Biography &amp; Curriculum Vitae
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
                {settings.siteName}
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 font-medium">
                {settings.hero?.designation}
              </p>
            </div>

            {contact && (
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  {contact.department} · {contact.institution}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  {contact.officeHours}
                </span>
                {contact.showPublicEmail && contact.publicEmail && (
                  <a
                    href={`mailto:${contact.publicEmail}`}
                    className="inline-flex items-center gap-1.5 text-[var(--color-accent)] hover:underline"
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    {contact.publicEmail}
                  </a>
                )}
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {hasRealCv && bio?.cvUrl ? (
                <button
                  type="button"
                  disabled={downloadingCv}
                  onClick={() => void handleDownloadCv()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  {downloadingCv ? 'Preparing CV...' : 'Download CV (PDF)'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCvModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-[var(--radius-button)] border border-slate-300 dark:border-slate-700 text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  Curriculum Vitae (Placeholder)
                </button>
              )}
              {cvError && <span className="text-xs text-red-600">{cvError}</span>}
            </div>

            <div className="pt-2">
              <SocialLinksBar socialLinks={settings.socialLinks} />
            </div>
          </div>
        </div>
      </section>

      {/* Placeholder Disclosure Notice */}
      {bio?.isPlaceholderNoticeVisible && (
        <div className="p-4 rounded-[var(--radius-card)] border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Placeholder Content Notice:</strong> The academic qualifications, institution details, and sample publication entry below are editable placeholders. Sign in to the Admin Dashboard → Biography &amp; CV to replace them with your verified records and upload your official PDF CV.
          </p>
        </div>
      )}

      {/* Editable Biography Sections */}
      <div className="space-y-6">
        {visibleSections.map((sec) => (
          <section
            key={sec.id}
            className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)] pb-3 border-b border-slate-100 dark:border-slate-800">
              {sec.title}
            </h2>
            {sec.content && (
              <div className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {sec.content}
              </div>
            )}
            {sec.items && sec.items.length > 0 && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
                {sec.items.map((item, idx) => (
                  <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                      <h3 className="font-semibold text-base text-[var(--text-primary)]">
                        {item.heading}
                      </h3>
                      {item.period && (
                        <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                          {item.period}
                        </span>
                      )}
                    </div>
                    {item.subheading && (
                      <div className="text-sm text-[var(--color-accent)] font-medium">
                        {item.subheading}
                      </div>
                    )}
                    {item.detail && (
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.detail}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Dynamically Managed Research Publications Section */}
      <ResearchPublicationsSection />

      {cvModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Curriculum Vitae PDF</h3>
              <button
                type="button"
                onClick={() => setCvModalOpen(false)}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              No PDF CV has been uploaded yet. The administrator can upload an official PDF Curriculum Vitae from <strong>Admin Dashboard → Biography &amp; CV</strong>, which will immediately enable direct PDF downloads here.
            </p>
            <button
              type="button"
              onClick={() => setCvModalOpen(false)}
              className="w-full py-2 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
