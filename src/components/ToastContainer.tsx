import React from 'react';
import { useOutreach } from '../store/OutreachContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useOutreach();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const toneStyles =
          toast.tone === 'success'
            ? 'bg-primary text-on-primary border-primary'
            : toast.tone === 'warning'
            ? 'bg-warning-container text-on-warning-container border-outline-strong'
            : toast.tone === 'error'
            ? 'bg-error-container text-on-error-container border-outline-strong'
            : 'bg-surface text-on-surface border-outline-strong';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg border shadow-md text-body-sm ${toneStyles}`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Cerrar aviso"
              className="opacity-70 hover:opacity-100 shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
