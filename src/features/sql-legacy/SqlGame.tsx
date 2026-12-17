import { useEffect, useState } from 'react';
import '../../styles/app.css';
import { WORLD1, findLesson } from '../../content/sql/world1';
import type { Lesson } from '../../content/types';
import { isGraded } from '../../content/types';
import {
  XP,
  addXp,
  answerReview,
  dueReviews,
  loadProgress,
  recordStars,
  saveProgress,
  scheduleMistake,
  starsFor,
  today,
  type Progress,
} from '../../engine/progress';
import { loadSql } from '../../engine/sql';
import { isMuted, setMuted, sfx } from '../../engine/sfx';
import { Fox, FoxSays } from '../../components/Fox';
import { LessonPlayer, type QueueItem } from '../../components/LessonPlayer';
import { WorldMap } from '../../components/WorldMap';

type Screen =
  | { name: 'hub' }
  | { name: 'map' }
  | { name: 'brief'; levelIndex: number }
  | { name: 'lesson'; lesson: Lesson }
  | { name: 'review'; items: QueueItem[] }
  | { name: 'result'; lesson?: Lesson; mistakes: number; xp: number; streakUp: boolean };

const TRACKS = [
  { id: 'sql', emoji: '🗄️', title: 'SQL & Análise de Dados', desc: 'Do zero ao relatório: consultas reais rodando no navegador.', ready: true },
  { id: 'py', emoji: '🐍', title: 'Python', desc: 'Lógica e dados com código que roda aqui mesmo.', ready: false },
  { id: 'xl', emoji: '📊', title: 'Excel', desc: 'Fórmulas, PROCX e tabelas dinâmicas na prática.', ready: false },
  { id: 'bi', emoji: '📈', title: 'Power BI', desc: 'Modelagem, DAX e storytelling com dados.', ready: false },
  { id: 'en', emoji: '🇺🇸', title: 'Inglês', desc: 'Situações reais de trabalho e viagem.', ready: false },
  { id: 'es', emoji: '🇪🇸', title: 'Espanhol', desc: 'Conversação do dia a dia, sem decoreba.', ready: false },
];

