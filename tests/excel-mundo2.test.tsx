import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { evaluateFormula, matcher, type Sheet } from '../src/features/excel/engine';
import { MISSIONS, checkFormula } from '../src/features/excel/missions';
import { MISSIONS2 } from '../src/features/excel/missions2';
import { EXCEL_KEY, loadProgress, record, saveProgress } from '../src/features/excel/progress';
import { ExcelLab } from '../src/features/excel';

const v = (f: string, s: Sheet = {}) => { const r = evaluateFormula(f, s); return r.ok ? r.value : r.code; };
const S: Sheet = { A1: 'Café', A2: 'café', A3: 'Café gelado', A4: 'Bolo', A5: '', B1: '10', B2: '20', B3: '30', B4: '40', B5: '50', D1: 'P2', E1: '5', D2: 'P1', E2: '7', D3: 'P3', E3: '9' };
const M = (id: string) => MISSIONS2.find((m) => m.id === id)!;
const ok = (id: string, f: string) => checkFormula(M(id), f);

describe('funções novas do motor', () => {
  it('CONT.SE: texto sem diferenciar maiúsculas, operadores, coringas, vazio', () => {
    expect(v('=CONT.SE(A1:A5;"café")', S)).toBe(2);
    expect(v('=COUNTIF(A1:A5,"Café*")', S)).toBe(3);
    expect(v('=CONT.SE(A1:A5;"Caf?")', S)).toBe(2);
    expect(v('=CONT.SE(A1:A5;"Caf??")', S)).toBe(0);
    expect(v('=CONT.SE(B1:B5;">=30")', S)).toBe(3);
    expect(v('=CONT.SE(B1:B5;">"&B2)', S)).toBe(3);
    expect(v('=CONT.SE(B1:B5;30)', S)).toBe(1);
    expect(v('=CONT.SE(A1:A5;"<>Bolo")', S)).toBe(4); // vazio entra, como no Excel
    expect(v('=CONT.SE(A1:A5;"")', S)).toBe(1);
  });
  it('SOMASE e SOMASES: ordem dos argumentos e tamanhos', () => {
    expect(v('=SOMASE(A1:A5;"Café";B1:B5)', S)).toBe(30);
    expect(v('=SUMIF(B1:B5;">25")', S)).toBe(120);
    expect(v('=SOMASES(B1:B5;A1:A5;"Café*";B1:B5;">=20")', S)).toBe(50);
    expect(v('=SOMASES(B1:B5;A1:A4;"Café")', S)).toBe('#VALOR!');
    expect(v('=SOMASE(B1;"x")', S)).toBe('#VALOR!');
  });
  it('PROCV: exata, não achou, coluna fora, aproximada em ordem', () => {
    expect(v('=PROCV("p3";D1:E3;2;FALSO)', S)).toBe(9);
    expect(v('=VLOOKUP("P9",D1:E3,2,FALSE)', S)).toBe('#N/D');
    expect(v('=PROCV("P1";D1:E3;3;0)', S)).toBe('#REF!');
    expect(v('=PROCV("P1";D1:E3;0;0)', S)).toBe('#VALOR!');
    expect(v('=PROCV(15;F1:G3;2)', { F1: '10', G1: 'a', F2: '20', G2: 'b', F3: '30', G3: 'c' })).toBe('a');
  });
  it('SEERRO captura qualquer erro de fórmula, não só #N/D', () => {
    expect(v('=SEERRO(PROCV("P9";D1:E3;2;FALSO);"nada")', S)).toBe('nada');
    expect(v('=SEERRO(1/0;0)')).toBe(0);
    expect(v('=SEERRO(5;0)')).toBe(5);
    expect(v('=PROCV("P9";D1:E3;2;FALSO)', S)).toBe('#N/D');
  });
  it('critérios: matcher isolado e erros de sintaxe das novas funções', () => {
    expect(matcher('>=5')(5)).toBe(true);
    expect(matcher('a*c')('ABBC')).toBe(true);
    expect(v('=CONT.SE(A1:A2)', S)).toBe('#ERRO!');
    expect(v('=PROCV(1;D1:E3)', S)).toBe('#ERRO!');
  });
});

