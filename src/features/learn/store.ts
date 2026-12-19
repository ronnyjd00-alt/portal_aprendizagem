import type { Level } from './types';

/** Progresso das fases jogadas no LearnPlayer. Guarda nível e estatística por conceito; nunca respostas digitadas. */
export const LEARN_KEY = 'portal.learn.v1';
export interface PhaseRecord { level: Level; at: string; attempts: number; hints: number }
export interface ConceptStat { ok: number; bad: number; last: string; /** última vez que acertou sozinho, sem dica */ lastIndependent?: string }
export interface LearnState { v: 1; phases: Record<string, PhaseRecord>; concepts: Record<string, ConceptStat>; skipped: string[] }
export const emptyState = (): LearnState => ({ v: 1, phases: {}, concepts: {}, skipped: [] });
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const LEVELS: Level[] = ['completed', 'assisted', 'independent', 'transfer'];
export const RANK: Record<Level, number> = { completed: 1, assisted: 2, independent: 3, transfer: 4 };

/** Leitura tolerante: JSON inválido, versão desconhecida ou campos errados viram estado vazio ou são descartados. */
export function loadState(s?: Store | null): LearnState {
  try {
    const st = s ?? (typeof localStorage === 'undefined' ? null : localStorage);
    const v = JSON.parse(st?.getItem(LEARN_KEY) ?? 'null');
    if (!v || typeof v !== 'object' || v.v !== 1) return emptyState();
    const phases: Record<string, PhaseRecord> = {};
    for (const [id, r] of Object.entries(v.phases ?? {}) as [string, PhaseRecord][]) if (r && LEVELS.includes(r.level) && typeof r.at === 'string') phases[id] = { level: r.level, at: r.at, attempts: Number(r.attempts) || 0, hints: Number(r.hints) || 0 };
    const concepts: Record<string, ConceptStat> = {};
    for (const [c, r] of Object.entries(v.concepts ?? {}) as [string, ConceptStat][]) if (r && Number.isFinite(r.ok) && Number.isFinite(r.bad) && typeof r.last === 'string') concepts[c] = { ok: r.ok, bad: r.bad, last: r.last, lastIndependent: typeof r.lastIndependent === 'string' ? r.lastIndependent : undefined };
    return { v: 1, phases, concepts, skipped: Array.isArray(v.skipped) ? v.skipped.filter((x: unknown) => typeof x === 'string') : [] };
  } catch { return emptyState(); }
}
export function saveState(state: LearnState, s?: Store | null): boolean {
  try { (s ?? localStorage).setItem(LEARN_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

/** Registra uma resposta a uma atividade (dica usada = não conta como independente). Puro. */
export function recordAnswer(st: LearnState, concept: string, ok: boolean, hinted: boolean, now: Date): LearnState {
  const prev = st.concepts[concept] ?? { ok: 0, bad: 0, last: now.toISOString() };
  const next: ConceptStat = { ...prev, ok: prev.ok + (ok ? 1 : 0), bad: prev.bad + (ok ? 0 : 1), last: now.toISOString(), lastIndependent: ok && !hinted ? now.toISOString() : prev.lastIndependent };
  return { ...st, concepts: { ...st.concepts, [concept]: next } };
}

/** Conclui uma fase. Nunca rebaixa o nível guardado. `stumbles` = erros antes de acertar tudo. */
export function completePhase(st: LearnState, id: string, o: { stumbles: number; hints: number; assessment?: boolean }, now: Date): LearnState {
  const level: Level = o.stumbles === 0 && o.hints === 0 ? (o.assessment ? 'transfer' : 'independent') : 'assisted';
  const old = st.phases[id];
  const rec: PhaseRecord = { level: old && RANK[old.level] > RANK[level] ? old.level : level, at: old?.at ?? now.toISOString(), attempts: (old?.attempts ?? 0) + 1 + o.stumbles, hints: (old?.hints ?? 0) + o.hints };
  return { ...st, phases: { ...st.phases, [id]: rec } };
}
