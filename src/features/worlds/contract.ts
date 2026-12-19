import { getWorld1, getWorld2 } from '../../content/sql/w1';
import type { ContentLang } from '../../content/sql/w1/i18n';
import type { Progress } from '../../engine/progress';
import { MISSIONS as EXCEL_MISSIONS } from '../excel/missions';
import { loadProgress as loadExcelProgress, type Level as ExcelLevel } from '../excel/progress';

export type WorldTrackId = 'sql' | 'excel' | 'python' | 'powerbi' | 'english' | 'spanish' | 'portuguese';

export type WorldPhaseState = 'available' | 'current' | 'done' | 'locked' | 'planned';

export interface WorldPhase {
  /** ID estável fornecido pela fonte real de conteúdo. */
  id: string;
  /** Título curto e legível exibido no mapa e na lista. */
  title: string;
  /** Descrição pedagógica curta (lista 2D e leitores de tela). */
  description?: string;
  /** Estado real fornecido pelo consumidor — nunca inventado pelo mapa. */
  state: WorldPhaseState;
  /** Marca o desafio final / torre do mundo. */
  boss?: boolean;
  /** Badge opcional real (ex.: "Sozinho", "Com apoio", "3★"). */
  badge?: string;
}

/** Contrato público documentado para conectar qualquer trilha/mundo ao componente visual. */
export interface WorldViewProps {
  trackId: WorldTrackId;
  worldId: string;
  title: string;
  subtitle: string;
  phases: readonly WorldPhase[];
  currentPhaseId: string | null;
  onOpenPhase: (phaseId: string) => void;
  onExit: () => void;
  theme?: 'day' | 'night';
  reducedMotion?: boolean;
  /** Atalho opcional para o mapa 3D quando a trilha já possui versão WebGL (ex.: SQL). */
  map3dHref?: string;
  /** Atalho opcional para laboratório prático (ex.: /laboratorio). */
  labHref?: string;
  /** Mensagem mostrada quando o mundo ainda está em desenvolvimento (`phases` vazio). */
  emptyMessage?: string;
  /** Alternador opcional entre mundos da mesma trilha (ex.: SQL Mundo 1 e Mundo 2). */
  worldSwitcher?: { id: string; label: string; active: boolean; onSelect: () => void }[];
  /** Vista inicial (`map` | `list`). */
  initialView?: 'map' | 'list';
}

export interface WorldIdentity {
  trackId: WorldTrackId;
  worldName: string;
  badge: string;
  tagline: string;
  landmark: string;
  accent: string;
  accentSoft: string;
  plannedLevels: number;
  hasRealContent: boolean;
}

export const WORLD_IDENTITIES: Record<WorldTrackId, WorldIdentity> = {
  sql: {
    trackId: 'sql',
    worldName: 'Cidade dos Dados',
    badge: 'SQL · Dados & Investigação',
    tagline: 'Atravesse o rio, conecte tabelas e ilumine a Torre das Consultas.',
    landmark: 'Torre das Consultas',
    accent: '#0c8f83',
    accentSoft: 'rgba(12, 143, 131, 0.14)',
    plannedLevels: 12,
    hasRealContent: true,
  },
  excel: {
    trackId: 'excel',
    worldName: 'Distrito das Planilhas',
    badge: 'Excel · Negócios & Loja',
    tagline: 'Saia da loja de bairro até a sede executiva dominando fórmulas reais.',
    landmark: 'Torre das Planilhas',
    accent: '#187c53',
    accentSoft: 'rgba(24, 124, 83, 0.14)',
    plannedLevels: 5,
    hasRealContent: true,
  },
  python: {
    trackId: 'python',
    worldName: 'Laboratório Verde-Água',
    badge: 'Python · Floresta Tecnológica',
    tagline: 'Estufas de código, automação e análise de dados em trilha real.',
    landmark: 'Espiral do Laboratório',
    accent: '#d98a12',
    accentSoft: 'rgba(217, 138, 18, 0.14)',
    plannedLevels: 10,
    hasRealContent: false,
  },
  powerbi: {
    trackId: 'powerbi',
    worldName: 'Centro de Análise',
    badge: 'Power BI · Observatório',
    tagline: 'Pavilhões de indicadores e painéis executivos prontos para receber fases.',
    landmark: 'Cúpula dos Painéis',
    accent: '#7c5ce0',
    accentSoft: 'rgba(124, 92, 224, 0.14)',
    plannedLevels: 8,
    hasRealContent: false,
  },
  english: {
    trackId: 'english',
    worldName: 'Praça da Conversa',
    badge: 'Inglês · Cotidiano & Trabalho',
    tagline: 'Cafés, livrarias e reuniões reais para praticar diálogos com naturalidade.',
    landmark: 'Estação Central',
    accent: '#e0662a',
    accentSoft: 'rgba(224, 102, 42, 0.14)',
    plannedLevels: 10,
    hasRealContent: false,
  },
  spanish: {
    trackId: 'spanish',
    worldName: 'Paseo del Café',
    badge: 'Espanhol · Dia a dia & Escritório',
    tagline: 'Pátios ensolarados, coworking e situações práticas em espanhol neutro.',
    landmark: 'Arco del Paseo',
    accent: '#cf4842',
    accentSoft: 'rgba(207, 72, 66, 0.14)',
    plannedLevels: 10,
    hasRealContent: false,
  },
  portuguese: {
    trackId: 'portuguese',
    worldName: 'Vila das Palavras',
    badge: 'Português · Comunicação',
    tagline: 'Conversas de trabalho, escrita clara e situações do dia a dia.',
    landmark: 'Coreto da Vila',
    accent: '#187c53',
    accentSoft: 'rgba(24, 124, 83, 0.14)',
    plannedLevels: 10,
    hasRealContent: false,
  },
};

