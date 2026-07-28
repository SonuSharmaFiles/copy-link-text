/**
 * Offscreen clipboard writer. Offscreen documents aren't focused, so the async
 * Clipboard API is unavailable — we use a textarea + execCommand('copy'), which
 * works from a background context on any page (including chrome:// and the Web
 * Store, where tab injection is blocked).
 */

interface CopyMessage {
  target: 'offscreen';
  type: 'copy';
  text: string;
  html?: string;
}

chrome.runtime.onMessage.addListener((message: CopyMessage, _sender, sendResponse) => {
  if (message?.target !== 'offscreen' || message.type !== 'copy') return;
  const ok = copy(message.text, message.html);
  sendResponse({ ok });
  return false;
});

function copy(text: string, html?: string): boolean {
  try {
    if (html) {
      const onCopy = (e: ClipboardEvent) => {
        e.clipboardData?.setData('text/html', html);
        e.clipboardData?.setData('text/plain', text);
        e.preventDefault();
      };
      document.addEventListener('copy', onCopy, { once: true });
      const ok = execCopy(text);
      document.removeEventListener('copy', onCopy);
      return ok;
    }
    return execCopy(text);
  } catch {
    return false;
  }
}

function execCopy(text: string): boolean {
  const sink = document.getElementById('sink') as HTMLTextAreaElement | null;
  if (!sink) return false;
  sink.value = text;
  sink.select();
  return document.execCommand('copy');
}
