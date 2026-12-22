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

/** Pedidos da papelaria: A Pedido, B Categoria, C Qtd, D Preço, E Status, F Total (alvo); desconto por unidade em H2. */
const pap = (rows: [string, number | null, number, string][], desc: number): Sheet => {
  const s: Sheet = { A1: 'Pedido', B1: 'Categoria', C1: 'Qtd', D1: 'Preço (R$)', E1: 'Status', F1: 'Total (R$)', H1: 'Desconto por unidade (R$)', H2: String(desc) };
  rows.forEach((r, i) => { const k = i + 2; s['A' + k] = `#${i + 1}`; s['B' + k] = r[0]; if (r[1] !== null) s['C' + k] = String(r[1]); s['D' + k] = String(r[2]); s['E' + k] = r[3]; });
  return s;
};
const papTotal = (s: Sheet) => [2, 3, 4, 5, 6, 7].map((r) => ((s['E' + r] ?? '').toLowerCase() === 'cancelado' ? 0 : num(s, 'C' + r) * (num(s, 'D' + r) - num(s, 'H2'))));
/** Totais por categoria: A Pedido, B Categoria, C Total, D Situação; categorias a somar em F2:F4, resultado em G2:G4. */
const cats = (rows: [string, number | null, string][], list: string[]): Sheet => {
  const s: Sheet = { A1: 'Pedido', B1: 'Categoria', C1: 'Total (R$)', D1: 'Situação', F1: 'Categoria', G1: 'Total ativo (R$)' };
  rows.forEach((r, i) => { const k = i + 2; s['A' + k] = `#${i + 1}`; s['B' + k] = r[0]; if (r[1] !== null) s['C' + k] = String(r[1]); s['D' + k] = r[2]; });
  list.forEach((c, i) => { s['F' + (i + 2)] = c; });
  return s;
};
const catTotal = (s: Sheet) => [2, 3, 4].map((r) => [2, 3, 4, 5, 6, 7, 8, 9].filter((k) => (s['B' + k] ?? '').toLowerCase() === (s['F' + r] ?? '').toLowerCase() && (s['D' + k] ?? '').toLowerCase() === 'ativo').reduce((a, k) => a + num(s, 'C' + k), 0));
/** Academia: A Aluno, B Plano (código), C Meses, D Valor (alvo); catálogo em F:G; desconto por mês em K2. */
const acad = (rows: [string, string, number][], plans: [string, number][], desc: number): Sheet => {
  const s: Sheet = { A1: 'Aluno', B1: 'Plano', C1: 'Meses', D1: 'Valor a pagar (R$)', F1: 'Código', G1: 'Mensal (R$)', K1: 'Desconto por mês (R$)', K2: String(desc) };
  rows.forEach((r, i) => { const k = i + 2; s['A' + k] = r[0]; s['B' + k] = r[1]; s['C' + k] = String(r[2]); });
  plans.forEach((p, i) => { s['F' + (i + 2)] = p[0]; s['G' + (i + 2)] = String(p[1]); });
  return s;
};
const acadValue = (s: Sheet) => [2, 3, 4, 5, 6].map((r) => { for (let k = 2; k <= 6; k++) if (s['F' + k] && s['F' + k].toLowerCase() === (s['B' + r] ?? '').toLowerCase()) return num(s, 'C' + r) * (num(s, 'G' + k) - num(s, 'K2')); return 'Plano não cadastrado'; });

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
  {
    id: 'w3-5-papelaria', title: 'Papelaria: a taxa que fugiu', concept: 'Referência travada ao copiar, com cancelamentos e quantidade vazia', sources: [SRC.iff, SRC.prec],
    goal: 'A papelaria dá um desconto fixo por unidade (célula H2). Em F2 o total do pedido é: quantidade × (preço − desconto), e pedido "cancelado" vale 0. Alguém copiou a fórmula da coluna F e o resultado ficou errado a partir da segunda linha (veja o quadro "Fórmula atual"). Escreva a versão correta em F2; ela será copiada até F7.',
    sheet: pap([['Caneta', 10, 5, 'ok'], ['Caderno', 3, 20, 'ok'], ['Caneta', 4, 5, 'cancelado'], ['Mochila', 1, 80, 'ok'], ['Caderno', null, 20, 'ok'], ['Régua', 6, 3, 'ok']], 2),
    hidden: [pap([['Lápis', 5, 2, 'Cancelado'], ['Cola', 0, 6, 'ok'], ['Lápis', 12, 2.5, 'ok'], ['Pasta', 2, 10, 'ok'], ['Cola', null, 6, 'cancelado'], ['Pasta', 7, 10, 'ok']], 0), pap([['A', 3, 4, 'ok'], ['B', 1, 1.5, 'ok'], ['C', 9, 20, 'cancelado'], ['D', 2, 100, 'ok'], ['E', 5, 3, 'ok'], ['F', 8, 1.5, 'ok']], 1.5)],
    target: 'F2', fill: 5, broken: '=SE(E2="cancelado";0;C2*(D2-H2))',
    expected: papTotal,
    hints: ['Olhe o quadro "Fórmula atual": na segunda linha a conta usa H3, que está vazia. Ao copiar para baixo, toda referência comum desce junto.', 'Qual célula deve ficar parada quando a fórmula é copiada? Trave só essa com $.', 'O pedido cancelado precisa dar 0 mesmo com quantidade e preço preenchidos.'],
    example: 'Se o desconto estivesse em E1 e o preço em B2: =B2-$E$1. O $ trava E1; B2 desce normalmente.',
    diagnose: (f) => has(f, /H\d/i) && !has(f, /\$H\$2/i) ? 'H2 sem cifrão vira H3, H4… ao copiar; essas células estão vazias, então o desconto some depois da primeira linha. Trave com $H$2.' : !has(f, /(SE|IF)\(/i) ? 'Sem decidir pelo status, o pedido cancelado entra na soma. Use SE para devolver 0 quando o status é "cancelado".' : undefined,
    decision: { question: 'Com os totais corretos na coluna F, qual pedido ativo rendeu mais para a papelaria?', options: [
      { text: 'A Mochila (#4): R$ 78 com uma só unidade', correct: true, why: 'Certo: 1 × (80 − 2) = 78, o maior total entre os pedidos ativos.' },
      { text: 'A Caneta (#1): é o pedido com mais unidades (10)', why: 'Muitas unidades não garantem o maior total: 10 × (5 − 2) = 30, bem abaixo da Mochila.' },
      { text: 'A Caneta cancelada (#3): 4 × (5 − 2) = 12 conta como venda', why: 'Pedido cancelado vale 0 na coluna F, então não rendeu nada à loja.' },
    ] },
  },
  {
    id: 'w3-6-categorias', title: 'Papelaria: qual categoria vale mais?', concept: 'SOMASES por categoria e situação, com categoria sem vendas', sources: [SRC.iff, SRC.prec],
    goal: 'Os totais dos pedidos já estão na coluna C. Em G2, some o total das vendas ATIVAS (coluna D = "ativo") da categoria escrita em F2. A fórmula será copiada até G4, uma categoria por linha. Depois você decide qual categoria renovar. Uma categoria pode não ter nenhuma venda: isso é zero, não erro.',
    sheet: cats([['Caneta', 30, 'ativo'], ['Caderno', 54, 'ativo'], ['Caneta', 40, 'cancelado'], ['Caderno', 20, 'ativo'], ['Caneta', 18, 'ativo'], ['Mochila', 78, 'ativo'], ['Caderno', null, 'ativo'], ['Caneta', 25, 'cancelado']], ['Caneta', 'Caderno', 'Grampeador']),
    hidden: [cats([['Cola', 5, 'ativo'], ['Cola', 7, 'ativo'], ['Pasta', 9, 'cancelado'], ['Régua', 0, 'ativo'], ['Pasta', 3, 'ativo'], ['Cola', null, 'ativo'], ['Régua', 4, 'cancelado'], ['Pasta', 1, 'ATIVO']], ['Pasta', 'Régua', 'Cola']), cats([['X', 10, 'cancelado'], ['Y', 1, 'ativo'], ['X', 2, 'ativo'], ['Y', 3, 'ativo'], ['Z', 8, 'cancelado'], ['X', 4, 'ativo'], ['Y', 6, 'cancelado'], ['Z', 0, 'ativo']], ['Z', 'Y', 'W'])],
    target: 'G2', fill: 2, expected: catTotal,
    hints: ['Duas condições ao mesmo tempo: a categoria é a da linha E a situação é "ativo". Que função soma com mais de um critério?', 'A categoria vem de uma célula (F2), não de um texto digitado: use a referência.', 'Os intervalos de C, B e D não podem descer ao copiar; a categoria (F2) deve descer.'],
    example: 'Em outro caso: =SOMASES($C$2:$C$9;$B$2:$B$9;F2;$D$2:$D$9;"ativo") soma C onde B é a categoria de F2 e D é "ativo".',
    diagnose: (f) => has(f, /(SOMASES|SUMIFS)\(C\d/i) ? 'Os intervalos sem $ descem ao copiar (C2:C9 vira C3:C10…). Trave os intervalos e deixe só a categoria (F2) mudar.' : has(f, /"(Caneta|Caderno|Grampeador)"/i) ? 'O nome da categoria está digitado na fórmula, então todas as linhas somariam a mesma categoria. Use a célula F2.' : has(f, /(SOMASE|SUMIF)\(/i) && !has(f, /(SOMASES|SUMIFS)\(/i) ? 'SOMASE aceita uma condição só. Aqui são duas: categoria e situação.' : undefined,
    decision: { required: true, question: 'Com os totais ativos na tela, qual categoria deve ter o estoque renovado primeiro?', options: [
      { text: 'Caderno: maior total entre as vendas realmente ativas', correct: true, why: 'Certo. Caderno soma 74 e Caneta 48. A célula vazia de Caderno vale 0 e não muda nada.' },
      { text: 'Caneta: tem mais linhas e, somando tudo, passa de 100', why: 'Isso só acontece se os pedidos cancelados entrarem na soma (48 + 65 = 113). Pedido cancelado não é venda.' },
      { text: 'Grampeador: o total 0 indica que a fórmula deu erro', why: 'Zero aqui é legítimo: não há nenhuma venda dessa categoria. Erro apareceria como #VALOR! ou #N/D, não como 0.' },
    ] },
  },
  {
    id: 'w3-7-academia', title: 'Transferência: mensalidades da academia', concept: 'Combinar busca, desconto fixo travado e mensagem para código ausente num cenário novo', transfer: true, sources: [SRC.iff, SRC.iferror],
    goal: 'Outra empresa, outras colunas. Uma academia cobra: Meses × (Mensal do plano − desconto por mês). O valor mensal vem do catálogo em F:G pelo código da coluna B; o desconto por mês está em K2. Se o código do plano não existe no catálogo, mostre o texto "Plano não cadastrado" (e não um valor). Em D2, escreva a fórmula; será copiada até D6. Sem dicas de sintaxe.',
    sheet: acad([['Ana', 'P2', 3], ['Beto', 'P9', 2], ['Caio', 'P1', 0], ['Duda', 'p3', 6], ['Eli', 'P2', 1]], [['P1', 80], ['P2', 120], ['P3', 200]], 10),
    hidden: [acad([['A', 'X1', 2], ['B', 'X2', 4], ['C', 'X3', 1], ['D', 'X4', 5], ['E', 'X1', 0]], [['X1', 50], ['X2', 75], ['X3', 100]], 0), acad([['F', 'Z', 3], ['G', 'Y', 3], ['H', 'Z', 2], ['I', 'Q', 1], ['J', 'Y', 12]], [['Y', 60], ['Z', 90]], 15)],
    target: 'D2', fill: 4, expected: acadValue,
    hints: ['Quebre em duas partes: descobrir o valor mensal pelo código, e decidir o que mostrar quando o código não existe.', 'Revise as missões 5 e 6 do Mundo 2 e a missão 5 deste mundo.'],
    diagnose: (f) => has(f, /(SEERRO|IFERROR)\([^"]*;0\)$/i) || has(f, /(SEERRO|IFERROR)\(.*[;,](0|"")\)$/i) ? 'Mostrar 0 (ou vazio) para um código inexistente parece que o aluno não deve nada. O erro #N/D significa "este código não está no catálogo": diga isso com o texto pedido.' : has(f, /(PROCV|VLOOKUP)\(/i) && !has(f, /\$K\$2/i) && has(f, /K\d/i) ? 'O desconto em K2 sem $ desce ao copiar e fica vazio. Trave com $K$2.' : has(f, /(PROCV|VLOOKUP)\([^;,]+[;,]F\d/i) && !has(f, /\$F\$2/i) ? 'O catálogo sem $ desce ao copiar. Trave o intervalo.' : undefined,
  },
];
