import { useState } from 'react';
import { isGraded, type Step } from '../content/types';
import { XP, comboBonus } from '../engine/progress';
import { sfx } from '../engine/sfx';
import { Fox, FoxSays } from './Fox';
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
  const [attempt, setAttempt] = useState(0);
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
    setAttempt(0);
    setReport(null);
    setFailedHere(false);
    if (idx + 1 >= queue.length) {
      events.onFinish({ mistakes, xp });
      return;
    }
    setIdx(idx + 1);
  };

  const onReport = (r: Report) => {
    // A repeated miss stays here until corrected. Keep SQL editable after normal errors.
    const retryHere = item.requeued && !r.correct && !r.retryable;
    setReport(retryHere ? { ...r, retryable: true } : r);
    if (r.correct) {
      sfx('correct');
      if (mode === 'review' && (item.requeued || failedHere)) return;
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
        <button className="icon-btn" onClick={events.onExit} aria-label="Sair">✕</button>
        <div className="bar"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
        <div className={`combo ${combo >= 2 ? 'on' : ''} ${comboFlash ? 'flash' : ''}`}>🔥 x{combo}</div>
      </header>
      <div className="player-title muted small">{mode === 'review' ? '🔁 Revisão do dia' : title}</div>

      <main className="player-body" key={`${idx}-${step.id}-${attempt}`}>
        {item.requeued && <div className="badge again">↩️ De novo, agora você consegue!</div>}
        {step.kind === 'intro' && <FoxSays text={step.fox} size={110} />}
        {step.kind === 'concept' && <ConceptView step={step} />}
        {(step.kind === 'choice' || step.kind === 'mistake') && <ChoiceView rotation={(item.requeued ? 1 : 0) + attempt} step={step} locked={locked} onReport={onReport} />}
        {step.kind === 'build' && <BuildView step={step} locked={locked} onReport={onReport} />}
        {step.kind === 'sql' && <SqlView lessonId={item.lessonId} repeated={!!item.requeued} step={step} locked={locked} onReport={onReport} />}
        {step.kind === 'recap' && (
          <div className="recap">
            <Fox mood="celebrate" size={90} />
            <h2>O que você aprendeu</h2>
            <ul>{step.points.map((p, i) => <li key={i}>{rich(p)}</li>)}</ul>
          </div>
        )}
      </main>

      {!isGraded(step) && (
        <footer className="player-foot">
          <button className="btn primary wide" onClick={() => { sfx('tap'); next(); }}>
            {idx + 1 >= total ? 'Concluir' : 'Continuar'}
          </button>
        </footer>
      )}

      {report && (
        <div className={`sheet ${report.correct ? 'ok' : 'bad'}`} role="status">
          <div className="sheet-inner">
            <Fox mood={report.correct ? 'celebrate' : 'oops'} size={64} />
            <div className="sheet-text">
              <strong>{report.correct ? pickPraise() : report.retryable ? 'Quase lá!' : 'Ainda não…'}</strong>
              {report.message.split('\n').map((l, i) => <p key={i}>{rich(l)}</p>)}
            </div>
          </div>
          {report.retryable && !report.correct ? (
            <button className="btn wide" onClick={() => {
              if (step.kind !== 'sql' || report.revealed) setAttempt(a => a + 1);
              setReport(null);
            }}>Tentar de novo</button>
          ) : (
            <button className={`btn wide ${report.correct ? 'primary' : 'danger'}`} onClick={next}>Continuar</button>
          )}
        </div>
      )}
    </div>
  );
}

const PRAISE = ['Mandou bem!', 'Isso aí!', 'Perfeito!', 'Arrasou!', 'Show!', 'Na mosca!'];
function pickPraise() {
  return PRAISE[Math.floor(Math.random() * PRAISE.length)];
}
