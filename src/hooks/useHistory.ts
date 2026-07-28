import { useCallback, useEffect, useState } from 'react';
import type { HistoryEntry } from '@/types';
import {
  clearHistory,
  deleteHistory,
  deleteHistoryMany,
  listHistory,
  updateHistory,
} from '@/lib/db/database';

/** Live copy-history with mutation helpers that keep local state in sync. */
export function useHistory() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const all = await listHistory();
    setEntries(all);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const patch = useCallback(async (id: string, changes: Partial<HistoryEntry>) => {
    await updateHistory(id, changes);
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...changes } : e)));
  }, []);

  const remove = useCallback(async (id: string) => {
    await deleteHistory(id);
    setEntries((list) => list.filter((e) => e.id !== id));
  }, []);

  const removeMany = useCallback(async (ids: string[]) => {
    await deleteHistoryMany(ids);
    const set = new Set(ids);
    setEntries((list) => list.filter((e) => !set.has(e.id)));
  }, []);

  const clear = useCallback(
    async (keepPinned = true) => {
      await clearHistory(keepPinned);
      await refresh();
    },
    [refresh],
  );

  const togglePin = useCallback((e: HistoryEntry) => patch(e.id, { pinned: !e.pinned }), [patch]);
  const toggleFavorite = useCallback(
    (e: HistoryEntry) => patch(e.id, { favorite: !e.favorite }),
    [patch],
  );

  return { entries, loading, refresh, patch, remove, removeMany, clear, togglePin, toggleFavorite };
}
