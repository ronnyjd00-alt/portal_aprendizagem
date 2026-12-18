import * as THREE from 'three';
import { getWorld1, getWorld2 } from '../../content/sql/w1';
import type { ContentLang } from '../../content/sql/w1/i18n';
import type { World } from '../../content/types';

export type WorldNum = 1 | 2;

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

/** Linha central do rio serpenteando pelo vale (apenas no Mundo 1; Mundo 2 é uma cidade plana). */
export function riverCenterZ(x: number, _worldNum: WorldNum = 1): number {
  return 0.4 + Math.sin(x * 0.16) * 1.85 + Math.cos(x * 0.08) * 0.6;
}

/** Largura aproximada do leito do rio no ponto X (0 no Mundo 2 urbano, sem rio). */
export function riverHalfWidth(x: number, worldNum: WorldNum = 1): number {
  if (worldNum === 2) {
    return 0;
  }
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

/** Mundo 2 · Cidade das Conexões (fases 13–21): avenida urbana do bairro residencial até a Praça da Sede. */
const WORLD2_TRAIL_CONTROL: [number, number][] = [
  [4.8, 8.2],   // 13 · Bairro Residencial
  [-0.2, 8.0],  // 14 · Av. Sul
  [-6.2, 6.0],  // 15 · Esquina Oeste
  [-6.4, 1.0],  // 16 · Av. Comercial
  [-1.2, -1.6], // 17 · Praça Central
  [5.4, -2.6],  // 18 · Av. Leste
  [5.6, -7.4],  // 19 · Distrito Financeiro
  [0.2, -7.8],  // 20 · Alameda das Torres
  [-1.2, -11.4], // 21 · Boss · Praça da Sede
];

export const WORLD2_PHASE_COORDS: [number, number][] = [
  [4.8, 8.2],
  [-0.2, 8.0],
  [-6.2, 6.0],
  [-6.4, 1.0],
  [-1.2, -1.6],
  [5.4, -2.6],
  [5.6, -7.4],
  [0.2, -7.8],
  [-1.2, -11.4],
];

export const TRAIL_CURVE_2D = new THREE.CatmullRomCurve3(
  TRAIL_CONTROL.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  false,
  'catmullrom',
  0.45,
);

export const WORLD2_TRAIL_CURVE_2D = new THREE.CatmullRomCurve3(
  WORLD2_TRAIL_CONTROL.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  false,
  'catmullrom',
  0.45,
);

export function getTrailCurve(worldNum: WorldNum = 1): THREE.CatmullRomCurve3 {
  return worldNum === 2 ? WORLD2_TRAIL_CURVE_2D : TRAIL_CURVE_2D;
}

const TRAIL_SAMPLES_W1 = TRAIL_CURVE_2D.getPoints(120);
const TRAIL_SAMPLES_W2 = WORLD2_TRAIL_CURVE_2D.getPoints(120);

export function distanceToTrail(x: number, z: number, worldNum: WorldNum = 1): number {
  const samples = worldNum === 2 ? TRAIL_SAMPLES_W2 : TRAIL_SAMPLES_W1;
  let minD2 = Infinity;
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD2) minD2 = d2;
  }
  return Math.sqrt(minD2);
}

/** Encontra o parâmetro t (0..1) na curva mais próximo de (x, z). */
function nearestCurveT(x: number, z: number, worldNum: WorldNum = 1): number {
  const curve = getTrailCurve(worldNum);
  let bestT = 0;
  let bestD2 = Infinity;
  const steps = 240;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = curve.getPointAt(t);
    const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestT = t;
    }
  }
  return bestT;
}

/** Relevo base contínuo de cada bioma (Mundo 2 é uma malha urbana plana em y = 0). */
function baseTerrainHeight(x: number, z: number, worldNum: WorldNum = 1): number {
  if (worldNum === 2) {
    return 0;
  }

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

  const rDist = Math.abs(z - riverCenterZ(x, 1));
  const rW = riverHalfWidth(x, 1);
  if (rDist < rW + 1.8) {
    const riverCut = 1 - THREE.MathUtils.smoothstep(rDist, rW * 0.55, rW + 1.8);
    h = THREE.MathUtils.lerp(h, -0.78, riverCut);
  }

  return h;
}

