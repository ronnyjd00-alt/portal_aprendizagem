import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useTranslation } from 'react-i18next';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../shared/theme/theme';
import type { Theme } from '../../shared/profile';
import {
  distanceToTrail,
  FUTURE_MODULES,
  getTrailCurve,
  PHASE_COORDS,
  riverCenterZ,
  riverHalfWidth,
  terrainHeight,
  trailPoint3D,
  WORLD2_PHASE_COORDS,
  type PhasePoint,
  type WorldNum,
} from './layout';
import { GlbModel } from './models';

/** Terreno 3D esculpido com relevo e paleta distintos por mundo (Prado Verde no W1, Bosque de Outono/Cânion no W2). */
export function ValleyTerrain({ theme, worldNum = 1 }: { theme: Theme; worldNum?: WorldNum }) {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(54, 48, 140, 124);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const isW2 = worldNum === 2;
    const grassLight = new THREE.Color(
      isW2 ? (theme === 'day' ? '#cf9448' : '#3d2c59') : theme === 'day' ? '#6db953' : '#2d554f',
    );
    const grassMid = new THREE.Color(
      isW2 ? (theme === 'day' ? '#a76e33' : '#271e42') : theme === 'day' ? '#4e9b45' : '#1f3e42',
    );
    const meadowGold = new THREE.Color(
      isW2 ? (theme === 'day' ? '#e3b25d' : '#513775') : theme === 'day' ? '#8ec75b' : '#386357',
    );
    const trailBorder = new THREE.Color(
      isW2 ? (theme === 'day' ? '#6b5346' : '#39324d') : theme === 'day' ? '#8f6f44' : '#4a3d2d',
    );
    const trailDirt = new THREE.Color(
      isW2 ? (theme === 'day' ? '#e2dad0' : '#7b7496') : theme === 'day' ? '#ebd09a' : '#8a7659',
    );
    const riverSand = new THREE.Color(theme === 'day' ? '#d4be8e' : '#4a5568');
    const riverBed = new THREE.Color(
      isW2 ? (theme === 'day' ? '#1f6c7a' : '#1a2f63') : theme === 'day' ? '#3a7b8c' : '#1b3552',
    );
    const cliffRock = new THREE.Color(
      isW2 ? (theme === 'day' ? '#8a6f64' : '#3d345e') : theme === 'day' ? '#7b8779' : '#364563',
    );
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = terrainHeight(x, z, worldNum);
      pos.setY(i, y);

      const n = (Math.sin(x * 0.35) * Math.cos(z * 0.35) + 1) * 0.5;
      c.copy(grassMid).lerp(grassLight, n);
      if (z > 2 && n > 0.55) c.lerp(meadowGold, (n - 0.55) * 0.75);

      const tDist = distanceToTrail(x, z, worldNum);
      if (tDist < 2.05) {
        const edge = 1 - THREE.MathUtils.smoothstep(tDist, 1.05, 2.05);
        c.lerp(trailBorder, edge * 0.65);
      }
      if (tDist < 1.25) {
        const core = 1 - THREE.MathUtils.smoothstep(tDist, 0.55, 1.25);
        c.lerp(trailDirt, core * 0.95);
      }

      const rDist = Math.abs(z - riverCenterZ(x, worldNum));
      const rW = riverHalfWidth(x, worldNum);
      if (rDist < rW + 1.35) {
        const bank = 1 - THREE.MathUtils.smoothstep(rDist, rW * 0.7, rW + 1.35);
        c.lerp(riverSand, bank * 0.85);
      }
      if (rDist < rW * 0.85) {
        const bed = 1 - THREE.MathUtils.smoothstep(rDist, rW * 0.25, rW * 0.85);
        c.lerp(riverBed, bed * 0.92);
      }

      if (y > 2.6) {
        c.lerp(cliffRock, THREE.MathUtils.smoothstep(y, 2.6, 5.2) * 0.82);
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [theme, worldNum]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.9} metalness={0.02} />
    </mesh>
  );
}

