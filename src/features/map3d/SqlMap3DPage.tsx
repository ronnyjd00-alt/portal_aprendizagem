import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MapControls, Stars, useProgress } from '@react-three/drei';
import { useTranslation } from 'react-i18next';
import * as THREE from 'three';
import type { MapControls as MapControlsImpl } from 'three-stdlib';
import '../../styles/app.css';
import { getWorld1 } from '../../content/sql/w1';
import type { ContentLang } from '../../content/sql/w1/i18n';
import { isGraded, type Lesson } from '../../content/types';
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
import { loadSql, setSqlLang } from '../../engine/sql';
import { isMuted, setMuted, sfx } from '../../engine/sfx';
import { Fox } from '../../components/Fox';
import { LessonPlayer, type QueueItem } from '../../components/LessonPlayer';
import { Button, Card, CountUp, ProgressBar, Sheet, Toast, celebrate } from '../../shared/ui';
import { LangSwitch, ThemeSwitch } from '../../shared/LangThemeSwitch';
import { Mascot } from '../../shared/mascot/Mascot';
import { prefersReducedMotion } from '../../shared/theme/theme';
import type { Theme } from '../../shared/profile';
import { buildValleyScenery, getModule1Phases, type PhasePoint } from './layout';
import { preloadValleyModels, PropGroup } from './models';
import {
  AnimatedRiver,
  AtmosphereParticles,
  FutureModulesMist,
  SkyDome,
  ValleyTerrain,
  WindingPathRibbon,
} from './TerrainAndWater';
import { ValleyLandmarks } from './Landmarks';
import { PhaseMarker, RubiWalker, type PhaseState } from './PhaseMarker';
import { hasWebGL } from './webgl';
import './map3d.css';

preloadValleyModels();

type Screen =
  | { name: 'map' }
  | { name: 'lesson'; lesson: Lesson; levelIndex: number }
  | { name: 'review'; items: QueueItem[] }
  | {
      name: 'result';
      lesson?: Lesson;
      levelIndex?: number;
      mistakes: number;
      xp: number;
      streakUp: boolean;
    };

interface CameraFocus {
  position: [number, number, number];
  target: [number, number, number];
  seq: number;
}

const OVERVIEW_FOCUS: Omit<CameraFocus, 'seq'> = {
  position: [12.5, 14.5, 19.5],
  target: [-0.4, 0.8, 1.2],
};

function focusForPhase(phase: PhasePoint): Omit<CameraFocus, 'seq'> {
  return {
    position: [phase.x + 5.8, phase.y + 6.4, phase.z + 8.6],
    target: [phase.x, phase.y + 0.5, phase.z],
  };
}

/** Câmera com voo suave até a fase clicada e limites rígidos para não perder o vale. */
function CameraRig({ focus }: { focus: CameraFocus }) {
  const controlsRef = useRef<MapControlsImpl>(null);
  const { camera } = useThree();
  const goalPos = useRef(new THREE.Vector3(...focus.position));
  const goalTarget = useRef(new THREE.Vector3(...focus.target));
  const animating = useRef(false);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    goalPos.current.set(...focus.position);
    goalTarget.current.set(...focus.target);
    if (reduced) {
      camera.position.copy(goalPos.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(goalTarget.current);
        controlsRef.current.update();
      }
      animating.current = false;
    } else {
      animating.current = true;
    }
  }, [focus, camera, reduced]);

  useFrame((_, delta) => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    if (animating.current) {
      const k = Math.min(1, delta * 4.2);
      camera.position.lerp(goalPos.current, k);
      ctrl.target.lerp(goalTarget.current, k);
      if (camera.position.distanceTo(goalPos.current) < 0.08) {
        animating.current = false;
      }
    }
    ctrl.target.x = THREE.MathUtils.clamp(ctrl.target.x, -11, 11);
    ctrl.target.z = THREE.MathUtils.clamp(ctrl.target.z, -16, 13);
    ctrl.target.y = THREE.MathUtils.clamp(ctrl.target.y, 0, 5);
    ctrl.update();
  });

  return (
    <MapControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={6.5}
      maxDistance={32}
      minPolarAngle={0.42}
      maxPolarAngle={Math.PI / 2.28}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
}

