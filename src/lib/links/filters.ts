import type { LinkFilterId, LinkRecord } from '@/types';
import { fileTypeOf } from './fileTypes';

export interface FilterDef {
  id: LinkFilterId;
  label: string;
  icon: string;
  match: (link: LinkRecord) => boolean;
}

export const FILTERS: FilterDef[] = [
  { id: 'all', label: 'All', icon: 'Link2', match: () => true },
  {
    id: 'internal',
    label: 'Internal',
    icon: 'House',
    match: (l) => (l.kind === 'link' || l.kind === 'file' || l.kind === 'image') && !l.isExternal,
  },
  {
    id: 'external',
    label: 'External',
    icon: 'ExternalLink',
    match: (l) => (l.kind === 'link' || l.kind === 'file' || l.kind === 'image') && l.isExternal,
  },
  { id: 'image', label: 'Images', icon: 'Image', match: (l) => l.kind === 'image' },
  {
    id: 'video',
    label: 'Videos',
    icon: 'Video',
    match: (l) => (l.ext ? fileTypeOf(l.ext)?.category === 'video' : false),
  },
  { id: 'file', label: 'Files', icon: 'FileDown', match: (l) => l.kind === 'file' },
  { id: 'pdf', label: 'PDFs', icon: 'FileText', match: (l) => l.ext === 'pdf' },
  { id: 'download', label: 'Downloads', icon: 'Download', match: (l) => l.isDownload },
  { id: 'email', label: 'Emails', icon: 'Mail', match: (l) => l.kind === 'email' },
  { id: 'phone', label: 'Phones', icon: 'Phone', match: (l) => l.kind === 'phone' },
];

export const FILTERS_BY_ID = Object.fromEntries(FILTERS.map((f) => [f.id, f])) as Record<
  LinkFilterId,
  FilterDef
>;

export function applyFilter(links: LinkRecord[], id: LinkFilterId): LinkRecord[] {
  const def = FILTERS_BY_ID[id] ?? FILTERS_BY_ID.all;
  return links.filter(def.match);
}

/** Count how many links match each filter — drives the filter chips' badges. */
export function filterCounts(links: LinkRecord[]): Record<LinkFilterId, number> {
  const counts = {} as Record<LinkFilterId, number>;
  for (const f of FILTERS) counts[f.id] = 0;
  for (const link of links) {
    for (const f of FILTERS) if (f.match(link)) counts[f.id] += 1;
  }
  return counts;
}
