import { grid, has, n, col, type Mission } from './missions';
import type { Sheet } from './engine';

const MS = 'https://support.microsoft.com/en-us';
const SRC = {
  prec: `${MS}/office/calculation-operators-and-precedence-in-excel-48be406d-4975-4d31-b2b8-7af9e0e2878a`,
  iff: `${MS}/office/if-function-69aed7c9-4e8a-4755-a9bc-aa8bbff73be2`,
  iferror: `${MS}/excel/functions/iferror-function`,
};
const num = (s: Sheet, ref: string) => n(s, ref) ?? 0;

/** Mundo 3: contas do dia a dia (porcentagem, divisão por zero, condição, planilha de negócio). */
const reajuste = (p: number[], r: number): Sheet => grid([['Produto', 'Preço (R$)', 'Preço novo', null, 'Reajuste'], ['Café', p[0], null, null, r], ['Bolo', p[1]], ['Pão', p[2]], ['Suco', p[3]]]);
const margem = (c: number[], v: number[]): Sheet => grid([['Produto', 'Custo (R$)', 'Venda (R$)', 'Margem'], ['Café', c[0], v[0]], ['Bolo', c[1], v[1]], ['Pão', c[2], v[2]], ['Suco', c[3], v[3]]]);
const pedidoS = (q: number[], p: number[]): Sheet => grid([['Item', 'Qtd', 'Preço (R$)', 'Total do pedido'], ['Caneta', q[0], p[0]], ['Caderno', q[1], p[1]], ['Mochila', q[2], p[2]], ['Régua', q[3], p[3]]]);
const loja = (rows: [number | null, number, number][], taxa: number): Sheet => grid([['Item', 'Qtd', 'Custo (R$)', 'Preço (R$)', 'Comissão', null, null, 'Taxa'],
  ...rows.map((r, i) => [`Item ${i + 1}`, r[0], r[1], r[2], null, null, null, i === 0 ? taxa : null])]);

