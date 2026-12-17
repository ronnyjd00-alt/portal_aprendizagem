// Mapa 3D do mundo (three.js + react-three-fiber). Custo zero: tudo é geometria procedural.
// Cada fase tem a sua "clareira" de cenário. Fases bloqueadas ficam cobertas por nuvens; quando a fase
// abre, as nuvens se dissipam e o cenário cresce. Para um visual realista, um cenário gerado
// (Gaussian Splat do Marble) pode entrar no lugar de <Island/>; as posições das fases continuam aqui.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, Sky } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { World } from '../content/types';
import { Mascot, type MascotId } from './Mascot';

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
        <Sky sunPosition={[30, 18, 10]} turbidity={6} rayleigh={1.2} mieCoefficient={0.004} />
        <fog attach="fog" args={['#d6efff', 45, 95]} />
        <hemisphereLight args={['#eaf7ff', '#6aa84f', 1.4]} />
        <ambientLight intensity={0.25} />
        <directionalLight
          position={[18, 22, 10]}
          intensity={1.6}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-22}
          shadow-camera-right={22}
          shadow-camera-top={22}
          shadow-camera-bottom={-22}
        />
        <Water />
        <Island />
        <Path pts={pts} />
        {world.levels.map((lvl, i) => (
          <Zone key={lvl.id} index={i} pos={pts[i]} state={states[i]} boss={!!lvl.boss} />
        ))}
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
        <Cafe pos={pts[pts.length - 1]} />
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

function Island() {
  const geo = useMemo(() => {
    const g = new THREE.CircleGeometry(21, 140, 0, Math.PI * 2);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    const grass = new THREE.Color('#86d65a');
    const grass2 = new THREE.Color('#5fbf4a');
    const sand = new THREE.Color('#e9d39a');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = heightAt(x, z);
      pos.setY(i, y);
      const d = Math.sqrt(x * x + z * z);
      const c = d > 15.6 ? sand : grass.clone().lerp(grass2, (Math.sin(x * 1.3) * Math.cos(z * 1.1) + 1) / 2);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} flatShading />
      </mesh>
    </group>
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
      <meshStandardMaterial color="#3fb4e6" roughness={0.18} metalness={0.2} transparent opacity={0.9} />
    </mesh>
  );
}

function Path({ pts }: { pts: THREE.Vector3[] }) {
  const stones = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.clone()), false, 'catmullrom', 0.4);
    const n = 170;
    return Array.from({ length: n }, (_, i) => {
      const p = curve.getPointAt(i / (n - 1));
      const tng = curve.getTangentAt(i / (n - 1));
      const side = new THREE.Vector3(-tng.z, 0, tng.x).normalize();
      const off = (rand(i + 3) - 0.5) * 0.7;
      const x = p.x + side.x * off;
      const z = p.z + side.z * off;
      return { x, y: heightAt(x, z) + 0.04, z, s: 0.35 + rand(i) * 0.25, r: rand(i + 9) * Math.PI };
    });
  }, [pts]);
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = new THREE.Matrix4();
    stones.forEach((s, i) => {
      m.compose(new THREE.Vector3(s.x, s.y, s.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.r, 0)), new THREE.Vector3(s.s * 1.6, 0.12, s.s));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [stones]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, stones.length]} receiveShadow castShadow>
      <cylinderGeometry args={[0.5, 0.55, 1, 7]} />
      <meshStandardMaterial color="#f2dca8" roughness={0.9} flatShading />
    </instancedMesh>
  );
}

