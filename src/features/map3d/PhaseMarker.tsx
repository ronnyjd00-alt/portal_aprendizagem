import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Html } from '@react-three/drei';
import { useTranslation } from 'react-i18next';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../shared/theme/theme';
import { GlbModel } from './models';
import { trailPoint3D, type PhasePoint, type WorldNum } from './layout';

export type PhaseState = 'done' | 'current' | 'locked';

interface PhaseMarkerProps {
  phase: PhasePoint;
  state: PhaseState;
  stars: number;
  selected: boolean;
  onSelect: (phase: PhasePoint) => void;
}

function makeRubiFallbackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#3dd6c6';
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.font = '112px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🦊', 128, 134);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Rubi em pé na fase atual; ao concluir uma fase, comemora pulando e caminha suavemente
 * pela trilha (TRAIL_CURVE_2D) até a próxima fase desbloqueada.
 */
export function RubiWalker({
  worldNum = 1,
  phases,
  targetIndex,
  walkFromIndex,
  onWalkDone,
}: {
  worldNum?: WorldNum;
  phases: PhasePoint[];
  targetIndex: number;
  walkFromIndex: number | null;
  onWalkDone?: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const reduced = prefersReducedMotion();
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const walkProgress = useRef(1);
  const fromT = useRef(phases[Math.min(targetIndex, phases.length - 1)].curveT);
  const toT = useRef(fromT.current);
  const notified = useRef(true);

  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    const url = celebrating ? '/mascot/rubi/celebrate-512.webp' : '/mascot/rubi/happy-512.webp';
    loader.load(
      url,
      (tex) => {
        if (!alive) return;
        tex.colorSpace = THREE.SRGBColorSpace;
        setTexture(tex);
      },
      undefined,
      () => {
        if (!alive) return;
        setTexture(makeRubiFallbackTexture());
      },
    );
    return () => {
      alive = false;
    };
  }, [celebrating]);

  useEffect(() => {
    const dest = phases[Math.min(targetIndex, phases.length - 1)];
    if (walkFromIndex !== null && walkFromIndex !== targetIndex && !reduced) {
      const origin = phases[Math.min(walkFromIndex, phases.length - 1)];
      fromT.current = origin.curveT;
      toT.current = dest.curveT;
      walkProgress.current = 0;
      notified.current = false;
      setCelebrating(true);
    } else {
      fromT.current = dest.curveT;
      toT.current = dest.curveT;
      walkProgress.current = 1;
      notified.current = true;
      setCelebrating(false);
    }
  }, [phases, targetIndex, walkFromIndex, reduced]);

  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return;
    const tClock = clock.getElapsedTime();

    if (walkProgress.current < 1) {
      walkProgress.current = Math.min(1, walkProgress.current + delta * 0.55);
      // Primeiro 0.25s = pulinho comemorativo; restante = caminhada pela curva da trilha
      const moveK = THREE.MathUtils.clamp((walkProgress.current - 0.2) / 0.8, 0, 1);
      const eased = moveK < 0.5 ? 2 * moveK * moveK : 1 - Math.pow(-2 * moveK + 2, 2) / 2;
      const curT = THREE.MathUtils.lerp(fromT.current, toT.current, eased);
      const pt = trailPoint3D(curT, worldNum);
      const hop = Math.abs(Math.sin(walkProgress.current * Math.PI * 7)) * 0.45;
      groupRef.current.position.set(pt.x, pt.y + 1.28 + hop, pt.z);
      if (walkProgress.current >= 1 && !notified.current) {
        notified.current = true;
        setCelebrating(false);
        onWalkDone?.();
      }
      return;
    }

    const dest = phases[Math.min(targetIndex, phases.length - 1)];
    const idleBob = reduced ? 0 : Math.sin(tClock * 2.6) * 0.1;
    groupRef.current.position.set(dest.x, dest.y + 1.28 + idleBob, dest.z);
  });

  if (!texture) return null;

  const initial = phases[Math.min(targetIndex, phases.length - 1)];

  return (
    <group ref={groupRef} position={[initial.x, initial.y + 1.28, initial.z]}>
      <Billboard follow lockX={false} lockY={false} lockZ={false}>
        <mesh>
          <planeGeometry args={[1.68, 1.68]} />
          <meshBasicMaterial map={texture} transparent alphaTest={0.08} />
        </mesh>
      </Billboard>
    </group>
  );
}

/** Marco interativo de cada fase: plataforma de pedra GLB, bandeira quando concluída, brilho na fase atual e etiqueta Html. */
export function PhaseMarker({ phase, state, stars, selected, onSelect }: PhaseMarkerProps) {
  const { t } = useTranslation('map3d');
  const pulseRef = useRef<THREE.Mesh>(null);
  const reduced = prefersReducedMotion();

  useFrame(({ clock }) => {
    if (!pulseRef.current || state !== 'current' || reduced) return;
    const s = 1 + Math.sin(clock.getElapsedTime() * 3.1) * 0.14;
    pulseRef.current.scale.set(s, s, 1);
  });

  const ringColor = useMemo(() => {
    if (state === 'current') return '#3dd6c6';
    if (state === 'done') return '#ffb547';
    return '#707b91';
  }, [state]);

  return (
    <group
      position={[phase.x, phase.y, phase.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(phase);
      }}
    >
      <GlbModel
        url="/models/platform-stone.glb"
        position={[0, 0.09, 0]}
        scale={phase.level.boss ? 1.42 : 1.16}
        tint={state === 'locked' ? '#636d80' : undefined}
      />

      {/* Base circular interna sutil para fechar o medalhão da fase em 360° */}
      <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[phase.level.boss ? 1.08 : 0.86, 40]} />
        <meshBasicMaterial
          color={selected ? '#ffffff' : ringColor}
          transparent
          opacity={state === 'current' ? 0.22 : state === 'done' ? 0.16 : 0.12}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      <mesh ref={pulseRef} position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[phase.level.boss ? 1.06 : 0.84, phase.level.boss ? 1.32 : 1.08, 48]} />
        <meshBasicMaterial
          color={selected ? '#ffffff' : ringColor}
          transparent
          opacity={state === 'locked' ? 0.62 : 0.98}
          side={THREE.DoubleSide}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>

      {state === 'current' && (
        <pointLight position={[0, 1.35, 0]} color="#3dd6c6" intensity={5} distance={6.5} decay={2} />
      )}

      {state === 'done' && (
        <GlbModel
          url="/models/flag-banner.glb"
          position={[0.74, 0.14, -0.32]}
          rotation={[0, 0.4, 0]}
          scale={0.85}
        />
      )}

      <Html
        position={[0, state === 'current' ? 2.72 : 1.18, 0]}
        center
        distanceFactor={16}
        zIndexRange={[10, 0]}
      >
        <button
          type="button"
          className={`m3d-label state-${state} ${selected ? 'selected' : ''} ${phase.level.boss ? 'boss' : ''}`}
          aria-label={`${t('phaseLabel', { number: phase.level.number })}: ${phase.level.title} (${state === 'done' ? t('starsCount', { count: stars }) : state === 'current' ? t('statusCurrent') : t('statusLocked')})`}
          onClick={() => onSelect(phase)}
        >
          <span className="m3d-badge" aria-hidden="true">
            {state === 'done' ? '★' : state === 'locked' ? '🔒' : phase.level.number}
          </span>
          <span className="m3d-title">{phase.level.title}</span>
          {state === 'done' && stars > 0 && (
            <span className="m3d-stars" aria-hidden="true">
              {'★'.repeat(stars)}
            </span>
          )}
        </button>
      </Html>
    </group>
  );
}