/** Iluminação suave + ambiente procedural offline para realçar cores e volumes dos modelos 3D. */
function SceneLighting({ theme }: { theme: Theme }) {
  const isNight = theme === 'night';
  return (
    <>
      <fog attach="fog" args={[isNight ? '#0e1424' : '#dcecf5', 26, 62]} />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="ring"
          intensity={isNight ? 0.45 : 1.1}
          color={isNight ? '#6e93e0' : '#fff4d4'}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={18}
        />
        <Lightformer
          form="circle"
          intensity={isNight ? 0.6 : 1.5}
          color={isNight ? '#ffb547' : '#ffe3a8'}
          position={[10, 8, 8]}
          scale={6}
        />
      </Environment>
      <hemisphereLight
        args={[
          isNight ? '#6285cc' : '#c9ebff',
          isNight ? '#21354f' : '#649e4b',
          isNight ? 1.35 : 1.25,
        ]}
      />
      <ambientLight intensity={isNight ? 0.52 : 0.4} color={isNight ? '#829ed9' : '#fff6e3'} />
      <directionalLight
        castShadow
        position={isNight ? [-12, 18, 10] : [16, 22, 12]}
        intensity={isNight ? 1.2 : 2.15}
        color={isNight ? '#aac4ff' : '#fff0cc'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={2}
        shadow-camera-far={60}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-14, 10, -14]}
        intensity={isNight ? 0.48 : 0.48}
        color={isNight ? '#ffb547' : '#ffd8a8'}
      />
    </>
  );
}

function toContentLang(raw?: string): ContentLang {
  const code = (raw ?? 'pt').slice(0, 2).toLowerCase();
  return code === 'en' || code === 'es' ? code : 'pt';
}

function ValleyScene({
  theme,
  phases,
  phaseStates,
  starsMap,
  currentIndex,
  walkFromIndex,
  onWalkDone,
  selectedIndex,
  module2Unlocked,
  onSelectPhase,
  onSceneReady,
}: {
  theme: Theme;
  phases: PhasePoint[];
  phaseStates: PhaseState[];
  starsMap: Record<string, number>;
  currentIndex: number;
  walkFromIndex: number | null;
  onWalkDone: () => void;
  selectedIndex: number | null;
  module2Unlocked: boolean;
  onSelectPhase: (p: PhasePoint) => void;
  onSceneReady: () => void;
}) {
  const scenery = useMemo(() => buildValleyScenery(), []);
  const isNight = theme === 'night';

  useEffect(() => {
    onSceneReady();
  }, [onSceneReady]);

  return (
    <>
      <SkyDome theme={theme} />
      {isNight && <Stars radius={45} depth={20} count={900} factor={2.8} fade speed={0.4} />}
      <SceneLighting theme={theme} />
      <ValleyTerrain theme={theme} />
      <WindingPathRibbon theme={theme} phases={phases} currentPhaseIndex={currentIndex} />
      <AnimatedRiver theme={theme} />
      <ValleyLandmarks theme={theme} />
      <FutureModulesMist unlocked={module2Unlocked} theme={theme} />

      <PropGroup items={scenery.trees} castShadow />
      <PropGroup items={scenery.foliage} castShadow={false} />
      <PropGroup items={scenery.rocks} castShadow />
      <PropGroup items={scenery.stones} castShadow={false} />
      <PropGroup items={scenery.lilies} castShadow={false} />
      <PropGroup items={scenery.lanterns} castShadow />

      {isNight &&
        scenery.lanterns.slice(0, 7).map((l, i) => (
          <pointLight
            key={i}
            position={[l.position[0], l.position[1] + 0.9, l.position[2]]}
            color="#ffb547"
            intensity={4.4}
            distance={7}
            decay={2}
          />
        ))}

      {phases.map((phase, idx) => (
        <PhaseMarker
          key={phase.level.id}
          phase={phase}
          state={phaseStates[idx]}
          stars={phase.level.lesson ? starsMap[phase.level.lesson.id] ?? 0 : 0}
          selected={selectedIndex === idx}
          onSelect={onSelectPhase}
        />
      ))}

      <RubiWalker
        phases={phases}
        targetIndex={currentIndex}
        walkFromIndex={walkFromIndex}
        onWalkDone={onWalkDone}
      />

      <AtmosphereParticles theme={theme} />
    </>
  );
}

