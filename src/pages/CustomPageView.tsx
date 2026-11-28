import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DocumentCard } from '../components/DocumentCard';
import { extractYouTubeId, isSafeUrl, resolveAssetUrl } from '../utils/helpers';

export const CustomPageView: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { pages, documents, settings, canAccessResource } = useApp();
  const maxWidth = settings.layout?.maxWidth || '1240px';

  const page = pages.find((p) => p.slug === slug);

  if (!page) {
    return (
      <div className="mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-3" style={{ maxWidth }}>
        <h1 className="font-display text-2xl font-semibold">Page Not Found</h1>
        <Link to="/" className="text-sm text-[var(--color-accent)] hover:underline">
          Return Home
        </Link>
      </div>
    );
  }

  if (!canAccessResource(page.visibility, page.allowedGroupIds)) {
    return (
      <div className="mx-auto px-4 sm:px-6 lg:px-8 py-16" style={{ maxWidth }}>
        <div className="max-w-lg mx-auto bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center space-y-4">
          <Lock className="w-8 h-8 mx-auto text-[var(--color-accent)]" />
          <h1 className="font-display text-2xl font-semibold">{page.title}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Access to this page requires portal authentication.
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

  const containerWidth = page.template === 'wide' ? maxWidth : '880px';

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12" style={{ maxWidth }}>
      <div className="mx-auto space-y-8" style={{ maxWidth: containerWidth }}>
        <header className="space-y-3 pb-6 border-b border-slate-200 dark:border-slate-800">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
            {page.title}
          </h1>
          {page.subtitle && (
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {page.subtitle}
            </p>
          )}
        </header>

        <div className="space-y-6">
          {(page.blocks || []).map((block) => {
            if (block.type === 'heading') {
              return (
                <h2 key={block.id} className="font-display text-2xl font-semibold text-[var(--text-primary)] pt-2">
                  {block.content}
                </h2>
              );
            }
            if (block.type === 'text') {
              return (
                <p key={block.id} className="text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {block.content}
                </p>
              );
            }
            if (block.type === 'image' && block.url && isSafeUrl(block.url)) {
              return (
                <figure key={block.id} className="space-y-2">
                  <img
                    src={resolveAssetUrl(block.url)}
                    alt={block.alt || block.title || 'Page image'}
                    referrerPolicy="no-referrer"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 object-cover max-h-[460px]"
                  />
                  {block.alt && <figcaption className="text-xs italic text-slate-500">{block.alt}</figcaption>}
                </figure>
              );
            }
            if (block.type === 'button' && block.url && isSafeUrl(block.url)) {
              const isExternal = block.url.startsWith('http');
              return isExternal ? (
                <a
                  key={block.id}
                  href={block.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-5 py-2.5 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
                >
                  {block.label || 'Open Resource'}
                </a>
              ) : (
                <Link
                  key={block.id}
                  to={block.url}
                  className="inline-block px-5 py-2.5 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white dark:text-slate-950"
                >
                  {block.label || 'Continue'}
                </Link>
              );
            }
            if (block.type === 'table' && block.rows && block.rows.length > 0) {
              const [header, ...body] = block.rows;
              return (
                <div key={block.id} className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-800">
                      <tr>
                        {header.map((cell, idx) => (
                          <th key={idx} className="px-4 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">
                            {cell}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-[var(--bg-surface)]">
                      {body.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
            if (block.type === 'video' && block.url) {
              const ytId = extractYouTubeId(block.url);
              if (!ytId) return null;
              return (
                <div key={block.id} className="aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${ytId}`}
                    title={block.title || 'Embedded video'}
                    className="w-full h-full"
                    allowFullScreen
                  />
                </div>
              );
            }
            if (block.type === 'document' && block.documentId) {
              const foundDoc = documents.find((d) => d.id === block.documentId);
              return foundDoc ? <DocumentCard key={block.id} documentItem={foundDoc} /> : null;
            }
            if (block.type === 'divider') {
              return <hr key={block.id} className="border-slate-200 dark:border-slate-800" />;
            }
            return null;
          })}
        </div>
      </div>
    </div>
  );
};
