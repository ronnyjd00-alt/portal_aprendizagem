// Mapa 3D do mundo (three.js + react-three-fiber). Modelos escaneados e texturas PBR CC0 do Poly Haven (polyhaven.com), custo zero.
// Cada fase tem a sua "clareira" de cenário. Fases bloqueadas ficam cobertas por nuvens; quando a fase
// abre, as nuvens se dissipam e o cenário cresce. Para um visual realista, um cenário gerado
// (Gaussian Splat do Marble) pode entrar no lugar de <Island/>; as posições das fases continuam aqui.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Clone, Environment, Html, OrbitControls, Sparkles, useGLTF, useTexture } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { World } from '../content/types';
import { Mascot, type MascotId } from './Mascot';

let mist: THREE.CanvasTexture | null = null;
/** Névoa suave (gradiente radial) para esconder as fases ainda trancadas. */
function mistTexture() {
  if (mist) return mist;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,0.95)');
  r.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  mist = new THREE.CanvasTexture(c);
  return mist;
}

function rand(seed: number) {
  const x = Math.sin(seed * 999.13) * 43758.5453;
  return x - Math.floor(x);
}

/** Posições das fases: espiral que sobe suavemente até o café no topo da colina. */
export function nodePositions(n: number): THREE.Vector3[] {
  return Array.from({ length: n }, (_, i) => {
    const a = i * 0.95 + 0.6;
    const r = 13.5 - i * 0.85;
    return new THREE.Vector3(Math.cos(a) * r, heightAt(Math.cos(a) * r, Math.sin(a) * r) + 0.05, Math.sin(a) * r);
  });
}

/** Relevo da ilha: uma colina central com ondulações. */
function heightAt(x: number, z: number) {
  const d = Math.sqrt(x * x + z * z);
  const hill = Math.max(0, 4.2 * Math.exp(-(d * d) / 70));
  const waves = Math.sin(x * 0.45) * Math.cos(z * 0.4) * 0.35;
  const edge = d > 16 ? -(d - 16) * 0.8 : 0;
  return hill + waves + edge;
}

type State = 'done' | 'open' | 'locked';

export function World3D({
  world,
  states,
  stars,
  current,
  mascot,
  labels,
  onPlay,
}: {
  world: World;
  states: State[];
  stars: number[];
  current: number;
  mascot: MascotId;
  labels: { building: string };
  onPlay: (i: number) => void;
}) {
  const pts = useMemo(() => nodePositions(world.levels.length), [world.levels.length]);
  const [focus, setFocus] = useState(Math.max(0, current));
  return (
    <div className="world3d">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 34, 38], fov: 42 }}
        gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.15 }}
      >
        <Suspense fallback={null}>
          <Environment files={`${import.meta.env.BASE_URL}hdr/sunset_2k.hdr`} background backgroundBlurriness={0.03} environmentIntensity={1.1} />
        </Suspense>
        <fog attach="fog" args={['#f0c69a', 70, 160]} />
        <directionalLight
          position={[-20, 12, 14]}
          color="#ffb877"
          intensity={2.4}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-22}
          shadow-camera-right={22}
          shadow-camera-top={22}
          shadow-camera-bottom={-22}
        />
        <Suspense fallback={null}>
          <Water />
          <Island />
          <Path pts={pts} />
        </Suspense>
        <Suspense fallback={null}>
          {world.levels.map((lvl, i) => (
            <Zone key={lvl.id} index={i} pos={pts[i]} state={states[i]} boss={!!lvl.boss} />
          ))}
          <Cafe pos={pts[pts.length - 1]} />
        </Suspense>
        <Sparkles count={90} scale={[34, 6, 34]} position={[0, 3, 0]} size={4} speed={0.3} color="#ffd9a0" opacity={0.9} />
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.55} luminanceThreshold={0.72} mipmapBlur />
          <DepthOfField focusDistance={0.04} focalLength={0.1} bokehScale={1.2} />
          <Vignette eskil={false} offset={0.25} darkness={0.55} />
          <Noise opacity={0.025} />
        </EffectComposer>
        {world.levels.map((lvl, i) => (
          <LevelNode
            key={lvl.id}
            pos={pts[i]}
            number={lvl.number}
            title={lvl.title}
            boss={!!lvl.boss}
            state={states[i]}
            stars={stars[i]}
            isCurrent={i === current}
            building={!lvl.lesson ? labels.building : undefined}
            onClick={() => {
              setFocus(i);
              if (states[i] !== 'locked') setTimeout(() => onPlay(i), 450);
            }}
          />
        ))}
        {current >= 0 && (
          <Html position={[pts[current].x + 2.4, pts[current].y + 1.2, pts[current].z + 0.6]} center distanceFactor={14} zIndexRange={[20, 0]}>
            <div className="m3d-mascot"><Mascot id={mascot} size={90} /></div>
          </Html>
        )}
        <CameraRig target={pts[focus]} />
      </Canvas>
    </div>
  );
}

