import type { CopyFormatId, CopyResult, FormatCategory, FormatDef, LinkItem } from '@/types';
import {
  escapeAttr,
  escapeCsv,
  escapeHtml,
  escapeMarkdown,
  escapeXml,
  markdownUrl,
  normalizeText,
  yamlString,
} from '@/lib/utils/strings';
import { cleanUrl } from '@/lib/url/cleaner';
import { displayHost, hostnameOf, parseUrl } from '@/lib/url/domain';

/* ------------------------------------------------------------------ *
 * Small render helpers
 * ------------------------------------------------------------------ */

/** The best human label for a link: its text, then title, address, or URL. */
const label = (i: LinkItem): string =>
  normalizeText(i.text) || (i.title ? normalizeText(i.title) : '') || i.alt || i.url;

const perLine = (items: LinkItem[], fn: (i: LinkItem) => string) => items.map(fn).join('\n');

const anchor = (i: LinkItem) => `<a href="${escapeAttr(i.url)}">${escapeHtml(label(i))}</a>`;

const imgTag = (i: LinkItem) => {
  const dims = i.width && i.height ? ` width="${i.width}" height="${i.height}"` : '';
  return `<img src="${escapeAttr(i.url)}" alt="${escapeAttr(i.alt ?? label(i))}"${dims}>`;
};

/* ------------------------------------------------------------------ *
 * Format registry — one entry per format, ordered by category. Every renderer
 * accepts N items so a format works for a single link or a whole page of links
 * with no special-casing at the call site.
 * ------------------------------------------------------------------ */

