import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { CopyFormatId, LinkRecord, PageContext, Template } from '@/types';
import { Header } from './Header';
import { LinksTab } from './LinksTab';
import { PageTab } from './PageTab';
import { ToolsTab } from './ToolsTab';
import { Segmented } from '@/components/ui/Segmented';
import { CommandPalette, type Command } from '@/components/CommandPalette';
import { FormatMenu } from '@/components/FormatPicker';
import { LinkInspectorModal } from '@/components/LinkInspector';
import { QrCard } from '@/components/QrCard';
import { ToastProvider } from '@/components/ui/Toast';
import { Spinner } from '@/components/ui/Spinner';
import { useSettings } from '@/hooks/useSettings';
import { useTheme } from '@/hooks/useTheme';
import { usePageLinks } from '@/hooks/usePageLinks';
import { useCopy } from '@/hooks/useCopy';
import { enrichLink } from '@/lib/links/model';
import { listTemplates } from '@/lib/db/database';
import { FORMAT_DEFS } from '@/lib/copy/formats';
import { openUrl, runtimeUrl } from '@/lib/platform/env';

type Tab = 'links' | 'page' | 'tools';

function Popup() {
  const { settings, loading: settingsLoading } = useSettings();
  useTheme(settings.theme, settings.highContrast);
  const { result: scan, loading: scanning, rescan } = usePageLinks();
  const { copy, copyWithTemplate } = useCopy();

  const [tab, setTab] = useState<Tab>('links');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [formatMenu, setFormatMenu] = useState<{ items: LinkRecord[]; imageContext: boolean } | null>(null);
  const [inspecting, setInspecting] = useState<LinkRecord | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  useEffect(() => {
    listTemplates().then(setTemplates);
  }, []);

  // Global ⌘K / Ctrl+K to open the command palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pageContext: PageContext = {
    pageUrl: scan?.pageUrl ?? '',
    pageTitle: scan?.pageTitle ?? '',
    favIconUrl: scan?.favIconUrl,
  };

  const pageLink: LinkRecord = useMemo(
    () =>
      enrichLink(
        { url: scan?.pageUrl ?? '', text: scan?.pageTitle ?? '', title: scan?.pageTitle },
        scan?.pageUrl ?? '',
      ),
    [scan?.pageUrl, scan?.pageTitle],
  );
  const pageLinkWithIcon = { ...pageLink, favIconUrl: scan?.favIconUrl };

  const links = scan?.links ?? [];

  const openLibrary = (view: string, params: Record<string, string> = {}) => {
    const search = new URLSearchParams(params).toString();
    openUrl(runtimeUrl(`src/library/index.html#${view}${search ? `?${search}` : ''}`));
  };

  const handleCopy = (items: LinkRecord[], formatId?: CopyFormatId) =>
    copy(items, formatId ?? settings.defaultFormat, { source: 'popup', pageContext });

  const handleTemplate = (items: LinkRecord[], tpl: Template) =>
    copyWithTemplate(items, tpl.pattern, tpl.name, { source: 'popup', pageContext });

  const commands = useMemo<Command[]>(() => {
    const cmds: Command[] = [];

    // Per-format: copy all scanned links.
    for (const f of FORMAT_DEFS) {
      if (f.imageOnly) continue;
      cmds.push({
        id: `all-${f.id}`,
        title: `Copy all links · ${f.label}`,
        subtitle: f.description,
        icon: f.icon,
        group: 'Copy all links',
        keywords: f.category,
        run: () => handleCopy(links, f.id),
      });
    }

    // Per-link: quick copy a specific link (turns the palette into a finder).
    for (const link of links.slice(0, 60)) {
      cmds.push({
        id: `link-${link.id}`,
        title: link.text || link.url,
        subtitle: link.domain,
        icon: 'Link',
        group: 'Links on this page',
        keywords: link.url,
        run: () => handleCopy([link]),
      });
    }

    // Navigation + actions.
    const nav: [string, string, string][] = [
      ['history', 'History', 'Open link history'],
      ['bulk', 'ListChecks', 'Bulk tools & export'],
      ['templates', 'Braces', 'Manage templates'],
      ['qr', 'QrCode', 'QR code studio'],
      ['settings', 'Settings2', 'Open settings'],
    ];
    for (const [view, icon, title] of nav) {
      cmds.push({
        id: `nav-${view}`,
        title,
        icon,
        group: 'Go to',
        run: () => openLibrary(view),
      });
    }
    cmds.push({ id: 'act-rescan', title: 'Rescan this page', icon: 'RefreshCw', group: 'Actions', run: rescan });
    return cmds;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [links, settings.defaultFormat]);

  return (
    <div className="flex h-[564px] w-[400px] flex-col bg-surface-light dark:bg-surface-dark">
      <Header
        scan={scan}
        loading={scanning}
        onRescan={rescan}
        onPalette={() => setPaletteOpen(true)}
        onLibrary={() => openLibrary('history')}
        onSettings={() => openLibrary('settings')}
      />

      <div className="px-3 py-2">
        <Segmented<Tab>
          options={[
            { value: 'links', label: 'Links', icon: 'Link2', badge: links.length },
            { value: 'page', label: 'Page', icon: 'FileText' },
            { value: 'tools', label: 'Tools', icon: 'LayoutGrid' },
          ]}
          value={tab}
          onChange={setTab}
          layoutId="popup-tabs"
          className="w-full"
        />
      </div>

      {settingsLoading && !scan ? (
        <div className="flex flex-1 items-center justify-center">
          <Spinner size={22} className="text-brand-500" />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {tab === 'links' && (
            <LinksTab
              links={links}
              showFavicons={settings.showFavicons}
              defaultFormat={settings.defaultFormat}
              onCopy={handleCopy}
              onMore={(items, imageContext) => setFormatMenu({ items, imageContext })}
              onInspect={setInspecting}
            />
          )}
          {tab === 'page' && (
            <PageTab
              pageLink={pageLinkWithIcon}
              pageContext={pageContext}
              settings={settings}
              templates={templates}
              onCopy={handleCopy}
              onMore={(items) => setFormatMenu({ items, imageContext: false })}
              onTemplate={handleTemplate}
              onQr={setQrUrl}
            />
          )}
          {tab === 'tools' && <ToolsTab onOpenLibrary={openLibrary} />}
        </div>
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />

      <FormatMenu
        open={!!formatMenu}
        onClose={() => setFormatMenu(null)}
        imageContext={formatMenu?.imageContext}
        onPick={(id) => formatMenu && handleCopy(formatMenu.items, id)}
      />

      {inspecting && (
        <LinkInspectorModal
          open={!!inspecting}
          onClose={() => setInspecting(null)}
          link={inspecting}
          onCopyFormat={(id) => handleCopy([inspecting], id)}
          onQr={(url) => {
            setInspecting(null);
            setQrUrl(url);
          }}
        />
      )}

      <QrModal url={qrUrl} onClose={() => setQrUrl(null)} qrStyle={settings.qr} />
    </div>
  );
}

function QrModal({
  url,
  onClose,
  qrStyle,
}: {
  url: string | null;
  onClose: () => void;
  qrStyle: import('@/types').QrStyle;
}) {
  return (
    <AnimatePresence>
      {url && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="glass-strong relative z-10 w-full max-w-xs rounded-3xl p-5 shadow-glass-lg"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">QR Code</p>
              <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <QrCard value={url} style={qrStyle} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function PopupApp() {
  return (
    <ToastProvider>
      <Popup />
    </ToastProvider>
  );
}
