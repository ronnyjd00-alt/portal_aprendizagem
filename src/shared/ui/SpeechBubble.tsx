import { AnimatePresence, motion } from 'motion/react';

/** Balão de fala da mascote. Troca de texto com uma animação curta. */
export function SpeechBubble({ text }: { text: string }) {
  return (
    <div aria-live="polite">
      <AnimatePresence mode="wait">
        <motion.div
          key={text}
          className="ui-bubble"
          initial={{ opacity: 0, y: 6, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
        >
          {text}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
