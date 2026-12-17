// Mapa 3D em estilo "diorama": câmera baixa em 3/4, vilarejo de inverno à noite, low poly caprichado,
// janelas e lanternas quentes, neve caindo, brilho e desfoque tipo maquete. A raposa 2D fica na frente.
// Cada fase é uma plaquinha luminosa no caminho; fases trancadas ficam apagadas, sob a neve.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Stars } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { World } from '../content/types';
import { Mascot, type MascotId } from './Mascot';

type State = 'done' | 'open' | 'locked';

function rand(seed: number) {
  const x = Math.sin(seed * 999.13) * 43758.5453;
  return x - Math.floor(x);
}

/** O caminho serpenteia para o fundo: a fase 1 fica perto da câmera, o café no fim. */
export function nodePositions(n: number): THREE.Vector3[] {
  return Array.from({ length: n }, (_, i) => new THREE.Vector3(Math.sin(i * 1.05) * 3.4, 0, 3 - i * 4.4));
}

const SNOW = '#dfe9ff';
const WOOD = '#8a5a3a';

function House({ pos, rot = 0, s = 1, lit = true, big = false }: { pos: [number, number, number]; rot?: number; s?: number; lit?: boolean; big?: boolean }) {
  const w = big ? 4.2 : 2.4;
  const d = big ? 3.2 : 2.2;
  const h = big ? 2.2 : 1.6;
  const glow = lit ? '#ffb347' : '#3a4a6a';
  return (
    <group position={pos} rotation-y={rot} scale={s}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={big ? '#a2673f' : WOOD} roughness={0.9} flatShading />
      </mesh>
      {/* telhado de duas águas com neve */}
      {[-1, 1].map((k) => (
        <group key={k} position={[0, h + 0.55, 0]} rotation-z={k * 0.62}>
          <mesh position={[k * (w * 0.27), 0, 0]} castShadow>
            <boxGeometry args={[w * 0.66, 0.16, d + 0.5]} />
            <meshStandardMaterial color="#6b3b2a" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[k * (w * 0.27), 0.14, 0]}>
            <boxGeometry args={[w * 0.66, 0.16, d + 0.55]} />
            <meshStandardMaterial color={SNOW} roughness={1} />
          </mesh>
        </group>
      ))}
      <mesh position={[w * 0.28, h + 1.0, -d * 0.2]} castShadow>
        <boxGeometry args={[0.4, 0.9, 0.4]} />
        <meshStandardMaterial color="#5b4a45" flatShading />
      </mesh>
      <mesh position={[w * 0.28, h + 1.5, -d * 0.2]}>
        <boxGeometry args={[0.5, 0.1, 0.5]} />
        <meshStandardMaterial color={SNOW} />
      </mesh>
      {/* porta e janelas acesas */}
      <mesh position={[0, 0.55, d / 2 + 0.02]}>
        <boxGeometry args={[0.55, 1.1, 0.05]} />
        <meshStandardMaterial color="#4a2d1c" />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * w * 0.32, h * 0.62, d / 2 + 0.02]}>
          <boxGeometry args={[0.5, 0.5, 0.05]} />
          <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={lit ? 2.2 : 0} />
        </mesh>
      ))}
      {lit && <pointLight position={[0, 1, d / 2 + 0.9]} color="#ffb347" intensity={big ? 14 : 7} distance={big ? 9 : 5.5} decay={2} />}
    </group>
  );
}

