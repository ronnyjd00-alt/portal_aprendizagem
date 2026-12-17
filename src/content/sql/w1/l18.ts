import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 18: UNION, INTERSECT, EXCEPT e UNION × UNION ALL. O SQL é único (em português) e vive aqui; só os textos mudam por idioma.

const SRC_URLS = [
  'https://www.sqlite.org/lang_select.html',
  'https://www.postgresql.org/docs/current/queries-union.html',
  'https://www.postgresql.org/docs/current/tutorial-select.html',
];

const EX_UNION =
  "SELECT nome, 'Cliente' AS tipo FROM clientes UNION SELECT nome, 'Produto' AS tipo FROM produtos ORDER BY tipo, nome;";
const EX_ALL =
  "SELECT cliente_id FROM pedidos WHERE status = 'entregue' UNION ALL SELECT cliente_id FROM pedidos WHERE status = 'pendente' ORDER BY cliente_id;";
const EX_EXCEPT =
  "SELECT id FROM produtos EXCEPT SELECT produto_id FROM pedidos WHERE status = 'entregue' ORDER BY id;";

const CODE_Q2 =
  "SELECT cliente_id FROM pedidos WHERE status = 'entregue'\nUNION ALL\nSELECT cliente_id FROM pedidos WHERE status = 'pendente';";
const CODE_Q4 = 'SELECT nome FROM clientes\nORDER BY nome\nUNION\nSELECT nome FROM produtos;';
const WRONG_M1 = 'SELECT nome, cidade FROM clientes\nUNION\nSELECT nome FROM produtos;';
const WRONG_M2 =
  "SELECT quantidade FROM pedidos WHERE status = 'entregue'\nUNION\nSELECT quantidade FROM pedidos WHERE status = 'pendente';";

const Q3_A = "SELECT id FROM produtos EXCEPT SELECT produto_id FROM pedidos WHERE status = 'entregue'";
const Q3_B = "SELECT produto_id FROM pedidos WHERE status = 'entregue' EXCEPT SELECT id FROM produtos";
const Q3_C = "SELECT id FROM produtos INTERSECT SELECT produto_id FROM pedidos WHERE status = 'entregue'";

const B1 = [
  'SELECT', 'cliente_id', 'FROM', 'pedidos', 'WHERE', "status = 'entregue'",
  'INTERSECT',
  'SELECT', 'cliente_id', 'FROM', 'pedidos', 'WHERE', "status = 'cancelado'",
  ';',
];
const B1_X = ['UNION', 'EXCEPT'];

const S1 =
  "SELECT nome AS item, 'Cliente' AS tipo FROM clientes WHERE cidade = 'Curitiba' UNION SELECT nome, 'Produto' FROM produtos WHERE categoria = 'Doce' ORDER BY tipo, item;";
const S2 =
  "SELECT categoria, SUM(estoque) AS total_estoque FROM produtos GROUP BY categoria UNION ALL SELECT 'Total geral', SUM(estoque) FROM produtos;";
const S3_START =
  "SELECT c.nome\nFROM clientes c\nJOIN pedidos ped ON ped.cliente_id = c.id\nJOIN produtos pr ON pr.id = ped.produto_id\nWHERE pr.categoria = 'Bebida'";
const S3 =
  "SELECT c.nome FROM clientes c JOIN pedidos ped ON ped.cliente_id = c.id JOIN produtos pr ON pr.id = ped.produto_id WHERE pr.categoria = 'Bebida' INTERSECT SELECT c.nome FROM clientes c JOIN pedidos ped ON ped.cliente_id = c.id JOIN produtos pr ON pr.id = ped.produto_id WHERE pr.categoria = 'Salgado';";
const S4 =
  "SELECT id, nome FROM produtos EXCEPT SELECT pr.id, pr.nome FROM produtos pr JOIN pedidos ped ON ped.produto_id = pr.id WHERE ped.status = 'entregue' ORDER BY nome;";

type Opt = [text: string, why: string];
const opts = (o: Opt[], correct: number) =>
  o.map(([text, why], i) => (i === correct ? { text, why, correct: true } : { text, why }));

interface Cn { title: string; body: string[]; tip?: string }
interface Q { question: string; opts: Opt[]; correct: number }
interface M { prompt: string; opts: Opt[]; correct: number }
interface S { prompt: string; hints: string[] }
interface T {
  title: string; subtitle: string; objectives: string[]; src: string[];
  fox: string;
  c1: Cn; c2: Cn; c3: Cn;
  q1: Q; q2: Q; q3: Q; q4: Q;
  m1: M; m2: M;
  b1: { prompt: string; explain: string; why: Record<string, string> };
  s1: S; s2: S; s3: S; s4: S;
  recap: string[];
}

