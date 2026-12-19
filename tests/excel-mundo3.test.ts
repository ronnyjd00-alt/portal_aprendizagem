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

describe('Excel Mundo 3: operação comercial', () => {
  it('papelaria: taxa travada, cancelados, quantidade vazia, taxa zero', () => {
    for (const f of ['=SE(E2="cancelado";0;C2*(D2-$H$2))', '=SE(E2<>"cancelado";C2*(D2-$H$2);0)', '=SE(E2="cancelado";0;C2*D2-C2*$H$2)', '=C2*(D2-$H$2)*(E2<>"cancelado")', '=SE(E2="cancelado";0;C2*(D2-$H$2))*1']) expect(ok('w3-5-papelaria', f).ok, f).toBe(true);
    const bad = ok('w3-5-papelaria', '=SE(E2="cancelado";0;C2*(D2-H2))');
    expect(bad.ok).toBe(false); expect(bad.message).toMatch(/\$H\$2/);
    expect(ok('w3-5-papelaria', '=C2*(D2-$H$2)').message).toMatch(/cancelado/i);
    expect(ok('w3-5-papelaria', '=SE(E2="cancelado";0;C2*(D2-2))').ok).toBe(false); // taxa digitada: falha com taxa 0 / 1,5
    expect(ok('w3-5-papelaria', '=30').ok).toBe(false);
  });
  it('papelaria: fórmula com defeito mostra efeito real e o erro numérico não vira acerto', () => {
    const m = M('w3-5-papelaria');
    expect(m.broken).toBe('=SE(E2="cancelado";0;C2*(D2-H2))');
    expect(ok('w3-5-papelaria', '=1/0').ok).toBe(false);
  });
  it('categorias: SOMASES com intervalos travados; categoria sem venda = 0; decisão consistente', () => {
    for (const f of ['=SOMASES($C$2:$C$9;$B$2:$B$9;F2;$D$2:$D$9;"ativo")', '=SUMIFS($C$2:$C$9,$B$2:$B$9,F2,$D$2:$D$9,"ativo")', '=SOMASES($C$2:$C$9;$D$2:$D$9;"ativo";$B$2:$B$9;F2)']) expect(ok('w3-6-categorias', f).ok, f).toBe(true);
    expect(ok('w3-6-categorias', '=SOMASES(C2:C9;B2:B9;F2;D2:D9;"ativo")').message).toMatch(/\$/);
    expect(ok('w3-6-categorias', '=SOMASE($B$2:$B$9;F2;$C$2:$C$9)').ok).toBe(false); // conta cancelados
    expect(ok('w3-6-categorias', '=SOMASES($C$2:$C$9;$B$2:$B$9;"Caneta";$D$2:$D$9;"ativo")').message).toMatch(/F2/);
    const m = M('w3-6-categorias'); expect(m.expected(m.sheet)).toEqual([48, 74, 0]);
    expect(m.decision!.options.filter((o) => o.correct)).toHaveLength(1);
    expect(m.decision!.options[0].correct).toBe(true); // Caderno 74 > Caneta 48; com cancelados Caneta seria 113
  });
  it('academia (transferência): busca, desconto fixo, código ausente com mensagem; 0 não esconde o problema', () => {
    for (const f of ['=SEERRO(C2*(PROCV(B2;$F$2:$G$6;2;FALSO)-$K$2);"Plano não cadastrado")', '=SE(CONT.SE($F$2:$F$6;B2)=0;"Plano não cadastrado";C2*(PROCV(B2;$F$2:$G$6;2;FALSO)-$K$2))', '=SE(ÉERROS(1);1;SEERRO(C2*(PROCV(B2;$F$2:$G$6;2;0)-$K$2);"Plano não cadastrado"))'].slice(0, 2)) expect(ok('w3-7-academia', f).ok, f).toBe(true);
    const zero = ok('w3-7-academia', '=SEERRO(C2*(PROCV(B2;$F$2:$G$6;2;FALSO)-$K$2);0)');
    expect(zero.ok).toBe(false); expect(zero.message).toMatch(/N\/D|não está no catálogo|não deve nada/i);
    expect(ok('w3-7-academia', '=C2*(PROCV(B2;$F$2:$G$6;2;FALSO)-K2)').ok).toBe(false);
    expect(ok('w3-7-academia', '=C2*(PROCV(B2;$F$2:$G$6;2;FALSO)-$K$2)').ok).toBe(false); // #N/D não é resposta
    expect(M('w3-7-academia').transfer).toBe(true);
  });
  it('taxa em posição diferente entre empresas: fórmula da papelaria não passa na academia', () => {
    expect(checkFormula(M('w3-7-academia'), '=SE(E2="cancelado";0;C2*(D2-$H$2))').ok).toBe(false);
  });
});
