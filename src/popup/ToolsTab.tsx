import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { Stats } from '@/types';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { getStats } from '@/lib/db/database';
import { pluralize } from '@/lib/utils/strings';

interface Props {
  onOpenLibrary: (view: string) => void;
}

const TOOLS: { view: string; icon: string; label: string; description: string }[] = [
  { view: 'history', icon: 'History', label: 'Link History', description: 'Everything you’ve copied' },
  { view: 'bulk', icon: 'ListChecks', label: 'Bulk Tools', description: 'Filter & export page links' },
  { view: 'templates', icon: 'Braces', label: 'Templates', description: 'Custom copy formats' },
  { view: 'folders', icon: 'FolderTree', label: 'Folders', description: 'Organize saved links' },
  { view: 'qr', icon: 'QrCode', label: 'QR Studio', description: 'Generate & style QR codes' },
  { view: 'import-export', icon: 'ArrowLeftRight', label: 'Import / Export', description: 'Backup & restore' },
  { view: 'stats', icon: 'ChartColumn', label: 'Statistics', description: 'Your copy insights' },
  { view: 'settings', icon: 'Settings2', label: 'Settings', description: 'Preferences & shortcuts' },
];

export function ToolsTab({ onOpenLibrary }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    getStats().then(setStats);
  }, []);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
      {stats && (
        <div className="mt-1 grid grid-cols-3 gap-2">
          <Stat label="Today" value={String(stats.copiedToday)} icon="CalendarCheck" />
          <Stat label="Saved" value={String(stats.historySize)} icon="Bookmark" />
          <Stat label="Top site" value={stats.topDomains[0]?.host ?? '—'} icon="Globe" truncate />
        </div>
      )}

      <p className="label mb-2 mt-4 px-1">Library</p>
      <div className="space-y-1.5">
        {TOOLS.map((tool) => (
          <button
            key={tool.view}
            onClick={() => onOpenLibrary(tool.view)}
            className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50/50 dark:border-white/10 dark:bg-white/5 dark:hover:border-brand-500/40 dark:hover:bg-brand-500/10"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-300">
              <DynamicIcon name={tool.icon} size={17} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-slate-800 dark:text-slate-100">
                {tool.label}
              </span>
              <span className="block truncate text-[11px] text-slate-400">{tool.description}</span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
          </button>
        ))}
      </div>

      {stats && stats.copiedTotal > 0 && (
        <p className="mt-4 px-1 text-center text-[11px] text-slate-400">
          {pluralize(stats.copiedTotal, 'link')} copied all-time
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, icon, truncate }: { label: string; value: string; icon: string; truncate?: boolean }) {
  return (
    <div className="card flex flex-col gap-1 p-2.5">
      <DynamicIcon name={icon} size={15} className="text-brand-500" />
      <span className={`text-sm font-semibold text-slate-800 dark:text-slate-100 ${truncate ? 'truncate' : ''}`}>
        {value}
      </span>
      <span className="text-[10px] uppercase tracking-wide text-slate-400">{label}</span>
    </div>
  );
}
