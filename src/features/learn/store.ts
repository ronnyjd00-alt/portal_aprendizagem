import type { Level } from './types';

/** Progresso das fases jogadas no LearnPlayer. Guarda nível e estatística por conceito; nunca respostas digitadas. */
export const LEARN_KEY = 'portal.learn.v1';
export interface PhaseRecord { level: Level; at: string; attempts: number; hints: number; /** id da última execução registrada: repetir o mesmo id não soma crédito */ run?: string; /** reexecuções limpas do mesmo enunciado que não promoveram */ retries?: number }
export interface ConceptStat { ok: number; bad: number; last: string; /** última vez que acertou sozinho, sem dica */ lastIndependent?: string; /** acertos sozinhos (sem dica nem erro antes) */ indep?: number }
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
    for (const [id, r] of Object.entries(v.phases ?? {}) as [string, PhaseRecord][]) if (r && LEVELS.includes(r.level) && typeof r.at === 'string') phases[id] = { level: r.level, at: r.at, attempts: Number(r.attempts) || 0, hints: Number(r.hints) || 0, run: typeof r.run === 'string' ? r.run : undefined, retries: Number.isFinite(r.retries) ? Number(r.retries) : undefined };
    const concepts: Record<string, ConceptStat> = {};
    for (const [c, r] of Object.entries(v.concepts ?? {}) as [string, ConceptStat][]) if (r && Number.isFinite(r.ok) && Number.isFinite(r.bad) && typeof r.last === 'string') concepts[c] = { ok: r.ok, bad: r.bad, last: r.last, lastIndependent: typeof r.lastIndependent === 'string' ? r.lastIndependent : undefined, indep: Number.isFinite(r.indep) ? Number(r.indep) : undefined };
    return { v: 1, phases, concepts, skipped: Array.isArray(v.skipped) ? v.skipped.filter((x: unknown) => typeof x === 'string') : [] };
  } catch { return emptyState(); }
}
export function saveState(state: LearnState, s?: Store | null): boolean {
  try { (s ?? localStorage).setItem(LEARN_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

/** Registra uma resposta a uma atividade (dica usada = não conta como independente). Puro. */
export function recordAnswer(st: LearnState, concept: string, ok: boolean, hinted: boolean, now: Date): LearnState {
  const prev = st.concepts[concept] ?? { ok: 0, bad: 0, last: now.toISOString() };
  const next: ConceptStat = { ...prev, ok: prev.ok + (ok ? 1 : 0), bad: prev.bad + (ok ? 0 : 1), last: now.toISOString(), lastIndependent: ok && !hinted ? now.toISOString() : prev.lastIndependent, indep: (prev.indep ?? 0) + (ok && !hinted ? 1 : 0) };
  return { ...st, concepts: { ...st.concepts, [concept]: next } };
}

/** Conclui uma fase. Nunca rebaixa. `stumbles` = erros antes de acertar tudo.
 *  - mesmo `runId` já registrado: não faz nada (clique duplo, recarga, repetição não duplicam crédito);
 *  - fase com variante (`recoverable`) já concluída "com apoio": refazer o mesmo enunciado limpo NÃO promove (só a variante promove). */
export function completePhase(st: LearnState, id: string, o: { stumbles: number; hints: number; assessment?: boolean; runId?: string; recoverable?: boolean }, now: Date): LearnState {
  const old = st.phases[id];
  if (o.runId && old?.run === o.runId) return st;
  const clean = o.stumbles === 0 && o.hints === 0;
  const level: Level = clean ? (o.assessment ? 'transfer' : 'independent') : 'assisted';
  const blocked = !!old && !!o.recoverable && old.level === 'assisted' && level !== 'assisted';
  const best = blocked ? old.level : old && RANK[old.level] > RANK[level] ? old.level : level;
  const rec: PhaseRecord = { level: best, at: old?.at ?? now.toISOString(), attempts: (old?.attempts ?? 0) + 1 + o.stumbles, hints: (old?.hints ?? 0) + o.hints, run: o.runId ?? old?.run, retries: (old?.retries ?? 0) + (blocked ? 1 : 0) || undefined };
  return { ...st, phases: { ...st.phases, [id]: rec } };
}

export type Mastery = 'new' | 'weak' | 'mastered';
/** Domínio de um conjunto de conceitos: dominado = todos acertados sozinho (sem dica) 2+ vezes e nenhum erro registrado. */
export function masteryOf(st: LearnState, concepts: string[]): Mastery {
  const s = concepts.map((c) => st.concepts[c]);
  if (s.every((x) => !x)) return 'new';
  if (s.some((x) => x && x.bad > x.ok)) return 'weak';
  return s.every((x) => x && (x.indep ?? 0) >= 2 && x.bad === 0) ? 'mastered' : 'new';
}
/** Conceitos para revisar (sugestão, nunca bloqueio): com mais erros que acertos, ou sem acerto sozinho há `days` dias. */
export function dueReview(st: LearnState, now: Date, days = 14): string[] {
  const limit = now.getTime() - days * 86400000;
  return Object.entries(st.concepts).filter(([, c]) => c.bad > c.ok || (c.lastIndependent ? Date.parse(c.lastIndependent) < limit : c.ok > 0)).map(([k]) => k).sort();
}
