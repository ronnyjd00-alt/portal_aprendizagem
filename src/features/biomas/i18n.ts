import type { BiomeId, BiomeLocale, BiomePhaseState } from './types';

export interface BiomeStrings {
  back: string;
  chooseBiome: string;
  openList: string;
  openMap: string;
  listSuffix: string;
  listIntro: string;
  emptyMap: string;
  emptyList: string;
  noSteps: string;
  stepWord: string;
  openCurrentLabel: (index: number, title: string) => string;
  stepAria: (index: number, title: string, status: string, review: boolean) => string;
  lockedNotice: (prevTitle: string | undefined, title: string) => string;
  dismissNotice: string;
  skipAnimation: string;
  arrivalMessage: (biomeTitle: string) => string;
  congratsMessage: string;
  prevStep: string;
  goCurrent: string;
  nextStep: string;
  navNoDrag: string;
  openBtn: string;
  reviewBtn: string;
  lockedBtn: string;
  reviewBadge: string;
  states: Record<BiomePhaseState, string>;
  biomes: Record<BiomeId, { badge: string; title: string; shortLabel: string; landmark: string }>;
  missionSelector: string;
  labTitle: string;
  backToLab: string;
  stepsCount: (done: number, total: number) => string;
  loadError: string;
}

export function normalizeBiomeLocale(raw?: string | null): BiomeLocale {
  const code = (raw ?? 'pt').slice(0, 2).toLowerCase();
  if (code === 'en' || code === 'es') return code;
  return 'pt';
}

