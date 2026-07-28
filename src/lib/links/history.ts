import type { HistoryEntry, LinkRecord } from '@/types';
import { enrichLink } from './model';

/** Rebuild a displayable LinkRecord from a stored history entry. */
export function historyToRecord(entry: HistoryEntry): LinkRecord {
  const record = enrichLink({ url: entry.url, text: entry.text, title: entry.title || undefined }, entry.url);
  return { ...record, kind: entry.kind, favIconUrl: entry.favIconUrl };
}
