import { memo } from 'react';
import { clsx } from 'clsx';
import { Copy, Info, MoreHorizontal } from 'lucide-react';
import type { LinkRecord } from '@/types';
import { DynamicIcon } from './ui/DynamicIcon';
import { Favicon } from './ui/Favicon';
import { KIND_META } from '@/lib/links/kindMeta';
import { normalizeText, truncateMiddle } from '@/lib/utils/strings';

interface Props {
  link: LinkRecord;
  showFavicons?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (link: LinkRecord) => void;
  onCopy?: (link: LinkRecord) => void;
  onInspect?: (link: LinkRecord) => void;
  onMore?: (link: LinkRecord, target: HTMLElement) => void;
}

/** A single scanned link with its icon, text, destination and quick actions. */
export const LinkRow = memo(function LinkRow({
  link,
  showFavicons = true,
  selectable,
  selected,
  onToggleSelect,
  onCopy,
  onInspect,
  onMore,
}: Props) {
  const meta = KIND_META[link.kind];
  const primary = normalizeText(link.text) || link.address || link.filename || link.url;
  const secondary =
    link.kind === 'email' || link.kind === 'phone'
      ? link.url
      : truncateMiddle(link.url.replace(/^https?:\/\//, ''), 54);

  return (
    <div
      className={clsx(
        'group flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors',
        selected ? 'bg-brand-50 dark:bg-brand-500/10' : 'hover:bg-slate-100/80 dark:hover:bg-white/5',
      )}
    >
      {selectable && (
        <input
          type="checkbox"
          checked={!!selected}
          onChange={() => onToggleSelect?.(link)}
          aria-label={`Select ${primary}`}
          className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-brand-600 focus:ring-brand-500 dark:border-white/20 dark:bg-transparent"
        />
      )}

      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/5">
        {showFavicons && link.kind !== 'email' && link.kind !== 'phone' ? (
          <Favicon url={link.kind === 'image' ? undefined : link.favIconUrl} host={link.domain} size={16} />
        ) : (
          <DynamicIcon name={meta.icon} size={15} className={meta.className} />
        )}
      </span>

      <button
        type="button"
        onClick={() => onInspect?.(link)}
        className="min-w-0 flex-1 text-left"
        title={link.url}
      >
        <p className="truncate text-[13px] font-medium text-slate-800 dark:text-slate-100">{primary}</p>
        <p className="flex items-center gap-1 truncate text-[11px] text-slate-400 dark:text-slate-500">
          {link.isExternal && link.kind === 'link' && (
            <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-amber" title="External link" />
          )}
          <span className="truncate">{secondary}</span>
        </p>
      </button>

      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        {onInspect && (
          <button
            onClick={() => onInspect(link)}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-brand-600 hover:shadow-sm dark:hover:bg-white/10"
            aria-label="Inspect link"
          >
            <Info size={15} />
          </button>
        )}
        {onMore && (
          <button
            onClick={(e) => onMore(link, e.currentTarget)}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-brand-600 hover:shadow-sm dark:hover:bg-white/10"
            aria-label="More formats"
          >
            <MoreHorizontal size={15} />
          </button>
        )}
        {onCopy && (
          <button
            onClick={() => onCopy(link)}
            className="rounded-lg bg-brand-600 p-1.5 text-white transition hover:bg-brand-700"
            aria-label="Copy link"
          >
            <Copy size={15} />
          </button>
        )}
      </div>
    </div>
  );
});