/**
 * Estrada elevada + guia luminosa de progresso ao longo do caminho das fases.
 * Destaca claramente a jornada: dourado nas etapas concluídas, verde-água pulsante na próxima etapa,
 * e pedra clara tracejada nas etapas futuras até o Castelo.
 */
export function WindingPathRibbon({
  theme,
  worldNum = 1,
  phases,
  currentPhaseIndex,
  envFps = 60,
}: {
  theme: Theme;
  worldNum?: WorldNum;
  phases: PhasePoint[];
  currentPhaseIndex: number;
  envFps?: number;
}) {
  const pulseRef = useRef<THREE.MeshStandardMaterial>(null);
  const reduced = prefersReducedMotion();
  const lastStep = useRef(0);

  const { roadGeo, guideNodes } = useMemo(() => {
    const curve = getTrailCurve(worldNum);
    const coords = worldNum === 2 ? WORLD2_PHASE_COORDS : PHASE_COORDS;
    const samples = 130;
    const roadVerts: number[] = [];
    const roadIndices: number[] = [];

    const halfWidth = 0.88;
    let vCount = 0;

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const p = trailPoint3D(t, worldNum);
      const tan = curve.getTangentAt(t).normalize();
      const perp = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

      const lx = p.x + perp.x * halfWidth;
      const lz = p.z + perp.z * halfWidth;
      const rx = p.x - perp.x * halfWidth;
      const rz = p.z - perp.z * halfWidth;

      const rDist = Math.abs(p.z - riverCenterZ(p.x, worldNum));
      const onBridge = rDist < riverHalfWidth(p.x, worldNum) + 0.65;
      const ly = onBridge ? p.y + 0.04 : terrainHeight(lx, lz, worldNum) + 0.07;
      const ry = onBridge ? p.y + 0.04 : terrainHeight(rx, rz, worldNum) + 0.07;

      roadVerts.push(lx, ly, lz, rx, ry, rz);

      if (i > 0 && !onBridge) {
        const a = (vCount - 1) * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        roadIndices.push(a, c, b, b, c, d);
      }
      vCount++;
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts, 3));
    rGeo.setIndex(roadIndices);
    rGeo.computeVertexNormals();

    // Marcadores luminosos ao longo do centro do caminho para leitura imediata da sequência
    const totalBeads = 60;
    const nodes: { pos: [number, number, number]; t: number }[] = [];
    for (let i = 1; i < totalBeads; i++) {
      const t = i / totalBeads;
      const p = trailPoint3D(t, worldNum);
      const nearPhase = coords.some(([px, pz]) => Math.hypot(p.x - px, p.z - pz) < 1.15);
      if (nearPhase) continue;
      nodes.push({ pos: [p.x, p.y + 0.16, p.z], t });
    }

    return {
      roadGeo: rGeo,
      guideNodes: nodes,
    };
  }, [worldNum]);

  useEffect(() => () => roadGeo.dispose(), [roadGeo]);

  useFrame(({ clock }) => {
    if (reduced || envFps <= 0 || !pulseRef.current) return;
    const t = clock.getElapsedTime();
    if (envFps < 55 && t - lastStep.current < 1 / envFps) return;
    lastStep.current = t;
    pulseRef.current.emissiveIntensity = 0.75 + Math.sin(t * 3.4) * 0.35;
  });

  const currentT = phases[Math.min(currentPhaseIndex, phases.length - 1)]?.curveT ?? 0;
  const prevT = currentPhaseIndex > 0 ? phases[currentPhaseIndex - 1]?.curveT ?? 0 : 0;

  const { doneNodes, activeNodes, lockedNodes } = useMemo(() => {
    const done: [number, number, number][] = [];
    const active: [number, number, number][] = [];
    const locked: [number, number, number][] = [];
    for (const n of guideNodes) {
      if (n.t <= prevT && currentPhaseIndex > 0) done.push(n.pos);
      else if (n.t > prevT && n.t <= currentT) active.push(n.pos);
      else locked.push(n.pos);
    }
    return { doneNodes: done, activeNodes: active, lockedNodes: locked };
  }, [guideNodes, prevT, currentT, currentPhaseIndex]);

  return (
    <group>
      {/* Leito da estrada destacado (areia dourada quente no Dia / pedra iluminada na Noite) */}
      <mesh geometry={roadGeo} receiveShadow>
        <meshStandardMaterial
          color={
            worldNum === 2
              ? theme === 'day'
                ? '#eae3d9'
                : '#726a8f'
              : theme === 'day'
                ? '#f3dfa8'
                : '#7b6b53'
          }
          roughness={0.86}
          metalness={0.02}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Guia luminosa de progresso agrupada em no máximo 3 InstancedMesh (3 draw calls no total) */}
      <BeadBatch positions={doneNodes} radius={0.17}>
        <meshStandardMaterial
          color="#ffb547"
          emissive="#ffb547"
          emissiveIntensity={theme === 'night' ? 0.85 : 0.45}
          roughness={0.35}
        />
      </BeadBatch>
      <BeadBatch positions={activeNodes} radius={0.2}>
        <meshStandardMaterial
          ref={pulseRef}
          color="#3dd6c6"
          emissive="#3dd6c6"
          emissiveIntensity={0.95}
          roughness={0.3}
        />
      </BeadBatch>
      <BeadBatch positions={lockedNodes} radius={0.13}>
        <meshStandardMaterial
          color={theme === 'day' ? '#fff7e0' : '#9aa8c4'}
          emissive={theme === 'night' ? '#58698c' : '#c7a76c'}
          emissiveIntensity={0.28}
          transparent
          opacity={0.82}
        />
      </BeadBatch>
    </group>
  );
}

