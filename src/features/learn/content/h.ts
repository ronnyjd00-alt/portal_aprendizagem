import type { Activity } from '../types';
type Opt = [text: string, why: string, correct?: boolean];
/** Atalhos para escrever atividades sem repetição. */
export const choice = (id: string, concept: string, prompt: string, opts: Opt[], extra: { code?: string; hints?: string[] } = {}): Activity =>
  ({ kind: 'choice', id, concept, prompt, options: opts.map(([text, why, correct]) => ({ text, why, correct })), ...extra });
export const fill = (id: string, concept: string, prompt: string, answers: string[], why?: string, hints?: string[]): Activity => ({ kind: 'fill', id, concept, prompt, answers, why, hints });
export const order = (id: string, concept: string, prompt: string, pieces: string[], why?: string, orders?: string[][]): Activity => ({ kind: 'order', id, concept, prompt, pieces, why, orders });
export const match = (id: string, concept: string, prompt: string, pairs: [string, string][], why?: string): Activity => ({ kind: 'match', id, concept, prompt, pairs, why });
export const predict = (id: string, concept: string, prompt: string, code: string, answers: string[], why?: string): Activity => ({ kind: 'predict', id, concept, prompt, code, answers, why });
export const py = (id: string, concept: string, prompt: string, solution: string, cases: { setup: string; tail?: string; expected: string }[], extra: { hints?: string[]; wrong?: { code: string; why: string }[]; starter?: string; why?: string } = {}): Activity =>
  ({ kind: 'py', id, concept, prompt, solution, cases, ...extra });
