import type { CopyFormatId, CopyResult, CopySource, LinkItem } from '@/types';
import { renderFormat, getFormat } from '@/lib/copy/formats';
import { cleanUrl } from '@/lib/url/cleaner';
import { displayHost } from '@/lib/url/domain';
import { enrichLink } from '@/lib/links/model';
import { scanActiveTab } from '@/lib/links/scan';
import { addHistory } from '@/lib/db/database';
import { loadSettings } from '@/lib/settings';
import { truncate } from '@/lib/utils/strings';

/* ------------------------------------------------------------------ *
 * Context menus
 * ------------------------------------------------------------------ */

interface MenuItem {
  id: string;
  title?: string;
  type?: chrome.contextMenus.ContextItemType;
  contexts: chrome.contextMenus.ContextType[];
  parentId?: string;
}

const ROOT = 'clt-root';

/** Menu id → copy format. Every entry copies its context's link in one format. */
const LINK_FORMATS: Record<string, CopyFormatId> = {
  'clt-link-text': 'link-text',
  'clt-link-url': 'url',
  'clt-link-text-url': 'text-url',
  'clt-link-md': 'markdown',
  'clt-link-html': 'html',
  'clt-link-rich': 'rich-text',
  'clt-link-domain': 'domain',
  'clt-link-hostname': 'hostname',
  'clt-link-json': 'json',
  'clt-link-csv': 'csv',
  'clt-link-bbcode': 'bbcode',
  'clt-link-wiki': 'mediawiki',
  'clt-link-org': 'org',
  'clt-link-email': 'email',
  'clt-link-slack': 'slack',
  'clt-link-discord': 'discord',
  'clt-link-whatsapp': 'whatsapp',
  'clt-link-telegram': 'telegram',
};

const IMAGE_FORMATS: Record<string, CopyFormatId> = {
  'clt-image-url': 'url',
  'clt-image-alt': 'alt',
  'clt-image-md': 'image-markdown',
  'clt-image-html': 'image-html',
  'clt-image-filename': 'filename',
};

