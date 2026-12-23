import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useFinance();

  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print-on-report fixed top-16 right-4 left-4 sm:left-auto sm:top-20 sm:right-6 z-[60] flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-neutral-900 dark:bg-[#1B211E] text-white border border-neutral-800 dark:border-[#2A332E] shadow-xl text-sm max-w-sm ml-auto"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.type === 'success' && (
              <CheckCircle2 size={17} className="text-emerald-400 shrink-0" />
            )}
            {toast.type === 'error' && (
              <XCircle size={17} className="text-red-400 shrink-0" />
            )}
            {toast.type === 'info' && (
              <Info size={17} className="text-blue-400 shrink-0" />
            )}
            <span className="truncate font-medium">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-neutral-400 hover:text-white p-1 rounded-lg cursor-pointer shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
