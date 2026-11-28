import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, Download, Save, Trash2 } from 'lucide-react';
import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { THEME_PRESETS } from '../../data/seedData';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { ContactMessage, NewsletterSubscriber, ThemePresetKey, WebsiteSettings } from '../../types';

export const AdminSettingsAndSeo: React.FC<{ mode: 'settings' | 'seo-inbox' }> = ({ mode }) => {
  const { settings, blogPosts, subjects, pages, setDarkMode, refreshPublicData } = useApp();
  const [draft, setDraft] = useState<WebsiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Inbox & Newsletter state
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (mode !== 'seo-inbox') return;
    const loadInbox = async () => {
      try {
        const msgSnap = await getDocs(collection(db, 'contactMessages'));
        setMessages(msgSnap.docs.map((d) => d.data() as ContactMessage));
        const subSnap = await getDocs(collection(db, 'newsletterSubscribers'));
        setSubscribers(subSnap.docs.map((d) => d.data() as NewsletterSubscriber));
      } catch {
        // empty
      }
    };
    void loadInbox();
  }, [mode]);

  const handleSaveSettings = async () => {
    setSaving(true);
    setSavedMsg(null);
    try {
      await setDoc(doc(db, 'websiteSettings', 'global'), {
        ...draft,
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      setSavedMsg('Website settings, theme, and layout saved to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'websiteSettings/global');
    } finally {
      setSaving(false);
    }
  };

  const applyThemePreset = (key: ThemePresetKey) => {
    const preset = THEME_PRESETS[key];
    setDraft({
      ...draft,
      themePreset: key,
      colors: { ...preset.colors },
      darkModeDefault: preset.darkModeDefault,
    });
    setDarkMode(preset.darkModeDefault);
  };

  const moveHomeSection = (idx: number, dir: -1 | 1) => {
    const list = [...(draft.homepageSections || [])];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    setDraft({
      ...draft,
      homepageSections: list.map((s, i) => ({ ...s, order: i + 1 })),
    });
  };

  const generateSitemapXml = (): string => {
    const base = window.location.origin + window.location.pathname.replace(/\/$/, '');
    const urls = [
      '/#/',
      '/#/biography',
      '/#/teaching',
      '/#/repository',
      '/#/blog',
      '/#/contact',
      ...subjects.filter((s) => s.visibility === 'public').map((s) => `/#/subjects/${s.slug}`),
      ...blogPosts
        .filter((p) => p.status === 'published' && p.visibility === 'public' && p.seo?.includeInSitemap !== false)
        .map((p) => `/#/blog/${p.slug}`),
      ...pages
        .filter((p) => p.status === 'published' && p.visibility === 'public' && p.seo?.includeInSitemap !== false)
        .map((p) => `/#/page/${p.slug}`),
    ];
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n')}
</urlset>`;
  };

  const downloadSitemap = () => {
    const xml = generateSitemapXml();
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportSubscribersCsv = () => {
    const csv = [
      ['Name', 'Email', 'Status'],
      ...subscribers.map((s) => [s.name || '', s.email, s.status]),
    ]
      .map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'newsletter_subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (mode === 'seo-inbox') {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl font-semibold">SEO, Sitemap, Inbox &amp; Newsletter</h1>
          <p className="text-xs text-slate-500">Manage global metadata, generate XML sitemaps, and review inquiries.</p>
        </div>

        {/* Global SEO & Sitemap */}
        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">Global SEO &amp; XML Sitemap</h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={downloadSitemap}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700"
              >
                <Download className="w-3.5 h-3.5" /> Download sitemap.xml
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSettings()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[var(--color-primary)] text-white dark:text-slate-950 font-medium"
              >
                <Save className="w-3.5 h-3.5" /> Save SEO Settings
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={draft.seo?.seoTitle || ''}
              onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, seoTitle: e.target.value } })}
              placeholder="Global SEO Title"
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
            <input
              type="text"
              value={draft.seo?.keywords || ''}
              onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, keywords: e.target.value } })}
              placeholder="SEO Keywords"
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
          </div>
          <textarea
            rows={2}
            value={draft.seo?.metaDescription || ''}
            onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, metaDescription: e.target.value } })}
            placeholder="Global Meta Description"
            className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
          {savedMsg && <div className="text-emerald-600">{savedMsg}</div>}
        </div>

        {/* Contact Messages Inbox */}
        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Contact Messages ({messages.length})</h2>
          {messages.length === 0 ? (
            <p className="text-xs text-slate-500">No contact inquiries received yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {messages.map((m) => (
                <div key={m.id} className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-mono-tabular text-slate-500">
                      {m.name} ({m.email}) · {m.status}
                    </div>
                    <div className="font-semibold text-sm">{m.subject}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{m.message}</p>
                  </div>
                  <div className="flex gap-2 text-xs shrink-0">
                    {m.status === 'unread' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await updateDoc(doc(db, 'contactMessages', m.id), { status: 'read' });
                          setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, status: 'read' } : x)));
                        }}
                        className="text-[var(--color-accent)] font-medium"
                      >
                        Mark Read
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteDoc(doc(db, 'contactMessages', m.id));
                        setMessages((prev) => prev.filter((x) => x.id !== m.id));
                      }}
                      className="text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Newsletter Subscribers */}
        <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Newsletter Subscribers ({subscribers.length})</h2>
            <button
              type="button"
              onClick={exportSubscribersCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          {subscribers.length === 0 ? (
            <p className="text-xs text-slate-500">No newsletter subscribers yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {subscribers.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-medium">{s.email}</span>
                    {s.name && <span className="text-slate-500 ml-2">({s.name})</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular text-slate-500">{s.status}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const next = s.status === 'active' ? 'unsubscribed' : 'active';
                        await updateDoc(doc(db, 'newsletterSubscribers', s.id), { status: next });
                        setSubscribers((prev) => prev.map((x) => (x.id === s.id ? { ...x, status: next } : x)));
                      }}
                      className="text-[var(--color-accent)] hover:underline"
                    >
                      {s.status === 'active' ? 'Unsubscribe' : 'Reactivate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Website Settings &amp; Theme Customization</h1>
          <p className="text-xs text-slate-500">Customize themes, palette colors, typography, hero content, homepage sections, and social links.</p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSaveSettings()}
          className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-md border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {savedMsg}
        </div>
      )}

      {/* Theme Presets */}
      <section className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold">Ready-Made Themes (Live Preview)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {(Object.keys(THEME_PRESETS) as ThemePresetKey[]).map((key) => {
            const p = THEME_PRESETS[key];
            const active = draft.themePreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyThemePreset(key)}
                className={`text-left p-3.5 rounded-lg border transition-colors space-y-2 ${
                  active
                    ? 'border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex gap-1.5">
                  <span className="w-4 h-4 rounded-sm border border-black/10" style={{ backgroundColor: p.colors.canvas }} />
                  <span className="w-4 h-4 rounded-sm" style={{ backgroundColor: p.colors.primary }} />
                  <span className="w-4 h-4 rounded-sm" style={{ backgroundColor: p.colors.accent }} />
                </div>
                <div className="font-semibold text-xs">{p.label}</div>
                <div className="text-[11px] text-slate-500 leading-snug">{p.description}</div>
              </button>
            );
          })}
        </div>

        {/* Custom Colors & Fonts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 text-xs">
          <div>
            <label className="block mb-1 font-medium">Primary Color</label>
            <input
              type="color"
              value={draft.colors?.primary || '#0f2a4a'}
              onChange={(e) => setDraft({ ...draft, colors: { ...draft.colors!, primary: e.target.value } })}
              className="w-full h-9 rounded border border-slate-200"
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Accent Color</label>
            <input
              type="color"
              value={draft.colors?.accent || '#1e40af'}
              onChange={(e) => setDraft({ ...draft, colors: { ...draft.colors!, accent: e.target.value } })}
              className="w-full h-9 rounded border border-slate-200"
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Heading Font</label>
            <select
              value={draft.fonts?.display || 'Fraunces'}
              onChange={(e) => setDraft({ ...draft, fonts: { ...draft.fonts!, display: e.target.value } })}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              <option value="Fraunces">Fraunces (Editorial Serif)</option>
              <option value="Playfair Display">Playfair Display (Classic Serif)</option>
              <option value="Plus Jakarta Sans">Plus Jakarta Sans (Modern Sans)</option>
              <option value="DM Sans">DM Sans (Geometric Sans)</option>
            </select>
          </div>
          <div>
            <label className="block mb-1 font-medium">Body Font</label>
            <select
              value={draft.fonts?.body || 'Plus Jakarta Sans'}
              onChange={(e) => setDraft({ ...draft, fonts: { ...draft.fonts!, body: e.target.value } })}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="DM Sans">DM Sans</option>
              <option value="Lora">Lora</option>
            </select>
          </div>
          <div>
            <label className="block mb-1 font-medium">Container Width</label>
            <select
              value={draft.layout?.maxWidth || '1240px'}
              onChange={(e) => setDraft({ ...draft, layout: { ...draft.layout!, maxWidth: e.target.value as '1100px' | '1240px' | '1400px' } })}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              <option value="1100px">Compact Academic (1100px)</option>
              <option value="1240px">Standard Portal (1240px)</option>
              <option value="1400px">Wide Research (1400px)</option>
            </select>
          </div>
          <div>
            <label className="block mb-1 font-medium">Corner Radius</label>
            <select
              value={draft.layout?.borderRadius || '0.5rem'}
              onChange={(e) => setDraft({ ...draft, layout: { ...draft.layout!, borderRadius: e.target.value as '0.25rem' | '0.5rem' | '0.75rem' } })}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            >
              <option value="0.25rem">Crisp Sharp (4px)</option>
              <option value="0.5rem">Balanced Editorial (8px)</option>
              <option value="0.75rem">Soft Modern (12px)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Site Identity & Hero Editor */}
      <section className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4 text-xs">
        <h2 className="font-display text-lg font-semibold">Homepage Hero &amp; Branding</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block mb-1 font-medium">Website Name</label>
            <input
              type="text"
              value={draft.siteName}
              onChange={(e) => setDraft({ ...draft, siteName: e.target.value })}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Tagline</label>
            <input
              type="text"
              value={draft.tagline || ''}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Hero Headline</label>
            <input
              type="text"
              value={draft.hero?.headline || ''}
              onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero!, headline: e.target.value } })}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Hero Subtitle</label>
            <input
              type="text"
              value={draft.hero?.subtitle || ''}
              onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero!, subtitle: e.target.value } })}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Primary Button Text</label>
            <input
              type="text"
              value={draft.hero?.primaryButtonText || ''}
              onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero!, primaryButtonText: e.target.value } })}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">Profile Image URL</label>
            <input
              type="text"
              value={draft.hero?.profileImageUrl || ''}
              onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero!, profileImageUrl: e.target.value } })}
              className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
            />
          </div>
        </div>
        <div>
          <label className="block mb-1 font-medium">Welcome Message</label>
          <textarea
            rows={3}
            value={draft.hero?.welcomeMessage || ''}
            onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero!, welcomeMessage: e.target.value } })}
            className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
        </div>
      </section>

      {/* Homepage Section Reorder & Visibility */}
      <section className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-3 text-xs">
        <h2 className="font-display text-lg font-semibold">Homepage Sections Order &amp; Visibility</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {(draft.homepageSections || []).map((sec, idx) => (
            <div key={sec.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1">
                <input
                  type="checkbox"
                  checked={sec.visible}
                  onChange={(e) => {
                    const next = [...(draft.homepageSections || [])];
                    next[idx] = { ...sec, visible: e.target.checked };
                    setDraft({ ...draft, homepageSections: next });
                  }}
                />
                <input
                  type="text"
                  value={sec.title}
                  onChange={(e) => {
                    const next = [...(draft.homepageSections || [])];
                    next[idx] = { ...sec, title: e.target.value };
                    setDraft({ ...draft, homepageSections: next });
                  }}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] font-medium"
                />
                <span className="font-mono-tabular text-slate-400">({sec.type})</span>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => moveHomeSection(idx, -1)} className="p-1"><ArrowUp className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => moveHomeSection(idx, 1)} className="p-1"><ArrowDown className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Social Media & Contact Details */}
      <section className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4 text-xs">
        <h2 className="font-display text-lg font-semibold">Social Media &amp; Academic Profile Links</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(
            [
              ['googleScholar', 'Google Scholar URL'],
              ['orcid', 'ORCID URL'],
              ['researchGate', 'ResearchGate URL'],
              ['webOfScience', 'Web of Science URL'],
              ['ieee', 'IEEE Profile URL'],
              ['linkedin', 'LinkedIn URL'],
              ['github', 'GitHub URL'],
              ['youtube', 'YouTube URL'],
              ['twitter', 'X / Twitter URL'],
              ['facebook', 'Facebook URL'],
              ['instagram', 'Instagram URL'],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label className="block mb-1 font-medium">{label}</label>
              <input
                type="url"
                value={draft.socialLinks?.[key] || ''}
                onChange={(e) =>
                  setDraft({ ...draft, socialLinks: { ...draft.socialLinks, [key]: e.target.value } })
                }
                placeholder="https://..."
                className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
            </div>
          ))}
        </div>

        <h3 className="font-display text-base font-semibold pt-4 border-t border-slate-100 dark:border-slate-800">
          Public Contact Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={draft.contactInfo?.department || ''}
            onChange={(e) => setDraft({ ...draft, contactInfo: { ...draft.contactInfo!, department: e.target.value } })}
            placeholder="Department"
            className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
          <input
            type="text"
            value={draft.contactInfo?.institution || ''}
            onChange={(e) => setDraft({ ...draft, contactInfo: { ...draft.contactInfo!, institution: e.target.value } })}
            placeholder="Institution"
            className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
          <input
            type="text"
            value={draft.contactInfo?.officeLocation || ''}
            onChange={(e) => setDraft({ ...draft, contactInfo: { ...draft.contactInfo!, officeLocation: e.target.value } })}
            placeholder="Office Room"
            className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
          <input
            type="text"
            value={draft.contactInfo?.officeHours || ''}
            onChange={(e) => setDraft({ ...draft, contactInfo: { ...draft.contactInfo!, officeHours: e.target.value } })}
            placeholder="Office Hours"
            className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
        </div>
        <div className="flex flex-wrap gap-6 pt-1">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={Boolean(draft.contactInfo?.showPublicEmail)}
              onChange={(e) =>
                setDraft({ ...draft, contactInfo: { ...draft.contactInfo!, showPublicEmail: e.target.checked } })
              }
            />
            Display Public Email on Contact/Bio Pages
          </label>
          <input
            type="email"
            value={draft.contactInfo?.publicEmail || ''}
            onChange={(e) => setDraft({ ...draft, contactInfo: { ...draft.contactInfo!, publicEmail: e.target.value } })}
            placeholder="Public Contact Email"
            className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
          />
        </div>
      </section>
    </div>
  );
};
