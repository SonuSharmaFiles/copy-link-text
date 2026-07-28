/**
 * Thin platform layer. Everything that touches a `chrome.*` API goes through
 * here so the React surfaces can also render in a plain browser tab (used for
 * visual development) by falling back to localStorage and mock data.
 */

export const isExtension =
  typeof chrome !== 'undefined' && typeof chrome.runtime !== 'undefined' && !!chrome.runtime?.id;

const LOCAL_PREFIX = 'clt:';

/** Read a JSON value from chrome.storage.local (or localStorage in preview). */
export async function storageGet<T>(key: string, fallback: T): Promise<T> {
  if (isExtension) {
    const res = await chrome.storage.local.get(key);
    return (res[key] as T) ?? fallback;
  }
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function storageSet<T>(key: string, value: T): Promise<void> {
  if (isExtension) {
    await chrome.storage.local.set({ [key]: value });
    return;
  }
  localStorage.setItem(LOCAL_PREFIX + key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent('clt-storage', { detail: { key } }));
}

/** Subscribe to changes for a specific storage key. Returns an unsubscribe fn. */
export function onStorageChanged(key: string, cb: () => void): () => void {
  if (isExtension) {
    const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && key in changes) cb();
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }
  const handler = (e: Event) => {
    if ((e as CustomEvent).detail?.key === key) cb();
  };
  window.addEventListener('clt-storage', handler);
  return () => window.removeEventListener('clt-storage', handler);
}

/** Send a runtime message, resolving to undefined when outside the extension. */
export async function sendMessage<T = unknown>(message: unknown): Promise<T | undefined> {
  if (!isExtension) return undefined;
  try {
    return (await chrome.runtime.sendMessage(message)) as T;
  } catch {
    return undefined;
  }
}

export function openOptionsPage(): void {
  if (isExtension) chrome.runtime.openOptionsPage();
}

/** Open an external URL in a new tab (extension or plain-browser preview). */
export function openUrl(url: string): void {
  if (isExtension) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export function runtimeUrl(path: string): string {
  return isExtension ? chrome.runtime.getURL(path) : path;
}

/** The currently active tab in the focused window (extension only). */
export async function getActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  if (!isExtension) return undefined;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}
