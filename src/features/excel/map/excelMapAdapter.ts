import type { BiomePhase } from '../../biomas/types';
import { MISSIONS, type Mission } from '../missions';
import { loadProgress, type Level } from '../progress';

export type ExcelMissionLike = Pick<Mission, 'id' | 'title' | 'concept' | 'transfer'>;

const LEVEL_BADGE: Record<Level, string> = {
  assistida: 'Com apoio',
  independente: 'Sozinho',
  transferencia: 'Em outro assunto',
};

/** Lê o progresso oficial de Excel sem modificar o armazenamento local. */
export function readExcelProgressSafe(storage?: Pick<Storage, 'getItem' | 'setItem'>): Record<string, Level> {
  try {
    return loadProgress(storage);
  } catch {
    return {};
  }
}

export interface ExcelMapModel {
  phases: BiomePhase[];
  currentId: string | null;
  doneCount: number;
  totalCount: number;
  allDone: boolean;
}

/**
 * Converte uma lista de comprimento variável de missões de Excel + progresso real
 * em fases compatíveis com `<BiomeMap biome="city" />`, seguindo exatamente a regra
 * de desbloqueio de `ExcelLab.tsx`: missão `i` só abre se `i === 0` ou `i - 1` concluída.
 */
export function buildExcelMapModel(
  missions: readonly ExcelMissionLike[] = MISSIONS,
  progress: Readonly<Record<string, Level>> = {},
): ExcelMapModel {
  const totalCount = missions.length;
  if (totalCount === 0) {
    return { phases: [], currentId: null, doneCount: 0, totalCount: 0, allDone: false };
  }

  let doneCount = 0;
  let assignedCurrent = false;
  let currentId: string | null = null;

  const phases: BiomePhase[] = missions.map((mission, idx) => {
    const level = progress[mission.id];
    const unlocked = idx === 0 || Boolean(progress[missions[idx - 1].id]);
    const isLast = idx === totalCount - 1;

    let state: BiomePhase['state'];
    if (level) {
      state = 'done';
      doneCount += 1;
    } else if (unlocked && !assignedCurrent) {
      state = 'current';
      assignedCurrent = true;
      currentId = mission.id;
    } else if (unlocked) {
      state = 'available';
    } else {
      state = 'locked';
    }

    return {
      id: mission.id,
      title: mission.title,
      subtitle: mission.concept,
      state,
      boss: Boolean(mission.transfer) || isLast,
      badge: level ? LEVEL_BADGE[level] : undefined,
      missionId: mission.id,
    };
  });

  const allDone = doneCount === totalCount;
  if (currentId === null) {
    currentId = missions[totalCount - 1].id;
  }

  return {
    phases,
    currentId,
    doneCount,
    totalCount,
    allDone,
  };
}

/** Gera o link interno para abrir o laboratório de Excel na missão selecionada. */
export function buildExcelMissionUrl(missionId: string): string {
  return `/excel?missao=${encodeURIComponent(missionId)}`;
}
