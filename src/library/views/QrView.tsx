import { useEffect, useState } from 'react';
import type { QrErrorLevel, QrStyle } from '@/types';
import { ViewHeader } from '../components/common';
import { QrCard } from '@/components/QrCard';
import { useSettings } from '@/hooks/useSettings';

interface Props {
  initialValue?: string;
}

const SWATCHES = ['#111827', '#4f46e5', '#0ea5e9', '#14b8a6', '#f43f5e', '#f59e0b', '#ffffff'];

export function QrView({ initialValue }: Props) {
  const { settings } = useSettings();
  const [value, setValue] = useState(initialValue ?? '');
  const [style, setStyle] = useState<QrStyle>(settings.qr);

  // Sync stored defaults once settings load (unless the user already typed).
  useEffect(() => {
    setStyle((s) => ({ ...settings.qr, ...s, fg: s.fg || settings.qr.fg, bg: s.bg || settings.qr.bg }));
  }, [settings.qr]);

  return (
    <div>
      <ViewHeader title="QR Studio" description="Turn any link or text into a styled QR code" icon="QrCode" />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Controls */}
        <div className="card space-y-4 p-4">
          <div>
            <label className="label mb-1 block">Content</label>
            <textarea
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="https://example.com or any text…"
              rows={3}
              className="input resize-none font-mono text-[13px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <ColorField label="Foreground" value={style.fg} onChange={(fg) => setStyle((s) => ({ ...s, fg }))} />
            <ColorField label="Background" value={style.bg} onChange={(bg) => setStyle((s) => ({ ...s, bg }))} />
          </div>

          <div>
            <label className="label mb-1.5 block">Presets</label>
            <div className="flex flex-wrap gap-1.5">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  onClick={() => setStyle((s) => ({ ...s, fg: c, bg: c === '#ffffff' ? '#111827' : '#ffffff' }))}
                  className="h-6 w-6 rounded-lg border border-slate-200 dark:border-white/10"
                  style={{ background: c }}
                  aria-label={`Use ${c}`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label mb-1 block">Size · {style.size}px</label>
              <input
                type="range"
                min={160}
                max={640}
                step={16}
                value={style.size}
                onChange={(e) => setStyle((s) => ({ ...s, size: Number(e.target.value) }))}
                className="w-full accent-brand-600"
              />
            </div>
            <div>
              <label className="label mb-1 block">Margin · {style.margin}</label>
              <input
                type="range"
                min={0}
                max={8}
                value={style.margin}
                onChange={(e) => setStyle((s) => ({ ...s, margin: Number(e.target.value) }))}
                className="w-full accent-brand-600"
              />
            </div>
          </div>

          <div>
            <label className="label mb-1 block">Error correction</label>
            <div className="flex gap-1.5">
              {(['L', 'M', 'Q', 'H'] as QrErrorLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setStyle((s) => ({ ...s, ecl: lvl }))}
                  className={`chip flex-1 justify-center ${style.ecl === lvl ? 'chip-active' : ''}`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="card flex items-center justify-center p-6">
          <QrCard value={value} style={style} />
        </div>
      </div>
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="label mb-1 block">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-transparent dark:border-white/10"
        />
        <input value={value} onChange={(e) => onChange(e.target.value)} className="input py-1.5 font-mono text-xs" />
      </div>
    </div>
  );
}
