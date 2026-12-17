import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { sfx } from '../../engine/sfx';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost';
  block?: boolean;
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({ variant = 'primary', block, loading, icon, children, className = '', onClick, disabled, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`ui-btn ${variant} ${block ? 'block' : ''} ${className}`}
      onClick={(e) => {
        sfx('tap');
        onClick?.(e);
      }}
    >
      {loading ? <span className="spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}
