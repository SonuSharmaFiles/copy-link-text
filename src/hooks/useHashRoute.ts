import { useCallback, useEffect, useState } from 'react';

export interface HashRoute {
  view: string;
  params: URLSearchParams;
}

function parse(): HashRoute {
  const raw = window.location.hash.replace(/^#/, '');
  const [view, query = ''] = raw.split('?');
  return { view: view || 'dashboard', params: new URLSearchParams(query) };
}

/** Minimal hash router for the full-page Library (view + query params). */
export function useHashRoute() {
  const [route, setRoute] = useState<HashRoute>(parse);

  useEffect(() => {
    const onChange = () => setRoute(parse());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((view: string, params: Record<string, string> = {}) => {
    const search = new URLSearchParams(params).toString();
    window.location.hash = `${view}${search ? `?${search}` : ''}`;
  }, []);

  return { route, navigate };
}