function BeadBatch({
  positions,
  radius,
  children,
}: {
  positions: [number, number, number][];
  radius: number;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.CircleGeometry(radius, 12);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [radius]);

  useEffect(() => {
    const inst = ref.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    positions.forEach((p, i) => {
      dummy.position.set(p[0], p[1], p[2]);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
  }, [positions]);

  useEffect(() => () => geo.dispose(), [geo]);

  if (positions.length === 0) return null;
  return (
    <instancedMesh ref={ref} args={[geo, undefined, positions.length]} frustumCulled={false}>
      {children}
    </instancedMesh>
  );
}

/** Rio animado que serpenteia pelo vale com reflexos suaves e curva distinta por mundo. */
export function AnimatedRiver({
  theme,
  worldNum = 1,
  envFps = 60,
}: {
  theme: Theme;
  worldNum?: WorldNum;
  envFps?: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const reduced = prefersReducedMotion();
  const lastStep = useRef(0);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(54, 8.5, 96, 18);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const localZ = pos.getZ(i);
      pos.setZ(i, riverCenterZ(x, worldNum) + localZ);
      pos.setY(i, -0.14);
    }
    geo.computeVertexNormals();
    return geo;
  }, [worldNum]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }) => {
    if (reduced || envFps <= 0 || !meshRef.current) return;
    const t = clock.getElapsedTime();
    if (envFps < 55 && t - lastStep.current < 1 / envFps) return;
    lastStep.current = t;
    const pos = meshRef.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const ripple = Math.sin(x * 0.8 - t * 2.1) * 0.032 + Math.cos(z * 1.4 + t * 1.4) * 0.018;
      pos.setY(i, -0.14 + ripple);
    }
    pos.needsUpdate = true;
  });

  return (
    <mesh ref={meshRef} geometry={geometry} receiveShadow>
      <meshStandardMaterial
        color={
          worldNum === 2
            ? theme === 'day'
              ? '#24a5b5'
              : '#254c96'
            : theme === 'day'
              ? '#3ec4e0'
              : '#1f5a8a'
        }
        emissive={
          worldNum === 2
            ? theme === 'day'
              ? '#115263'
              : '#132459'
            : theme === 'day'
              ? '#176c85'
              : '#0d2e4f'
        }
        emissiveIntensity={theme === 'day' ? 0.25 : 0.42}
        roughness={0.34}
        metalness={0.08}
        transparent
        opacity={0.9}
      />
    </mesh>
  );
}

