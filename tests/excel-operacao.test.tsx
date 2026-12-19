import { afterEach, describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ExcelLab, EXCEL_KEY, MISSIONS, MISSIONS2, MISSIONS3 } from '../src/features/excel';
import { loadProgress, record, saveProgress } from '../src/features/excel/progress';

const stub = (init: Record<string, string>) => { const m = new Map(Object.entries(init)); (globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; return m; };
afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage; });
const all = (n: number) => Object.fromEntries([...MISSIONS, ...MISSIONS2, ...MISSIONS3].slice(0, n).map((m) => [m.id, 'independente']));
const h2 = (html: string) => /<h2>([^<]*)/.exec(html)?.[1];

describe('Excel: operação comercial no laboratório', () => {
  it('abre a missão escolhida quando desbloqueada e mostra a fórmula com defeito já copiada', () => {
    stub({ [EXCEL_KEY]: JSON.stringify(all(16)) });
    const html = renderToString(<ExcelLab target="w3-5-papelaria" />);
    expect(h2(html)).toBe('Papelaria: a taxa que fugiu');
    expect(html).toContain('Fórmula atual'); expect(html).toContain('C3*(D3-H3))</code> → <!-- -->60'); // efeito do defeito na linha 3: 60 em vez de 54
  });
  it('missão bloqueada não abre por atalho (cai na primeira liberada)', () => {
    stub({ [EXCEL_KEY]: JSON.stringify(all(5)) });
    expect(h2(renderToString(<ExcelLab target="w3-7-academia" />))).not.toBe('Transferência: mensalidades da academia');
  });
  it('progresso antigo é preservado e progresso novo acumula sem duplicar; recarga lê o mesmo', () => {
    const m = stub({ [EXCEL_KEY]: JSON.stringify({ 'x1-total': 'assistida', 'w2-1-contar': 'independente' }) });
    let p = loadProgress();
    p = record(p, 'w3-5-papelaria', 'independente'); p = record(p, 'w3-5-papelaria', 'independente'); p = record(p, 'w3-5-papelaria', 'assistida');
    expect(saveProgress(p)).toBe(true);
    const again = loadProgress();
    expect(again).toEqual({ 'x1-total': 'assistida', 'w2-1-contar': 'independente', 'w3-5-papelaria': 'independente' });
    expect(Object.keys(JSON.parse(m.get(EXCEL_KEY)!))).toHaveLength(3);
  });
  it('dados inválidos e armazenamento indisponível não derrubam a tela', () => {
    stub({ [EXCEL_KEY]: '{lixo' });
    expect(h2(renderToString(<ExcelLab />))).toBeTruthy();
    (globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect(h2(renderToString(<ExcelLab />))).toBeTruthy();
    expect(saveProgress({})).toBe(false);
  });
});
