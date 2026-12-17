import { useState } from 'react';
import { isGraded, type Step } from '../content/types';
import { XP, comboBonus } from '../engine/progress';
import { sfx } from '../engine/sfx';
import { Mascot } from './Mascot';
import { MascotSays } from './MascotSays';
import { useApp } from '../context';
import { rich } from './RichText';
import { BuildView, ChoiceView, ConceptView, SqlView, type Report } from './Steps';

export interface QueueItem {
  lessonId: string;
  step: Step;
  requeued?: boolean;
}

export interface PlayerEvents {
  onXp: (amount: number) => void;
  onMistake: (lessonId: string, stepId: string) => void;
  onReviewAnswer?: (lessonId: string, stepId: string, correct: boolean) => void;
  onFinish: (summary: { mistakes: number; xp: number }) => void;
  onExit: () => void;
}

export function LessonPlayer({
  title,
  items,
  mode,
  events,
}: {
  title: string;
  items: QueueItem[];
  mode: 'lesson' | 'review';
  events: PlayerEvents;
}) {
  const { t, mascot } = useApp();
  const [queue, setQueue] = useState<QueueItem[]>(items);
  const [idx, setIdx] = useState(0);
  const [report, setReport] = useState<Report | null>(null);
  const [failedHere, setFailedHere] = useState(false); // já errou este passo (vale menos XP)
  const [mistakes, setMistakes] = useState(0);
  const [xp, setXp] = useState(0);
  const [combo, setCombo] = useState(0);
  const [comboFlash, setComboFlash] = useState(false);

  const item = queue[idx];
  const total = queue.length;
  const pct = Math.round((idx / total) * 100);

  const gain = (n: number) => {
    setXp((x) => x + n);
    events.onXp(n);
  };

  const next = () => {
    setReport(null);
    setFailedHere(false);
    if (idx + 1 >= queue.length) {
      events.onFinish({ mistakes, xp });
      return;
    }
    setIdx(idx + 1);
  };

  const onReport = (r: Report) => {
    setReport(r);
    if (r.correct) {
      sfx('correct');
      if (mode === 'review') {
        gain(XP.reviewCorrect);
        events.onReviewAnswer?.(item.lessonId, item.step.id, true);
      } else {
        const firstTry = !failedHere && !item.requeued;
        let amount = firstTry ? XP.correctFirstTry : XP.correctAfterRetry;
        const c = firstTry ? combo + 1 : 0;
        setCombo(c);
        const bonus = comboBonus(c);
        if (bonus) {
          amount += bonus;
          setComboFlash(true);
          sfx('combo');
          setTimeout(() => setComboFlash(false), 1400);
        }
        gain(amount);
      }
      return;
    }
    sfx('wrong');
    setCombo(0);
    if (!failedHere) {
      setMistakes((m) => m + 1);
      if (mode === 'lesson') events.onMistake(item.lessonId, item.step.id);
      else events.onReviewAnswer?.(item.lessonId, item.step.id, false);
    }
    setFailedHere(true);
    // Passo errado (e não "tentar de novo") volta para o fim da fila: só termina quem acerta.
    if (!r.retryable && !item.requeued) {
      setQueue((q) => [...q, { ...item, requeued: true }]);
    }
  };

  const step = item.step;
  const locked = !!report && (report.correct || !report.retryable);

  return (
    <div className="player">
      <header className="player-top">
        <button className="icon-btn" onClick={events.onExit} aria-label={t('common.close')}>✕</button>
        <div className="bar"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
        <div className={`combo ${combo >= 2 ? 'on' : ''} ${comboFlash ? 'flash' : ''}`}>🔥 x{combo}</div>
      </header>
      <div className="player-title muted small">{mode === 'review' ? `🔁 ${t('lesson.review')}` : title}</div>

      <main className="player-body" key={`${idx}-${step.id}`}>
        {item.requeued && <div className="badge again">↩️ {t('lesson.again')}</div>}
        {step.kind === 'intro' && <MascotSays text={step.fox} size={110} auto />}
        {step.kind === 'concept' && <ConceptView step={step} />}
        {(step.kind === 'choice' || step.kind === 'mistake') && <ChoiceView step={step} locked={locked} onReport={onReport} />}
        {step.kind === 'build' && <BuildView step={step} locked={locked} onReport={onReport} />}
        {step.kind === 'sql' && <SqlView step={step} locked={locked} onReport={onReport} />}
        {step.kind === 'recap' && (
          <div className="recap">
            <Mascot id={mascot} mood="celebrate" size={90} />
            <h2>{t('lesson.learned')}</h2>
            <ul>{step.points.map((p, i) => <li key={i}>{rich(p)}</li>)}</ul>
          </div>
        )}
      </main>

      {!isGraded(step) && (
        <footer className="player-foot">
          <button className="btn primary wide" onClick={() => { sfx('tap'); next(); }}>
            {idx + 1 >= total ? t('common.finish') : t('common.continue')}
          </button>
        </footer>
      )}

      {report && (
        <div className={`sheet ${report.correct ? 'ok' : 'bad'}`} role="status">
          <div className="sheet-inner">
            <Mascot id={mascot} mood={report.correct ? 'celebrate' : 'thinking'} size={56} />
            <div className="sheet-text">
              <strong>{report.correct ? pick(t('lesson.praise')) : report.retryable ? t('lesson.almost') : t('lesson.notYet')}</strong>
              {report.message.split('\n').map((l, i) => <p key={i}>{rich(l)}</p>)}
            </div>
          </div>
          {report.retryable && !report.correct ? (
            <button className="btn wide" onClick={() => setReport(null)}>{t('common.tryAgain')}</button>
          ) : (
            <button className={`btn wide ${report.correct ? 'primary' : 'danger'}`} onClick={next}>{t('common.continue')}</button>
          )}
        </div>
      )}
    </div>
  );
}

function pick(list: string) {
  const items = list.split('|');
  return items[Math.floor(Math.random() * items.length)];
}
