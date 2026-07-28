import { memo } from 'react';
import type { LucideProps } from 'lucide-react';
import { ICON_REGISTRY, FALLBACK_ICON } from './icons';

interface Props extends LucideProps {
  /** A lucide-react icon name, e.g. "Link", "Hash", "Sparkles". */
  name: string;
}

/**
 * Resolve a lucide icon by name from the curated registry so format/filter/
 * field definitions can reference icons as plain strings. Falls back to a
 * neutral Link glyph when a name isn't registered.
 */
export const DynamicIcon = memo(function DynamicIcon({ name, ...props }: Props) {
  const Icon = ICON_REGISTRY[name] ?? FALLBACK_ICON;
  return <Icon {...props} />;
});
