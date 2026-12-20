import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ExcelLab } from '../src/features/excel/ExcelLab';
import { evaluateCell, evaluateFormula } from '../src/features/excel/engine';
import { MISSIONS, applyFormula, checkFormula, type Mission } from '../src/features/excel/missions';
import { consequenceFor, normRange, rangeFormula } from '../src/features/excel/play/compose';
import { levelFor, record } from '../src/features/excel/progress';

/** Fixture de verificação (dados do protótipo P1A): 120 + 85 + 150 = 355, saída em B5. Não é conteúdo de produção. */
const sheet = { A1: 'Descrição', B1: 'Valor (R$)', A2: 'Venda manhã', B2: '120', A3: 'Venda tarde', B3: '85', A4: 'Venda noite', B4: '150', A5: 'Total do dia' };
const alt = { ...sheet, B2: '10', B3: '20', B4: '30' };
const fx: Mission = { ...MISSIONS[0], sheet, hidden: [alt], target: 'B5', fill: 0, expected: (s) => [Number(s.B2) + Number(s.B3) + Number(s.B4)], diagnose: undefined };
const out = (f: string) => { const { sheet: s } = applyFormula(fx, sheet, f); return evaluateCell(s, 'B5'); };
const why = (f: string) => consequenceFor(f, sheet, 'B5', out(f) as never);

describe('P1A: avaliador existente com os dados do protótipo', () => {
  it('soma correta = 355, nos dois sentidos de seleção e em fórmulas equivalentes', () => {
    expect(out('=SOMA(B2:B4)')).toEqual({ ok: true, value: 355 });
    expect(rangeFormula('SOMA', normRange('B4', 'B2'))).toBe('=SOMA(B2:B4)');
    for (const f of ['=SOMA(B2:B4)', '=SUM(B2:B4)', '=SOMA($B$2:$B$4)', '=B2+B3+B4']) expect(checkFormula(fx, f).ok, f).toBe(true);
  });
  it('intervalo curto = 205, e o erro cita a linha que ficou fora', () => {
    expect(out('=SOMA(B2:B3)')).toEqual({ ok: true, value: 205 });
    expect(checkFormula(fx, '=SOMA(B2:B3)').ok).toBe(false);
    expect(why('=SOMA(B2:B3)')).toMatch(/Ficou fora B4, Venda noite, 150/);
  });
  it('MÉDIA é cálculo válido que responde outra pergunta, sem inventar causa', () => {
    expect(out('=MÉDIA(B2:B4)')).toMatchObject({ ok: true });
    expect(checkFormula(fx, '=MÉDIA(B2:B4)').ok).toBe(false);
    expect(why('=MÉDIA(B2:B4)')).toMatch(/valor típico.*não o total/);
  });
  it('incluir a célula de saída vira #REF! no motor e a mensagem diz isso', () => {
    expect(out('=SOMA(B2:B5)')).toMatchObject({ ok: false, code: '#REF!' });
    expect(why('=SOMA(B2:B5)')).toMatch(/inclui B5.*#REF!/);
    expect(evaluateFormula('=SOMA(B2:B4)', sheet)).toEqual({ ok: true, value: 355 });
  });
});

describe('P1A: progressão', () => {
  it('ajuda não vira domínio; a prova independente sobe o nível uma vez só', () => {
    expect(levelFor(0, 1)).toBe('assistida');
    expect(levelFor(0, 2, false)).toBe('assistida');
    expect(levelFor(0, 0)).toBe('independente');
    const a = record({}, 'x1-total', 'assistida');
    const b = record(a, 'x1-total', 'independente');
    expect(b['x1-total']).toBe('independente');
    expect(record(b, 'x1-total', 'independente')).toBe(b); // sem duplicar
    expect(record(b, 'x1-total', 'assistida')).toBe(b); // nunca rebaixa
  });
});

describe('P1A: tela (renderização)', () => {
  const html = renderToString(<ExcelLab target="x1-total" variant="p1a" />).replace(/<!-- -->/g, '');
  it('mostra planilha, barra fx, saída "?" e o botão de confirmar; blocos só sob demanda', () => {
    expect(html).toContain('Confirmar em B7'); expect(html).toContain('Barra de fórmula'); expect(html).toContain('>?<');
    expect(html).toContain('Montar com blocos'); expect(html).not.toContain('aria-label="Montar com blocos"');
    expect(html).toContain('Prefiro digitar a fórmula');
    expect(html).not.toContain('>655<');
  });
  it('sem a variante, a tela V4 continua a mesma', () => {
    const v4 = renderToString(<ExcelLab target="x1-total" />).replace(/<!-- -->/g, '');
    expect(v4).toContain('Calcular em B7'); expect(v4).not.toContain('xl-p1a');
  });
});
