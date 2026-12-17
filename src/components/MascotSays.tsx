import { useEffect } from 'react';
import { useApp } from '../context';
import { speak } from '../engine/voice';
import { Mascot, type Mood } from './Mascot';

export function MascotSays({ text, mood = 'happy', size = 84, auto = false }: { text: string; mood?: Mood; size?: number; auto?: boolean }) {
  const { mascot, locale, voice, t } = useApp();
  useEffect(() => {
    if (auto && voice) speak(text, locale);
  }, [auto, voice, text, locale]);
  return (
    <div className="fox-says">
      <Mascot id={mascot} mood={mood} size={size} />
      <div className="bubble">
        <p>{text}</p>
        <button className="link-btn" onClick={() => speak(text, locale)} aria-label={t('common.listen')}>
          🔊 {t('common.listen')}
        </button>
      </div>
    </div>
  );
}