/** Cenário de cada fase: árvores, pedras e flores. Bloqueada = escondida sob nuvens; aberta = cresce. */
function Zone({ index, pos, state, boss }: { index: number; pos: THREE.Vector3; state: State; boss: boolean }) {
  const group = useRef<THREE.Group>(null);
  const clouds = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    return Array.from({ length: boss ? 9 : 6 }, (_, k) => {
      const a = rand(index * 31 + k) * Math.PI * 2;
      const r = 2 + rand(index * 17 + k) * 2.4;
      const x = pos.x + Math.cos(a) * r;
      const z = pos.z + Math.sin(a) * r;
      const kind = rand(index * 7 + k * 3) > 0.35 ? 'tree' : rand(k + index) > 0.5 ? 'rock' : 'flower';
      return { x, z, y: heightAt(x, z), kind, s: 0.7 + rand(index + k * 5) * 0.6, hue: rand(index * 3 + k) };
    });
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
        const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial;
        m.opacity = THREE.MathUtils.lerp(m.opacity, open ? 0 : 0.6, k);
      });
      clouds.current.visible = clouds.current.position.y < 8.5;
    }
  });
  return (
    <>
      <group ref={group} position={[pos.x, 0, pos.z]} scale={open ? 1 : 0.45}>
        {items.map((it, k) => (
          <group key={k} position={[it.x - pos.x, it.y, it.z - pos.z]} scale={it.s}>
            {it.kind === 'tree' && (
              <>
                <mesh position={[0, 0.5, 0]} castShadow>
                  <cylinderGeometry args={[0.12, 0.18, 1, 6]} />
                  <meshStandardMaterial color="#7a4b26" />
                </mesh>
                <mesh position={[0, 1.5, 0]} castShadow>
                  <icosahedronGeometry args={[0.85, 0]} />
                  <meshStandardMaterial color={open ? new THREE.Color().setHSL(0.26 + it.hue * 0.08, 0.6, 0.42) : '#8e9a8e'} flatShading />
                </mesh>
              </>
            )}
            {it.kind === 'rock' && (
              <mesh position={[0, 0.2, 0]} castShadow>
                <dodecahedronGeometry args={[0.45, 0]} />
                <meshStandardMaterial color="#b9bfb4" flatShading />
              </mesh>
            )}
            {it.kind === 'flower' && (
              <mesh position={[0, 0.25, 0]}>
                <sphereGeometry args={[0.22, 8, 6]} />
                <meshStandardMaterial color={open ? new THREE.Color().setHSL(it.hue, 0.8, 0.65) : '#aaa'} emissive={open ? '#331100' : '#000'} />
              </mesh>
            )}
          </group>
        ))}
      </group>
      <group ref={clouds} position={[0, 0, 0]}>
        {[0, 1, 2, 3, 4].map((k) => (
          <mesh key={k} scale={[1, 0.5, 1]} position={[pos.x + Math.cos(k * 1.25 + index) * 2.7, pos.y + 1.6 + (k % 2) * 0.3, pos.z + Math.sin(k * 1.25 + index) * 2.7]}>
            <sphereGeometry args={[0.7 + (k % 3) * 0.2, 14, 10]} />
            <meshStandardMaterial color="#ffffff" emissive="#dfe9f5" emissiveIntensity={0.55} transparent opacity={0.6} depthWrite={false} roughness={1} />
          </mesh>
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
  const x = pos.x * 0.2;
  const z = pos.z * 0.2;
  const y = heightAt(x, z);
  return (
    <group position={[x - 2.4, y, z - 1.2]} rotation-y={0.6}>
      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <boxGeometry args={[3, 2, 2.4]} />
        <meshStandardMaterial color="#ffe7c2" />
      </mesh>
      <mesh position={[0, 2.55, 0]} castShadow>
        <coneGeometry args={[2.4, 1.3, 4]} />
        <meshStandardMaterial color="#e8553f" flatShading />
      </mesh>
      <mesh position={[0, 0.75, 1.21]}>
        <boxGeometry args={[0.8, 1.4, 0.05]} />
        <meshStandardMaterial color="#8a5a33" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.05, 1.2, 1.21]}>
          <boxGeometry args={[0.6, 0.6, 0.05]} />
          <meshStandardMaterial color="#8fd3e8" emissive="#3a7a90" emissiveIntensity={0.3} />
        </mesh>
      ))}
      {/* toldo listrado */}
      {Array.from({ length: 6 }).map((_, k) => (
        <mesh key={k} position={[-1.25 + k * 0.5, 1.75, 1.45]} rotation-x={0.5}>
          <boxGeometry args={[0.5, 0.05, 0.7]} />
          <meshStandardMaterial color={k % 2 ? '#ffffff' : '#ff6f61'} />
        </mesh>
      ))}
    </group>
  );
}
