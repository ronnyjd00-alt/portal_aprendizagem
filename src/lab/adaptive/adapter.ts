import { DECISIONS } from './catalog';
import type { Attempt } from './types';

/** Chave própria: o motor adaptativo NUNCA escreve na chave atual do laboratório (portal.laboratorio.v2)
 *  nem no progresso da trilha (PROGRESS_KEY). Ele só lê, e grava o histórico detalhado aqui. */
export const ADAPTIVE_KEY = 'portal.laboratorio.adaptativo.v1';

/** Converte o progresso antigo do laboratório ({a1: 'De primeira' | 'Com apoio'}) em tentativas.
 *  Como o registro antigo não guarda dica, bases nem data, ele só pode valer como prática assistida:
 *  preserva o acesso (ninguém volta ao início), mas não cria domínio nem revisões. */
export function fromLabProgress(record: Record<string, string>, at: string): Attempt[] {
  const known = new Set(DECISIONS.map((d) => d.id));
  return Object.keys(record).filter((id) => known.has(id)).map((id) => ({ v: 2 as const, id: 'legacy-' + id, decisionId: id, at, correct: true, hintsUsed: 0, basesPassed: [], legacy: true }));
}

/** Leitura tolerante do histórico guardado (JSON inválido ou ausente = vazio). */
export function parseHistory(raw: string | null): Attempt[] {
  try {
    const v = JSON.parse(raw ?? '[]');
    return Array.isArray(v) ? v.filter((a) => a && typeof a.decisionId === 'string' && typeof a.at === 'string' && typeof a.correct === 'boolean') : [];
  } catch { return []; }
}
