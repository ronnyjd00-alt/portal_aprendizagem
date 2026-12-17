// Mascotes desenhados em SVG: custo zero, leves, animados por CSS e nítidos em qualquer tela.
import type { ReactNode } from 'react';

export type MascotId = 'fox' | 'capybara' | 'axolotl';
export type Mood = 'happy' | 'thinking' | 'celebrate' | 'sad';

export const MASCOTS: { id: MascotId; name: string; emoji: string; color: string; trait: Record<'pt' | 'en' | 'es', string> }[] = [
  {
    id: 'fox',
    name: 'Kiko',
    emoji: '🦊',
    color: '#f08a3c',
    trait: { pt: 'Aventureiro e curioso. Adora um desafio.', en: 'Adventurous and curious. Loves a challenge.', es: 'Aventurero y curioso. Ama un buen reto.' },
  },
  {
    id: 'capybara',
    name: 'Capi',
    emoji: '🦫',
    color: '#b07a4f',
    trait: { pt: 'Calmo e paciente. Nunca te deixa desistir.', en: 'Calm and patient. Never lets you give up.', es: 'Tranquilo y paciente. Nunca te deja rendirte.' },
  },
  {
    id: 'axolotl',
    name: 'Lumi',
    emoji: '🦎',
    color: '#ff8fb8',
    trait: { pt: 'Criativa e brilhante. Vê padrões em tudo.', en: 'Creative and bright. Sees patterns everywhere.', es: 'Creativa y brillante. Ve patrones en todo.' },
  },
];

export const mascotName = (id: MascotId) => MASCOTS.find((m) => m.id === id)!.name;

function Eyes({ mood, y = 53, gap = 12, cx = 55 }: { mood: Mood; y?: number; gap?: number; cx?: number }) {
  const l = cx - gap;
  const r = cx + gap;
  if (mood === 'celebrate')
    return (
      <>
        <path d={`M${l - 5} ${y} q5 -6 10 0`} stroke="#2b1a12" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d={`M${r - 5} ${y} q5 -6 10 0`} stroke="#2b1a12" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    );
  const ry = mood === 'sad' ? 4 : 5.5;
  return (
    <g className="blink">
      <ellipse cx={l} cy={y} rx="4.5" ry={ry} fill="#2b1a12" />
      <ellipse cx={r} cy={y} rx="4.5" ry={ry} fill="#2b1a12" />
      <circle cx={l + 1.5} cy={y - 2} r="1.6" fill="#fff" />
      <circle cx={r + 1.5} cy={y - 2} r="1.6" fill="#fff" />
    </g>
  );
}

function Mouth({ mood, y = 69, cx = 55 }: { mood: Mood; y?: number; cx?: number }) {
  if (mood === 'sad') return <path d={`M${cx - 6} ${y + 3} q6 -5 12 0`} stroke="#2b1a12" strokeWidth="2.5" fill="none" strokeLinecap="round" />;
  if (mood === 'thinking') return <path d={`M${cx - 5} ${y + 2} h10`} stroke="#2b1a12" strokeWidth="2.5" strokeLinecap="round" />;
  return <path d={`M${cx - 7} ${y} q7 8 14 0`} stroke="#2b1a12" strokeWidth="2.5" fill="#e86a6a" strokeLinecap="round" />;
}

function FoxArt({ mood }: { mood: Mood }) {
  return (
    <>
      <path d="M18 40 L26 6 L46 30 Z" fill="#e8742c" />
      <path d="M92 40 L84 6 L64 30 Z" fill="#e8742c" />
      <path d="M25 33 L28 16 L39 29 Z" fill="#3a2418" />
      <path d="M85 33 L82 16 L71 29 Z" fill="#3a2418" />
      <path d="M14 48 Q16 24 55 24 Q94 24 96 48 Q96 72 55 88 Q14 72 14 48 Z" fill="#f08a3c" />
      <path d="M26 58 Q40 60 55 88 Q70 60 84 58 Q80 80 55 92 Q30 80 26 58 Z" fill="#fff4e6" />
      <rect x="28" y="28" width="54" height="6" rx="3" fill="#6b4a2f" />
      <circle cx="42" cy="31" r="8" fill="#8fd3e8" stroke="#b9873f" strokeWidth="3" />
      <circle cx="68" cy="31" r="8" fill="#8fd3e8" stroke="#b9873f" strokeWidth="3" />
      <circle cx="39" cy="28" r="2" fill="#fff" opacity=".8" />
      <circle cx="65" cy="28" r="2" fill="#fff" opacity=".8" />
      <Eyes mood={mood} />
      <ellipse cx="33" cy="64" rx="5" ry="3" fill="#ff9e9e" opacity=".6" />
      <ellipse cx="77" cy="64" rx="5" ry="3" fill="#ff9e9e" opacity=".6" />
      <ellipse cx="55" cy="63" rx="5" ry="3.5" fill="#2b1a12" />
      <Mouth mood={mood} />
      <path d="M24 86 Q55 100 86 86 L88 96 Q55 110 22 96 Z" fill="#2ab3a6" />
      <rect x="66" y="92" width="9" height="16" rx="3" fill="#1f948a" />
    </>
  );
}