function CameraRig({ target }: { target: THREE.Vector3 }) {
  const controls = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const { camera, size } = useThree();
  const goal = useRef(new THREE.Vector3());
  const look = useRef(new THREE.Vector3());
  const flying = useRef(true);
  useEffect(() => {
    flying.current = true;
    // câmera fica do lado de fora da espiral, um pouco acima, olhando a fase
    // vista de "tabuleiro": sempre do mesmo ângulo (sul, alto), deslizando até a fase.
    // Em tela de celular (retrato) afasta mais, para caber a mesma largura de cenário.
    const far = THREE.MathUtils.clamp(1.1 / (size.width / size.height), 1, 1.9);
    goal.current.set(target.x * 0.75, target.y + 13 * far, target.z * 0.75 + 11 * far);
  }, [target, size.width, size.height]);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    const k = 1 - Math.pow(0.02, dt);
    look.current.copy(target).multiplyScalar(0.75);
    c.target.lerp(look.current, k);
    if (flying.current) {
      camera.position.lerp(goal.current, k);
      if (camera.position.distanceTo(goal.current) < 0.15) flying.current = false;
    }
    c.update();
  });
  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      minDistance={10}
      maxDistance={48}
      minPolarAngle={0.3}
      maxPolarAngle={1.05}
      enableDamping
      onStart={() => { flying.current = false; }}
    />
  );
}

const T = (n: string) => `${import.meta.env.BASE_URL}tex/${n}`;

function useTiled(files: string[], repeat: number) {
  const tex = useTexture(files);
  (Array.isArray(tex) ? tex : [tex]).forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 8;
  });
  return tex as THREE.Texture[];
}

function Island() {
  const [diff, nor, arm] = useTiled([T('grass_ground_diff.jpg'), T('grass_ground_nor.jpg'), T('grass_ground_arm.jpg')], 22);
  diff.colorSpace = THREE.SRGBColorSpace;
  const geo = useMemo(() => {
    const g = new THREE.CircleGeometry(21, 160, 0, Math.PI * 2);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial map={diff} color="#a6d46f" normalMap={nor} aoMap={arm} roughnessMap={arm} roughness={1} metalness={0} />
    </mesh>
  );
}

function Water() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = -1.1 + Math.sin(clock.elapsedTime * 0.8) * 0.05;
  });
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} position={[0, -1.1, 0]} receiveShadow>
      <circleGeometry args={[80, 64]} />
      <meshStandardMaterial color="#2f7fa8" roughness={0.12} metalness={0.35} transparent opacity={0.92} envMapIntensity={1.4} />
    </mesh>
  );
}

function Path({ pts }: { pts: THREE.Vector3[] }) {
  const [diff, nor, arm] = useTiled([T('rocky_trail_diff.jpg'), T('rocky_trail_nor.jpg'), T('rocky_trail_arm.jpg')], 1);
  diff.colorSpace = THREE.SRGBColorSpace;
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.clone()), false, 'catmullrom', 0.4);
    const n = 240;
    const half = 0.95;
    const v: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = curve.getPointAt(t);
      const tg = curve.getTangentAt(t);
      const sd = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
      for (const k of [-1, 1]) {
        const x = p.x + sd.x * half * k;
        const z = p.z + sd.z * half * k;
        v.push(x, heightAt(x, z) + 0.05, z);
        uv.push(k < 0 ? 0 : 1, t * 26);
      }
      if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [pts]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial map={diff} normalMap={nor} aoMap={arm} roughnessMap={arm} roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  );
}

