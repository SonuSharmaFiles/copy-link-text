import { useState, type ReactNode } from 'react';
import { Plus, X } from 'lucide-react';
import type { CopyFormatId, QrErrorLevel, ThemeMode } from '@/types';
import { Segmented } from './ui/Segmented';
import { Toggle } from './ui/Toggle';
import { DynamicIcon } from './ui/DynamicIcon';
import { FormatMenu } from './FormatPicker';
import { useSettings } from '@/hooks/useSettings';
import { useToast } from './ui/Toast';
import { getFormat } from '@/lib/copy/formats';
import { clearHistory } from '@/lib/db/database';
import { isExtension } from '@/lib/platform/env';

const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: 'Alt+Shift+L', label: 'Open Copy Link Text' },
  { keys: 'Alt+Shift+K', label: 'Copy every link URL on the page' },
  { keys: 'Alt+Shift+M', label: 'Copy every link as Markdown' },
  { keys: 'Alt+Shift+H', label: 'Open the Link Library' },
  { keys: '⌘K / Ctrl+K', label: 'Command palette (in popup)' },
];

export function SettingsPanel() {
  const { settings, update, loading } = useSettings();
  const { success } = useToast();
  const [picker, setPicker] = useState<'default' | 'favorite' | null>(null);

  if (loading) return null;

  const removeFavorite = (id: CopyFormatId) =>
    update({ favoriteFormats: settings.favoriteFormats.filter((f) => f !== id) });

  const addFavorite = (id: CopyFormatId) => {
    if (settings.favoriteFormats.includes(id)) return;
    update({ favoriteFormats: [...settings.favoriteFormats, id].slice(0, 6) });
  };

  return (
    <div className="space-y-6">
      {/* Appearance */}
      <Section title="Appearance" icon="Palette">
        <Row label="Theme" description="Match the system or force a mode">
          <Segmented<ThemeMode>
            size="sm"
            layoutId="theme-seg"
            options={[
              { value: 'system', label: 'Auto' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
            value={settings.theme}
            onChange={(theme) => update({ theme })}
          />
        </Row>
        <Row label="High contrast" description="Stronger borders, no translucency">
          <Toggle checked={settings.highContrast} onChange={(highContrast) => update({ highContrast })} />
        </Row>
        <Row label="Show favicons" description="Site icons next to each link">
          <Toggle checked={settings.showFavicons} onChange={(showFavicons) => update({ showFavicons })} />
        </Row>
      </Section>

      {/* Copying */}
      <Section title="Copying" icon="Copy">
        <Row label="Default format" description="Used by one-click copy & shortcuts">
          <button onClick={() => setPicker('default')} className="btn-soft px-3 py-1.5 text-xs">
            <DynamicIcon name={getFormat(settings.defaultFormat).icon} size={14} />
            {getFormat(settings.defaultFormat).label}
          </button>
        </Row>
        <div className="pt-1">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-medium text-slate-700 dark:text-slate-200">Quick formats</span>
            <button onClick={() => setPicker('favorite')} className="btn-ghost px-2 py-1 text-xs">
              <Plus size={13} /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {settings.favoriteFormats.map((id) => (
              <span key={id} className="chip chip-active">
                <DynamicIcon name={getFormat(id).icon} size={12} />
                {getFormat(id).label}
                <button onClick={() => removeFavorite(id)} aria-label={`Remove ${getFormat(id).label}`}>
                  <X size={12} />
                </button>
              </span>
            ))}
            {settings.favoriteFormats.length === 0 && (
              <span className="text-xs text-slate-400">No quick formats — add a few.</span>
            )}
          </div>
        </div>
        <Row label="Auto-clean URLs" description="Strip UTM & tracking params on copy">
          <Toggle checked={settings.autoClean} onChange={(autoClean) => update({ autoClean })} />
        </Row>
        <Row label="Notifications" description="Confirm copies from menus & shortcuts">
          <Toggle checked={settings.notify} onChange={(notify) => update({ notify })} />
        </Row>
      </Section>

      {/* Scanning */}
      <Section title="Link Scanning" icon="ScanLine">
        <Row label="Include images" description="Surface <img> as image links">
          <Toggle checked={settings.scan.includeImages} onChange={(v) => update({ scan: { ...settings.scan, includeImages: v } })} />
        </Row>
        <Row label="Include emails" description="mailto: links">
          <Toggle checked={settings.scan.includeEmails} onChange={(v) => update({ scan: { ...settings.scan, includeEmails: v } })} />
        </Row>
        <Row label="Include phones" description="tel: links">
          <Toggle checked={settings.scan.includePhones} onChange={(v) => update({ scan: { ...settings.scan, includePhones: v } })} />
        </Row>
        <Row label="Only visible links" description="Skip hidden / off-screen links">
          <Toggle checked={settings.scan.onlyVisible} onChange={(v) => update({ scan: { ...settings.scan, onlyVisible: v } })} />
        </Row>
        <Row label="Merge duplicates" description="Collapse repeated URLs">
          <Toggle checked={settings.scan.dedupe} onChange={(v) => update({ scan: { ...settings.scan, dedupe: v } })} />
        </Row>
        <Row label="Include textless links" description="Keep links that have no anchor text">
          <Toggle checked={settings.scan.includeEmpty} onChange={(v) => update({ scan: { ...settings.scan, includeEmpty: v } })} />
        </Row>
      </Section>

      {/* History */}
      <Section title="History" icon="History">
        <Row label="Save history" description="Remember what you copy">
          <Toggle checked={settings.historyEnabled} onChange={(historyEnabled) => update({ historyEnabled })} />
        </Row>
        <Row label="History limit" description="Oldest unpinned entries are trimmed">
          <select
            value={settings.historyLimit}
            onChange={(e) => update({ historyLimit: Number(e.target.value) })}
            className="input w-auto py-1.5 text-xs"
          >
            <option value={0}>Unlimited</option>
            <option value={100}>100</option>
            <option value={500}>500</option>
            <option value={1000}>1,000</option>
            <option value={5000}>5,000</option>
          </select>
        </Row>
        <Row label="Clear history" description="Keeps pinned & favorite links">
          <button
            onClick={async () => {
              await clearHistory(true);
              success('History cleared');
            }}
            className="btn-soft px-3 py-1.5 text-xs text-rose"
          >
            Clear
          </button>
        </Row>
      </Section>

      {/* QR defaults */}
      <Section title="QR Codes" icon="QrCode">
        <Row label="Foreground" description="Module colour">
          <input
            type="color"
            value={settings.qr.fg}
            onChange={(e) => update({ qr: { ...settings.qr, fg: e.target.value } })}
            className="h-8 w-12 cursor-pointer rounded-lg border border-slate-200 bg-transparent dark:border-white/10"
          />
        </Row>
        <Row label="Background" description="Quiet-zone colour">
          <input
            type="color"
            value={settings.qr.bg}
            onChange={(e) => update({ qr: { ...settings.qr, bg: e.target.value } })}
            className="h-8 w-12 cursor-pointer rounded-lg border border-slate-200 bg-transparent dark:border-white/10"
          />
        </Row>
        <Row label="Error correction" description="Higher = more resilient, denser">
          <select
            value={settings.qr.ecl}
            onChange={(e) => update({ qr: { ...settings.qr, ecl: e.target.value as QrErrorLevel } })}
            className="input w-auto py-1.5 text-xs"
          >
            <option value="L">Low</option>
            <option value="M">Medium</option>
            <option value="Q">Quartile</option>
            <option value="H">High</option>
          </select>
        </Row>
      </Section>

      {/* Shortcuts */}
      <Section title="Keyboard Shortcuts" icon="Keyboard">
        <div className="space-y-2">
          {SHORTCUTS.map((s) => (
            <div key={s.label} className="flex items-center justify-between gap-4">
              <span className="text-[13px] text-slate-600 dark:text-slate-300">{s.label}</span>
              <kbd className="kbd whitespace-nowrap">{s.keys}</kbd>
            </div>
          ))}
        </div>
        {isExtension && (
          <button
            onClick={() => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })}
            className="btn-ghost mt-3 px-2 py-1.5 text-xs"
          >
            <DynamicIcon name="SlidersHorizontal" size={13} /> Customize shortcuts
          </button>
        )}
      </Section>

      <FormatMenu
        open={picker !== null}
        onClose={() => setPicker(null)}
        title={picker === 'default' ? 'Pick default format' : 'Add a quick format'}
        onPick={(id) => (picker === 'default' ? update({ defaultFormat: id }) : addFavorite(id))}
      />
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: string; children: ReactNode }) {
  return (
    <section className="card p-4">
      <div className="mb-3 flex items-center gap-2">
        <DynamicIcon name={icon} size={16} className="text-brand-500" />
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Row({ label, description, children }: { label: string; description?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-slate-700 dark:text-slate-200">{label}</p>
        {description && <p className="text-[11px] text-slate-400">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
