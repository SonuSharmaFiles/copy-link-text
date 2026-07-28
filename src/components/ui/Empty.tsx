import type { ReactNode } from 'react';
import { DynamicIcon } from './DynamicIcon';

interface Props {
  icon: string;
  title: string;
  description?: string;
  children?: ReactNode;
}

/** A centered empty-state placeholder used across lists and views. */
export function Empty({ icon, title, description, children }: Props) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-500">
        <DynamicIcon name={icon} size={26} />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</p>
        {description && (
          <p className="mx-auto max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
