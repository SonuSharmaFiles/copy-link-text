import { useRef, useState } from 'react';
import { Copy, Download, FileUp, Save, Upload } from 'lucide-react';
import type { LinkRecord } from '@/types';
import { ViewHeader } from '../components/common';
import { Empty } from '@/components/ui/Empty';
import { Favicon } from '@/components/ui/Favicon';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { useToast } from '@/components/ui/Toast';
import { useCopy } from '@/hooks/useCopy';
import { parseImport } from '@/lib/import/importers';
import { exportLinks, type ExportFormat } from '@/lib/export/exporters';
import { exportPdf } from '@/lib/export/pdf';
import { addHistory, exportBackup, importBackup, listHistory } from '@/lib/db/database';
import { historyToRecord } from '@/lib/links/history';
import { displayHost } from '@/lib/url/domain';
import { downloadText, readFileText } from '@/lib/utils/files';
import { isoDate } from '@/lib/utils/datetime';
import { normalizeText, pluralize } from '@/lib/utils/strings';

const EXPORTS: { fmt: ExportFormat | 'pdf'; label: string; icon: string }[] = [
  { fmt: 'txt', label: 'Text', icon: 'FileText' },
  { fmt: 'csv', label: 'CSV', icon: 'Table' },
  { fmt: 'json', label: 'JSON', icon: 'Braces' },
  { fmt: 'markdown', label: 'Markdown', icon: 'Hash' },
  { fmt: 'html', label: 'HTML', icon: 'Code' },
  { fmt: 'pdf', label: 'PDF', icon: 'Printer' },
];

export function ImportExportView() {
  const { success, error } = useToast();
  const { copy } = useCopy();
  const [raw, setRaw] = useState('');
  const [parsed, setParsed] = useState<LinkRecord[]>([]);
  const importFileRef = useRef<HTMLInputElement>(null);
  const restoreRef = useRef<HTMLInputElement>(null);

  const parse = (text: string) => {
    setRaw(text);
    setParsed(text.trim() ? parseImport(text) : []);
  };

  const onImportFile = async (file: File) => {
    const text = await readFileText(file);
    parse(text);
  };

  const saveToHistory = async () => {
    for (const link of parsed) {
      await addHistory({
        url: link.url,
        text: link.text || link.url,
        title: link.title ?? '',
        favIconUrl: undefined,
        host: displayHost(link.url),
        kind: link.kind,
        format: 'url',
        source: 'library',
        tags: ['imported'],
        pinned: false,
        favorite: false,
      });
    }
    success('Imported to history', pluralize(parsed.length, 'link'));
  };

  const exportHistory = async (fmt: ExportFormat | 'pdf') => {
    const history = await listHistory();
    if (history.length === 0) return error('Nothing to export', 'Your history is empty.');
    const recs = history.map(historyToRecord);
    if (fmt === 'pdf') exportPdf(recs, { title: 'Copy Link Text History' });
    else exportLinks(recs, fmt, { title: 'Copy Link Text History' });
    success(`Exported ${history.length} links`, fmt.toUpperCase());
  };

  const downloadBackup = async () => {
    const backup = await exportBackup();
    downloadText(`copy-link-text-backup-${isoDate(Date.now())}.json`, JSON.stringify(backup, null, 2), 'application/json');
    success('Backup downloaded');
  };

  const restoreBackup = async (file: File) => {
    try {
      const data = JSON.parse(await readFileText(file));
      await importBackup(data);
      success('Backup restored', 'Reload views to see changes');
    } catch {
      error('Restore failed', 'That file is not a valid backup.');
    }
  };

  return (
    <div>
      <ViewHeader title="Import / Export" description="Move links in and out, and back everything up" icon="ArrowLeftRight" />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Import */}
        <div className="card space-y-3 p-4">
          <div className="flex items-center gap-2">
            <Upload size={16} className="text-brand-500" />
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Import links</h2>
          </div>
          <p className="text-xs text-slate-400">Paste a list, or upload a .txt, .csv or .json file. Format is auto-detected.</p>
          <textarea
            value={raw}
            onChange={(e) => parse(e.target.value)}
            placeholder={'https://example.com\nAnother link — https://example.org'}
            rows={5}
            className="input resize-none font-mono text-[12px]"
          />
          <div className="flex items-center gap-2">
            <button onClick={() => importFileRef.current?.click()} className="btn-soft px-3 py-2 text-xs">
              <FileUp size={14} /> Upload file
            </button>
            <input
              ref={importFileRef}
              type="file"
              accept=".txt,.csv,.json,text/plain,text/csv,application/json"
              hidden
              onChange={(e) => e.target.files?.[0] && onImportFile(e.target.files[0])}
            />
            {parsed.length > 0 && <span className="chip chip-active">{pluralize(parsed.length, 'link')} found</span>}
          </div>

          {parsed.length > 0 && (
            <>
              <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-100 dark:border-white/5">
                {parsed.slice(0, 100).map((link) => (
                  <div key={link.id} className="flex items-center gap-2.5 px-3 py-1.5">
                    <Favicon host={link.domain} size={14} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-medium text-slate-700 dark:text-slate-200">
                        {normalizeText(link.text) || link.url}
                      </span>
                      <span className="block truncate text-[10px] text-slate-400">{link.domain}</span>
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => copy(parsed, 'markdown', { source: 'library' })} className="btn-soft flex-1 py-2 text-xs">
                  <Copy size={14} /> Copy all
                </button>
                <button onClick={saveToHistory} className="btn-primary flex-1 py-2 text-xs">
                  <Save size={14} /> Save to history
                </button>
              </div>
            </>
          )}
          {raw.trim() && parsed.length === 0 && (
            <Empty icon="SearchX" title="No links detected" description="Make sure your text contains http(s) URLs." />
          )}
        </div>

        {/* Export + Backup */}
        <div className="space-y-5">
          <div className="card space-y-3 p-4">
            <div className="flex items-center gap-2">
              <Download size={16} className="text-brand-500" />
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Export history</h2>
            </div>
            <p className="text-xs text-slate-400">Download your entire copy history in any format.</p>
            <div className="grid grid-cols-3 gap-2">
              {EXPORTS.map((e) => (
                <button key={e.fmt} onClick={() => exportHistory(e.fmt)} className="btn-soft flex-col gap-1 py-3 text-xs">
                  <DynamicIcon name={e.icon} size={18} />
                  {e.label}
                </button>
              ))}
            </div>
          </div>

          <div className="card space-y-3 p-4">
            <div className="flex items-center gap-2">
              <Save size={16} className="text-brand-500" />
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Backup &amp; restore</h2>
            </div>
            <p className="text-xs text-slate-400">A full JSON backup of history, folders and templates.</p>
            <div className="flex items-center gap-2">
              <button onClick={downloadBackup} className="btn-primary flex-1 py-2 text-xs">
                <Download size={14} /> Download backup
              </button>
              <button onClick={() => restoreRef.current?.click()} className="btn-soft flex-1 py-2 text-xs">
                <Upload size={14} /> Restore
              </button>
              <input
                ref={restoreRef}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={(e) => e.target.files?.[0] && restoreBackup(e.target.files[0])}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