/** Platôs nivelados pré-calculados para garantir círculos 100% planos e completos no Mundo 1. */
const PHASE_PLATEAUS_W1 = PHASE_COORDS.map(([px, pz]) => ({
  x: px,
  z: pz,
  y: Math.max(0.56, baseTerrainHeight(px, pz, 1)),
}));

/** Altura contínua do relevo com platôs circulares nivelados em todas as fases. */
export function terrainHeight(x: number, z: number, worldNum: WorldNum = 1): number {
  if (worldNum === 2) return 0;

  let h = baseTerrainHeight(x, z, worldNum);
  const plateaus = PHASE_PLATEAUS_W1;

  for (let i = 0; i < plateaus.length; i++) {
    const pad = plateaus[i];
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d < 2.75) {
      const flat = 1 - THREE.MathUtils.smoothstep(d, 1.55, 2.75);
      h = THREE.MathUtils.lerp(h, pad.y, flat);
    }
  }

  return h;
}

/** Ponto 3D sobre a trilha no parâmetro t ∈ [0,1], subindo suavemente sobre a ponte no Mundo 1. */
export function trailPoint3D(t: number, worldNum: WorldNum = 1): THREE.Vector3 {
  const curve = getTrailCurve(worldNum);
  const p = curve.getPointAt(THREE.MathUtils.clamp(t, 0, 1));
  if (worldNum === 2) {
    return new THREE.Vector3(p.x, 0, p.z);
  }
  const rDist = Math.abs(p.z - riverCenterZ(p.x, worldNum));
  const rW = riverHalfWidth(p.x, worldNum);
  let y = terrainHeight(p.x, p.z, worldNum);
  if (rDist < rW + 0.9) {
    const bridgeBlend = 1 - THREE.MathUtils.smoothstep(rDist, rW * 0.55, rW + 0.9);
    y = Math.max(y, THREE.MathUtils.lerp(y, 0.56, bridgeBlend));
  }
  return new THREE.Vector3(p.x, y, p.z);
}

const PHASE_GEOMETRY_W1 = PHASE_COORDS.map(([x, z]) => ({
  x,
  y: terrainHeight(x, z, 1),
  z,
  curveT: nearestCurveT(x, z, 1),
}));

const PHASE_GEOMETRY_W2 = WORLD2_PHASE_COORDS.map(([x, z]) => ({
  x,
  y: terrainHeight(x, z, 2),
  z,
  curveT: nearestCurveT(x, z, 2),
}));

