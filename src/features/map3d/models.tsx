import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { prefersReducedMotion } from '../../shared/theme/theme';
import type { PropPlacement } from './layout';

/** Loader GLTF com suporte a Meshopt (modelos otimizados com @gltf-transform/cli). */
export function useOptimizedGLTF(url: string) {
  return useGLTF(url, false, false, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
}

export const PRELOAD_MODELS = [
  '/models/tree-oak.glb',
  '/models/tree-oak-fall.glb',
  '/models/tree-detailed.glb',
  '/models/tree-pine-round.glb',
  '/models/tree-pine-tall.glb',
  '/models/bush-detailed.glb',
  '/models/bush-large.glb',
  '/models/flower-purple.glb',
  '/models/flower-red.glb',
  '/models/flower-yellow.glb',
  '/models/grass-large.glb',
  '/models/fern.glb',
  '/models/mushroom-red.glb',
  '/models/rock-large.glb',
  '/models/rock-medium.glb',
  '/models/stone-tall.glb',
  '/models/bridge-wood.glb',
  '/models/lily-large.glb',
  '/models/canoe.glb',
  '/models/campfire.glb',
  '/models/sign.glb',
  '/models/fence.glb',
  '/models/statue-ring.glb',
  '/models/platform-stone.glb',
  '/models/path-stone-circle.glb',
  '/models/lantern.glb',
  '/models/stall-red.glb',
  '/models/fountain.glb',
  '/models/house-wall-door.glb',
  '/models/house-wall-window.glb',
  '/models/house-roof-gable.glb',
  '/models/tower-base.glb',
  '/models/tower-mid.glb',
  '/models/tower-roof.glb',
  '/models/castle-gate.glb',
  '/models/flag-banner.glb',
  '/models/flag-pennant.glb',
];

export const CITY_MODELS = [
  '/models/city/city-building-a.glb',
  '/models/city/city-building-b.glb',
  '/models/city/city-building-c.glb',
  '/models/city/city-building-d.glb',
  '/models/city/city-building-e.glb',
  '/models/city/city-building-f.glb',
  '/models/city/city-skyscraper-a.glb',
  '/models/city/city-skyscraper-b.glb',
  '/models/city/city-house-a.glb',
  '/models/city/city-house-b.glb',
  '/models/city/city-house-c.glb',
  '/models/city/city-tree-small.glb',
  '/models/city/city-tree-large.glb',
  '/models/city/city-light-curved.glb',
  '/models/city/city-light-square.glb',
  '/models/city/city-traffic-light.glb',
  '/models/city/city-car-sedan.glb',
  '/models/city/city-car-taxi.glb',
  '/models/city/city-car-suv.glb',
  '/models/city/city-car-delivery.glb',
  '/models/fountain.glb',
];

export function preloadValleyModels() {
  for (const url of PRELOAD_MODELS) {
    useGLTF.preload(url, false, false, (loader) => {
      loader.setMeshoptDecoder(MeshoptDecoder);
    });
  }
}

export function preloadCityModels() {
  for (const url of CITY_MODELS) {
    useGLTF.preload(url, false, false, (loader) => {
      loader.setMeshoptDecoder(MeshoptDecoder);
    });
  }
}

function tuneMaterial(m: THREE.Material, tint?: string): THREE.Material {
  const mat = m.clone();
  const std = mat as THREE.MeshStandardMaterial;
  if (std.map && (std.transparent || std.alphaTest > 0)) {
    std.alphaTest = Math.max(std.alphaTest || 0, 0.42);
    std.transparent = false;
    std.depthWrite = true;
    std.side = THREE.DoubleSide;
  }
  if (tint && 'color' in std && std.color instanceof THREE.Color) {
    std.color.lerp(new THREE.Color(tint), 0.55);
  }
  return mat;
}

interface GlbModelProps {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  tint?: string;
  sway?: boolean;
  swaySeed?: number;
}

/** Renderiza uma instância clonada de um modelo GLB pronto com sombra e balanço de vento opcional. */
export function GlbModel({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  castShadow = true,
  receiveShadow = true,
  tint,
  sway = false,
  swaySeed = 0,
}: GlbModelProps) {
  const { scene } = useOptimizedGLTF(url);
  const groupRef = useRef<THREE.Group>(null);
  const reduced = prefersReducedMotion();

  const cloned = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        if (mesh.material) {
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map((m) => tuneMaterial(m, tint))
            : tuneMaterial(mesh.material, tint);
        }
      }
    });
    return c;
  }, [scene, castShadow, receiveShadow, tint]);

  useEffect(() => {
    return () => {
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
    };
  }, [cloned]);

  useFrame(({ clock }) => {
    if (!sway || reduced || !groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.rotation.z = Math.sin(t * 1.15 + swaySeed) * 0.024;
    groupRef.current.rotation.x = Math.cos(t * 0.85 + swaySeed * 0.7) * 0.014;
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      <primitive object={cloned} />
    </group>
  );
}

/** Renderiza múltiplas ocorrências de um mesmo GLB via InstancedMesh (GPU instancing). */
function InstancedModelBatch({
  url,
  items,
  castShadow,
  sway,
  envFps = 60,
}: {
  url: string;
  items: PropPlacement[];
  castShadow: boolean;
  sway: boolean;
  envFps?: number;
}) {
  const { scene } = useOptimizedGLTF(url);
  const meshRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const reduced = prefersReducedMotion();
  const lastStep = useRef(0);

  // Extrai todas as sub-malhas do GLB com sua matriz local relativa à raiz
  const parts = useMemo(() => {
    scene.updateWorldMatrix(true, true);
    const invRoot = scene.matrixWorld.clone().invert();
    const list: { geometry: THREE.BufferGeometry; material: THREE.Material; localMatrix: THREE.Matrix4 }[] = [];
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const localMatrix = invRoot.clone().multiply(mesh.matrixWorld);
        const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        list.push({
          geometry: mesh.geometry,
          material: tuneMaterial(mat),
          localMatrix,
        });
      }
    });
    return list;
  }, [scene]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const finalMat = useMemo(() => new THREE.Matrix4(), []);

  const applyMatrices = (time: number) => {
    for (let pIdx = 0; pIdx < parts.length; pIdx++) {
      const inst = meshRefs.current[pIdx];
      if (!inst) continue;
      const partLocal = parts[pIdx].localMatrix;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        dummy.position.set(item.position[0], item.position[1], item.position[2]);
        const swayZ = sway && !reduced ? Math.sin(time * 1.15 + i * 0.73) * 0.025 : 0;
        const swayX = sway && !reduced ? Math.cos(time * 0.85 + i * 0.51) * 0.014 : 0;
        dummy.rotation.set(swayX, item.rotationY, swayZ);
        dummy.scale.setScalar(item.scale);
        dummy.updateMatrix();
        finalMat.copy(dummy.matrix).multiply(partLocal);
        inst.setMatrixAt(i, finalMat);
      }
      inst.instanceMatrix.needsUpdate = true;
    }
  };

  useEffect(() => {
    applyMatrices(0);
    return () => {
      parts.forEach((p) => p.material.dispose());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parts, items]);

  useFrame(({ clock }) => {
    if (!sway || reduced || envFps <= 0) return;
    const t = clock.getElapsedTime();
    if (envFps < 55 && t - lastStep.current < 1 / envFps) return;
    lastStep.current = t;
    applyMatrices(t);
  });

  return (
    <group>
      {parts.map((part, pIdx) => (
        <instancedMesh
          key={`${url}-part-${pIdx}`}
          ref={(el) => {
            meshRefs.current[pIdx] = el;
          }}
          args={[part.geometry, part.material, items.length]}
          castShadow={castShadow}
          receiveShadow
          frustumCulled={false}
        />
      ))}
    </group>
  );
}

