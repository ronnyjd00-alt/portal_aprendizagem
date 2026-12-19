import { describe, expect, it } from 'vitest';
import { checkFormula } from '../src/features/excel/missions';
import { MISSIONS3 } from '../src/features/excel/missions3';

const M = (id: string) => MISSIONS3.find((m) => m.id === id)!;
const ok = (id: string, f: string) => checkFormula(M(id), f);

describe('Excel Mundo 3', () => {
  it('reajuste: equivalentes passam, erros comuns são explicados', () => {
    for (const f of ['=B2*(1+$E$2)', '=B2+B2*$E$2', '=B2*$E$2+B2', '=B2*(100%+$E$2)', '=B2*(1+$E$2)*1']) expect(ok('w3-1-reajuste', f).ok, f).toBe(true);
    expect(ok('w3-1-reajuste', '=B2*1+$E$2')).toMatchObject({ ok: false });
    expect(ok('w3-1-reajuste', '=B2*1+$E$2').message).toMatch(/multiplica antes/i);
    expect(ok('w3-1-reajuste', '=B2*(1+E2)').message).toMatch(/\$E\$2/);
    expect(ok('w3-1-reajuste', '=B2*1,08').ok).toBe(false); // número digitado não acompanha E2
    expect(ok('w3-1-reajuste', '=B2*1.08').ok).toBe(false);
  });
  it('margem: SE, SEERRO e parênteses; divisão por zero', () => {
    for (const f of ['=SE(C2=0;0;(C2-B2)/C2)', '=SEERRO((C2-B2)/C2;0)', '=SE(C2>0;(C2-B2)/C2;0)', '=IF(C2=0,0,(C2-B2)/C2)']) expect(ok('w3-2-margem', f).ok, f).toBe(true);
    expect(ok('w3-2-margem', '=(C2-B2)/C2').ok).toBe(false);
    expect(ok('w3-2-margem', '=(C2-B2)/C2').message).toMatch(/DIV\/0|SE ou SEERRO/);
    expect(ok('w3-2-margem', '=SE(C2=0;0;C2-B2/C2)').message).toMatch(/parênteses/i);
  });
  it('faixa: limite inclusivo', () => {
    for (const f of ['=B2*C2*SE(B2>=10;0,9;1)', '=SE(B2>=10;B2*C2*0,9;B2*C2)', '=SE(B2<10;B2*C2;B2*C2*(1-10%))']) expect(ok('w3-3-faixa', f).ok, f).toBe(true);
    const r = ok('w3-3-faixa', '=SE(B2>10;B2*C2*0,9;B2*C2)');
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/exatamente 10|>=/);
  });
  it('desafio final: prejuízo, vazio, taxa travada', () => {
    for (const f of ['=SE(B2*(D2-C2)>0;B2*(D2-C2)*$H$2;0)', '=SE(B2*(D2-C2)<=0;0;B2*(D2-C2)*$H$2)']) expect(ok('w3-4-final', f).ok, f).toBe(true);
    expect(ok('w3-4-final', '=B2*(D2-C2)*$H$2').ok).toBe(false); // comissão negativa
    expect(ok('w3-4-final', '=SE(B2*(D2-C2)>0;B2*(D2-C2)*H2;0)').message).toMatch(/\$H\$2/);
    expect(ok('w3-4-final', '=0,5').ok).toBe(false);
    expect(ok('w3-4-final', 'sem igual').ok).toBe(false);
  });
  it('dados escondidos não coincidem com os visíveis (anti-gabarito)', () => {
    for (const m of MISSIONS3) { expect(m.hidden.length).toBeGreaterThanOrEqual(2); for (const h of m.hidden) expect(JSON.stringify(m.expected(h))).not.toBe(JSON.stringify(m.expected(m.sheet))); }
  });
});
