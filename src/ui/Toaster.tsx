import { useEffect } from 'react';
import { X } from 'lucide-react';
import { motion } from 'framer-motion';
import { calmTransition } from './motion';
import { useToastStore } from './toast';

const TOAST_DURATION_MS = 6000;

export function Toaster() {
  const toast = useToastStore((s) => s.toast);
  const dismiss = useToastStore((s) => s.dismiss);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(dismiss, TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [toast, dismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="toast-offset pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
    >
      {toast && (
        <motion.div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 rounded-full bg-brand py-2.5 pl-5 pr-3 text-sm font-medium text-background shadow-pop"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={calmTransition}
        >
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              className="font-semibold underline underline-offset-2"
              onClick={() => {
                toast.action?.run();
                dismiss();
              }}
            >
              {toast.action.label}
            </button>
          )}
          <button type="button" onClick={dismiss} aria-label="Fermer le message" className="rounded-full p-1 opacity-70 hover:opacity-100">
            <X size={14} aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </div>
  );
}
