import { useCallback, useEffect, useState } from 'react';
import type { ScanOptions, ScanResult } from '@/types';
import { scanActiveTab } from '@/lib/links/scan';

interface State {
  result: ScanResult | null;
  loading: boolean;
  error: boolean;
}

/** Scan the active tab for links, with a manual rescan trigger. */
export function usePageLinks(options?: Partial<ScanOptions>) {
  const [state, setState] = useState<State>({ result: null, loading: true, error: false });

  const scan = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: false }));
    try {
      const result = await scanActiveTab(options);
      setState({ result, loading: false, error: false });
    } catch {
      setState({ result: null, loading: false, error: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(options ?? {})]);

  useEffect(() => {
    scan();
  }, [scan]);

  return { ...state, rescan: scan };
}
