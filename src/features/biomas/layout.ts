import { BIOMAS_COPY } from './i18n';
import type { BiomeId, BiomeLayoutMode, BiomePhase } from './types';

export interface BiomeMeta {
  id: BiomeId;
  badge: string;
  title: string;
  shortLabel: string;
  landmark: string;
}

export const BIOME_META: Record<BiomeId, BiomeMeta> = {
  cloud: { id: 'cloud', ...BIOMAS_COPY.pt.biomes.cloud },
  river: { id: 'river', ...BIOMAS_COPY.pt.biomes.river },
  observatory: { id: 'observatory', ...BIOMAS_COPY.pt.biomes.observatory },
  city: { id: 'city', ...BIOMAS_COPY.pt.biomes.city },
};

export const ALL_BIOMES: readonly BiomeId[] = ['cloud', 'river', 'observatory'];

export function clampPhaseIndex(index: number, count: number): number {
  if (count <= 0) return -1;
  if (index < 0) return 0;
  if (index >= count) return count - 1;
  return index;
}

export function findCurrentIndex(phases: readonly BiomePhase[], currentId: string | null): number {
  if (phases.length === 0) return -1;
  if (currentId !== null) {
    const exact = phases.findIndex((p) => p.id === currentId);
    if (exact >= 0) return exact;
  }
  const flagged = phases.findIndex((p) => p.state === 'current');
  if (flagged >= 0) return flagged;
  const firstAvailable = phases.findIndex((p) => p.state === 'available');
  if (firstAvailable >= 0) return firstAvailable;
  const firstOpen = phases.findIndex((p) => p.state !== 'locked');
  return firstOpen >= 0 ? firstOpen : 0;
}

export function computeLayoutMode(width: number, height: number): BiomeLayoutMode {
  if (height <= 480 && width > height) return 'landscape-short';
  if (width <= 680) return 'portrait';
  return 'desktop';
}

export function computeFrameHeight(count: number, mode: BiomeLayoutMode): number {
  if (mode === 'portrait') {
    const safeCount = Math.max(1, count);
    if (safeCount <= 4) return 540;
    return Math.min(1280, Math.max(680, safeCount * 126));
  }
  if (mode === 'landscape-short') {
    return 244;
  }
  return 620;
}

/** Coordenadas canônicas preservando silhuetas distintas para 10 fases em desktop. */
const CANONICAL_DESKTOP_10: Record<BiomeId, readonly [number, number][]> = {
  cloud: [
    [10, 79], [21, 65], [32, 76], [42, 57], [31, 41],
    [47, 36], [59, 49], [68, 32], [55, 19], [81, 22],
  ],
  river: [
    [11, 80], [24, 67], [20, 48], [38, 59], [50, 44],
    [38, 28], [55, 22], [68, 42], [75, 26], [86, 21],
  ],
  observatory: [
    [14, 78], [26, 82], [41, 78], [56, 70], [68, 59],
    [76, 46], [71, 32], [58, 24], [43, 21], [27, 25],
  ],
  city: [
    [11, 80], [23, 74], [35, 68], [27, 54], [42, 48],
    [56, 56], [64, 42], [54, 30], [72, 27], [84, 21],
  ],
};

/**
 * Calcula posições percentuais `[x, y]` (0..100) para qualquer número de fases (`4`, `5`, `6`, `10`, ...).
 * Cada bioma mantém topologia própria: subida diagonal (`cloud`), confluência (`river`) e arco costeiro (`observatory`).
 */
export function computeRouteCoords(
  count: number,
  biome: BiomeId,
  mode: BiomeLayoutMode,
): [number, number][] {
  if (count <= 0) return [];
  if (count === 1) return [[50, 52]];

  if (mode === 'desktop' && count === 10) {
    return CANONICAL_DESKTOP_10[biome].map(([x, y]) => [x, y]);
  }

  if (mode === 'portrait') {
    const startY = count <= 4 ? 82 : 90;
    const endY = count <= 4 ? 22 : 14;
    const coords: [number, number][] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = Number((startY + (endY - startY) * t).toFixed(2));
      const isLast = i === count - 1;
      if (biome === 'observatory') {
        // Arco amplo em C ao longo da enseada costeira
        const x = Number((28 + Math.sin(t * Math.PI) * 45).toFixed(2));
        coords.push([isLast ? 38 : x, y]);
      } else if (biome === 'city') {
        // Boulevard urbano alternando quadras até a Torre das Planilhas
        const x = isLast ? 48 : i % 2 === 0 ? 26 : 74;
        coords.push([x, y]);
      } else {
        const x = isLast ? 60 : i % 2 === 0 ? 27 : 73;
        coords.push([x, y]);
      }
    }
    return coords;
  }

  if (mode === 'landscape-short') {
    const startX = count <= 4 ? 14 : 9;
    const endX = count <= 4 ? 86 : 91;
    const coords: [number, number][] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = Number((startX + (endX - startX) * t).toFixed(2));
      if (biome === 'observatory') {
        // Passarela arqueada sobre a baía em paisagem curta, com folga para o cabeçalho
        const y = Number((66 - Math.sin(t * Math.PI) * 26).toFixed(2));
        coords.push([x, y]);
      } else {
        const y = i % 2 === 0 ? 64 : 38;
        coords.push([x, y]);
      }
    }
    return coords;
  }

  // Desktop para comprimentos variáveis (ex.: 4, 5, 6, 7, 8, 9, 11+)
  if (biome === 'observatory') {
    const coords: [number, number][] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const angle = Math.PI * 0.85 - t * Math.PI * 1.15;
      const x = Number((46 + Math.cos(angle) * 33).toFixed(2));
      const y = Number((50 + Math.sin(angle) * 31).toFixed(2));
      coords.push([Math.max(12, Math.min(88, x)), Math.max(18, Math.min(82, y))]);
    }
    return coords;
  }

  if (biome === 'city') {
    // Avenida corporativa diagonal atravessando quadras até a torre principal
    const startX = count <= 3 ? 22 : 12;
    const endX = count <= 3 ? 78 : 84;
    const coords: [number, number][] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = Number((startX + (endX - startX) * t).toFixed(2));
      const trendY = 78 + (24 - 78) * t;
      const stepOffset = i === 0 || i === count - 1 ? 0 : (i % 2 === 0 ? 8 : -8);
      const y = Number(Math.max(20, Math.min(82, trendY + stepOffset)).toFixed(2));
      coords.push([x, y]);
    }
    return coords;
  }

  const startX = 11;
  const endX = 85;
  const baseStartY = biome === 'cloud' ? 79 : 80;
  const baseEndY = 23;
  const waveAmp = biome === 'cloud' ? 11 : 13;
  const coords: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = Number((startX + (endX - startX) * t).toFixed(2));
    const trendY = baseStartY + (baseEndY - baseStartY) * t;
    const offset = i === 0 || i === count - 1 ? 0 : (i % 2 === 0 ? 1 : -1) * waveAmp * Math.sin(t * Math.PI);
    const y = Number(Math.max(18, Math.min(82, trendY + offset)).toFixed(2));
    coords.push([x, y]);
  }
  return coords;
}
