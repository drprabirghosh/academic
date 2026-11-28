import React from 'react';
import {
  BookOpen,
  ExternalLink,
  Facebook,
  Github,
  Globe,
  GraduationCap,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
} from 'lucide-react';
import { WebsiteSettings } from '../types';
import { isSafeUrl } from '../utils/helpers';

interface SocialLinksBarProps {
  socialLinks?: WebsiteSettings['socialLinks'];
  compact?: boolean;
}

export const SocialLinksBar: React.FC<SocialLinksBarProps> = ({ socialLinks, compact = false }) => {
  if (!socialLinks) return null;

  const items = [
    { key: 'googleScholar', label: 'Google Scholar', url: socialLinks.googleScholar, icon: GraduationCap },
    { key: 'orcid', label: 'ORCID', url: socialLinks.orcid, icon: BookOpen },
    { key: 'researchGate', label: 'ResearchGate', url: socialLinks.researchGate, icon: Globe },
    { key: 'webOfScience', label: 'Web of Science', url: socialLinks.webOfScience, icon: ExternalLink },
    { key: 'ieee', label: 'IEEE', url: socialLinks.ieee, icon: Globe },
    { key: 'linkedin', label: 'LinkedIn', url: socialLinks.linkedin, icon: Linkedin },
    { key: 'github', label: 'GitHub', url: socialLinks.github, icon: Github },
    { key: 'youtube', label: 'YouTube', url: socialLinks.youtube, icon: Youtube },
    { key: 'twitter', label: 'X / Twitter', url: socialLinks.twitter, icon: Twitter },
    { key: 'facebook', label: 'Facebook', url: socialLinks.facebook, icon: Facebook },
    { key: 'instagram', label: 'Instagram', url: socialLinks.instagram, icon: Instagram },
  ].filter((item) => Boolean(item.url && isSafeUrl(item.url)));

  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <a
            key={item.key}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            title={item.label}
            className={`inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[var(--color-accent)] transition-colors ${
              compact
                ? 'p-1.5 rounded border border-slate-200 dark:border-slate-800 bg-[var(--bg-surface)]'
                : 'px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-[var(--bg-surface)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!compact && <span className="whitespace-nowrap">{item.label}</span>}
          </a>
        );
      })}
    </div>
  );
};