/** Jogo de SQL do protótipo (mapa, lições, revisão). Agora é aberto pela rota /trilha/sql/mapa. */
export function SqlGame({ onHome }: { onHome: () => void }) {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [screen, setScreen] = useState<Screen>({ name: 'map' });
  const [muted, setMute] = useState(isMuted());
  const [streakUpPending, setStreakUpPending] = useState(false);

  useEffect(() => { loadSql(); }, []); // pré-carrega o SQLite enquanto o aluno navega
  useEffect(() => saveProgress(progress), [progress]);

  const xpToday = progress.xpByDay[today()] ?? 0;
  const due = dueReviews(progress);

  const giveXp = (n: number) =>
    setProgress((p) => {
      const r = addXp(p, n);
      if (r.goalReachedNow) setStreakUpPending(true);
      return r.progress;
    });

  const startReview = () => {
    const items: QueueItem[] = due.flatMap((r) => {
      const step = findLesson(r.lessonId)?.steps.find((s) => s.id === r.stepId);
      return step && isGraded(step) ? [{ lessonId: r.lessonId, step }] : [];
    });
    if (items.length) setScreen({ name: 'review', items });
  };

  const hud = (
    <div className="hud">
      <div className={`hud-pill streak ${progress.streak > 0 ? 'on' : ''}`} title="Ofensiva: dias seguidos batendo a meta">
        🔥 {progress.streak}
      </div>
      <div className="hud-pill" title="XP total">⚡ {progress.xpTotal} XP</div>
      <div className="hud-pill goal" title="Meta diária">
        <div className="goal-ring" style={{ ['--p' as string]: Math.min(1, xpToday / progress.dailyGoal) }} />
        {Math.min(xpToday, progress.dailyGoal)}/{progress.dailyGoal}
      </div>
      {progress.freezes > 0 && <div className="hud-pill freeze" title="Protetor de ofensiva: salva um dia perdido">🧊 {progress.freezes}</div>}
      <button className="icon-btn" onClick={() => { setMuted(!muted); setMute(!muted); }} aria-label="Som">
        {muted ? '🔇' : '🔊'}
      </button>
    </div>
  );

  if (screen.name === 'hub') {
    return (
      <div className="app hub">
        <header className="top">
          <div className="brand">🦊 <span>Trilha do Saber</span></div>
          {hud}
        </header>
        <section className="hero">
          <FoxSays
            text={
              progress.xpTotal === 0
                ? 'Oi! Eu sou a Rubi. Aqui você aprende jogando: fases curtas, exercícios de verdade e uma ofensiva para não perder o ritmo. Escolhe uma trilha!'
                : `Que bom te ver de novo! Faltam ${Math.max(0, progress.dailyGoal - xpToday)} XP para a meta de hoje.`
            }
          />
        </section>
        <section className="tracks">
          {TRACKS.map((t) => (
            <button
              key={t.id}
              className={`track ${t.ready ? 'ready' : 'soon'}`}
              onClick={() => t.ready && setScreen({ name: 'map' })}
              disabled={!t.ready}
            >
              <span className="track-emoji">{t.emoji}</span>
              <span className="track-title">{t.title}</span>
              <span className="track-desc">{t.desc}</span>
              <span className={`badge ${t.ready ? 'go' : ''}`}>{t.ready ? 'Jogar agora' : 'Em breve'}</span>
            </button>
          ))}
        </section>
      </div>
    );
  }

  if (screen.name === 'map' || screen.name === 'brief') {
    const level = screen.name === 'brief' ? WORLD1.levels[screen.levelIndex] : null;
    return (
      <div className="app map-screen">
        <header className="top overlay">
          <button className="icon-btn" onClick={onHome} aria-label="Voltar">←</button>
          {hud}
        </header>
        <div className="world-chip">🏰 Mundo 1 · Café da Raposa</div>
        <WorldMap world={WORLD1} stars={progress.stars} onPlay={(i) => { sfx('tap'); setScreen({ name: 'brief', levelIndex: i }); }} />
        <nav className="map-dock">
          <button className="dock-btn" onClick={startReview} disabled={due.length === 0}>
            🔁 Revisão {due.length > 0 && <span className="dot">{due.length}</span>}
          </button>
          <div className="dock-info muted small">
            {due.length === 0 ? 'Erros viram revisão no dia seguinte' : 'Revisar dá XP e fixa o conteúdo'}
          </div>
        </nav>
        {level?.lesson && (
          <div className="modal-bg" onClick={() => setScreen({ name: 'map' })}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-head">
                <span className="badge">{level.boss ? '👑 Chefe' : `Fase ${level.number}`}</span>
                <h2>{level.lesson.title}</h2>
                <p className="muted">{level.lesson.subtitle}</p>
              </div>
              <h3>Você vai aprender</h3>
              <ul className="objectives">{level.lesson.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
              <details className="sources">
                <summary>📚 Baseado na documentação oficial</summary>
                <ul>
                  {level.lesson.sources.map((s) => (
                    <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>
                  ))}
                </ul>
              </details>
              <button className="btn primary wide" onClick={() => setScreen({ name: 'lesson', lesson: level.lesson! })}>
                {progress.stars[level.lesson.id] ? 'Jogar de novo' : 'Começar'} · ~5 min
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (screen.name === 'lesson' || screen.name === 'review') {
    const isReview = screen.name === 'review';
    const lesson = screen.name === 'lesson' ? screen.lesson : undefined;
    const items: QueueItem[] = isReview ? screen.items : lesson!.steps.map((step) => ({ lessonId: lesson!.id, step }));
    return (
      <div className="app">
        <LessonPlayer
          key={isReview ? 'review' : lesson!.id}
          title={lesson?.title ?? ''}
          items={items}
          mode={isReview ? 'review' : 'lesson'}
          events={{
            onXp: giveXp,
            onMistake: (l, s) => setProgress((p) => scheduleMistake(p, l, s)),
            onReviewAnswer: (l, s, ok) => setProgress((p) => answerReview(p, l, s, ok)),
            onExit: () => setScreen({ name: 'map' }),
            onFinish: ({ mistakes, xp }) => {
              let bonus = 0;
              if (lesson) {
                bonus = XP.lessonComplete + (mistakes === 0 ? XP.perfectBonus : 0);
                giveXp(bonus);
                setProgress((p) => recordStars(p, lesson.id, starsFor(mistakes)));
              }
              sfx('win');
              setScreen({ name: 'result', lesson, mistakes, xp: xp + bonus, streakUp: false });
            },
          }}
        />
      </div>
    );
  }

  // resultado
  const stars = screen.lesson ? starsFor(screen.mistakes) : 0;
  const streakUp = streakUpPending;
  return (
    <div className="app result-screen">
      <Confetti />
      <Fox mood="celebrate" size={140} />
      <h1>{screen.lesson ? 'Fase concluída!' : 'Revisão concluída!'}</h1>
      {screen.lesson && (
        <div className="big-stars">
          {[0, 1, 2].map((k) => <span key={k} className={k < stars ? 'on' : ''} style={{ animationDelay: `${k * 0.25}s` }}>⭐</span>)}
        </div>
      )}
      <div className="result-cards">
        <div className="rcard"><span>⚡</span><strong>+{screen.xp}</strong><small>XP</small></div>
        <div className="rcard"><span>🎯</span><strong>{screen.mistakes}</strong><small>erros</small></div>
        <div className="rcard"><span>🔥</span><strong>{progress.streak}</strong><small>dias</small></div>
      </div>
      {streakUp && <p className="streak-msg">🔥 Meta do dia batida! Ofensiva em {progress.streak} {progress.streak === 1 ? 'dia' : 'dias'}. Volte amanhã para manter!</p>}
      {!streakUp && xpToday < progress.dailyGoal && (
        <p className="muted">Faltam {progress.dailyGoal - xpToday} XP para a meta de hoje.</p>
      )}
      {screen.mistakes > 0 && screen.lesson && (
        <p className="muted small">Os {screen.mistakes} erro(s) voltam amanhã na Revisão. É assim que o conteúdo fixa.</p>
      )}
      <button className="btn primary wide" onClick={() => { setStreakUpPending(false); setScreen({ name: 'map' }); }}>
        Voltar ao mapa
      </button>
    </div>
  );
}

function Confetti() {
  const colors = ['#ff6f61', '#ffd23f', '#3ec1a7', '#7b3fe4', '#4fa3ff'];
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 40 }).map((_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 10) * 0.12}s`,
            animationDuration: `${2 + (i % 5) * 0.4}s`,
          }}
        />
      ))}
    </div>
  );
}
