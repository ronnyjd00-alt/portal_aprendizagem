import * as THREE from 'three';
import { getWorld1, getWorld2 } from '../../content/sql/w1';
import type { ContentLang } from '../../content/sql/w1/i18n';
import type { World } from '../../content/types';

export type WorldLevel = World['levels'][number];

export interface PhasePoint {
  index: number;
  level: WorldLevel;
  x: number;
  y: number;
  z: number;
  curveT: number;
}

export interface PropPlacement {
  model: string;
  position: [number, number, number];
  rotationY: number;
  scale: number;
  sway?: boolean;
}

/** Linha central do rio serpenteando pelo vale (eixo Z em função de X). */
export function riverCenterZ(x: number): number {
  return 0.4 + Math.sin(x * 0.16) * 1.85 + Math.cos(x * 0.08) * 0.6;
}

/** Largura aproximada do leito do rio no ponto X. */
export function riverHalfWidth(x: number): number {
  return 1.75 + Math.sin(x * 0.25 + 1.1) * 0.28;
}

/** Pontos de controle do caminho principal serpenteante (Fase 1 → Ponte → Chefe 12). */
const TRAIL_CONTROL: [number, number][] = [
  [-6.2, 11.4], // 0: Fase 1
  [-2.2, 10.6], // 1: Fase 2
  [2.2, 9.6],   // 2: Fase 3
  [6.8, 8.6],   // 3: Fase 4
  [4.2, 5.6],   // 4: Fase 5
  [0.8, 4.5],   // 5: Fase 6 (margem sul seca antes da ponte)
  [-0.2, 0.94], // 6: Ponte de madeira sobre o centro do rio
  [-3.2, -3.4], // 7: Fase 7 (prado norte plano após a ponte)
  [-6.2, -6.2], // 8: Fase 8
  [-2.2, -8.2], // 9: Fase 9
  [2.4, -6.8],  // 10: Fase 10
  [5.4, -9.4],  // 11: Fase 11
  [0.6, -11.4], // 12: Fase 12 — Chefe (diante do Castelo)
];

/** Posições exatas das 12 fases jogáveis do Módulo 1 (Mundo 1 de SQL). */
export const PHASE_COORDS: [number, number][] = [
  [-6.2, 11.4], // 1
  [-2.2, 10.6], // 2
  [2.2, 9.6],   // 3
  [6.8, 8.6],   // 4
  [4.2, 5.6],   // 5
  [0.8, 4.5],   // 6
  [-3.2, -3.4], // 7
  [-6.2, -6.2], // 8
  [-2.2, -8.2], // 9
  [2.4, -6.8],  // 10
  [5.4, -9.4],  // 11
  [0.6, -11.4], // 12 (Chefe)
];

export const TRAIL_CURVE_2D = new THREE.CatmullRomCurve3(
  TRAIL_CONTROL.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  false,
  'catmullrom',
  0.45,
);

const TRAIL_SAMPLES = TRAIL_CURVE_2D.getPoints(120);

export function distanceToTrail(x: number, z: number): number {
  let minD2 = Infinity;
  for (let i = 0; i < TRAIL_SAMPLES.length; i++) {
    const p = TRAIL_SAMPLES[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD2) minD2 = d2;
  }
  return Math.sqrt(minD2);
}

/** Encontra o parâmetro t (0..1) na curva mais próximo de (x, z). */
function nearestCurveT(x: number, z: number): number {
  let bestT = 0;
  let bestD2 = Infinity;
  const steps = 240;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = TRAIL_CURVE_2D.getPointAt(t);
    const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestT = t;
    }
  }
  return bestT;
}