function build(t: T): Lesson {
  return {
    id: 'sql-w1-p18',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC_URLS.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body,
        syntax: 'SELECT ... FROM a UNION SELECT ... FROM b ORDER BY ...;',
        example: EX_UNION, tip: t.c1.tip,
      },
      { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.opts, t.q1.correct) },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: WRONG_M1, options: opts(t.m1.opts, t.m1.correct) },
      {
        kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body,
        syntax: 'SELECT ... UNION ALL SELECT ...;',
        example: EX_ALL, tip: t.c2.tip,
      },
      { kind: 'choice', id: 'q2', question: t.q2.question, code: CODE_Q2, options: opts(t.q2.opts, t.q2.correct) },
      { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: WRONG_M2, options: opts(t.m2.opts, t.m2.correct) },
      {
        kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body,
        syntax: 'SELECT ... INTERSECT SELECT ...;   SELECT ... EXCEPT SELECT ...;',
        example: EX_EXCEPT, tip: t.c3.tip,
      },
      { kind: 'choice', id: 'q3', question: t.q3.question, options: opts(t.q3.opts, t.q3.correct) },
      { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: B1, distractors: B1_X, distractorWhy: t.b1.why, explain: t.b1.explain },
      { kind: 'choice', id: 'q4', question: t.q4.question, code: CODE_Q4, options: opts(t.q4.opts, t.q4.correct) },
      { kind: 'sql', id: 's1', prompt: t.s1.prompt, solution: S1, ordered: true, hints: t.s1.hints },
      { kind: 'sql', id: 's2', prompt: t.s2.prompt, solution: S2, hints: t.s2.hints },
      { kind: 'sql', id: 's3', prompt: t.s3.prompt, starter: S3_START, solution: S3, hints: t.s3.hints },
      { kind: 'sql', id: 's4', prompt: t.s4.prompt, solution: S4, ordered: true, hints: t.s4.hints },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

// As opções do q3 são consultas: o texto é o mesmo SQL nos 3 idiomas (o motor traduz os nomes).
const Q3_OPTS = (why: [string, string, string]): Opt[] => [[Q3_A, why[0]], [Q3_B, why[1]], [Q3_C, why[2]]];

