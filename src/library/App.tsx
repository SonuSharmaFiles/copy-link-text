import { clsx } from 'clsx';
import { LogoMark } from '@/components/ui/Logo';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { ToastProvider } from '@/components/ui/Toast';
import { useHashRoute } from '@/hooks/useHashRoute';
import { useSettings } from '@/hooks/useSettings';
import { useTheme } from '@/hooks/useTheme';
import { DashboardView } from './views/DashboardView';
import { HistoryView } from './views/HistoryView';
import { TemplatesView } from './views/TemplatesView';
import { FoldersView } from './views/FoldersView';
import { QrView } from './views/QrView';
import { ImportExportView } from './views/ImportExportView';
import { StatsView } from './views/StatsView';
import { SettingsView } from './views/SettingsView';

const NAV: { view: string; icon: string; label: string }[] = [
  { view: 'dashboard', icon: 'LayoutDashboard', label: 'Dashboard' },
  { view: 'history', icon: 'History', label: 'History' },
  { view: 'templates', icon: 'Braces', label: 'Templates' },
  { view: 'folders', icon: 'FolderTree', label: 'Folders' },
  { view: 'qr', icon: 'QrCode', label: 'QR Studio' },
  { view: 'import-export', icon: 'ArrowLeftRight', label: 'Import / Export' },
  { view: 'stats', icon: 'ChartColumn', label: 'Statistics' },
  { view: 'settings', icon: 'Settings2', label: 'Settings' },
];

function normalizeView(view: string): string {
  if (view === 'bulk') return 'history';
  return NAV.some((n) => n.view === view) ? view : 'dashboard';
}

function Library() {
  const { settings } = useSettings();
  useTheme(settings.theme, settings.highContrast);
  const { route, navigate } = useHashRoute();
  const view = normalizeView(route.view);

  return (
    <div className="flex min-h-screen bg-surface-light dark:bg-surface-dark">
      {/* Sidebar */}
      <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col border-r border-slate-200/70 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.03] lg:w-60">
        <div className="flex items-center gap-2.5 px-4 py-5">
          <LogoMark size={30} />
          <span className="hidden text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white lg:block">
            Copy Link Text
          </span>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-2.5">
          {NAV.map((item) => {
            const active = view === item.view;
            return (
              <button
                key={item.view}
                onClick={() => navigate(item.view)}
                className={clsx(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition',
                  active
                    ? 'bg-brand-600 text-white shadow-glow-sm'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5',
                )}
                title={item.label}
              >
                <DynamicIcon name={item.icon} size={18} className="shrink-0" />
                <span className="hidden lg:block">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="hidden px-4 py-4 text-[11px] text-slate-400 lg:block">
          v{__APP_VERSION__} · Local &amp; private
        </div>
      </aside>

      {/* Content */}
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
          {view === 'dashboard' && <DashboardView navigate={navigate} />}
          {view === 'history' && <HistoryView />}
          {view === 'templates' && <TemplatesView />}
          {view === 'folders' && <FoldersView />}
          {view === 'qr' && <QrView initialValue={route.params.get('url') ?? undefined} />}
          {view === 'import-export' && <ImportExportView />}
          {view === 'stats' && <StatsView />}
          {view === 'settings' && <SettingsView />}
        </div>
      </main>
    </div>
  );
}

export function LibraryApp() {
  return (
    <ToastProvider>
      <Library />
    </ToastProvider>
  );
}