function CapybaraArt({ mood }: { mood: Mood }) {
  return (
    <>
      <circle cx="26" cy="30" r="8" fill="#8f5f3a" />
      <circle cx="84" cy="30" r="8" fill="#8f5f3a" />
      <rect x="14" y="26" width="82" height="70" rx="34" fill="#b07a4f" />
      <rect x="28" y="54" width="54" height="38" rx="19" fill="#9a6a44" />
      {/* tangerina com folha na cabeça (clássico da capivara) */}
      <circle cx="55" cy="20" r="11" fill="#ff9f1c" />
      <path d="M55 9 q8 -6 12 0 q-6 5 -12 0" fill="#3fb950" />
      <circle cx="51" cy="17" r="2.5" fill="#ffc46b" />
      <Eyes mood={mood} y={48} gap={16} />
      <ellipse cx="46" cy="64" rx="3" ry="2.2" fill="#3a2418" />
      <ellipse cx="64" cy="64" rx="3" ry="2.2" fill="#3a2418" />
      <Mouth mood={mood} y={74} />
      <ellipse cx="26" cy="62" rx="5" ry="3" fill="#ff9e9e" opacity=".55" />
      <ellipse cx="84" cy="62" rx="5" ry="3" fill="#ff9e9e" opacity=".55" />
      <path d="M30 94 h50 v8 a6 6 0 0 1 -6 6 h-38 a6 6 0 0 1 -6 -6 Z" fill="#4f7cff" />
      <rect x="51" y="94" width="8" height="12" rx="2" fill="#ffd23f" />
    </>
  );
}

function AxolotlArt({ mood }: { mood: Mood }) {
  const gill = (x: number, y: number, rot: number) => (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M0 0 q-14 -4 -20 -12 q10 0 20 8 Z" fill="#ff4f9a" />
    </g>
  );
  return (
    <>
      {gill(18, 46, -10)}
      {gill(16, 58, 10)}
      {gill(20, 70, 30)}
      <g transform="translate(110 0) scale(-1 1)">
        {gill(18, 46, -10)}
        {gill(16, 58, 10)}
        {gill(20, 70, 30)}
      </g>
      <ellipse cx="55" cy="60" rx="40" ry="33" fill="#ffb3cf" />
      <ellipse cx="55" cy="74" rx="26" ry="14" fill="#ffd3e3" />
      <path d="M70 26 l4 -9 l4 9 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 Z" fill="#ffd23f" stroke="#f0a020" strokeWidth="1.5" />
      <Eyes mood={mood} y={56} gap={17} />
      <Mouth mood={mood} y={70} />
      <ellipse cx="27" cy="68" rx="5" ry="3" fill="#ff6f9e" opacity=".5" />
      <ellipse cx="83" cy="68" rx="5" ry="3" fill="#ff6f9e" opacity=".5" />
      <path d="M30 92 Q55 104 80 92 L80 100 Q55 112 30 100 Z" fill="#7b3fe4" />
    </>
  );
}

const ART: Record<MascotId, (p: { mood: Mood }) => ReactNode> = {
  fox: FoxArt,
  capybara: CapybaraArt,
  axolotl: AxolotlArt,
};

export function Mascot({ id = 'fox', mood = 'happy', size = 96 }: { id?: MascotId; mood?: Mood; size?: number }) {
  const Art = ART[id];
  return (
    <svg className={`mascot mood-${mood}`} width={size} height={size} viewBox="0 0 110 110" role="img" aria-label={mascotName(id)}>
      <Art mood={mood} />
    </svg>
  );
}
