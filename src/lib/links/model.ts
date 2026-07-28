import type { LinkKind, LinkRecord } from '@/types';
import { extensionOf, filenameFromUrl, isSameSite, parseUrl } from '@/lib/url/domain';
import { normalizeText } from '@/lib/utils/strings';
import { uid } from '@/lib/utils/id';
import { DOWNLOADABLE, fileTypeOf } from './fileTypes';

/**
 * Minimal, serializable link data extracted by the in-page scanner. The scanner
 * runs as a self-contained injected function with no imports, so it emits these
 * raw records and the extension side enriches them into full `LinkRecord`s.
 */
export interface RawLink {
  url: string;
  text: string;
  title?: string;
  kindHint?: LinkKind;
  rel?: string;
  target?: string;
  download?: string;
  type?: string;
  alt?: string;
  width?: number;
  height?: number;
  ariaLabel?: string;
}

/** Determine the semantic kind of a link from its URL and DOM hints. */
export function classifyKind(url: string, hint?: LinkKind, hasDownload = false): LinkKind {
  if (hint === 'image') return 'image';
  const lower = url.toLowerCase();
  if (lower.startsWith('mailto:')) return 'email';
  if (lower.startsWith('tel:') || lower.startsWith('sms:')) return 'phone';
  const ext = extensionOf(url);
  if (hasDownload || (ext && DOWNLOADABLE.has(ext))) return 'file';
  return 'link';
}

/** The bare address behind a mailto:/tel: link (no scheme, no query). */
function bareAddress(url: string, kind: LinkKind): string | undefined {
  if (kind === 'email') {
    return decodeURIComponent(url.replace(/^mailto:/i, '').split('?')[0]);
  }
  if (kind === 'phone') {
    return decodeURIComponent(url.replace(/^(tel|sms):/i, '').split('?')[0]);
  }
  return undefined;
}

/** Turn a raw scanned link into a fully-classified record. */
export function enrichLink(raw: RawLink, pageUrl: string): LinkRecord {
  const url = raw.url.trim();
  const hasDownload = raw.download != null;
  const kind = classifyKind(url, raw.kindHint, hasDownload);
  const parts = parseUrl(url, pageUrl);
  const ext = extensionOf(url);
  const isHttp = /^https?:$/.test(`${parts.protocol}:`) || parts.protocol === 'http' || parts.protocol === 'https';

  const address = bareAddress(url, kind);
  const text = normalizeText(raw.text) || raw.alt || raw.ariaLabel || raw.title || address || '';

  return {
    id: uid('l'),
    url: parts.href || url,
    text,
    title: raw.title,
    kind,
    hostname: parts.hostname,
    domain: parts.domain,
    protocol: parts.protocol,
    isExternal: isHttp ? !isSameSite(url, pageUrl) : false,
    isDownload: hasDownload || (kind === 'file'),
    rel: raw.rel || undefined,
    target: raw.target || undefined,
    download: raw.download || undefined,
    type: raw.type || fileTypeOf(ext)?.mime || undefined,
    alt: raw.alt || undefined,
    filename: kind === 'image' || kind === 'file' ? filenameFromUrl(url) || undefined : undefined,
    width: raw.width,
    height: raw.height,
    address,
    ariaLabel: raw.ariaLabel || undefined,
    ext: ext || undefined,
  };
}

export function enrichAll(raws: RawLink[], pageUrl: string): LinkRecord[] {
  return raws.map((r) => enrichLink(r, pageUrl));
}

/** Deduplicate links by URL (keeping the first, richest occurrence). */
export function dedupeLinks(links: LinkRecord[]): LinkRecord[] {
  const seen = new Map<string, LinkRecord>();
  for (const link of links) {
    const key = `${link.kind}:${link.url}`;
    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, link);
    } else if (!existing.text && link.text) {
      // Prefer the occurrence that actually has anchor text.
      seen.set(key, link);
    }
  }
  return [...seen.values()];
}

/** Convert a LinkRecord back to the minimal LinkItem the formatters consume. */
export function toLinkItem(link: LinkRecord): LinkRecord {
  return link;
}
