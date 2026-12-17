// Mascote Rubi desenhada em SVG: custo zero, leve, anima com CSS e escala em qualquer tela.
export type FoxMood = 'happy' | 'thinking' | 'celebrate' | 'sad';

export function Fox({ mood = 'happy', size = 96 }: { mood?: FoxMood; size?: number }) {
  const eyes =
    mood === 'celebrate' ? (
      <>
        <path d="M38 52 q5 -6 10 0" stroke="#2b1a12" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M62 52 q5 -6 10 0" stroke="#2b1a12" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <>
        <ellipse cx="43" cy="53" rx="4.5" ry={mood === 'sad' ? 4 : 5.5} fill="#2b1a12" />
        <ellipse cx="67" cy="53" rx="4.5" ry={mood === 'sad' ? 4 : 5.5} fill="#2b1a12" />
        <circle cx="44.5" cy="51" r="1.6" fill="#fff" />
        <circle cx="68.5" cy="51" r="1.6" fill="#fff" />
      </>
    );
  const mouth =
    mood === 'sad' ? (
      <path d="M49 72 q6 -5 12 0" stroke="#2b1a12" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    ) : mood === 'thinking' ? (
      <path d="M50 71 h10" stroke="#2b1a12" strokeWidth="2.5" strokeLinecap="round" />
    ) : (
      <path d="M48 69 q7 8 14 0" stroke="#2b1a12" strokeWidth="2.5" fill="#e86a6a" strokeLinecap="round" />
    );
  return (
    <svg
      className={`fox fox-${mood}`}
      width={size}
      height={size}
      viewBox="0 0 110 110"
      role="img"
      aria-label="Rubi, a raposa"
    >
      {/* orelhas */}
      <path d="M18 40 L26 6 L46 30 Z" fill="#e8742c" />
      <path d="M92 40 L84 6 L64 30 Z" fill="#e8742c" />
      <path d="M25 33 L28 16 L39 29 Z" fill="#3a2418" />
      <path d="M85 33 L82 16 L71 29 Z" fill="#3a2418" />
      {/* cabeça */}
      <path d="M14 48 Q16 24 55 24 Q94 24 96 48 Q96 72 55 88 Q14 72 14 48 Z" fill="#f08a3c" />
      <path d="M26 58 Q40 60 55 88 Q70 60 84 58 Q80 80 55 92 Q30 80 26 58 Z" fill="#fff4e6" />
      {/* óculos de aviador na testa */}
      <rect x="28" y="28" width="54" height="6" rx="3" fill="#6b4a2f" />
      <circle cx="42" cy="31" r="8" fill="#8fd3e8" stroke="#b9873f" strokeWidth="3" />
      <circle cx="68" cy="31" r="8" fill="#8fd3e8" stroke="#b9873f" strokeWidth="3" />
      <circle cx="39" cy="28" r="2" fill="#fff" opacity=".8" />
      <circle cx="65" cy="28" r="2" fill="#fff" opacity=".8" />
      {eyes}
      {/* bochechas */}
      <ellipse cx="33" cy="64" rx="5" ry="3" fill="#ff9e9e" opacity=".6" />
      <ellipse cx="77" cy="64" rx="5" ry="3" fill="#ff9e9e" opacity=".6" />
      {/* focinho */}
      <ellipse cx="55" cy="63" rx="5" ry="3.5" fill="#2b1a12" />
      {mouth}
      {/* cachecol */}
      <path d="M24 86 Q55 100 86 86 L88 96 Q55 110 22 96 Z" fill="#2ab3a6" />
      <rect x="66" y="92" width="9" height="16" rx="3" fill="#1f948a" />
    </svg>
  );
}

/** Lê o texto em voz alta com a voz do próprio navegador (Web Speech API): grátis e offline. */
export function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  const clean = text.replace(/[*`#]/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '');
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'pt-BR';
  u.rate = 1.05;
  u.pitch = 1.2;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('pt'));
  if (voice) u.voice = voice;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

export function FoxSays({ text, mood = 'happy', size = 84 }: { text: string; mood?: FoxMood; size?: number }) {
  return (
    <div className="fox-says">
      <Fox mood={mood} size={size} />
      <div className="bubble">
        <p>{text}</p>
        <button className="link-btn" onClick={() => speak(text)} aria-label="Ouvir">
          🔊 ouvir
        </button>
      </div>
    </div>
  );
}
