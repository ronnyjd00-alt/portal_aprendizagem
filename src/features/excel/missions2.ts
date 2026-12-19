import { grid, has, n, type Mission } from './missions';
import type { Sheet } from './engine';

const MS = 'https://support.microsoft.com/en-us';
const SRC = {
  countif: `${MS}/office/countif-function-e0de10c6-f885-4e71-abb4-1f464816df34`,
  sumif: `${MS}/excel/functions/sumif-function`,
  sumifs: `${MS}/excel/sumifs-function`,
  vlookup: `${MS}/excel/functions/vlookup-function`,
  iferror: `${MS}/excel/functions/iferror-function`,
};

/** Pedidos da lanchonete: A Pedido, B Produto, C Cidade, D Valor; resposta em D11. */
const pedidos = (rows: [string, string, number | null][], label: string): Sheet =>
  grid([['Pedido', 'Produto', 'Cidade', 'Valor (R$)'], ...rows.map((r, i) => [`#${i + 1}`, r[0], r[1], r[2]]), [null, null, null, null], [label, null, null, null]]);
const rows = (s: Sheet) => [2, 3, 4, 5, 6, 7, 8, 9].map((r) => ({ p: (s['B' + r] ?? '').toLowerCase(), c: (s['C' + r] ?? '').toLowerCase(), v: n(s, 'D' + r) }));
const sum = (xs: (number | null)[]) => xs.reduce<number>((a, v) => a + (v ?? 0), 0);

const P1 = pedidos([['Café', 'Recife', 12], ['Bolo', 'Natal', 18], ['Café', 'Recife', 10], ['Café gelado', 'Recife', 14], ['café', 'Natal', 100], ['Pão', 'Recife', 6], ['Bolo', 'Recife', 100], ['Café', 'Natal', 9]], 'Pedidos de café');
const H1a = pedidos([['Bolo', 'Recife', 20], ['Café', 'Natal', 8], ['Cafe', 'Recife', 8], ['Café', 'Recife', null], ['Café', 'Recife', 30], ['Chá', 'Natal', 5], ['CAFÉ', 'Natal', 9], ['Café gelado', 'Natal', 14]], 'Pedidos de café');
const H1b = pedidos([['Pão', 'Natal', 6], ['Pão', 'Natal', 7], ['Bolo', 'Natal', 9], ['Chá', 'Recife', 5], ['Chá', 'Recife', 4], ['Pão', 'Recife', 6], ['Bolo', 'Recife', 8], ['Chá', 'Natal', 3]], 'Pedidos de café');
const withLabel = (s: Sheet, label: string): Sheet => ({ ...s, A11: label });

const catalogo = (codes: string[], prices: number[], label?: string): Sheet => {
  const s: Sheet = { A1: 'Código', B1: label ?? 'Preço (R$)', D1: 'Código', E1: 'Preço (R$)' };
  codes.forEach((c, i) => { s['D' + (i + 2)] = c; s['E' + (i + 2)] = String(prices[i]); });
  return s;
};
const withCodes = (cat: Sheet, order: string[]): Sheet => { const s = { ...cat }; order.forEach((c, i) => { s['A' + (i + 2)] = c; }); return s; };
const price = (s: Sheet, code: string) => { for (let r = 2; r <= 8; r++) if ((s['D' + r] ?? '').toLowerCase() === code.toLowerCase() && s['D' + r]) return n(s, 'E' + r); return null; };

const CAT = catalogo(['P3', 'P1', 'P5', 'P2', 'P4'], [7.5, 12, 3, 18, 9]);
const W5 = withCodes(CAT, ['P2', 'P5', 'P1', 'P3', 'P4']);
const CAT_B = catalogo(['P4', 'P2', 'P1', 'P5', 'P3'], [11, 4.5, 30, 2, 6]);
const CAT_C = catalogo(['P5', 'P3', 'P2', 'P4', 'P1'], [1, 2, 3, 4, 5]);
const W5h = [withCodes(CAT_B, ['P1', 'P1', 'P3', 'P5', 'P2']), withCodes(CAT_C, ['P4', 'P3', 'P5', 'P1', 'P2'])];
const price1 = (s: Sheet) => [2, 3, 4, 5, 6].map((r) => price(s, s['A' + r])!);

const CAT6 = catalogo(['P3', 'P1', 'P5'], [7.5, 12, 3]);
const W6 = withCodes(CAT6, ['P2', 'P5', 'P1', 'P9', 'P3']);
const W6h = [withCodes(catalogo(['P2', 'P4', 'P1'], [5, 6, 7]), ['P1', 'P3', 'P2', 'P4', 'P5']), withCodes(catalogo(['P9', 'P3'], [10, 20]), ['P3', 'P3', 'P1', 'P2', 'P9'])];
const price6 = (s: Sheet) => [2, 3, 4, 5, 6].map((r) => { const v = price(s, s['A' + r]); return v === null ? 'Sem preço' : v; });

