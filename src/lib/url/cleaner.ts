import type { CleanResult } from '@/types';
import { trackingReason } from './tracking-params';

/**
 * Remove tracking / affiliate / session parameters from a URL while preserving
 * everything meaningful (path, hash, and non-tracking query params). Non-http
 * URLs (mailto:, tel:, javascript:) are returned untouched.
 */
export function cleanUrl(input: string): CleanResult {
  const original = input;
  if (!input || !/^https?:/i.test(input)) {
    return { cleaned: input, original, removed: [], changed: false };
  }

  let u: URL;
  try {
    u = new URL(input);
  } catch {
    return { cleaned: input, original, removed: [], changed: false };
  }

  const removed: CleanResult['removed'] = [];
  const keep = new URLSearchParams();

  for (const [key, value] of u.searchParams.entries()) {
    const reason = trackingReason(key);
    if (reason) {
      removed.push({ key, value, reason });
    } else {
      keep.append(key, value);
    }
  }

  u.search = keep.toString();
  // Drop a trailing "?" left when every param was removed.
  let cleaned = u.toString();
  if (!keep.toString()) cleaned = cleaned.replace(/\?(?=#|$)/, '');

  return { cleaned, original, removed, changed: cleaned !== original };
}
