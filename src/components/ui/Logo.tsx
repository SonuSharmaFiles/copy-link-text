import { clsx } from 'clsx';

interface Props {
  size?: number;
  className?: string;
}

/**
 * The brand mark — a woven chain-link glyph in an indigo tile, matching the
 * generated extension icons. Rendered as inline SVG so it stays crisp at any
 * size and inherits no external assets.
 */
export function LogoMark({ size = 28, className }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Copy Link Text"
      className={clsx('shrink-0', className)}
    >
      <defs>
        <linearGradient id="clt-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="96" height="96" rx="24" fill="url(#clt-tile)" />
      <g
        transform="rotate(45 50 50)"
        fill="none"
        stroke="#fff"
        strokeWidth="9"
        strokeLinecap="round"
      >
        <rect x="20" y="38" width="42" height="24" rx="12" />
        <rect x="38" y="38" width="42" height="24" rx="12" />
      </g>
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <div className={clsx('flex items-center gap-2', className)}>
      <LogoMark size={26} />
      <span className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
        Copy Link Text
      </span>
    </div>
  );
}