const pt = build({
  title: 'UNION, INTERSECT e EXCEPT',
  subtitle: 'Empilhar, cruzar e subtrair resultados de consultas',
  objectives: [
    'Empilhar resultados com UNION e conhecer as regras: mesmo número de colunas, tipos compatíveis, ORDER BY no final',
    'Escolher entre UNION (sem repetidas) e UNION ALL (tudo, mais rápido)',
    'Usar INTERSECT para "A e também B" e EXCEPT para "A mas não B"',
    'Saber as alternativas (IN, NOT IN, JOIN) e as diferenças entre bancos',
  ],
  src: ['SQLite: SELECT (operadores compostos)', 'PostgreSQL: UNION, INTERSECT e EXCEPT', 'PostgreSQL: tutorial de consultas'],
  fox: 'A dona do café tem duas listas na mão e quer juntá-las, cruzá-las e tirar uma da outra. Para isso o banco tem três ferramentas que trabalham com linhas, não com colunas. Vamos conhecer cada uma.',
  c1: {
    title: 'UNION: empilhar resultados',
    body: [
      'O `UNION` empilha o resultado de duas consultas, uma embaixo da outra. É diferente do JOIN: o JOIN põe colunas lado a lado, o UNION põe **linhas** umas sobre as outras.',
      'Para que serve? Para reunir num só relatório listas que vêm de tabelas diferentes ou de condições diferentes. No exemplo, o mural do café mostra clientes e produtos numa lista só, com uma coluna `tipo` que diz de onde veio cada linha.',
      'As regras: as consultas precisam ter o **mesmo número de colunas**, na mesma ordem, com tipos parecidos (texto com texto, número com número). Os nomes das colunas do resultado vêm da **primeira** consulta. E o `ORDER BY` fica só no final, valendo para o resultado inteiro.',
      'O UNION também **remove linhas repetidas**, como um DISTINCT no resultado todo. Veja isso no próximo passo.',
    ],
    tip: 'Em outros bancos: UNION, UNION ALL, INTERSECT e EXCEPT fazem parte do padrão do SQL. O Oracle chama o EXCEPT de MINUS. O MySQL só tem INTERSECT e EXCEPT a partir da versão 8.0.31.',
  },
  c2: {
    title: 'UNION × UNION ALL',
    body: [
      'O `UNION` elimina duplicatas: se uma linha igual aparece duas vezes, sai uma só. Para isso o banco precisa comparar e ordenar tudo, o que custa tempo em tabelas grandes. O `UNION ALL` apenas empilha, **sem remover nada**, e é mais rápido.',
      'Qual escolher? Use `UNION ALL` quando quiser **todas** as linhas (para contar ou somar depois) ou quando souber que não há repetição. Use `UNION` quando a lista precisa ter valores únicos.',
      'O exemplo mostra o `UNION ALL` com os clientes que têm pedido entregue e os que têm pedido pendente: o mesmo cliente aparece uma vez por pedido. Com `UNION`, seriam só 10 linhas, uma por cliente.',
      'Cuidado: o UNION remove repetidas até dentro de uma mesma consulta, não só entre as duas.',
    ],
    tip: 'Quando as duas partes vêm da mesma tabela, um `WHERE ... OR ...` ou um `IN` costuma ser mais simples que o UNION. O UNION brilha com tabelas diferentes ou condições muito diferentes.',
  },
  c3: {
    title: 'INTERSECT e EXCEPT: cruzar e subtrair',
    body: [
      '`INTERSECT` devolve só as linhas que aparecem **nas duas** consultas. `EXCEPT` devolve as linhas da primeira que **não aparecem** na segunda. Como o UNION, os dois removem repetidas e exigem o mesmo número de colunas.',
      'Para que servem? O INTERSECT responde "quem fez A **e** também B". O EXCEPT responde "quem fez A **mas não** B". No exemplo, o EXCEPT acha os produtos que nunca foram entregues.',
      'A ordem importa no EXCEPT: "A menos B" não é "B menos A". No UNION e no INTERSECT, trocar a ordem não muda o conjunto.',
      'Alternativas: o INTERSECT equivale a um JOIN ou a um `IN`; o EXCEPT equivale a `NOT IN`, `NOT EXISTS` ou a um LEFT JOIN com IS NULL. Cuidado com o `NOT IN`: se a lista tiver um NULL, ele não devolve nada. O EXCEPT não tem essa armadilha.',
    ],
    tip: 'Com três ou mais consultas, a prioridade muda de banco para banco. O SQLite aplica da esquerda para a direita, todos com a mesma prioridade. No PostgreSQL, o INTERSECT vem antes do UNION e do EXCEPT.',
  },
  q1: {
    question: 'Qual regra o UNION exige entre as duas consultas?',
    correct: 0,
    opts: [
      ['O mesmo número de colunas, na mesma ordem, com tipos compatíveis', 'Isso. Os nomes podem ser diferentes: valem os da primeira consulta.'],
      ['Os mesmos nomes de coluna', 'Não precisam ser iguais. O resultado usa os nomes da primeira consulta.'],
      ['A mesma tabela no FROM', 'Pode ser outra tabela. Aliás, essa é a principal utilidade do UNION.'],
    ],
  },
  m1: {
    prompt: 'Essa consulta dá erro: "os SELECTs não têm o mesmo número de colunas". Qual é o diagnóstico?',
    correct: 0,
    opts: [
      ['A primeira consulta traz 2 colunas e a segunda traz 1. As duas precisam ter o mesmo número, por exemplo tirando cidade ou acrescentando uma coluna na segunda', 'Isso. Para empilhar, as colunas têm que bater uma a uma, em número e em tipo.'],
      ['O UNION não aceita a coluna nome', 'Aceita. A coluna nome é de texto nas duas tabelas.'],
      ['Falta um ORDER BY no final', 'O ORDER BY é opcional e não tem relação com esse erro.'],
    ],
  },
  q2: {
    question: 'Há 15 pedidos entregues e 3 pendentes. Quantas linhas essa consulta devolve, e quantas devolveria com UNION no lugar de UNION ALL?',
    correct: 1,
    opts: [
      ['18 nos dois casos', 'O UNION ALL devolve 18, mas o UNION remove as repetidas: cada cliente sai uma vez só.'],
      ['18 com UNION ALL e 10 com UNION', 'Isso. 15 + 3 = 18 linhas empilhadas. Sem repetição, sobram os 10 clientes diferentes.'],
      ['10 nos dois casos', 'O UNION ALL não remove nada. Só o UNION reduz a lista.'],
    ],
  },
  m2: {
    prompt: 'A dona quer a lista das quantidades de todos os 18 pedidos entregues e pendentes, mas vieram só 7 linhas. Qual é a causa?',
    correct: 1,
    opts: [
      ['Falta um WHERE para filtrar as quantidades', 'Os filtros de status já estão lá. O que sumiu foram linhas, e não por causa de filtro.'],
      ['O UNION remove os valores repetidos (vários pedidos têm quantidade 2, por exemplo). Para manter todos, use UNION ALL', 'Isso. UNION compara linhas inteiras e descarta as iguais. UNION ALL mantém tudo.'],
      ['Falta um DISTINCT', 'O DISTINCT faria o contrário: reduziria ainda mais. O UNION já está removendo as repetidas.'],
    ],
  },
  q3: {
    question: 'Qual consulta lista os produtos que **nunca** foram entregues?',
    correct: 0,
    opts: Q3_OPTS([
      'Isso. Os ids de produtos menos os ids que aparecem em pedidos entregues. Sobram os que nunca foram entregues.',
      'Está ao contrário: pega os produtos entregues e tira os que existem em produtos, ou seja, todos. O resultado fica vazio.',
      'O INTERSECT devolve o oposto: justamente os produtos que foram entregues.',
    ]),
  },
  b1: {
    prompt: 'Monte a consulta: clientes que têm pedido entregue **e também** pedido cancelado.',
    explain: 'INTERSECT fica com os cliente_id que aparecem nas duas consultas: quem teve pelo menos um pedido entregue e pelo menos um cancelado.',
    why: {
      UNION: 'UNION traria quem tem pedido entregue ou cancelado, e a pergunta quer os dois ao mesmo tempo.',
      EXCEPT: 'EXCEPT traria quem tem pedido entregue mas não cancelado, o contrário do que se quer.',
    },
  },
  q4: {
    question: 'Essa consulta dá erro de sintaxe. Onde deve ficar o ORDER BY para ordenar a lista inteira?',
    correct: 0,
    opts: [
      ['No final, depois do último SELECT', 'Isso. O ORDER BY vale para o resultado já empilhado, por isso só pode aparecer uma vez, no fim.'],
      ['Em cada SELECT, repetido nos dois', 'Cada parte não pode ter o seu ORDER BY. Ele ordenaria só um pedaço, e o banco recusa.'],
      ['Não dá para ordenar o resultado de um UNION', 'Dá, sim: basta um ORDER BY no final, usando os nomes de coluna da primeira consulta.'],
    ],
  },
  s1: {
    prompt: 'Cartaz de boas-vindas: monte uma lista única com os clientes de **Curitiba** e os produtos da categoria **Doce**. Mostre o nome como **item** e uma coluna **tipo** com o texto fixo \'Cliente\' ou \'Produto\', ordenados pelo tipo e depois pelo item.',
    hints: [
      'São duas consultas empilhadas com UNION, cada uma com um filtro diferente.',
      "Cada SELECT traz duas colunas: o nome e um texto fixo, como 'Cliente' ou 'Produto'. O apelido item e o apelido tipo valem os da primeira consulta.",
      "`SELECT nome AS item, 'Cliente' AS tipo FROM clientes WHERE cidade = 'Curitiba' UNION SELECT nome, 'Produto' FROM produtos WHERE categoria = 'Doce' ORDER BY tipo, item;`",
    ],
  },
  s2: {
    prompt: 'Estoque com total: mostre o estoque somado por categoria (**categoria** e **total_estoque**) e, numa última linha, o texto \'Total geral\' com a soma de tudo.',
    hints: [
      'A primeira parte é um GROUP BY por categoria; a segunda é um SUM sem agrupamento.',
      "Una com UNION ALL (o texto 'Total geral' ocupa o lugar da categoria).",
      "`SELECT categoria, SUM(estoque) AS total_estoque FROM produtos GROUP BY categoria UNION ALL SELECT 'Total geral', SUM(estoque) FROM produtos;`",
    ],
  },
  s3: {
    prompt: 'Quem provou os dois mundos? Mostre o nome dos clientes que já pediram **Bebida** e também **Salgado**. A primeira metade (as bebidas) já está pronta.',
    hints: [
      'Falta a segunda metade, igual à primeira, só trocando a categoria, e o operador entre as duas.',
      'O operador de "nas duas consultas" é INTERSECT.',
      "Depois do WHERE das bebidas, acrescente: INTERSECT, o mesmo SELECT com os dois JOINs e WHERE pr.categoria = 'Salgado'.",
    ],
  },
  s4: {
    prompt: 'Cardápio parado: quais produtos nunca tiveram um pedido **entregue**? Mostre **id** e **nome**, em ordem de nome.',
    hints: [
      'É "todos os produtos menos os que foram entregues": EXCEPT.',
      'O lado direito junta produtos com pedidos e filtra ped.status = \'entregue\'. As duas consultas devem trazer id e nome.',
      "`SELECT id, nome FROM produtos EXCEPT SELECT pr.id, pr.nome FROM produtos pr JOIN pedidos ped ON ped.produto_id = pr.id WHERE ped.status = 'entregue' ORDER BY nome;`",
    ],
  },
  recap: [
    'UNION empilha linhas de duas consultas. Elas precisam ter o mesmo número de colunas, com tipos compatíveis; os nomes vêm da primeira e o ORDER BY vai no final.',
    'UNION remove repetidas (até dentro de uma mesma consulta). UNION ALL mantém tudo e é mais rápido: use quando for contar, somar ou quando não houver repetição.',
    'INTERSECT é "nas duas listas", EXCEPT é "na primeira e não na segunda". No EXCEPT, a ordem muda o resultado.',
    'Entre bancos: o Oracle chama EXCEPT de MINUS, e o MySQL só tem INTERSECT e EXCEPT a partir da 8.0.31. Alternativas: IN, NOT IN, JOIN.',
  ],
});

