import { useMemo, useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { clsx } from 'clsx';
import type { CopyFormatId } from '@/types';
import { DynamicIcon } from './ui/DynamicIcon';
import { FORMAT_DEFS, formatsByCategory, getFormat } from '@/lib/copy/formats';

/* ------------------------------------------------------------------ *
 * Inline grid of favorite formats
 * ------------------------------------------------------------------ */

interface GridProps {
  favorites: CopyFormatId[];
  onPick: (id: CopyFormatId) => void;
  onMore: () => void;
  defaultFormat?: CopyFormatId;
}

export function FormatGrid({ favorites, onPick, onMore, defaultFormat }: GridProps) {
  const ids = favorites.length ? favorites : (['link-text', 'url', 'markdown', 'rich-text'] as CopyFormatId[]);
  return (
    <div className="grid grid-cols-2 gap-2">
      {ids.slice(0, 4).map((id) => {
        const f = getFormat(id);
        const isDefault = id === defaultFormat;
        return (
          <button
            key={id}
            onClick={() => onPick(id)}
            className={clsx(
              'group flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.98]',
              isDefault
                ? 'border-brand-300 bg-brand-50 dark:border-brand-500/40 dark:bg-brand-500/10'
                : 'border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50/60 dark:border-white/10 dark:bg-white/5 dark:hover:border-brand-500/40 dark:hover:bg-brand-500/10',
            )}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-300">
              <DynamicIcon name={f.icon} size={16} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold text-slate-800 dark:text-slate-100">
                {f.label}
              </span>
              <span className="block truncate text-[11px] text-slate-400 dark:text-slate-500">
                {f.description}
              </span>
            </span>
          </button>
        );
      })}
      <button
        onClick={onMore}
        className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-2 text-xs font-medium text-slate-500 transition hover:border-brand-400 hover:text-brand-600 dark:border-white/15 dark:text-slate-400"
      >
        <DynamicIcon name="LayoutGrid" size={14} />
        All {FORMAT_DEFS.length} formats
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Searchable modal of every format
 * ------------------------------------------------------------------ */

interface MenuProps {
  open: boolean;
  onClose: () => void;
  onPick: (id: CopyFormatId) => void;
  title?: string;
  imageContext?: boolean;
}

export function FormatMenu({ open, onClose, onPick, title = 'Choose a format', imageContext = false }: MenuProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return formatsByCategory(imageContext)
      .map((g) => ({
        ...g,
        formats: g.formats.filter(
          (f) => !q || f.label.toLowerCase().includes(q) || f.description.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.formats.length > 0);
  }, [query, imageContext]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="glass-strong relative z-10 flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl shadow-glass-lg sm:rounded-3xl"
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            <div className="flex items-center gap-2 border-b border-slate-200/70 px-4 py-3 dark:border-white/10">
              <Search size={16} className="text-slate-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={title}
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
              <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {groups.map((g) => (
                <div key={g.category} className="mb-1">
                  <p className="label px-3 py-1.5">{g.label}</p>
                  {g.formats.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => {
                        onPick(f.id);
                        onClose();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-brand-50 dark:hover:bg-brand-500/10"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
                        <DynamicIcon name={f.icon} size={15} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-slate-800 dark:text-slate-100">
                          {f.label}
                        </span>
                        <span className="block truncate text-[11px] text-slate-400 dark:text-slate-500">
                          {f.description}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              ))}
              {groups.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-slate-400">No formats match “{query}”.</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