const M = (n: string) => `${import.meta.env.BASE_URL}models/${n}.glb`;
const MODEL_NAMES = ['jacaranda_tree', 'shrub_02', 'shrub_04', 'fern_02', 'rock_07', 'rock_09', 'rock_moss_set_01', 'tree_stump_01', 'CoffeeCart_01', 'WoodenTable_01', 'WoodenChair_01', 'Lantern_01', 'stone_fire_pit'];
MODEL_NAMES.forEach((n) => useGLTF.preload(M(n)));

function Model({ name, position, scale = 1, rotY = 0 }: { name: string; position: [number, number, number]; scale?: number; rotY?: number }) {
  const { scene } = useGLTF(M(name));
  return <Clone object={scene} position={position} scale={scale} rotation-y={rotY} castShadow receiveShadow />;
}

/** Cenário de cada fase: árvores, pedras e flores. Bloqueada = escondida sob nuvens; aberta = cresce. */
function Zone({ index, pos, state, boss }: { index: number; pos: THREE.Vector3; state: State; boss: boolean }) {
  const group = useRef<THREE.Group>(null);
  const clouds = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    const kinds: [string, number][] = [['shrub_02', 1.3], ['fern_02', 1.6], ['rock_07', 0.45], ['shrub_04', 1.2], ['rock_moss_set_01', 0.5], ['fern_02', 1.4], ['rock_09', 0.45], ['tree_stump_01', 0.7], ['shrub_02', 1.0]];
    const list = Array.from({ length: boss ? 9 : 7 }, (_, k) => {
      const a = rand(index * 31 + k) * Math.PI * 2;
      const r = 2.6 + rand(index * 17 + k) * 2.2;
      const x = pos.x + Math.cos(a) * r;
      const z = pos.z + Math.sin(a) * r;
      const [name, sc] = kinds[(k + index) % kinds.length];
      return { x, y: heightAt(x, z), z, name, s: sc * (0.8 + rand(index + k * 5) * 0.5), rot: rand(k * 7 + index) * 6.28 };
    });
    // uma árvore grande por clareira (exceto o topo, onde fica o café)
    if (index < 7 && index % 2 === 0) {
      const a = rand(index * 5 + 2) * Math.PI * 2;
      const x = pos.x + Math.cos(a) * 4.2;
      const z = pos.z + Math.sin(a) * 4.2;
      list.push({ x, y: heightAt(x, z), z, name: 'jacaranda_tree', s: 0.26, rot: rand(index) * 6.28 });
    }
    return list;
  }, [index, pos, boss]);
  const open = state !== 'locked';
  useFrame((_, dt) => {
    const k = 1 - Math.pow(0.05, dt);
    if (group.current) {
      const target = open ? 1 : 0.45;
      const s = THREE.MathUtils.lerp(group.current.scale.x, target, k);
      group.current.scale.setScalar(s);
    }
    if (clouds.current) {
      clouds.current.position.y = THREE.MathUtils.lerp(clouds.current.position.y, open ? 9 : 0, k * 0.6);
      clouds.current.children.forEach((c) => {
        const m = (c as THREE.Sprite).material as THREE.SpriteMaterial;
        m.opacity = THREE.MathUtils.lerp(m.opacity, open ? 0 : 0.7, k);
      });
      clouds.current.visible = clouds.current.position.y < 8.5;
    }
  });
  return (
    <>
      <group ref={group} position={[pos.x, 0, pos.z]} scale={open ? 1 : 0.45}>
        {items.map((it, k) => (
          <Model key={k} name={it.name} position={[it.x - pos.x, it.y, it.z - pos.z]} scale={it.s} rotY={it.rot} />
        ))}
      </group>
      <group ref={clouds} position={[0, 0, 0]}>
        {[0, 1, 2, 3, 4].map((k) => (
          <sprite
            key={k}
            scale={[3.4 + (k % 3) * 0.5, 2.4, 1]}
            position={[pos.x + Math.cos(k * 1.25 + index) * 1.6, pos.y + 1.5 + (k % 2) * 0.4, pos.z + Math.sin(k * 1.25 + index) * 1.6]}
          >
            <spriteMaterial map={mistTexture()} transparent opacity={0.75} depthWrite={false} color="#f3e6ff" />
          </sprite>
        ))}
      </group>
    </>
  );
}

