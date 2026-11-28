import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { SocialLinksBar } from '../components/SocialLinksBar';
import { makeId } from '../utils/helpers';

export const ContactPage: React.FC = () => {
  const { settings } = useApp();
  const maxWidth = settings.layout?.maxWidth || '1240px';
  const contact = settings.contactInfo;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot) return;
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setStatus({ type: 'err', msg: 'Please complete all required fields.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus({ type: 'err', msg: 'Please provide a valid email address.' });
      return;
    }

    setSubmitting(true);
    setStatus(null);
    const id = makeId('msg');
    try {
      await setDoc(doc(db, 'contactMessages', id), {
        id,
        name: name.trim().slice(0, 120),
        email: email.trim().toLowerCase().slice(0, 254),
        subject: subject.trim().slice(0, 200),
        message: message.trim().slice(0, 5000),
        status: 'unread',
        createdAt: serverTimestamp(),
      });
      setStatus({
        type: 'ok',
        msg: 'Your message has been delivered to Dr. Prabir Ghosh’s faculty inbox.',
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `contactMessages/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10" style={{ maxWidth }}>
      <div className="space-y-2 pb-6 border-b border-slate-200 dark:border-slate-800 max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-accent)]">
          Academic Inquiries &amp; Student Consultation
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
          Contact
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Reach out regarding coursework, student project supervision, academic collaboration, or lecture material access.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Office Details */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold">Faculty Office Information</h2>
            <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <div className="font-medium text-[var(--text-primary)]">{contact?.department}</div>
                  <div>{contact?.institution}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{contact?.officeLocation}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <div className="font-medium text-[var(--text-primary)]">Office Hours</div>
                  <div>{contact?.officeHours}</div>
                </div>
              </div>

              {contact?.showPublicEmail && contact.publicEmail && (
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="font-medium text-[var(--text-primary)]">Email</div>
                    <a href={`mailto:${contact.publicEmail}`} className="text-[var(--color-accent)] hover:underline">
                      {contact.publicEmail}
                    </a>
                  </div>
                </div>
              )}

              {contact?.showPhone && contact.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="font-medium text-[var(--text-primary)]">Phone</div>
                    <span className="tabular-nums">{contact.phone}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Academic Profiles
              </div>
              <SocialLinksBar socialLinks={settings.socialLinks} />
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-display text-xl font-semibold">Send a Message</h2>
            <input
              type="text"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="contact-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="contact-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email Address *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="contact-subject" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Subject *
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Course inquiry, project guidance, research..."
                className="w-full px-3.5 py-2.5 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="contact-msg" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Message *
              </label>
              <textarea
                id="contact-msg"
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)]"
              />
            </div>

            {status && (
              <div
                className={`p-3.5 rounded-md text-xs flex items-start gap-2 border ${
                  status.type === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                }`}
              >
                {status.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                <span>{status.msg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