/** Tela de carregamento com a Rubi e progresso real dos modelos 3D. */
function LoadingOverlay({ ready }: { ready: boolean }) {
  const { t } = useTranslation('map3d');
  const { progress } = useProgress();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const id = window.setTimeout(() => setHidden(true), 240);
    return () => window.clearTimeout(id);
  }, [ready]);

  if (hidden) return null;

  const pct = ready ? 100 : Number.isFinite(progress) ? Math.max(8, Math.min(99, Math.round(progress))) : 45;

  return (
    <div className={`m3d-loader ${ready ? 'fade-out' : ''}`} role="status" aria-live="polite">
      <div className="m3d-loader-card">
        <Mascot mood="happy" size={112} />
        <h2>{t('loadingTitle')}</h2>
        <p className="t2">{t('loadingSub')}</p>
        <ProgressBar value={pct / 100} label={t('loadingProgress')} />
        <span className="t2 m3d-loader-pct">{pct}%</span>
      </div>
    </div>
  );
}

/** Fallback acessível em cards quando o aparelho não suporta WebGL. */
function NoWebGLFallback({
  worldTitle,
  phases,
  phaseStates,
  starsMap,
  onSelectPhase,
}: {
  worldTitle: string;
  phases: PhasePoint[];
  phaseStates: PhaseState[];
  starsMap: Record<string, number>;
  onSelectPhase: (p: PhasePoint) => void;
}) {
  const { t } = useTranslation('map3d');
  return (
    <div className="m3d-fallback">
      <div className="m3d-fallback-head">
        <Mascot mood="happy" size={88} />
        <div>
          <h2>{worldTitle}</h2>
          <p className="t2">{t('fallbackSub')}</p>
        </div>
      </div>
      <div className="m3d-fallback-grid">
        {phases.map((phase, idx) => {
          const state = phaseStates[idx];
          const stars = phase.level.lesson ? starsMap[phase.level.lesson.id] ?? 0 : 0;
          return (
            <Card key={phase.level.id} className={`m3d-fallback-card state-${state}`}>
              <div className="m3d-fallback-row">
                <span className="m3d-badge">{state === 'done' ? '★' : state === 'locked' ? '🔒' : phase.level.number}</span>
                <strong>{phase.level.title}</strong>
              </div>
              <p className="t2">{phase.level.lesson?.subtitle}</p>
              <div className="m3d-fallback-foot">
                <span>{state === 'done' ? '★'.repeat(stars) : state === 'current' ? t('statusCurrent') : t('statusLocked')}</span>
                <Button
                  variant={state === 'current' ? 'primary' : 'secondary'}
                  disabled={state === 'locked'}
                  onClick={() => onSelectPhase(phase)}
                >
                  {state === 'done' ? t('replay') : t('open')}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/** Mapa 3D completo de SQL (/trilha/sql/mapa), integrando LessonPlayer e engine/progress.ts. */
export function SqlMap3DPage({ onHome }: { onHome: () => void }) {
  const { t, i18n } = useTranslation('map3d');
  const lang = toContentLang(i18n.language);
  const world = useMemo(() => getWorld1(lang), [lang]);
  const phases = useMemo(() => getModule1Phases(lang), [lang]);

  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [screen, setScreen] = useState<Screen>({ name: 'map' });
  const [muted, setMute] = useState(isMuted());
  const [streakUpPending, setStreakUpPending] = useState(false);

  const [theme, setThemeState] = useState<Theme>(
    () => (document.documentElement.dataset.theme as Theme) || 'night',
  );
  const [briefIndex, setBriefIndex] = useState<number | null>(null);
  const [walkFromIndex, setWalkFromIndex] = useState<number | null>(null);
  const [lockedToast, setLockedToast] = useState('');
  const [sceneReady, setSceneReady] = useState(false);
  const [cameraFocus, setCameraFocus] = useState<CameraFocus>({ ...OVERVIEW_FOCUS, seq: 0 });
  const handleSceneReady = useCallback(() => setSceneReady(true), []);
  const webglSupported = useMemo(() => hasWebGL(), []);

  useEffect(() => {
    setSqlLang(lang);
  }, [lang]);

  useEffect(() => {
    loadSql();
  }, []);
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    const obs = new MutationObserver(() => {
      const next = (document.documentElement.dataset.theme as Theme) || 'night';
      setThemeState(next);
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  // Calcula estados (concluída / atual / bloqueada) exatamente a partir de progress.stars
  const { phaseStates, currentIndex, module2Unlocked } = useMemo(() => {
    const states: PhaseState[] = [];
    let firstUndone = -1;
    for (let i = 0; i < phases.length; i++) {
      const lesson = phases[i].level.lesson;
      const done = Boolean(lesson && (progress.stars[lesson.id] ?? 0) > 0);
      if (done) {
        states.push('done');
      } else if (firstUndone === -1) {
        firstUndone = i;
        states.push('current');
      } else {
        states.push('locked');
      }
    }
    const boss = phases[phases.length - 1]?.level.lesson;
    const bossDone = Boolean(boss && (progress.stars[boss.id] ?? 0) > 0);
    return {
      phaseStates: states,
      currentIndex: firstUndone === -1 ? phases.length - 1 : firstUndone,
      module2Unlocked: bossDone,
    };
  }, [phases, progress.stars]);

  const xpToday = progress.xpByDay[today()] ?? 0;
  const due = dueReviews(progress);

  const giveXp = useCallback((n: number) => {
    setProgress((p) => {
      const r = addXp(p, n);
      if (r.goalReachedNow) setStreakUpPending(true);
      return r.progress;
    });
  }, []);

  const startReview = () => {
    setSqlLang(lang);
    const items: QueueItem[] = due.flatMap((r) => {
      const lesson = world.levels.find((l) => l.lesson?.id === r.lessonId)?.lesson;
      const step = lesson?.steps.find((s) => s.id === r.stepId);
      return step && isGraded(step) ? [{ lessonId: r.lessonId, step }] : [];
    });
    if (items.length) setScreen({ name: 'review', items });
  };

  const handleSelectPhase = useCallback(
    (phase: PhasePoint) => {
      sfx('tap');
      setCameraFocus((prev) => ({ ...focusForPhase(phase), seq: prev.seq + 1 }));
      const state = phaseStates[phase.index];
      if (state === 'locked') {
        setLockedToast(t('lockedToast', { prev: phase.level.number - 1, title: phase.level.title }));
        return;
      }
      setBriefIndex(phase.index);
    },
    [phaseStates, t],
  );

  // Tela de Lição / Revisão (reutilizando LessonPlayer intacto)
  if (screen.name === 'lesson' || screen.name === 'review') {
    const isReview = screen.name === 'review';
    const lesson = screen.name === 'lesson' ? screen.lesson : undefined;
    const levelIndex = screen.name === 'lesson' ? screen.levelIndex : undefined;
    const items: QueueItem[] = isReview
      ? screen.items
      : lesson!.steps.map((step) => ({ lessonId: lesson!.id, step }));

    return (
      <div className="legacy">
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
                celebrate();
                setScreen({
                  name: 'result',
                  lesson,
                  levelIndex,
                  mistakes,
                  xp: xp + bonus,
                  streakUp: false,
                });
              },
            }}
          />
        </div>
      </div>
    );
  }

  // Tela de Resultado após concluir lição/revisão
  if (screen.name === 'result') {
    const stars = screen.lesson ? starsFor(screen.mistakes) : 0;
    const streakUp = streakUpPending;
    return (
      <div className="legacy">
        <div className="app result-screen">
          <Fox mood="celebrate" size={140} />
          <h1>{screen.lesson ? t('lessonDone') : t('reviewDone')}</h1>
          {screen.lesson && (
            <div className="big-stars">
              {[0, 1, 2].map((k) => (
                <span key={k} className={k < stars ? 'on' : ''} style={{ animationDelay: `${k * 0.25}s` }}>
                  ⭐
                </span>
              ))}
            </div>
          )}
          <div className="result-cards">
            <div className="rcard">
              <span>⚡</span>
              <strong>+{screen.xp}</strong>
              <small>XP</small>
            </div>
            <div className="rcard">
              <span>🎯</span>
              <strong>{screen.mistakes}</strong>
              <small>{t('mistakes')}</small>
            </div>
            <div className="rcard">
              <span>🔥</span>
              <strong>{progress.streak}</strong>
              <small>{t('days')}</small>
            </div>
          </div>
          {streakUp && (
            <p className="streak-msg">{t('streakHit', { count: progress.streak })}</p>
          )}
          {!streakUp && xpToday < progress.dailyGoal && (
            <p className="muted">{t('xpRemaining', { xp: progress.dailyGoal - xpToday })}</p>
          )}
          <button
            className="btn primary wide"
            onClick={() => {
              const finishedIdx = screen.levelIndex;
              setStreakUpPending(false);
              setScreen({ name: 'map' });
              if (finishedIdx !== undefined) {
                setWalkFromIndex(finishedIdx);
                const nextPhase = phases[Math.min(finishedIdx + 1, phases.length - 1)];
                setCameraFocus((prev) => ({ ...focusForPhase(nextPhase), seq: prev.seq + 1 }));
                window.setTimeout(() => celebrate(), 250);
              }
            }}
          >
            {t('backToMap')}
          </button>
        </div>
      </div>
    );
  }

  const briefPhase = briefIndex !== null ? phases[briefIndex] : null;
  const briefLesson = briefPhase?.level.lesson;

  return (
    <div className="ui-root m3d-page">
      {/* Topo com voltar, título do mundo, ofensiva, XP, som, idioma e tema */}
      <header className="m3d-hud-top">
        <div className="m3d-hud-left">
          <button
            type="button"
            className="m3d-icon-btn"
            onClick={onHome}
            aria-label={t('backHome')}
          >
            ←
          </button>
          <div className="m3d-hud-title">
            <span className="m3d-pill">{t('moduleBadge')}</span>
            <h1>{world.title}</h1>
          </div>
        </div>

        <div className="m3d-hud-right">
          <div className="m3d-stat-pill streak" title={t('streakTitle')}>
            🔥 <CountUp value={progress.streak} ms={350} />
          </div>
          <div className="m3d-stat-pill xp" title={t('xpTitle')}>
            ⚡ <CountUp value={progress.xpTotal} ms={350} /> XP
          </div>
          <button
            type="button"
            className="m3d-icon-btn"
            onClick={() => {
              setMuted(!muted);
              setMute(!muted);
            }}
            aria-label={muted ? t('unmute') : t('mute')}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <div className="m3d-theme-wrap">
            <LangSwitch />
          </div>
          <div className="m3d-theme-wrap">
            <ThemeSwitch />
          </div>
        </div>
      </header>

      {/* Lista textual oculta para leitores de tela + navegação completa por teclado (Tab + Enter) */}
      <nav className="sr-only" aria-label={t('phasesNavLabel')}>
        <ol>
          {phases.map((phase, idx) => {
            const state = phaseStates[idx];
            return (
              <li key={phase.level.id}>
                <button type="button" onClick={() => handleSelectPhase(phase)}>
                  {t('phaseLabel', { number: phase.level.number })}: {phase.level.title} —{' '}
                  {state === 'done' ? t('statusDone') : state === 'current' ? t('statusCurrent') : t('statusLocked')}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Cena 3D ou fallback automático caso não haja WebGL */}
      {webglSupported ? (
        <div className="m3d-canvas-wrap">
          <Canvas
            shadows
            dpr={[1, 1.5]}
            camera={{ position: OVERVIEW_FOCUS.position, fov: 36, near: 0.5, far: 140 }}
            gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
          >
            <Suspense fallback={null}>
              <ValleyScene
                theme={theme}
                phases={phases}
                phaseStates={phaseStates}
                starsMap={progress.stars}
                currentIndex={currentIndex}
                walkFromIndex={walkFromIndex}
                onWalkDone={() => setWalkFromIndex(null)}
                selectedIndex={briefIndex}
                module2Unlocked={module2Unlocked}
                onSelectPhase={handleSelectPhase}
                onSceneReady={handleSceneReady}
              />
              <CameraRig focus={cameraFocus} />
            </Suspense>
          </Canvas>
          <LoadingOverlay ready={sceneReady} />
        </div>
      ) : (
        <NoWebGLFallback
          worldTitle={world.title}
          phases={phases}
          phaseStates={phaseStates}
          starsMap={progress.stars}
          onSelectPhase={handleSelectPhase}
        />
      )}

      {/* Rodapé com atalho para focar na Rubi, visão geral e revisão do dia */}
      <footer className="m3d-hud-bottom">
        <div className="m3d-presets" role="group" aria-label={t('mapControls')}>
          <button
            type="button"
            className="ui-chip"
            onClick={() => {
              const cur = phases[currentIndex];
              setCameraFocus((prev) => ({ ...focusForPhase(cur), seq: prev.seq + 1 }));
            }}
          >
            🦊 {t('goToRubi')}
          </button>
          <button
            type="button"
            className="ui-chip"
            onClick={() => setCameraFocus((prev) => ({ ...OVERVIEW_FOCUS, seq: prev.seq + 1 }))}
          >
            🗺️ {t('overview')}
          </button>
        </div>

        <div className="m3d-review-dock">
          <Button variant="secondary" disabled={due.length === 0} onClick={startReview}>
            🔁 {t('review')} {due.length > 0 ? `(${due.length})` : ''}
          </Button>
        </div>
      </footer>

      {/* Sheet de briefing da fase selecionada */}
      <Sheet
        open={Boolean(briefLesson)}
        onClose={() => setBriefIndex(null)}
        title={briefLesson?.title}
      >
        {briefPhase && briefLesson && (
          <div className="m3d-brief">
            <div className="m3d-brief-head">
              <span className="m3d-pill">
                {briefPhase.level.boss ? t('bossBadge') : t('phaseBadge', { number: briefPhase.level.number })}
              </span>
              <p className="t2">{briefLesson.subtitle}</p>
            </div>

            <div className="m3d-brief-section">
              <h3>{t('youWillLearn')}</h3>
              <ul className="m3d-objectives">
                {briefLesson.objectives.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>

            <details className="m3d-sources">
              <summary>{t('officialDocs')}</summary>
              <ul>
                {briefLesson.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </details>

            <Button
              block
              onClick={() => {
                const idx = briefPhase.index;
                setSqlLang(lang);
                setBriefIndex(null);
                setScreen({ name: 'lesson', lesson: briefLesson, levelIndex: idx });
              }}
            >
              {progress.stars[briefLesson.id] ? t('playAgain') : t('start')} · {t('durationApprox')}
            </Button>
          </div>
        )}
      </Sheet>

      <Toast
        open={Boolean(lockedToast)}
        message={lockedToast}
        onClose={() => setLockedToast('')}
        ms={3200}
      />
    </div>
  );
}
