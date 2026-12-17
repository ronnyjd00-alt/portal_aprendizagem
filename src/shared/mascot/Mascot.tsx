import { useEffect, useRef } from 'react';
import { motion, useAnimationControls } from 'motion/react';
import { Fox, type FoxMood } from '../../components/Fox';
import { prefersReducedMotion } from '../theme/theme';
import './mascot.css';

/**
 * Mascote viva: respira, olha na direção do cursor e comemora.
 * Hoje desenha a Rubi. Bento e Luna entram aqui quando o onboarding trouxer a arte deles.
 */
export function Mascot({ mood = 'happy', size = 120, celebrateKey }: { mood?: FoxMood; size?: number; celebrateKey?: unknown }) {
  const ref = useRef<HTMLDivElement>(null);
  const jump = useAnimationControls();

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      const dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      el.style.setProperty('--look-x', `${Math.max(-1, Math.min(1, dx * 2))}`);
      el.style.setProperty('--look-y', `${Math.max(-1, Math.min(1, dy * 2))}`);
    };
    addEventListener('mousemove', onMove);
    return () => removeEventListener('mousemove', onMove);
  }, []);

  useEffect(() => {
    if (celebrateKey === undefined || prefersReducedMotion()) return;
    jump.start({ y: [0, -size * 0.28, 0, -size * 0.1, 0], rotate: [0, -6, 4, 0], transition: { duration: 0.7 } });
  }, [celebrateKey, jump, size]);

  return (
    <motion.div className="mascot" animate={jump} style={{ width: size, height: size }}>
      <div ref={ref} className={`mascot-look mood-${mood}`}>
        <div className="mascot-breathe">
          <Fox mood={mood} size={size} />
        </div>
      </div>
    </motion.div>
  );
}
