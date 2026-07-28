import type { LinkRecord } from '@/types';
import { escapeCsv, escapeHtml, escapeMarkdown, markdownUrl, normalizeText } from '@/lib/utils/strings';
import { displayHost } from '@/lib/url/domain';
import { downloadText, slugify } from '@/lib/utils/files';

export type ExportFormat = 'txt' | 'csv' | 'json' | 'markdown' | 'html';

export interface ExportMeta {
  title: string;
  sourceUrl?: string;
}

const label = (l: LinkRecord) => normalizeText(l.text) || l.title || l.url;

const EXT: Record<ExportFormat, { ext: string; mime: string }> = {
  txt: { ext: 'txt', mime: 'text/plain' },
  csv: { ext: 'csv', mime: 'text/csv' },
  json: { ext: 'json', mime: 'application/json' },
  markdown: { ext: 'md', mime: 'text/markdown' },
  html: { ext: 'html', mime: 'text/html' },
};

/** Build the export payload for a set of links in the requested format. */
export function buildExport(
  links: LinkRecord[],
  format: ExportFormat,
  meta: ExportMeta,
): { filename: string; content: string; mime: string } {
  const { ext, mime } = EXT[format];
  const filename = `${slugify(meta.title)}-links.${ext}`;
  return { filename, content: render(links, format, meta), mime };
}

/** Build the export and immediately trigger a browser download. */
export function exportLinks(links: LinkRecord[], format: ExportFormat, meta: ExportMeta): void {
  const { filename, content, mime } = buildExport(links, format, meta);
  downloadText(filename, content, mime);
}

function render(links: LinkRecord[], format: ExportFormat, meta: ExportMeta): string {
  switch (format) {
    case 'txt':
      return links.map((l) => `${label(l)}\n${l.url}`).join('\n\n');
    case 'csv':
      return [
        'Text,URL,Domain,Kind',
        ...links.map((l) =>
          [escapeCsv(label(l)), escapeCsv(l.url), escapeCsv(l.domain), l.kind].join(','),
        ),
      ].join('\n');
    case 'json':
      return JSON.stringify(
        {
          title: meta.title,
          source: meta.sourceUrl,
          exportedAt: new Date().toISOString(),
          count: links.length,
          links: links.map((l) => ({
            text: label(l),
            url: l.url,
            domain: l.domain,
            kind: l.kind,
            external: l.isExternal,
            ...(l.alt ? { alt: l.alt } : {}),
            ...(l.filename ? { filename: l.filename } : {}),
          })),
        },
        null,
        2,
      );
    case 'markdown':
      return [
        `# ${meta.title}`,
        meta.sourceUrl ? `\n> Source: <${meta.sourceUrl}>\n` : '',
        ...links.map((l) => `- [${escapeMarkdown(label(l))}](${markdownUrl(l.url)})`),
      ]
        .filter(Boolean)
        .join('\n');
    case 'html':
      return htmlDocument(links, meta);
  }
}

/** A standalone, self-styled HTML document listing the links. */
export function htmlDocument(links: LinkRecord[], meta: ExportMeta): string {
  const rows = links
    .map(
      (l) => `      <li>
        <a href="${escapeHtml(l.url)}">${escapeHtml(label(l))}</a>
        <span class="host">${escapeHtml(displayHost(l.url))}</span>
      </li>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(meta.title)} — Links</title>
<style>
  :root { color-scheme: light dark; }
  body { font: 15px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 40px 20px; background: #f5f5f7; color: #1c1c1e; }
  main { max-width: 760px; margin: 0 auto; background: #fff; border-radius: 20px; padding: 32px; box-shadow: 0 10px 40px rgba(0,0,0,.06); }
  h1 { margin: 0 0 4px; font-size: 24px; }
  .meta { color: #6b7280; font-size: 13px; margin-bottom: 24px; }
  ol { list-style: none; margin: 0; padding: 0; }
  li { padding: 12px 14px; border-radius: 12px; display: flex; justify-content: space-between; gap: 16px; align-items: baseline; }
  li:nth-child(odd) { background: #f5f5f7; }
  a { color: #4f46e5; text-decoration: none; font-weight: 600; word-break: break-word; }
  a:hover { text-decoration: underline; }
  .host { color: #9ca3af; font-size: 12px; white-space: nowrap; }
  @media (prefers-color-scheme: dark) {
    body { background: #000; color: #f5f5f7; }
    main { background: #0c0c0e; box-shadow: none; }
    li:nth-child(odd) { background: #1c1c1e; }
    a { color: #a5b4fc; }
  }
</style>
</head>
<body>
  <main>
    <h1>${escapeHtml(meta.title)}</h1>
    <div class="meta">${links.length} links${meta.sourceUrl ? ` · ${escapeHtml(displayHost(meta.sourceUrl))}` : ''} · ${new Date().toLocaleString()}</div>
    <ol>
${rows}
    </ol>
  </main>
</body>
</html>`;
}
