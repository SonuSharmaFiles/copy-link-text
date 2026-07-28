/** Date / time formatting helpers used across the UI and templates. */

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTime(ts: number): string {
  return `${formatDate(ts)} · ${formatTime(ts)}`;
}

/** ISO-8601 date, e.g. 2026-07-19. */
export function isoDate(ts: number): string {
  return new Date(ts).toISOString().slice(0, 10);
}

const DIVISIONS: { amount: number; unit: Intl.RelativeTimeFormatUnit }[] = [
  { amount: 60, unit: 'second' },
  { amount: 60, unit: 'minute' },
  { amount: 24, unit: 'hour' },
  { amount: 7, unit: 'day' },
  { amount: 4.34524, unit: 'week' },
  { amount: 12, unit: 'month' },
  { amount: Number.POSITIVE_INFINITY, unit: 'year' },
];

const RELATIVE = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

/** Human "3 minutes ago" style relative time. */
export function relativeTime(ts: number): string {
  let duration = (ts - Date.now()) / 1000;
  for (const division of DIVISIONS) {
    if (Math.abs(duration) < division.amount) {
      return RELATIVE.format(Math.round(duration), division.unit);
    }
    duration /= division.amount;
  }
  return formatDate(ts);
}

export const DAY_MS = 86_400_000;
export const WEEK_MS = DAY_MS * 7;

/** Start-of-day timestamp for grouping history by calendar day. */
export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** A friendly "Today / Yesterday / date" bucket label for a timestamp. */
export function dayLabel(ts: number): string {
  const today = startOfDay(Date.now());
  const day = startOfDay(ts);
  if (day === today) return 'Today';
  if (day === today - DAY_MS) return 'Yesterday';
  return formatDate(ts);
}
