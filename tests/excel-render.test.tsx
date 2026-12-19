import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ExcelLab } from '../src/features/excel';

describe('ExcelLab', () => {
  it('renderiza a missão 1, bloqueia as seguintes e lista o subconjunto', () => {
    const html = renderToString(<ExcelLab />);
    expect(html).toContain('Total da semana');
    expect((html.match(/<button disabled=""[^>]*>[2-5]/g) || []).length).toBe(4);
    expect(html).toContain('Fórmula em ');
    expect(html).toContain('O que este laboratório aceita');
  });
});
