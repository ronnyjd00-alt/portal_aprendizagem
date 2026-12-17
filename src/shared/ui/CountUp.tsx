import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../theme/theme';

/** Número que conta até o valor quando aparece (XP, ofensiva). */
export function CountUp({ value, ms = 900, format = (n: number) => n.toLocaleString() }: { value: number; ms?: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(prefersReducedMotion() ? value : 0);
  const from = useRef(shown);
  useEffect(() => {
    if (prefersReducedMotion()) return setShown(value);
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(a + (value - a) * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <span>{format(shown)}</span>;
}
