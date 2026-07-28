import { useMemo } from 'react';
import { Copy, Download, FileCode } from 'lucide-react';
import type { QrStyle } from '@/types';
import { qrPngBlob, qrSvg, qrSvgDataUri } from '@/lib/qr/qrcode';
import { writeImage } from '@/lib/copy/clipboard';
import { downloadBlob, downloadText, slugify } from '@/lib/utils/files';
import { displayHost } from '@/lib/url/domain';
import { useToast } from '@/components/ui/Toast';

interface Props {
  value: string;
  style: QrStyle;
  filenameHint?: string;
}

/** A live QR preview with copy-as-image and SVG/PNG download actions. */
export function QrCard({ value, style, filenameHint }: Props) {
  const { success, error } = useToast();
  const dataUri = useMemo(() => (value ? qrSvgDataUri(value, style) : ''), [value, style]);
  const stem = slugify(filenameHint || displayHost(value) || 'qr', 'qr');

  const copyPng = async () => {
    try {
      const blob = await qrPngBlob(value, style);
      const ok = await writeImage(blob);
      ok ? success('QR copied', 'Pasted as an image') : error('Copy failed', 'Clipboard image not supported here');
    } catch {
      error('Could not generate QR');
    }
  };

  const downloadPng = async () => {
    try {
      downloadBlob(`${stem}-qr.png`, await qrPngBlob(value, style));
      success('Downloaded PNG');
    } catch {
      error('Could not generate PNG');
    }
  };

  const downloadSvg = () => {
    downloadText(`${stem}-qr.svg`, qrSvg(value, style), 'image/svg+xml');
    success('Downloaded SVG');
  };

  if (!value) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-2xl border border-dashed border-slate-300 text-sm text-slate-400 dark:border-white/15">
        Nothing to encode
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-glass-sm dark:border-white/10">
        <img src={dataUri} alt={`QR code for ${value}`} width={200} height={200} className="h-48 w-48" />
      </div>
      <div className="flex w-full items-center gap-2">
        <button onClick={copyPng} className="btn-primary flex-1 py-2 text-xs">
          <Copy size={14} /> Copy
        </button>
        <button onClick={downloadPng} className="btn-soft py-2 text-xs">
          <Download size={14} /> PNG
        </button>
        <button onClick={downloadSvg} className="btn-soft py-2 text-xs">
          <FileCode size={14} /> SVG
        </button>
      </div>
    </div>
  );
}
