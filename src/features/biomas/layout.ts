import type { BiomeId, BiomeLayoutMode, BiomePhase } from './types';

export interface BiomeMeta {
  id: BiomeId;
  badge: string;
  title: string;
  shortLabel: string;
  landmark: string;
}

export const BIOME_META: Record<BiomeId, BiomeMeta> = {
  cloud: {
    id: 'cloud',
    badge: 'Arquipélago',
    title: 'Arquipélago nas Nuvens',
    shortLabel: 'Arquipélago',
    landmark: 'Observatório Celeste',
  },
  river: {
    id: 'river',
    badge: 'Floresta',
    title: 'Floresta dos Rios',
    shortLabel: 'Floresta dos Rios',
    landmark: 'Farol das Águas',
  },
};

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
    if (safeCount <= 4) return 520;
    return Math.min(1160, Math.max(540, safeCount * 102));
  }
  if (mode === 'landscape-short') {
    return 320;
  }
  return 640;
}

/** Coordenadas canônicas preservando as silhuetas de biomas-v2 para 10 fases em desktop. */
const CANONICAL_DESKTOP_10: Record<BiomeId, readonly [number, number][]> = {
  cloud: [
    [10, 79], [21, 65], [32, 76], [42, 57], [31, 41],
    [47, 36], [59, 49], [68, 32], [55, 19], [81, 22],
  ],
  river: [
    [11, 80], [24, 67], [20, 48], [38, 59], [50, 44],
    [38, 28], [55, 22], [68, 42], [75, 26], [86, 21],
  ],
};

/**
 * Calcula posições percentuais `[x, y]` (0..100) para qualquer número de fases (`4`, `5`, `6`, `10`, ...).
 * Garante espaçamento legível em portrait (`320–390px`), paisagem curta (`800×360`) e desktop.
 */
export function computeRouteCoords(
  count: number,
  biome: BiomeId,
  mode: BiomeLayoutMode,
): [number, number][] {
  if (count <= 0) return [];
  if (count === 1) {
    return mode === 'portrait' ? [[50, 52]] : [[50, 52]];
  }

  if (mode === 'desktop' && count === 10) {
    return CANONICAL_DESKTOP_10[biome].map(([x, y]) => [x, y]);
  }

  if (mode === 'portrait') {
    const startY = count <= 4 ? 82 : 90;
    const endY = count <= 4 ? 22 : 13;
    const coords: [number, number][] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = Number((startY + (endY - startY) * t).toFixed(2));
      const isLast = i === count - 1;
      const x = isLast ? 60 : i % 2 === 0 ? 27 : 73;
      coords.push([x, y]);
    }
    return coords;
  }

  if (mode === 'landscape-short') {
    const startX = count <= 4 ? 14 : 8;
    const endX = count <= 4 ? 86 : 92;
    const coords: [number, number][] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = Number((startX + (endX - startX) * t).toFixed(2));
      const y = i % 2 === 0 ? 66 : 33;
      coords.push([x, y]);
    }
    return coords;
  }

  // Desktop para comprimentos variáveis (ex.: 4, 5, 6, 7, 8, 9, 11+)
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