/** Relevo base contínuo do vale (sem os platôs circulares das fases). */
function baseTerrainHeight(x: number, z: number): number {
  const northSlope = THREE.MathUtils.smoothstep(-z, -6, 15) * 1.95;

  const rolling =
    Math.sin(x * 0.19) * Math.cos(z * 0.18) * 0.32 +
    Math.sin(x * 0.42 + z * 0.31) * 0.1;

  const sideRidge = THREE.MathUtils.smoothstep(Math.abs(x), 9.5, 22) * 3.1;
  const backMountain = THREE.MathUtils.smoothstep(-z, 13.5, 22) * 4.2;

  let h = 0.42 + northSlope + rolling + sideRidge + backMountain;

  const castleDist = Math.hypot(x - 0.6, z + 13.6);
  if (castleDist < 4.8) {
    const t = 1 - THREE.MathUtils.smoothstep(castleDist, 1.8, 4.8);
    h = THREE.MathUtils.lerp(h, 2.35, t);
  }

  const cafeDist = Math.hypot(x + 9.4, z - 10.6);
  if (cafeDist < 3.8) {
    const t = 1 - THREE.MathUtils.smoothstep(cafeDist, 1.5, 3.8);
    h = THREE.MathUtils.lerp(h, 0.56, t);
  }

  const rDist = Math.abs(z - riverCenterZ(x));
  const rW = riverHalfWidth(x);
  if (rDist < rW + 1.8) {
    const riverCut = 1 - THREE.MathUtils.smoothstep(rDist, rW * 0.55, rW + 1.8);
    h = THREE.MathUtils.lerp(h, -0.78, riverCut);
  }

  return h;
}

/** Platôs nivelados pré-calculados para garantir que o círculo de cada fase fique 100% plano e completo. */
const PHASE_PLATEAUS = PHASE_COORDS.map(([px, pz]) => ({
  x: px,
  z: pz,
  y: Math.max(0.56, baseTerrainHeight(px, pz)),
}));

/** Altura contínua do relevo do vale com platôs circulares nivelados em todas as 8 fases. */
export function terrainHeight(x: number, z: number): number {
  let h = baseTerrainHeight(x, z);

  for (let i = 0; i < PHASE_PLATEAUS.length; i++) {
    const pad = PHASE_PLATEAUS[i];
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d < 2.75) {
      const flat = 1 - THREE.MathUtils.smoothstep(d, 1.55, 2.75);
      h = THREE.MathUtils.lerp(h, pad.y, flat);
    }
  }

  return h;
}

/** Ponto 3D sobre a trilha no parâmetro t ∈ [0,1], subindo suavemente sobre o tabuleiro da ponte. */
export function trailPoint3D(t: number): THREE.Vector3 {
  const p = TRAIL_CURVE_2D.getPointAt(THREE.MathUtils.clamp(t, 0, 1));
  const rDist = Math.abs(p.z - riverCenterZ(p.x));
  const rW = riverHalfWidth(p.x);
  let y = terrainHeight(p.x, p.z);
  if (rDist < rW + 0.9) {
    const bridgeBlend = 1 - THREE.MathUtils.smoothstep(rDist, rW * 0.55, rW + 0.9);
    y = Math.max(y, THREE.MathUtils.lerp(y, 0.56, bridgeBlend));
  }
  return new THREE.Vector3(p.x, y, p.z);
}

const PHASE_GEOMETRY = PHASE_COORDS.map(([x, z]) => ({
  x,
  y: terrainHeight(x, z),
  z,
  curveT: nearestCurveT(x, z),
}));

const WORLD2_PAD_INDICES = [0, 1, 3, 5, 6, 7, 9, 10, 11];

export function getWorldPhases(worldNum: 1 | 2, lang: ContentLang): PhasePoint[] {
  const world = worldNum === 2 ? getWorld2(lang) : getWorld1(lang);
  const padIndices = worldNum === 2 ? WORLD2_PAD_INDICES : PHASE_GEOMETRY.map((_, i) => i);
  return world.levels.slice(0, padIndices.length).map((level, index) => ({
    index,
    level,
    ...PHASE_GEOMETRY[padIndices[index]],
  }));
}