export function getWorldPhases(worldNum: WorldNum, lang: ContentLang): PhasePoint[] {
  const world = worldNum === 2 ? getWorld2(lang) : getWorld1(lang);
  const geos = worldNum === 2 ? PHASE_GEOMETRY_W2 : PHASE_GEOMETRY_W1;
  return world.levels.slice(0, geos.length).map((level, index) => ({
    index,
    level,
    ...geos[index],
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
export function buildSteppingStones(worldNum: WorldNum = 1): PropPlacement[] {
  const stones: PropPlacement[] = [];
  const curve = getTrailCurve(worldNum);
  const coords = worldNum === 2 ? WORLD2_PHASE_COORDS : PHASE_COORDS;
  const count = 64;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const rDist = Math.abs(p.z - riverCenterZ(p.x, worldNum));
    if (rDist < riverHalfWidth(p.x, worldNum) + 0.65) continue;
    const nearPhase = coords.some(([px, pz]) => Math.hypot(p.x - px, p.z - pz) < 1.3);
    if (nearPhase) continue;
    const y = terrainHeight(p.x, p.z, worldNum);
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

export function buildValleyScenery(worldNum: WorldNum = 1): ValleyScenery {
  const rand = mulberry32(worldNum === 2 ? 20261299 : 20261217);
  const coords = worldNum === 2 ? WORLD2_PHASE_COORDS : PHASE_COORDS;
  const trees: PropPlacement[] = [];
  const foliage: PropPlacement[] = [];
  const rocks: PropPlacement[] = [];

  const isReserved = (x: number, z: number, pad = 2.0): boolean => {
    if (Math.abs(z - riverCenterZ(x, worldNum)) < riverHalfWidth(x, worldNum) + 1.0) return true;
    if (distanceToTrail(x, z, worldNum) < pad) return true;
    if (coords.some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.45)) return true;
    if (worldNum === 2) {
      if (Math.hypot(x - 8.2, z - 8.8) < 4.2) return true;
      if (Math.hypot(x + 0.6, z + 14.8) < 5.0) return true;
      if (Math.hypot(x - 1.2, z - 4.0) < 2.4) return true;
      if (Math.hypot(x - 5.2, z - riverCenterZ(5.2, 2)) < 2.8) return true;
      if (Math.hypot(x + 5.6, z - riverCenterZ(-5.6, 2)) < 2.8) return true;
    } else {
      if (Math.hypot(x + 9.4, z - 10.6) < 4.2) return true;
      if (Math.hypot(x - 0.6, z + 14.8) < 4.6) return true;
      if (Math.hypot(x - 7.4, z - 5.2) < 2.2) return true;
    }
    return false;
  };

  const treeBaseScale: Record<string, number> = {
    '/models/tree-oak.glb': 0.42,
    '/models/tree-detailed.glb': 0.34,
    '/models/tree-oak-fall.glb': 0.21,
    '/models/tree-pine-round.glb': 0.44,
    '/models/tree-pine-tall.glb': 0.36,
  };
  const southTrees = worldNum === 2
    ? ['/models/tree-oak-fall.glb', '/models/tree-oak-fall.glb', '/models/tree-pine-tall.glb', '/models/tree-detailed.glb']
    : ['/models/tree-oak.glb', '/models/tree-detailed.glb', '/models/tree-oak-fall.glb', '/models/tree-pine-round.glb'];
  const northTrees = worldNum === 2
    ? ['/models/tree-pine-tall.glb', '/models/tree-oak-fall.glb', '/models/tree-pine-round.glb', '/models/tree-oak-fall.glb']
    : ['/models/tree-pine-tall.glb', '/models/tree-pine-round.glb', '/models/tree-oak.glb', '/models/tree-oak-fall.glb'];

  for (let i = 0; i < 90; i++) {
    const x = (rand() - 0.5) * 34;
    const z = (rand() - 0.5) * 32;
    if (isReserved(x, z, 2.5)) continue;
    if (z > 13.0 && x > -2 && x < 10) continue;
    const tooClose = trees.some((t) => Math.hypot(t.position[0] - x, t.position[2] - z) < 2.6);
    if (tooClose) continue;
    const palette = z < -1 ? northTrees : southTrees;
    const model = palette[Math.floor(rand() * palette.length)];
    const y = terrainHeight(x, z, worldNum);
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
  const foliageModels = worldNum === 2
    ? ['/models/mushroom-red.glb', '/models/flower-purple.glb', '/models/flower-yellow.glb', '/models/fern.glb', '/models/bush-detailed.glb']
    : Object.keys(foliageScale);

  for (let i = 0; i < 135; i++) {
    const x = (rand() - 0.5) * 30;
    const z = (rand() - 0.5) * 29;
    if (isReserved(x, z, 1.65)) continue;
    const model = foliageModels[Math.floor(rand() * foliageModels.length)];
    const y = terrainHeight(x, z, worldNum);
    const base = foliageScale[model] ?? 0.5;
    foliage.push({
      model,
      position: [x, y - 0.03, z],
      rotationY: rand() * Math.PI * 2,
      scale: base * (0.8 + rand() * 0.45),
    });
  }

  const rockModels = ['/models/rock-large.glb', '/models/rock-medium.glb', '/models/stone-tall.glb'];
  for (let i = 0; i < (worldNum === 2 ? 56 : 44); i++) {
    const x = (rand() - 0.5) * 34;
    const z = (rand() - 0.5) * 32;
    const rDist = Math.abs(z - riverCenterZ(x, worldNum));
    const onBank = rDist > riverHalfWidth(x, worldNum) * 0.85 && rDist < riverHalfWidth(x, worldNum) + 1.5;
    const onRidge = Math.abs(x) > (worldNum === 2 ? 8.2 : 9.5) || z < -11.5;
    if (!onBank && !onRidge) continue;
    if (distanceToTrail(x, z, worldNum) < 2.4) continue;
    if (coords.some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.4)) continue;
    if (Math.hypot(x - 0.6, z + 14.0) < 4.5) continue;
    if (worldNum === 2 && (Math.hypot(x - 5.2, z - riverCenterZ(5.2, 2)) < 3.0 || Math.hypot(x + 5.6, z - riverCenterZ(-5.6, 2)) < 3.0)) continue;
    const model = onRidge ? rockModels[Math.floor(rand() * 3)] : rockModels[Math.floor(rand() * 2)];
    const y = terrainHeight(x, z, worldNum);
    const isSpire = model.includes('stone-tall');
    const base = isSpire ? (worldNum === 2 ? 1.55 : 1.3) : 0.78;
    rocks.push({
      model,
      position: [x, y - 0.14, z],
      rotationY: rand() * Math.PI * 2,
      scale: onRidge ? base * (1.0 + rand() * 0.75) : base * (0.6 + rand() * 0.45),
    });
  }

  const lanternCoords: [number, number][] = worldNum === 2
    ? [
        [4.4, 10.2],
        [-0.8, 9.2],
        [-4.8, 4.4],
        [-6.6, -2.0],
        [-3.0, -7.2],
        [2.0, -5.8],
        [6.2, -7.0],
        [-2.2, -11.0],
        [1.2, -11.0],
      ]
    : [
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
    .filter(([x, z]) => !coords.some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.05))
    .map(([x, z], idx) => ({
      model: '/models/lantern.glb',
      position: [x, terrainHeight(x, z, worldNum) - 0.04, z],
      rotationY: idx * 0.9,
      scale: 1.05,
    }));

  const lilies: PropPlacement[] = [-10, -7.2, -4.5, 3.8, 6.4, 9.2, 12.1].map((x, idx) => {
    const z = riverCenterZ(x, worldNum) + (idx % 2 === 0 ? -0.45 : 0.48);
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
    stones: buildSteppingStones(worldNum),
  };
}

export const CITY_CENTRAL_PARK = {
  x: 2.0,
  z: 3.4,
  width: 6.2,
  depth: 4.4,
} as const;

export interface CityScenery {
  houses: PropPlacement[];
  buildings: PropPlacement[];
  skyscrapers: PropPlacement[];
  trees: PropPlacement[];
  streetlights: PropPlacement[];
  cars: PropPlacement[];
}

function isClearOfCityRoute(x: number, z: number, phaseClear: number, trailClear: number): boolean {
  if (WORLD2_PHASE_COORDS.some(([px, pz]) => Math.hypot(x - px, z - pz) < phaseClear)) return false;
  if (distanceToTrail(x, z, 2) < trailClear) return false;
  return true;
}

function inCentralPark(x: number, z: number, margin = 0.6): boolean {
  return (
    Math.abs(x - CITY_CENTRAL_PARK.x) < CITY_CENTRAL_PARK.width * 0.5 + margin &&
    Math.abs(z - CITY_CENTRAL_PARK.z) < CITY_CENTRAL_PARK.depth * 0.5 + margin
  );
}

/** Monta os quarteirões da Cidade das Conexões (Mundo 2) usando modelos CC0 Kenney City + Cars. */
export function buildCityScenery(): CityScenery {
  const houseModels = [
    '/models/city/city-house-a.glb',
    '/models/city/city-house-b.glb',
    '/models/city/city-house-c.glb',
  ];
  const buildingModels = [
    '/models/city/city-building-a.glb',
    '/models/city/city-building-b.glb',
    '/models/city/city-building-c.glb',
    '/models/city/city-building-d.glb',
    '/models/city/city-building-e.glb',
    '/models/city/city-building-f.glb',
  ];
  const carModels = [
    '/models/city/city-car-sedan.glb',
    '/models/city/city-car-taxi.glb',
    '/models/city/city-car-suv.glb',
    '/models/city/city-car-delivery.glb',
  ];

  // 1. Bairro Residencial (sul, sudeste e bordas residenciais — sem obstruir a avenida)
  const houseSlots: [number, number, number, number][] = [
    [9.2, 10.6, -0.5, 1.95],
    [8.2, 7.6, -1.4, 1.95],
    [8.4, 4.8, -1.57, 1.95],
    [2.6, 11.6, Math.PI, 1.9],
    [-2.4, 11.4, Math.PI, 1.95],
    [-7.6, 10.4, 2.5, 1.95],
    [-3.0, 5.0, 0.4, 1.85],
    [-13.0, 8.6, Math.PI / 2, 2.1],
    [-13.0, 4.8, Math.PI / 2, 2.05],
    [12.4, 9.6, -Math.PI / 2, 2.1],
    [12.4, 5.8, -Math.PI / 2, 2.05],
    [-12.8, 12.2, 0.8, 2.0],
    [12.2, 12.4, -0.8, 2.0],
  ];

  const houses: PropPlacement[] = [];
  houseSlots.forEach(([x, z, rot, scale], i) => {
    if (!isClearOfCityRoute(x, z, 2.8, 2.15) || inCentralPark(x, z, 0.5)) return;
    houses.push({
      model: houseModels[i % houseModels.length],
      position: [x, 0, z],
      rotationY: rot,
      scale,
    });
  });

  // 2. Centro Comercial e Quarteirões Empresariais (nas bordas e atrás do eixo central, mantendo todas as fases visíveis)
  const buildingSlots: [number, number, number, number][] = [
    [-9.2, 2.8, Math.PI / 2, 2.25],
    [-9.2, -1.8, Math.PI / 2, 2.35],
    [-9.2, -5.6, Math.PI / 2, 2.35],
    [-3.8, -4.8, 0, 2.05],
    [8.8, 0.8, -Math.PI / 2, 2.25],
    [9.0, -4.4, -Math.PI / 2, 2.3],
    [8.8, -9.2, -Math.PI / 2, 2.45],
    [4.6, -11.4, Math.PI, 2.2],
    [-5.0, -10.2, 0.35, 2.3],
    [-13.0, 0.8, Math.PI / 2, 2.5],
    [-13.0, -3.6, Math.PI / 2, 2.55],
    [-13.0, -7.8, Math.PI / 2, 2.6],
    [12.4, 1.2, -Math.PI / 2, 2.45],
    [12.4, -3.4, -Math.PI / 2, 2.55],
    [12.4, -7.8, -Math.PI / 2, 2.6],
  ];

  const buildings: PropPlacement[] = [];
  buildingSlots.forEach(([x, z, rot, scale], i) => {
    if (!isClearOfCityRoute(x, z, 2.9, 2.2) || inCentralPark(x, z, 0.5)) return;
    buildings.push({
      model: buildingModels[i % buildingModels.length],
      position: [x, 0, z],
      rotationY: rot,
      scale,
    });
  });

  // 3. Arranha-céus no Distrito Financeiro / Praça da Sede (Chefe 21)
  const skyscraperSlots: [number, number, number, number, string][] = [
    [-1.2, -16.8, 0, 2.25, '/models/city/city-skyscraper-b.glb'],
    [-4.6, -16.0, 0.15, 2.15, '/models/city/city-skyscraper-a.glb'],
    [2.2, -16.0, -0.15, 2.15, '/models/city/city-skyscraper-a.glb'],
    [-7.8, -14.8, 0.4, 2.0, '/models/city/city-skyscraper-b.glb'],
    [5.4, -14.6, -0.35, 2.05, '/models/city/city-skyscraper-a.glb'],
    [-12.6, -12.4, Math.PI / 2, 2.1, '/models/city/city-skyscraper-b.glb'],
    [12.2, -12.4, -Math.PI / 2, 2.05, '/models/city/city-skyscraper-a.glb'],
    [-8.8, -10.0, 0.6, 1.9, '/models/city/city-skyscraper-a.glb'],
  ];

  const skyscrapers: PropPlacement[] = [];
  skyscraperSlots.forEach(([x, z, rot, scale, model]) => {
    if (!isClearOfCityRoute(x, z, 3.2, 2.4)) return;
    skyscrapers.push({
      model,
      position: [x, 0, z],
      rotationY: rot,
      scale,
    });
  });

  // 4. Árvores urbanas na Praça Central e nas calçadas
  const parkTrees: [number, number, string, number][] = [
    [-0.3, 2.0, '/models/tree-oak.glb', 0.36],
    [4.3, 2.0, '/models/tree-oak.glb', 0.34],
    [-0.2, 4.7, '/models/city/city-tree-large.glb', 2.4],
    [4.2, 4.7, '/models/city/city-tree-large.glb', 2.4],
    [2.0, 1.65, '/models/city/city-tree-small.glb', 2.1],
    [2.0, 5.1, '/models/city/city-tree-small.glb', 2.1],
    [7.2, 2.6, '/models/city/city-tree-large.glb', 2.3],
    [-2.8, 10.2, '/models/city/city-tree-small.glb', 2.2],
    [7.4, 9.8, '/models/city/city-tree-large.glb', 2.3],
    [-8.8, 6.2, '/models/city/city-tree-large.glb', 2.3],
    [-6.8, -4.4, '/models/city/city-tree-small.glb', 2.2],
    [0.2, -13.2, '/models/city/city-tree-small.glb', 2.2],
    [-3.6, -13.0, '/models/city/city-tree-small.glb', 2.2],
    [7.8, -11.4, '/models/city/city-tree-large.glb', 2.3],
    [-11.8, 6.4, '/models/tree-pine-round.glb', 0.38],
    [11.4, -5.6, '/models/tree-pine-round.glb', 0.38],
  ];

  const trees: PropPlacement[] = [];
  parkTrees.forEach(([x, z, model, scale], idx) => {
    if (!isClearOfCityRoute(x, z, 2.35, 1.7)) return;
    if (Math.hypot(x - CITY_CENTRAL_PARK.x, z - CITY_CENTRAL_PARK.z) < 1.35) return;
    trees.push({
      model,
      position: [x, 0, z],
      rotationY: idx * 0.9,
      scale,
      sway: true,
    });
  });

  // 5. Postes de luz e semáforos nas calçadas ao longo da avenida e praça
  const streetlights: PropPlacement[] = [];
  const curve = WORLD2_TRAIL_CURVE_2D;
  for (let i = 1; i <= 15; i++) {
    const t = i / 16;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = i % 2 === 0 ? 1 : -1;
    const px = p.x - tan.z * 1.75 * side;
    const pz = p.z + tan.x * 1.75 * side;
    if (!isClearOfCityRoute(px, pz, 2.2, 1.45)) continue;
    if (streetlights.some((s) => Math.hypot(s.position[0] - px, s.position[2] - pz) < 3.0)) continue;
    const inwardYaw = Math.atan2(p.x - px, p.z - pz) + Math.PI;
    streetlights.push({
      model: i % 5 === 0 ? '/models/city/city-traffic-light.glb' : i % 2 === 0 ? '/models/city/city-light-curved.glb' : '/models/city/city-light-square.glb',
      position: [px, 0, pz],
      rotationY: inwardYaw,
      scale: i % 5 === 0 ? 2.55 : 2.5,
    });
  }

  // Postes da Praça Central
  const parkLights: [number, number][] = [
    [-0.4, 3.4],
    [4.4, 3.4],
  ];
  parkLights.forEach(([x, z], idx) => {
    streetlights.push({
      model: '/models/city/city-light-curved.glb',
      position: [x, 0, z],
      rotationY: idx === 0 ? -Math.PI / 2 : Math.PI / 2,
      scale: 2.45,
    });
  });

  // 6. Carros estacionados fora das pistas principais e círculos de fase
  const carSlots: [number, number, number][] = [
    [9.4, 8.8, 0],
    [-8.2, 4.6, Math.PI],
    [2.6, 10.6, Math.PI / 2],
    [-4.6, 10.6, -Math.PI / 2],
    [-9.2, -4.0, 0],
    [8.8, -0.8, Math.PI],
    [8.8, -6.4, 0],
    [3.0, -12.8, -Math.PI / 2],
    [-4.8, -12.8, Math.PI / 2],
  ];

  const cars: PropPlacement[] = [];
  carSlots.forEach(([x, z, rot], i) => {
    if (!isClearOfCityRoute(x, z, 2.7, 1.95) || inCentralPark(x, z, 0.4)) return;
    cars.push({
      model: carModels[i % carModels.length],
      position: [x, 0, z],
      rotationY: rot,
      scale: 0.62,
    });
  });

  return {
    houses,
    buildings,
    skyscrapers,
    trees,
    streetlights,
    cars,
  };
}
