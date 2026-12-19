import { useSearchParams } from 'react-router-dom';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MapControls, PerformanceMonitor, Stars, useProgress } from '@react-three/drei';
import { useTranslation } from 'react-i18next';
import * as THREE from 'three';
import type { MapControls as MapControlsImpl } from 'three-stdlib';
import '../../styles/app.css';
import { getWorld1, getWorld2 } from '../../content/sql/w1';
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
import { setSqlLang } from '../../engine/sql';
import { isMuted, setMuted, sfx } from '../../engine/sfx';
import { Fox } from '../../components/Fox';
import { LessonPlayer, type QueueItem } from '../../components/LessonPlayer';
import { Button, Card, CountUp, ProgressBar, Sheet, Toast, celebrate } from '../../shared/ui';
import { LangSwitch, ThemeSwitch } from '../../shared/LangThemeSwitch';
import { Mascot } from '../../shared/mascot/Mascot';
import { prefersReducedMotion } from '../../shared/theme/theme';
import { useProfile, type Theme } from '../../shared/profile';
import { buildCityScenery, buildValleyScenery, getWorldPhases, type PhasePoint, type WorldNum } from './layout';
import { AdditiveGlow, BakedTreeShadows, preloadCityModels, preloadValleyModels, PropGroup } from './models';
import {
  AnimatedRiver,
  AtmosphereParticles,
  FutureModulesMist,
  SkyDome,
  ValleyTerrain,
  WindingPathRibbon,
} from './TerrainAndWater';
import { CityGroundAndRoads, CityLandmarks } from './CityWorld';
import { ValleyLandmarks } from './Landmarks';
import { PhaseMarker, RubiWalker, type PhaseState } from './PhaseMarker';
import { hasWebGL } from './webgl';
import {
  detectInitialQuality,
  QUALITY_PRESETS,
  resolveQuality,
  stepQualityDown,
  stepQualityUp,
  type QualityLevel,
  type QualityPreset,
} from './quality';
import './map3d.css';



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

