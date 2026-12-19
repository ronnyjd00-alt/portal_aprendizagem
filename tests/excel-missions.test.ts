import { describe, expect, it } from 'vitest';
import { MISSIONS, checkFormula } from '../src/features/excel/missions';

const M = (id: string) => MISSIONS.find((m) => m.id === id)!;
const ok = (id: string, f: string) => checkFormula(M(id), f);

describe('missões do mundo 1 de Excel', () => {
  it('soluções corretas passam, em PT e EN', () => {
    expect(ok('x1-total', '=SOMA(B2:B6)').ok).toBe(true);
    expect(ok('x1-total', '=sum(B2:B6)').ok).toBe(true);
    expect(ok('x1-total', '=SOMA(B2;B3;B4;B5;B6)').ok).toBe(true);
    expect(ok('x2-media', '=MÉDIA(B2:B6)').ok).toBe(true);
    expect(ok('x3-se', '=SE(B2>=1000;"Bateu";"Abaixo")').ok).toBe(true);
    expect(ok('x3-se', '=IF(B2<1000,"Abaixo","Bateu")').ok).toBe(true);
    expect(ok('x4-absoluta', '=B2*C2*(1+$F$1)').ok).toBe(true);
    expect(ok('x4-absoluta', '=B2*C2+B2*C2*$F$1').ok).toBe(true);
    expect(ok('x5-transferencia', '=SE(MÉDIA(B2:D2)>=7;"Aprovado";"Recuperação")').ok).toBe(true);
    expect(ok('x5-transferencia', '=IF((B2+C2+D2)/3>=7,"Aprovado","Recuperação")').ok).toBe(true);
  });
  it('número digitado nunca vale: os dados de teste mudam', () => {
    expect(ok('x1-total', '=655').ok).toBe(false);
    expect(ok('x1-total', '=120+95+150+80+210').ok).toBe(false);
    expect(ok('x1-total', '=120+95+150+80+210').message).toMatch(/não acompanha|não muda|outros valores/i);
  });
  it('erros nunca contam como acerto e explicam a causa', () => {
    const cases: [string, string, RegExp][] = [
      ['x1-total', '=SOMA(B2:B5)', /Em B7 deu/],
      ['x1-total', '=SOMA(B2:B6', /#ERRO!/],
      ['x1-total', 'SOMA(B2:B6)', /Comece com =/],
      ['x2-media', '=SOMA(B2:B6)/5', /fixo|zero/],
      ['x2-media', '=MÉDIA(B2:B7)', /./],
      ['x3-se', '=SE(B2>1000;"Bateu";"Abaixo")', /">="|exatamente 1000/],
      ['x3-se', '=SE(B2>=1000;Bateu;Abaixo)', /#NOME\?/],
      ['x4-absoluta', '=B2*C2*(1+F1)', /F1 sem cifrão/],
      ['x4-absoluta', '=B2*C2*(1+0.1)', /outros valores|não usa/],
      ['x5-transferencia', '=SE(B2>=7;"Aprovado";"Recuperação")', /./],
      ['x5-transferencia', '=SE(MÉDIA(B2:D2)>7;"Aprovado";"Recuperação")', /./],
    ];
    for (const [id, f, re] of cases) { const r = ok(id, f); expect(r.ok, `${id} ${f}`).toBe(false); expect(r.message, `${id} ${f}`).toMatch(re); }
  });
  it('vazio na média: dividir por 5 erra, MÉDIA acerta; borda de 1000 e de 7 testada nos dados escondidos', () => {
    expect(ok('x2-media', '=SOMA(B2:B6)/5').ok).toBe(false);
    expect(ok('x3-se', '=SE(B2>1000;"Bateu";"Abaixo")').ok).toBe(false);
    expect(ok('x5-transferencia', '=SE(MÉDIA(B2:D2)>7;"Aprovado";"Recuperação")').ok).toBe(false);
    expect(ok('x5-transferencia', '=SE(MÉDIA(B2:D2)>=7;"Aprovado";"Recuperação")').ok).toBe(true);
  });
  it('cópia: a mesma fórmula nas 4 linhas; referência relativa à taxa é pega só ao copiar', () => {
    const m = M('x4-absoluta');
    const r = ok('x4-absoluta', '=B2*C2*(1+$F$1)');
    expect(r.cells).toEqual(['D2', 'D3', 'D4', 'D5']);
    expect(r.shown).toEqual(m.expected(m.sheet));
    // só D2 estaria certo sem copiar, mas a verificação copia
    expect(ok('x4-absoluta', '=B2*C2*(1+F1)').ok).toBe(false);
  });
  it('transferência: outro domínio e sem sintaxe nas dicas', () => {
    const m = M('x5-transferencia');
    expect(m.transfer).toBe(true);
    for (const t of [m.goal, ...m.hints]) expect(t).not.toMatch(/=SE|=IF|MÉDIA\(|AVERAGE\(/);
    expect(m.example).toBeUndefined();
    expect(Object.values(m.sheet).join(' ')).not.toMatch(/Vendas|Imposto/);
  });
  it('as bases de teste têm a mesma forma e valores diferentes da visível', () => {
    for (const m of MISSIONS) for (const h of m.hidden) {
      expect(Object.keys(h).sort()).toEqual(expect.arrayContaining(Object.keys(m.sheet).filter((k) => !/^[A-Z]+1$/.test(k) && m.id !== 'x2-media').slice(0, 1)));
      expect(JSON.stringify(h)).not.toBe(JSON.stringify(m.sheet));
    }
  });
});
