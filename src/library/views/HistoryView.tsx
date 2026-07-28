import { useEffect, useMemo, useState } from 'react';
import Fuse from 'fuse.js';
import { Copy, MoreHorizontal, Pin, Search, Star, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import type { CopyFormatId, Folder, HistoryEntry, LinkKind, LinkRecord } from '@/types';
import { ViewHeader, Menu, type MenuItemDef } from '../components/common';
import { listFolders } from '@/lib/db/database';
import { Empty } from '@/components/ui/Empty';
import { Favicon } from '@/components/ui/Favicon';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { Segmented } from '@/components/ui/Segmented';
import { FormatMenu } from '@/components/FormatPicker';
import { LinkInspectorModal } from '@/components/LinkInspector';
import { useHistory } from '@/hooks/useHistory';
import { useCopy } from '@/hooks/useCopy';
import { historyToRecord } from '@/lib/links/history';
import { getFormat } from '@/lib/copy/formats';
import { exportLinks, type ExportFormat } from '@/lib/export/exporters';
import { exportPdf } from '@/lib/export/pdf';
import { KIND_META } from '@/lib/links/kindMeta';
import { dayLabel, relativeTime } from '@/lib/utils/datetime';
import { normalizeText, pluralize, truncateMiddle } from '@/lib/utils/strings';

type KindFilter = 'all' | LinkKind;

const EXPORT_ITEMS = (run: (fmt: ExportFormat | 'pdf') => void): MenuItemDef[] => [
  { label: 'Text (.txt)', icon: 'FileText', onClick: () => run('txt') },
  { label: 'CSV (.csv)', icon: 'Table', onClick: () => run('csv') },
  { label: 'JSON (.json)', icon: 'Braces', onClick: () => run('json') },
  { label: 'Markdown (.md)', icon: 'Hash', onClick: () => run('markdown') },
  { label: 'HTML (.html)', icon: 'Code', onClick: () => run('html') },
  { label: 'PDF (print)', icon: 'Printer', onClick: () => run('pdf') },
];

export function HistoryView() {
  const { entries, loading, remove, removeMany, clear, togglePin, toggleFavorite, patch } = useHistory();
  const { copy } = useCopy();

  const [folders, setFolders] = useState<Folder[]>([]);
  useEffect(() => {
    listFolders().then(setFolders);
  }, []);

  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<KindFilter>('all');
  const [onlyFav, setOnlyFav] = useState(false);
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [formatTarget, setFormatTarget] = useState<LinkRecord[] | null>(null);
  const [inspecting, setInspecting] = useState<LinkRecord | null>(null);

  const fuse = useMemo(
    () => new Fuse(entries, { keys: ['text', 'url', 'host', 'tags'], threshold: 0.4, ignoreLocation: true }),
    [entries],
  );

  const filtered = useMemo(() => {
    let list = query.trim() ? fuse.search(query).map((r) => r.item) : entries;
    if (kind !== 'all') list = list.filter((e) => e.kind === kind);
    if (onlyFav) list = list.filter((e) => e.favorite);
    if (onlyPinned) list = list.filter((e) => e.pinned);
    return list;
  }, [entries, fuse, query, kind, onlyFav, onlyPinned]);

  const groups = useMemo(() => {
    const map = new Map<string, HistoryEntry[]>();
    for (const e of filtered) {
      const key = dayLabel(e.createdAt);
      (map.get(key) ?? map.set(key, []).get(key)!).push(e);
    }
    return [...map.entries()];
  }, [filtered]);

  const selectedEntries = filtered.filter((e) => selected.has(e.id));
  const records = (list: HistoryEntry[]) => list.map(historyToRecord);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const onMoveToFolder = async (ids: string[], folderId?: string) => {
    await Promise.all(ids.map((id) => patch(id, { folderId })));
    setSelected(new Set());
  };

  const runExport = (list: HistoryEntry[]) => (fmt: ExportFormat | 'pdf') => {
    const recs = records(list);
    if (fmt === 'pdf') exportPdf(recs, { title: 'Copy Link Text History' });
    else exportLinks(recs, fmt, { title: 'Copy Link Text History' });
  };

  const availableKinds: { value: KindFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'link', label: 'Links' },
    { value: 'image', label: 'Images' },
    { value: 'file', label: 'Files' },
    { value: 'email', label: 'Email' },
    { value: 'phone', label: 'Phone' },
  ];

  return (
    <div>
      <ViewHeader
        title="Link History"
        description="Everything you've copied, searchable and organized"
        icon="History"
        actions={
          entries.length > 0 && (
            <>
              <Menu
                trigger={<span className="btn-soft px-3 py-2 text-xs"><DynamicIcon name="Download" size={14} /> Export all</span>}
                items={EXPORT_ITEMS(runExport(filtered))}
              />
              <button onClick={() => clear(true)} className="btn-soft px-3 py-2 text-xs text-rose">
                <Trash2 size={14} /> Clear
              </button>
            </>
          )
        }
      />

      {/* Toolbar */}
      <div className="mb-4 space-y-3">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search text, URL, domain or tag…" className="input pl-10" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<KindFilter> size="sm" layoutId="hist-kind" options={availableKinds} value={kind} onChange={setKind} />
          <button onClick={() => setOnlyFav((v) => !v)} className={clsx('chip', onlyFav && 'chip-active')}>
            <Star size={12} /> Favorites
          </button>
          <button onClick={() => setOnlyPinned((v) => !v)} className={clsx('chip', onlyPinned && 'chip-active')}>
            <Pin size={12} /> Pinned
          </button>
        </div>
      </div>

      {/* Bulk bar */}
      {selectedEntries.length > 0 && (
        <div className="glass sticky top-2 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl px-3 py-2">
          <span className="chip chip-active">{pluralize(selectedEntries.length, 'selected', 'selected')}</span>
          <button onClick={() => setFormatTarget(records(selectedEntries))} className="btn-soft px-2.5 py-1.5 text-xs">
            <Copy size={13} /> Copy as…
          </button>
          <Menu
            align="left"
            trigger={<span className="btn-soft px-2.5 py-1.5 text-xs"><DynamicIcon name="Download" size={13} /> Export</span>}
            items={EXPORT_ITEMS(runExport(selectedEntries))}
          />
          {folders.length > 0 && (
            <Menu
              align="left"
              trigger={<span className="btn-soft px-2.5 py-1.5 text-xs"><DynamicIcon name="FolderInput" size={13} /> Move</span>}
              items={[
                { label: 'No folder', icon: 'FolderMinus', onClick: () => onMoveToFolder([...selected], undefined) },
                ...folders.map((f) => ({ label: f.name, icon: 'Folder', onClick: () => onMoveToFolder([...selected], f.id) })),
              ]}
            />
          )}
          <button
            onClick={async () => {
              await removeMany([...selected]);
              setSelected(new Set());
            }}
            className="btn-soft px-2.5 py-1.5 text-xs text-rose"
          >
            <Trash2 size={13} /> Delete
          </button>
          <button onClick={() => setSelected(new Set())} className="btn-ghost ml-auto px-2.5 py-1.5 text-xs">
            Clear
          </button>
        </div>
      )}

      {/* List */}
      {loading ? null : filtered.length === 0 ? (
        <Empty
          icon={entries.length ? 'SearchX' : 'Clipboard'}
          title={entries.length ? 'No matches' : 'Nothing copied yet'}
          description={entries.length ? 'Adjust your search or filters.' : 'Copies from the popup, menus and shortcuts show up here.'}
        />
      ) : (
        <div className="space-y-5">
          {groups.map(([day, list]) => (
            <div key={day}>
              <p className="label mb-1.5 px-1">{day}</p>
              <div className="card divide-y divide-slate-100 dark:divide-white/5">
                {list.map((entry) => (
                  <HistoryRow
                    key={entry.id}
                    entry={entry}
                    selected={selected.has(entry.id)}
                    onToggle={() => toggle(entry.id)}
                    onCopy={() => copy([historyToRecord(entry)], entry.format, { source: 'library' })}
                    onInspect={() => setInspecting(historyToRecord(entry))}
                    onPin={() => togglePin(entry)}
                    onFavorite={() => toggleFavorite(entry)}
                    onDelete={() => remove(entry.id)}
                    onCopyAs={() => setFormatTarget([historyToRecord(entry)])}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <FormatMenu
        open={!!formatTarget}
        onClose={() => setFormatTarget(null)}
        onPick={(id: CopyFormatId) => formatTarget && copy(formatTarget, id, { source: 'library' })}
      />
      {inspecting && (
        <LinkInspectorModal
          open={!!inspecting}
          onClose={() => setInspecting(null)}
          link={inspecting}
          onCopyFormat={(id) => copy([inspecting], id, { source: 'library' })}
        />
      )}
    </div>
  );
}

function HistoryRow({
  entry,
  selected,
  onToggle,
  onCopy,
  onInspect,
  onPin,
  onFavorite,
  onDelete,
  onCopyAs,
}: {
  entry: HistoryEntry;
  selected: boolean;
  onToggle: () => void;
  onCopy: () => void;
  onInspect: () => void;
  onPin: () => void;
  onFavorite: () => void;
  onDelete: () => void;
  onCopyAs: () => void;
}) {
  const meta = KIND_META[entry.kind];
  const primary = normalizeText(entry.text) || entry.url;

  return (
    <div className={clsx('group flex items-center gap-3 px-3 py-2.5 transition-colors', selected && 'bg-brand-50 dark:bg-brand-500/10')}>
      <input
        type="checkbox"
        checked={selected}
        onChange={onToggle}
        aria-label={`Select ${primary}`}
        className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-brand-600 focus:ring-brand-500 dark:border-white/20 dark:bg-transparent"
      />
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/5">
        {entry.kind === 'email' || entry.kind === 'phone' ? (
          <DynamicIcon name={meta.icon} size={15} className={meta.className} />
        ) : (
          <Favicon url={entry.favIconUrl} host={entry.host} size={16} />
        )}
      </span>

      <button onClick={onInspect} className="min-w-0 flex-1 text-left" title={entry.url}>
        <p className="truncate text-[13px] font-medium text-slate-800 dark:text-slate-100">{primary}</p>
        <p className="truncate text-[11px] text-slate-400">
          {entry.host || truncateMiddle(entry.url, 40)} · {getFormat(entry.format).label} · {relativeTime(entry.createdAt)}
        </p>
      </button>

      <div className="flex shrink-0 items-center gap-0.5">
        <button
          onClick={onFavorite}
          className={clsx('rounded-lg p-1.5 transition hover:bg-slate-100 dark:hover:bg-white/10', entry.favorite ? 'text-amber' : 'text-slate-300 opacity-0 group-hover:opacity-100')}
          aria-label="Favorite"
        >
          <Star size={15} fill={entry.favorite ? 'currentColor' : 'none'} />
        </button>
        <button
          onClick={onPin}
          className={clsx('rounded-lg p-1.5 transition hover:bg-slate-100 dark:hover:bg-white/10', entry.pinned ? 'text-brand-500' : 'text-slate-300 opacity-0 group-hover:opacity-100')}
          aria-label="Pin"
        >
          <Pin size={15} fill={entry.pinned ? 'currentColor' : 'none'} />
        </button>
        <button onClick={onCopy} className="rounded-lg bg-brand-600 p-1.5 text-white transition hover:bg-brand-700" aria-label="Copy">
          <Copy size={15} />
        </button>
        <Menu
          trigger={<span className="inline-flex rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-white/10"><MoreHorizontal size={15} /></span>}
          items={[
            { label: 'Inspect', icon: 'Info', onClick: onInspect },
            { label: 'Copy as…', icon: 'LayoutGrid', onClick: onCopyAs },
            { label: 'Delete', icon: 'Trash2', onClick: onDelete, danger: true },
          ]}
        />
      </div>
    </div>
  );
}
