import { useEffect, useState } from 'react';
import { useApp } from '../context';
import { SQL_MODULES } from '../content/sql/track';
import { speak, stopVoice } from '../engine/voice';
import { Mascot } from './Mascot';

/**
 * Visão geral da trilha. O "trailer" é uma cena animada em código (custo zero).
 * Quando o vídeo da trilha for gerado, ele entra no lugar de <TrailerScene/> com a mesma narração.
 */
export function Overview({
  done,
  total,
  onStart,
  onBack,
}: {
  done: number;
  total: number;
  onStart: () => void;
  onBack: () => void;
}) {
  const { t, locale } = useApp();
  const [playing, setPlaying] = useState(false);
  return (
    <div className="app overview">
      <header className="top">
        <button className="icon-btn" onClick={() => { stopVoice(); onBack(); }} aria-label={t('common.back')}>←</button>
        <strong>{t('track.sql.title')}</strong>
        <span />
      </header>

      <TrailerScene playing={playing} onToggle={() => setPlaying(!playing)} />

      <section className="ov-pitch">
        <p>{t('ov.sql.pitch')}</p>
        <h3>{t('ov.what')}</h3>
        <ul className="outcomes">
          {(['ov.sql.out1', 'ov.sql.out2', 'ov.sql.out3', 'ov.sql.out4'] as const).map((k, i) => (
            <li key={k} style={{ animationDelay: `${i * 0.08}s` }}>{t(k)}</li>
          ))}
        </ul>
      </section>

      <section className="ov-modules">
        <h3>{t('ov.modules')}</h3>
        <ol className="modules">
          {SQL_MODULES.map((m, i) => (
            <li key={m.id} className={`module ${m.available ? 'open' : 'locked'}`} style={{ animationDelay: `${i * 0.07}s` }}>
              <div className="module-icon">{m.icon}</div>
              <div className="module-body">
                <small className="career">{m.career[locale]}</small>
                <strong>{i + 1}. {m.title[locale]}</strong>
                <span className="muted small">{m.topics[locale]}</span>
                {m.available ? (
                  <div className="module-progress">
                    <div className="bar"><div className="bar-fill" style={{ width: `${(done / total) * 100}%` }} /></div>
                    <small>{t('ov.progress', { done, total })}</small>
                  </div>
                ) : (
                  <small className="muted">🔒 {t('ov.locked')} · {t('ov.levels', { n: m.levels })}</small>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <footer className="player-foot">
        <button className="btn primary wide" onClick={() => { stopVoice(); onStart(); }}>
          {done > 0 ? t('ov.continue') : t('ov.startTrack')}
        </button>
      </footer>
      <span hidden>{locale}</span>
    </div>
  );
}

const TOKENS = ['SELECT', 'FROM', 'WHERE', 'JOIN', 'GROUP BY', 'ORDER BY', 'COUNT(*)', 'LIMIT'];

function TrailerScene({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  const { t, locale, mascot, voice } = useApp();
  const lines = [t('ov.sql.pitch'), t('ov.sql.out1'), t('ov.sql.out2'), t('ov.sql.out3'), t('ov.sql.out4')];
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    if (!playing) return;
    setBeat(0);
    if (voice) speak(lines.join(' '), locale);
    const id = setInterval(() => setBeat((b) => (b + 1) % lines.length), 4200);
    return () => { clearInterval(id); stopVoice(); };
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className={`trailer ${playing ? 'playing' : ''}`} onClick={onToggle}>
      <div className="tr-sky" />
      <div className="tr-hills" />
      {TOKENS.map((tk, i) => (
        <span key={tk} className="tr-token" style={{ left: `${8 + ((i * 37) % 80)}%`, animationDelay: `${i * 0.6}s` }}>{tk}</span>
      ))}
      <div className="tr-table">
        {Array.from({ length: 12 }).map((_, i) => <i key={i} style={{ animationDelay: `${0.4 + i * 0.12}s` }} />)}
      </div>
      <div className="tr-mascot"><Mascot id={mascot} size={110} mood={playing ? 'celebrate' : 'happy'} /></div>
      <div className="tr-caption" key={beat}>{playing ? lines[beat] : ''}</div>
      {!playing && (
        <button className="tr-play" aria-label={t('ov.trailer')}>
          <span>▶</span> {t('ov.trailer')}
        </button>
      )}
    </section>
  );
}
