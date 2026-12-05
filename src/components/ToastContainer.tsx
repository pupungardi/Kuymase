import React from 'react';
import { useBlog } from '../context/BlogContext';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useBlog();

  return (
    <div id="toast-container" className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full">
      <AnimatePresence>
        {toasts.map((toast) => {
          const isSuccess = toast.type === 'success';
          const isError = toast.type === 'error';
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              id={`toast-${toast.id}`}
              className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-stone-900 text-stone-100 shadow-xl border border-stone-800 text-sm"
            >
              <div className="flex items-center gap-2.5">
                {isSuccess && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                {isError && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                {!isSuccess && !isError && <Info className="w-4 h-4 text-amber-400 shrink-0" />}
                <span className="font-medium text-stone-200">{toast.message}</span>
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                id={`toast-dismiss-${toast.id}`}
                className="text-stone-400 hover:text-stone-200 transition-colors p-1 rounded-lg hover:bg-stone-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
