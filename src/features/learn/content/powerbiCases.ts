import type { Activity, PhaseDef, Table } from '../types';
import { choice } from './h';

export type Venda = [produto: string, regiao: string, valor: number];
export const VENDAS: Venda[] = [['Café', 'Sul', 400], ['Café', 'Norte', 100], ['Café', 'Leste', 100], ['Chá', 'Sul', 100], ['Chá', 'Norte', 500], ['Chá', 'Leste', 200], ['Bolo', 'Sul', 100], ['Bolo', 'Norte', 200], ['Bolo', 'Leste', 300]];
const REGIOES = ['Sul', 'Norte', 'Leste'];
const brl = (n: number) => `R$ ${n.toLocaleString('pt-BR')}`;
const pct = (n: number) => `${(Math.round(n * 1000) / 10).toString().replace('.', ',')}%`;

/** Soma por região, respeitando (ou não) um filtro de produto. Tudo calculado a partir das linhas. */
export function totals(rows: Venda[], produto?: string) {
  const by = Object.fromEntries(REGIOES.map((r) => [r, 0])) as Record<string, number>;
  for (const [p, r, v] of rows) if (!produto || p === produto) by[r] += v;
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  const leader = REGIOES.reduce((a, b) => (by[b] > by[a] ? b : a));
  return { by, total, leader, share: (r: string) => (total ? by[r] / total : 0) };
}
const tableOf = (rows: Venda[], name: string): Table => ({ name, columns: ['Produto', 'Região', 'Valor (R$)'], rows });
const barOf = (t: ReturnType<typeof totals>, title: string) => ({ type: 'bar' as const, title, data: REGIOES.map((r): [string, number] => [r, t.by[r]]) });

/** O produto filtrado: o mais vendido no total (muda se os dados mudarem). */
export function decisionActivities(rows: Venda[], produto = 'Café'): Activity[] {
  const all = totals(rows), f = totals(rows, produto);
  const fLeader = f.leader, allLeader = all.leader;
  const stale = f.by[fLeader] / all.total; // erro clássico: valor do filtro dividido pelo total sem filtro
  const a: Activity = { kind: 'dashboard', id: 'bi-9-a', concept: 'bi.filtro', prompt: `Painel sem filtro. Qual região tem o maior faturamento, e com que participação no total de ${brl(all.total)}?`,
    table: [tableOf(rows, 'Vendas')], chart: barOf(all, 'Faturamento por região (sem filtro)'),
    options: shuffleOptions([
      { text: `${allLeader}, com ${pct(all.share(allLeader))} do total`, correct: true, why: `${allLeader} soma ${brl(all.by[allLeader])} de ${brl(all.total)}. É a soma de todos os produtos.` },
      { text: `${fLeader}, com ${pct(f.share(fLeader))} do total`, why: `Esse número vem do filtro de ${produto}: não é o painel sem filtro.` },
      { text: `${REGIOES.find((r) => r !== allLeader && r !== fLeader) ?? REGIOES[2]}, por ter o menor valor`, why: 'O maior faturamento é o que lidera, não o menor.' },
    ].filter((o, i, arr) => arr.findIndex((x) => x.text === o.text) === i), 1) };
  const b: Activity = { kind: 'dashboard', id: 'bi-9-b', concept: 'bi.filtro', prompt: `Agora a segmentação Produto = ${produto} está ligada. O cartão "% do total" respeita o filtro (o total também passa a ser só de ${produto}). O que o painel mostra para a região líder?`,
    table: [tableOf(rows.filter((r) => r[0] === produto), `Vendas (filtro: ${produto})`)], chart: barOf(f, `Faturamento por região (Produto = ${produto})`),
    options: shuffleOptions([
      { text: `${fLeader}, com ${pct(f.share(fLeader))} (${brl(f.by[fLeader])} de ${brl(f.total)})`, correct: true, why: `O denominador mudou junto com o filtro: o total agora é ${brl(f.total)}, só de ${produto}.` },
      { text: `${fLeader}, com ${pct(stale)} (${brl(f.by[fLeader])} de ${brl(all.total)})`, why: `Esse cálculo usa o total SEM filtro (${brl(all.total)}) como denominador. O cartão do enunciado respeita o filtro, então o total é ${brl(f.total)}.` },
      { text: `${allLeader}, com ${pct(all.share(allLeader))}, igual ao painel sem filtro`, why: 'O filtro mudou a conta: os números não podem ser os mesmos do painel sem filtro.' },
    ].filter((o, i, arr) => arr.findIndex((x) => x.text === o.text) === i), 2) };
  const c = choice('bi-9-c', 'bi.visual', 'Para comparar quanto cada região representa do total, qual visual evita o erro de comparar totais diferentes?', [
    ['Barras ordenadas, com o total do contexto escrito no título', 'Barras permitem comparar valores lado a lado, e o total no título deixa claro qual denominador está valendo.', true],
    ['Mapa de calor sem legenda', 'Sem legenda e sem total, ninguém sabe a que contexto o número se refere.'],
    ['Cartão único com a maior porcentagem', 'Um número isolado esconde qual filtro e qual denominador estão valendo.'],
  ]);
  const d: Activity = { kind: 'dashboard', id: 'bi-9-d', concept: 'bi.decisao', prompt: 'A diretoria vai ler o painel filtrado e decidir onde investir. Qual afirmação é segura?',
    options: shuffleOptions([
      { text: `${fLeader} lidera só nas vendas de ${produto}; no total geral, ${allLeader === fLeader ? 'ela também lidera, mas com outra participação' : `${allLeader} lidera`}. Participações de contextos com totais diferentes não se comparam.`, correct: true, why: 'Conclusão limitada ao contexto filtrado, com o aviso de que o denominador mudou.' },
      { text: `${fLeader} é a região mais forte da empresa, porque aparece com ${pct(f.share(fLeader))} no painel.`, why: `Esse percentual só vale dentro de ${produto}. Generalizar para a empresa inteira é a conclusão incorreta que o filtro induz.` },
      { text: `Como ${pct(f.share(fLeader))} é maior que ${pct(all.share(allLeader))}, ${fLeader} cresceu.`, why: 'Os dois percentuais têm denominadores diferentes (total filtrado × total geral): comparar os dois não diz nada sobre crescimento.' },
    ], 3) };
  return [a, b, c, d];
}
// embaralhamento determinístico (posição da certa varia sem aleatoriedade)
function shuffleOptions<T>(o: T[], k: number): T[] { const r = [...o]; for (let i = 0; i < k % r.length; i++) r.push(r.shift()!); return r; }

export const powerbiDecision: PhaseDef = {
  id: 'bi-9', title: 'Decisão: faturamento por região', goal: 'Ver como um filtro muda o denominador de uma participação e evitar a conclusão errada.', minutes: 15, assessment: true,
  requires: ['bi-8'],
  lesson: ['Este exercício é uma SIMULAÇÃO: as tabelas e os números abaixo são calculados no portal a partir das linhas mostradas. Não é o Power BI Desktop e não executa DAX.', 'Num painel real, uma segmentação (filtro) muda o contexto de todos os visuais ligados a ela. Uma medida de "% do total" pode respeitar o filtro (o total também encolhe) ou ignorá-lo, e isso muda o resultado sem nenhum erro na tela.', 'Compare sempre a tabela antes e depois do filtro e pergunte: qual é o denominador agora?'],
  activities: decisionActivities(VENDAS),
};