const MENUS: MenuItem[] = [
  {
    id: ROOT,
    title: 'Copy Link Text',
    contexts: ['link', 'image', 'page', 'selection'],
  },

  // Link context — the headline feature set.
  { id: 'clt-link-text', title: 'Copy Link Text', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-url', title: 'Copy Link URL', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-text-url', title: 'Copy Text + URL', contexts: ['link'], parentId: ROOT },
  { id: 'clt-sep-l1', type: 'separator', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-md', title: 'Copy as Markdown', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-html', title: 'Copy as HTML', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-rich', title: 'Copy as Rich Text', contexts: ['link'], parentId: ROOT },
  { id: 'clt-sep-l2', type: 'separator', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-domain', title: 'Copy Domain', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-hostname', title: 'Copy Hostname', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-clean', title: 'Copy Clean URL', contexts: ['link'], parentId: ROOT },
  { id: 'clt-sep-l3', type: 'separator', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-json', title: 'Copy as JSON', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-csv', title: 'Copy as CSV', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-bbcode', title: 'Copy as BBCode', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-wiki', title: 'Copy as Wiki', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-org', title: 'Copy as Org Mode', contexts: ['link'], parentId: ROOT },
  { id: 'clt-sep-l4', type: 'separator', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-slack', title: 'Copy for Slack', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-discord', title: 'Copy for Discord', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-whatsapp', title: 'Copy for WhatsApp', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-telegram', title: 'Copy for Telegram', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-email', title: 'Copy for Email', contexts: ['link'], parentId: ROOT },
  { id: 'clt-sep-l5', type: 'separator', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-qr', title: 'Generate QR Code…', contexts: ['link'], parentId: ROOT },
  { id: 'clt-link-save', title: 'Save Link to Library', contexts: ['link'], parentId: ROOT },

  // Image context.
  { id: 'clt-image-url', title: 'Copy Image URL', contexts: ['image'], parentId: ROOT },
  { id: 'clt-image-alt', title: 'Copy Alt Text', contexts: ['image'], parentId: ROOT },
  { id: 'clt-image-filename', title: 'Copy Filename', contexts: ['image'], parentId: ROOT },
  { id: 'clt-image-md', title: 'Copy as Image Markdown', contexts: ['image'], parentId: ROOT },
  { id: 'clt-image-html', title: 'Copy as Image HTML', contexts: ['image'], parentId: ROOT },
  { id: 'clt-image-qr', title: 'Generate QR Code…', contexts: ['image'], parentId: ROOT },

  // Page context — bulk actions.
  { id: 'clt-page-all', title: 'Copy All Link URLs', contexts: ['page'], parentId: ROOT },
  { id: 'clt-page-all-md', title: 'Copy All Links as Markdown', contexts: ['page'], parentId: ROOT },
  { id: 'clt-page-all-text', title: 'Copy All Link Text', contexts: ['page'], parentId: ROOT },
  { id: 'clt-sep-p1', type: 'separator', contexts: ['page'], parentId: ROOT },
  { id: 'clt-page-library', title: 'Open Link Library', contexts: ['page'], parentId: ROOT },

  // Selection context.
  { id: 'clt-selection', title: 'Copy Selection + Page URL', contexts: ['selection'], parentId: ROOT },
];

function buildMenus(): void {
  chrome.contextMenus.removeAll(() => {
    for (const m of MENUS) {
      chrome.contextMenus.create({
        id: m.id,
        title: m.title,
        type: m.type,
        contexts: m.contexts,
        parentId: m.parentId,
      });
    }
  });
}

chrome.runtime.onInstalled.addListener(buildMenus);
chrome.runtime.onStartup.addListener(buildMenus);

/* ------------------------------------------------------------------ *
 * Offscreen clipboard bridge
 * ------------------------------------------------------------------ */

let creatingOffscreen: Promise<void> | null = null;

async function ensureOffscreen(): Promise<void> {
  const has = await chrome.offscreen.hasDocument();
  if (has) return;
  if (!creatingOffscreen) {
    creatingOffscreen = chrome.offscreen.createDocument({
      url: 'src/background/offscreen.html',
      reasons: [chrome.offscreen.Reason.CLIPBOARD],
      justification: 'Write copied link text and URLs to the clipboard.',
    });
  }
  await creatingOffscreen;
  creatingOffscreen = null;
}

async function copyToClipboard(result: CopyResult): Promise<boolean> {
  await ensureOffscreen();
  const res = (await chrome.runtime.sendMessage({
    target: 'offscreen',
    type: 'copy',
    text: result.text,
    html: result.html,
  })) as { ok?: boolean } | undefined;
  return !!res?.ok;
}

/* ------------------------------------------------------------------ *
 * Anchor-text resolution — the right-clicked link's visible text isn't in the
 * menu payload on every Chrome build, so we resolve it from the DOM on demand.
 * ------------------------------------------------------------------ */

function resolveAnchorText(href: string): string {
  const anchors = Array.from(document.querySelectorAll('a[href]')) as HTMLAnchorElement[];
  const match = anchors.find((a) => a.href === href);
  if (!match) return '';
  const text = (match.textContent ?? '').replace(/\s+/g, ' ').trim();
  if (text) return text;
  const img = match.querySelector('img');
  return (match.getAttribute('aria-label') || match.title || img?.getAttribute('alt') || '').trim();
}

async function linkTextFor(
  info: chrome.contextMenus.OnClickData,
  tab?: chrome.tabs.Tab,
): Promise<string> {
  const provided = (info as { linkText?: string }).linkText;
  if (provided && provided.trim()) return provided.trim();
  if (!tab?.id || !info.linkUrl) return '';
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: info.frameId != null ? [info.frameId] : undefined },
      func: resolveAnchorText,
      args: [info.linkUrl],
    });
    return (res?.result as string) ?? '';
  } catch {
    return '';
  }
}

/* ------------------------------------------------------------------ *
 * Copy orchestration
 * ------------------------------------------------------------------ */

async function performCopy(
  items: LinkItem[],
  format: CopyFormatId,
  source: CopySource,
  opts: { forceClean?: boolean; label?: string } = {},
): Promise<void> {
  if (items.length === 0) return;
  const settings = await loadSettings();
  const shouldClean = opts.forceClean || settings.autoClean;
  const list = shouldClean ? items.map((i) => ({ ...i, url: cleanUrl(i.url).cleaned })) : items;

  const result = renderFormat(format, list);
  const ok = await copyToClipboard(result);

  if (settings.historyEnabled) {
    for (const i of list) {
      await addHistory(
        {
          url: i.url,
          text: i.text || i.url,
          title: i.title ?? '',
          favIconUrl: i.favIconUrl,
          host: displayHost(i.url),
          kind: i.kind ?? 'link',
          format,
          source,
          tags: [],
          pinned: false,
          favorite: false,
        },
        settings.historyLimit,
      );
    }
  }

  if (settings.notify) {
    const name = opts.label ?? getFormat(format).label;
    notify(
      ok ? `Copied · ${name}` : 'Copy failed',
      ok ? truncate(result.text.replace(/\n/g, ' '), 90) : 'This page may block clipboard access.',
    );
  }
}

async function saveOnly(item: LinkItem, source: CopySource): Promise<void> {
  const settings = await loadSettings();
  await addHistory(
    {
      url: item.url,
      text: item.text || item.url,
      title: item.title ?? '',
      favIconUrl: item.favIconUrl,
      host: displayHost(item.url),
      kind: item.kind ?? 'link',
      format: 'url',
      source,
      tags: [],
      pinned: false,
      favorite: true,
    },
    settings.historyLimit,
  );
  if (settings.notify) notify('Saved to Library', truncate(item.text || item.url, 90));
}

function notify(title: string, message: string): void {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
    title,
    message,
  });
}

