import type { ButtonHTMLAttributes } from 'react';
import { motion } from 'motion/react';
import { sfx } from '../../engine/sfx';

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'> & {
  selected: boolean;
  onToggle: () => void;
};

/** Cartão que a pessoa toca para escolher. Borda verde-água, check, vibração e som. */
export function SelectCard({ selected, onToggle, className = '', children, disabled, ...rest }: Props) {
  return (
    <motion.button
      {...rest}
      type="button"
      role="checkbox"
      aria-checked={selected}
      disabled={disabled}
      className={`ui-select ${selected ? 'on' : ''} ${className}`}
      animate={{ scale: selected ? 1.02 : 1 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      onClick={() => {
        if (disabled) return;
        sfx('tap');
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate?.(10);
        onToggle();
      }}
    >
      {selected && <span className="check" aria-hidden>✓</span>}
      {children}
    </motion.button>
  );
}
