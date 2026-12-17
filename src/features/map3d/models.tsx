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

export function preloadValleyModels() {
  for (const url of PRELOAD_MODELS) {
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

/** Renderiza múltiplas ocorrências de um mesmo GLB via InstancedMesh (60 fps em celular/notebook). */
function InstancedModelBatch({
  url,
  items,
  castShadow,
  sway,
}: {
  url: string;
  items: PropPlacement[];
  castShadow: boolean;
  sway: boolean;
}) {
  const { scene } = useOptimizedGLTF(url);
  const meshRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const reduced = prefersReducedMotion();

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parts, items]);

  useFrame(({ clock }) => {
    if (!sway || reduced) return;
    applyMatrices(clock.getElapsedTime());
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
export function PropGroup({ items, castShadow = true }: { items: PropPlacement[]; castShadow?: boolean }) {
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
        />
      ))}
    </group>
  );
}