/** Câmera com voo suave até a fase clicada, limites rígidos e invalidação sob demanda. */
function CameraRig({ focus }: { focus: CameraFocus }) {
  const controlsRef = useRef<MapControlsImpl>(null);
  const { camera, invalidate } = useThree();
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
    invalidate();
  }, [focus, camera, reduced, invalidate]);

  useFrame((_, delta) => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    if (animating.current) {
      const k = Math.min(1, delta * 4.2);
      camera.position.lerp(goalPos.current, k);
      ctrl.target.lerp(goalTarget.current, k);
      if (camera.position.distanceTo(goalPos.current) < 0.08) {
        animating.current = false;
      } else {
        invalidate();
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
      onChange={() => invalidate()}
    />
  );
}

/** Controla renderização sob demanda: pausa na aba oculta e limita animações conforme envFps. */
function DemandScheduler({
  envFps,
  active,
  onStats,
}: {
  envFps: number;
  active: boolean;
  onStats?: (stats: { fps: number; calls: number; tris: number }) => void;
}) {
  const { gl, invalidate } = useThree();
  const [visible, setVisible] = useState(
    () => (typeof document !== 'undefined' ? !document.hidden : true),
  );
  const frames = useRef(0);
  const lastSample = useRef(performance.now());

  useEffect(() => {
    const onVis = () => {
      const next = !document.hidden;
      setVisible(next);
      if (next) invalidate();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [invalidate]);

  useEffect(() => {
    if (!visible || !active || envFps <= 0 || prefersReducedMotion()) return;
    invalidate();
    const intervalMs = Math.max(16, Math.round(1000 / envFps));
    const id = window.setInterval(() => {
      invalidate();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [visible, active, envFps, invalidate]);

  useFrame(() => {
    if (!onStats || !import.meta.env.DEV) return;
    frames.current++;
    const now = performance.now();
    if (gl.info.render.calls > 10 && now - lastSample.current >= 400) {
      const fps = Math.round((frames.current * 1000) / (now - lastSample.current));
      frames.current = 0;
      lastSample.current = now;
      onStats({
        fps,
        calls: gl.info.render.calls,
        tris: gl.info.render.triangles,
      });
    }
  });

  return null;
}

/** Iluminação suave + ambiente procedural offline com sombra configurável por nível de qualidade. */
function SceneLighting({
  theme,
  worldNum = 1,
  preset,
}: {
  theme: Theme;
  worldNum?: WorldNum;
  preset: QualityPreset;
}) {
  const isNight = theme === 'night';
  const mapSz = Math.max(256, preset.shadowMapSize || 512);
  const fogColor = worldNum === 2 ? (isNight ? '#0c1324' : '#d8ecfa') : isNight ? '#0e1424' : '#dcecf5';
  return (
    <>
      <fog attach="fog" args={[fogColor, 28, 66]} />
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
        castShadow={preset.shadows}
        position={isNight ? [-12, 18, 10] : [16, 22, 12]}
        intensity={isNight ? 1.2 : 2.15}
        color={isNight ? '#aac4ff' : '#fff0cc'}
        shadow-mapSize={[mapSz, mapSz]}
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
        intensity={0.48}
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
  worldNum,
  preset,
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
  worldNum: WorldNum;
  preset: QualityPreset;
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
  const valleyScenery = useMemo(() => (worldNum === 1 ? buildValleyScenery(1) : null), [worldNum]);
  const cityScenery = useMemo(() => (worldNum === 2 ? buildCityScenery() : null), [worldNum]);
  const visibleTrees = useMemo(() => {
    if (!valleyScenery) return [];
    return valleyScenery.trees.slice(0, Math.ceil(valleyScenery.trees.length * preset.vegetationRatio));
  }, [valleyScenery, preset.vegetationRatio]);
  const visibleFoliage = useMemo(() => {
    if (!valleyScenery) return [];
    return valleyScenery.foliage.slice(0, Math.ceil(valleyScenery.foliage.length * preset.vegetationRatio));
  }, [valleyScenery, preset.vegetationRatio]);
  const isNight = theme === 'night';
  const castTreeShadow = preset.shadows && preset.level !== 'low';

  useEffect(() => {
    onSceneReady();
  }, [onSceneReady]);

  return (
    <>
      <SkyDome theme={theme} worldNum={worldNum} />
      {isNight && preset.particles && <Stars radius={45} depth={20} count={700} factor={2.6} fade={false} />}
      <SceneLighting theme={theme} worldNum={worldNum} preset={preset} />
      {worldNum === 2 && cityScenery ? (
        <>
          <CityGroundAndRoads
            theme={theme}
            phases={phases}
            currentPhaseIndex={currentIndex}
            envFps={preset.envFps}
          />
          <CityLandmarks theme={theme} scenery={cityScenery} preset={preset} />
        </>
      ) : (
        valleyScenery && (
          <>
            <ValleyTerrain theme={theme} worldNum={1} />
            <WindingPathRibbon
              theme={theme}
              worldNum={1}
              phases={phases}
              currentPhaseIndex={currentIndex}
              envFps={preset.envFps}
            />
            <AnimatedRiver theme={theme} worldNum={1} envFps={preset.envFps} />
            <ValleyLandmarks theme={theme} worldNum={1} />
            <FutureModulesMist unlocked={module2Unlocked} theme={theme} />

            <PropGroup items={visibleTrees} castShadow={castTreeShadow} envFps={preset.envFps} />
            {preset.bakedTreeShadows && <BakedTreeShadows trees={visibleTrees} />}
            <PropGroup items={visibleFoliage} castShadow={false} envFps={0} />
            <PropGroup items={valleyScenery.rocks} castShadow={castTreeShadow} envFps={0} />
            <PropGroup items={valleyScenery.stones} castShadow={false} envFps={0} />
            <PropGroup items={valleyScenery.lilies} castShadow={false} envFps={0} />
            <PropGroup items={valleyScenery.lanterns} castShadow={false} envFps={0} />

            {/* Halos luminosos leves (2 lanternas principais perto do rio) no lugar de 7 pointLights */}
            {isNight &&
              valleyScenery.lanterns.slice(0, 2).map((l, i) => (
                <AdditiveGlow
                  key={i}
                  position={[l.position[0], l.position[1] + 0.92, l.position[2]]}
                  scale={1.6}
                  opacity={0.78}
                />
              ))}
          </>
        )
      )}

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
        worldNum={worldNum}
        phases={phases}
        targetIndex={currentIndex}
        walkFromIndex={walkFromIndex}
        onWalkDone={onWalkDone}
      />

      {preset.particles && <AtmosphereParticles theme={theme} worldNum={worldNum} envFps={preset.envFps} />}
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
  economy,
}: {
  worldTitle: string;
  phases: PhasePoint[];
  phaseStates: PhaseState[];
  starsMap: Record<string, number>;
  onSelectPhase: (p: PhasePoint) => void;
  economy?: boolean;
}) {
  const { t } = useTranslation('map3d');
  return (
    <div className="m3d-fallback">
      <img
        src="/models/valley-economy.webp"
        alt=""
        className="m3d-fallback-bg"
        loading="lazy"
        width={1280}
        height={720}
      />
      <div className="m3d-fallback-content">
        <div className="m3d-fallback-head">
          <Mascot mood="happy" size={88} />
          <div>
            <h2>{worldTitle}</h2>
            <p className="t2">{economy ? t('economySub') : t('fallbackSub')}</p>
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
    </div>
  );
}

/** Mapa 3D completo de SQL (/trilha/sql/mapa), integrando qualidade automática e economia de GPU. */
export function SqlMap3DPage({ onHome }: { onHome: () => void }) {
  const { t, i18n } = useTranslation('map3d');
  const lang = toContentLang(i18n.language);
  const [params] = useSearchParams();
  const [activeWorld, setActiveWorld] = useState<1 | 2>(() =>
    params.get('mundo') === '2' ? 2 : 1,
  );
  const world = useMemo(
    () => (activeWorld === 2 ? getWorld2(lang) : getWorld1(lang)),
    [activeWorld, lang],
  );
  const phases = useMemo(() => getWorldPhases(activeWorld, lang), [activeWorld, lang]);
  const profile = useProfile();

  const [detectedQuality] = useState<QualityLevel>(() => detectInitialQuality());
  const [autoQuality, setAutoQuality] = useState<QualityLevel>(detectedQuality);
  const activeQuality = resolveQuality(profile?.mapQuality, autoQuality);
  const preset = QUALITY_PRESETS[activeQuality];
  const [devStats, setDevStats] = useState<{ fps: number; calls: number; tris: number } | null>(null);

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

  const render3d = webglSupported && preset.use3d;
  useEffect(() => {
    if (!render3d) return;
    if (activeWorld === 2) preloadCityModels();
    else preloadValleyModels();
  }, [activeWorld, render3d]);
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
    const allLevels = [...getWorld1(lang).levels, ...getWorld2(lang).levels];
    const items: QueueItem[] = due.flatMap((r) => {
      const lesson = allLevels.find((l) => l.lesson?.id === r.lessonId)?.lesson;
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

  const [requested] = useState(() => params.get('fase'));
  useEffect(() => {
    const phase = phases.find(p => p.level.id === requested);
    if (phase && phaseStates[phase.index] !== 'locked') setBriefIndex(phase.index);
  }, [requested]);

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
    <div className={`ui-root m3d-page ${render3d ? 'is-scene' : 'is-list'}`}>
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
            <span className="m3d-pill">{activeWorld === 2 ? t('module2Badge') : t('moduleBadge')}</span>
            <h1>{world.title}</h1>
          </div>
          <div className="m3d-world-switch" role="group" aria-label={t('phasesNavLabel')}>
            <button
              type="button"
              className={`m3d-world-btn ${activeWorld === 1 ? 'active' : ''}`}
              onClick={() => {
                setActiveWorld(1);
                setBriefIndex(null);
                setWalkFromIndex(null);
                setCameraFocus((prev) => ({ ...OVERVIEW_FOCUS, seq: prev.seq + 1 }));
              }}
            >
              {t('world1Btn')}
            </button>
            <button
              type="button"
              className={`m3d-world-btn ${activeWorld === 2 ? 'active' : ''}`}
              onClick={() => {
                setActiveWorld(2);
                setBriefIndex(null);
                setWalkFromIndex(null);
                setCameraFocus((prev) => ({ ...OVERVIEW_FOCUS, seq: prev.seq + 1 }));
              }}
            >
              {t('world2Btn')}
            </button>
          </div>
        </div>

        <details className="m3d-settings">
          <summary className="m3d-icon-btn" aria-label={t('mapControls')}>⚙</summary>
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
      </details>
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

      {/* Cena 3D adaptativa ou fallback (sem WebGL / modo Economia) */}
      {webglSupported && preset.use3d ? (
        <div className="m3d-canvas-wrap">
          <Canvas
            frameloop="demand"
            shadows={preset.shadows}
            dpr={preset.dpr}
            camera={{ position: OVERVIEW_FOCUS.position, fov: 36, near: 0.5, far: 140 }}
            gl={{ antialias: preset.antialias, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
          >
            <PerformanceMonitor
              onDecline={() => {
                if ((profile?.mapQuality ?? 'auto') === 'auto') {
                  setAutoQuality((q) => stepQualityDown(q));
                }
              }}
              onIncline={() => {
                if ((profile?.mapQuality ?? 'auto') === 'auto') {
                  setAutoQuality((q) => stepQualityUp(q));
                }
              }}
            />
            <Suspense fallback={null}>
              <ValleyScene
                key={activeWorld}
                theme={theme}
                worldNum={activeWorld}
                preset={preset}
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
              <DemandScheduler
                envFps={preset.envFps}
                active={sceneReady}
                onStats={import.meta.env.DEV ? setDevStats : undefined}
              />
            </Suspense>
          </Canvas>
          {import.meta.env.DEV && devStats && (
            <div className="m3d-dev-stats" aria-hidden="true">
              {activeQuality.toUpperCase()} · {devStats.fps} fps · {devStats.calls} calls ·{' '}
              {Math.round(devStats.tris / 1000)}k tris
            </div>
          )}
          <LoadingOverlay ready={sceneReady} />
        </div>
      ) : (
        <NoWebGLFallback
          worldTitle={world.title}
          phases={phases}
          phaseStates={phaseStates}
          starsMap={progress.stars}
          onSelectPhase={handleSelectPhase}
          economy={webglSupported && !preset.use3d}
        />
      )}

      {/* Rodapé com atalho para focar na Rubi, visão geral e revisão do dia */}
      <footer className="m3d-hud-bottom">
        {webglSupported && preset.use3d ? (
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
        ) : <div />}

        {render3d && phases[currentIndex] && (
          <button className="m3d-start ui-chip" onClick={() => handleSelectPhase(phases[currentIndex])}>
            ▶ {t('open')} · {phases[currentIndex].level.number}
          </button>
        )}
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
                {briefPhase.level.boss
                  ? activeWorld === 2
                    ? t('boss2Badge')
                    : t('bossBadge')
                  : t('phaseBadge', { number: briefPhase.level.number })}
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