function LevelNode({
  pos,
  number,
  title,
  boss,
  state,
  stars,
  isCurrent,
  building,
  onClick,
}: {
  pos: THREE.Vector3;
  number: number;
  title: string;
  boss: boolean;
  state: State;
  stars: number;
  isCurrent: boolean;
  building?: string;
  onClick: () => void;
}) {
  const top = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const color = state === 'done' ? '#f6b026' : state === 'open' ? '#8b4bff' : '#a9b4bd';
  const r = boss ? 1.25 : 0.95;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (top.current) top.current.position.y = 0.55 + (isCurrent ? Math.sin(t * 3) * 0.12 : 0) + (hover ? 0.1 : 0);
    if (ring.current) {
      const s = 1 + ((t * 0.8) % 1) * 0.8;
      ring.current.scale.set(s, s, s);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - ((t * 0.8) % 1));
    }
  });
  return (
    <group position={pos}>
      <mesh castShadow receiveShadow position={[0, 0.2, 0]}>
        <cylinderGeometry args={[r * 1.15, r * 1.3, 0.4, 24]} />
        <meshStandardMaterial color="#d8c08a" roughness={0.9} />
      </mesh>
      <mesh
        ref={top}
        castShadow
        position={[0, 0.55, 0]}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = state === 'locked' ? 'not-allowed' : 'pointer'; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
      >
        <cylinderGeometry args={[r, r, 0.35, 32]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.1} emissive={isCurrent ? '#3a1580' : '#000'} emissiveIntensity={0.5} />
      </mesh>
      {isCurrent && (
        <mesh ref={ring} rotation-x={-Math.PI / 2} position={[0, 0.42, 0]}>
          <ringGeometry args={[r * 1.2, r * 1.4, 40]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
        </mesh>
      )}
      <Html position={[0, 1.15, 0]} center distanceFactor={12} zIndexRange={[10, 0]} pointerEvents="none">
        <div className={`n3d ${state} ${boss ? 'boss' : ''} ${isCurrent ? 'current' : ''}`}>
          {state === 'done' && <div className="n3d-stars">{[0, 1, 2].map((k) => <span key={k} className={k < stars ? 'on' : ''}>★</span>)}</div>}
          <div className="n3d-num">{state === 'locked' ? '🔒' : boss ? '👑' : number}</div>
          <div className="n3d-title">{title}</div>
          {building && <div className="n3d-soon">{building}</div>}
        </div>
      </Html>
    </group>
  );
}

function Cafe({ pos }: { pos: THREE.Vector3 }) {
  const x = pos.x * 0.2 - 2.6;
  const z = pos.z * 0.2 - 1.4;
  const y = heightAt(x, z);
  return (
    <group position={[x, y, z]} rotation-y={0.5}>
      <Model name="CoffeeCart_01" position={[0, 0, 0]} scale={1.2} />
      <Model name="WoodenTable_01" position={[2.2, 0, 0.8]} scale={1.1} />
      <Model name="WoodenChair_01" position={[2.9, 0, 1.3]} scale={1.1} rotY={-2} />
      <Model name="WoodenChair_01" position={[1.6, 0, 1.5]} scale={1.1} rotY={2.6} />
      <Model name="Lantern_01" position={[2.2, 0.8, 0.8]} scale={0.8} />
      <Model name="stone_fire_pit" position={[-2.2, 0, 1.2]} scale={1.0} />
      <pointLight position={[2.2, 1.6, 0.8]} color="#ffb04a" intensity={14} distance={9} decay={2} />
      <pointLight position={[-2.2, 0.8, 1.2]} color="#ff8a3a" intensity={10} distance={7} decay={2} />
    </group>
  );
}
