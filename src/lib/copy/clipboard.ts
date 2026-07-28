import type { CopyResult } from '@/types';

/**
 * Write a CopyResult to the clipboard. When `html` is present we write both
 * `text/html` and `text/plain` so the paste target can choose rich or plain.
 * Falls back to a hidden textarea + execCommand where the async API is blocked.
 */
export async function writeClipboard(result: CopyResult): Promise<boolean> {
  const { text, html } = result;

  try {
    if (html && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([item]);
      return true;
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to legacy path
  }
  return legacyCopy(text);
}

export async function writeText(text: string): Promise<boolean> {
  return writeClipboard({ text });
}

/** Copy an image blob (e.g. a QR code) to the clipboard as an image. */
export async function writeImage(blob: Blob): Promise<boolean> {
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

function legacyCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
