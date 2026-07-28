import { useState } from 'react';
import { clsx } from 'clsx';
import { Globe } from 'lucide-react';

interface Props {
  url?: string;
  host?: string;
  size?: number;
  className?: string;
}

/**
 * A favicon with graceful fallback. Prefers an explicit favIconUrl, then
 * Google's favicon service by host, and finally a neutral globe glyph.
 */
export function Favicon({ url, host, size = 16, className }: Props) {
  const [failed, setFailed] = useState(false);
  const src = url || (host ? `https://www.google.com/s2/favicons?domain=${host}&sz=64` : '');

  if (!src || failed) {
    return (
      <span
        className={clsx(
          'inline-flex items-center justify-center rounded-[4px] bg-slate-100 text-slate-400 dark:bg-white/10 dark:text-slate-500',
          className,
        )}
        style={{ width: size, height: size }}
      >
        <Globe size={Math.round(size * 0.72)} />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className={clsx('rounded-[4px] object-contain', className)}
      style={{ width: size, height: size }}
    />
  );
}
