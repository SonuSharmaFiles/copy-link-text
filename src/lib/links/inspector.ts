import type { InspectorField, LinkRecord } from '@/types';
import { parseUrl } from '@/lib/url/domain';
import { fileTypeOf } from './fileTypes';

/**
 * Build the ordered list of Inspector rows for a single link. Only fields with
 * a meaningful value are included, so the panel stays tight regardless of link
 * kind (a plain anchor shows fewer rows than an image or download).
 */
export function buildInspector(link: LinkRecord): InspectorField[] {
  const parts = parseUrl(link.url);
  const fields: InspectorField[] = [];
  const push = (
    key: string,
    label: string,
    value: string | undefined,
    icon: string,
    opts: { copyable?: boolean; mono?: boolean } = {},
  ) => {
    if (value == null || value === '') return;
    fields.push({ key, label, value, icon, copyable: opts.copyable ?? true, mono: opts.mono });
  };

  if (link.kind === 'email') {
    push('address', 'Email Address', link.address, 'AtSign');
    push('text', 'Display Text', link.text, 'Type');
    push('url', 'mailto URL', link.url, 'Link', { mono: true });
    return fields;
  }

  if (link.kind === 'phone') {
    push('address', 'Phone Number', link.address, 'Phone');
    push('text', 'Display Text', link.text, 'Type');
    push('url', 'tel URL', link.url, 'Link', { mono: true });
    return fields;
  }

  // Links, files & images.
  push('text', link.kind === 'image' ? 'Anchor / Alt' : 'Anchor Text', link.text, 'Type');
  push('url', 'Destination URL', link.url, 'Link', { mono: true });
  push('domain', 'Domain', link.domain, 'Globe');
  push('hostname', 'Hostname', link.hostname, 'Server');
  push('protocol', 'Protocol', parts.protocol ? `${parts.protocol}:` : '', 'ShieldCheck');
  push('path', 'Path', parts.path, 'Route', { mono: true });
  push('scope', 'Scope', link.isExternal ? 'External' : 'Internal', 'Compass', { copyable: false });

  if (link.kind === 'image') {
    push('alt', 'Alt Text', link.alt, 'Captions');
    push('filename', 'Filename', link.filename, 'FileImage');
    if (link.width && link.height) {
      push('dimensions', 'Dimensions', `${link.width} × ${link.height}`, 'Ruler', { copyable: false });
    }
  }
  if (link.kind === 'file') {
    push('filename', 'Filename', link.filename, 'FileDown');
    const ft = link.ext ? fileTypeOf(link.ext) : undefined;
    push('filetype', 'File Type', ft ? `${ft.label} (.${link.ext})` : link.ext, 'FileType', { copyable: false });
  }

  push('title', 'Title Attribute', link.title, 'Info');
  push('target', 'Target', link.target, 'SquareArrowOutUpRight', { copyable: false });
  push('rel', 'Rel', link.rel, 'Shield', { copyable: false });
  push('download', 'Download Attribute', link.download, 'Download', { copyable: false });
  push('type', 'Type', link.type, 'FileType', { copyable: false });
  push('length', 'URL Length', `${link.url.length} chars`, 'Ruler', { copyable: false });

  return fields;
}