export const FORMAT_DEFS: FormatDef[] = [
  /* ---- text ---- */
  {
    id: 'link-text',
    label: 'Link Text',
    category: 'text',
    icon: 'Type',
    description: 'The visible anchor text',
    render: (items) => ({ text: perLine(items, label) }),
  },
  {
    id: 'url',
    label: 'URL',
    category: 'text',
    icon: 'Link',
    description: 'The raw link address',
    render: (items) => ({ text: perLine(items, (i) => i.url) }),
  },
  {
    id: 'text-url',
    label: 'Text + URL',
    category: 'text',
    icon: 'AlignLeft',
    description: 'Anchor text, then URL',
    render: (items) => ({ text: items.map((i) => `${label(i)}\n${i.url}`).join('\n\n') }),
  },
  {
    id: 'title',
    label: 'Title',
    category: 'text',
    icon: 'Heading',
    description: "The link's title attribute",
    render: (items) => ({ text: perLine(items, (i) => (i.title ? normalizeText(i.title) : label(i))) }),
  },
  {
    id: 'plain',
    label: 'Plain Text',
    category: 'text',
    icon: 'TextCursor',
    description: 'Text — URL on one line',
    render: (items) => ({ text: perLine(items, (i) => `${label(i)} — ${i.url}`) }),
  },

  /* ---- parts ---- */
  {
    id: 'domain',
    label: 'Domain',
    category: 'parts',
    icon: 'Globe',
    description: 'Registrable domain only',
    render: (items) => ({ text: perLine(items, (i) => displayHost(i.url)) }),
  },
  {
    id: 'hostname',
    label: 'Hostname',
    category: 'parts',
    icon: 'Server',
    description: 'Full host including subdomain',
    render: (items) => ({ text: perLine(items, (i) => hostnameOf(i.url)) }),
  },
  {
    id: 'clean-url',
    label: 'Clean URL',
    category: 'parts',
    icon: 'Eraser',
    description: 'URL with tracking params removed',
    render: (items) => ({ text: perLine(items, (i) => cleanUrl(i.url).cleaned) }),
  },
  {
    id: 'path',
    label: 'Path',
    category: 'parts',
    icon: 'Route',
    description: 'Just the URL path',
    render: (items) => ({ text: perLine(items, (i) => parseUrl(i.url).path || '/') }),
  },

  /* ---- markup ---- */
  {
    id: 'markdown',
    label: 'Markdown',
    category: 'markup',
    icon: 'Hash',
    description: '[text](url)',
    render: (items) => ({
      text: perLine(items, (i) => `[${escapeMarkdown(label(i))}](${markdownUrl(i.url)})`),
    }),
  },
  {
    id: 'html',
    label: 'HTML',
    category: 'markup',
    icon: 'Code',
    description: '<a href="url">text</a> source',
    render: (items) => ({ text: perLine(items, anchor) }),
  },
  {
    id: 'rich-text',
    label: 'Rich Text',
    category: 'markup',
    icon: 'Sparkles',
    description: 'A live link you can paste into docs & email',
    render: (items) => ({
      text: items.map((i) => `${label(i)}\n${i.url}`).join('\n\n'),
      html: items.map(anchor).join('<br>'),
    }),
  },
  {
    id: 'bbcode',
    label: 'BBCode',
    category: 'markup',
    icon: 'MessageSquare',
    description: '[url=…]text[/url]',
    render: (items) => ({ text: perLine(items, (i) => `[url=${i.url}]${label(i)}[/url]`) }),
  },
  {
    id: 'textile',
    label: 'Textile',
    category: 'markup',
    icon: 'FileText',
    description: '"text":url',
    render: (items) => ({ text: perLine(items, (i) => `"${label(i)}":${i.url}`) }),
  },
  {
    id: 'asciidoc',
    label: 'AsciiDoc',
    category: 'markup',
    icon: 'FileCode',
    description: 'url[text]',
    render: (items) => ({ text: perLine(items, (i) => `${i.url}[${label(i)}]`) }),
  },
  {
    id: 'org',
    label: 'Org Mode',
    category: 'markup',
    icon: 'ListTree',
    description: '[[url][text]]',
    render: (items) => ({ text: perLine(items, (i) => `[[${i.url}][${label(i)}]]`) }),
  },
  {
    id: 'restructured',
    label: 'reStructuredText',
    category: 'markup',
    icon: 'FileText',
    description: '`text <url>`_',
    render: (items) => ({ text: perLine(items, (i) => `\`${label(i)} <${i.url}>\`_`) }),
  },
  {
    id: 'latex',
    label: 'LaTeX',
    category: 'markup',
    icon: 'Sigma',
    description: '\\href{url}{text}',
    render: (items) => ({ text: perLine(items, (i) => `\\href{${i.url}}{${label(i)}}`) }),
  },

  /* ---- wiki / tracker ---- */
  {
    id: 'mediawiki',
    label: 'MediaWiki',
    category: 'wiki',
    icon: 'BookOpen',
    description: '[url text]',
    render: (items) => ({ text: perLine(items, (i) => `[${i.url} ${label(i)}]`) }),
  },
  {
    id: 'dokuwiki',
    label: 'DokuWiki',
    category: 'wiki',
    icon: 'Book',
    description: '[[url|text]]',
    render: (items) => ({ text: perLine(items, (i) => `[[${i.url}|${label(i)}]]`) }),
  },
  {
    id: 'jira',
    label: 'Jira',
    category: 'wiki',
    icon: 'SquareKanban',
    description: '[text|url]',
    render: (items) => ({ text: perLine(items, (i) => `[${label(i)}|${i.url}]`) }),
  },

  /* ---- data ---- */
  {
    id: 'csv',
    label: 'CSV',
    category: 'data',
    icon: 'Table',
    description: 'Text, URL rows with a header',
    render: (items) => ({
      text: ['Text,URL', ...items.map((i) => `${escapeCsv(label(i))},${escapeCsv(i.url)}`)].join('\n'),
    }),
  },
  {
    id: 'json',
    label: 'JSON',
    category: 'data',
    icon: 'Braces',
    description: 'Pretty-printed object or array',
    render: (items) => ({
      text: JSON.stringify(
        items.length === 1 ? jsonEntry(items[0]) : items.map(jsonEntry),
        null,
        2,
      ),
    }),
  },
  {
    id: 'yaml',
    label: 'YAML',
    category: 'data',
    icon: 'FileJson',
    description: 'YAML mapping or list',
    render: (items) => ({
      text:
        items.length === 1
          ? `text: ${yamlString(label(items[0]))}\nurl: ${yamlString(items[0].url)}`
          : items
              .map((i) => `- text: ${yamlString(label(i))}\n  url: ${yamlString(i.url)}`)
              .join('\n'),
    }),
  },
  {
    id: 'xml',
    label: 'XML',
    category: 'data',
    icon: 'CodeXml',
    description: '<links><link>…</link></links>',
    render: (items) => ({
      text: [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<links>',
        ...items.map(
          (i) =>
            `  <link>\n    <text>${escapeXml(label(i))}</text>\n    <url>${escapeXml(i.url)}</url>\n  </link>`,
        ),
        '</links>',
      ].join('\n'),
    }),
  },

  /* ---- image ---- */
  {
    id: 'image-markdown',
    label: 'Image Markdown',
    category: 'image',
    icon: 'Image',
    description: '![alt](url)',
    imageOnly: true,
    render: (items) => ({ text: perLine(items, (i) => `![${escapeMarkdown(i.alt ?? label(i))}](${markdownUrl(i.url)})`) }),
  },
  {
    id: 'image-html',
    label: 'Image HTML',
    category: 'image',
    icon: 'FileImage',
    description: '<img src="url" alt="…">',
    imageOnly: true,
    render: (items) => ({ text: perLine(items, imgTag) }),
  },
  {
    id: 'alt',
    label: 'Alt Text',
    category: 'image',
    icon: 'Captions',
    description: 'Image alternative text',
    imageOnly: true,
    render: (items) => ({ text: perLine(items, (i) => i.alt ?? label(i)) }),
  },
  {
    id: 'filename',
    label: 'Filename',
    category: 'image',
    icon: 'FileType',
    description: 'The file name from the URL',
    imageOnly: true,
    render: (items) => ({ text: perLine(items, (i) => i.filename ?? label(i)) }),
  },

  /* ---- social ---- */
  {
    id: 'slack',
    label: 'Slack',
    category: 'social',
    icon: 'Slack',
    description: '<url|text> mrkdwn link',
    render: (items) => ({ text: perLine(items, (i) => `<${i.url}|${label(i)}>`) }),
  },
  {
    id: 'discord',
    label: 'Discord',
    category: 'social',
    icon: 'MessageCircle',
    description: '[text](url) markdown',
    render: (items) => ({ text: perLine(items, (i) => `[${label(i)}](${i.url})`) }),
  },
  {
    id: 'telegram',
    label: 'Telegram',
    category: 'social',
    icon: 'Send',
    description: '[text](url) markdown',
    render: (items) => ({ text: perLine(items, (i) => `[${label(i)}](${i.url})`) }),
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    category: 'social',
    icon: 'MessageCircleMore',
    description: '*text* then URL',
    render: (items) => ({ text: perLine(items, (i) => `*${label(i)}*\n${i.url}`) }),
  },
  {
    id: 'reddit',
    label: 'Reddit',
    category: 'social',
    icon: 'MessagesSquare',
    description: '[text](url) markdown',
    render: (items) => ({ text: perLine(items, (i) => `[${label(i)}](${i.url})`) }),
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    category: 'social',
    icon: 'Linkedin',
    description: 'Text then URL (no markup)',
    render: (items) => ({ text: perLine(items, (i) => `${label(i)}\n${i.url}`) }),
  },
  {
    id: 'twitter',
    label: 'Twitter / X',
    category: 'social',
    icon: 'Twitter',
    description: 'Text and URL, space-separated',
    render: (items) => ({ text: perLine(items, (i) => `${label(i)} ${i.url}`) }),
  },
  {
    id: 'email',
    label: 'Email',
    category: 'social',
    icon: 'Mail',
    description: 'Text then URL, ready to paste',
    render: (items) => ({ text: perLine(items, (i) => `${label(i)}\n${i.url}`) }),
  },
];

