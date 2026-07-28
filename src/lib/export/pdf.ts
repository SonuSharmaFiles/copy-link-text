import type { LinkRecord } from '@/types';
import { htmlDocument, type ExportMeta } from './exporters';

/**
 * "Export to PDF" without a heavyweight PDF library: we open the styled HTML
 * document in a new window and invoke the browser's print dialog, where the
 * user can choose "Save as PDF". This yields selectable text and clickable
 * links — far better than a rasterized page — and adds zero dependencies.
 */
export function exportPdf(links: LinkRecord[], meta: ExportMeta): boolean {
  const html = htmlDocument(links, meta).replace(
    '</body>',
    `<script>window.addEventListener('load',function(){setTimeout(function(){window.print();},250);});</script></body>`,
  );

  const win = window.open('', '_blank', 'noopener,noreferrer,width=820,height=1000');
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