function openLibrary(view = 'history', params: Record<string, string> = {}): void {
  const search = new URLSearchParams(params).toString();
  const url = chrome.runtime.getURL(`src/library/index.html#${view}${search ? `?${search}` : ''}`);
  chrome.tabs.create({ url });
}

/* ------------------------------------------------------------------ *
 * Context-menu click handling
 * ------------------------------------------------------------------ */

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const id = String(info.menuItemId);

  // Link formats.
  if (id in LINK_FORMATS) {
    const text = await linkTextFor(info, tab);
    const item = enrichLink({ url: info.linkUrl ?? '', text }, tab?.url ?? '');
    return performCopy([item], LINK_FORMATS[id], 'context-menu');
  }
  if (id === 'clt-link-clean') {
    const text = await linkTextFor(info, tab);
    const item = enrichLink({ url: info.linkUrl ?? '', text }, tab?.url ?? '');
    return performCopy([item], 'url', 'context-menu', { forceClean: true, label: 'Clean URL' });
  }
  if (id === 'clt-link-qr') return openLibrary('qr', { url: info.linkUrl ?? '' });
  if (id === 'clt-link-save') {
    const text = await linkTextFor(info, tab);
    return saveOnly(enrichLink({ url: info.linkUrl ?? '', text }, tab?.url ?? ''), 'context-menu');
  }

  // Image formats.
  if (id in IMAGE_FORMATS) {
    const item = enrichLink({ url: info.srcUrl ?? '', text: '', kindHint: 'image' }, tab?.url ?? '');
    return performCopy([item], IMAGE_FORMATS[id], 'context-menu', { label: getFormat(IMAGE_FORMATS[id]).label });
  }
  if (id === 'clt-image-qr') return openLibrary('qr', { url: info.srcUrl ?? '' });

  // Page bulk actions.
  if (id === 'clt-page-all') return copyAllLinks('url', 'All link URLs');
  if (id === 'clt-page-all-md') return copyAllLinks('markdown', 'All links · Markdown');
  if (id === 'clt-page-all-text') return copyAllLinks('link-text', 'All link text');
  if (id === 'clt-page-library') return openLibrary('history');

  // Selection.
  if (id === 'clt-selection') {
    const text = `${info.selectionText ?? ''}\n${info.pageUrl ?? tab?.url ?? ''}`.trim();
    const ok = await copyToClipboard({ text });
    const settings = await loadSettings();
    if (settings.notify) notify(ok ? 'Copied selection + URL' : 'Copy failed', truncate(text, 90));
  }
});

/** Scan the active tab and copy every link in a given format. */
async function copyAllLinks(format: CopyFormatId, label: string): Promise<void> {
  const scan = await scanActiveTab();
  const items = scan.links.map((l) => ({ ...l, favIconUrl: scan.favIconUrl }));
  if (items.length === 0) {
    const settings = await loadSettings();
    if (settings.notify) notify('No links found', 'This page has no copyable links.');
    return;
  }
  await performCopy(items, format, 'bulk', { label: `${label} (${items.length})` });
}

/* ------------------------------------------------------------------ *
 * Keyboard commands
 * ------------------------------------------------------------------ */

chrome.commands.onCommand.addListener(async (command) => {
  switch (command) {
    case 'copy-all-links':
      return copyAllLinks('url', 'All link URLs');
    case 'copy-all-links-markdown':
      return copyAllLinks('markdown', 'All links · Markdown');
    case 'open-library':
      return openLibrary('history');
    case 'copy-page-link': {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.url) return;
      const item = enrichLink({ url: tab.url, text: tab.title ?? tab.url, title: tab.title ?? undefined }, tab.url);
      return performCopy([{ ...item, favIconUrl: tab.favIconUrl }], 'markdown', 'command', { label: 'Page link' });
    }
    default:
      return;
  }
});

/* ------------------------------------------------------------------ *
 * Messages from the popup / library
 * ------------------------------------------------------------------ */

chrome.runtime.onMessage.addListener(
  (message: { type?: string; view?: string; params?: Record<string, string> }, _sender, sendResponse) => {
    if (message?.type === 'open-library') {
      openLibrary(message.view ?? 'history', message.params ?? {});
      sendResponse({ ok: true });
    }
    return false;
  },
);