export const MISSIONS3: Mission[] = [
  {
    id: 'w3-1-reajuste', title: 'Reajuste de preço', concept: 'Porcentagem e ordem das operações (parênteses)', sources: [SRC.prec],
    goal: 'Em C2, calcule o preço novo do café: o preço atual mais o reajuste que está em E2 (0,08 significa 8%). A fórmula será copiada até C5 e o reajuste vale para todos os produtos.',
    sheet: reajuste([10, 8, 4.5, 12], 0.08), hidden: [reajuste([100, 0, 1.5, 33], 0.5), reajuste([7, 7, 7, 7], 0)], target: 'C2', fill: 3,
    expected: (s) => col(s, 'B', 2, 5).map((p) => (p ?? 0) * (1 + num(s, 'E2'))),
    hints: ['Aumentar em 8% é o mesmo que multiplicar o preço por 1,08: o preço inteiro (1) mais a parte do reajuste.', 'O Excel faz multiplicação antes da soma. Se precisar somar primeiro, use parênteses.', 'A célula do reajuste não pode andar quando a fórmula é copiada: trave-a com $.'],
    example: 'Em outro caso: preço em B2 e desconto de 5% em E1 (0,05) → =B2*(1-$E$1). O parêntese faz a subtração acontecer antes.',
    diagnose: (f) => has(f, /B2\*1[+]\$?E\$?2/i) ? 'O Excel multiplica antes de somar: B2*1+E2 soma o reajuste inteiro ao preço (R$ 0,08), não 8% dele. Use parênteses: B2*(1+E2).' : !has(f, /\$F\$2/) && has(f, /E2/) ? 'O E2 desce junto ao copiar (F3, F4…) e fica vazio. Trave com $E$2.' : undefined,
  },
  {
    id: 'w3-2-margem', title: 'Margem sem erro de divisão', concept: 'Divisão por zero: SE ou SEERRO', sources: [SRC.iff, SRC.iferror],
    goal: 'Em D2, calcule a margem = (Venda − Custo) ÷ Venda. Se a venda for 0 (produto que não saiu), mostre 0 em vez do erro #DIV/0!. Será copiada até D5.',
    sheet: margem([6, 5, 2, 4], [10, 0, 5, 8]), hidden: [margem([1, 2, 3, 4], [0, 4, 6, 0]), margem([5, 5, 5, 5], [10, 20, 5, 0])], target: 'D2', fill: 3,
    expected: (s) => [0, 1, 2, 3].map((i) => { const v = num(s, 'C' + (i + 2)); return v === 0 ? 0 : (v - num(s, 'B' + (i + 2))) / v; }),
    hints: ['Dividir por zero é uma conta impossível: o Excel responde #DIV/0!. O erro avisa que a conta não faz sentido naquela linha.', 'Duas saídas: testar antes com SE (venda igual a zero?) ou envolver a conta em SEERRO.', 'Não esqueça os parênteses em (Venda − Custo): a divisão ocorre antes da subtração.'],
    example: 'Em outro caso: média = total ÷ dias, com dias em B1 que pode ser 0 → =SE(B1=0;0;A1/B1) ou =SEERRO(A1/B1;0).',
    diagnose: (f) => has(f, /C2-B2\/C2/i) ? 'Sem parênteses, B2/C2 é calculado primeiro e só depois subtraído de C2. Use (C2-B2)/C2.' : !has(f, /(SE|IF|SEERRO|IFERROR)\(/i) ? 'Sem tratar o caso da venda zero, a linha mostra #DIV/0!. Use SE ou SEERRO.' : undefined,
  },
  {
    id: 'w3-3-faixa', title: 'Desconto por quantidade', concept: 'SE com limite inclusivo (>=) dentro de uma conta', sources: [SRC.iff],
    goal: 'Em D2, calcule o total do pedido = Qtd × Preço. Pedidos de 10 unidades ou mais ganham 10% de desconto. Atenção ao pedido de exatamente 10. Será copiada até D5.',
    sheet: pedidoS([12, 10, 3, 9], [2, 15, 80, 4]), hidden: [pedidoS([10, 9, 11, 1], [1, 1, 100, 7]), pedidoS([0, 25, 10, 5], [3, 0.5, 9.99, 12])], target: 'D2', fill: 3,
    expected: (s) => [2, 3, 4, 5].map((r) => num(s, 'B' + r) * num(s, 'C' + r) * (num(s, 'B' + r) >= 10 ? 0.9 : 1)),
    hints: ['A decisão (tem desconto ou não) é um SE; a conta (qtd × preço) vem antes ou depois dele.', '"10 unidades ou mais" inclui o 10: o operador é >= e não >.', 'Você pode usar SE(condição; valor com desconto; valor cheio).'],
    example: 'Em outro caso: frete grátis para compras de 100 ou mais → =SE(A1>=100;0;15).',
    diagnose: (f) => has(f, /B\d>10[^=]/) ? 'Com > 10, o pedido de exatamente 10 fica sem desconto. "10 ou mais" pede >=.' : undefined,
  },
  {
    id: 'w3-4-final', title: 'Comissão da loja (desafio final)', concept: 'Combinar SE, porcentagem, referência travada e células vazias numa planilha de negócio', transfer: true, sources: [SRC.iff, SRC.prec],
    goal: 'Uma loja de roupas paga comissão sobre o lucro de cada item: lucro = Qtd × (Preço − Custo); comissão = lucro × a taxa que está em H2. Item sem lucro (prejuízo, ou quantidade em branco) tem comissão 0. Em E2, calcule a comissão do primeiro item; será copiada até E6. Sem dicas de sintaxe aqui.',
    sheet: loja([[10, 20, 30], [5, 40, 35], [null, 10, 25], [3, 8, 8], [8, 12, 15]], 0.05), hidden: [loja([[1, 1, 2], [0, 5, 9], [20, 10, 9], [4, 4, 10], [null, 1, 1]], 0.1), loja([[7, 3, 4], [2, 50, 60], [9, 9, 9], [6, 2, 12], [1, 100, 150]], 0.5)], target: 'E2', fill: 4,
    expected: (s) => [2, 3, 4, 5, 6].map((r) => { const l = num(s, 'B' + r) * (num(s, 'D' + r) - num(s, 'C' + r)); return l > 0 ? l * num(s, 'H2') : 0; }),
    hints: ['Quebre em duas partes: calcular o lucro da linha e decidir se há comissão.', 'Revise as missões 1 e 3 do Mundo 3: porcentagem com célula travada e um SE.'],
    diagnose: (f) => has(f, /H\d/i) && !has(f, /\$H\$2/) ? 'A taxa sem $ desce ao copiar. Trave com $H$2.' : !has(f, /(SE|IF)\(/i) ? 'Item com prejuízo daria comissão negativa. Decida com SE quando o lucro não é positivo.' : undefined,
  },
];