/** Agrupa props repetidos por URL de GLB usando GPU instancing. */
export function PropGroup({
  items,
  castShadow = true,
  envFps = 60,
}: {
  items: PropPlacement[];
  castShadow?: boolean;
  envFps?: number;
}) {
  const byModel = useMemo(() => {
    const map = new Map<string, PropPlacement[]>();
    for (const item of items) {
      const arr = map.get(item.model) ?? [];
      arr.push(item);
      map.set(item.model, arr);
    }
    return [...map.entries()];
  }, [items]);

  return (
    <group>
      {byModel.map(([url, groupItems]) => (
        <InstancedModelBatch
          key={url}
          url={url}
          items={groupItems}
          castShadow={castShadow}
          sway={Boolean(groupItems[0]?.sway)}
          envFps={envFps}
        />
      ))}
    </group>
  );
}

let cachedHaloTex: THREE.CanvasTexture | null = null;
function getHaloTexture(): THREE.CanvasTexture | null {
  if (cachedHaloTex) return cachedHaloTex;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.4, 'rgba(255,220,140,0.42)');
  grad.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  cachedHaloTex = new THREE.CanvasTexture(c);
  cachedHaloTex.colorSpace = THREE.SRGBColorSpace;
  return cachedHaloTex;
}

/** Halo aditivo barato (substitui pointLights em lanternas e fogueira sem custo de sombreamento). */
export function AdditiveGlow({
  position,
  color = '#ffb547',
  scale = 1.6,
  opacity = 0.72,
}: {
  position: [number, number, number];
  color?: string;
  scale?: number;
  opacity?: number;
}) {
  const tex = useMemo(() => getHaloTexture(), []);
  if (!tex) return null;
  return (
    <sprite position={position} scale={[scale, scale, 1]}>
      <spriteMaterial
        map={tex}
        color={color}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </sprite>
  );
}

/** Sombra falsa em 1 draw call para árvores no nível de qualidade baixa (sem shadow maps). */
export function BakedTreeShadows({ trees }: { trees: PropPlacement[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.CircleGeometry(1.15, 16);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#09111f',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    const inst = ref.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    trees.forEach((t, i) => {
      dummy.position.set(t.position[0], t.position[1] + 0.13, t.position[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(Math.max(0.75, t.scale * 3.1));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [trees, geo, mat]);

  if (trees.length === 0) return null;
  return <instancedMesh ref={ref} args={[geo, mat, trees.length]} frustumCulled={false} />;
}
