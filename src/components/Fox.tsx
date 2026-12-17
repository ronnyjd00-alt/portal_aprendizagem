// Mascote Rubi ilustrada em WebP (512px e 1024px) com fundo transparente.
export type FoxPose =
  | 'happy'
  | 'talk-a'
  | 'talk-b'
  | 'thinking'
  | 'celebrate'
  | 'oops'
  | 'point'
  | 'sleep'
  | 'avatar';

export type FoxMood =
  | 'happy'
  | 'thinking'
  | 'celebrate'
  | 'sad'
  | 'oops'
  | 'talk-a'
  | 'talk-b'
  | 'point'
  | 'sleep'
  | 'avatar';

const MOOD_TO_POSE: Record<FoxMood, FoxPose> = {
  happy: 'happy',
  thinking: 'thinking',
  celebrate: 'celebrate',
  sad: 'oops',
  oops: 'oops',
  'talk-a': 'talk-a',
  'talk-b': 'talk-b',
  point: 'point',
  sleep: 'sleep',
  avatar: 'avatar',
};

export function Fox({ mood = 'happy', size = 96 }: { mood?: FoxMood; size?: number }) {
  const pose = MOOD_TO_POSE[mood] ?? 'happy';
  const src512 = `/mascot/rubi/${pose}-512.webp`;
  const src1024 = `/mascot/rubi/${pose}-1024.webp`;

  return (
    <img
      className={`fox fox-${mood}`}
      src={src512}
      srcSet={`${src512} 512w, ${src1024} 1024w`}
      sizes={`${size}px`}
      width={size}
      height={size}
      alt="Rubi"
      loading="lazy"
      decoding="async"
      draggable={false}
      style={{ width: size, height: size, objectFit: 'contain' }}
    />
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