const en = build({
  title: 'UNION, INTERSECT and EXCEPT',
  subtitle: 'Stacking, crossing and subtracting query results',
  objectives: [
    'Stack results with UNION and know the rules: same number of columns, compatible types, ORDER BY at the end',
    'Choose between UNION (no repeats) and UNION ALL (everything, faster)',
    'Use INTERSECT for "A and also B" and EXCEPT for "A but not B"',
    'Know the alternatives (IN, NOT IN, JOIN) and the differences between databases',
  ],
  src: ['SQLite: SELECT (compound operators)', 'PostgreSQL: UNION, INTERSECT and EXCEPT', 'PostgreSQL: queries tutorial'],
  fox: 'The café owner has two lists in hand and wants to merge them, cross them and take one away from the other. The database has three tools for that, and they work with rows, not columns. Let us meet each one.',
  c1: {
    title: 'UNION: stacking results',
    body: [
      '`UNION` stacks the results of two queries, one under the other. It is different from JOIN: JOIN puts columns side by side, UNION puts **rows** on top of each other.',
      'What is it for? To bring into one report lists that come from different tables or different conditions. In the example, the café board shows customers and products in a single list, with a `tipo` column that says where each row came from.',
      'The rules: the queries must have the **same number of columns**, in the same order, with similar types (text with text, number with number). The column names in the result come from the **first** query. And `ORDER BY` goes only at the end, applying to the whole result.',
      'UNION also **removes repeated rows**, like a DISTINCT on the whole result. You will see it in the next step.',
    ],
    tip: 'In other databases: UNION, UNION ALL, INTERSECT and EXCEPT are part of standard SQL. Oracle calls EXCEPT by the name MINUS. MySQL only has INTERSECT and EXCEPT from version 8.0.31.',
  },
  c2: {
    title: 'UNION vs UNION ALL',
    body: [
      '`UNION` eliminates duplicates: if the same row appears twice, only one comes out. For that, the database has to compare and sort everything, which costs time on big tables. `UNION ALL` just stacks, **removing nothing**, and is faster.',
      'Which one to choose? Use `UNION ALL` when you want **all** rows (to count or add up later) or when you know there are no repeats. Use `UNION` when the list must have unique values.',
      'The example shows `UNION ALL` with the customers who have a delivered order and those who have a pending order: the same customer appears once per order. With `UNION`, there would be only 10 rows, one per customer.',
      'Careful: UNION removes repeats even inside a single query, not only between the two.',
    ],
    tip: 'When both parts come from the same table, a `WHERE ... OR ...` or an `IN` is usually simpler than UNION. UNION shines with different tables or very different conditions.',
  },
  c3: {
    title: 'INTERSECT and EXCEPT: crossing and subtracting',
    body: [
      '`INTERSECT` returns only the rows that appear in **both** queries. `EXCEPT` returns the rows of the first that **do not appear** in the second. Like UNION, both remove repeats and require the same number of columns.',
      'What are they for? INTERSECT answers "who did A **and** also B". EXCEPT answers "who did A **but not** B". In the example, EXCEPT finds the products that were never delivered.',
      'Order matters in EXCEPT: "A minus B" is not "B minus A". In UNION and INTERSECT, swapping the order does not change the set.',
      'Alternatives: INTERSECT is equivalent to a JOIN or an `IN`; EXCEPT is equivalent to `NOT IN`, `NOT EXISTS` or a LEFT JOIN with IS NULL. Careful with `NOT IN`: if the list has a NULL, it returns nothing. EXCEPT does not have that trap.',
    ],
    tip: 'With three or more queries, the priority changes from database to database. SQLite applies them from left to right, all with the same priority. In PostgreSQL, INTERSECT comes before UNION and EXCEPT.',
  },
  q1: {
    question: 'Which rule does UNION require between the two queries?',
    correct: 0,
    opts: [
      ['The same number of columns, in the same order, with compatible types', 'Yes. The names may be different: the ones from the first query are used.'],
      ['The same column names', 'They do not need to be equal. The result uses the names from the first query.'],
      ['The same table in FROM', 'It can be another table. In fact, that is the main use of UNION.'],
    ],
  },
  m1: {
    prompt: 'This query fails with: "SELECTs do not have the same number of columns". What is the diagnosis?',
    correct: 0,
    opts: [
      ['The first query brings 2 columns and the second brings 1. Both need the same number, for example by removing cidade or adding a column to the second', 'Yes. To stack, the columns must match one by one, in number and in type.'],
      ['UNION does not accept the nome column', 'It does. The nome column is text in both tables.'],
      ['An ORDER BY is missing at the end', 'ORDER BY is optional and has nothing to do with this error.'],
    ],
  },
  q2: {
    question: 'There are 15 delivered orders and 3 pending ones. How many rows does this query return, and how many would it return with UNION instead of UNION ALL?',
    correct: 1,
    opts: [
      ['18 in both cases', 'UNION ALL returns 18, but UNION removes the repeats: each customer comes out only once.'],
      ['18 with UNION ALL and 10 with UNION', 'Yes. 15 + 3 = 18 stacked rows. Without repeats, the 10 different customers are left.'],
      ['10 in both cases', 'UNION ALL removes nothing. Only UNION shortens the list.'],
    ],
  },
  m2: {
    prompt: 'The owner wants the list of quantities of all 18 delivered and pending orders, but only 7 rows came back. What is the cause?',
    correct: 1,
    opts: [
      ['A WHERE is missing to filter the quantities', 'The status filters are already there. What disappeared were rows, and not because of a filter.'],
      ['UNION removes repeated values (several orders have quantity 2, for example). To keep all of them, use UNION ALL', 'Yes. UNION compares whole rows and discards equal ones. UNION ALL keeps everything.'],
      ['A DISTINCT is missing', 'DISTINCT would do the opposite: it would shrink the list even more. UNION is already removing the repeats.'],
    ],
  },
  q3: {
    question: 'Which query lists the products that were **never** delivered?',
    correct: 0,
    opts: Q3_OPTS([
      'Yes. All product ids minus the ids that appear in delivered orders. What is left is the products never delivered.',
      'It is backwards: it takes the delivered products and removes those that exist in products, that is, all of them. The result is empty.',
      'INTERSECT returns the opposite: exactly the products that were delivered.',
    ]),
  },
  b1: {
    prompt: 'Build the query: customers who have a delivered order **and also** a cancelled order.',
    explain: 'INTERSECT keeps the cliente_id values that appear in both queries: whoever had at least one delivered order and at least one cancelled order.',
    why: {
      UNION: 'UNION would bring who has a delivered or a cancelled order, and the question wants both at the same time.',
      EXCEPT: 'EXCEPT would bring who has a delivered order but not a cancelled one, the opposite of what is wanted.',
    },
  },
  q4: {
    question: 'This query gives a syntax error. Where should ORDER BY go to sort the whole list?',
    correct: 0,
    opts: [
      ['At the end, after the last SELECT', 'Yes. ORDER BY applies to the already stacked result, so it can appear only once, at the end.'],
      ['In each SELECT, repeated in both', 'Each part cannot have its own ORDER BY. It would sort only a piece, and the database refuses.'],
      ['You cannot sort the result of a UNION', 'You can: just put an ORDER BY at the end, using the column names of the first query.'],
    ],
  },
  s1: {
    prompt: 'Welcome poster: build a single list with the customers from **Curitiba** and the products in the **Doce** category. Show the name as **item** and a **tipo** column with the fixed text \'Cliente\' or \'Produto\', sorted by tipo and then by item.',
    hints: [
      'These are two queries stacked with UNION, each one with a different filter.',
      "Each SELECT brings two columns: the name and a fixed text, like 'Cliente' or 'Produto'. The aliases item and tipo are the ones from the first query.",
      "`SELECT nome AS item, 'Cliente' AS tipo FROM clientes WHERE cidade = 'Curitiba' UNION SELECT nome, 'Produto' FROM produtos WHERE categoria = 'Doce' ORDER BY tipo, item;`",
    ],
  },
  s2: {
    prompt: 'Stock with total: show the stock added up per category (**categoria** and **total_estoque**) and, on a last row, the text \'Total geral\' with the sum of everything.',
    hints: [
      'The first part is a GROUP BY per category; the second is a SUM with no grouping.',
      "Join them with UNION ALL (the text 'Total geral' takes the place of the category).",
      "`SELECT categoria, SUM(estoque) AS total_estoque FROM produtos GROUP BY categoria UNION ALL SELECT 'Total geral', SUM(estoque) FROM produtos;`",
    ],
  },
  s3: {
    prompt: 'Who tried both worlds? Show the name of the customers who have ordered **Bebida** and also **Salgado**. The first half (the drinks) is already done.',
    hints: [
      'The second half is missing: the same as the first, just changing the category, and the operator between the two.',
      'The operator for "in both queries" is INTERSECT.',
      "After the WHERE of the drinks, add: INTERSECT, the same SELECT with the two JOINs and WHERE pr.categoria = 'Salgado'.",
    ],
  },
  s4: {
    prompt: 'Stalled menu: which products never had a **delivered** order? Show **id** and **nome**, in order of name.',
    hints: [
      'It is "all products minus the delivered ones": EXCEPT.',
      "The right side joins produtos with pedidos and filters ped.status = 'entregue'. Both queries must bring id and nome.",
      "`SELECT id, nome FROM produtos EXCEPT SELECT pr.id, pr.nome FROM produtos pr JOIN pedidos ped ON ped.produto_id = pr.id WHERE ped.status = 'entregue' ORDER BY nome;`",
    ],
  },
  recap: [
    'UNION stacks rows from two queries. They need the same number of columns, with compatible types; the names come from the first one and ORDER BY goes at the end.',
    'UNION removes repeats (even inside a single query). UNION ALL keeps everything and is faster: use it to count, to add up, or when there are no repeats.',
    'INTERSECT is "in both lists", EXCEPT is "in the first and not in the second". In EXCEPT, the order changes the result.',
    'Between databases: Oracle calls EXCEPT by the name MINUS, and MySQL only has INTERSECT and EXCEPT from 8.0.31. Alternatives: IN, NOT IN, JOIN.',
  ],
});

