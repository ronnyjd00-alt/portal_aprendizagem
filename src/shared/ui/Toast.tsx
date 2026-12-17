import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export function Toast({ open, message, action, onAction, onClose, ms = 5000 }: {
  open: boolean;
  message: string;
  action?: string;
  onAction?: () => void;
  onClose: () => void;
  ms?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(onClose, ms);
    return () => clearTimeout(t);
  }, [open, ms, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="ui-toast" role="status" aria-live="polite" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}>
          <span>{message}</span>
          {action && <button onClick={() => { onAction?.(); onClose(); }}>{action}</button>}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
