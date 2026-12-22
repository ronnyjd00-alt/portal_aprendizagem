import { colName, evaluateCell, refsOf, shiftFormula, type Sheet, type Value } from './engine';

export interface Mission {
  id: string;
  title: string;
  /** O pedido, sem entregar a sintaxe quando `transfer` é true. */
  goal: string;
  concept: string;
  /** Planilha que a pessoa vê. */
  sheet: Sheet;
  /** Planilhas só de teste: mesma forma, outros dados. Evita aceitar número digitado. */
  hidden: Sheet[];
  /** Célula onde a fórmula é escrita; `fill` = quantas linhas copiar para baixo. */
  target: string;
  fill: number;
  /** Resultado esperado de cada célula alvo, calculado direto em TS (nunca pela fórmula). */
  expected: (s: Sheet) => Value[];
  hints: string[];
  /** Exemplo resolvido em outros dados, mostrado depois de 2 erros. */
  example?: string;
  transfer?: boolean;
  /** Páginas oficiais da Microsoft sobre as funções usadas. */
  sources?: string[];
  /** Explicação causal extra a partir do texto da fórmula. */
  diagnose?: (formula: string) => string | undefined;
  /** Fórmula com defeito mostrada já copiada nas linhas alvo, para ver o efeito antes de corrigir (aditivo). */
  broken?: string;
  /** Pergunta de decisão feita depois do acerto, com explicação por alternativa (aditivo). */
  decision?: { question: string; /** true = a decisão é o objetivo: sem escolher a opção certa a missão não conclui (para quem ainda não passou). */ required?: boolean; options: { text: string; correct?: boolean; why: string }[] };
}

/** Monta uma planilha a partir de linhas de texto: [['Dia','Vendas'],['Seg',120]] → A1,B1,A2,B2... */
export function grid(rows: (string | number | null)[][]): Sheet {
  const s: Sheet = {};
  rows.forEach((r, i) => r.forEach((v, j) => { if (v !== null) s[colName(j + 1) + (i + 1)] = String(v); }));
  return s;
}
export const n = (s: Sheet, ref: string) => { const v = Number(s[ref]); return Number.isFinite(v) && (s[ref] ?? '').trim() !== '' ? v : null; };
export const col = (s: Sheet, c: string, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => n(s, c + (from + i)));
export const has = (f: string, re: RegExp) => re.test(f.replace(/\s/g, ''));

const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];
const week = (v: (number | null)[]) => grid([['Dia', 'Vendas (R$)'], ...days.map((d, i) => [d, v[i]]), ['Total', null]]);
const weekAvg = (v: (number | null)[]) => grid([['Dia', 'Vendas (R$)'], ...days.map((d, i) => [d, v[i]]), ['Média por dia aberto', null]]);
const sellers = (v: number[]) => grid([['Vendedor', 'Vendas (R$)', 'Resultado'], ['Ana', v[0]], ['Bruno', v[1]], ['Carla', v[2]], ['Davi', v[3]]]);
const taxed = (q: number[], p: number[], tax: number) => grid([['Produto', 'Qtd', 'Preço (R$)', 'Total com imposto', 'Imposto', tax],
  ['Café', q[0], p[0]], ['Bolo', q[1], p[1]], ['Pão', q[2], p[2]], ['Suco', q[3], p[3]]]);
const turma = (g: number[][]) => grid([['Aluno', 'Prova 1', 'Prova 2', 'Prova 3', 'Situação'], ['Léo', ...g[0]], ['Mia', ...g[1]], ['Noa', ...g[2]], ['Ivo', ...g[3]]]);

