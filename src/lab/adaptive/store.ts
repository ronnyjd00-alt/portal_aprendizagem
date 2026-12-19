import { ADAPTIVE_KEY, fromLabProgress, parseHistory } from './adapter';
import type { Attempt } from './types';

/** Registro local do laboratório adaptativo. Só tentativas (sem SQL bruto, sem dados pessoais) e práticas puladas. */
export interface AdaptiveState { v: 2; attempts: Attempt[]; skipped: string[] }
export const LAB_KEY = 'portal.laboratorio.v2';
/** Teto de tentativas guardadas: protege a cota do navegador. */
export const MAX_ATTEMPTS = 600;

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;
const safe = (s?: Storage | null): Storage | null => { try { return s ?? (typeof localStorage === 'undefined' ? null : localStorage); } catch { return null; } };

/** Lê o estado. Aceita o formato da rodada 3 (array) e soma o registro antigo como conclusão (nunca domínio). */
export function loadState(storage?: Storage | null): AdaptiveState {
  const s = safe(storage);
  let raw: string | null = null, legacy: Record<string, string> = {};
  try { raw = s?.getItem(ADAPTIVE_KEY) ?? null; } catch { /* sem acesso */ }
  try { const v = JSON.parse(s?.getItem(LAB_KEY) || '{}'); if (v && typeof v === 'object' && !Array.isArray(v)) legacy = v; } catch { /* inválido */ }
  let attempts: Attempt[] = [], skipped: string[] = [];
  try {
    const v = JSON.parse(raw ?? 'null');
    if (Array.isArray(v)) attempts = parseHistory(raw);
    else if (v && v.v === 2) { attempts = parseHistory(JSON.stringify(v.attempts ?? [])); skipped = Array.isArray(v.skipped) ? v.skipped.filter((x: unknown) => typeof x === 'string') : []; }
  } catch { /* inválido = vazio */ }
  const known = new Set(attempts.map((a) => a.id));
  const old = fromLabProgress(legacy, new Date(0).toISOString()).filter((a) => !known.has(a.id));
  return { v: 2, attempts: [...old, ...attempts], skipped };
}

/** Grava. Devolve false se o navegador recusar (sem espaço, modo privado): o app segue só nesta sessão. */
export function saveState(state: AdaptiveState, storage?: Storage | null): boolean {
  const s = safe(storage);
  if (!s) return false;
  const own = state.attempts.filter((a) => !a.legacy).slice(-MAX_ATTEMPTS);
  try { s.setItem(ADAPTIVE_KEY, JSON.stringify({ v: 2, attempts: own, skipped: state.skipped })); return true; } catch { return false; }
}

export const newAttemptId = () => {
  try { return crypto.randomUUID(); } catch { return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
};
