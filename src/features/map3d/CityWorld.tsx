import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../shared/theme/theme';
import type { Theme } from '../../shared/profile';
import {
  CITY_CENTRAL_PARK,
  WORLD2_PHASE_COORDS,
  WORLD2_TRAIL_CURVE_2D,
  type CityScenery,
  type PhasePoint,
} from './layout';
import { AdditiveGlow, GlbModel, PropGroup } from './models';
import type { QualityPreset } from './quality';

const CITY_LOOP_WAYPOINTS: [number, number][] = [
  [-10.8, 12.6],
  [10.2, 12.6],
  [10.2, -14.2],
  [-10.8, -14.2],
];

const CITY_TRAFFIC_CARS = [
  { url: '/models/city/city-car-taxi.glb', offset: 0.05, speed: 0.028 },
  { url: '/models/city/city-car-sedan.glb', offset: 0.38, speed: 0.028 },
  { url: '/models/city/city-car-delivery.glb', offset: 0.72, speed: 0.025 },
];

function sampleClosedLoop(u: number): { x: number; z: number; yaw: number } {
  const pts = CITY_LOOP_WAYPOINTS;
  const n = pts.length;
  const wrapped = ((u % 1) + 1) % 1;
  const segFloat = wrapped * n;
  const idx = Math.floor(segFloat) % n;
  const next = (idx + 1) % n;
  const frac = segFloat - Math.floor(segFloat);
  const [ax, az] = pts[idx];
  const [bx, bz] = pts[next];
  const x = ax + (bx - ax) * frac;
  const z = az + (bz - az) * frac;
  const yaw = Math.atan2(bx - ax, bz - az);
  return { x, z, yaw };
}

function MovingCityCar({
  url,
  initialOffset,
  speed,
  envFps,
}: {
  url: string;
  initialOffset: number;
  speed: number;
  envFps: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const reduced = prefersReducedMotion();
  const uRef = useRef(initialOffset);
  const lastStep = useRef(0);
  const initial = useMemo(() => sampleClosedLoop(initialOffset), [initialOffset]);

  useFrame(({ clock }, delta) => {
    if (!groupRef.current || reduced || envFps <= 0) return;
    const t = clock.getElapsedTime();
    if (envFps < 55 && t - lastStep.current < 1 / envFps) return;
    const dt = envFps < 55 ? t - lastStep.current || 1 / envFps : delta;
    lastStep.current = t;
    uRef.current = (uRef.current + Math.min(dt, 0.25) * speed) % 1;
    const { x, z, yaw } = sampleClosedLoop(uRef.current);
    groupRef.current.position.set(x, 0.015, z);
    groupRef.current.rotation.y = yaw;
  });

  return (
    <group ref={groupRef} position={[initial.x, 0.015, initial.z]} rotation={[0, initial.yaw, 0]}>
      <GlbModel url={url} scale={0.62} />
    </group>
  );
}

function RibbonStrip({
  halfWidth,
  y,
  color,
  roughness = 0.88,
}: {
  halfWidth: number;
  y: number;
  color: string;
  roughness?: number;
}) {
  const geo = useMemo(() => {
    const curve = WORLD2_TRAIL_CURVE_2D;
    const samples = 130;
    const verts: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const perpX = -tan.z;
      const perpZ = tan.x;
      verts.push(p.x + perpX * halfWidth, y, p.z + perpZ * halfWidth);
      verts.push(p.x - perpX * halfWidth, y, p.z - perpZ * halfWidth);
      if (i > 0) {
        const a = (i - 1) * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, [halfWidth, y]);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial color={color} roughness={roughness} metalness={0.04} />
    </mesh>
  );
}

function CityGuideBeads({
  positions,
  radius,
  children,
}: {
  positions: [number, number, number][];
  radius: number;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.CylinderGeometry(radius, radius * 1.05, 0.05, 16), [radius]);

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
    return () => geo.dispose();
  }, [positions, geo]);

  if (positions.length === 0) return null;
  return (
    <instancedMesh ref={ref} args={[geo, undefined, positions.length]} frustumCulled={false}>
      {children}
    </instancedMesh>
  );
}