export const BIOMAS_COPY: Record<BiomeLocale, BiomeStrings> = {
  pt: {
    back: 'Voltar',
    chooseBiome: 'Escolher bioma',
    openList: 'Abrir modo Lista 2D',
    openMap: 'Voltar ao mapa',
    listSuffix: 'Lista 2D',
    listIntro: 'Mesma progressão do mapa, sem WebGL nem gestos de arrastar.',
    emptyMap: 'Nenhuma etapa cadastrada para este mapa.',
    emptyList: 'Nenhuma etapa disponível neste bioma.',
    noSteps: 'Sem etapas',
    stepWord: 'Etapa',
    openCurrentLabel: (i, title) => `Ir para etapa atual: Etapa ${i} — ${title}`,
    stepAria: (i, title, status, review) =>
      `Etapa ${i}: ${title} (${status}${review ? ', revisão sugerida' : ''})`,
    lockedNotice: (prev, title) =>
      prev
        ? `Conclua "${prev}" primeiro para liberar "${title}".`
        : `A etapa "${title}" está bloqueada.`,
    dismissNotice: 'OK',
    skipAnimation: 'Pular',
    arrivalMessage: (name) => `Chegando em ${name}`,
    congratsMessage: 'Progresso atualizado!',
    prevStep: 'Focar etapa anterior',
    goCurrent: 'Ir até a etapa atual',
    nextStep: 'Focar próxima etapa',
    navNoDrag: 'Navegação sem arrastar',
    openBtn: 'Abrir',
    reviewBtn: 'Rever',
    lockedBtn: 'Bloq.',
    reviewBadge: 'Revisão sugerida',
    states: {
      done: 'Concluída',
      current: 'Atual',
      available: 'Disponível',
      locked: 'Bloqueada',
    },
    biomes: {
      cloud: {
        badge: 'Arquipélago',
        title: 'Arquipélago nas Nuvens',
        shortLabel: 'Nuvens',
        landmark: 'Observatório Celeste',
      },
      river: {
        badge: 'Floresta',
        title: 'Floresta dos Rios',
        shortLabel: 'Rios',
        landmark: 'Farol das Águas',
      },
      observatory: {
        badge: 'Costa',
        title: 'Observatório Costeiro',
        shortLabel: 'Observatório',
        landmark: 'Farol das Constelações',
      },
      city: {
        badge: 'Excel · Distrito',
        title: 'Distrito das Planilhas',
        shortLabel: 'Distrito',
        landmark: 'Torre das Planilhas',
      },
    },
    missionSelector: 'Escolher missão',
    labTitle: 'Mapa do Laboratório',
    backToLab: 'Voltar ao laboratório',
    stepsCount: (done, total) => `${done}/${total} concluídas`,
    loadError: 'Não foi possível carregar as missões do laboratório agora.',
  },
  en: {
    back: 'Back',
    chooseBiome: 'Choose biome',
    openList: 'Open 2D List view',
    openMap: 'Back to map',
    listSuffix: '2D List',
    listIntro: 'Same progression as the map, without WebGL or dragging.',
    emptyMap: 'No steps configured for this map.',
    emptyList: 'No steps available in this biome.',
    noSteps: 'No steps',
    stepWord: 'Step',
    openCurrentLabel: (i, title) => `Go to current step: Step ${i} — ${title}`,
    stepAria: (i, title, status, review) =>
      `Step ${i}: ${title} (${status}${review ? ', review suggested' : ''})`,
    lockedNotice: (prev, title) =>
      prev ? `Finish "${prev}" first to unlock "${title}".` : `Step "${title}" is locked.`,
    dismissNotice: 'OK',
    skipAnimation: 'Skip',
    arrivalMessage: (name) => `Arriving at ${name}`,
    congratsMessage: 'Progress updated!',
    prevStep: 'Focus previous step',
    goCurrent: 'Go to current step',
    nextStep: 'Focus next step',
    navNoDrag: 'No-drag navigation',
    openBtn: 'Open',
    reviewBtn: 'Review',
    lockedBtn: 'Locked',
    reviewBadge: 'Review suggested',
    states: {
      done: 'Completed',
      current: 'Current',
      available: 'Available',
      locked: 'Locked',
    },
    biomes: {
      cloud: {
        badge: 'Archipelago',
        title: 'Cloud Archipelago',
        shortLabel: 'Clouds',
        landmark: 'Sky Observatory',
      },
      river: {
        badge: 'Forest',
        title: 'Forest of Rivers',
        shortLabel: 'Rivers',
        landmark: 'River Lighthouse',
      },
      observatory: {
        badge: 'Coast',
        title: 'Coastal Observatory',
        shortLabel: 'Observatory',
        landmark: 'Constellation Lighthouse',
      },
      city: {
        badge: 'Excel · District',
        title: 'Spreadsheet District',
        shortLabel: 'District',
        landmark: 'Spreadsheet Tower',
      },
    },
    missionSelector: 'Choose mission',
    labTitle: 'Lab Map',
    backToLab: 'Back to lab',
    stepsCount: (done, total) => `${done}/${total} completed`,
    loadError: 'Could not load lab missions right now.',
  },
  es: {
    back: 'Volver',
    chooseBiome: 'Elegir bioma',
    openList: 'Abrir vista Lista 2D',
    openMap: 'Volver al mapa',
    listSuffix: 'Lista 2D',
    listIntro: 'El mismo progreso del mapa, sin WebGL ni arrastrar.',
    emptyMap: 'No hay etapas configuradas para este mapa.',
    emptyList: 'No hay etapas disponibles en este bioma.',
    noSteps: 'Sin etapas',
    stepWord: 'Etapa',
    openCurrentLabel: (i, title) => `Ir a la etapa actual: Etapa ${i} — ${title}`,
    stepAria: (i, title, status, review) =>
      `Etapa ${i}: ${title} (${status}${review ? ', revisión sugerida' : ''})`,
    lockedNotice: (prev, title) =>
      prev
        ? `Completa "${prev}" primero para desbloquear "${title}".`
        : `La etapa "${title}" está bloqueada.`,
    dismissNotice: 'OK',
    skipAnimation: 'Saltar',
    arrivalMessage: (name) => `Llegando a ${name}`,
    congratsMessage: '¡Progreso actualizado!',
    prevStep: 'Enfocar etapa anterior',
    goCurrent: 'Ir a la etapa actual',
    nextStep: 'Enfocar siguiente etapa',
    navNoDrag: 'Navegación sin arrastrar',
    openBtn: 'Abrir',
    reviewBtn: 'Repasar',
    lockedBtn: 'Bloq.',
    reviewBadge: 'Revisión sugerida',
    states: {
      done: 'Completada',
      current: 'Actual',
      available: 'Disponible',
      locked: 'Bloqueada',
    },
    biomes: {
      cloud: {
        badge: 'Archipiélago',
        title: 'Archipiélago en las Nubes',
        shortLabel: 'Nubes',
        landmark: 'Observatorio Celeste',
      },
      river: {
        badge: 'Bosque',
        title: 'Bosque de los Ríos',
        shortLabel: 'Ríos',
        landmark: 'Faro de las Aguas',
      },
      observatory: {
        badge: 'Costa',
        title: 'Observatorio Costero',
        shortLabel: 'Observatorio',
        landmark: 'Faro de las Constelaciones',
      },
      city: {
        badge: 'Excel · Distrito',
        title: 'Distrito de las Hojas',
        shortLabel: 'Distrito',
        landmark: 'Torre de las Hojas',
      },
    },
    missionSelector: 'Elegir misión',
    labTitle: 'Mapa del Laboratorio',
    backToLab: 'Volver al laboratorio',
    stepsCount: (done, total) => `${done}/${total} completadas`,
    loadError: 'No se pudieron cargar las misiones del laboratorio ahora.',
  },
};