const es = build({
  title: 'UNION, INTERSECT y EXCEPT',
  subtitle: 'Apilar, cruzar y restar resultados de consultas',
  objectives: [
    'Apilar resultados con UNION y conocer las reglas: mismo número de columnas, tipos compatibles, ORDER BY al final',
    'Elegir entre UNION (sin repetidas) y UNION ALL (todo, más rápido)',
    'Usar INTERSECT para "A y también B" y EXCEPT para "A pero no B"',
    'Conocer las alternativas (IN, NOT IN, JOIN) y las diferencias entre bancos',
  ],
  src: ['SQLite: SELECT (operadores compuestos)', 'PostgreSQL: UNION, INTERSECT y EXCEPT', 'PostgreSQL: tutorial de consultas'],
  fox: 'La dueña del café tiene dos listas en la mano y quiere juntarlas, cruzarlas y restar una de la otra. Para eso el banco tiene tres herramientas que trabajan con filas, no con columnas. Vamos a conocer cada una.',
  c1: {
    title: 'UNION: apilar resultados',
    body: [
      '`UNION` apila el resultado de dos consultas, una debajo de la otra. Es distinto del JOIN: el JOIN pone columnas lado a lado, el UNION pone **filas** una sobre otra.',
      '¿Para qué sirve? Para reunir en un solo informe listas que vienen de tablas distintas o de condiciones distintas. En el ejemplo, el mural del café muestra clientes y productos en una sola lista, con una columna `tipo` que dice de dónde vino cada fila.',
      'Las reglas: las consultas deben tener el **mismo número de columnas**, en el mismo orden, con tipos parecidos (texto con texto, número con número). Los nombres de las columnas del resultado vienen de la **primera** consulta. Y el `ORDER BY` va solo al final, y vale para todo el resultado.',
      'El UNION también **quita las filas repetidas**, como un DISTINCT sobre todo el resultado. Lo verás en el próximo paso.',
    ],
    tip: 'En otros bancos: UNION, UNION ALL, INTERSECT y EXCEPT son parte del SQL estándar. Oracle llama MINUS al EXCEPT. MySQL solo tiene INTERSECT y EXCEPT desde la versión 8.0.31.',
  },
  c2: {
    title: 'UNION × UNION ALL',
    body: [
      '`UNION` elimina duplicados: si una fila igual aparece dos veces, sale una sola. Para eso el banco tiene que comparar y ordenar todo, lo que cuesta tiempo en tablas grandes. `UNION ALL` solo apila, **sin quitar nada**, y es más rápido.',
      '¿Cuál elegir? Usa `UNION ALL` cuando quieras **todas** las filas (para contar o sumar después) o cuando sepas que no hay repetidas. Usa `UNION` cuando la lista deba tener valores únicos.',
      'El ejemplo muestra `UNION ALL` con los clientes que tienen un pedido entregado y los que tienen un pedido pendiente: el mismo cliente aparece una vez por pedido. Con `UNION`, serían solo 10 filas, una por cliente.',
      'Cuidado: el UNION quita repetidas incluso dentro de una misma consulta, no solo entre las dos.',
    ],
    tip: 'Cuando las dos partes vienen de la misma tabla, un `WHERE ... OR ...` o un `IN` suele ser más simple que el UNION. El UNION brilla con tablas distintas o condiciones muy distintas.',
  },
  c3: {
    title: 'INTERSECT y EXCEPT: cruzar y restar',
    body: [
      '`INTERSECT` devuelve solo las filas que aparecen en **las dos** consultas. `EXCEPT` devuelve las filas de la primera que **no aparecen** en la segunda. Como el UNION, los dos quitan repetidas y exigen el mismo número de columnas.',
      '¿Para qué sirven? El INTERSECT responde "quién hizo A **y** también B". El EXCEPT responde "quién hizo A **pero no** B". En el ejemplo, el EXCEPT encuentra los productos que nunca fueron entregados.',
      'El orden importa en el EXCEPT: "A menos B" no es "B menos A". En el UNION y el INTERSECT, cambiar el orden no cambia el conjunto.',
      'Alternativas: el INTERSECT equivale a un JOIN o a un `IN`; el EXCEPT equivale a `NOT IN`, `NOT EXISTS` o a un LEFT JOIN con IS NULL. Cuidado con el `NOT IN`: si la lista tiene un NULL, no devuelve nada. El EXCEPT no tiene esa trampa.',
    ],
    tip: 'Con tres o más consultas, la prioridad cambia de banco en banco. SQLite las aplica de izquierda a derecha, todas con la misma prioridad. En PostgreSQL, el INTERSECT va antes que el UNION y el EXCEPT.',
  },
  q1: {
    question: '¿Qué regla exige el UNION entre las dos consultas?',
    correct: 0,
    opts: [
      ['El mismo número de columnas, en el mismo orden, con tipos compatibles', 'Así es. Los nombres pueden ser distintos: valen los de la primera consulta.'],
      ['Los mismos nombres de columna', 'No tienen que ser iguales. El resultado usa los nombres de la primera consulta.'],
      ['La misma tabla en el FROM', 'Puede ser otra tabla. De hecho, esa es la principal utilidad del UNION.'],
    ],
  },
  m1: {
    prompt: 'Esta consulta da el error: "los SELECT no tienen el mismo número de columnas". ¿Cuál es el diagnóstico?',
    correct: 0,
    opts: [
      ['La primera consulta trae 2 columnas y la segunda trae 1. Las dos necesitan el mismo número, por ejemplo quitando cidade o agregando una columna a la segunda', 'Así es. Para apilar, las columnas deben coincidir una a una, en número y en tipo.'],
      ['El UNION no acepta la columna nome', 'Sí la acepta. La columna nome es de texto en las dos tablas.'],
      ['Falta un ORDER BY al final', 'El ORDER BY es opcional y no tiene relación con este error.'],
    ],
  },
  q2: {
    question: 'Hay 15 pedidos entregados y 3 pendientes. ¿Cuántas filas devuelve esta consulta, y cuántas devolvería con UNION en lugar de UNION ALL?',
    correct: 1,
    opts: [
      ['18 en los dos casos', 'UNION ALL devuelve 18, pero UNION quita las repetidas: cada cliente sale una sola vez.'],
      ['18 con UNION ALL y 10 con UNION', 'Así es. 15 + 3 = 18 filas apiladas. Sin repetidas, quedan los 10 clientes distintos.'],
      ['10 en los dos casos', 'UNION ALL no quita nada. Solo el UNION acorta la lista.'],
    ],
  },
  m2: {
    prompt: 'La dueña quiere la lista de las cantidades de los 18 pedidos entregados y pendientes, pero llegaron solo 7 filas. ¿Cuál es la causa?',
    correct: 1,
    opts: [
      ['Falta un WHERE para filtrar las cantidades', 'Los filtros de estado ya están. Lo que desapareció fueron filas, y no por un filtro.'],
      ['El UNION quita los valores repetidos (varios pedidos tienen cantidad 2, por ejemplo). Para mantener todos, usa UNION ALL', 'Así es. UNION compara filas enteras y descarta las iguales. UNION ALL mantiene todo.'],
      ['Falta un DISTINCT', 'El DISTINCT haría lo contrario: reduciría aún más. El UNION ya está quitando las repetidas.'],
    ],
  },
  q3: {
    question: '¿Qué consulta lista los productos que **nunca** fueron entregados?',
    correct: 0,
    opts: Q3_OPTS([
      'Así es. Los ids de productos menos los ids que aparecen en pedidos entregados. Quedan los que nunca fueron entregados.',
      'Está al revés: toma los productos entregados y quita los que existen en productos, es decir, todos. El resultado queda vacío.',
      'El INTERSECT devuelve lo contrario: justamente los productos que fueron entregados.',
    ]),
  },
  b1: {
    prompt: 'Arma la consulta: clientes que tienen un pedido entregado **y también** un pedido cancelado.',
    explain: 'INTERSECT se queda con los cliente_id que aparecen en las dos consultas: quien tuvo al menos un pedido entregado y al menos uno cancelado.',
    why: {
      UNION: 'UNION traería a quien tiene un pedido entregado o cancelado, y la pregunta quiere los dos al mismo tiempo.',
      EXCEPT: 'EXCEPT traería a quien tiene un pedido entregado pero no cancelado, lo contrario de lo que se quiere.',
    },
  },
  q4: {
    question: 'Esta consulta da un error de sintaxis. ¿Dónde debe ir el ORDER BY para ordenar toda la lista?',
    correct: 0,
    opts: [
      ['Al final, después del último SELECT', 'Así es. El ORDER BY vale para el resultado ya apilado, por eso solo puede aparecer una vez, al final.'],
      ['En cada SELECT, repetido en los dos', 'Cada parte no puede tener su propio ORDER BY. Ordenaría solo un pedazo, y el banco lo rechaza.'],
      ['No se puede ordenar el resultado de un UNION', 'Sí se puede: basta un ORDER BY al final, usando los nombres de columna de la primera consulta.'],
    ],
  },
  s1: {
    prompt: 'Cartel de bienvenida: arma una lista única con los clientes de **Curitiba** y los productos de la categoría **Doce**. Muestra el nombre como **item** y una columna **tipo** con el texto fijo \'Cliente\' o \'Produto\', ordenados por tipo y luego por item.',
    hints: [
      'Son dos consultas apiladas con UNION, cada una con un filtro distinto.',
      "Cada SELECT trae dos columnas: el nombre y un texto fijo, como 'Cliente' o 'Produto'. Los alias item y tipo valen los de la primera consulta.",
      "`SELECT nome AS item, 'Cliente' AS tipo FROM clientes WHERE cidade = 'Curitiba' UNION SELECT nome, 'Produto' FROM produtos WHERE categoria = 'Doce' ORDER BY tipo, item;`",
    ],
  },
  s2: {
    prompt: 'Existencias con total: muestra las existencias sumadas por categoría (**categoria** y **total_estoque**) y, en una última fila, el texto \'Total geral\' con la suma de todo.',
    hints: [
      'La primera parte es un GROUP BY por categoría; la segunda es un SUM sin agrupar.',
      "Únelas con UNION ALL (el texto 'Total geral' ocupa el lugar de la categoría).",
      "`SELECT categoria, SUM(estoque) AS total_estoque FROM produtos GROUP BY categoria UNION ALL SELECT 'Total geral', SUM(estoque) FROM produtos;`",
    ],
  },
  s3: {
    prompt: '¿Quién probó los dos mundos? Muestra el nombre de los clientes que ya pidieron **Bebida** y también **Salgado**. La primera mitad (las bebidas) ya está lista.',
    hints: [
      'Falta la segunda mitad, igual a la primera, solo cambiando la categoría, y el operador entre las dos.',
      'El operador de "en las dos consultas" es INTERSECT.',
      "Después del WHERE de las bebidas, agrega: INTERSECT, el mismo SELECT con los dos JOINs y WHERE pr.categoria = 'Salgado'.",
    ],
  },
  s4: {
    prompt: 'Menú detenido: ¿qué productos nunca tuvieron un pedido **entregado**? Muestra **id** y **nome**, en orden de nombre.',
    hints: [
      'Es "todos los productos menos los entregados": EXCEPT.',
      "El lado derecho une produtos con pedidos y filtra ped.status = 'entregue'. Las dos consultas deben traer id y nome.",
      "`SELECT id, nome FROM produtos EXCEPT SELECT pr.id, pr.nome FROM produtos pr JOIN pedidos ped ON ped.produto_id = pr.id WHERE ped.status = 'entregue' ORDER BY nome;`",
    ],
  },
  recap: [
    'UNION apila filas de dos consultas. Necesitan el mismo número de columnas, con tipos compatibles; los nombres vienen de la primera y el ORDER BY va al final.',
    'UNION quita repetidas (incluso dentro de una misma consulta). UNION ALL mantiene todo y es más rápido: úsalo para contar, para sumar o cuando no haya repetidas.',
    'INTERSECT es "en las dos listas", EXCEPT es "en la primera y no en la segunda". En el EXCEPT, el orden cambia el resultado.',
    'Entre bancos: Oracle llama MINUS al EXCEPT, y MySQL solo tiene INTERSECT y EXCEPT desde la 8.0.31. Alternativas: IN, NOT IN, JOIN.',
  ],
});

export const lesson: LocalizedLesson = { number: 18, pt, en, es };
