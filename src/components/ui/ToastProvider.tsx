import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, AlertOctagon, Info, X } from 'lucide-react';
import { createId } from '../../lib/ids';
import { cn } from '../../lib/cn';
import type { ToastMessage } from '../../types/safety';
import { ToastContext } from './toastContext';

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = createId('toast');
      setToasts((prev) => [{ ...toast, id }, ...prev.slice(0, 3)]);
      window.setTimeout(() => dismiss(id), 4200);
    },
    [dismiss]
  );

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((toast) => {
          const Icon =
            toast.tone === 'success'
              ? CheckCircle2
              : toast.tone === 'warning'
                ? AlertTriangle
                : toast.tone === 'danger'
                  ? AlertOctagon
                  : Info;

          const toneClass =
            toast.tone === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : toast.tone === 'warning'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                : toast.tone === 'danger'
                  ? 'border-red-500/45 bg-red-500/10 text-red-700 dark:text-red-300'
                  : 'border-sky-500/40 bg-sky-500/10 text-sky-800 dark:text-sky-300';

          return (
            <div
              key={toast.id}
              role="status"
              className={cn(
                'pointer-events-auto animate-slide-up rounded-xl border bg-surface-panel/95 backdrop-blur-md p-3.5 shadow-glass flex items-start gap-3',
                toneClass
              )}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-ink-primary leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="text-[11px] text-ink-secondary mt-0.5 leading-snug">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="p-0.5 rounded hover:bg-surface-elevated text-ink-muted hover:text-ink-primary"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
