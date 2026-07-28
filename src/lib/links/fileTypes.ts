/** Downloadable / document file-type registry, keyed by lower-case extension. */

export type FileCategory = 'document' | 'image' | 'video' | 'audio' | 'archive' | 'data' | 'code';

export interface FileType {
  label: string;
  category: FileCategory;
  mime: string;
}

export const FILE_TYPES: Record<string, FileType> = {
  pdf: { label: 'PDF', category: 'document', mime: 'application/pdf' },
  doc: { label: 'Word', category: 'document', mime: 'application/msword' },
  docx: { label: 'Word', category: 'document', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  xls: { label: 'Excel', category: 'document', mime: 'application/vnd.ms-excel' },
  xlsx: { label: 'Excel', category: 'document', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  ppt: { label: 'PowerPoint', category: 'document', mime: 'application/vnd.ms-powerpoint' },
  pptx: { label: 'PowerPoint', category: 'document', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' },
  txt: { label: 'Text', category: 'document', mime: 'text/plain' },
  rtf: { label: 'Rich Text', category: 'document', mime: 'application/rtf' },
  csv: { label: 'CSV', category: 'data', mime: 'text/csv' },
  json: { label: 'JSON', category: 'data', mime: 'application/json' },
  xml: { label: 'XML', category: 'data', mime: 'application/xml' },
  zip: { label: 'ZIP', category: 'archive', mime: 'application/zip' },
  rar: { label: 'RAR', category: 'archive', mime: 'application/vnd.rar' },
  '7z': { label: '7-Zip', category: 'archive', mime: 'application/x-7z-compressed' },
  gz: { label: 'Gzip', category: 'archive', mime: 'application/gzip' },
  tar: { label: 'Tar', category: 'archive', mime: 'application/x-tar' },
  dmg: { label: 'Disk Image', category: 'archive', mime: 'application/x-apple-diskimage' },
  exe: { label: 'Executable', category: 'archive', mime: 'application/x-msdownload' },
  png: { label: 'PNG', category: 'image', mime: 'image/png' },
  jpg: { label: 'JPEG', category: 'image', mime: 'image/jpeg' },
  jpeg: { label: 'JPEG', category: 'image', mime: 'image/jpeg' },
  gif: { label: 'GIF', category: 'image', mime: 'image/gif' },
  webp: { label: 'WebP', category: 'image', mime: 'image/webp' },
  svg: { label: 'SVG', category: 'image', mime: 'image/svg+xml' },
  avif: { label: 'AVIF', category: 'image', mime: 'image/avif' },
  mp4: { label: 'MP4', category: 'video', mime: 'video/mp4' },
  webm: { label: 'WebM', category: 'video', mime: 'video/webm' },
  mov: { label: 'QuickTime', category: 'video', mime: 'video/quicktime' },
  mp3: { label: 'MP3', category: 'audio', mime: 'audio/mpeg' },
  wav: { label: 'WAV', category: 'audio', mime: 'audio/wav' },
  ogg: { label: 'Ogg', category: 'audio', mime: 'audio/ogg' },
};

/** Extensions we treat as a "downloadable file" for the file filter. */
export const DOWNLOADABLE = new Set(
  Object.entries(FILE_TYPES)
    .filter(([, t]) => t.category !== 'image')
    .map(([ext]) => ext),
);

export function fileTypeOf(ext: string): FileType | undefined {
  return FILE_TYPES[ext.toLowerCase()];
}