function Pine({ pos, s = 1 }: { pos: [number, number, number]; s?: number }) {
  return (
    <group position={pos} scale={s}>
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 0.8, 6]} />
        <meshStandardMaterial color="#4a2d1c" flatShading />
      </mesh>
      {[0, 1, 2, 3].map((k) => (
        <group key={k} position={[0, 0.9 + k * 0.62, 0]}>
          <mesh castShadow>
            <coneGeometry args={[1.0 - k * 0.2, 0.95, 7]} />
            <meshStandardMaterial color="#1f5a45" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <coneGeometry args={[0.82 - k * 0.17, 0.55, 7]} />
            <meshStandardMaterial color={SNOW} roughness={1} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Lamp({ pos, on }: { pos: [number, number, number]; on: boolean }) {
  return (
    <group position={pos}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 1.8, 6]} />
        <meshStandardMaterial color="#2c2430" />
      </mesh>
      <mesh position={[0, 1.85, 0]}>
        <sphereGeometry args={[0.16, 12, 10]} />
        <meshStandardMaterial color={on ? '#ffd27a' : '#556'} emissive={on ? '#ffb040' : '#000'} emissiveIntensity={on ? 3 : 0} />
      </mesh>
      {on && <pointLight position={[0, 1.85, 0]} color="#ffb347" intensity={6} distance={5} decay={2} />}
    </group>
  );
}

function Snowfall() {
  const ref = useRef<THREE.Points>(null);
  const { geo, speeds } = useMemo(() => {
    const n = 700;
    const arr = new Float32Array(n * 3);
    const sp = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (rand(i) - 0.5) * 40;
      arr[i * 3 + 1] = rand(i + 7) * 14;
      arr[i * 3 + 2] = 8 - rand(i + 13) * 50;
      sp[i] = 0.6 + rand(i + 3) * 1.2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return { geo: g, speeds: sp };
  }, []);
  useFrame((_, dt) => {
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) - speeds[i] * dt;
      if (y < 0) y = 14;
      p.setY(i, y);
      p.setX(i, p.getX(i) + Math.sin(y * 0.7 + i) * dt * 0.15);
    }
    p.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#ffffff" size={0.09} transparent opacity={0.9} depthWrite={false} sizeAttenuation />
    </points>
  );
}

function Ground({ pts }: { pts: THREE.Vector3[] }) {
  const pathGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, 0.02, p.z)), false, 'catmullrom', 0.5);
    const n = 200;
    const v: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = curve.getPointAt(t);
      const tg = curve.getTangentAt(t);
      const sd = new THREE.Vector3(-tg.z, 0, tg.x).normalize().multiplyScalar(0.85);
      v.push(p.x - sd.x, 0.03, p.z - sd.z, p.x + sd.x, 0.03, p.z + sd.z);
      if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [pts]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[120, 120, 1, 1]} />
        <meshStandardMaterial color="#c9d8f2" roughness={1} />
      </mesh>
      <mesh geometry={pathGeo} receiveShadow>
        <meshStandardMaterial color="#8f9fc0" roughness={1} />
      </mesh>
      {/* rio congelado com reflexo */}
      <mesh rotation-x={-Math.PI / 2} position={[-9, 0.04, -14]} rotation-z={0.5}>
        <planeGeometry args={[3.2, 60]} />
        <meshStandardMaterial color="#6fa8d8" roughness={0.08} metalness={0.8} emissive="#16355e" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

function Sign({
  pos, number, title, boss, state, stars, isCurrent, building, near, onClick,
}: {
  pos: THREE.Vector3; number: number; title: string; boss: boolean; state: State; stars: number; isCurrent: boolean; building?: string; near: boolean; onClick: () => void;
}) {
  const on = state !== 'locked';
  const color = state === 'done' ? '#ffcf5a' : '#b98cff';
  const orb = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (orb.current) orb.current.position.y = 2.15 + Math.sin(clock.elapsedTime * 2 + pos.z) * 0.08;
  });
  return (
    <group position={[pos.x, 0, pos.z]}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 1.6, 6]} />
        <meshStandardMaterial color="#5a3a26" flatShading />
      </mesh>
      <mesh
        ref={orb}
        position={[0, 2.15, 0]}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={() => { document.body.style.cursor = on ? 'pointer' : 'not-allowed'; }}
        onPointerOut={() => { document.body.style.cursor = ''; }}
      >
        <sphereGeometry args={[boss ? 0.5 : 0.36, 16, 12]} />
        <meshStandardMaterial color={on ? color : '#46506a'} emissive={on ? color : '#000'} emissiveIntensity={on ? (isCurrent ? 1.6 : 1.0) : 0} roughness={0.3} />
      </mesh>
      {on && <pointLight position={[0, 2.15, 0.4]} color={color} intensity={isCurrent ? 9 : 4} distance={6} decay={2} />}
      {near && <Html position={[0, 2.9, 0]} center distanceFactor={9} zIndexRange={[10, 0]} pointerEvents="none">
        <div className={`n3d ${state} ${boss ? 'boss' : ''} ${isCurrent ? 'current' : ''}`}>
          {state === 'done' && <div className="n3d-stars">{[0, 1, 2].map((k) => <span key={k} className={k < stars ? 'on' : ''}>★</span>)}</div>}
          <div className="n3d-num">{state === 'locked' ? '🔒' : boss ? '👑' : number}</div>
          <div className="n3d-title">{title}</div>
          {building && <div className="n3d-soon">{building}</div>}
        </div>
      </Html>}
    </group>
  );
}

