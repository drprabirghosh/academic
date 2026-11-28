import React from 'react';
import { extractYouTubeId, isSafeUrl, resolveAssetUrl } from '../utils/helpers';

interface RichContentRendererProps {
  content: string;
  className?: string;
}

export function extractHeadings(content: string): { id: string; text: string; level: number }[] {
  const lines = content.split('\n');
  const headings: { id: string; text: string; level: number }[] = [];
  let inCode = false;
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (match) {
      const level = match[1].length;
      const text = match[2].trim();
      const id = text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-');
      headings.push({ id, text, level });
    }
  }
  return headings;
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  // Match links [text](url), inline code `code`, bold **text**, italic *text*, underline __text__, inline math $expr$
  const pattern = /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|\$[^$]+\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeUrl(linkMatch[2])) {
        tokens.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target={linkMatch[2].startsWith('http') ? '_blank' : undefined}
            rel={linkMatch[2].startsWith('http') ? 'noopener noreferrer' : undefined}
            className="text-[var(--color-accent)] underline underline-offset-4 hover:opacity-80"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        tokens.push(token);
      }
    } else if (token.startsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="font-mono-tabular text-[0.875em] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-[var(--text-primary)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('__')) {
      tokens.push(
        <span key={key++} className="underline underline-offset-4">
          {token.slice(2, -2)}
        </span>
      );
    } else if (token.startsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('$')) {
      tokens.push(
        <span
          key={key++}
          className="font-mono-tabular text-[0.92em] px-1 py-0.5 rounded bg-slate-100/80 dark:bg-slate-800/70 text-[var(--color-primary)]"
        >
          {token.slice(1, -1)}
        </span>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export const RichContentRenderer: React.FC<RichContentRendererProps> = ({ content, className = '' }) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      elements.push(
        <div key={key++} className="my-6 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100">
          {lang && (
            <div className="px-4 py-1.5 text-xs font-mono-tabular text-slate-400 border-b border-slate-800 bg-slate-900/80">
              {lang}
            </div>
          )}
          <pre className="p-4 overflow-x-auto text-xs sm:text-sm font-mono-tabular leading-relaxed">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Display Math $$ ... $$
    if (trimmed.startsWith('$$')) {
      let mathText = trimmed.slice(2);
      if (mathText.endsWith('$$') && mathText.length > 2) {
        mathText = mathText.slice(0, -2);
        i++;
      } else {
        const mathLines = [mathText];
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          mathLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) {
          mathLines.push(lines[i].trim().slice(0, -2));
          i++;
        }
        mathText = mathLines.join(' ');
      }
      elements.push(
        <div
          key={key++}
          className="my-5 px-5 py-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 overflow-x-auto text-center font-mono-tabular text-sm sm:text-base text-[var(--text-primary)]"
        >
          {mathText.trim()}
        </div>
      );
      continue;
    }

    // YouTube embed syntax {{youtube:URL_OR_ID}} or [youtube](url)
    const ytTokenMatch = /^\{\{youtube:([^}]+)\}\}$/.exec(trimmed) || /^\[youtube\]\(([^)]+)\)$/i.exec(trimmed);
    if (ytTokenMatch) {
      const raw = ytTokenMatch[1].trim();
      const videoId = /^[a-zA-Z0-9_-]{11}$/.test(raw) ? raw : extractYouTubeId(raw);
      if (videoId) {
        elements.push(
          <div key={key++} className="my-6 aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${videoId}`}
              title="Embedded educational video"
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        );
        i++;
        continue;
      }
    }

    // Image ![alt](url "caption")
    const imgMatch = /^!\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)$/.exec(trimmed);
    if (imgMatch && isSafeUrl(imgMatch[2])) {
      const alt = imgMatch[1] || 'Article illustration';
      const src = resolveAssetUrl(imgMatch[2]);
      const caption = imgMatch[3];
      elements.push(
        <figure key={key++} className="my-6">
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 object-cover max-h-[460px]"
          />
          {(caption || alt) && (
            <figcaption className="mt-2 text-xs italic text-slate-500 dark:text-slate-400 font-blog">
              {caption || alt}
            </figcaption>
          )}
        </figure>
      );
      i++;
      continue;
    }

    // Headings
    const hMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (hMatch) {
      const level = hMatch[1].length;
      const text = hMatch[2].trim();
      const id = text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-');
      if (level === 1) {
        elements.push(
          <h2 key={key++} id={id} className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-8 mb-3 scroll-mt-24">
            {renderInline(text)}
          </h2>
        );
      } else if (level === 2) {
        elements.push(
          <h2 key={key++} id={id} className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)] mt-8 mb-3 scroll-mt-24">
            {renderInline(text)}
          </h2>
        );
      } else {
        elements.push(
          <h3 key={key++} id={id} className="font-display text-lg sm:text-xl font-semibold text-[var(--text-primary)] mt-6 mb-2 scroll-mt-24">
            {renderInline(text)}
          </h3>
        );
      }
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote
          key={key++}
          className="my-6 px-5 py-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 text-sm sm:text-base italic text-slate-700 dark:text-slate-300 leading-relaxed"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>
      );
      continue;
    }

    // Markdown Table
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|') && lines[i + 1].includes('---')) {
      const parseRow = (rowLine: string) =>
        rowLine
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(trimmed);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      elements.push(
        <div key={key++} className="my-6 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200">
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-4 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-[var(--bg-surface)]">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-2.5 text-slate-700 dark:text-slate-300 align-top">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      elements.push(
        <ul key={key++} className="my-4 pl-5 list-disc space-y-2 text-slate-700 dark:text-slate-300 leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      elements.push(
        <ol key={key++} className="my-4 pl-5 list-decimal space-y-2 text-slate-700 dark:text-slate-300 leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      elements.push(<hr key={key++} className="my-8 border-slate-200 dark:border-slate-800" />);
      i++;
      continue;
    }

    // Paragraph
    elements.push(
      <p key={key++} className="my-4 text-slate-700 dark:text-slate-300 leading-[1.75]">
        {renderInline(trimmed)}
      </p>
    );
    i++;
  }

  return <div className={`font-blog text-base sm:text-[17px] ${className}`}>{elements}</div>;
};
