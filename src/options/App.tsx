import { ExternalLink } from 'lucide-react';
import { Wordmark } from '@/components/ui/Logo';
import { SettingsPanel } from '@/components/SettingsPanel';
import { ToastProvider } from '@/components/ui/Toast';
import { useSettings } from '@/hooks/useSettings';
import { useTheme } from '@/hooks/useTheme';
import { openUrl, runtimeUrl } from '@/lib/platform/env';

function Options() {
  const { settings } = useSettings();
  useTheme(settings.theme, settings.highContrast);

  return (
    <div className="min-h-screen bg-surface-light dark:bg-surface-dark">
      <div className="mx-auto max-w-2xl px-5 py-10">
        <div className="mb-8 flex items-center justify-between">
          <Wordmark />
          <button
            onClick={() => openUrl(runtimeUrl('src/library/index.html#history'))}
            className="btn-soft px-3 py-2 text-xs"
          >
            <ExternalLink size={14} /> Open Library
          </button>
        </div>

        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Settings</h1>
        <p className="mb-8 text-sm text-slate-500 dark:text-slate-400">
          Tune how Copy Link Text scans pages, formats links and stores your history. Everything lives
          on this device.
        </p>

        <SettingsPanel />

        <p className="mt-10 text-center text-xs text-slate-400">
          Copy Link Text · v{__APP_VERSION__} · Private by design — no accounts, no servers.
        </p>
      </div>
    </div>
  );
}

export function OptionsApp() {
  return (
    <ToastProvider>
      <Options />
    </ToastProvider>
  );
}