function CameraRig({ target }: { target: THREE.Vector3 }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3());
  const goal = useRef(new THREE.Vector3());
  useFrame(({ clock }, dt) => {
    const k = 1 - Math.pow(0.04, dt);
    const portrait = size.width / size.height < 0.9;
    const back = portrait ? 9.5 : 7.5;
    const sway = Math.sin(clock.elapsedTime * 0.25) * 0.6;
    goal.current.set(target.x - 2.4 + sway, 3.0, target.z + back);
    camera.position.lerp(goal.current, k);
    look.current.lerp(new THREE.Vector3(target.x + 0.8, 1.2, target.z - 4), k);
    camera.lookAt(look.current);
  });
  return null;
}

export function World3D({
  world, states, stars, current, mascot, labels, onPlay,
}: {
  world: World; states: State[]; stars: number[]; current: number; mascot: MascotId; labels: { building: string }; onPlay: (i: number) => void;
}) {
  const pts = useMemo(() => nodePositions(world.levels.length), [world.levels.length]);
  const [focus, setFocus] = useState(Math.max(0, current));
  useEffect(() => setFocus(Math.max(0, current)), [current]);
  const trees = useMemo(
    () => Array.from({ length: 46 }, (_, i) => {
      const z = 8 - rand(i + 2) * 52;
      const side = rand(i + 9) > 0.5 ? 1 : -1;
      const x = side * (4.5 + rand(i + 4) * 11);
      return { x, z, s: 0.8 + rand(i) * 0.9 };
    }),
    [],
  );
  const last = pts[pts.length - 1];
  return (
    <div className="world3d">
      <Canvas shadows dpr={[1, 1.6]} camera={{ position: [0, 2.2, 9], fov: 42, near: 0.1, far: 160 }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
        <color attach="background" args={['#0f1b3d']} />
        <fog attach="fog" args={['#16264f', 18, 60]} />
        <Stars radius={80} depth={30} count={1800} factor={3} fade speed={0.4} />
        <mesh position={[-14, 16, -46]}>
          <sphereGeometry args={[2.2, 24, 20]} />
          <meshBasicMaterial color="#fff6d8" toneMapped={false} />
        </mesh>
        <hemisphereLight args={['#6f8fd8', '#2a3566', 0.9]} />
        <directionalLight position={[-12, 18, -10]} color="#9db7ff" intensity={1.5} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-34} />
        <Ground pts={pts} />
        {trees.map((t, i) => <Pine key={i} pos={[t.x, 0, t.z]} s={t.s} />)}
        {pts.slice(0, -1).map((p, i) => i >= focus - 1 && (
          <House key={i} pos={[p.x + (i % 2 ? -7.2 : 7.4), 0, p.z - 1.2]} rot={i % 2 ? 0.7 : -0.7} s={0.95 + rand(i) * 0.3} lit={states[i] !== 'locked'} />
        ))}
        <House pos={[last.x + 4.6, 0, last.z - 1.5]} rot={-0.7} s={1.25} big />
        {pts.map((p, i) => <Lamp key={i} pos={[p.x + 2.8, 0, p.z + 0.6]} on={states[i] !== 'locked'} />)}
        {world.levels.map((lvl, i) => (
          <Sign
            key={lvl.id}
            pos={pts[i]}
            number={lvl.number}
            title={lvl.title}
            boss={!!lvl.boss}
            state={states[i]}
            stars={stars[i]}
            isCurrent={i === current}
            building={!lvl.lesson ? labels.building : undefined}
            near={Math.abs(i - focus) <= 1}
            onClick={() => {
              setFocus(i);
              if (states[i] !== 'locked') setTimeout(() => onPlay(i), 450);
            }}
          />
        ))}
        <Snowfall />
        <CameraRig target={pts[focus]} />
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.55} luminanceThreshold={0.85} mipmapBlur />
          <DepthOfField focusDistance={0.03} focalLength={0.06} bokehScale={3} />
          <Vignette eskil={false} offset={0.2} darkness={0.7} />
          <Noise opacity={0.04} />
        </EffectComposer>
      </Canvas>
      <div className="d3d-fox"><Mascot id={mascot} size={150} /></div>
    </div>
  );
}
