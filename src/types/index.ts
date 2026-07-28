/**
 * Shared domain types for Copy Link Text.
 *
 * This module is runtime-dependency-free so it can be imported from every
 * context: the service worker, the injected page scanner, and all React
 * surfaces.
 */

/* ------------------------------------------------------------------ *
 * Links
 * ------------------------------------------------------------------ */

/** The nature of a scanned link. */
export type LinkKind = 'link' | 'image' | 'email' | 'phone' | 'file';

/**
 * A single addressable thing that can be copied. `text` is the star of this
 * extension — the visible anchor text of a link. Optional fields let image and
 * media formats render richer output without special-casing the call site.
 */
export interface LinkItem {
  url: string;
  text: string;
  title?: string;
  favIconUrl?: string;
  kind?: LinkKind;
  alt?: string;
  filename?: string;
  width?: number;
  height?: number;
}

/** A fully-scanned link with every attribute the Inspector can surface. */
export interface LinkRecord extends LinkItem {
  id: string;
  kind: LinkKind;
  hostname: string;
  domain: string;
  protocol: string;
  isExternal: boolean;
  isDownload: boolean;
  rel?: string;
  target?: string;
  download?: string;
  type?: string;
  /** Bare email address / phone number, without the mailto:/tel: scheme. */
  address?: string;
  ariaLabel?: string;
  /** File extension when the link points at a downloadable resource. */
  ext?: string;
}

/** The result of scanning a page for links. */
export interface ScanResult {
  pageUrl: string;
  pageTitle: string;
  favIconUrl?: string;
  links: LinkRecord[];
  scannedAt: number;
}

/** Options controlling which links a page scan collects. */
export interface ScanOptions {
  includeImages: boolean;
  includeEmails: boolean;
  includePhones: boolean;
  includeEmpty: boolean;
  dedupe: boolean;
  onlyVisible: boolean;
}

/* ------------------------------------------------------------------ *
 * Copy formats
 * ------------------------------------------------------------------ */

/** Stable identifiers for every supported copy format. */
export type CopyFormatId =
  // text
  | 'link-text'
  | 'url'
  | 'text-url'
  | 'title'
  | 'plain'
  // parts
  | 'domain'
  | 'hostname'
  | 'clean-url'
  | 'path'
  // markup
  | 'markdown'
  | 'html'
  | 'rich-text'
  | 'bbcode'
  | 'textile'
  | 'asciidoc'
  | 'org'
  | 'restructured'
  | 'latex'
  // wiki / tracker
  | 'mediawiki'
  | 'dokuwiki'
  | 'jira'
  // data
  | 'csv'
  | 'json'
  | 'yaml'
  | 'xml'
  // image
  | 'image-markdown'
  | 'image-html'
  | 'alt'
  | 'filename'
  // social
  | 'slack'
  | 'discord'
  | 'telegram'
  | 'whatsapp'
  | 'reddit'
  | 'linkedin'
  | 'twitter'
  | 'email';

export type FormatCategory =
  | 'text'
  | 'parts'
  | 'markup'
  | 'wiki'
  | 'data'
  | 'image'
  | 'social';

/** Result of rendering a format. `html` enables true rich-text clipboard. */
export interface CopyResult {
  text: string;
  html?: string;
}

/** Metadata + renderer for one copy format. */
export interface FormatDef {
  id: CopyFormatId;
  label: string;
  category: FormatCategory;
  description: string;
  /** lucide-react icon name, resolved lazily in the UI. */
  icon: string;
  /** True for formats that only make sense on image links. */
  imageOnly?: boolean;
  render: (items: LinkItem[]) => CopyResult;
}

/* ------------------------------------------------------------------ *
 * URL analysis & cleaning
 * ------------------------------------------------------------------ */

export interface UrlParts {
  href: string;
  protocol: string;
  username: string;
  password: string;
  hostname: string;
  port: string;
  origin: string;
  domain: string; // registrable domain, e.g. example.co.uk
  subdomain: string;
  path: string;
  query: string;
  hash: string;
  params: { key: string; value: string }[];
  length: number;
  isSecure: boolean;
  isIp: boolean;
  valid: boolean;
}

export interface CleanResult {
  cleaned: string;
  original: string;
  removed: { key: string; value: string; reason: string }[];
  changed: boolean;
}

/** A row in the Link Inspector — one attribute of a single link. */
export interface InspectorField {
  key: string;
  label: string;
  value: string;
  icon: string;
  copyable: boolean;
  mono?: boolean;
}

/* ------------------------------------------------------------------ *
 * Persistence: history, folders, templates
 * ------------------------------------------------------------------ */

export type CopySource = 'popup' | 'context-menu' | 'command' | 'library' | 'bulk';

export interface HistoryEntry {
  id: string;
  url: string;
  text: string;
  title: string;
  favIconUrl?: string;
  host: string;
  kind: LinkKind;
  format: CopyFormatId;
  source: CopySource;
  createdAt: number;
  note?: string;
  tags: string[];
  folderId?: string;
  pinned: boolean;
  favorite: boolean;
}

export interface Folder {
  id: string;
  name: string;
  parentId?: string;
  color: string;
  icon: string;
  createdAt: number;
  order: number;
}

/** A user-defined copy template using {{token}} placeholders. */
export interface Template {
  id: string;
  name: string;
  pattern: string;
  description?: string;
  builtin: boolean;
  createdAt: number;
}

/* ------------------------------------------------------------------ *
 * Settings
 * ------------------------------------------------------------------ */

export type ThemeMode = 'system' | 'light' | 'dark';

export type QrErrorLevel = 'L' | 'M' | 'Q' | 'H';

export interface QrStyle {
  fg: string;
  bg: string;
  size: number;
  margin: number;
  ecl: QrErrorLevel;
}

export interface Settings {
  theme: ThemeMode;
  defaultFormat: CopyFormatId;
  favoriteFormats: CopyFormatId[];
  defaultTemplateId: string;
  autoClean: boolean;
  notify: boolean;
  historyEnabled: boolean;
  historyLimit: number; // 0 = unlimited
  showFavicons: boolean;
  highContrast: boolean;
  scan: ScanOptions;
  qr: QrStyle;
}

/* ------------------------------------------------------------------ *
 * Filtering (Bulk tools)
 * ------------------------------------------------------------------ */

export type LinkFilterId =
  | 'all'
  | 'internal'
  | 'external'
  | 'image'
  | 'video'
  | 'email'
  | 'phone'
  | 'file'
  | 'pdf'
  | 'download';

/* ------------------------------------------------------------------ *
 * Statistics
 * ------------------------------------------------------------------ */

export interface Stats {
  copiedToday: number;
  copiedThisWeek: number;
  copiedTotal: number;
  historySize: number;
  topDomains: { host: string; count: number }[];
  topFormats: { format: CopyFormatId; count: number }[];
  topKinds: { kind: LinkKind; count: number }[];
}

/* ------------------------------------------------------------------ *
 * Messaging between UI surfaces and the service worker
 * ------------------------------------------------------------------ */

export type RuntimeMessage =
  | { type: 'scan-active-tab'; options?: Partial<ScanOptions> }
  | { type: 'get-active-tab' }
  | { type: 'copy-to-clipboard'; result: CopyResult }
  | { type: 'record-copy'; entry: Omit<HistoryEntry, 'id' | 'createdAt'> }
  | { type: 'open-library'; view?: string; params?: Record<string, string> };

/** Context describing the page a set of links was copied from. */
export interface PageContext {
  pageUrl: string;
  pageTitle: string;
  favIconUrl?: string;
}