const livros = (rows: [string, string, number][], tarifas: [string, number][]): Sheet => {
  const s: Sheet = { A1: 'Livro', B1: 'Tipo', C1: 'Dias de atraso', D1: 'Multa (R$)', F1: 'Tipo', G1: 'Multa por dia (R$)' };
  rows.forEach((r, i) => { s['A' + (i + 2)] = r[0]; s['B' + (i + 2)] = r[1]; s['C' + (i + 2)] = String(r[2]); });
  tarifas.forEach((t, i) => { s['F' + (i + 2)] = t[0]; s['G' + (i + 2)] = String(t[1]); });
  return s;
};
const tarifa = (s: Sheet, t: string) => { for (let r = 2; r <= 6; r++) if (s['F' + r] && s['F' + r].toLowerCase() === t.toLowerCase()) return n(s, 'G' + r); return null; };
const multa = (s: Sheet) => [2, 3, 4, 5, 6].map((r) => (n(s, 'C' + r) ?? 0) * (tarifa(s, s['B' + r]) ?? 0));
const T7 = livros([['Dom Casmurro', 'Comum', 4], ['Duna', 'Novo', 3], ['Veja', 'Revista', 10], ['Atlas raro', 'Raro', 6], ['Capitu', 'Comum', 0]], [['Revista', 1], ['Comum', 0.5], ['Novo', 2]]);
const T7h = [
  livros([['A', 'Novo', 1], ['B', 'Raro', 9], ['C', 'Comum', 8], ['D', 'Revista', 2], ['E', 'Infantil', 5]], [['Novo', 3], ['Infantil', 0.25], ['Comum', 1], ['Revista', 0.5]]),
  livros([['F', 'comum', 7], ['G', 'Novo', 7], ['H', 'Mapa', 3], ['I', 'Revista', 0], ['J', 'Mapa', 1]], [['Comum', 0.75], ['Novo', 1.5], ['Revista', 2]]),
];

