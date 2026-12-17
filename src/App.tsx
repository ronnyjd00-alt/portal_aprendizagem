import { Suspense, lazy, useEffect, useMemo, useState, type ReactNode } from 'react';
import { WORLD1, findLesson } from './content/sql/world1';
import type { Lesson } from './content/types';
import { isGraded } from './content/types';
import {
  XP,
  addXp,
  answerReview,
  dueReviews,
  emptyProgress,
  levelOf,
  loadProgress,
  recordStars,
  saveProgress,
  scheduleMistake,
  starsFor,
  today,
  unlockedAchievements,
  type AchievementId,
  type Progress,
} from './engine/progress';
import { loadProfile, saveProfile, type Profile } from './engine/profile';
import { loadSql } from './engine/sql';
import { sfx } from './engine/sfx';
import { stopVoice } from './engine/voice';
import { detectLocale, translate, type Key, type Locale } from './i18n';
import { Ctx, type AppCtx } from './context';
import { Mascot, mascotName, type MascotId } from './components/Mascot';
import { MascotSays } from './components/MascotSays';
import { LessonPlayer, type QueueItem } from './components/LessonPlayer';
import { WorldMap } from './components/WorldMap';
import { Onboarding } from './components/Onboarding';
import { StreakPanel, XpPanel } from './components/Panels';
import { ProfileScreen } from './components/ProfileScreen';
import { Overview } from './components/Overview';
import { SQL_MODULES } from './content/sql/track';

type Screen =
  | { name: 'hub' }
  | { name: 'overview' }
  | { name: 'map' }
  | { name: 'brief'; levelIndex: number }
  | { name: 'lesson'; lesson: Lesson }
  | { name: 'review'; items: QueueItem[] }
  | { name: 'profile' }
  | { name: 'result'; lesson?: Lesson; mistakes: number; xp: number; levelUp?: number; newAch: AchievementId[] };

const TRACKS = [
  { id: 'sql', emoji: '🗄️', ready: true, hue: '#3fb950' },
  { id: 'py', emoji: '🐍', ready: false, hue: '#4f7cff' },
  { id: 'xl', emoji: '📊', ready: false, hue: '#1f9d55' },
  { id: 'bi', emoji: '📈', ready: false, hue: '#f0a020' },
  { id: 'en', emoji: '🇺🇸', ready: false, hue: '#e5534b' },
  { id: 'es', emoji: '🇪🇸', ready: false, hue: '#c94fd6' },
] as const;

const World3D = lazy(() => import('./components/World3D').then((m) => ({ default: m.World3D })));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const LESSONS = WORLD1.levels.flatMap((l) => (l.lesson ? [l.lesson] : []));
const BOSS_IDS = WORLD1.levels.filter((l) => l.boss && l.lesson).map((l) => l.lesson!.id);