/** Próximos módulos ao fundo cobertos por nuvens suaves que se dissipam quando desbloqueados. */
export function FutureModulesMist({ unlocked, theme }: { unlocked: boolean; theme: Theme }) {
  const { t } = useTranslation('map3d');
  const cloudsRef = useRef<THREE.Group>(null);
  const opacityRef = useRef(unlocked ? 0 : 0.86);
  const reduced = prefersReducedMotion();

  const puffs = useMemo(
    () => [
      { pos: [-7.2, 4.4, -18.2] as [number, number, number], r: 2.3 },
      { pos: [-4.6, 4.8, -18.9] as [number, number, number], r: 2.7 },
      { pos: [-2.2, 4.5, -18.0] as [number, number, number], r: 2.1 },
      { pos: [4.8, 4.7, -19.2] as [number, number, number], r: 2.4 },
      { pos: [7.6, 5.1, -19.8] as [number, number, number], r: 2.9 },
      { pos: [10.1, 4.6, -19.0] as [number, number, number], r: 2.2 },
    ],
    [],
  );

  useFrame(({ clock }, delta) => {
    if (!cloudsRef.current) return;
    const targetOp = unlocked ? 0 : 0.84;
    opacityRef.current = THREE.MathUtils.lerp(opacityRef.current, targetOp, reduced ? 1 : Math.min(1, delta * 2.2));
    const t = clock.getElapsedTime();
    cloudsRef.current.children.forEach((child, idx) => {
      const mesh = child as THREE.Mesh;
      if (!reduced) {
        mesh.position.x = puffs[idx].pos[0] + Math.sin(t * 0.35 + idx) * 0.45 + (unlocked ? (idx < 3 ? -3 : 3) : 0);
        mesh.position.y = puffs[idx].pos[1] + Math.cos(t * 0.45 + idx) * 0.18 + (unlocked ? 1.8 : 0);
      }
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = opacityRef.current;
      mesh.visible = opacityRef.current > 0.02;
    });
  });

  return (
    <group>
      {/* Silhuetas reais dos próximos módulos ao fundo (Rio dos Filtros e Torre de Performance) */}
      <group position={[-5.8, terrainHeight(-5.8, -18.5), -18.5]} scale={1.15}>
        <GlbModel url="/models/statue-ring.glb" position={[0, 0, 0]} scale={1.4} />
        <GlbModel url="/models/tree-pine-tall.glb" position={[-1.8, 0, -0.6]} scale={0.34} />
        <GlbModel url="/models/tree-oak-fall.glb" position={[1.9, 0, 0.4]} scale={0.18} />
      </group>

      <group position={[7.4, terrainHeight(7.4, -19.8), -19.8]} scale={1.2}>
        <GlbModel url="/models/tower-base.glb" position={[0, 0, 0]} />
        <GlbModel url="/models/tower-mid.glb" position={[0, 0.78, 0]} />
        <GlbModel url="/models/tower-mid.glb" position={[0, 1.38, 0]} />
        <GlbModel url="/models/tower-roof.glb" position={[0, 1.98, 0]} />
        <GlbModel url="/models/flag-banner.glb" position={[0, 3.05, 0]} />
      </group>

      {/* Banco de nuvens/névoa sobre os módulos futuros */}
      <group ref={cloudsRef}>
        {puffs.map((p, idx) => (
          <mesh key={idx} position={p.pos}>
            <dodecahedronGeometry args={[p.r, 2]} />
            <meshStandardMaterial
              color={theme === 'day' ? '#ffffff' : '#6c80ad'}
              roughness={0.95}
              transparent
              opacity={unlocked ? 0 : 0.84}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Etiquetas sutis anunciando os próximos biomas no horizonte */}
      {FUTURE_MODULES.map((m) => (
        <Html
          key={m.id}
          position={[m.x, terrainHeight(m.x, m.z) + 4.8, m.z]}
          center
          distanceFactor={24}
          zIndexRange={[5, 0]}
        >
          <div className="m3d-future-tag">
            <span>{unlocked ? '✨' : '☁️'}</span>
            <div>
              <strong>{t(m.titleKey)}</strong>
              <small>{unlocked ? t('future.unlockedSoon') : t(m.subKey)}</small>
            </div>
          </div>
        </Html>
      ))}
    </group>
  );
}

/** Domo de céu com degradê adaptado ao bioma e tema (Dia/Noite). */
export function SkyDome({ theme, worldNum = 1 }: { theme: Theme; worldNum?: WorldNum }) {
  const uniforms = useMemo(
    () => ({
      uTop: {
        value: new THREE.Color(
          worldNum === 2
            ? theme === 'day'
              ? '#58a8e8'
              : '#090e20'
            : theme === 'day'
              ? '#67b7e8'
              : '#080d1a',
        ),
      },
      uHorizon: {
        value: new THREE.Color(
          worldNum === 2
            ? theme === 'day'
              ? '#e6f3fc'
              : '#20315c'
            : theme === 'day'
              ? '#f8e6c8'
              : '#1b2747',
        ),
      },
    }),
    [theme, worldNum],
  );

  return (
    <mesh scale={[90, 90, 90]}>
      <sphereGeometry args={[1, 24, 16]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `}
        fragmentShader={`
          uniform vec3 uTop;
          uniform vec3 uHorizon;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            float t = smoothstep(-0.08, 0.52, h);
            gl_FragColor = vec4(mix(uHorizon, uTop, t), 1.0);
          }
        `}
      />
    </mesh>
  );
}

/** Partículas atmosféricas: vagalumes/faíscas à noite e folhas outonais/douradas de dia. */
export function AtmosphereParticles({
  theme,
  worldNum = 1,
  envFps = 60,
}: {
  theme: Theme;
  worldNum?: WorldNum;
  envFps?: number;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const reduced = prefersReducedMotion();
  const count = 90;
  const lastStep = useRef(0);

  const { positions, seeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const s = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.sin(i * 12.9898) * 43758.5453;
      const b = Math.sin(i * 78.233) * 19341.1234;
      const c = Math.sin(i * 39.425) * 91823.7712;
      const rx = a - Math.floor(a);
      const rz = b - Math.floor(b);
      const ry = c - Math.floor(c);
      pos[i * 3] = (rx - 0.5) * 28;
      pos[i * 3 + 1] = 1.2 + ry * 5.2;
      pos[i * 3 + 2] = (rz - 0.5) * 28;
      s[i] = i * 0.7;
    }
    return { positions: pos, seeds: s };
  }, []);

  useFrame(({ clock }) => {
    if (reduced || envFps <= 0 || !pointsRef.current) return;
    const t = clock.getElapsedTime();
    if (envFps < 55 && t - lastStep.current < 1 / envFps) return;
    lastStep.current = t;
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const seed = seeds[i];
      const baseY = attr.getY(i);
      const dy = theme === 'day' ? -0.008 : Math.sin(t * 1.4 + seed) * 0.006;
      let ny = baseY + dy;
      if (ny < 0.8) ny = 6.2;
      if (ny > 6.5) ny = 1.2;
      attr.setY(i, ny);
      attr.setX(i, attr.getX(i) + Math.sin(t * 0.7 + seed) * 0.005);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={theme === 'night' ? 0.24 : 0.19}
        color={
          worldNum === 2
            ? theme === 'night'
              ? '#ffd175'
              : '#ffffff'
            : theme === 'night'
              ? '#ffb547'
              : '#f4d37a'
        }
        transparent
        opacity={worldNum === 2 && theme === 'day' ? 0.35 : theme === 'night' ? 0.92 : 0.78}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
