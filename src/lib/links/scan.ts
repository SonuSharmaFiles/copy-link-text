import type { ScanOptions, ScanResult } from '@/types';
import type { RawLink } from './model';
import { enrichAll, dedupeLinks } from './model';
import { getActiveTab, isExtension } from '@/lib/platform/env';
import { loadSettings } from '@/lib/settings';

interface PageScanResult {
  pageUrl: string;
  pageTitle: string;
  links: RawLink[];
}

/**
 * Scans the DOM for links. This function is injected verbatim into the page via
 * chrome.scripting.executeScript, so it MUST be entirely self-contained — no
 * imports, no references to module scope. It returns plain serializable data
 * that the extension side enriches into full LinkRecords.
 */
function pageScan(options: ScanOptions): PageScanResult {
  const links: RawLink[] = [];

  const visible = (el: Element): boolean => {
    if (!options.onlyVisible) return true;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    const style = window.getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  };

  const clean = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim();

  // Anchors — the primary source of links, emails and phone numbers.
  const anchors = document.querySelectorAll<HTMLAnchorElement>('a[href]');
  anchors.forEach((a) => {
    const url = a.href;
    if (!url) return;
    const lower = url.toLowerCase();
    if (lower.startsWith('javascript:') || lower.startsWith('blob:') || lower === 'about:blank') return;
    if (lower.startsWith('mailto:') && !options.includeEmails) return;
    if ((lower.startsWith('tel:') || lower.startsWith('sms:')) && !options.includePhones) return;
    if (!visible(a)) return;

    let text = clean(a.textContent);
    if (!text) {
      const img = a.querySelector('img');
      text = clean(a.getAttribute('aria-label')) || clean(a.title) || clean(img?.getAttribute('alt'));
    }
    const isSpecial = lower.startsWith('mailto:') || lower.startsWith('tel:') || lower.startsWith('sms:');
    if (!text && !options.includeEmpty && !isSpecial) return;

    links.push({
      url,
      text,
      title: clean(a.title) || undefined,
      rel: a.getAttribute('rel') || undefined,
      target: a.getAttribute('target') || undefined,
      download: a.hasAttribute('download') ? a.getAttribute('download') || '' : undefined,
      type: a.getAttribute('type') || undefined,
      ariaLabel: a.getAttribute('aria-label') || undefined,
    });
  });

  // Images — surfaced as their own link kind for image-specific formats.
  if (options.includeImages) {
    const imgs = document.querySelectorAll<HTMLImageElement>('img[src]');
    imgs.forEach((img) => {
      const url = img.currentSrc || img.src;
      if (!url || url.startsWith('data:')) return;
      if (!visible(img)) return;
      links.push({
        url,
        text: clean(img.getAttribute('alt')),
        title: clean(img.title) || undefined,
        kindHint: 'image',
        alt: clean(img.getAttribute('alt')) || undefined,
        width: img.naturalWidth || Number(img.getAttribute('width')) || undefined,
        height: img.naturalHeight || Number(img.getAttribute('height')) || undefined,
      });
    });
  }

  return { pageUrl: location.href, pageTitle: document.title, links };
}

/* ------------------------------------------------------------------ *
 * Preview fallback — realistic mock data so the React surfaces render in a
 * plain browser tab during development (no chrome.scripting available).
 * ------------------------------------------------------------------ */
function mockScan(): PageScanResult {
  return {
    pageUrl: 'https://news.example.com/technology',
    pageTitle: 'Technology — Example News',
    links: [
      { url: 'https://news.example.com/technology/ai-breakthrough', text: 'A major AI breakthrough explained' },
      { url: 'https://news.example.com/', text: 'Home' },
      { url: 'https://partner.example.org/report.pdf', text: 'Download the full report', download: '' },
      { url: 'https://external-source.com/study?utm_source=news', text: 'the original study', rel: 'nofollow', target: '_blank' },
      { url: 'mailto:editor@example.com', text: 'Email the editor' },
      { url: 'tel:+18005551234', text: 'Call us' },
      { url: 'https://cdn.example.com/hero.jpg', text: 'Hero illustration', kindHint: 'image', alt: 'Hero illustration', width: 1200, height: 630 },
    ],
  };
}

/** Scan the active tab for links and return enriched, deduplicated records. */
export async function scanActiveTab(partial?: Partial<ScanOptions>): Promise<ScanResult> {
  const settings = await loadSettings();
  const options: ScanOptions = { ...settings.scan, ...partial };

  if (!isExtension) {
    const payload = mockScan();
    let links = enrichAll(payload.links, payload.pageUrl);
    if (options.dedupe) links = dedupeLinks(links);
    return { ...payload, favIconUrl: undefined, links, scannedAt: Date.now() };
  }

  const tab = await getActiveTab();
  if (!tab?.id) {
    return { pageUrl: '', pageTitle: '', links: [], scannedAt: Date.now() };
  }

  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: pageScan,
      args: [options],
    });
    const payload = res?.result as PageScanResult | undefined;
    if (!payload) throw new Error('empty scan');
    let links = enrichAll(payload.links, payload.pageUrl);
    if (options.dedupe) links = dedupeLinks(links);
    return {
      pageUrl: payload.pageUrl || tab.url || '',
      pageTitle: payload.pageTitle || tab.title || '',
      favIconUrl: tab.favIconUrl,
      links,
      scannedAt: Date.now(),
    };
  } catch {
    // Restricted pages (chrome://, the Web Store) block injection — return the
    // tab itself as a single copyable "link" so the popup is never empty.
    const url = tab.url ?? '';
    const fallback = url
      ? enrichAll([{ url, text: tab.title ?? url, title: tab.title ?? undefined }], url)
      : [];
    return {
      pageUrl: url,
      pageTitle: tab.title ?? '',
      favIconUrl: tab.favIconUrl,
      links: fallback,
      scannedAt: Date.now(),
    };
  }
}
