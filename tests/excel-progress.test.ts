import { describe, expect, it } from 'vitest';
import { EXCEL_KEY, levelFor, loadProgress, record, saveProgress } from '../src/features/excel/progress';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };
describe('progresso do Excel', () => {
  it('erro ou dica rebaixa para assistida; transferência só sem apoio no outro assunto', () => {
    expect(levelFor(0, 0)).toBe('independente');
    expect(levelFor(0, 0, true)).toBe('transferencia');
    expect(levelFor(1, 0, true)).toBe('assistida');
    expect(levelFor(0, 1)).toBe('assistida');
  });
  it('nunca rebaixa, não guarda fórmula e tolera storage inválido ou cheio', () => {
    let p = record({}, 'x1', 'independente'); p = record(p, 'x1', 'assistida');
    expect(p.x1).toBe('independente');
    const s = mem(); expect(saveProgress(p, s)).toBe(true); expect(s.m.get(EXCEL_KEY)).not.toMatch(/=/);
    s.setItem(EXCEL_KEY, '{lixo'); expect(loadProgress(s)).toEqual({});
    s.setItem(EXCEL_KEY, JSON.stringify({ x1: 'domínio', x2: 'assistida' })); expect(loadProgress(s)).toEqual({ x2: 'assistida' });
    expect(saveProgress(p, { getItem: () => null, setItem: () => { throw new Error('cheio'); } })).toBe(false);
  });
});