/** Chão urbano plano, praça central com fonte, avenidas asfaltadas, faixas e carros circulando. */
export function CityGroundAndRoads({
  theme,
  phases,
  currentPhaseIndex,
  envFps = 60,
}: {
  theme: Theme;
  phases: PhasePoint[];
  currentPhaseIndex: number;
  envFps?: number;
}) {
  const isNight = theme === 'night';
  const pulseRef = useRef<THREE.MeshStandardMaterial>(null);
  const reduced = prefersReducedMotion();
  const lastStep = useRef(0);

  const { guideNodes, laneDashes } = useMemo(() => {
    const curve = WORLD2_TRAIL_CURVE_2D;
    const nodes: { pos: [number, number, number]; t: number }[] = [];
    for (let i = 1; i < 54; i++) {
      const t = i / 54;
      const p = curve.getPointAt(t);
      const nearPhase = WORLD2_PHASE_COORDS.some(([px, pz]) => Math.hypot(p.x - px, p.z - pz) < 1.25);
      if (nearPhase) continue;
      nodes.push({ pos: [p.x, 0.04, p.z], t });
    }

    const dashes: { pos: [number, number, number]; yaw: number }[] = [];
    for (let i = 1; i < 72; i++) {
      const t = i / 72;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const nearPhase = WORLD2_PHASE_COORDS.some(([px, pz]) => Math.hypot(p.x - px, p.z - pz) < 1.45);
      if (nearPhase) continue;
      dashes.push({ pos: [p.x, 0.032, p.z], yaw: Math.atan2(tan.x, tan.z) });
    }
    return { guideNodes: nodes, laneDashes: dashes };
  }, []);

  useFrame(({ clock }) => {
    if (reduced || envFps <= 0 || !pulseRef.current) return;
    const t = clock.getElapsedTime();
    if (envFps < 55 && t - lastStep.current < 1 / envFps) return;
    lastStep.current = t;
    pulseRef.current.emissiveIntensity = 0.8 + Math.sin(t * 3.4) * 0.35;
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

  const dashRef = useRef<THREE.InstancedMesh>(null);
  const dashGeo = useMemo(() => new THREE.PlaneGeometry(0.11, 0.42), []);
  useEffect(() => {
    const inst = dashRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    laneDashes.forEach((d, i) => {
      dummy.position.set(d.pos[0], d.pos[1], d.pos[2]);
      dummy.rotation.set(-Math.PI / 2, 0, -d.yaw);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    return () => dashGeo.dispose();
  }, [laneDashes, dashGeo]);

  const outerAsphalt = isNight ? '#1b2232' : '#404754';
  const sideWalkColor = isNight ? '#333f59' : '#edeae0';

  return (
    <group>
      {/* Chão urbano principal (concreto claro de dia / azul-ardósia urbano à noite) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[76, 76]} />
        <meshStandardMaterial color={isNight ? '#151c2c' : '#d6d2c6'} roughness={0.94} metalness={0.02} />
      </mesh>

      {/* Praça Central arborizada com fonte */}
      <group position={[CITY_CENTRAL_PARK.x, 0, CITY_CENTRAL_PARK.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} receiveShadow>
          <planeGeometry args={[CITY_CENTRAL_PARK.width + 0.65, CITY_CENTRAL_PARK.depth + 0.65]} />
          <meshStandardMaterial color={sideWalkColor} roughness={0.88} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
          <planeGeometry args={[CITY_CENTRAL_PARK.width, CITY_CENTRAL_PARK.depth]} />
          <meshStandardMaterial color={isNight ? '#214034' : '#6db356'} roughness={0.92} />
        </mesh>
        <GlbModel url="/models/fountain.glb" position={[0, 0.012, 0]} scale={1.25} />
      </group>

      {/* Anel viário externo (4 avenidas retas formando o contorno dos quarteirões) */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-10.8, 0.006, -0.8]} receiveShadow>
          <planeGeometry args={[2.1, 30]} />
          <meshStandardMaterial color={outerAsphalt} roughness={0.88} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10.2, 0.006, -0.8]} receiveShadow>
          <planeGeometry args={[2.1, 30]} />
          <meshStandardMaterial color={outerAsphalt} roughness={0.88} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.3, 0.006, 12.6]} receiveShadow>
          <planeGeometry args={[23.2, 2.1]} />
          <meshStandardMaterial color={outerAsphalt} roughness={0.88} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.3, 0.006, -14.2]} receiveShadow>
          <planeGeometry args={[23.2, 2.1]} />
          <meshStandardMaterial color={outerAsphalt} roughness={0.88} />
        </mesh>
      </group>

      {/* Avenida principal das fases: calçada elevada + asfalto + faixa tracejada */}
      <RibbonStrip halfWidth={1.38} y={0.01} color={sideWalkColor} roughness={0.88} />
      <RibbonStrip halfWidth={1.1} y={0.02} color={isNight ? '#1e2536' : '#3a414d'} roughness={0.84} />

      {laneDashes.length > 0 && (
        <instancedMesh ref={dashRef} args={[dashGeo, undefined, laneDashes.length]} frustumCulled={false}>
          <meshBasicMaterial color={isNight ? '#96a8cf' : '#f4cf6e'} transparent opacity={0.72} />
        </instancedMesh>
      )}

      {/* Marcadores de progresso da rota urbana */}
      <CityGuideBeads positions={doneNodes} radius={0.14}>
        <meshStandardMaterial
          color="#ffb547"
          emissive="#ffb547"
          emissiveIntensity={isNight ? 0.85 : 0.45}
          roughness={0.35}
        />
      </CityGuideBeads>
      <CityGuideBeads positions={activeNodes} radius={0.17}>
        <meshStandardMaterial
          ref={pulseRef}
          color="#3dd6c6"
          emissive="#3dd6c6"
          emissiveIntensity={0.85}
          roughness={0.28}
        />
      </CityGuideBeads>
      <CityGuideBeads positions={lockedNodes} radius={0.11}>
        <meshStandardMaterial color={isNight ? '#4d5d80' : '#cfd6e3'} roughness={0.85} />
      </CityGuideBeads>

      {/* Carros circulando suavemente pelo anel viário externo */}
      {CITY_TRAFFIC_CARS.map((car) => (
        <MovingCityCar
          key={car.url}
          url={car.url}
          initialOffset={car.offset}
          speed={car.speed}
          envFps={envFps}
        />
      ))}
    </group>
  );
}

