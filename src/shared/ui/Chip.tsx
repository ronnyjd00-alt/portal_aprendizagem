import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; static?: boolean };

export function Chip({ selected, static: isStatic, className = '', children, ...rest }: Props) {
  if (isStatic) return <span className={`ui-chip static ${className}`}>{children}</span>;
  return (
    <button type="button" aria-pressed={selected} {...rest} className={`ui-chip ${selected ? 'on' : ''} ${className}`}>
      {children}
    </button>
  );
}
