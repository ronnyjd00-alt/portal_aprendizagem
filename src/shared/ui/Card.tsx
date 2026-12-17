import { useRef, type HTMLAttributes } from 'react';
import { prefersReducedMotion } from '../theme/theme';

type Props = HTMLAttributes<HTMLDivElement> & {
  /** inclina em 3D seguindo o mouse (só desktop) */
  tilt?: boolean;
};

const MAX_TILT = 6;

export function Card({ tilt, className = '', children, onMouseMove, onMouseLeave, style, ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.MouseEvent<HTMLDivElement>) => {
    onMouseMove?.(e);
    const el = ref.current;
    if (!tilt || !el || prefersReducedMotion()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * MAX_TILT}deg) rotateY(${(x - 0.5) * MAX_TILT}deg)`;
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
  };
  const leave = (e: React.MouseEvent<HTMLDivElement>) => {
    onMouseLeave?.(e);
    if (ref.current) ref.current.style.transform = '';
  };
  return (
    <div
      {...rest}
      ref={ref}
      style={{ transition: 'transform .25s cubic-bezier(.22,1,.36,1), box-shadow .25s', ...style }}
      className={`ui-card ${tilt ? 'tilt' : ''} ${className}`}
      onMouseMove={move}
      onMouseLeave={leave}
    >
      {tilt && <span className="glare" aria-hidden />}
      {children}
    </div>
  );
}
