import { useCallback, useEffect, useState } from 'react';
import type { Settings } from '@/types';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, subscribeSettings } from '@/lib/settings';

/** Live settings with an updater that persists and broadcasts changes. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    loadSettings().then((s) => {
      if (alive) {
        setSettings(s);
        setLoading(false);
      }
    });
    const unsub = subscribeSettings(() => {
      loadSettings().then((s) => alive && setSettings(s));
    });
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const update = useCallback(async (patch: Partial<Settings>) => {
    const next = await saveSettings(patch);
    setSettings(next);
    return next;
  }, []);

  return { settings, update, loading };
}
