import { useEffect, useRef } from 'react';
import { motion, useAnimationControls } from 'motion/react';
import { Mascot } from '../../shared/mascot/Mascot';
import type { MascotId } from '../../shared/profile';
import type { FoxMood } from '../../components/Fox';

export type CompanionMood = FoxMood;

function isReducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Mascote Bento (coruja) — mesmo estilo da Rubi:
 * contorno marcado, cores chapadas (via tokens CSS em onboarding.css), sombra suave, respira e pisca.
 */
export function BentoSvg({ mood = 'happy', size = 120 }: { mood?: CompanionMood; size?: number }) {
  const eyes =
    mood === 'celebrate' ? (
      <>
        <path d="M36 53 q6 -7 12 0" className="ob-char-stroke" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d="M62 53 q6 -7 12 0" className="ob-char-stroke" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <g className="ob-mascot-blink">
        <circle cx="42" cy="53" r="6" className="ob-char-ink" />
        <circle cx="68" cy="53" r="6" className="ob-char-ink" />
        <circle cx="44" cy="51" r="2" className="ob-char-eye-shine" />
        <circle cx="70" cy="51" r="2" className="ob-char-eye-shine" />
        {mood === 'thinking' && (
          <>
            <path d="M33 43 L49 45" className="ob-char-stroke" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M61 45 L77 42" className="ob-char-stroke" strokeWidth="2.8" strokeLinecap="round" />
          </>
        )}
      </g>
    );

  return (
    <svg
      className={`ob-char ob-bento mood-${mood}`}
      width={size}
      height={size}
      viewBox="0 0 110 110"
      aria-hidden="true"
    >
      {/* orelhas / tufos da coruja */}
      <path d="M22 36 L16 14 L38 24 Z" className="ob-bento-wing ob-char-outline" strokeWidth="3" strokeLinejoin="round" />
      <path d="M88 36 L94 14 L72 24 Z" className="ob-bento-wing ob-char-outline" strokeWidth="3" strokeLinejoin="round" />
      {/* corpo / cabeça redonda */}
      <path
        d="M18 54 Q18 20 55 20 Q92 20 92 54 Q92 92 55 96 Q18 92 18 54 Z"
        className="ob-bento-body ob-char-outline"
        strokeWidth="3.2"
      />
      {/* asas laterais */}
      <path d="M18 58 Q10 72 22 86 Q28 76 26 62 Z" className="ob-bento-wing ob-char-outline" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M92 58 Q100 72 88 86 Q82 76 84 62 Z" className="ob-bento-wing ob-char-outline" strokeWidth="2.6" strokeLinejoin="round" />
      {/* peito creme com penas */}
      <ellipse cx="55" cy="79" rx="22" ry="14" className="ob-bento-belly" />
      <path d="M44 77 q4 4 8 0 M58 77 q4 4 8 0 M51 84 q4 4 8 0" className="ob-bento-feather" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      {/* discos faciais */}
      <circle cx="42" cy="53" r="14" className="ob-bento-face" />
      <circle cx="68" cy="53" r="14" className="ob-bento-face" />
      {/* óculos redondos de estudioso */}
      <circle cx="42" cy="53" r="13.5" fill="none" className="ob-bento-glasses" strokeWidth="3" />
      <circle cx="68" cy="53" r="13.5" fill="none" className="ob-bento-glasses" strokeWidth="3" />
      <path d="M55 53 h1" className="ob-bento-glasses" strokeWidth="3" strokeLinecap="round" />
      {eyes}
      {/* bico */}
      <path d="M50 61 L55 69 L60 61 Z" className="ob-bento-beak ob-char-outline" strokeWidth="2.2" strokeLinejoin="round" />
      {/* gravata / cachecol */}
      <path d="M32 90 Q55 101 78 90 L80 99 Q55 109 30 99 Z" className="ob-bento-scarf ob-char-outline" strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="49" y="92" width="12" height="10" rx="3" className="ob-bento-scarf-knot" />
    </svg>
  );
}

/**
 * Mascote Luna (gata) — mesmo estilo da Rubi:
 * contorno marcado, cores chapadas (via tokens CSS em onboarding.css), sombra suave, respira e pisca.
 */
