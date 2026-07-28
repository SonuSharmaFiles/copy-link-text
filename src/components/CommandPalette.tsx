import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Fuse from 'fuse.js';
import { CornerDownLeft, Search } from 'lucide-react';
import { clsx } from 'clsx';
import { DynamicIcon } from './ui/DynamicIcon';

export interface Command {
  id: string;
  title: string;
  subtitle?: string;
  icon: string;
  group: string;
  keywords?: string;
  run: () => void;
}

interface Props {
  open: boolean;
  onClose: () => void;
  commands: Command[];
  placeholder?: string;
}

/** A Raycast-style command palette with fuzzy search and keyboard navigation. */
export function CommandPalette({ open, onClose, commands, placeholder = 'Search formats, links & actions…' }: Props) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const fuse = useMemo(
    () =>
      new Fuse(commands, {
        keys: ['title', 'subtitle', 'keywords', 'group'],
        threshold: 0.4,
        ignoreLocation: true,
      }),
    [commands],
  );

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return commands.slice(0, 40);
    return fuse.search(q).slice(0, 40).map((r) => r.item);
  }, [query, fuse, commands]);

  const groups = useMemo(() => {
    const map = new Map<string, Command[]>();
    for (const cmd of results) {
      const list = map.get(cmd.group) ?? [];
      list.push(cmd);
      map.set(cmd.group, list);
    }
    // Flatten with group headers, tracking each command's global index.
    const flat: { header?: string; cmd?: Command; index: number }[] = [];
    let index = 0;
    for (const [group, list] of map) {
      flat.push({ header: group, index: -1 });
      for (const cmd of list) flat.push({ cmd, index: index++ });
    }
    return flat;
  }, [results]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((a) => Math.min(a + 1, results.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((a) => Math.max(a - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const cmd = results[active];
        if (cmd) {
          cmd.run();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, results, active, onClose]);

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-start justify-center pt-[10vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="glass-strong relative z-10 flex max-h-[70vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl shadow-glass-lg"
            initial={{ y: -12, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -8, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            <div className="flex items-center gap-2.5 border-b border-slate-200/70 px-4 py-3 dark:border-white/10">
              <Search size={17} className="text-slate-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
              <kbd className="kbd">esc</kbd>
            </div>

            <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto p-2">
              {groups.map((row, i) =>
                row.header != null ? (
                  <p key={`h-${i}`} className="label px-3 pb-1 pt-2">
                    {row.header}
                  </p>
                ) : (
                  <button
                    key={row.cmd!.id}
                    data-active={row.index === active}
                    onMouseMove={() => setActive(row.index)}
                    onClick={() => {
                      row.cmd!.run();
                      onClose();
                    }}
                    className={clsx(
                      'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition',
                      row.index === active ? 'bg-brand-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-white/5',
                    )}
                  >
                    <DynamicIcon
                      name={row.cmd!.icon}
                      size={16}
                      className={clsx('shrink-0', row.index === active ? 'text-white' : 'text-slate-400')}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{row.cmd!.title}</span>
                      {row.cmd!.subtitle && (
                        <span
                          className={clsx(
                            'block truncate text-[11px]',
                            row.index === active ? 'text-white/70' : 'text-slate-400',
                          )}
                        >
                          {row.cmd!.subtitle}
                        </span>
                      )}
                    </span>
                    {row.index === active && <CornerDownLeft size={14} className="shrink-0 text-white/80" />}
                  </button>
                ),
              )}
              {results.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-slate-400">No results for “{query}”.</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