describe('Mundo 2: soluções, equivalentes e erros comuns', () => {
  it('soluções corretas e equivalentes passam', () => {
    for (const f of ['=CONT.SE(B2:B9;"Café")', '=COUNTIF(B2:B9,"café")', '=CONT.SE($B$2:$B$9;"CAFÉ")']) expect(ok('w2-1-contar', f).ok, f).toBe(true);
    for (const f of ['=CONT.SE(D2:D9;">=100")', '=COUNTIF(D2:D9,">="&100)', '=CONT.SE(D2:D9;">=100,0")']) expect(ok('w2-2-operador', f).ok, f).toBe(true);
    for (const f of ['=SOMASE(B2:B9;"Bolo";D2:D9)', '=SUMIF(B2:B9,"bolo",D2:D9)', '=SOMASES(D2:D9;B2:B9;"Bolo")']) expect(ok('w2-3-somase', f).ok, f).toBe(true);
    for (const f of ['=SOMASES(D2:D9;B2:B9;"Café";C2:C9;"Recife")', '=SUMIFS(D2:D9,C2:C9,"Recife",B2:B9,"Café")']) expect(ok('w2-4-somases', f).ok, f).toBe(true);
    for (const f of ['=PROCV(A2;$D$2:$E$6;2;FALSO)', '=VLOOKUP(A2,$D$2:$E$6,2,0)', '=PROCV(A2;$D$1:$E$6;2;FALSO)']) expect(ok('w2-5-procv', f).ok, f).toBe(true);
    for (const f of ['=SEERRO(PROCV(A2;$D$2:$E$6;2;FALSO);"Sem preço")', '=IFERROR(VLOOKUP(A2,$D$2:$E$6,2,FALSE),"Sem preço")']) expect(ok('w2-6-erros', f).ok, f).toBe(true);
    for (const f of ['=C2*SEERRO(PROCV(B2;$F$2:$G$6;2;FALSO);0)', '=SEERRO(PROCV(B2;$F$2:$G$6;2;FALSO)*C2;0)', '=SEERRO(C2*VLOOKUP(B2,$F$2:$G$6,2,0),0)']) expect(ok('w2-7-final', f).ok, f).toBe(true);
  });
  it('número digitado nunca passa, mesmo coincidindo com o resultado visível', () => {
    const m = M('w2-1-contar');
    const typed = ok('w2-1-contar', '=4');
    expect(typed.ok).toBe(false);
    expect(typed.shown).toEqual([4]); // deu certo nos dados visíveis, errou nos de teste
    expect(typed.message).toMatch(/outros valores/);
    expect(m.hidden.length).toBeGreaterThanOrEqual(2);
    expect(ok('w2-5-procv', '=12').ok).toBe(false);
  });
  it('erros comuns recebem explicação causal', () => {
    const cases: [string, string, RegExp][] = [
      ['w2-1-contar', '=CONT.SE(B2:B9;"Café*")', /Café gelado|\*/],
      ['w2-1-contar', '=SOMA(B2:B9)', /#VALOR!|SOMA soma números|contar/],
      ['w2-2-operador', '=CONT.SE(D2:D9;">100")', /exatamente R\$ 100|>=/],
      ['w2-3-somase', '=SOMASE(D2:D9;"Bolo";B2:B9)', /ordem|invertida/],
      ['w2-3-somase', '=SOMASE(B2:B9;"Bolo*";D2:D9)', /Bolo de cenoura|\*/],
      ['w2-4-somases', '=SOMASES(B2:B9;"Café";D2:D9;C2:C9;"Recife")', /#VALOR!|primeiro/],
      ['w2-4-somases', '=SOMASE(D2:D9;B2:B9;"Café")', /SOMASES|Em D11 deu|duas/],
      ['w2-5-procv', '=PROCV(A2;D2:E6;2;FALSO)', /\$/],
      ['w2-5-procv', '=PROCV(A2;$D$2:$E$6;2)', /aproximada|FALSO|#N\/D|Em B\d deu/],
      ['w2-5-procv', '=PROCV(A2;$D$2:$E$6;1;FALSO)', /coluna|Em B2 deu/],
      ['w2-6-erros', '=PROCV(A2;$D$2:$E$6;2;FALSO)', /#N\/D[\s\S]*SEERRO/],
      ['w2-6-erros', '=SEERRO(PROCV(A2;$D$2:$E$6;2;FALSO);"Sem preco")', /./],
      ['w2-7-final', '=C2*PROCV(B2;$F$2:$G$6;2;FALSO)', /#N\/D/],
      ['w2-7-final', '=SEERRO(C2*PROCV(B2;F2:G6;2;FALSO);0)', /\$|Em D\d deu/],
    ];
    for (const [id, f, re] of cases) { const r = ok(id, f); expect(r.ok, `${id} ${f}`).toBe(false); expect(r.message, `${id} ${f}`).toMatch(re); }
  });
  it('transferência: sem sintaxe nas dicas, outro domínio, e erros nunca contam como acerto', () => {
    const m = M('w2-7-final');
    expect(m.transfer).toBe(true);
    for (const t of [m.goal, ...m.hints]) expect(t).not.toMatch(/=[A-ZÀ-Ý]+\(|PROCV\(|SEERRO\(/);
    expect(m.example).toBeUndefined();
    expect(ok('w2-7-final', '=PROCV(').ok).toBe(false);
    expect(ok('w2-7-final', 'C2*2').message).toMatch(/Comece com =/);
  });
  it('cada missão tem fonte oficial da Microsoft e dados de teste diferentes', () => {
    for (const m of MISSIONS2) {
      expect(m.sources?.length).toBeGreaterThan(0);
      for (const u of m.sources!) expect(u).toMatch(/^https:\/\/support\.microsoft\.com\//);
      for (const h of m.hidden) expect(JSON.stringify(h)).not.toBe(JSON.stringify(m.sheet));
    }
    expect(new Set([...MISSIONS, ...MISSIONS2].map((m) => m.id)).size).toBe(MISSIONS.length + MISSIONS2.length);
  });
});

describe('progresso preservado', () => {
  const mem = (init?: string) => { const m = new Map<string, string>(init ? [[EXCEL_KEY, init]] : []); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, x: string) => void m.set(k, x), m }; };
  it('progresso do Mundo 1 salvo antes continua igual e o Mundo 2 entra ao lado', () => {
    const old = JSON.stringify({ 'x1-total': 'independente', 'x2-media': 'assistida', 'x3-se': 'independente' });
    const s = mem(old);
    let p = loadProgress(s);
    expect(p).toEqual({ 'x1-total': 'independente', 'x2-media': 'assistida', 'x3-se': 'independente' });
    p = record(p, 'w2-1-contar', 'independente');
    saveProgress(p, s);
    expect(loadProgress(s)).toEqual({ 'x1-total': 'independente', 'x2-media': 'assistida', 'x3-se': 'independente', 'w2-1-contar': 'independente' });
    expect(EXCEL_KEY).toBe('portal.excel.mundo1.v1');
    expect(s.m.get(EXCEL_KEY)).not.toMatch(/CONT\.SE|=/);
  });
  it('o resumo da trilha continua contando só as 5 missões do Mundo 1', () => {
    expect(MISSIONS.map((m) => m.id)).toEqual(['x1-total', 'x2-media', 'x3-se', 'x4-absoluta', 'x5-transferencia']);
  });
});

describe('navegação', () => {
  it('Mundo 1 é a tela inicial, Mundo 2 aparece bloqueado com o motivo e a contagem', () => {
    const html = renderToString(<ExcelLab />).replace(/<!-- -->/g, '');
    expect(html).toContain('Mundo 1 · Fórmulas básicas');
    expect(html).toContain('Mundo 2 · Contar, somar e buscar');
    expect(html).toContain('conclua a missão 3 do Mundo 1');
    expect(html).toContain('0 de 5 missões do Mundo 1');
    expect(html).toContain('Total da semana');
  });
});
