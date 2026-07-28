import { useCallback } from 'react';
import type { CopyFormatId, CopySource, LinkItem, PageContext } from '@/types';
import { copyItems, copyRaw, copyTemplate } from '@/lib/copy/copyController';
import { getFormat } from '@/lib/copy/formats';
import { useToast } from '@/components/ui/Toast';
import { pluralize, truncate } from '@/lib/utils/strings';

interface CopyOpts {
  forceClean?: boolean;
  record?: boolean;
  pageContext?: PageContext;
  source?: CopySource;
}

/** Copy helpers wired to toast feedback, shared by the popup and library. */
export function useCopy() {
  const { success, error } = useToast();

  const preview = (text: string) => truncate(text.replace(/\s+/g, ' ').trim(), 60);

  const copy = useCallback(
    async (items: LinkItem[], format: CopyFormatId, opts: CopyOpts = {}) => {
      const outcome = await copyItems(items, format, opts.source ?? 'popup', opts);
      if (outcome.ok) {
        const label = getFormat(format).label;
        success(
          items.length > 1 ? `Copied ${pluralize(items.length, 'link')} · ${label}` : `Copied · ${label}`,
          preview(outcome.text),
        );
      } else {
        error('Copy failed', 'This page may block clipboard access.');
      }
      return outcome;
    },
    [success, error],
  );

  const copyWithTemplate = useCallback(
    async (items: LinkItem[], pattern: string, name: string, opts: CopyOpts = {}) => {
      const outcome = await copyTemplate(items, pattern, name, opts.source ?? 'popup', opts);
      if (outcome.ok) success(`Copied · ${name}`, preview(outcome.text));
      else error('Copy failed');
      return outcome;
    },
    [success, error],
  );

  const copyField = useCallback(
    async (text: string, label = 'Copied') => {
      const ok = await copyRaw(text);
      if (ok) success(label, preview(text));
      else error('Copy failed');
      return ok;
    },
    [success, error],
  );

  return { copy, copyWithTemplate, copyField };
}