export function LunaSvg({ mood = 'happy', size = 120 }: { mood?: CompanionMood; size?: number }) {
  const eyes =
    mood === 'celebrate' ? (
      <>
        <path d="M36 52 q5 -6 11 0" className="ob-char-stroke" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d="M63 52 q5 -6 11 0" className="ob-char-stroke" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <g className="ob-mascot-blink">
        <ellipse cx="42" cy="52" rx="5.5" ry="6.2" className="ob-luna-eye" />
        <ellipse cx="68" cy="52" rx="5.5" ry="6.2" className="ob-luna-eye" />
        <ellipse cx="42.5" cy="52" rx="2.6" ry="4.5" className="ob-char-ink" />
        <ellipse cx="68.5" cy="52" rx="2.6" ry="4.5" className="ob-char-ink" />
        <circle cx="44" cy="49.5" r="1.6" className="ob-char-eye-shine" />
        <circle cx="70" cy="49.5" r="1.6" className="ob-char-eye-shine" />
      </g>
    );

  const mouth =
    mood === 'sad' ? (
      <path d="M49 71 q6 -5 12 0" className="ob-char-stroke" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    ) : mood === 'thinking' ? (
      <path d="M50 69 h10" className="ob-char-stroke" strokeWidth="2.5" strokeLinecap="round" />
    ) : (
      <path d="M47 68 q4 5 8 0 q4 5 8 0" className="ob-char-stroke" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    );

  return (
    <svg
      className={`ob-char ob-luna mood-${mood}`}
      width={size}
      height={size}
      viewBox="0 0 110 110"
      aria-hidden="true"
    >
      {/* orelhas pontudas */}
      <path d="M18 44 L23 10 L46 28 Z" className="ob-luna-body ob-char-outline" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M92 44 L87 10 L64 28 Z" className="ob-luna-body ob-char-outline" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M25 36 L27 19 L40 29 Z" className="ob-luna-ear-inner" />
      <path d="M85 36 L83 19 L70 29 Z" className="ob-luna-ear-inner" />
      {/* cabeça */}
      <path
        d="M16 52 Q16 24 55 24 Q94 24 94 52 Q94 84 55 90 Q16 84 16 52 Z"
        className="ob-luna-body ob-char-outline"
        strokeWidth="3.2"
      />
      {/* detalhe de lua crescente na testa */}
      <path d="M57 31 a6 6 0 1 0 0 11 a4.5 4.5 0 1 1 0 -11 Z" className="ob-luna-moon" />
      {/* focinho claro */}
      <ellipse cx="55" cy="67" rx="16" ry="11" className="ob-luna-muzzle" />
      {/* bigodes */}
      <g className="ob-char-stroke" strokeWidth="2" strokeLinecap="round" opacity="0.7">
        <path d="M14 58 L28 60 M13 66 L28 65" />
        <path d="M96 58 L82 60 M97 66 L82 65" />
      </g>
      {eyes}
      {/* nariz */}
      <path d="M51 61 L59 61 L55 66 Z" className="ob-luna-nose" />
      {mouth}
      {/* coleira / lenço com pingente */}
      <path d="M25 87 Q55 99 85 87 L87 96 Q55 108 23 96 Z" className="ob-luna-collar ob-char-outline" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="55" cy="99" r="5" className="ob-luna-tag ob-char-outline" strokeWidth="2" />
    </svg>
  );
}

interface CompanionMascotProps {
  id: MascotId;
  mood?: CompanionMood;
  size?: number;
  celebrateKey?: unknown;
  introHop?: boolean;
}

/**
 * Renderiza o companheiro ativo:
 * - Rubi usa diretamente <Mascot> de src/shared/mascot/Mascot
 * - Bento e Luna usam os SVGs locais com respiração, piscar, olhar seguindo o cursor e pulo.
 */
export function CompanionMascot({
  id,
  mood = 'happy',
  size = 120,
  celebrateKey,
  introHop = false,
}: CompanionMascotProps) {
  const ref = useRef<HTMLDivElement>(null);
  const jump = useAnimationControls();

  useEffect(() => {
    if (id === 'rubi') return;
    const el = ref.current;
    if (!el || isReducedMotion()) return;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      const dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      el.style.setProperty('--look-x', `${Math.max(-1, Math.min(1, dx * 2))}`);
      el.style.setProperty('--look-y', `${Math.max(-1, Math.min(1, dy * 2))}`);
    };
    addEventListener('mousemove', onMove);
    return () => removeEventListener('mousemove', onMove);
  }, [id]);

  useEffect(() => {
    if (id === 'rubi' || celebrateKey === undefined || isReducedMotion()) return;
    jump.start({
      y: [0, -size * 0.24, 0, -size * 0.08, 0],
      rotate: [0, -5, 4, 0],
      transition: { duration: 0.55 },
    });
  }, [id, celebrateKey, jump, size]);

  if (id === 'rubi') {
    const content = <Mascot mood={mood} size={size} celebrateKey={celebrateKey} />;
    if (!introHop || isReducedMotion()) return content;
    return (
      <motion.div
        initial={{ y: 36, opacity: 0, scale: 0.9 }}
        animate={{ y: [36, -14, 0], opacity: 1, scale: [0.9, 1.04, 1] }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        {content}
      </motion.div>
    );
  }

  return (
    <motion.div
      className="mascot"
      animate={jump}
      style={{ width: size, height: size }}
    >
      <div ref={ref} className={`mascot-look mood-${mood}`}>
        <div className="mascot-breathe">
          {id === 'bento' ? <BentoSvg mood={mood} size={size} /> : <LunaSvg mood={mood} size={size} />}
        </div>
      </div>
    </motion.div>
  );
}
