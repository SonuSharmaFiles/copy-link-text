import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { HistoryEntry, Stats } from '@/types';
import { ViewHeader, StatTile } from '../components/common';
import { LinkRow } from '@/components/LinkRow';
import { Empty } from '@/components/ui/Empty';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { getStats, listHistory } from '@/lib/db/database';
import { historyToRecord } from '@/lib/links/history';
import { useCopy } from '@/hooks/useCopy';
import { pluralize } from '@/lib/utils/strings';

interface Props {
  navigate: (view: string, params?: Record<string, string>) => void;
}

const SHORTCUTS: { view: string; icon: string; label: string; accent: string }[] = [
  { view: 'history', icon: 'History', label: 'Browse history', accent: 'text-brand-500' },
  { view: 'templates', icon: 'Braces', label: 'Edit templates', accent: 'text-teal' },
  { view: 'qr', icon: 'QrCode', label: 'QR studio', accent: 'text-sky' },
  { view: 'import-export', icon: 'ArrowLeftRight', label: 'Import / export', accent: 'text-amber' },
];

export function DashboardView({ navigate }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<HistoryEntry[]>([]);
  const { copy } = useCopy();

  useEffect(() => {
    getStats().then(setStats);
    listHistory().then((h) => setRecent(h.slice(0, 6)));
  }, []);

  return (
    <div>
      <ViewHeader title="Dashboard" description="Your link-copying command center" icon="LayoutDashboard" />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile icon="CalendarCheck" label="Copied today" value={String(stats?.copiedToday ?? 0)} />
        <StatTile icon="CalendarRange" label="This week" value={String(stats?.copiedThisWeek ?? 0)} accent="text-teal" />
        <StatTile icon="Bookmark" label="In history" value={String(stats?.historySize ?? 0)} accent="text-sky" />
        <StatTile icon="Infinity" label="All-time" value={String(stats?.copiedTotal ?? 0)} accent="text-amber" />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SHORTCUTS.map((s) => (
          <button
            key={s.view}
            onClick={() => navigate(s.view)}
            className="card group flex items-center gap-3 p-4 text-left transition hover:border-brand-300 hover:shadow-glass dark:hover:border-brand-500/40"
          >
            <DynamicIcon name={s.icon} size={20} className={s.accent} />
            <span className="flex-1 text-[13px] font-semibold text-slate-700 dark:text-slate-200">{s.label}</span>
            <ArrowRight size={15} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
          </button>
        ))}
      </div>

      <div className="card p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Recent copies</h2>
          <button onClick={() => navigate('history')} className="btn-ghost px-2 py-1 text-xs">
            View all <ArrowRight size={13} />
          </button>
        </div>
        {recent.length === 0 ? (
          <Empty icon="Clipboard" title="No copies yet" description="Copy a link and it will appear here." />
        ) : (
          <div className="space-y-0.5">
            {recent.map((e) => (
              <LinkRow key={e.id} link={historyToRecord(e)} onCopy={(l) => copy([l], e.format, { source: 'library' })} />
            ))}
          </div>
        )}
        {stats && stats.copiedTotal > 0 && (
          <p className="mt-3 text-center text-xs text-slate-400">{pluralize(stats.copiedTotal, 'link')} copied since install</p>
        )}
      </div>
    </div>
  );
}
