import { useTranslation } from 'react-i18next';
import { Mascot } from '../shared/mascot/Mascot';
import { speak as playVoice, useSpeaking } from '../shared/voice/speak';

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

/** Lê o texto em voz alta usando os MP3s da ElevenLabs quando disponíveis, ou fallback do navegador. */
export function speak(text: string, lang = 'pt') {
  return playVoice(text, lang);
}

export function FoxSays({ text, mood = 'happy', size = 84 }: { text: string; mood?: FoxMood; size?: number }) {
  const { i18n } = useTranslation();
  const talking = useSpeaking();
  const lang = i18n.language || 'pt';

  return (
    <div className="fox-says">
      <Mascot mood={mood} size={size} talking={talking} />
      <div className="bubble">
        <p>{text}</p>
        <button className="link-btn" onClick={() => speak(text, lang)} aria-label="Ouvir">
          🔊 ouvir
        </button>
      </div>
    </div>
  );
}