export function getModule1Phases(lang: ContentLang): PhasePoint[] {
  return getWorldPhases(1, lang);
}

/** Próximos módulos visíveis ao fundo (cobertos por nuvens enquanto bloqueados). */
export const FUTURE_MODULES = [
  { id: 'mod-2', titleKey: 'future.mod2Title', subKey: 'future.mod2Sub', x: -5.8, z: -18.5 },
  { id: 'mod-3', titleKey: 'future.mod3Title', subKey: 'future.mod3Sub', x: 7.4, z: -19.8 },
] as const;

/** Pedras de caminho ao longo da trilha (denso e bem visível entre cada fase). */
export function buildSteppingStones(): PropPlacement[] {
  const stones: PropPlacement[] = [];
  const count = 64;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const p = TRAIL_CURVE_2D.getPointAt(t);
    const tan = TRAIL_CURVE_2D.getTangentAt(t);
    const rDist = Math.abs(p.z - riverCenterZ(p.x));
    if (rDist < riverHalfWidth(p.x) + 0.65) continue;
    const nearPhase = PHASE_COORDS.some(([px, pz]) => Math.hypot(p.x - px, p.z - pz) < 1.25);
    if (nearPhase) continue;
    const y = terrainHeight(p.x, p.z);
    stones.push({
      model: '/models/path-stone-circle.glb',
      position: [p.x, y + 0.07, p.z],
      rotationY: Math.atan2(tan.x, tan.z),
      scale: 0.54 + (i % 3) * 0.05,
    });
  }
  return stones;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ValleyScenery {
  trees: PropPlacement[];
  foliage: PropPlacement[];
  rocks: PropPlacement[];
  lanterns: PropPlacement[];
  lilies: PropPlacement[];
  stones: PropPlacement[];
}

