import type { UrlParts } from '@/types';

/**
 * A compact list of multi-label public suffixes so we can derive a registrable
 * domain (example.co.uk → example.co.uk, not co.uk) without shipping the full
 * Public Suffix List. Covers the long tail of common ccTLD second levels.
 */
const MULTI_TLDS = new Set([
  'co.uk', 'org.uk', 'me.uk', 'ac.uk', 'gov.uk', 'ltd.uk', 'plc.uk', 'net.uk', 'sch.uk',
  'com.au', 'net.au', 'org.au', 'edu.au', 'gov.au', 'id.au',
  'co.nz', 'net.nz', 'org.nz', 'govt.nz', 'ac.nz',
  'com.br', 'net.br', 'org.br', 'gov.br',
  'co.jp', 'or.jp', 'ne.jp', 'ac.jp', 'go.jp',
  'com.cn', 'net.cn', 'org.cn', 'gov.cn', 'edu.cn',
  'co.in', 'net.in', 'org.in', 'gov.in', 'ac.in', 'firm.in',
  'com.mx', 'com.ar', 'com.tr', 'com.sg', 'com.hk', 'com.tw', 'com.my', 'com.pk',
  'co.za', 'org.za', 'co.kr', 'or.kr',
  'com.ua', 'com.pl', 'com.ph', 'com.vn', 'com.co', 'com.sa', 'com.eg',
]);

const IP_RE = /^(\d{1,3}\.){3}\d{1,3}$/;

/** Parse a URL into its constituent parts, tolerating mailto:/tel:/relative. */
export function parseUrl(input: string, base?: string): UrlParts {
  const empty = blankParts(input);
  if (!input) return empty;

  let u: URL;
  try {
    u = base ? new URL(input, base) : new URL(input);
  } catch {
    // Retry as an https URL for bare hostnames like "example.com/foo".
    try {
      u = new URL(`https://${input}`);
    } catch {
      return empty;
    }
  }

  const hostname = u.hostname;
  const params = [...u.searchParams.entries()].map(([key, value]) => ({ key, value }));

  return {
    href: u.href,
    protocol: u.protocol.replace(/:$/, ''),
    username: u.username,
    password: u.password,
    hostname,
    port: u.port,
    origin: u.origin === 'null' ? '' : u.origin,
    domain: registrableDomain(hostname),
    subdomain: subdomainOf(hostname),
    path: u.pathname,
    query: u.search.replace(/^\?/, ''),
    hash: u.hash.replace(/^#/, ''),
    params,
    length: u.href.length,
    isSecure: u.protocol === 'https:',
    isIp: IP_RE.test(hostname),
    valid: true,
  };
}

function blankParts(href: string): UrlParts {
  return {
    href,
    protocol: '',
    username: '',
    password: '',
    hostname: '',
    port: '',
    origin: '',
    domain: '',
    subdomain: '',
    path: '',
    query: '',
    hash: '',
    params: [],
    length: href.length,
    isSecure: false,
    isIp: false,
    valid: false,
  };
}

/** The registrable domain (eTLD+1) of a hostname. */
export function registrableDomain(hostname: string): string {
  if (!hostname || IP_RE.test(hostname) || hostname === 'localhost') return hostname;
  const parts = hostname.split('.');
  if (parts.length <= 2) return hostname;
  const lastTwo = parts.slice(-2).join('.');
  if (MULTI_TLDS.has(lastTwo)) return parts.slice(-3).join('.');
  return lastTwo;
}

function subdomainOf(hostname: string): string {
  const domain = registrableDomain(hostname);
  if (hostname === domain) return '';
  return hostname.slice(0, hostname.length - domain.length - 1);
}

/** A clean host for display: registrable domain without a leading www. */
export function displayHost(url: string): string {
  const { hostname, domain } = parseUrl(url);
  const host = domain || hostname;
  return host.replace(/^www\./, '');
}

export function hostnameOf(url: string): string {
  return parseUrl(url).hostname;
}

/** Compare two URLs for same-origin/site membership (internal vs external). */
export function isSameSite(a: string, b: string): boolean {
  const da = parseUrl(a).domain;
  const db = parseUrl(b).domain;
  return !!da && da === db;
}

/** Extract a filename from a URL path, decoded, or '' when there isn't one. */
export function filenameFromUrl(url: string): string {
  const { path } = parseUrl(url);
  const last = path.split('/').filter(Boolean).pop() ?? '';
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

/** Lower-case file extension (without dot) inferred from a URL, or ''. */
export function extensionOf(url: string): string {
  const name = filenameFromUrl(url);
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return '';
  return name.slice(dot + 1).toLowerCase();
}
