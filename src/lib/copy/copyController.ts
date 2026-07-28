import type { CopyFormatId, CopyResult, CopySource, LinkItem, PageContext } from '@/types';
import { renderFormat } from './formats';
import { writeClipboard } from './clipboard';
import { renderTemplateMany } from '@/lib/templates/engine';
import { cleanUrl } from '@/lib/url/cleaner';
import { displayHost } from '@/lib/url/domain';
import { addHistory } from '@/lib/db/database';
import { loadSettings } from '@/lib/settings';
import { normalizeText } from '@/lib/utils/strings';

export interface CopyOutcome {
  ok: boolean;
  text: string;
  count: number;
}

interface CopyOpts {
  forceClean?: boolean;
  record?: boolean;
  pageContext?: PageContext;
}

async function finalize(
  result: CopyResult,
  items: LinkItem[],
  format: CopyFormatId,
  source: CopySource,
  opts: CopyOpts,
  note?: string,
): Promise<CopyOutcome> {
  const ok = await writeClipboard(result);
  const settings = await loadSettings();

  if (settings.historyEnabled && opts.record !== false) {
    for (const i of items) {
      await addHistory(
        {
          url: i.url,
          text: normalizeText(i.text) || i.url,
          title: i.title ? normalizeText(i.title) : '',
          favIconUrl: i.favIconUrl ?? opts.pageContext?.favIconUrl,
          host: displayHost(i.url),
          kind: i.kind ?? 'link',
          format,
          source,
          note,
          tags: [],
          pinned: false,
          favorite: false,
        },
        settings.historyLimit,
      );
    }
  }

  return { ok, text: result.text, count: items.length };
}

/**
 * Copy items in a given format: writes the clipboard, optionally cleans
 * tracking params, and records history. Shared by the popup and the library so
 * copy behavior stays identical everywhere.
 */
export async function copyItems(
  items: LinkItem[],
  format: CopyFormatId,
  source: CopySource,
  opts: CopyOpts = {},
): Promise<CopyOutcome> {
  if (items.length === 0) return { ok: false, text: '', count: 0 };

  const settings = await loadSettings();
  const shouldClean = opts.forceClean || settings.autoClean;
  const list = shouldClean ? items.map((i) => ({ ...i, url: cleanUrl(i.url).cleaned })) : items;

  return finalize(renderFormat(format, list), list, format, source, opts);
}

/** Copy items rendered through a custom template pattern. */
export async function copyTemplate(
  items: LinkItem[],
  pattern: string,
  templateName: string,
  source: CopySource,
  opts: CopyOpts = {},
): Promise<CopyOutcome> {
  if (items.length === 0) return { ok: false, text: '', count: 0 };

  const settings = await loadSettings();
  const shouldClean = opts.forceClean || settings.autoClean;
  const list = shouldClean ? items.map((i) => ({ ...i, url: cleanUrl(i.url).cleaned })) : items;

  const text = renderTemplateMany(pattern, list, opts.pageContext);
  return finalize({ text }, list, 'link-text', source, opts, `Template · ${templateName}`);
}

/** Copy a bare string (e.g. a single Inspector field) without recording it. */
export async function copyRaw(text: string): Promise<boolean> {
  return writeClipboard({ text });
}
