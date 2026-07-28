import { useEffect, useMemo, useState } from 'react';
import type { HistoryEntry, Stats } from '@/types';
import { ViewHeader, StatTile, BarRow } from '../components/common';
import { Empty } from '@/components/ui/Empty';
import { getStats, listHistory } from '@/lib/db/database';
import { getFormat } from '@/lib/copy/formats';
import { KIND_META } from '@/lib/links/kindMeta';
import { DAY_MS, startOfDay } from '@/lib/utils/datetime';

export function StatsView() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    getStats().then(setStats);
    listHistory().then(setHistory);
  }, []);

  const activity = useMemo(() => {
    const days = 14;
    const today = startOfDay(Date.now());
    const buckets = Array.from({ length: days }, (_, i) => ({
      day: today - (days - 1 - i) * DAY_MS,
      count: 0,
    }));
    for (const e of history) {
      const day = startOfDay(e.createdAt);
      const idx = Math.round((day - buckets[0].day) / DAY_MS);
      if (idx >= 0 && idx < days) buckets[idx].count += 1;
    }
    return buckets;
  }, [history]);

  const maxDay = Math.max(1, ...activity.map((a) => a.count));

  if (!stats) return null;

  if (stats.copiedTotal === 0) {
    return (
      <div>
        <ViewHeader title="Statistics" description="Insights from your copy history" icon="ChartColumn" />
        <div className="card">
          <Empty icon="ChartColumn" title="No data yet" description="Copy some links and your stats will build up here." />
        </div>
      </div>
    );
  }

  return (
    <div>
      <ViewHeader title="Statistics" description="Insights from your copy history" icon="ChartColumn" />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile icon="CalendarCheck" label="Today" value={String(stats.copiedToday)} />
        <StatTile icon="CalendarRange" label="This week" value={String(stats.copiedThisWeek)} accent="text-teal" />
        <StatTile icon="Infinity" label="All-time" value={String(stats.copiedTotal)} accent="text-sky" />
        <StatTile icon="Globe" label="Domains" value={String(stats.topDomains.length)} accent="text-amber" />
      </div>

      {/* Activity */}
      <div className="card mb-5 p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">Last 14 days</h2>
        <div className="flex h-32 items-end gap-1.5">
          {activity.map((a) => (
            <div key={a.day} className="group flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] font-semibold text-slate-400 opacity-0 group-hover:opacity-100">{a.count}</span>
              <div
                className="w-full rounded-t-md bg-gradient-to-t from-brand-600 to-brand-400 transition-all"
                style={{ height: `${(a.count / maxDay) * 100}%`, minHeight: a.count ? 6 : 2 }}
                title={`${a.count} on ${new Date(a.day).toLocaleDateString()}`}
              />
              <span className="text-[9px] text-slate-400">{new Date(a.day).getDate()}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">Top domains</h2>
          {stats.topDomains.map((d) => (
            <BarRow key={d.host} label={d.host || '—'} value={d.count} max={stats.topDomains[0]?.count ?? 1} icon="Globe" />
          ))}
        </div>

        <div className="card p-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">Top formats</h2>
          {stats.topFormats.map((f) => (
            <BarRow key={f.format} label={getFormat(f.format).label} value={f.count} max={stats.topFormats[0]?.count ?? 1} icon={getFormat(f.format).icon} />
          ))}
        </div>

        <div className="card p-4 lg:col-span-2">
          <h2 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">Link types</h2>
          {stats.topKinds.map((k) => (
            <BarRow key={k.kind} label={KIND_META[k.kind].label} value={k.count} max={stats.topKinds[0]?.count ?? 1} icon={KIND_META[k.kind].icon} />
          ))}
        </div>
      </div>
    </div>
  );
}
