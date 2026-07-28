import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Info, TriangleAlert, X } from 'lucide-react';
import { clsx } from 'clsx';
import { uid } from '@/lib/utils/id';

type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  detail?: string;
  kind: ToastKind;
}

interface ToastApi {
  toast: (message: string, opts?: { detail?: string; kind?: ToastKind; duration?: number }) => void;
  success: (message: string, detail?: string) => void;
  error: (message: string, detail?: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const ICONS: Record<ToastKind, typeof Check> = {
  success: Check,
  error: TriangleAlert,
  info: Info,
};

const ACCENT: Record<ToastKind, string> = {
  success: 'text-brand-500',
  error: 'text-rose',
  info: 'text-sky',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    setItems((list) => list.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const toast = useCallback<ToastApi['toast']>(
    (message, opts = {}) => {
      const item: ToastItem = { id: uid('t'), message, detail: opts.detail, kind: opts.kind ?? 'success' };
      setItems((list) => [...list.slice(-3), item]);
      const timer = setTimeout(() => dismiss(item.id), opts.duration ?? 2400);
      timers.current.set(item.id, timer);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      toast,
      success: (message, detail) => toast(message, { detail, kind: 'success' }),
      error: (message, detail) => toast(message, { detail, kind: 'error' }),
    }),
    [toast],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-[100] flex flex-col items-center gap-2 px-3">
        <AnimatePresence>
          {items.map((item) => {
            const Icon = ICONS[item.kind];
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className="glass-strong pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl px-4 py-2.5 shadow-glass-lg"
              >
                <Icon size={18} className={clsx('shrink-0', ACCENT[item.kind])} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {item.message}
                  </p>
                  {item.detail && (
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{item.detail}</p>
                  )}
                </div>
                <button
                  onClick={() => dismiss(item.id)}
                  className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10"
                  aria-label="Dismiss"
                >
                  <X size={14} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
