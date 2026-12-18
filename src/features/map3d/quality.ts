import { prefersReducedMotion } from '../../shared/theme/theme';
import type { MapQualityPref } from '../../shared/profile/types';

export type QualityLevel = 'high' | 'medium' | 'low' | 'economy';

export interface QualityPreset {
  level: QualityLevel;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  antialias: boolean;
  vegetationRatio: number;
  envFps: number;
  particles: boolean;
  use3d: boolean;
  bakedTreeShadows: boolean;
}

/** Fonte única de verdade para os 4 níveis de qualidade do mapa 3D. */
export const QUALITY_PRESETS: Record<QualityLevel, QualityPreset> = {
  high: {
    level: 'high',
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1024,
    antialias: true,
    vegetationRatio: 1,
    envFps: 60,
    particles: true,
    use3d: true,
    bakedTreeShadows: false,
  },
  medium: {
    level: 'medium',
    dpr: [1, 1.25],
    shadows: true,
    shadowMapSize: 512,
    antialias: false,
    vegetationRatio: 0.6,
    envFps: 30,
    particles: true,
    use3d: true,
    bakedTreeShadows: false,
  },
  low: {
    level: 'low',
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 0,
    antialias: false,
    vegetationRatio: 0.35,
    envFps: 20,
    particles: false,
    use3d: true,
    bakedTreeShadows: true,
  },
  economy: {
    level: 'economy',
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 0,
    antialias: false,
    vegetationRatio: 0,
    envFps: 0,
    particles: false,
    use3d: false,
    bakedTreeShadows: false,
  },
};

const TIER_ORDER: QualityLevel[] = ['economy', 'low', 'medium', 'high'];

export function stepQualityDown(level: QualityLevel): QualityLevel {
  const idx = TIER_ORDER.indexOf(level);
  // Não rebaixa automaticamente de 3D ('low') para 2D ('economy') por uma queda pontual de fps
  if (idx <= 1) return 'low';
  return TIER_ORDER[idx - 1];
}

export function stepQualityUp(level: QualityLevel): QualityLevel {
  const idx = TIER_ORDER.indexOf(level);
  if (idx < 0 || idx >= TIER_ORDER.length - 1) return 'high';
  return TIER_ORDER[idx + 1];
}

export interface HardwareHints {
  cores?: number;
  memoryGb?: number;
  width?: number;
  saveData?: boolean;
  reducedMotion?: boolean;
  gpuRenderer?: string;
}

/**
 * Escolhe o nível inicial de qualidade baseado em CPU, memória, viewport, economia de dados e GPU.
 * Em preferências com `saveData` ou `prefers-reduced-motion`, desce 1 nível automaticamente.
 */
export function detectInitialQuality(hints?: HardwareHints): QualityLevel {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }) : undefined;
  const cores = hints?.cores ?? nav?.hardwareConcurrency ?? 4;
  const memoryGb = hints?.memoryGb ?? nav?.deviceMemory ?? 4;
  const width = hints?.width ?? (typeof window !== 'undefined' ? window.innerWidth : 1280);
  const saveData = hints?.saveData ?? Boolean(nav?.connection?.saveData);
  const reduced = hints?.reducedMotion ?? prefersReducedMotion();
  const gpu = (hints?.gpuRenderer ?? '').toLowerCase();

  let level: QualityLevel = 'high';

  const weakGpu = /swiftshader|llvmpipe|software|mali-4|adreno \(tm\) 3|powervr/i.test(gpu);
  if (weakGpu || cores <= 2 || memoryGb <= 2) {
    level = 'low';
  } else if (width <= 768 || cores <= 4 || memoryGb <= 4) {
    level = 'medium';
  }

  if (saveData || reduced) {
    level = stepQualityDown(level);
  }

  return level;
}

export function resolveQuality(pref: MapQualityPref | undefined, detected: QualityLevel): QualityLevel {
  if (!pref || pref === 'auto') return detected;
  return pref;
}