export function isWorldTrackId(value: string | undefined | null): value is WorldTrackId {
  return Boolean(value && value in WORLD_IDENTITIES);
}

const EXCEL_LEVEL_BADGE: Record<ExcelLevel, string> = {
  assistida: 'Com apoio',
  independente: 'Sozinho',
  transferencia: 'Em outro assunto',
};

export function readExcelProgressSafe(storage?: Pick<Storage, 'getItem' | 'setItem'>): Record<string, ExcelLevel> {
  try {
    return loadExcelProgress(storage);
  } catch {
    return {};
  }
}

/** Constrói fases reais de SQL (Mundo 1 ou 2) a partir do conteúdo existente + progresso real. */
export function buildSqlWorldModel(
  worldNumber: 1 | 2,
  progress: Progress,
  lang: ContentLang = 'pt',
): { worldId: string; title: string; subtitle: string; phases: WorldPhase[]; currentPhaseId: string | null } {
  const world = worldNumber === 2 ? getWorld2(lang) : getWorld1(lang);
  let assignedCurrent = false;
  let currentPhaseId: string | null = null;

  const phases: WorldPhase[] = world.levels.map((lv, idx) => {
    const lessonId = lv.lesson?.id;
    const stars = lessonId ? progress.stars[lessonId] ?? 0 : 0;
    const hasContent = Boolean(lv.lesson);
    const isLast = idx === world.levels.length - 1;

    let state: WorldPhaseState;
    if (!hasContent) {
      state = 'planned';
    } else if (stars > 0) {
      state = 'done';
    } else if (!assignedCurrent) {
      state = 'current';
      assignedCurrent = true;
      currentPhaseId = lessonId!;
    } else {
      state = 'locked';
    }

    return {
      id: lessonId ?? `sql-w${worldNumber}-planned-${lv.number}`,
      title: lv.title,
      description: hasContent ? `Fase ${lv.number}` : 'Em desenvolvimento',
      state,
      boss: isLast,
      badge: stars > 0 ? `${stars}★` : undefined,
    };
  });

  if (!currentPhaseId) {
    const firstOpen = phases.find((p) => p.state === 'done' || p.state === 'available');
    currentPhaseId = firstOpen?.id ?? null;
  }

  return {
    worldId: `sql-mundo-${worldNumber}`,
    title: world.title,
    subtitle: WORLD_IDENTITIES.sql.tagline,
    phases,
    currentPhaseId,
  };
}

