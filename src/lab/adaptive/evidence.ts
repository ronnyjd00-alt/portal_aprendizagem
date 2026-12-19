import { byId, decision } from './catalog';
import type { Attempt, Evidence } from './types';

const RANK: Record<Evidence, number> = { nenhuma: 0, assistida: 1, independente: 2, transferencia: 3 };
export const atLeast = (e: Evidence, min: Evidence) => RANK[e] >= RANK[min];

/** Janela em que uma repetição idêntica é tratada como reload ou duplo clique. */
export const DUPLICATE_WINDOW_MS = 10 * 60_000;

/** Remove duplicatas de reload/duplo clique: mesma decisão, mesma resposta e mesmo resultado, em até 10 min. */
export function dedupe(history: Attempt[]): Attempt[] {
  const out: Attempt[] = [];
  const sorted = [...history].filter((a) => byId.has(a.decisionId)).sort((x, y) => x.at.localeCompare(y.at));
  for (const a of sorted) {
    const prev = [...out].reverse().find((p) => p.decisionId === a.decisionId);
    if (prev && a.answer && prev.answer === a.answer && prev.correct === a.correct && Date.parse(a.at) - Date.parse(prev.at) <= DUPLICATE_WINDOW_MS) continue;
    out.push(a);
  }
  return out;
}

/** Uma tentativa vale como resolução independente? */
export function isIndependent(a: Attempt, earlier: Attempt[]): boolean {
  const info = decision(a.decisionId);
  if (!a.correct || a.hintsUsed > 0 || a.variant) return false;
  if (!info.requiredBases.every((b) => a.basesPassed.includes(b))) return false;
  const before = earlier.filter((p) => p.decisionId === a.decisionId);
  // Só a 1ª tentativa conta. Repetir uma resposta já vista (correta antes ou revelada) não gera domínio.
  if (before.length > 0) return false;
  return true;
}

/** Evidência por decisão, a partir do histórico (deduplicado internamente). */
export function evidenceMap(history: Attempt[]): Map<string, Evidence> {
  const h = dedupe(history);
  const map = new Map<string, Evidence>();
  for (let i = 0; i < h.length; i++) {
    const a = h[i];
    const info = decision(a.decisionId);
    if (!a.correct) { if (!map.has(a.decisionId)) map.set(a.decisionId, 'nenhuma'); continue; }
    let e: Evidence = isIndependent(a, h.slice(0, i)) ? 'independente' : 'assistida';
    if (e === 'independente' && info.transfer) e = 'transferencia';
    const cur = map.get(a.decisionId) ?? 'nenhuma';
    if (RANK[e] > RANK[cur]) map.set(a.decisionId, e);
  }
  return map;
}

export const evidenceOf = (map: Map<string, Evidence>, id: string): Evidence => map.get(id) ?? 'nenhuma';

/** Conceitos com resolução independente (ou transferência) comprovada. */
export function provenConcepts(map: Map<string, Evidence>): Set<string> {
  const s = new Set<string>();
  for (const [id, e] of map) if (atLeast(e, 'independente')) for (const c of decision(id).concepts) s.add(c);
  return s;
}

/** Falhas seguidas desde o último acerto, para não prender a pessoa em loop. */
export function failStreak(history: Attempt[], id: string): number {
  let n = 0;
  for (const a of dedupe(history).filter((x) => x.decisionId === id).reverse()) { if (a.correct) break; n++; }
  return n;
}