export const MISSIONS2: Mission[] = [
  {
    id: 'w2-1-contar', title: 'Quantos pedidos de café?', concept: 'CONT.SE com critério de texto', sources: [SRC.countif],
    goal: 'Você agora cuida das vendas de uma lanchonete. Em D11, conte quantos pedidos são de "Café". "Café gelado" é outro produto e não entra na conta.',
    sheet: P1, hidden: [withLabel(H1a, 'Pedidos de café'), H1b], target: 'D11', fill: 0,
    expected: (s) => [rows(s).filter((r) => r.p === 'café').length],
    hints: ['Contar linhas que cumprem uma condição é trabalho para CONT.SE (COUNTIF em inglês).', 'CONT.SE recebe dois argumentos: o intervalo onde olhar e o critério. Texto de critério vai entre aspas.', 'Exemplo em outros dados: =CONT.SE(C2:C9;"Natal") conta as linhas em que a cidade é Natal.'],
    example: 'Para contar as linhas com cidade "Natal" em C2:C9: =CONT.SE(C2:C9;"Natal"). Maiúsculas e minúsculas não diferem.',
    diagnose: (f) => has(f, /(CONT\.SE|COUNTIF)\(\$?D/i) ? 'Você olhou a coluna de valores. O produto está na coluna B.' : has(f, /\*/) ? 'Com * no critério, "Café gelado" também entra. Aqui só vale o texto exato.' : has(f, /(SOMA|SUM)\(/i) ? 'SOMA soma números. Para contar quantas linhas cumprem uma condição, use CONT.SE.' : undefined,
  },
  {
    id: 'w2-2-operador', title: 'Pedidos grandes', concept: 'CONT.SE com operador de comparação', sources: [SRC.countif],
    goal: 'Em D11, conte os pedidos de R$ 100 ou mais. Há pedidos de exatamente R$ 100 e, em outros dias, células de valor vazias.',
    sheet: withLabel(P1, 'Pedidos de R$ 100 ou mais'), hidden: [withLabel(H1a, 'Pedidos de R$ 100 ou mais'), withLabel(pedidos([['Bolo', 'Natal', 100], ['Pão', 'Natal', 99.99], ['Café', 'Recife', 250], ['Café', 'Recife', null], ['Chá', 'Recife', 100], ['Pão', 'Natal', 1], ['Bolo', 'Recife', 101], ['Chá', 'Natal', 0]], ''), 'Pedidos de R$ 100 ou mais')], target: 'D11', fill: 0,
    expected: (s) => [rows(s).filter((r) => r.v !== null && r.v >= 100).length],
    hints: ['A condição é uma comparação. No CONT.SE o operador entra dentro das aspas do critério, junto com o número.', 'Para "maior que 50" o critério é ">50". E "50 ou mais"?', 'Exemplo em outros dados: =CONT.SE(D2:D9;"<=20") conta os valores de até 20.'],
    example: '=CONT.SE(D2:D9;"<=20") conta os pedidos de até R$ 20, inclusive os de exatamente 20.',
    diagnose: (f) => has(f, /">100"/) ? 'Com ">" os pedidos de exatamente R$ 100 ficam de fora. "100 ou mais" pede ">=".' : has(f, /[^"]>=?100/) ? 'O operador precisa estar dentro das aspas junto com o número, como ">=100".' : undefined,
  },
  {
    id: 'w2-3-somase', title: 'Quanto vendeu de bolo?', concept: 'SOMASE: o intervalo testado e o intervalo somado', sources: [SRC.sumif],
    goal: 'Em D11, some o valor de todos os pedidos de "Bolo".',
    sheet: withLabel(P1, 'Total de bolo (R$)'), hidden: [withLabel(H1a, 'Total de bolo (R$)'), withLabel(H1b, 'Total de bolo (R$)'), withLabel(pedidos([['Bolo', 'Natal', 5.5], ['bolo', 'Natal', 4.5], ['Bolo de cenoura', 'Recife', 20], ['Bolo', 'Recife', null], ['Pão', 'Recife', 9], ['Bolo', 'Recife', 12], ['Chá', 'Natal', 3], ['Bolo', 'Natal', 0]], ''), 'Total de bolo (R$)')], target: 'D11', fill: 0,
    expected: (s) => [sum(rows(s).filter((r) => r.p === 'bolo').map((r) => r.v))],
    hints: ['Somar só as linhas que cumprem uma condição é trabalho para SOMASE (SUMIF).', 'Ordem dos argumentos do SOMASE: onde testar, o critério, e por último o que somar.', 'Exemplo em outros dados: =SOMASE(C2:C9;"Natal";D2:D9) soma o valor dos pedidos de Natal.'],
    example: '=SOMASE(C2:C9;"Natal";D2:D9): testa a cidade em C, e soma os valores de D onde a cidade é Natal.',
    diagnose: (f) => has(f, /^=?(SOMASE|SUMIF)\(\$?D/i) ? 'No SOMASE o intervalo testado vem primeiro e o intervalo somado vem por último. Parece que a ordem ficou invertida.' : has(f, /"Bolo\*"/i) ? 'O * também pega "Bolo de cenoura". Aqui só vale "Bolo" exato.' : undefined,
  },
  {
    id: 'w2-4-somases', title: 'Café em Recife', concept: 'SOMASES: duas condições ao mesmo tempo', sources: [SRC.sumifs],
    goal: 'Em D11, some o valor dos pedidos de "Café" feitos em "Recife". Só vale quando as duas condições são verdadeiras ao mesmo tempo.',
    sheet: withLabel(P1, 'Café em Recife (R$)'), hidden: [withLabel(H1a, 'Café em Recife (R$)'), withLabel(pedidos([['Café', 'Recife', 3], ['Café', 'Natal', 100], ['café', 'recife', 4], ['Bolo', 'Recife', 50], ['Café gelado', 'Recife', 9], ['Café', 'Recife', null], ['Chá', 'Natal', 1], ['Café', 'Recife', 0.5]], ''), 'Café em Recife (R$)'), withLabel(H1b, 'Café em Recife (R$)')], target: 'D11', fill: 0,
    expected: (s) => [sum(rows(s).filter((r) => r.p === 'café' && r.c === 'recife').map((r) => r.v))],
    hints: ['Duas condições juntas pedem SOMASES (SUMIFS), no plural.', 'No SOMASES o intervalo que soma vem primeiro, depois pares de (intervalo, critério).', 'Exemplo em outros dados: =SOMASES(D2:D9;B2:B9;"Pão";C2:C9;"Natal").'],
    example: '=SOMASES(D2:D9;B2:B9;"Pão";C2:C9;"Natal") soma D onde o produto é Pão E a cidade é Natal.',
    diagnose: (f) => has(f, /^=?(SOMASES|SUMIFS)\(\$?B/i) ? 'No SOMASES o intervalo somado vem primeiro. Aqui a ordem é diferente do SOMASE, e é uma fonte comum de erro.' : has(f, /(SOMASE|SUMIF)\(/i) && !has(f, /(SOMASES|SUMIFS)\(/i) ? 'SOMASE aceita uma condição só. Para duas, use SOMASES.' : undefined,
  },
  {
    id: 'w2-5-procv', title: 'Buscar o preço no catálogo', concept: 'PROCV com correspondência exata e tabela travada', sources: [SRC.vlookup],
    goal: 'À esquerda estão os códigos vendidos; à direita (D:E) está o catálogo de preços. Em B2, traga o preço do código de A2. A fórmula será copiada de B2 até B6, então a tabela do catálogo não pode andar.',
    sheet: W5, hidden: W5h, target: 'B2', fill: 4,
    expected: (s) => price1(s),
    hints: ['PROCV (VLOOKUP) procura um valor na primeira coluna de uma tabela e devolve outra coluna da mesma linha.', 'Argumentos: o que procurar, a tabela, o número da coluna (contando da primeira da tabela) e se a busca é exata. Para busca exata, o último é FALSO.', 'Sem o último argumento o Excel faz busca aproximada, que espera a primeira coluna em ordem. Trave a tabela com $ para copiar.', 'Exemplo em outros dados: =PROCV(A2;$H$2:$J$9;3;FALSO) devolve a 3ª coluna da tabela H2:J9.'],
    example: '=PROCV(A2;$H$2:$J$9;3;FALSO): procura A2 em H, devolve a coluna J, busca exata, tabela travada com $.',
    diagnose: (f) => has(f, /(PROCV|VLOOKUP)\([^;,]+[;,]\$?D\d/i) && !/\$D\$2/.test(f.replace(/\s/g, '')) ? 'A tabela sem $ desce junto ao copiar (D2:E6 vira D3:E7...) e as últimas linhas procuram fora do catálogo. Trave com $D$2:$E$6.' : has(f, /(PROCV|VLOOKUP)\([^;,]+[;,][^;,]+[;,][^;,)]+\)$/i) ? 'Sem o 4º argumento o PROCV faz busca aproximada, e este catálogo não está em ordem. Peça busca exata com FALSO.' : has(f, /(PROCV|VLOOKUP)\([^;,]+[;,][^;,]+[;,]1[;,)]/i) ? 'A coluna 1 é a do próprio código. O preço está na 2ª coluna da tabela.' : undefined,
  },
  {
    id: 'w2-6-erros', title: 'Código que não existe', concept: 'SEERRO para tratar #N/D', sources: [SRC.iferror, SRC.vlookup],
    goal: 'Agora o catálogo está incompleto: alguns códigos vendidos não têm preço cadastrado. Em B2, traga o preço; se o código não existir, mostre o texto "Sem preço" em vez de um erro. Será copiada até B6.',
    sheet: W6, hidden: W6h, target: 'B2', fill: 4,
    expected: (s) => price6(s),
    hints: ['Quando o PROCV não acha o código, ele devolve o erro #N/D. O erro não é a resposta: é um sinal de que a busca falhou.', 'SEERRO (IFERROR) recebe duas coisas: a fórmula que pode dar erro e o que mostrar se der.', 'Exemplo em outros dados: =SEERRO(PROCV(A2;$D$2:$E$4;2;FALSO);"Não achei").'],
    example: '=SEERRO(PROCV(A2;$D$2:$E$4;2;FALSO);"Não achei"): se a busca der erro, aparece o texto.',
    diagnose: (f) => !has(f, /(SEERRO|IFERROR)\(/i) ? 'Sem tratar o erro, os códigos ausentes mostram #N/D. Envolva a busca em SEERRO.' : has(f, /(SEERRO|IFERROR)\([^;,]*[;,]"?Sem pre[cç]o"?\)$/i) && !has(f, /(PROCV|VLOOKUP)\(.*FALSO|0\)/i) ? 'SEERRO esconde o erro, mas o PROCV ainda precisa de busca exata (FALSO) para não devolver um preço aproximado de outro código.' : undefined,
  },
  {
    id: 'w2-7-final', title: 'Multa da biblioteca (desafio final)', concept: 'Combinar busca, tratamento de erro e referência travada em outro cenário', transfer: true, sources: [SRC.vlookup, SRC.iferror],
    goal: 'Outro lugar de trabalho, a mesma habilidade. Uma biblioteca cobra multa por dia de atraso, e o valor por dia depende do tipo do livro (tabela em F:G). Em D2, calcule a multa do primeiro livro: dias de atraso × valor por dia do tipo. Se o tipo não está na tabela, não há cobrança (R$ 0). A fórmula será copiada até D6. Sem dicas de sintaxe aqui: use o que você praticou.',
    sheet: T7, hidden: T7h, target: 'D2', fill: 4,
    expected: (s) => multa(s),
    hints: ['Quebre em duas partes: como descobrir o valor por dia a partir do tipo, e o que fazer quando o tipo não existe.', 'Revise as missões 5 e 6 do Mundo 2: uma busca na tabela e um tratamento de erro.'],
    diagnose: (f) => has(f, /(PROCV|VLOOKUP)\([^;,]+[;,]F\d/i) && !/\$F\$2/.test(f.replace(/\s/g, '')) ? 'A tabela de tarifas sem $ desce ao copiar. Trave o intervalo.' : undefined,
  },
];