/** Constrói fases reais de Excel (5 missões atuais e novas que forem adicionadas) com a regra exata de desbloqueio. */
export function buildExcelWorldModel(
  progress: Readonly<Record<string, ExcelLevel>>,
  missions: readonly { id: string; title: string; concept: string; transfer?: boolean }[] = EXCEL_MISSIONS,
): { worldId: string; title: string; subtitle: string; phases: WorldPhase[]; currentPhaseId: string | null } {
  let assignedCurrent = false;
  let currentPhaseId: string | null = null;

  const phases: WorldPhase[] = missions.map((m, idx) => {
    const level = progress[m.id];
    const unlocked = idx === 0 || Boolean(progress[missions[idx - 1].id]);
    const isLast = idx === missions.length - 1;

    let state: WorldPhaseState;
    if (level) {
      state = 'done';
    } else if (unlocked && !assignedCurrent) {
      state = 'current';
      assignedCurrent = true;
      currentPhaseId = m.id;
    } else if (unlocked) {
      state = 'available';
    } else {
      state = 'locked';
    }

    return {
      id: m.id,
      title: m.title,
      description: m.concept,
      state,
      boss: Boolean(m.transfer) || isLast,
      badge: level ? EXCEL_LEVEL_BADGE[level] : undefined,
    };
  });

  if (!currentPhaseId && phases.length > 0) {
    currentPhaseId = phases[phases.length - 1].id;
  }

  return {
    worldId: 'excel-mundo-1',
    title: WORLD_IDENTITIES.excel.worldName,
    subtitle: WORLD_IDENTITIES.excel.tagline,
    phases,
    currentPhaseId,
  };
}

/** Modelo honesto sem fases falsas para trilhas ainda em desenvolvimento. */
export function buildEmptyWorldModel(trackId: WorldTrackId): {
  worldId: string;
  title: string;
  subtitle: string;
  phases: WorldPhase[];
  currentPhaseId: null;
} {
  const info = WORLD_IDENTITIES[trackId];
  return {
    worldId: `${trackId}-mundo-1`,
    title: info.worldName,
    subtitle: info.tagline,
    phases: [],
    currentPhaseId: null,
  };
}

/** Calcula posições percentuais distintas por mundo, adaptáveis a qualquer número de fases. */
export function computeWorldCoords(
  trackId: WorldTrackId,
  count: number,
  mode: 'desktop' | 'portrait' | 'landscape-short',
): [number, number][] {
  if (count <= 0) return [];
  if (count === 1) return [[50, 52]];

  if (mode === 'portrait') {
    const startY = count <= 4 ? 80 : 88;
    const endY = count <= 4 ? 22 : 14;
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const y = Number((startY + (endY - startY) * t).toFixed(2));
      const isLast = i === count - 1;
      if (trackId === 'powerbi' || trackId === 'spanish') {
        const x = Number((28 + Math.sin(t * Math.PI) * 44).toFixed(2));
        return [isLast ? 50 : x, y];
      }
      return [isLast ? 50 : i % 2 === 0 ? 27 : 73, y];
    });
  }

  if (mode === 'landscape-short') {
    const startX = count <= 4 ? 14 : 10;
    const endX = count <= 4 ? 86 : 90;
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const x = Number((startX + (endX - startX) * t).toFixed(2));
      const y = i % 2 === 0 ? 64 : 38;
      return [x, y];
    });
  }

  // Desktop: cada mundo com silhueta própria
  if (trackId === 'powerbi') {
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const angle = Math.PI * 0.88 - t * Math.PI * 1.15;
      return [
        Number(Math.max(12, Math.min(88, 50 + Math.cos(angle) * 34)).toFixed(2)),
        Number(Math.max(18, Math.min(82, 52 + Math.sin(angle) * 30)).toFixed(2)),
      ];
    });
  }

  if (trackId === 'python') {
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const x = Number((12 + t * 76).toFixed(2));
      const y = Number((52 + Math.sin(t * Math.PI * 2.2) * 24).toFixed(2));
      return [x, y];
    });
  }

  if (trackId === 'excel') {
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const x = Number((12 + t * 74).toFixed(2));
      const trendY = 78 + (24 - 78) * t;
      const offset = i === 0 || i === count - 1 ? 0 : i % 2 === 0 ? 8 : -8;
      return [x, Number(Math.max(20, Math.min(82, trendY + offset)).toFixed(2))];
    });
  }

  // SQL, English, Spanish, Portuguese: trilha sinuosa ascendente
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const x = Number((11 + t * 76).toFixed(2));
    const trendY = 78 + (22 - 78) * t;
    const offset = i === 0 || i === count - 1 ? 0 : (i % 2 === 0 ? 11 : -11) * Math.sin(t * Math.PI);
    return [x, Number(Math.max(18, Math.min(82, trendY + offset)).toFixed(2))];
  });
}
