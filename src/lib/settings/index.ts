import type { Settings } from '@/types';
import { onStorageChanged, storageGet, storageSet } from '@/lib/platform/env';

const SETTINGS_KEY = 'settings';

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  defaultFormat: 'link-text',
  favoriteFormats: ['link-text', 'url', 'markdown', 'rich-text'],
  defaultTemplateId: 'tpl_markdown',
  autoClean: false,
  notify: true,
  historyEnabled: true,
  historyLimit: 0, // unlimited
  showFavicons: true,
  highContrast: false,
  scan: {
    includeImages: true,
    includeEmails: true,
    includePhones: true,
    includeEmpty: false,
    dedupe: true,
    onlyVisible: false,
  },
  qr: {
    fg: '#111827',
    bg: '#ffffff',
    size: 320,
    margin: 4,
    ecl: 'M',
  },
};

/** Deep-merge stored settings over defaults so new fields always have a value. */
export async function loadSettings(): Promise<Settings> {
  const stored = await storageGet<Partial<Settings>>(SETTINGS_KEY, {});
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    scan: { ...DEFAULT_SETTINGS.scan, ...stored.scan },
    qr: { ...DEFAULT_SETTINGS.qr, ...stored.qr },
  };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const current = await loadSettings();
  const next: Settings = {
    ...current,
    ...patch,
    scan: { ...current.scan, ...patch.scan },
    qr: { ...current.qr, ...patch.qr },
  };
  await storageSet(SETTINGS_KEY, next);
  return next;
}

export function subscribeSettings(cb: () => void): () => void {
  return onStorageChanged(SETTINGS_KEY, cb);
}