export const MISSIONS: Mission[] = [
  {
    id: 'x1-total', title: 'Total da semana', concept: 'SOMA de um intervalo',
    goal: 'Na célula B7, calcule o total vendido de segunda a sexta. A planilha vai mudar de valores durante a verificação, então o total precisa acompanhar as células.',
    sheet: week([120, 95, 150, 80, 210]), hidden: [week([10, 20, 30, 40, 50]), week([0, 333, 17.5, 90, 4])], target: 'B7', fill: 0,
    expected: (s) => [col(s, 'B', 2, 6).reduce<number>((a, v) => a + (v ?? 0), 0)],
    hints: ['Dá para somar um bloco de células de uma vez: um intervalo vai de uma célula a outra, com dois-pontos no meio.', 'A função de soma é SOMA (SUM em inglês). Ela recebe o intervalo das vendas.', 'Exemplo em outros dados: =SOMA(C2:C4) soma C2, C3 e C4.'],
    example: 'Se as vendas estivessem em C2:C4, o total seria =SOMA(C2:C4). Troque pelo intervalo desta planilha.',
    diagnose: (f) => has(f, /^=?\d+([+]\d+)+$/) ? 'Você somou números digitados. Quando um valor da planilha mudar, o total não muda junto.' : undefined,
  },
  {
    id: 'x2-media', title: 'Média dos dias abertos', concept: 'MÉDIA ignora células vazias',
    goal: 'Na célula B7, calcule a média de vendas por dia aberto. Um dia sem venda ficou com a célula vazia: não é um dia com R$ 0.',
    sheet: weekAvg([120, 95, null, 80, 210]), hidden: [weekAvg([null, 40, 60, 80, 100]), weekAvg([30, 30, 30, 30, null])], target: 'B7', fill: 0,
    expected: (s) => { const v = col(s, 'B', 2, 6).filter((x): x is number => x !== null); return [v.reduce((a, b) => a + b, 0) / v.length]; },
    hints: ['A média é a soma dividida pela quantidade de números. Quantos números existem quando há uma célula vazia?', 'A função MÉDIA (AVERAGE em inglês) já ignora as células vazias do intervalo.', 'Exemplo em outros dados: =MÉDIA(C2:C5) com C4 vazia divide por 3, não por 4.'],
    example: 'Em C2:C5 com C4 vazia, =MÉDIA(C2:C5) usa só 3 números. Dividir a soma por 4 trataria o vazio como zero.',
    diagnose: (f) => has(f, /\/\d/) || has(f, /(SOMA|SUM)\(.*\)\/(5|6)/i) ? 'Dividir por um número fixo conta o dia vazio como zero e puxa a média para baixo. A função de média ignora as células vazias sozinha.' : undefined,
  },
  {
    id: 'x3-se', title: 'Bateu a meta?', concept: 'SE com comparação e texto',
    goal: 'Na coluna C, escreva "Bateu" para quem vendeu R$ 1.000 ou mais e "Abaixo" para os outros. Escreva a fórmula em C2 e ela será copiada para as linhas de baixo.',
    sheet: sellers([1200, 950, 1000, 480]), hidden: [sellers([999, 1000, 1500, 0]), sellers([1000, 1001, 300, 2000])], target: 'C2', fill: 3,
    expected: (s) => [2, 3, 4, 5].map((r) => ((n(s, 'B' + r) ?? 0) >= 1000 ? 'Bateu' : 'Abaixo')),
    hints: ['SE testa uma condição e devolve um valor se for verdadeira e outro se for falsa.', 'Os três argumentos são: condição, valor se verdadeiro, valor se falso. Texto vai entre aspas.', 'Exemplo em outros dados: =SE(B2>=50;"Sim";"Não"). "Ou mais" pede maior OU igual.'],
    example: 'Para marcar quem tem 50 pontos ou mais: =SE(B2>=50;"Sim";"Não"). A condição vem primeiro, depois o que mostrar em cada caso.',
    diagnose: (f) => has(f, /B\d+>1000/) && !has(f, />=/) ? 'Com ">" quem vendeu exatamente 1000 fica de fora. "Ou mais" pede ">=".' : /(Bateu|Abaixo)/.test(f) && !/"(Bateu|Abaixo)"/.test(f) ? 'Texto na fórmula precisa estar entre aspas, senão o Excel acha que é o nome de uma função.' : undefined,
  },
  {
    id: 'x4-absoluta', title: 'Copiar sem perder o imposto', concept: 'Referência absoluta ($) ao copiar',
    goal: 'Em D2, calcule o total do café com imposto: quantidade × preço × (1 + imposto). A taxa de imposto está em F1. A fórmula será copiada de D2 até D5: precisa dar certo nas 4 linhas.',
    sheet: taxed([10, 4, 20, 8], [6, 15, 1.5, 7], 0.1), hidden: [taxed([1, 2, 3, 4], [10, 20, 30, 40], 0.2), taxed([5, 0, 7, 9], [2, 3, 4, 5], 0.05)], target: 'D2', fill: 3,
    expected: (s) => [2, 3, 4, 5].map((r) => (n(s, 'B' + r) ?? 0) * (n(s, 'C' + r) ?? 0) * (1 + (n(s, 'F1') ?? 0))),
    hints: ['Ao copiar para baixo, toda referência comum desce junto: F1 vira F2, F3...', 'O cifrão trava a parte que vem depois dele. $F$1 fica sempre em F1.', 'Exemplo em outros dados: =B2*(1+$E$1) com a taxa em E1, copiada para baixo.'],
    example: 'Com a taxa em E1, =B2*(1+$E$1) copiada para B3 vira =B3*(1+$E$1): B2 andou, $E$1 ficou.',
    diagnose: (f) => /(^|[^$A-Za-z])F\$?1(?!\d)/.test(f.replace(/\$F\$1/g, '')) && !/\$F\$1/.test(f) ? 'F1 sem cifrão vira F2, F3 e F4 ao copiar, e essas células estão vazias. Trave a referência da taxa com $.' : undefined,
  },
  {
    id: 'x5-transferencia', title: 'Aprovado ou recuperação (turma)', concept: 'Combinar média e condição em outro domínio', transfer: true,
    goal: 'Outra planilha, outro assunto: notas de uma turma. Em E2, mostre "Aprovado" se a média das três provas for 7 ou mais, e "Recuperação" nos outros casos. Escreva em E2; ela será copiada até E5. Aqui não há dica de sintaxe: use o que você já aprendeu.',
    sheet: turma([[8, 7, 6], [5, 6, 6], [10, 9, 8], [7, 7, 7]]), hidden: [turma([[6, 7, 8], [6, 6, 7], [9, 5, 8], [0, 10, 10]]), turma([[7, 7, 6.9], [7.5, 6.5, 7], [4, 4, 4], [10, 10, 10]])], target: 'E2', fill: 3,
    expected: (s) => [2, 3, 4, 5].map((r) => { const g = ['B', 'C', 'D'].map((c) => n(s, c + r) ?? 0); return g.reduce((a, b) => a + b, 0) / 3 >= 7 ? 'Aprovado' : 'Recuperação'; }),
    hints: ['Quebre em duas partes: como obter a média da linha, e como decidir o texto a mostrar.', 'Revise as missões 2 e 3: uma entrega a média, a outra escolhe entre dois textos.'],
    diagnose: (f) => has(f, /\/3/) && !has(f, /(MÉDIA|MEDIA|AVERAGE)\(/i) ? undefined : /(Aprovado|Recuperação)/.test(f) && !/"(Aprovado|Recuperação)"/.test(f) ? 'Texto na fórmula precisa estar entre aspas.' : undefined,
  },
];

export interface Check { ok: boolean; message: string; /** Valores que a pessoa vê (planilha pública). */ shown: Value[]; cells: string[]; scenario?: 'visivel' | 'outros-dados' }

/** Coloca a fórmula na célula alvo (copiando para baixo quando há `fill`) e avalia a planilha. */
export function applyFormula(m: Mission, base: Sheet, formula: string): { sheet: Sheet; cells: string[] } {
  const s: Sheet = { ...base }, cells: string[] = [];
  const c = m.target.match(/^([A-Z]+)(\d+)$/)!, row = Number(c[2]);
  for (let i = 0; i <= m.fill; i++) { const ref = c[1] + (row + i); s[ref] = i ? shiftFormula(formula, i, 0) : formula; cells.push(ref); }
  return { sheet: s, cells };
}
const same = (a: Value, b: Value) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : a === b;
export const show = (v: Value | undefined) => v === null || v === undefined ? '' : typeof v === 'boolean' ? (v ? 'VERDADEIRO' : 'FALSO') : typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6).replace('.', ',') : v;

