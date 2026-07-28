import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { DynamicIcon } from './DynamicIcon';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: string;
  badge?: number;
}

interface Props<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  layoutId?: string;
  className?: string;
}

/** An animated segmented control with a sliding active pill. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  layoutId = 'segmented',
  className,
}: Props<T>) {
  return (
    <div
      role="tablist"
      className={clsx(
        'inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={clsx(
              'relative inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors',
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
              active ? 'text-brand-700 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-white/10"
                transition={{ type: 'spring', stiffness: 500, damping: 36 }}
              />
            )}
            {opt.icon && <DynamicIcon name={opt.icon} size={size === 'sm' ? 13 : 15} className="relative z-10" />}
            <span className="relative z-10">{opt.label}</span>
            {opt.badge != null && opt.badge > 0 && (
              <span className="relative z-10 rounded-full bg-brand-500/15 px-1.5 text-[10px] font-semibold text-brand-600 dark:text-brand-300">
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
