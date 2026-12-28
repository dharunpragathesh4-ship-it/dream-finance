import React from 'react';
import { useApp } from '../context/AppContext.jsx';

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-4 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 z-50 flex flex-col gap-2.5 sm:max-w-sm sm:w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isSuccess = toast.type === 'success';
        const styles = isError
          ? 'bg-red-50 border-red-300 text-red-900'
          : isSuccess
            ? 'bg-[#E8EFE5] border-[#496B50] text-[#202C24]'
            : 'bg-white border-[#B6C9B2] text-[#202C24]';

        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${styles}`}
          >
            <span className="leading-snug min-w-0 break-words">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 text-[#496B50] hover:text-[#202C24] font-bold leading-none min-w-[28px] min-h-[28px] inline-flex items-center justify-center -mr-1 -mt-0.5 cursor-pointer"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
