import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckSquare, Copy, LayoutGrid, Search, Square, X } from 'lucide-react';
import { clsx } from 'clsx';
import type { CopyFormatId, LinkFilterId, LinkRecord } from '@/types';
import { LinkRow } from '@/components/LinkRow';
import { VirtualList } from '@/components/ui/VirtualList';
import { Empty } from '@/components/ui/Empty';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { FILTERS, applyFilter, filterCounts } from '@/lib/links/filters';
import { getFormat } from '@/lib/copy/formats';
import { normalizeText, pluralize } from '@/lib/utils/strings';

interface Props {
  links: LinkRecord[];
  showFavicons: boolean;
  defaultFormat: CopyFormatId;
  onCopy: (items: LinkRecord[], formatId?: CopyFormatId) => void;
  onMore: (items: LinkRecord[], imageContext: boolean) => void;
  onInspect: (link: LinkRecord) => void;
}

export function LinksTab({ links, showFavicons, defaultFormat, onCopy, onMore, onInspect }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<LinkFilterId>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const counts = useMemo(() => filterCounts(links), [links]);

  const filtered = useMemo(() => {
    const base = applyFilter(links, filter);
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (l) =>
        normalizeText(l.text).toLowerCase().includes(q) ||
        l.url.toLowerCase().includes(q) ||
        l.domain.toLowerCase().includes(q),
    );
  }, [links, filter, query]);

  const selectedItems = useMemo(() => filtered.filter((l) => selected.has(l.id)), [filtered, selected]);
  const allSelected = filtered.length > 0 && selectedItems.length === filtered.length;

  const toggle = (link: LinkRecord) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(link.id) ? next.delete(link.id) : next.add(link.id);
      return next;
    });

  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(filtered.map((l) => l.id)));

  const availableFilters = FILTERS.filter((f) => f.id === 'all' || counts[f.id] > 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Search + select-all */}
      <div className="flex items-center gap-2 px-3 pb-2">
        <div className="relative flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search links…"
            className="input py-2 pl-9 text-[13px]"
          />
        </div>
        <button
          onClick={toggleAll}
          title={allSelected ? 'Deselect all' : 'Select all'}
          className="btn-soft shrink-0 px-2.5 py-2"
        >
          {allSelected ? <CheckSquare size={16} /> : <Square size={16} />}
        </button>
      </div>

      {/* Filter chips */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-3 pb-2">
        {availableFilters.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={clsx('chip shrink-0 transition', filter === f.id && 'chip-active')}
          >
            <DynamicIcon name={f.icon} size={12} />
            {f.label}
            <span className="opacity-60">{counts[f.id]}</span>
          </button>
        ))}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <Empty
          icon={query ? 'SearchX' : 'Link2Off'}
          title={query ? 'No matching links' : 'No links here'}
          description={
            query ? 'Try a different search or filter.' : 'This page has no links of that type.'
          }
        />
      ) : (
        <VirtualList
          items={filtered}
          itemHeight={52}
          className="min-h-0 flex-1 overflow-y-auto px-2"
          getKey={(l) => l.id}
          render={(link) => (
            <LinkRow
              link={link}
              showFavicons={showFavicons}
              selectable
              selected={selected.has(link.id)}
              onToggleSelect={toggle}
              onCopy={(l) => onCopy([l])}
              onInspect={onInspect}
              onMore={(l, _t) => onMore([l], l.kind === 'image')}
            />
          )}
        />
      )}

      {/* Footer action bar */}
      <div className="border-t border-slate-200/70 bg-surface-light/80 p-3 backdrop-blur-xl dark:border-white/10 dark:bg-surface-dark/80">
        <AnimatePresence mode="wait" initial={false}>
          {selectedItems.length > 0 ? (
            <motion.div
              key="bulk"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="flex items-center gap-2"
            >
              <span className="chip">
                {pluralize(selectedItems.length, 'selected', 'selected')}
                <button onClick={() => setSelected(new Set())} aria-label="Clear selection" className="ml-0.5">
                  <X size={12} />
                </button>
              </span>
              <button onClick={() => onCopy(selectedItems)} className="btn-primary flex-1 py-2 text-[13px]">
                <Copy size={15} /> Copy {getFormat(defaultFormat).label}
              </button>
              <button onClick={() => onMore(selectedItems, false)} className="btn-soft py-2" aria-label="Choose format">
                <LayoutGrid size={15} />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="all"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="flex items-center gap-2"
            >
              <button
                onClick={() => onCopy(filtered)}
                disabled={filtered.length === 0}
                className="btn-primary flex-1 py-2 text-[13px]"
              >
                <Copy size={15} /> Copy all {filtered.length ? `(${filtered.length})` : ''} · {getFormat(defaultFormat).label}
              </button>
              <button
                onClick={() => onMore(filtered, false)}
                disabled={filtered.length === 0}
                className="btn-soft py-2"
                aria-label="Choose format"
              >
                <LayoutGrid size={15} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
