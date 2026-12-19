import { byId, decision } from './catalog';
import { itemById, type Item } from './items';
import type { Attempt, AttemptKind, Evidence } from './types';

const RANK: Record<Evidence, number> = { nenhuma: 0, concluida: 1, assistida: 2, independente: 3, transferencia: 4 };
export const atLeast = (e: Evidence, min: Evidence) => RANK[e] >= RANK[min];
const max = (a: Evidence, b: Evidence) => (RANK[b] > RANK[a] ? b : a);

/** Janela em que uma repetição idêntica é tratada como reload ou duplo clique. */
export const DUPLICATE_WINDOW_MS = 10 * 60_000;

export const itemIdOf = (a: Attempt) => a.itemId ?? a.decisionId;
export const itemOf = (a: Attempt): Item | undefined => itemById.get(itemIdOf(a));
export const kindOf = (a: Attempt): AttemptKind => a.kind ?? itemOf(a)?.defaultKind ?? 'sql';

/** Tentativa bem formada e de item conhecido? (histórico corrompido ou de outra versão é ignorado, não quebra.) */
function valid(a: Attempt): boolean {
  const item = itemOf(a);
  return !!item && byId.has(a.decisionId) && item.covers.includes(a.decisionId) && Number.isFinite(Date.parse(a.at))
    && typeof a.correct === 'boolean' && Number.isFinite(a.hintsUsed) && Array.isArray(a.basesPassed);
}

/** Ordena por data, descarta inválidas, o mesmo id repetido e repetições idênticas em até 10 min (reload/duplo clique). */
export function dedupe(history: Attempt[]): Attempt[] {
  const out: Attempt[] = [];
  const ids = new Set<string>();
  const sorted = history.filter(valid).map((a, i) => [a, i] as const)
    .sort(([x, i], [y, j]) => Date.parse(x.at) - Date.parse(y.at) || i - j).map(([a]) => a);
  for (const a of sorted) {
    if (a.id) { if (ids.has(a.id)) continue; ids.add(a.id); }
    const prev = [...out].reverse().find((p) => itemIdOf(p) === itemIdOf(a));
    if (prev && a.answer && prev.answer === a.answer && prev.correct === a.correct && Date.parse(a.at) - Date.parse(prev.at) <= DUPLICATE_WINDOW_MS) continue;
    out.push(a);
  }
  return out;
}

/** Passou em todas as bases que o item exige? */
export const allBases = (a: Attempt) => (itemOf(a)?.requiredBases ?? []).every((b) => a.basesPassed.includes(b));

/** Nível de uma tentativa, dado o que veio antes. Critérios simples e verificáveis:
 *  - errada → nenhuma; escolha certa ou registro antigo → concluida (não prova SQL);
 *  - SQL certo com dica, blocos prontos, bases faltando, variante antiga sem item, item já tentado
 *    ou resposta já usada antes nessa decisão → assistida;
 *  - senão → independente; num caso de transferência (c2, c3) → transferencia. */
export function levelOf(a: Attempt, earlier: Attempt[]): Evidence {
  if (!a.correct) return 'nenhuma';
  if (a.legacy || kindOf(a) === 'choice') return 'concluida';
  const id = itemIdOf(a);
  const repeated = earlier.some((p) => itemIdOf(p) === id || (!!a.answer && p.answer === a.answer && p.decisionId === a.decisionId));
  if (a.hintsUsed > 0 || kindOf(a) === 'build' || (a.variant && !a.itemId) || !allBases(a) || repeated) return 'assistida';
  return !itemOf(a)!.recovery && byId.get(id)?.transfer ? 'transferencia' : 'independente';
}

/** Compatível com a rodada 3: a tentativa vale como resolução independente (ou transferência)? */
export const isIndependent = (a: Attempt, earlier: Attempt[]) => atLeast(levelOf(a, earlier), 'independente');

/** Histórico deduplicado com o nível de cada tentativa. */
export function scored(history: Attempt[]): { a: Attempt; level: Evidence }[] {
  const h = dedupe(history);
  return h.map((a, i) => ({ a, level: levelOf(a, h.slice(0, i)) }));
}

/** Evidência por decisão, só com tentativas no próprio item da decisão. */
export function evidenceMap(history: Attempt[]): Map<string, Evidence> {
  const map = new Map<string, Evidence>();
  for (const { a, level } of scored(history)) if (itemIdOf(a) === a.decisionId) map.set(a.decisionId, max(map.get(a.decisionId) ?? 'nenhuma', level));
  return map;
}
export const evidenceOf = (map: Map<string, Evidence>, id: string): Evidence => map.get(id) ?? 'nenhuma';

/** Evidência por conceito, juntando decisões e casos de recuperação. */
export function conceptEvidence(history: Attempt[]): Map<string, Evidence> {
  const map = new Map<string, Evidence>();
  for (const { a, level } of scored(history)) for (const c of itemOf(a)!.concepts) map.set(c, max(map.get(c) ?? 'nenhuma', level));
  return map;
}

/** Conceitos com resolução independente (ou transferência) comprovada. */
export function provenConcepts(history: Attempt[] | Map<string, Evidence>): Set<string> {
  const s = new Set<string>();
  if (history instanceof Map) { for (const [id, e] of history) if (atLeast(e, 'independente')) for (const c of decision(id).concepts) s.add(c); return s; }
  for (const [c, e] of conceptEvidence(history)) if (atLeast(e, 'independente')) s.add(c);
  return s;
}

/** Erros seguidos numa decisão (na própria tela ou nos casos de recuperação dela) desde o último acerto. */
export function failStreak(history: Attempt[], id: string): number {
  let n = 0;
  for (const a of dedupe(history).filter((x) => x.decisionId === id).reverse()) { if (a.correct) break; n++; }
  return n;
}

/** Recuperou depois de errar: resolveu sozinho um caso NOVO (outro enunciado, cenário e dados) da mesma decisão. */
export function recovered(history: Attempt[], id: string): boolean {
  const s = scored(history);
  const firstFail = s.findIndex(({ a }) => a.decisionId === id && !a.correct);
  return firstFail >= 0 && s.slice(firstFail + 1).some(({ a, level }) => a.decisionId === id && itemOf(a)!.recovery && atLeast(level, 'independente'));
}

/** Decisões significativas (itens distintos, com SQL certo ou escolha certa) por conceito. */
export function decisionsPerConcept(history: Attempt[]): Map<string, number> {
  const seen = new Map<string, Set<string>>();
  for (const { a, level } of scored(history)) if (atLeast(level, 'concluida') && !a.legacy)
    for (const c of itemOf(a)!.concepts) (seen.get(c) ?? seen.set(c, new Set()).get(c)!).add(itemIdOf(a));
  return new Map([...seen].map(([c, s]) => [c, s.size]));
}