/** Verifica uma fórmula: a planilha visível primeiro (com feedback causal), depois as de teste. Erro nunca vale como acerto. */
export function checkFormula(m: Mission, input: string): Check {
  const formula = input.trim();
  if (!formula.startsWith('=')) return { ok: false, message: 'Comece com = para o Excel entender que é uma fórmula.', shown: [], cells: [] };
  const scenarios: { name: 'visivel' | 'outros-dados'; sheet: Sheet }[] = [{ name: 'visivel', sheet: m.sheet }, ...m.hidden.map((sheet) => ({ name: 'outros-dados' as const, sheet }))];
  let shown: Value[] = [], shownCells: string[] = [];
  for (const sc of scenarios) {
    const { sheet, cells } = applyFormula(m, sc.sheet, formula);
    const want = m.expected(sc.sheet);
    const got: Value[] = [];
    for (let i = 0; i < cells.length; i++) {
      const r = evaluateCell(sheet, cells[i]);
      if (!r.ok) return { ok: false, message: `${r.code} em ${cells[i]}: ${r.message}${m.diagnose?.(formula) ? ' ' + m.diagnose(formula) : ''}`, shown: sc.name === 'visivel' ? got : shown, cells: sc.name === 'visivel' ? cells : shownCells, scenario: sc.name };
      got.push(r.value);
    }
    if (sc.name === 'visivel') { shown = got; shownCells = cells; }
    const bad = got.findIndex((v, i) => !same(v, want[i]));
    if (bad >= 0) {
      const why = m.diagnose?.(formula);
      const refs = refsOf(formula);
      const lead = sc.name === 'visivel'
        ? `Em ${cells[bad]} deu ${show(got[bad])} e o esperado era ${show(want[bad])}.`
        : 'Nos seus dados deu certo, mas com outros valores na planilha o resultado errou.';
      const fallback = !refs.length ? 'A fórmula não usa nenhuma célula, então não acompanha a planilha.' : sc.name === 'outros-dados' ? 'Confira se a fórmula usa as células certas e se cobre os casos de borda (valores iguais ao limite, vazios).' : 'Confira o intervalo, a função e a condição usados.';
      return { ok: false, message: `${lead} ${why ?? fallback}`, shown, cells: shownCells, scenario: sc.name };
    }
  }
  return { ok: true, message: 'Certo nos seus dados e em outros valores.', shown, cells: shownCells };
}
