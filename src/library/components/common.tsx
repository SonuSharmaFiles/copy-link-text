import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { clsx } from 'clsx';
import { DynamicIcon } from '@/components/ui/DynamicIcon';

export interface MenuItemDef {
  label: string;
  icon?: string;
  onClick: () => void;
  danger?: boolean;
}

/** A small click-to-open dropdown menu anchored to its trigger. */
export function Menu({ trigger, items, align = 'right' }: { trigger: ReactNode; items: MenuItemDef[]; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className={clsx(
              'glass-strong absolute z-30 mt-1 min-w-[10rem] overflow-hidden rounded-xl p-1 shadow-glass-lg',
              align === 'right' ? 'right-0' : 'left-0',
            )}
          >
            {items.map((item) => (
              <button
                key={item.label}
                onClick={() => {
                  item.onClick();
                  setOpen(false);
                }}
                className={clsx(
                  'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition',
                  item.danger
                    ? 'text-rose hover:bg-rose/10'
                    : 'text-slate-700 hover:bg-brand-50 dark:text-slate-200 dark:hover:bg-brand-500/10',
                )}
              >
                {item.icon && <DynamicIcon name={item.icon} size={15} />}
                {item.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ViewHeader({
  title,
  description,
  icon,
  actions,
}: {
  title: string;
  description?: string;
  icon: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-300">
          <DynamicIcon name={icon} size={22} />
        </span>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          {description && <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatTile({
  icon,
  label,
  value,
  accent = 'text-brand-500',
}: {
  icon: string;
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={clsx('flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/5', accent)}>
        <DynamicIcon name={icon} size={20} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-lg font-bold text-slate-900 dark:text-white">{value}</p>
        <p className="truncate text-xs text-slate-400">{label}</p>
      </div>
    </div>
  );
}

/** A horizontal bar-chart row used across the Statistics view. */
export function BarRow({
  label,
  value,
  max,
  icon,
  hint,
}: {
  label: string;
  value: number;
  max: number;
  icon?: string;
  hint?: string;
}) {
  const pct = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-3 py-1.5">
      {icon && <DynamicIcon name={icon} size={15} className="shrink-0 text-slate-400" />}
      <span className="w-32 shrink-0 truncate text-[13px] text-slate-600 dark:text-slate-300" title={label}>
        {label}
      </span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
        <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-10 shrink-0 text-right text-xs font-semibold text-slate-500 tabular-nums">
        {hint ?? value}
      </span>
    </div>
  );
}

export function IconButton({
  icon,
  label,
  onClick,
  tone = 'default',
}: {
  icon: string;
  label: string;
  onClick: () => void;
  tone?: 'default' | 'danger';
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={clsx(
        'rounded-lg p-2 transition',
        tone === 'danger'
          ? 'text-slate-400 hover:bg-rose/10 hover:text-rose'
          : 'text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-white/10',
      )}
    >
      <DynamicIcon name={icon} size={16} />
    </button>
  );
}
