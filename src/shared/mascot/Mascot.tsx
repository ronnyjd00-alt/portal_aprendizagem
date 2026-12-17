import { useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'motion/react';
import { Fox, type FoxMood } from '../../components/Fox';
import { prefersReducedMotion } from '../theme/theme';
import './mascot.css';

const TALK_INTERVAL_MS = 140;

/**
 * Mascote viva: respira, pisca, olha na direção do cursor, comemora e anima a fala (talking).
 * Usa as ilustrações WebP da Rubi e respeita prefers-reduced-motion.
 */
export function Mascot({
  mood = 'happy',
  size = 120,
  celebrateKey,
  talking = false,
}: {
  mood?: FoxMood;
  size?: number;
  celebrateKey?: unknown;
  talking?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const jump = useAnimationControls();
  const [mouthOpen, setMouthOpen] = useState(false);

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

  useEffect(() => {
    if (!talking) {
      setMouthOpen(false);
      return;
    }
    // Pré-carrega os dois quadros de fala para alternar sem piscar
    if (typeof Image !== 'undefined') {
      const a = new Image();
      a.src = '/mascot/rubi/talk-a-512.webp';
      const b = new Image();
      b.src = '/mascot/rubi/talk-b-512.webp';
    }
    if (prefersReducedMotion()) {
      setMouthOpen(false);
      return;
    }
    setMouthOpen(true);
    const id = window.setInterval(() => {
      setMouthOpen((open) => !open);
    }, TALK_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [talking]);

  const activeMood: FoxMood = talking ? (mouthOpen ? 'talk-b' : 'talk-a') : mood;

  return (
    <motion.div className="mascot" animate={jump} style={{ width: size, height: size }}>
      <div ref={ref} className={`mascot-look mood-${activeMood}`}>
        <div className="mascot-breathe">
          <div className="mascot-blink">
            <Fox mood={activeMood} size={size} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