/** Quarteirões reais em GLB da cidade: casas, prédios comerciais, arranha-céus, árvores, postes e carros. */
export function CityLandmarks({
  theme,
  scenery,
  preset,
}: {
  theme: Theme;
  scenery: CityScenery;
  preset: QualityPreset;
}) {
  const isNight = theme === 'night';
  const castShadow = preset.shadows && preset.level !== 'low';
  const visibleTrees = useMemo(
    () => scenery.trees.slice(0, Math.ceil(scenery.trees.length * preset.vegetationRatio)),
    [scenery.trees, preset.vegetationRatio],
  );

  return (
    <group>
      <PropGroup items={scenery.houses} castShadow={castShadow} envFps={0} />
      <PropGroup items={scenery.buildings} castShadow={castShadow} envFps={0} />
      <PropGroup items={scenery.skyscrapers} castShadow={castShadow} envFps={0} />
      <PropGroup items={visibleTrees} castShadow={castShadow} envFps={preset.envFps} />
      <PropGroup items={scenery.streetlights} castShadow={false} envFps={0} />
      <PropGroup items={scenery.cars} castShadow={castShadow} envFps={0} />

      {isNight && (
        <>
          {/* Luz suave destacando os arranha-céus atrás da fase chefe 21 */}
          <pointLight position={[-1.2, 3.2, -13.4]} color="#ffd175" intensity={10} distance={14} decay={2} />
          <AdditiveGlow position={[-1.2, 6.2, -15.6]} color="#3dd6c6" scale={3.6} opacity={0.48} />
          <AdditiveGlow position={[-4.6, 5.2, -15.0]} color="#ffb547" scale={2.8} opacity={0.45} />
          <AdditiveGlow position={[2.2, 5.2, -15.0]} color="#ffb547" scale={2.8} opacity={0.45} />
          {scenery.streetlights.slice(0, 6).map((s, idx) => (
            <AdditiveGlow
              key={idx}
              position={[s.position[0], 1.72, s.position[2]]}
              color="#ffd175"
              scale={1.45}
              opacity={0.72}
            />
          ))}
        </>
      )}
    </group>
  );
}
