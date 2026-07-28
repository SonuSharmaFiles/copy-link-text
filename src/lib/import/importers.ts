import type { LinkRecord } from '@/types';
import { enrichLink, type RawLink } from '@/lib/links/model';

export type ImportFormat = 'txt' | 'csv' | 'json' | 'auto';

const URL_RE = /\bhttps?:\/\/[^\s"'<>)]+/gi;

/** Parse imported text into fully-classified link records. */
export function parseImport(content: string, format: ImportFormat = 'auto'): LinkRecord[] {
  const fmt = format === 'auto' ? detectFormat(content) : format;
  let raws: RawLink[] = [];
  switch (fmt) {
    case 'json':
      raws = fromJson(content);
      break;
    case 'csv':
      raws = fromCsv(content);
      break;
    default:
      raws = fromText(content);
  }
  // Enrich relative to no page (all links treated as absolute/external-agnostic).
  return raws.filter((r) => r.url).map((r) => enrichLink(r, ''));
}

function detectFormat(content: string): ImportFormat {
  const trimmed = content.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
  const firstLine = trimmed.split(/\r?\n/, 1)[0] ?? '';
  if (firstLine.includes(',') && /url|http|link|text/i.test(firstLine)) return 'csv';
  return 'txt';
}

function fromText(content: string): RawLink[] {
  const out: RawLink[] = [];
  for (const line of content.split(/\r?\n/)) {
    const matches = line.match(URL_RE);
    if (!matches) continue;
    for (const url of matches) {
      // Use any leading text on the line as the anchor text.
      const text = line.slice(0, line.indexOf(url)).replace(/[-–—:|]\s*$/, '').trim();
      out.push({ url, text });
    }
  }
  return out;
}

function fromJson(content: string): RawLink[] {
  try {
    const data = JSON.parse(content);
    const arr: unknown[] = Array.isArray(data)
      ? data
      : Array.isArray((data as { links?: unknown[] }).links)
        ? (data as { links: unknown[] }).links
        : [];
    return arr
      .map((entry): RawLink | null => {
        if (typeof entry === 'string') return URL_RE.test(entry) ? { url: entry, text: '' } : null;
        if (entry && typeof entry === 'object') {
          const o = entry as Record<string, unknown>;
          const url = String(o.url ?? o.href ?? o.link ?? '');
          if (!url) return null;
          return { url, text: String(o.text ?? o.title ?? o.name ?? ''), title: o.title ? String(o.title) : undefined };
        }
        return null;
      })
      .filter((r): r is RawLink => r !== null);
  } catch {
    return fromText(content);
  }
}

function fromCsv(content: string): RawLink[] {
  const rows = parseCsvRows(content);
  if (rows.length === 0) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const urlIdx = header.findIndex((h) => /url|href|link/.test(h));
  const textIdx = header.findIndex((h) => /text|title|name|label/.test(h));
  const hasHeader = urlIdx !== -1;
  const body = hasHeader ? rows.slice(1) : rows;
  const ui = hasHeader ? urlIdx : firstUrlColumn(rows);
  const ti = hasHeader ? textIdx : ui === 0 ? 1 : 0;

  return body
    .map((cols): RawLink | null => {
      const url = (cols[ui] ?? '').trim();
      if (!/^https?:\/\//i.test(url)) return null;
      return { url, text: (cols[ti] ?? '').trim() };
    })
    .filter((r): r is RawLink => r !== null);
}

function firstUrlColumn(rows: string[][]): number {
  for (const row of rows) {
    const idx = row.findIndex((c) => /^https?:\/\//i.test(c.trim()));
    if (idx !== -1) return idx;
  }
  return 0;
}

/** Minimal RFC-4180 CSV row parser (handles quotes, escaped quotes, newlines). */
function parseCsvRows(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const c = content[i];
    if (inQuotes) {
      if (c === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && content[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}