export function buildValleyScenery(): ValleyScenery {
  const rand = mulberry32(20261217);
  const trees: PropPlacement[] = [];
  const foliage: PropPlacement[] = [];
  const rocks: PropPlacement[] = [];

  const isReserved = (x: number, z: number, pad = 2.0): boolean => {
    if (Math.abs(z - riverCenterZ(x)) < riverHalfWidth(x) + 1.0) return true;
    if (distanceToTrail(x, z) < pad) return true;
    if (PHASE_COORDS.some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.4)) return true;
    if (Math.hypot(x + 9.4, z - 10.6) < 4.2) return true;
    if (Math.hypot(x - 0.6, z + 14.8) < 4.6) return true;
    if (Math.hypot(x - 7.4, z - 5.2) < 2.2) return true;
    return false;
  };

  const treeBaseScale: Record<string, number> = {
    '/models/tree-oak.glb': 0.42,
    '/models/tree-detailed.glb': 0.34,
    '/models/tree-oak-fall.glb': 0.21,
    '/models/tree-pine-round.glb': 0.44,
    '/models/tree-pine-tall.glb': 0.36,
  };
  const southTrees = [
    '/models/tree-oak.glb',
    '/models/tree-detailed.glb',
    '/models/tree-oak-fall.glb',
    '/models/tree-pine-round.glb',
  ];
  const northTrees = [
    '/models/tree-pine-tall.glb',
    '/models/tree-pine-round.glb',
    '/models/tree-oak.glb',
    '/models/tree-oak-fall.glb',
  ];

  for (let i = 0; i < 90; i++) {
    const x = (rand() - 0.5) * 34;
    const z = (rand() - 0.5) * 32;
    if (isReserved(x, z, 2.5)) continue;
    if (z > 13.0 && x > -2 && x < 10) continue;
    const tooClose = trees.some((t) => Math.hypot(t.position[0] - x, t.position[2] - z) < 2.6);
    if (tooClose) continue;
    const palette = z < -1 ? northTrees : southTrees;
    const model = palette[Math.floor(rand() * palette.length)];
    const y = terrainHeight(x, z);
    const base = treeBaseScale[model] ?? 0.4;
    trees.push({
      model,
      position: [x, y - 0.1, z],
      rotationY: rand() * Math.PI * 2,
      scale: base * (0.82 + rand() * 0.4),
      sway: true,
    });
  }

  const foliageScale: Record<string, number> = {
    '/models/bush-detailed.glb': 0.68,
    '/models/bush-large.glb': 0.68,
    '/models/flower-purple.glb': 0.36,
    '/models/flower-red.glb': 0.36,
    '/models/flower-yellow.glb': 0.42,
    '/models/grass-large.glb': 0.38,
    '/models/fern.glb': 0.15,
    '/models/mushroom-red.glb': 1.05,
  };
  const foliageModels = Object.keys(foliageScale);

  for (let i = 0; i < 135; i++) {
    const x = (rand() - 0.5) * 30;
    const z = (rand() - 0.5) * 29;
    if (isReserved(x, z, 1.65)) continue;
    const model = foliageModels[Math.floor(rand() * foliageModels.length)];
    const y = terrainHeight(x, z);
    const base = foliageScale[model] ?? 0.5;
    foliage.push({
      model,
      position: [x, y - 0.03, z],
      rotationY: rand() * Math.PI * 2,
      scale: base * (0.8 + rand() * 0.45),
    });
  }

  const rockModels = ['/models/rock-large.glb', '/models/rock-medium.glb', '/models/stone-tall.glb'];
  for (let i = 0; i < 44; i++) {
    const x = (rand() - 0.5) * 34;
    const z = (rand() - 0.5) * 32;
    const rDist = Math.abs(z - riverCenterZ(x));
    const onBank = rDist > riverHalfWidth(x) * 0.85 && rDist < riverHalfWidth(x) + 1.5;
    const onRidge = Math.abs(x) > 9.5 || z < -11.5;
    if (!onBank && !onRidge) continue;
    if (distanceToTrail(x, z) < 2.4) continue;
    if (Math.hypot(x - 0.6, z + 14.0) < 4.2) continue;
    const model = onRidge ? rockModels[Math.floor(rand() * 3)] : rockModels[Math.floor(rand() * 2)];
    const y = terrainHeight(x, z);
    const isSpire = model.includes('stone-tall');
    const base = isSpire ? 1.3 : 0.72;
    rocks.push({
      model,
      position: [x, y - 0.14, z],
      rotationY: rand() * Math.PI * 2,
      scale: onRidge ? base * (1.0 + rand() * 0.75) : base * (0.6 + rand() * 0.45),
    });
  }

  const lanternCoords: [number, number][] = [
    [-6.6, 10.2],
    [-2.5, 10.6],
    [1.4, 8.6],
    [5.8, 5.9],
    [1.8, 2.4],
    [-1.6, 1.9],
    [1.3, -1.6],
    [-4.6, -4.0],
    [2.7, -6.2],
    [5.4, -9.2],
    [-1.1, -11.2],
    [2.3, -11.2],
  ];
  const lanterns: PropPlacement[] = lanternCoords
    .filter(([x, z]) => !PHASE_COORDS.some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.05))
    .map(([x, z], idx) => ({
      model: '/models/lantern.glb',
      position: [x, terrainHeight(x, z) - 0.04, z],
      rotationY: idx * 0.9,
      scale: 1.05,
    }));

  const lilies: PropPlacement[] = [-10, -7.2, -4.5, 3.8, 6.4, 9.2, 12.1].map((x, idx) => {
    const z = riverCenterZ(x) + (idx % 2 === 0 ? -0.45 : 0.48);
    return {
      model: '/models/lily-large.glb',
      position: [x, -0.09, z],
      rotationY: idx * 1.3,
      scale: 0.9 + (idx % 3) * 0.25,
    };
  });

  return {
    trees,
    foliage,
    rocks,
    lanterns,
    lilies,
    stones: buildSteppingStones(),
  };
}
