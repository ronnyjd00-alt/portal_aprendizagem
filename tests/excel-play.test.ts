import { describe, expect, it } from 'vitest';
import { evaluateCell, evaluateFormula } from '../src/features/excel/engine';
import { MISSIONS, applyFormula, checkFormula } from '../src/features/excel/missions';
import { MISSIONS2 } from '../src/features/excel/missions2';
import { MISSIONS3 } from '../src/features/excel/missions3';
import { afterDecision, afterFormula, anchorState, critFormula, cycleAnchor, ifFormula, matchedCells, normRange, once, rangeCells, rangeFacts, rangeFormula, setAnchor, tokensOf, classifyRun } from '../src/features/excel/play/compose';
import { PLAY } from '../src/features/excel/play/config';

const all = [...MISSIONS, ...MISSIONS2, ...MISSIONS3];
const m = (id: string) => all.find((x) => x.id === id)!;

describe('seleção de intervalo', () => {
  it('normaliza nos dois sentidos e com uma célula só', () => {
    expect(normRange('B2', 'B6')).toBe('B2:B6');
    expect(normRange('B6', 'B2')).toBe('B2:B6');
    expect(normRange('B3', 'B3')).toBe('B3');
    expect(normRange('C4', null)).toBe('C4');
    expect(normRange('D5', 'B2')).toBe('B2:D5');
    expect(normRange('AA10', 'AB11')).toBe('AA10:AB11');
  });
  it('lista as células de um intervalo', () => {
    expect(rangeCells('B2:C3')).toEqual(['B2', 'C2', 'B3', 'C3']);
    expect(rangeCells('AA1')).toEqual(['AA1']);
  });
  it('fórmula só existe com função e intervalo; a ordem das escolhas não importa', () => {
    expect(rangeFormula(null, 'B2:B6')).toBe('');
    expect(rangeFormula('SOMA', null)).toBe('');
    expect(rangeFormula('SOMA', 'B2:B6')).toBe('=SOMA(B2:B6)');
  });
  it('mesma fórmula, montada ou digitada, passa pelo mesmo motor e dá o mesmo resultado', () => {
    const built = checkFormula(m('x1-total'), rangeFormula('SOMA', normRange('B6', 'B2')));
    const typed = checkFormula(m('x1-total'), '=SOMA(B2:B6)');
    expect(built).toEqual(typed); expect(built.ok).toBe(true);
  });
  it('intervalo curto: o motor dá outro valor e os fatos apontam a linha que ficou de fora', () => {
    const x = m('x1-total'), short = rangeFormula('SOMA', 'B2:B5');
    const r = checkFormula(x, short); expect(r.ok).toBe(false); expect(r.shown).toEqual([445]);
    const f = rangeFacts(x.sheet, 'B2:B5', x.target); expect(f.leftOut).toEqual(['B6']); expect(f.covers).toBe(false);
    const { sheet, cells } = applyFormula(x, x.sheet, short);
    expect(classifyRun(sheet, cells, false)).toBe('outra-pergunta');
  });
  it('texto, vazio e a própria célula do resultado: lidos do motor, sem inventar', () => {
    const x = m('x1-total');
    const f = rangeFacts(x.sheet, 'B1:B7', x.target);
    expect(f.text).toEqual(['B1']); expect(f.empty).toEqual(['B7']); expect(f.covers).toBe(true);
    const r = checkFormula(x, '=SOMA(B1:B7)');
    expect(r.ok).toBe(false); expect(r.message).toMatch(/#REF!|circular/i);
    const { sheet, cells } = applyFormula(x, x.sheet, '=SOMA(B1:B7)');
    expect(classifyRun(sheet, cells, false)).toBe('invalida');
    // texto no intervalo é ignorado pela soma, conforme o motor
    expect(evaluateFormula('=SOMA(B1:B3)', { B1: 'Vendas', B2: '1', B3: '2' })).toEqual({ ok: true, value: 3 });
  });
  it('uma célula só, zero, negativos e decimais', () => {
    expect(evaluateFormula('=SOMA(B2)', { B2: '5' })).toEqual({ ok: true, value: 5 });
    expect(evaluateFormula('=SOMA(B2:B4)', { B2: '0', B3: '-3', B4: '2,5' })).toMatchObject({ ok: true });
    expect(evaluateFormula('=SOMA(B2:B4)', { B2: '0', B3: '-3', B4: '2.5' })).toEqual({ ok: true, value: -0.5 });
    expect(evaluateFormula('=MÉDIA(B2:B4)', {})).toMatchObject({ ok: false });
  });
  it('MÉDIA ignora o dia vazio; SOMA/N daria outra resposta', () => {
    const x = m('x2-media');
    expect(checkFormula(x, '=MÉDIA(B2:B6)').ok).toBe(true);
    const r = checkFormula(x, '=SOMA(B2:B6)/5'); expect(r.ok).toBe(false);
  });
});

describe('SE montado', () => {
  it('monta a fórmula só com tudo preenchido e atualiza as linhas ao trocar > por >=', () => {
    const x = m('x3-se');
    expect(ifFormula('B2', null, '1000', 'Bateu', 'Abaixo')).toBe('');
    const gt = ifFormula('B2', '>', '1000', 'Bateu', 'Abaixo'), ge = ifFormula('B2', '>=', '1000', 'Bateu', 'Abaixo');
    expect(gt).toBe('=SE(B2>1000;"Bateu";"Abaixo")');
    const at = (f: string) => evaluateCell(applyFormula(x, x.sheet, f).sheet, 'C4');
    expect(at(gt)).toEqual({ ok: true, value: 'Abaixo' });
    expect(at(ge)).toEqual({ ok: true, value: 'Bateu' });
    expect(checkFormula(x, gt).ok).toBe(false); expect(checkFormula(x, gt).message).toMatch(/exatamente 1000|">="/);
    expect(checkFormula(x, ge).ok).toBe(true);
  });
  it('limite decimal vira vírgula (regras em português por causa do ;)', () => {
    expect(ifFormula('B2', '>=', '1.5', 'a', 'b')).toBe('=SE(B2>=1,5;"a";"b")');
  });
});

describe('copiar fórmula e travas', () => {
  it('cicla a trava só da referência escolhida', () => {
    expect(cycleAnchor('=B2*(1+F1)', 'F1')).toBe('=B2*(1+$F$1)');
    expect(cycleAnchor('=B2*(1+$F$1)', '$F$1')).toBe('=B2*(1+F$1)');
    expect(cycleAnchor('=B2*(1+F$1)', 'F$1')).toBe('=B2*(1+$F1)');
    expect(cycleAnchor('=B2*(1+$F1)', '$F1')).toBe('=B2*(1+F1)');
    expect(cycleAnchor('=SE(A1="F1";F1;0)', 'F1')).toBe('=SE(A1="F1";$F$1;0)');
    expect(anchorState('$F$1')).toBe(1); expect(setAnchor('f1', 1)).toBe('$F$1');
  });
  it('lista referências fora de texto entre aspas', () => {
    expect(tokensOf('=B2*C2*(1+$F$1)+"A1"')).toEqual(['B2', 'C2', '$F$1']);
  });
  it('só a trava correta passa; copiar nunca registra sem conferir', () => {
    const x = m('x4-absoluta');
    expect(checkFormula(x, '=B2*C2*(1+F1)').ok).toBe(false);
    expect(checkFormula(x, cycleAnchor('=B2*C2*(1+F1)', 'F1')).ok).toBe(true);
    expect(checkFormula(x, '=B2*C2*(1+F$1)').ok).toBe(true); // linha travada também funciona ao copiar para baixo
  });
});

describe('critérios', () => {
  it('CONT.SE e SOMASE montados batem com a digitação', () => {
    expect(critFormula('CONT.SE', 'B2:B9', 'Café', null)).toBe('=CONT.SE($B$2:$B$9;"Café")');
    expect(critFormula('SOMASE', 'B2:B9', 'Bolo', null)).toBe('');
    expect(checkFormula(m('w2-1-contar'), critFormula('CONT.SE', 'B2:B9', 'Café', null)).ok).toBe(true);
    expect(checkFormula(m('w2-3-somase'), critFormula('SOMASE', 'B2:B9', 'Bolo', 'D2:D9')).ok).toBe(true);
    expect(checkFormula(m('w2-3-somase'), critFormula('SOMASE', 'D2:D9', 'Bolo', 'B2:B9')).ok).toBe(false);
  });
  it('sem correspondência: zero legítimo, sem erro', () => {
    const x = m('w2-3-somase');
    expect(matchedCells(x.sheet, 'B2:B9', 'Pizza')).toEqual([]);
    expect(evaluateFormula(critFormula('CONT.SE', 'B2:B9', 'Pizza', null), x.sheet)).toEqual({ ok: true, value: 0 });
  });
  it('critério com operador e linhas exatas', () => {
    const x = m('w2-2-operador');
    expect(matchedCells(x.sheet, 'D2:D9', '>=100').length).toBe(2);
    expect(matchedCells(x.sheet, 'B2:B9', 'Café')).toEqual(['B2', 'B4', 'B6', 'B9']) // o motor ignora maiúsculas: B6 é "café";
  });
});

describe('decisão e conclusão', () => {
  it('w3-6 tem decisão obrigatória; w3-5 tem reflexão opcional; nenhuma outra missão tem decisão', () => {
    const withDecision = all.filter((x) => x.decision);
    expect(withDecision.map((x) => x.id)).toEqual(['w3-5-papelaria', 'w3-6-categorias']);
    expect(m('w3-6-categorias').decision!.required).toBe(true);
    expect(m('w3-5-papelaria').decision!.required).toBeUndefined();
    for (const d of withDecision) {
      expect(d.decision!.options.filter((o) => o.correct).length).toBe(1);
      expect(d.decision!.options.every((o) => o.why.length > 20)).toBe(true);
    }
  });
  it('a resposta da decisão da w3-5 sai dos totais calculados pelas fórmulas corretas', () => {
    const x = m('w3-5-papelaria'), f = '=SE(E2="cancelado";0;C2*(D2-$H$2))';
    const { sheet, cells } = applyFormula(x, x.sheet, f);
    const v = cells.map((c) => { const r = evaluateCell(sheet, c); return r.ok ? Number(r.value) : NaN; });
    expect(v).toEqual([30, 54, 0, 78, 0, 6]);
    expect(Math.max(...v)).toBe(78);
  });
  it('fórmula certa sozinha não registra quando a decisão é obrigatória', () => {
    expect(afterFormula(true, true)).toBe('aguardar-decisao');
    expect(afterFormula(false, true)).toBe('registrar');
    expect(afterFormula(true, false)).toBe('tentar-de-novo');
    expect(afterDecision(false)).toBe('tentar-de-novo');
    expect(afterDecision(true)).toBe('registrar');
  });
  it('o aviso de conclusão sai uma vez só, mesmo com gesto repetido', () => {
    let n = 0; const go = once(() => { n++; });
    expect(go()).toBe(true); expect(go()).toBe(false); expect(go()).toBe(false); expect(n).toBe(1);
  });
});

describe('transferência (variações)', () => {
  it('toda variação tem resposta própria, calculada em base independente', () => {
    for (const [id, c] of Object.entries(PLAY)) {
      if (!c.variant) continue;
      const base = m(id), v = c.variant;
      expect(v.sheet).not.toBe(base.sheet);
      expect(Object.keys(v.sheet)).not.toEqual(Object.keys(base.sheet)); // outra posição das colunas
      const ok = c.kind === 'range' && (id === 'x1-total' ? '=SOMA(C4:C7)' : '=MÉDIA(C2:C7)');
      expect(evaluateCell({ ...v.sheet, [v.target]: ok as string }, v.target)).toEqual({ ok: true, value: v.expected });
    }
  });
  it('a variação não aceita a resposta do exemplo trocada de números', () => {
    const v = PLAY['x1-total'].variant!;
    expect(evaluateCell({ ...v.sheet, [v.target]: '=SOMA(B2:B6)' }, v.target)).not.toEqual({ ok: true, value: v.expected });
  });
});
