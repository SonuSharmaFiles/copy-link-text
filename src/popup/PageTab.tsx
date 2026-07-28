import { Copy, QrCode, Wand2 } from 'lucide-react';
import type { CopyFormatId, LinkRecord, PageContext, Settings, Template } from '@/types';
import { FormatGrid } from '@/components/FormatPicker';
import { Favicon } from '@/components/ui/Favicon';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { previewTemplate } from '@/lib/templates/engine';
import { truncateMiddle } from '@/lib/utils/strings';

interface Props {
  pageLink: LinkRecord;
  pageContext: PageContext;
  settings: Settings;
  templates: Template[];
  onCopy: (items: LinkRecord[], formatId: CopyFormatId) => void;
  onMore: (items: LinkRecord[]) => void;
  onTemplate: (items: LinkRecord[], template: Template) => void;
  onQr: (url: string) => void;
}

export function PageTab({ pageLink, settings, templates, onCopy, onMore, onTemplate, onQr }: Props) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
      {/* Current page card */}
      <div className="card mt-1 flex items-center gap-3 p-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500/10">
          <Favicon url={pageLink.favIconUrl} host={pageLink.domain} size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
            {pageLink.text || pageLink.domain}
          </p>
          <p className="truncate text-[11px] text-slate-400">
            {truncateMiddle(pageLink.url.replace(/^https?:\/\//, ''), 46)}
          </p>
        </div>
        <button onClick={() => onQr(pageLink.url)} className="btn-soft shrink-0 px-2.5 py-2" aria-label="QR code">
          <QrCode size={16} />
        </button>
      </div>

      {/* Favorite formats */}
      <p className="label mb-2 mt-4 px-1">Copy this page as</p>
      <FormatGrid
        favorites={settings.favoriteFormats}
        defaultFormat={settings.defaultFormat}
        onPick={(id) => onCopy([pageLink], id)}
        onMore={() => onMore([pageLink])}
      />

      {/* Templates */}
      <div className="mb-2 mt-5 flex items-center justify-between px-1">
        <p className="label">Templates</p>
        <Wand2 size={13} className="text-slate-400" />
      </div>
      <div className="space-y-1.5">
        {templates.slice(0, 5).map((tpl) => (
          <button
            key={tpl.id}
            onClick={() => onTemplate([pageLink], tpl)}
            className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-brand-300 hover:bg-brand-50/50 dark:border-white/10 dark:bg-white/5 dark:hover:border-brand-500/40 dark:hover:bg-brand-500/10"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <DynamicIcon name="Braces" size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-slate-800 dark:text-slate-100">
                {tpl.name}
              </span>
              <span className="block truncate font-mono text-[11px] text-slate-400">
                {previewTemplate(tpl.pattern)}
              </span>
            </span>
            <Copy size={14} className="shrink-0 text-slate-300 transition group-hover:text-brand-500" />
          </button>
        ))}
      </div>
    </div>
  );
}
