import { Command, RefreshCw, Settings2, SquareArrowOutUpRight } from 'lucide-react';
import { clsx } from 'clsx';
import type { ScanResult } from '@/types';
import { LogoMark } from '@/components/ui/Logo';
import { Favicon } from '@/components/ui/Favicon';
import { Spinner } from '@/components/ui/Spinner';
import { displayHost } from '@/lib/url/domain';
import { pluralize } from '@/lib/utils/strings';

interface Props {
  scan: ScanResult | null;
  loading: boolean;
  onRescan: () => void;
  onPalette: () => void;
  onLibrary: () => void;
  onSettings: () => void;
}

export function Header({ scan, loading, onRescan, onPalette, onLibrary, onSettings }: Props) {
  const host = scan?.pageUrl ? displayHost(scan.pageUrl) : '';
  const count = scan?.links.length ?? 0;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-surface-light/80 px-3 py-2.5 backdrop-blur-xl dark:border-white/10 dark:bg-surface-dark/80">
      <div className="flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <LogoMark size={30} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Favicon url={scan?.favIconUrl} host={host} size={13} />
              <p className="truncate text-[13px] font-semibold text-slate-800 dark:text-slate-100">
                {scan?.pageTitle || host || 'Copy Link Text'}
              </p>
            </div>
            <p className="truncate text-[11px] text-slate-400">
              {loading ? 'Scanning page…' : count ? `${pluralize(count, 'link')} · ${host}` : host || 'Ready'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <IconButton label="Rescan" onClick={onRescan}>
            {loading ? <Spinner size={15} className="text-slate-400" /> : <RefreshCw size={15} />}
          </IconButton>
          <IconButton label="Command palette (⌘K)" onClick={onPalette}>
            <Command size={15} />
          </IconButton>
          <IconButton label="Open Library" onClick={onLibrary}>
            <SquareArrowOutUpRight size={15} />
          </IconButton>
          <IconButton label="Settings" onClick={onSettings}>
            <Settings2 size={15} />
          </IconButton>
        </div>
      </div>
    </header>
  );
}

function IconButton({
  label,
  onClick,
  children,
  className,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={clsx(
        'rounded-lg p-2 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white',
        className,
      )}
    >
      {children}
    </button>
  );
}
