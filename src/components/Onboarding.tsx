import { useState } from 'react';
import { LOCALES, type Locale } from '../i18n';
import { useApp } from '../context';
import { MASCOTS, Mascot, mascotName, type MascotId } from './Mascot';
import { PLACEMENT, placementResult } from '../content/sql/placement';
import type { SqlLevel } from '../engine/profile';
import { sfx } from '../engine/sfx';
import { SqlCode } from './SqlBits';

export interface OnboardingResult {
  name: string;
  mascot: MascotId;
  locale: Locale;
  dailyGoal: number;
  sqlLevel: SqlLevel;
  placedOut: string[];
}

const GOALS = [
  { xp: 30, key: 'onb.goal.casual', min: 3, icon: '🌱' },
  { xp: 50, key: 'onb.goal.regular', min: 5, icon: '🔥' },
  { xp: 100, key: 'onb.goal.serious', min: 10, icon: '🚀' },
] as const;

type Stage = 'welcome' | 'name' | 'mascot' | 'goal' | 'level' | 'test' | 'result';
const ORDER: Stage[] = ['welcome', 'name', 'mascot', 'goal', 'level', 'test', 'result'];

export function Onboarding({
  locale,
  onLocale,
  mascot,
  onMascot,
  onDone,
}: {
  locale: Locale;
  onLocale: (l: Locale) => void;
  mascot: MascotId;
  onMascot: (m: MascotId) => void;
  onDone: (r: OnboardingResult) => void;
}) {
  const { t } = useApp();
  const [stage, setStage] = useState<Stage>('welcome');
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(50);
  const [level, setLevel] = useState<SqlLevel>('none');
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [picked, setPicked] = useState<number | null>(null);

  const go = (s: Stage) => { sfx('tap'); setStage(s); };
  const placed = placementResult(answers);
  const step = ORDER.indexOf(stage);
  const finish = () =>
    onDone({ name: name.trim() || mascotName(mascot) + ' fan', mascot, locale, dailyGoal: goal, sqlLevel: level, placedOut: placed });

  return (
    <div className="onb">
      <div className="onb-sky" aria-hidden>
        {Array.from({ length: 14 }).map((_, i) => <i key={i} style={{ left: `${(i * 53) % 100}%`, animationDelay: `${i * 0.4}s` }} />)}
      </div>
      {stage !== 'welcome' && (
        <div className="onb-top">
          <button className="icon-btn" onClick={() => go(ORDER[Math.max(0, step - 1 - (stage === 'result' && level === 'none' ? 1 : 0))])}>←</button>
          <div className="bar"><div className="bar-fill" style={{ width: `${(step / (ORDER.length - 1)) * 100}%` }} /></div>
        </div>
      )}

      <div className="onb-card" key={stage}>
        {stage === 'welcome' && (
          <>
            <div className="onb-hero">
              {MASCOTS.map((m, i) => (
                <div key={m.id} className="onb-hero-m" style={{ animationDelay: `${i * 0.15}s` }}>
                  <Mascot id={m.id} size={i === 1 ? 120 : 92} mood={i === 1 ? 'celebrate' : 'happy'} />
                </div>
              ))}
            </div>
            <h1 className="onb-title">{t('onb.welcome.title')}</h1>
            <p className="onb-text">{t('onb.welcome.text')}</p>
            <div className="onb-langs">
              <span className="muted small">{t('onb.welcome.lang')}</span>
              {LOCALES.map((l) => (
                <button key={l.id} className={`chip ${l.id === locale ? 'on' : ''}`} onClick={() => onLocale(l.id)}>
                  {l.flag} {l.label}
                </button>
              ))}
            </div>
            <button className="btn primary wide" onClick={() => go('name')}>{t('onb.welcome.cta')}</button>
          </>
        )}

        {stage === 'name' && (
          <>
            <h2 className="onb-title">{t('onb.name.title')}</h2>
            <input
              className="onb-input"
              autoFocus
              maxLength={24}
              value={name}
              placeholder={t('onb.name.placeholder')}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && name.trim() && go('mascot')}
            />
            <button className="btn primary wide" disabled={!name.trim()} onClick={() => go('mascot')}>{t('common.continue')}</button>
          </>
        )}

        {stage === 'mascot' && (
          <>
            <h2 className="onb-title">{t('onb.mascot.title')}</h2>
            <p className="onb-text">{t('onb.mascot.text')}</p>
            <div className="mascot-pick">
              {MASCOTS.map((m) => (
                <button
                  key={m.id}
                  className={`mascot-card ${m.id === mascot ? 'on' : ''}`}
                  style={{ ['--mc' as string]: m.color }}
                  onClick={() => { onMascot(m.id); sfx('correct'); }}
                >
                  <div className="mascot-stage"><Mascot id={m.id} size={96} mood={m.id === mascot ? 'celebrate' : 'happy'} /></div>
                  <strong>{m.name}</strong>
                  <span>{m.trait[locale]}</span>
                </button>
              ))}
            </div>
            <button className="btn primary wide" onClick={() => go('goal')}>{t('common.continue')}</button>
          </>
        )}

        {stage === 'goal' && (
          <>
            <h2 className="onb-title">{t('onb.goal.title')}</h2>
            <p className="onb-text">{t('onb.goal.text')}</p>
            <div className="choice-list">
              {GOALS.map((g) => (
                <button key={g.xp} className={`option big ${goal === g.xp ? 'sel' : ''}`} onClick={() => { setGoal(g.xp); sfx('tap'); }}>
                  <span className="opt-icon">{g.icon}</span>
                  <span className="opt-main"><strong>{t(g.key)}</strong><small>{g.xp} XP · {t('onb.goal.min', { min: g.min })}</small></span>
                </button>
              ))}
            </div>
            <button className="btn primary wide" onClick={() => go('level')}>{t('common.continue')}</button>
          </>
        )}

        {stage === 'level' && (
          <>
            <h2 className="onb-title">{t('onb.level.title')}</h2>
            <p className="onb-text">{t('onb.level.text')}</p>
            <div className="choice-list">
              {([
                ['none', '🥚', 'onb.level.none', 'onb.level.noneDesc'],
                ['some', '🐣', 'onb.level.some', 'onb.level.someDesc'],
                ['pro', '🦅', 'onb.level.pro', 'onb.level.proDesc'],
              ] as const).map(([id, icon, k, d]) => (
                <button key={id} className={`option big ${level === id ? 'sel' : ''}`} onClick={() => { setLevel(id); sfx('tap'); }}>
                  <span className="opt-icon">{icon}</span>
                  <span className="opt-main"><strong>{t(k)}</strong><small>{t(d)}</small></span>
                </button>
              ))}
            </div>
            <button
              className="btn primary wide"
              onClick={() => { setAnswers([]); setPicked(null); go(level === 'none' ? 'result' : 'test'); }}
            >
              {t('common.continue')}
            </button>
          </>
        )}

        {stage === 'test' && (() => {
          const i = answers.length;
          const q = PLACEMENT[i];
          const answer = (ok: boolean) => {
            sfx(ok ? 'correct' : 'wrong');
            const next = [...answers, ok];
            setAnswers(next);
            setPicked(null);
            if (!ok || next.length >= PLACEMENT.length) setStage('result');
          };
          return (
            <>
              <span className="badge">{t('onb.placement.title')} · {t('onb.placement.q', { i: i + 1, n: PLACEMENT.length })}</span>
              {i === 0 && <p className="onb-text">{t('onb.placement.text', { n: PLACEMENT.length })}</p>}
              <h2 className="onb-q">{q.question[locale]}</h2>
              {q.code && <SqlCode code={q.code} />}
              <div className="choice-list">
                {q.options.map((o, k) => (
                  <button key={k} className={`option ${picked === k ? 'sel' : ''}`} onClick={() => setPicked(k)}>
                    <code>{o.text[locale]}</code>
                  </button>
                ))}
              </div>
              <div className="row">
                <button className="btn" onClick={() => answer(false)}>{t('onb.placement.dontKnow')}</button>
                <button className="btn primary" disabled={picked === null} onClick={() => answer(!!q.options[picked!].correct)}>
                  {t('common.check')}
                </button>
              </div>
            </>
          );
        })()}

        {stage === 'result' && (
          <>
            <Mascot id={mascot} size={130} mood="celebrate" />
            <h2 className="onb-title">{t('onb.result.title')}</h2>
            <p className="onb-text">
              {placed.length === 0 ? t('onb.result.fromZero') : t('onb.result.skipped', { n: placed.length, start: placed.length + 1 })}
            </p>
            {placed.length > 0 && (
              <div className="placed-dots">
                {PLACEMENT.map((p, k) => <span key={p.lessonId} className={k < placed.length ? 'on' : ''}>{k + 1}</span>)}
              </div>
            )}
            <button className="btn primary wide" onClick={finish}>{t('onb.result.cta')}</button>
          </>
        )}
      </div>
    </div>
  );
}