function jsonEntry(i: LinkItem): Record<string, unknown> {
  const entry: Record<string, unknown> = { text: label(i), url: i.url };
  if (i.title && normalizeText(i.title) !== label(i)) entry.title = normalizeText(i.title);
  if (i.alt) entry.alt = i.alt;
  if (i.kind && i.kind !== 'link') entry.kind = i.kind;
  return entry;
}

export const FORMATS_BY_ID = Object.fromEntries(FORMAT_DEFS.map((f) => [f.id, f])) as Record<
  CopyFormatId,
  FormatDef
>;

export function getFormat(id: CopyFormatId): FormatDef {
  return FORMATS_BY_ID[id] ?? FORMATS_BY_ID['link-text'];
}

export function renderFormat(id: CopyFormatId, items: LinkItem[]): CopyResult {
  if (items.length === 0) return { text: '' };
  return getFormat(id).render(items);
}

export const CATEGORY_META: Record<FormatCategory, { label: string; order: number }> = {
  text: { label: 'Text', order: 0 },
  parts: { label: 'URL Parts', order: 1 },
  markup: { label: 'Markup & Docs', order: 2 },
  wiki: { label: 'Wiki & Trackers', order: 3 },
  data: { label: 'Data', order: 4 },
  image: { label: 'Images', order: 5 },
  social: { label: 'Social & Chat', order: 6 },
};

/** Formats grouped by category, ready for sectioned rendering in the UI. */
export function formatsByCategory(includeImageOnly = true): {
  category: FormatCategory;
  label: string;
  formats: FormatDef[];
}[] {
  return (Object.keys(CATEGORY_META) as FormatCategory[])
    .sort((a, b) => CATEGORY_META[a].order - CATEGORY_META[b].order)
    .map((category) => ({
      category,
      label: CATEGORY_META[category].label,
      formats: FORMAT_DEFS.filter(
        (f) => f.category === category && (includeImageOnly || !f.imageOnly),
      ),
    }))
    .filter((group) => group.formats.length > 0);
}
