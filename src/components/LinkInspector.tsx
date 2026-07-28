import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Copy, ExternalLink, QrCode, X } from 'lucide-react';
import { clsx } from 'clsx';
import type { CopyFormatId, LinkRecord } from '@/types';
import { DynamicIcon } from './ui/DynamicIcon';
import { buildInspector } from '@/lib/links/inspector';
import { KIND_META } from '@/lib/links/kindMeta';
import { useCopy } from '@/hooks/useCopy';
import { normalizeText } from '@/lib/utils/strings';

interface PanelProps {
  link: LinkRecord;
  onCopyFormat?: (id: CopyFormatId) => void;
  onQr?: (url: string) => void;
}

/** The Inspector body — one copyable row per link attribute. */
export function LinkInspectorPanel({ link, onCopyFormat, onQr }: PanelProps) {
  const { copyField } = useCopy();
  const fields = useMemo(() => buildInspector(link), [link]);
  const meta = KIND_META[link.kind];
  const primary = normalizeText(link.text) || link.address || link.url;

  const quick: { id: CopyFormatId; label: string }[] =
    link.kind === 'image'
      ? [
          { id: 'url', label: 'URL' },
          { id: 'alt', label: 'Alt' },
          { id: 'image-markdown', label: 'Markdown' },
        ]
      : [
          { id: 'link-text', label: 'Text' },
          { id: 'url', label: 'URL' },
          { id: 'markdown', label: 'Markdown' },
        ];

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 px-4 pb-3 pt-1">
        <span className={clsx('flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/5', meta.className)}>
          <DynamicIcon name={meta.icon} size={20} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{primary}</p>
          <p className="truncate text-xs text-slate-400">
            {meta.label}
            {link.kind === 'link' && ` · ${link.isExternal ? 'External' : 'Internal'}`}
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-100 border-y border-slate-100 dark:divide-white/5 dark:border-white/5">
        {fields.map((field) => (
          <div key={field.key} className="group flex items-center gap-3 px-4 py-2">
            <DynamicIcon name={field.icon} size={15} className="shrink-0 text-slate-400" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{field.label}</p>
              <p className={clsx('truncate text-[13px] text-slate-700 dark:text-slate-200', field.mono && 'font-mono text-[12px]')}>
                {field.value}
              </p>
            </div>
            {field.copyable && (
              <button
                onClick={() => copyField(field.value, `Copied ${field.label}`)}
                className="shrink-0 rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-slate-100 hover:text-brand-600 group-hover:opacity-100 dark:hover:bg-white/10"
                aria-label={`Copy ${field.label}`}
              >
                <Copy size={14} />
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-4 py-3">
        {quick.map((q) => (
          <button key={q.id} onClick={() => onCopyFormat?.(q.id)} className="btn-soft px-2.5 py-1.5 text-xs">
            <Copy size={13} /> {q.label}
          </button>
        ))}
        {(link.kind === 'link' || link.kind === 'file' || link.kind === 'image') && (
          <button onClick={() => onQr?.(link.url)} className="btn-soft px-2.5 py-1.5 text-xs">
            <QrCode size={13} /> QR
          </button>
        )}
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost px-2.5 py-1.5 text-xs"
        >
          <ExternalLink size={13} /> Open
        </a>
      </div>
    </div>
  );
}

interface ModalProps extends PanelProps {
  open: boolean;
  onClose: () => void;
}

/** Inspector rendered as a centered / bottom-sheet modal (popup surface). */
export function LinkInspectorModal({ open, onClose, link, ...rest }: ModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="glass-strong relative z-10 max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl pt-4 shadow-glass-lg sm:rounded-3xl"
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            <div className="flex items-center justify-between px-4 pb-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Link Inspector</p>
              <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <LinkInspectorPanel link={link} {...rest} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
