import type { LinkKind } from '@/types';

/** Display metadata for each link kind — icon name + accent colour class. */
export const KIND_META: Record<LinkKind, { icon: string; label: string; className: string }> = {
  link: { icon: 'Link', label: 'Link', className: 'text-brand-500' },
  image: { icon: 'Image', label: 'Image', className: 'text-teal' },
  email: { icon: 'Mail', label: 'Email', className: 'text-amber' },
  phone: { icon: 'Phone', label: 'Phone', className: 'text-rose' },
  file: { icon: 'FileDown', label: 'File', className: 'text-sky' },
};