export default function App() {
  const [profile, setProfileState] = useState<Profile | null>(() => loadProfile());
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [screen, setScreen] = useState<Screen>({ name: 'hub' });
  const [panel, setPanel] = useState<'streak' | 'xp' | null>(null);
  const [view3d, setView3d] = useState(() => localStorage.getItem('trilha:view') !== '2d' && hasWebGL());
  const [streakUpPending, setStreakUpPending] = useState(false);
  // durante o onboarding, idioma e mascote ainda não estão salvos
  const [draftLocale, setDraftLocale] = useState<Locale>(() => detectLocale());
  const [draftMascot, setDraftMascot] = useState<MascotId>('fox');

  const locale: Locale = profile ? profile.locale ?? detectLocale() : draftLocale;
  const mascot: MascotId = profile?.mascot ?? draftMascot;
  const ctx: AppCtx = useMemo(
    () => ({ locale, mascot, voice: profile?.voice ?? true, t: (k: Key, v?: Record<string, string | number>) => translate(locale, k, v) }),
    [locale, mascot, profile?.voice],
  );
  const t = ctx.t;

  useEffect(() => { loadSql(); }, []);
  useEffect(() => saveProgress(progress), [progress]);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);

  const setProfile = (p: Profile | null) => { setProfileState(p); saveProfile(p); };
  const xpToday = progress.xpByDay[today()] ?? 0;
  const due = dueReviews(progress);
  const doneCount = LESSONS.filter((l) => (progress.stars[l.id] ?? 0) > 0 || progress.placedOut.includes(l.id)).length;

  if (!profile) {
    return (
      <Ctx.Provider value={ctx}>
        <Onboarding
          locale={draftLocale}
          onLocale={setDraftLocale}
          mascot={draftMascot}
          onMascot={setDraftMascot}
          onDone={(r) => {
            setProfile({
              version: 1,
              name: r.name,
              mascot: r.mascot,
              locale: r.locale === detectLocale() ? null : r.locale,
              sqlLevel: r.sqlLevel,
              voice: true,
              createdAt: new Date().toISOString(),
            });
            setProgress((p) => ({ ...p, dailyGoal: r.dailyGoal, placedOut: r.placedOut }));
            sfx('win');
            setScreen({ name: 'overview' });
          }}
        />
      </Ctx.Provider>
    );
  }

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

  const lv = levelOf(progress.xpTotal);
  const hud = (
    <div className="hud">
      <button className={`hud-pill streak ${progress.streak > 0 ? 'on' : ''}`} title={t('hud.streak')} onClick={() => setPanel('streak')}>
        🔥 {progress.streak}
      </button>
      <button className="hud-pill" title={t('hud.xp')} onClick={() => setPanel('xp')}>
        <span className="lv-mini">{lv.level}</span> {progress.xpTotal} XP
      </button>
      <button className="hud-pill goal" title={t('hud.goal')} onClick={() => setPanel('xp')}>
        <span className="goal-ring" style={{ ['--p' as string]: Math.min(1, xpToday / progress.dailyGoal) }} />
        {Math.min(xpToday, progress.dailyGoal)}/{progress.dailyGoal}
      </button>
      <button className="avatar-btn" onClick={() => setScreen({ name: 'profile' })} aria-label={t('profile.title')}>
        <Mascot id={mascot} size={34} />
      </button>
    </div>
  );

  let body: ReactNode;

  if (screen.name === 'hub') {
    const hello =
      progress.xpTotal === 0
        ? t('hub.hello.new', { name: profile.name, mascot: mascotName(mascot) })
        : xpToday >= progress.dailyGoal
          ? t('hub.hello.done', { name: profile.name })
          : t('hub.hello.back', { name: profile.name, xp: progress.dailyGoal - xpToday });
    body = (
      <div className="app hub">
        <header className="top">
          <div className="brand">✨ <span>{t('app.name')}</span></div>
          {hud}
        </header>
        <section className="hero"><MascotSays text={hello} /></section>
        <h3 className="section-title">{t('hub.tracks')}</h3>
        <section className="tracks">
          {TRACKS.map((tr, i) => (
            <button
              key={tr.id}
              className={`track ${tr.ready ? 'ready' : 'soon'}`}
              style={{ ['--hue' as string]: tr.hue, animationDelay: `${i * 0.06}s` }}
              onClick={() => tr.ready && setScreen({ name: 'overview' })}
              disabled={!tr.ready}
            >
              <span className="track-emoji">{tr.emoji}</span>
              <span className="track-title">{t(`track.${tr.id}.title` as Key)}</span>
              <span className="track-desc">{t(`track.${tr.id}.desc` as Key)}</span>
              {tr.ready && (
                <span className="track-progress"><span style={{ width: `${(doneCount / LESSONS.length) * 100}%` }} /></span>
              )}
              <span className={`badge ${tr.ready ? 'go' : ''}`}>{tr.ready ? t('common.playNow') : t('common.soon')}</span>
            </button>
          ))}
        </section>
      </div>
    );
  } else if (screen.name === 'overview') {
    body = <Overview done={doneCount} total={LESSONS.length} onBack={() => setScreen({ name: 'hub' })} onStart={() => setScreen({ name: 'map' })} />;
  } else if (screen.name === 'profile') {
    body = (
      <ProfileScreen
        profile={profile}
        progress={progress}
        bossIds={BOSS_IDS}
        lessonCount={LESSONS.length}
        onBack={() => setScreen({ name: 'hub' })}
        onChange={(c) => setProfile({ ...profile, ...c })}
        onGoal={(g) => setProgress((p) => ({ ...p, dailyGoal: g }))}
        onReset={() => { setProfile(null); setProgress(emptyProgress()); setScreen({ name: 'hub' }); }}
      />
    );
  } else if (screen.name === 'map' || screen.name === 'brief') {
    const level = screen.name === 'brief' ? WORLD1.levels[screen.levelIndex] : null;
    const isDone = (i: number) => {
      const l = WORLD1.levels[i].lesson;
      return !!l && ((progress.stars[l.id] ?? 0) > 0 || progress.placedOut.includes(l.id));
    };
    const mapStates = WORLD1.levels.map((l, i) =>
      isDone(i) ? 'done' : (i === 0 || isDone(i - 1)) && l.lesson ? 'open' : 'locked',
    ) as ('done' | 'open' | 'locked')[];
    body = (
      <div className="app map-screen">
        <header className="top overlay">
          <button className="icon-btn" onClick={() => setScreen({ name: 'overview' })} aria-label={t('common.back')}>←</button>
          {hud}
        </header>
        <div className="world-chip">☕ {t('map.world', { n: 1 })} · {SQL_MODULES[0].title[locale]}</div>
        {view3d ? (
          <Suspense fallback={<div className="world3d loading"><Mascot id={mascot} size={90} mood="thinking" /></div>}>
            <World3D
              world={WORLD1}
              states={mapStates}
              stars={WORLD1.levels.map((l) => (l.lesson ? progress.stars[l.lesson.id] ?? 0 : 0))}
              current={mapStates.findIndex((st, i) => st === 'open' && !!WORLD1.levels[i].lesson)}
              mascot={mascot}
              labels={{ building: t('map.building') }}
              onPlay={(i) => { sfx('tap'); setScreen({ name: 'brief', levelIndex: i }); }}
            />
          </Suspense>
        ) : (
          <WorldMap
            world={WORLD1}
            stars={progress.stars}
            placedOut={progress.placedOut}
            onPlay={(i) => { sfx('tap'); setScreen({ name: 'brief', levelIndex: i }); }}
          />
        )}
        <button
          className="view-toggle"
          onClick={() => { const v = !view3d; setView3d(v); localStorage.setItem('trilha:view', v ? '3d' : '2d'); }}
        >
          {view3d ? '🗺️ 2D' : '🧊 3D'}
        </button>
        <nav className="map-dock">
          <button className="dock-btn" onClick={startReview} disabled={due.length === 0}>
            🔁 {t('map.review')} {due.length > 0 && <span className="dot">{due.length}</span>}
          </button>
          <div className="dock-info muted small">{due.length === 0 ? t('map.reviewEmpty') : t('map.reviewDue')}</div>
        </nav>
        {level?.lesson && (
          <div className="modal-bg" onClick={() => setScreen({ name: 'map' })}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-head">
                <span className="badge">{level.boss ? `👑 ${t('map.boss')}` : t('map.level', { n: level.number })}</span>{' '}
                {progress.placedOut.includes(level.lesson.id) && <span className="badge go">🎓 {t('map.placed')}</span>}
                <h2>{level.lesson.title}</h2>
                <p className="muted">{level.lesson.subtitle}</p>
              </div>
              {locale !== 'pt' && <p className="tip">🌍 {t('map.translating')}</p>}
              <h3>{t('map.learn')}</h3>
              <ul className="objectives">{level.lesson.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
              <details className="sources">
                <summary>📚 {t('map.sources')}</summary>
                <ul>
                  {level.lesson.sources.map((s) => (
                    <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>
                  ))}
                </ul>
              </details>
              <button className="btn primary wide" onClick={() => setScreen({ name: 'lesson', lesson: level.lesson! })}>
                {progress.stars[level.lesson.id] ? t('map.replay') : t('map.play', { min: Math.max(5, Math.round(level.lesson.steps.length * 0.8)) })}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  } else if (screen.name === 'lesson' || screen.name === 'review') {
    const isReview = screen.name === 'review';
    const lesson = screen.name === 'lesson' ? screen.lesson : undefined;
    const items: QueueItem[] = isReview ? screen.items : lesson!.steps.map((step) => ({ lessonId: lesson!.id, step }));
    body = (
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
            onExit: () => { stopVoice(); setScreen({ name: 'map' }); },
            onFinish: ({ mistakes, xp }) => {
              stopVoice();
              sfx('win');
              const before = { level: levelOf(progress.xpTotal).level, ach: unlockedAchievements(progress, BOSS_IDS) };
              let p = progress;
              let bonus = 0;
              if (lesson) {
                bonus = XP.lessonComplete + (mistakes === 0 ? XP.perfectBonus : 0);
                const r = addXp(p, bonus);
                if (r.goalReachedNow) setStreakUpPending(true);
                p = recordStars(r.progress, lesson.id, starsFor(mistakes));
              } else {
                p = { ...p, reviewsDone: p.reviewsDone + 1 };
              }
              const lvAfter = levelOf(p.xpTotal).level;
              const newAch = [...unlockedAchievements(p, BOSS_IDS)].filter((a) => !before.ach.has(a));
              setProgress(p);
              setScreen({ name: 'result', lesson, mistakes, xp: xp + bonus, levelUp: lvAfter > before.level ? lvAfter : undefined, newAch });
            },
          }}
        />
      </div>
    );
  } else {
    const stars = screen.lesson ? starsFor(screen.mistakes) : 0;
    body = (
      <div className="app result-screen">
        <Confetti />
        <Mascot id={mascot} mood="celebrate" size={140} />
        <h1>{screen.lesson ? t('result.lesson') : t('result.review')}</h1>
        {screen.lesson && (
          <div className="big-stars">
            {[0, 1, 2].map((k) => <span key={k} className={k < stars ? 'on' : ''} style={{ animationDelay: `${k * 0.25}s` }}>⭐</span>)}
          </div>
        )}
        <div className="result-cards">
          <div className="rcard"><span>⚡</span><strong>+{screen.xp}</strong><small>XP</small></div>
          <div className="rcard"><span>🎯</span><strong>{screen.mistakes}</strong><small>{t('result.mistakes')}</small></div>
          <button className="rcard" onClick={() => setPanel('streak')}><span>🔥</span><strong>{progress.streak}</strong><small>{t('result.days')}</small></button>
        </div>
        {screen.levelUp && <p className="levelup">🆙 {t('result.levelUp', { n: screen.levelUp })}</p>}
        {screen.newAch.map((a) => (
          <p key={a} className="new-ach">🏅 {t('result.newAch', { a: t(`ach.${a}` as Key) })}</p>
        ))}
        {streakUpPending && <p className="streak-msg">{t('result.streakUp', { n: progress.streak })}</p>}
        {!streakUpPending && xpToday < progress.dailyGoal && <p className="muted">{t('result.toGoal', { xp: progress.dailyGoal - xpToday })}</p>}
        {screen.mistakes > 0 && screen.lesson && <p className="muted small">{t('result.mistakesBack', { n: screen.mistakes })}</p>}
        <button className="btn primary wide" onClick={() => { setStreakUpPending(false); setScreen({ name: 'map' }); }}>
          {t('result.toMap')}
        </button>
      </div>
    );
  }

  return (
    <Ctx.Provider value={ctx}>
      {body}
      {panel === 'streak' && <StreakPanel p={progress} onClose={() => setPanel(null)} />}
      {panel === 'xp' && <XpPanel p={progress} onClose={() => setPanel(null)} />}
    </Ctx.Provider>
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
