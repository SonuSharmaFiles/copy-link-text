import type { LinkItem, PageContext, Template } from '@/types';
import { cleanUrl } from '@/lib/url/cleaner';
import { displayHost, hostnameOf, parseUrl } from '@/lib/url/domain';
import { normalizeText } from '@/lib/utils/strings';
import { formatDate, formatTime, isoDate } from '@/lib/utils/datetime';

/** Every {{token}} a template can reference, with a one-line description. */
export const TEMPLATE_VARIABLES: { token: string; description: string }[] = [
  { token: 'text', description: 'Visible anchor text' },
  { token: 'url', description: 'Full link URL' },
  { token: 'cleanUrl', description: 'URL with tracking removed' },
  { token: 'title', description: 'Link title attribute' },
  { token: 'domain', description: 'Registrable domain' },
  { token: 'hostname', description: 'Full hostname' },
  { token: 'protocol', description: 'URL protocol (https)' },
  { token: 'path', description: 'URL path' },
  { token: 'alt', description: 'Image alt text' },
  { token: 'filename', description: 'File name from URL' },
  { token: 'pageTitle', description: 'Title of the source page' },
  { token: 'pageUrl', description: 'URL of the source page' },
  { token: 'favicon', description: 'Source page favicon URL' },
  { token: 'date', description: "Today's date" },
  { token: 'time', description: 'Current time' },
  { token: 'isoDate', description: 'ISO-8601 date' },
  { token: 'index', description: '1-based item number' },
];

function variables(item: LinkItem, ctx: PageContext | undefined, index: number): Record<string, string> {
  const parts = parseUrl(item.url);
  const now = Date.now();
  return {
    text: normalizeText(item.text) || item.url,
    url: item.url,
    cleanUrl: cleanUrl(item.url).cleaned,
    title: item.title ? normalizeText(item.title) : '',
    domain: displayHost(item.url),
    hostname: hostnameOf(item.url),
    protocol: parts.protocol,
    path: parts.path,
    alt: item.alt ?? '',
    filename: item.filename ?? '',
    pageTitle: ctx?.pageTitle ?? '',
    pageUrl: ctx?.pageUrl ?? '',
    favicon: ctx?.favIconUrl ?? '',
    date: formatDate(now),
    time: formatTime(now),
    isoDate: isoDate(now),
    index: String(index + 1),
  };
}

const TOKEN_RE = /\{\{\s*(\w+)\s*\}\}/g;

/** Render a template pattern for one link. Unknown tokens collapse to ''. */
export function renderTemplate(
  pattern: string,
  item: LinkItem,
  ctx?: PageContext,
  index = 0,
): string {
  const vars = variables(item, ctx, index);
  return pattern
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(TOKEN_RE, (_, name: string) => vars[name] ?? '');
}

/** Render a template across many links, one block per line. */
export function renderTemplateMany(pattern: string, items: LinkItem[], ctx?: PageContext): string {
  return items.map((item, i) => renderTemplate(pattern, item, ctx, i)).join('\n');
}

/** Preview a template with placeholder data (used in the template editor). */
export function previewTemplate(pattern: string): string {
  const sample: LinkItem = {
    url: 'https://example.com/blog/post?utm_source=news',
    text: 'Read the announcement',
    title: 'Announcement',
    kind: 'link',
  };
  const ctx: PageContext = {
    pageUrl: 'https://example.com',
    pageTitle: 'Example — Home',
    favIconUrl: 'https://example.com/favicon.ico',
  };
  return renderTemplate(pattern, sample, ctx, 0);
}

export const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 'tpl_markdown',
    name: 'Markdown Link',
    pattern: '[{{text}}]({{url}})',
    description: 'Standard Markdown inline link',
    builtin: true,
    createdAt: 0,
  },
  {
    id: 'tpl_text_url',
    name: 'Text + URL',
    pattern: '{{text}}\\n{{url}}',
    description: 'Anchor text above the URL',
    builtin: true,
    createdAt: 1,
  },
  {
    id: 'tpl_reference',
    name: 'Cited Reference',
    pattern: '{{text}} — {{domain}} ({{url}})',
    description: 'Great for research notes',
    builtin: true,
    createdAt: 2,
  },
  {
    id: 'tpl_bullet',
    name: 'Bullet Item',
    pattern: '- [{{text}}]({{url}})',
    description: 'Markdown list item',
    builtin: true,
    createdAt: 3,
  },
  {
    id: 'tpl_quote',
    name: 'Quote with Source',
    pattern: '“{{text}}”\\nSource: {{pageTitle}} — {{url}}',
    description: 'Attribution block',
    builtin: true,
    createdAt: 4,
  },
];
