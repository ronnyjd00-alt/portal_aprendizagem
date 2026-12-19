/** Progresso local do laboratório de Excel: só nível por missão, nunca a fórmula digitada. */
export const EXCEL_KEY = 'portal.excel.mundo1.v1';
export type Level = 'assistida' | 'independente' | 'transferencia';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const LEVELS = new Set<Level>(['assistida', 'independente', 'transferencia']);

export function loadProgress(s?: Store): Record<string, Level> {
  try {
    const v = JSON.parse((s ?? localStorage).getItem(EXCEL_KEY) || '{}');
    return Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([, l]) => LEVELS.has(l as Level))) as Record<string, Level>;
  } catch { return {}; }
}
export function saveProgress(p: Record<string, Level>, s?: Store): boolean { try { (s ?? localStorage).setItem(EXCEL_KEY, JSON.stringify(p)); return true; } catch { return false; } }
/** Primeira tentativa, sem dica = independente (transferência na missão de outro domínio); senão assistida. Nunca rebaixa. */
export function levelFor(failures: number, hints: number, transfer?: boolean): Level {
  return failures === 0 && hints === 0 ? (transfer ? 'transferencia' : 'independente') : 'assistida';
}
export const RANK: Record<Level, number> = { assistida: 1, independente: 2, transferencia: 3 };
export function record(p: Record<string, Level>, id: string, l: Level): Record<string, Level> {
  return !p[id] || RANK[l] > RANK[p[id]] ? { ...p, [id]: l } : p;
}
