import { describe, expect, it } from 'vitest';
import { evaluateCell, evaluateFormula, shiftFormula, refsOf, type Sheet } from '../src/features/excel/engine';

const v = (f: string, s: Sheet = {}) => { const r = evaluateFormula(f, s); return r.ok ? r.value : r.code; };
const S: Sheet = { A1: '10', A2: '20', A3: '', A4: 'texto', A5: '30', B1: '=SOMA(A1:A2)' };

describe('cálculo', () => {
  it('SOMA ignora vazio e texto em intervalo; EN e PT são equivalentes', () => {
    expect(v('=SOMA(A1:A5)', S)).toBe(60);
    expect(v('=SUM(A1:A5)', S)).toBe(60);
    expect(v('=sum(A1:A2;5)', S)).toBe(35);
  });
  it('MÉDIA ignora vazios e texto (não os conta como zero) e dá #DIV/0! sem números', () => {
    expect(v('=MÉDIA(A1:A5)', S)).toBe(20);
    expect(v('=MEDIA(A1:A5)', S)).toBe(20);
    expect(v('=AVERAGE(A3:A4)', S)).toBe('#DIV/0!');
  });
  it('SE com texto, comparações e terceiro argumento opcional', () => {
    expect(v('=SE(A1>=10;"sim";"não")', S)).toBe('sim');
    expect(v('=IF(A1>10,"sim","não")', S)).toBe('não');
    expect(v('=IF(A1<5,"x")', S)).toBe(false);
    expect(v('=SE(A4="TEXTO";1;2)', S)).toBe(1); // texto não diferencia maiúsculas
  });
  it('aritmética, precedência, % e referência a fórmula', () => {
    expect(v('=2+3*4')).toBe(14);
    expect(v('=(2+3)*4')).toBe(20);
    expect(v('=-A1+B1', S)).toBe(20);
    expect(v('=50%')).toBe(0.5);
    expect(v('=A1*(1+10%)', S)).toBeCloseTo(11);
  });
});

describe('separadores e localidade', () => {
  it('com ; a vírgula é decimal; sem ; a vírgula separa argumentos', () => {
    expect(v('=SOMA(1,5;2,5)')).toBe(4);
    expect(v('=SUM(1.5,2.5)')).toBe(4);
    expect(v('=SUM(1,2)')).toBe(3);
  });
});

describe('erros claros, nunca valor', () => {
  it.each([
    ['=SOMA(', '#ERRO!'], ['=', '#ERRO!'], ['=SE(1>0)', '#ERRO!'], ['=1+', '#ERRO!'], ['=SOMA(A1:A2))', '#ERRO!'], ['="aberto', '#ERRO!'],
    ['=ABC', '#NOME?'], ['=PROCV(1;A1:A2)', '#NOME?'], ['=Bateu', '#NOME?'], ['=1/0', '#DIV/0!'], ['="a"+1', '#VALOR!'], ['=A1:A2', '#VALOR!'], ['=SE("a";1;2)', '#VALOR!'], ['=A4+1', '#VALOR!'],
  ])('%s → %s', (f, code) => { expect(v(f, S)).toBe(code); });
  it('referência circular', () => { expect(v('=A1', { A1: '=B1', B1: '=A1' })).toBe('#REF!'); expect(evaluateCell({ A1: '=A1' }, 'A1')).toMatchObject({ ok: false, code: '#REF!' }); });
  it('erro em célula referenciada se propaga', () => { expect(v('=A1+1', { A1: '=1/0' })).toBe('#DIV/0!'); });
  it('não executa código: nada de eval', () => { expect(v('=alert(1)')).toBe('#NOME?'); expect(v('=1;process.exit()')).toBe('#ERRO!'); });
});

describe('referências relativas e absolutas ao copiar', () => {
  it('relativa anda, absoluta fica, mista trava só uma parte', () => {
    expect(shiftFormula('=B2*(1+$F$1)', 1, 0)).toBe('=B3*(1+$F$1)');
    expect(shiftFormula('=B2*(1+F1)', 2, 0)).toBe('=B4*(1+F3)');
    expect(shiftFormula('=A$1+$A1', 2, 2)).toBe('=C$1+$A3');
    expect(shiftFormula('=SOMA(A1:B2)', 0, 1)).toBe('=SOMA(B1:C2)');
    expect(shiftFormula('=SE(A1>1;"A1";"x")', 1, 0)).toBe('=SE(A2>1;"A1";"x")'); // dentro de texto não mexe
  });
  it('sair da planilha vira #REF!', () => { expect(shiftFormula('=A1', -1, 0)).toContain('#REF!'); });
  it('lista as referências usadas', () => { expect(refsOf('=SOMA($B$2:B6)+C1')).toEqual(['B2:B6', 'C1']); expect(refsOf('=1+2')).toEqual([]); });
});
