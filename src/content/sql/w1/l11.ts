import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 11: a ordem em que o SQL executa. O SQL é compartilhado nos 3 idiomas; só os textos mudam.

const SRC = {
  select: 'https://www.sqlite.org/lang_select.html',
  agg: 'https://www.sqlite.org/lang_aggfunc.html',
  pgOrder: 'https://www.postgresql.org/docs/current/queries-order.html',
  pgGroup: 'https://www.postgresql.org/docs/current/queries-table-expressions.html',
};

const EX_ALL =
  'SELECT categoria, COUNT(*) AS produtos FROM produtos WHERE estoque > 0 GROUP BY categoria HAVING COUNT(*) >= 3 ORDER BY produtos DESC LIMIT 2;';
const EX_ALIAS = 'SELECT nome, preco * 2 AS dobro FROM produtos ORDER BY dobro DESC;';
const EX_STEP = "SELECT cliente_id, COUNT(*) AS entregues FROM pedidos WHERE status = 'entregue' GROUP BY cliente_id;";
const CODE_Q2 = 'SELECT nome, preco * 2 AS dobro\nFROM produtos\nWHERE dobro > 15;';
const WRONG_M1 =
  'SELECT produto_id, SUM(quantidade) AS total\nFROM pedidos\nWHERE total > 5\nGROUP BY produto_id;';
const WRONG_M2 =
  'SELECT categoria, COUNT(*) AS total\nFROM produtos\nGROUP BY categoria\nHAVING preco > 8;';
const WRONG_M3 =
  'SELECT categoria, COUNT(*) AS total\nFROM produtos\nLIMIT 2\nGROUP BY categoria;';
const BUILD = [
  'SELECT',
  'produto_id, SUM(quantidade)',
  'FROM',
  'pedidos',
  'WHERE',
  "status = 'entregue'",
  'GROUP BY',
  'produto_id',
  'HAVING',
  'SUM(quantidade) > 3',
  'ORDER BY',
  'produto_id',
  ';',
];
const BUILD_X = ['LIMIT 1', 'DISTINCT'];

const S1_START = 'SELECT cliente_id, COUNT(*) AS entregues\nFROM pedidos\nGROUP BY cliente_id\nHAVING COUNT(*) > 1;';
const S1 =
  "SELECT cliente_id, COUNT(*) AS entregues FROM pedidos WHERE status = 'entregue' GROUP BY cliente_id HAVING COUNT(*) > 1;";
const S2 =
  "SELECT produto_id, SUM(quantidade) AS total FROM pedidos WHERE status = 'entregue' GROUP BY produto_id ORDER BY total DESC LIMIT 3;";
const S3 = 'SELECT cidade, COUNT(*) AS clientes FROM clientes GROUP BY cidade ORDER BY clientes DESC, cidade;';
const S4 =
  'SELECT categoria, SUM(estoque) AS total_estoque FROM produtos GROUP BY categoria HAVING SUM(estoque) > 150 ORDER BY total_estoque DESC;';

type Opt = [text: string, why: string];
const opts = (list: Opt[], correct: number) =>
  list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true } : {}) }));

interface Q {
  question: string;
  options: Opt[];
  correct: number;
}
interface M {
  prompt: string;
  options: Opt[];
  correct: number;
}
interface C {
  title: string;
  body: string[];
  tip?: string;
}
interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  fox: string;
  c1: C;
  c2: C;
  c3: C;
  q1: Q;
  m1: M;
  q2: Q;
  m2: M;
  b1: { prompt: string; explain: string };
  m3: M;
  q3: Q;
  s: { prompt: string; hints: string[] }[];
  recap: string[];
  sources: string[];
}

function make(t: T): Lesson {
  return {
    id: 'sql-w1-p11',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: [
      { label: t.sources[0], url: SRC.select },
      { label: t.sources[1], url: SRC.agg },
      { label: t.sources[2], url: SRC.pgOrder },
      { label: t.sources[3], url: SRC.pgGroup },
    ],
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept',
        id: 'c1',
        title: t.c1.title,
        body: t.c1.body,
        syntax: 'FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT',
        example: EX_ALL,
        tip: t.c1.tip,
      },
      { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.options, t.q1.correct) },
      {
        kind: 'concept',
        id: 'c2',
        title: t.c2.title,
        body: t.c2.body,
        example: EX_ALIAS,
        tip: t.c2.tip,
      },
      { kind: 'choice', id: 'q2', question: t.q2.question, code: CODE_Q2, options: opts(t.q2.options, t.q2.correct) },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: WRONG_M1, options: opts(t.m1.options, t.m1.correct) },
      { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: WRONG_M2, options: opts(t.m2.options, t.m2.correct) },
      {
        kind: 'concept',
        id: 'c3',
        title: t.c3.title,
        body: t.c3.body,
        example: EX_STEP,
        tip: t.c3.tip,
      },
      { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: BUILD, distractors: BUILD_X, explain: t.b1.explain },
      { kind: 'mistake', id: 'm3', prompt: t.m3.prompt, wrongCode: WRONG_M3, options: opts(t.m3.options, t.m3.correct) },
      { kind: 'choice', id: 'q3', question: t.q3.question, options: opts(t.q3.options, t.q3.correct) },
      { kind: 'sql', id: 's1', prompt: t.s[0].prompt, starter: S1_START, solution: S1, hints: t.s[0].hints },
      { kind: 'sql', id: 's2', prompt: t.s[1].prompt, solution: S2, ordered: true, hints: t.s[1].hints },
      { kind: 'sql', id: 's3', prompt: t.s[2].prompt, solution: S3, ordered: true, hints: t.s[2].hints },
      { kind: 'sql', id: 's4', prompt: t.s[3].prompt, solution: S4, ordered: true, hints: t.s[3].hints },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt = make({
  title: 'Por Dentro da Consulta',
  subtitle: 'A ordem em que o SQL executa e como depurar passo a passo',
  objectives: [
    'Conhecer a ordem lógica: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT',
    'Explicar por que apelido do SELECT não funciona no WHERE mas funciona no ORDER BY',
    'Saber que o SQLite é mais permissivo com apelidos que outros bancos',
    'Depurar uma consulta construindo-a em etapas',
  ],
  sources: [
    'SQLite: SELECT (etapas de uma consulta)',
    'SQLite: funções de agregação',
    'PostgreSQL: ORDER BY',
    'PostgreSQL: GROUP BY e HAVING',
  ],
  fox: 'Escrevi uma consulta que parecia perfeita e o banco reclamou do meu apelido. Descobri que ele lê a consulta em outra ordem do que eu escrevo. Vamos entender essa ordem.',
  c1: {
    title: 'Você escreve numa ordem, o banco executa em outra',
    body: [
      'A consulta é escrita começando por `SELECT`, mas o banco a **executa** assim: `FROM` (de onde vêm as linhas), `WHERE` (descarta linhas), `GROUP BY` (forma grupos), `HAVING` (descarta grupos), `SELECT` (calcula as colunas e apelidos), `ORDER BY` (ordena) e `LIMIT` (corta).',
      'Por que saber isso? Porque quase todo erro "estranho" vem daí: um filtro no lugar errado, um apelido usado cedo demais, um corte feito antes de ordenar.',
      'Repare no exemplo: primeiro tiram-se os produtos sem estoque, depois agrupa-se por categoria, depois ficam só os grupos com 3 ou mais, só então o `SELECT` cria o apelido `produtos`, e por fim ordena e corta em 2.',
    ],
    tip: 'Decore o refrão: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. Ele resolve metade das dúvidas.',
  },
  q1: {
    question: 'Numa consulta com WHERE e HAVING, qual deles o banco aplica primeiro?',
    correct: 0,
    options: [
      ['O WHERE, porque ele descarta linhas antes de formar os grupos', 'Isso. Primeiro as linhas são filtradas, depois agrupadas, depois os grupos são filtrados pelo HAVING.'],
      ['O HAVING, porque ele fica mais perto do fim da consulta escrita', 'A posição no texto engana. A ordem de execução é FROM, WHERE, GROUP BY, HAVING.'],
      ['Os dois ao mesmo tempo', 'Eles agem em momentos diferentes, e é por isso que o HAVING consegue usar COUNT e o WHERE não.'],
    ],
  },
  c2: {
    title: 'Apelidos: quem já os conhece?',
    body: [
      'O apelido nasce na etapa do `SELECT`. Quem roda **antes** dele, como o `WHERE`, ainda não o conhece. Quem roda **depois**, como o `ORDER BY`, já pode usá-lo.',
      'No padrão do SQL e no PostgreSQL, `WHERE dobro > 15` dá erro de coluna inexistente. A saída é repetir a conta: `WHERE preco * 2 > 15`. Já `ORDER BY dobro` funciona.',
      'Aviso: o **SQLite é mais permissivo**. Ele aceita apelido no WHERE, no GROUP BY e no HAVING. Funciona aqui, mas o mesmo código quebra em outros bancos. Para aprender o jeito portátil, repita a expressão no WHERE.',
      'Já funções de agregação como `SUM` nunca podem ficar no WHERE, em banco nenhum, nem por apelido.',
    ],
    tip: 'Em outros bancos: o MySQL aceita apelido no GROUP BY, no HAVING e no ORDER BY; o PostgreSQL, no GROUP BY e no ORDER BY; o SQL Server, só no ORDER BY. Nenhum deles aceita no WHERE.',
  },
  q2: {
    question: 'Essa consulta roda sem erro no SQLite. O que acontece se você a levar para o PostgreSQL?',
    correct: 1,
    options: [
      ['Roda igual, o apelido é padrão em qualquer lugar', 'Não é. O SQLite é uma exceção generosa.'],
      ['Dá erro, porque o WHERE roda antes do SELECT e não conhece "dobro"', 'Isso. Para ficar portátil, escreva WHERE preco * 2 > 15.'],
      ['Roda, mas devolve zero linhas', 'Não devolve vazio: o banco recusa a consulta com erro de coluna inexistente.'],
    ],
  },
  m1: {
    prompt: 'A dona quer os produtos com mais de 5 unidades vendidas, mas a consulta dá erro. Qual é o diagnóstico?',
    correct: 0,
    options: [
      ['O WHERE roda antes do agrupamento, então a soma ainda não existe; o filtro de resultado de SUM vai no HAVING', 'Exato. Troque por GROUP BY produto_id HAVING SUM(quantidade) > 5. Nem o apelido total nem o SUM funcionam no WHERE.'],
      ['Falta um ORDER BY', 'A ordenação não tem relação com o erro.'],
      ['SUM só funciona com texto', 'SUM soma números, e quantidade é número.'],
    ],
  },
  m2: {
    prompt: 'No SQLite essa consulta roda e traz só "Doce", sem o erro que outros bancos dariam. Por que o resultado é perigoso?',
    correct: 2,
    options: [
      ['Porque HAVING só aceita texto', 'HAVING aceita qualquer condição de grupo.'],
      ['Porque o HAVING sempre devolve uma linha só', 'Devolve quantos grupos passarem no teste.'],
      ['Porque preco não é do grupo: o SQLite avalia o preço de uma linha qualquer de cada categoria. O certo é WHERE preco > 8, antes de agrupar', 'Exato. HAVING deve falar do grupo (como AVG(preco) > 8). Uma condição sobre cada linha é WHERE.'],
    ],
  },
  c3: {
    title: 'Depurar é construir em etapas',
    body: [
      'Quando uma consulta dá resultado estranho, não tente adivinhar: rode as etapas na ordem de execução. Primeiro só `FROM`, depois acrescente o `WHERE`, depois o `GROUP BY`, e assim por diante.',
      'A cada etapa olhe as linhas: "são as que eu esperava?". O primeiro passo em que o resultado foge do esperado mostra onde está o erro.',
      'O exemplo mostra a etapa do meio: pedidos entregues, agrupados por cliente. Falta só o HAVING.',
    ],
    tip: 'Dica de ofício: comece com SELECT * FROM tabela WHERE ... para ver as linhas, e só depois troque o * pelas colunas e agregações.',
  },
  b1: {
    prompt: 'Monte na ordem em que se escreve: produtos entregues com mais de 3 unidades somadas, por produto, ordenados por produto_id.',
    explain: 'A ordem escrita segue a ordem de execução (menos o SELECT, que vem primeiro só por convenção): WHERE antes do GROUP BY, HAVING depois, ORDER BY por último.',
  },
  m3: {
    prompt: 'Essa consulta dá erro de sintaxe. O que está errado?',
    correct: 1,
    options: [
      ['GROUP BY não pode ficar sem WHERE', 'Pode: WHERE é opcional.'],
      ['LIMIT é a última etapa e deve vir depois do GROUP BY, sem atropelar a ordem', 'Isso. As cláusulas têm ordem fixa e LIMIT é a última: GROUP BY, HAVING, ORDER BY e só então LIMIT.'],
      ['Falta aspas em categoria', 'Nomes de coluna não levam aspas.'],
    ],
  },
  q3: {
    question: 'Você pede "os 3 produtos mais vendidos". Qual é a ordem correta das etapas finais?',
    correct: 0,
    options: [
      ['Ordenar do maior para o menor (ORDER BY ... DESC) e só então cortar com LIMIT 3', 'Isso. O LIMIT é a última etapa, então precisa receber a lista já ordenada.'],
      ['Cortar 3 linhas com LIMIT e depois ordenar essas 3', 'Seriam 3 linhas quaisquer, ordenadas depois. Não são as 3 mais vendidas.'],
      ['Tanto faz, o banco decide a ordem', 'O banco segue sempre a mesma ordem lógica: ORDER BY vem antes de LIMIT.'],
    ],
  },
  s: [
    { prompt: 'A consulta abaixo deveria listar os clientes com **mais de 1 pedido entregue**, mas está contando todos os pedidos. Corrija para contar só os **entregues**.', hints: ['Falta uma etapa de filtro de linhas.', "O WHERE vem depois do FROM e antes do GROUP BY.", "Acrescente WHERE status = 'entregue' antes do GROUP BY."] },
    { prompt: 'Quadro da parede: os **3 produtos mais vendidos** entre os pedidos entregues. Mostre **produto_id** e a soma de quantidade como **total**, do maior para o menor.', hints: ['Etapas: FROM, WHERE, GROUP BY, SELECT, ORDER BY, LIMIT.', "WHERE status = 'entregue', GROUP BY produto_id, ORDER BY total DESC (o apelido funciona no ORDER BY).", "SELECT produto_id, SUM(quantidade) AS total FROM pedidos WHERE status = 'entregue' GROUP BY produto_id ORDER BY total DESC LIMIT 3;"] },
    { prompt: 'Ranking de cidades: mostre **cidade** e a contagem de clientes como **clientes**, da cidade com mais clientes para a com menos. Em caso de empate, ordem alfabética da cidade.', hints: ['Dois critérios no ORDER BY, separados por vírgula.', 'ORDER BY clientes DESC, cidade.', 'SELECT cidade, COUNT(*) AS clientes FROM clientes GROUP BY cidade ORDER BY clientes DESC, cidade;'] },
    { prompt: 'Quais categorias têm **mais de 150 unidades em estoque** somando os produtos? Mostre **categoria** e a soma como **total_estoque**, da maior para a menor.', hints: ['A soma por categoria pede GROUP BY.', 'O filtro sobre a soma é HAVING, repetindo a expressão: HAVING SUM(estoque) > 150.', 'SELECT categoria, SUM(estoque) AS total_estoque FROM produtos GROUP BY categoria HAVING SUM(estoque) > 150 ORDER BY total_estoque DESC;'] },
  ],
  recap: [
    'O banco executa: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. Escrever e executar são ordens diferentes.',
    'Apelido nasce no SELECT: o ORDER BY usa, o padrão do SQL não deixa o WHERE usar. O SQLite deixa, mas isso não é portátil.',
    'Resultado de agregação só se filtra no HAVING; condição de linha vai no WHERE.',
    'Para depurar, rode a consulta em etapas e confira as linhas a cada etapa.',
  ],
});

const en = make({
  title: 'Inside the Query',
  subtitle: 'The order SQL runs things, and how to debug step by step',
  objectives: [
    'Know the logical order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT',
    'Explain why a SELECT alias fails in WHERE but works in ORDER BY',
    'Know that SQLite is more permissive with aliases than other databases',
    'Debug a query by building it in steps',
  ],
  sources: [
    'SQLite: SELECT (query stages)',
    'SQLite: aggregate functions',
    'PostgreSQL: ORDER BY',
    'PostgreSQL: GROUP BY and HAVING',
  ],
  fox: 'I wrote a query that looked perfect and the database complained about my alias. It turns out it reads the query in a different order than I write it. Let us learn that order.',
  c1: {
    title: 'You write in one order, the database runs in another',
    body: [
      'A query is written starting with `SELECT`, but the database **runs** it like this: `FROM` (where rows come from), `WHERE` (drops rows), `GROUP BY` (forms groups), `HAVING` (drops groups), `SELECT` (computes columns and aliases), `ORDER BY` (sorts) and `LIMIT` (cuts).',
      'Why know this? Because almost every "strange" error comes from here: a filter in the wrong place, an alias used too early, a cut made before sorting.',
      'Look at the example: first products with no stock are removed, then rows are grouped by category, then only groups with 3 or more stay, only then `SELECT` creates the alias `produtos`, and finally it sorts and cuts to 2. (The table names are in Portuguese because the café is Brazilian.)',
    ],
    tip: 'Memorize the chant: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. It solves half of your doubts.',
  },
  q1: {
    question: 'In a query with WHERE and HAVING, which one does the database apply first?',
    correct: 0,
    options: [
      ['WHERE, because it drops rows before groups are formed', 'Yes. First rows are filtered, then grouped, then groups are filtered by HAVING.'],
      ['HAVING, because it is closer to the end of the written query', 'The position in the text is misleading. The run order is FROM, WHERE, GROUP BY, HAVING.'],
      ['Both at the same time', 'They act at different moments, and that is why HAVING can use COUNT and WHERE cannot.'],
    ],
  },
  c2: {
    title: 'Aliases: who already knows them?',
    body: [
      'The alias is born at the `SELECT` stage. Whoever runs **before** it, like `WHERE`, does not know it yet. Whoever runs **after**, like `ORDER BY`, can use it.',
      'In standard SQL and in PostgreSQL, `WHERE dobro > 15` fails with a missing-column error. The way out is to repeat the calculation: `WHERE preco * 2 > 15`. But `ORDER BY dobro` works.',
      'Warning: **SQLite is more permissive**. It accepts aliases in WHERE, GROUP BY and HAVING. It works here, but the same code breaks in other databases. To learn the portable way, repeat the expression in WHERE.',
      'Aggregate functions like `SUM` can never go in WHERE, in any database, not even through an alias.',
    ],
    tip: 'In other databases: MySQL accepts aliases in GROUP BY, HAVING and ORDER BY; PostgreSQL in GROUP BY and ORDER BY; SQL Server only in ORDER BY. None of them accepts them in WHERE.',
  },
  q2: {
    question: 'This query runs with no error in SQLite. What happens if you take it to PostgreSQL?',
    correct: 1,
    options: [
      ['It runs the same, aliases are standard everywhere', 'They are not. SQLite is a generous exception.'],
      ['It fails, because WHERE runs before SELECT and does not know "dobro"', 'Yes. To make it portable, write WHERE preco * 2 > 15.'],
      ['It runs, but returns zero rows', 'It does not return empty: the database rejects the query with a missing-column error.'],
    ],
  },
  m1: {
    prompt: 'The owner wants products with more than 5 units sold, but the query fails. What is the diagnosis?',
    correct: 0,
    options: [
      ['WHERE runs before grouping, so the sum does not exist yet; the filter on the SUM result goes in HAVING', 'Exactly. Change it to GROUP BY produto_id HAVING SUM(quantidade) > 5. Neither the alias total nor SUM works in WHERE.'],
      ['An ORDER BY is missing', 'Sorting has nothing to do with the error.'],
      ['SUM only works with text', 'SUM adds numbers, and quantidade is a number.'],
    ],
  },
  m2: {
    prompt: 'In SQLite this query runs and returns only "Doce", with none of the error other databases would give. Why is the result dangerous?',
    correct: 2,
    options: [
      ['Because HAVING only accepts text', 'HAVING accepts any group condition.'],
      ['Because HAVING always returns a single row', 'It returns as many groups as pass the test.'],
      ['Because preco does not belong to the group: SQLite checks the price of some row of each category. The right way is WHERE preco > 8, before grouping', 'Exactly. HAVING should talk about the group (like AVG(preco) > 8). A condition on each row is WHERE.'],
    ],
  },
  c3: {
    title: 'Debugging means building in steps',
    body: [
      'When a query gives a strange result, do not guess: run the stages in execution order. First only `FROM`, then add `WHERE`, then `GROUP BY`, and so on.',
      'At each stage look at the rows: "are these the ones I expected?". The first step where the result drifts shows where the error is.',
      'The example shows the middle stage: delivered orders, grouped by customer. Only the HAVING is missing.',
    ],
    tip: 'Pro tip: start with SELECT * FROM table WHERE ... to see the rows, and only later swap the * for the columns and aggregates.',
  },
  b1: {
    prompt: 'Build in written order: delivered orders with more than 3 units summed, per product, sorted by produto_id.',
    explain: 'The written order follows the run order (except SELECT, which comes first only by convention): WHERE before GROUP BY, HAVING after, ORDER BY last.',
  },
  m3: {
    prompt: 'This query gives a syntax error. What is wrong?',
    correct: 1,
    options: [
      ['GROUP BY cannot be used without WHERE', 'It can: WHERE is optional.'],
      ['LIMIT is the last stage and must come after GROUP BY, without breaking the order', 'Yes. The clauses have a fixed order and LIMIT is last: GROUP BY, HAVING, ORDER BY and only then LIMIT.'],
      ['Quotes are missing around categoria', 'Column names do not take quotes.'],
    ],
  },
  q3: {
    question: 'You ask for "the 3 best-selling products". What is the right order for the final stages?',
    correct: 0,
    options: [
      ['Sort from highest to lowest (ORDER BY ... DESC) and only then cut with LIMIT 3', 'Yes. LIMIT is the last stage, so it must receive the list already sorted.'],
      ['Cut 3 rows with LIMIT and then sort those 3', 'That would be 3 random rows, sorted afterwards. Not the 3 best sellers.'],
      ['It does not matter, the database decides', 'The database always follows the same logical order: ORDER BY comes before LIMIT.'],
    ],
  },
  s: [
    { prompt: 'The query below should list customers with **more than 1 delivered order**, but it counts every order. Fix it to count only the **delivered** ones.', hints: ['A row-filtering stage is missing.', 'WHERE comes after FROM and before GROUP BY.', "Add WHERE status = 'entregue' before GROUP BY."] },
    { prompt: 'Wall board: the **3 best-selling products** among delivered orders. Show **produto_id** and the sum of quantidade as **total**, from highest to lowest.', hints: ['Stages: FROM, WHERE, GROUP BY, SELECT, ORDER BY, LIMIT.', "WHERE status = 'entregue', GROUP BY produto_id, ORDER BY total DESC (the alias works in ORDER BY).", "SELECT produto_id, SUM(quantidade) AS total FROM pedidos WHERE status = 'entregue' GROUP BY produto_id ORDER BY total DESC LIMIT 3;"] },
    { prompt: 'City ranking: show **cidade** and the customer count as **clientes**, from the city with most customers to the one with least. For ties, sort the city alphabetically.', hints: ['Two ORDER BY criteria, separated by a comma.', 'ORDER BY clientes DESC, cidade.', 'SELECT cidade, COUNT(*) AS clientes FROM clientes GROUP BY cidade ORDER BY clientes DESC, cidade;'] },
    { prompt: 'Which categories have **more than 150 units in stock** adding up their products? Show **categoria** and the sum as **total_estoque**, from highest to lowest.', hints: ['A sum per category needs GROUP BY.', 'The filter on the sum is HAVING, repeating the expression: HAVING SUM(estoque) > 150.', 'SELECT categoria, SUM(estoque) AS total_estoque FROM produtos GROUP BY categoria HAVING SUM(estoque) > 150 ORDER BY total_estoque DESC;'] },
  ],
  recap: [
    'The database runs: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. Writing order and run order differ.',
    'An alias is born in SELECT: ORDER BY can use it, standard SQL does not let WHERE use it. SQLite does, but that is not portable.',
    'Filter an aggregate result only in HAVING; row conditions go in WHERE.',
    'To debug, run the query in stages and check the rows at each stage.',
  ],
});

const es = make({
  title: 'Por Dentro de la Consulta',
  subtitle: 'El orden en que se ejecuta el SQL y cómo depurar paso a paso',
  objectives: [
    'Conocer el orden lógico: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT',
    'Explicar por qué un alias del SELECT no funciona en el WHERE pero sí en el ORDER BY',
    'Saber que SQLite es más permisivo con los alias que otros bancos',
    'Depurar una consulta construyéndola por etapas',
  ],
  sources: [
    'SQLite: SELECT (etapas de una consulta)',
    'SQLite: funciones de agregación',
    'PostgreSQL: ORDER BY',
    'PostgreSQL: GROUP BY y HAVING',
  ],
  fox: 'Escribí una consulta que parecía perfecta y el banco se quejó de mi alias. Resulta que lee la consulta en un orden distinto al que yo la escribo. Vamos a entender ese orden.',
  c1: {
    title: 'Tú escribes en un orden, el banco ejecuta en otro',
    body: [
      'La consulta se escribe empezando por `SELECT`, pero el banco la **ejecuta** así: `FROM` (de dónde vienen las filas), `WHERE` (descarta filas), `GROUP BY` (forma grupos), `HAVING` (descarta grupos), `SELECT` (calcula columnas y alias), `ORDER BY` (ordena) y `LIMIT` (corta).',
      '¿Por qué saberlo? Porque casi todo error "raro" viene de aquí: un filtro en el lugar equivocado, un alias usado demasiado pronto, un corte hecho antes de ordenar.',
      'Mira el ejemplo: primero se quitan los productos sin stock, luego se agrupa por categoría, luego quedan solo los grupos con 3 o más, recién entonces el `SELECT` crea el alias `produtos`, y al final ordena y corta en 2. (Los nombres de las tablas están en portugués porque el café es brasileño.)',
    ],
    tip: 'Memoriza el estribillo: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. Resuelve la mitad de las dudas.',
  },
  q1: {
    question: 'En una consulta con WHERE y HAVING, ¿cuál aplica primero el banco?',
    correct: 0,
    options: [
      ['El WHERE, porque descarta filas antes de formar los grupos', 'Sí. Primero se filtran las filas, luego se agrupan, luego los grupos se filtran con HAVING.'],
      ['El HAVING, porque está más cerca del final de la consulta escrita', 'La posición en el texto engaña. El orden de ejecución es FROM, WHERE, GROUP BY, HAVING.'],
      ['Los dos al mismo tiempo', 'Actúan en momentos distintos, y por eso el HAVING puede usar COUNT y el WHERE no.'],
    ],
  },
  c2: {
    title: 'Alias: ¿quién ya los conoce?',
    body: [
      'El alias nace en la etapa del `SELECT`. Quien corre **antes**, como el `WHERE`, todavía no lo conoce. Quien corre **después**, como el `ORDER BY`, ya puede usarlo.',
      'En el SQL estándar y en PostgreSQL, `WHERE dobro > 15` da error de columna inexistente. La salida es repetir el cálculo: `WHERE preco * 2 > 15`. En cambio `ORDER BY dobro` funciona.',
      'Aviso: **SQLite es más permisivo**. Acepta alias en el WHERE, el GROUP BY y el HAVING. Aquí funciona, pero el mismo código se rompe en otros bancos. Para aprender la forma portable, repite la expresión en el WHERE.',
      'Las funciones de agregación como `SUM` nunca pueden ir en el WHERE, en ningún banco, ni siquiera mediante un alias.',
    ],
    tip: 'En otros bancos: MySQL acepta alias en GROUP BY, HAVING y ORDER BY; PostgreSQL en GROUP BY y ORDER BY; SQL Server solo en ORDER BY. Ninguno los acepta en WHERE.',
  },
  q2: {
    question: 'Esta consulta corre sin error en SQLite. ¿Qué pasa si la llevas a PostgreSQL?',
    correct: 1,
    options: [
      ['Corre igual, los alias son estándar en todas partes', 'No lo son. SQLite es una excepción generosa.'],
      ['Da error, porque el WHERE corre antes del SELECT y no conoce "dobro"', 'Sí. Para hacerla portable, escribe WHERE preco * 2 > 15.'],
      ['Corre, pero devuelve cero filas', 'No devuelve vacío: el banco rechaza la consulta con error de columna inexistente.'],
    ],
  },
  m1: {
    prompt: 'La dueña quiere los productos con más de 5 unidades vendidas, pero la consulta da error. ¿Cuál es el diagnóstico?',
    correct: 0,
    options: [
      ['El WHERE corre antes de agrupar, así que la suma aún no existe; el filtro sobre el resultado de SUM va en el HAVING', 'Exacto. Cámbialo por GROUP BY produto_id HAVING SUM(quantidade) > 5. Ni el alias total ni SUM funcionan en el WHERE.'],
      ['Falta un ORDER BY', 'El orden no tiene relación con el error.'],
      ['SUM solo funciona con texto', 'SUM suma números, y quantidade es un número.'],
    ],
  },
  m2: {
    prompt: 'En SQLite esta consulta corre y trae solo "Doce", sin el error que darían otros bancos. ¿Por qué el resultado es peligroso?',
    correct: 2,
    options: [
      ['Porque HAVING solo acepta texto', 'HAVING acepta cualquier condición de grupo.'],
      ['Porque HAVING siempre devuelve una sola fila', 'Devuelve tantos grupos como pasen la prueba.'],
      ['Porque preco no es del grupo: SQLite evalúa el precio de una fila cualquiera de cada categoría. Lo correcto es WHERE preco > 8, antes de agrupar', 'Exacto. HAVING debe hablar del grupo (como AVG(preco) > 8). Una condición sobre cada fila es WHERE.'],
    ],
  },
  c3: {
    title: 'Depurar es construir por etapas',
    body: [
      'Cuando una consulta da un resultado raro, no adivines: ejecuta las etapas en el orden de ejecución. Primero solo `FROM`, luego agrega el `WHERE`, luego el `GROUP BY`, y así sucesivamente.',
      'En cada etapa mira las filas: "¿son las que esperaba?". El primer paso en que el resultado se desvía muestra dónde está el error.',
      'El ejemplo muestra la etapa del medio: pedidos entregados, agrupados por cliente. Solo falta el HAVING.',
    ],
    tip: 'Consejo de oficio: empieza con SELECT * FROM tabla WHERE ... para ver las filas, y solo después cambia el * por las columnas y agregaciones.',
  },
  b1: {
    prompt: 'Arma en el orden en que se escribe: pedidos entregados con más de 3 unidades sumadas, por producto, ordenados por produto_id.',
    explain: 'El orden escrito sigue el orden de ejecución (salvo SELECT, que va primero solo por convención): WHERE antes del GROUP BY, HAVING después, ORDER BY al final.',
  },
  m3: {
    prompt: 'Esta consulta da error de sintaxis. ¿Qué está mal?',
    correct: 1,
    options: [
      ['GROUP BY no puede ir sin WHERE', 'Puede: el WHERE es opcional.'],
      ['LIMIT es la última etapa y debe ir después del GROUP BY, sin romper el orden', 'Sí. Las cláusulas tienen orden fijo y LIMIT es la última: GROUP BY, HAVING, ORDER BY y solo entonces LIMIT.'],
      ['Faltan comillas en categoria', 'Los nombres de columna no llevan comillas.'],
    ],
  },
  q3: {
    question: 'Pides "los 3 productos más vendidos". ¿Cuál es el orden correcto de las etapas finales?',
    correct: 0,
    options: [
      ['Ordenar de mayor a menor (ORDER BY ... DESC) y solo entonces cortar con LIMIT 3', 'Sí. LIMIT es la última etapa, así que debe recibir la lista ya ordenada.'],
      ['Cortar 3 filas con LIMIT y luego ordenar esas 3', 'Serían 3 filas cualesquiera, ordenadas después. No son los 3 más vendidos.'],
      ['Da igual, el banco decide el orden', 'El banco siempre sigue el mismo orden lógico: ORDER BY viene antes de LIMIT.'],
    ],
  },
  s: [
    { prompt: 'La consulta de abajo debería listar los clientes con **más de 1 pedido entregado**, pero cuenta todos los pedidos. Corrígela para contar solo los **entregados**.', hints: ['Falta una etapa de filtro de filas.', 'El WHERE va después del FROM y antes del GROUP BY.', "Agrega WHERE status = 'entregue' antes del GROUP BY."] },
    { prompt: 'Cuadro de la pared: los **3 productos más vendidos** entre los pedidos entregados. Muestra **produto_id** y la suma de quantidade como **total**, de mayor a menor.', hints: ['Etapas: FROM, WHERE, GROUP BY, SELECT, ORDER BY, LIMIT.', "WHERE status = 'entregue', GROUP BY produto_id, ORDER BY total DESC (el alias funciona en el ORDER BY).", "SELECT produto_id, SUM(quantidade) AS total FROM pedidos WHERE status = 'entregue' GROUP BY produto_id ORDER BY total DESC LIMIT 3;"] },
    { prompt: 'Ranking de ciudades: muestra **cidade** y el conteo de clientes como **clientes**, de la ciudad con más clientes a la que tiene menos. En caso de empate, orden alfabético de la ciudad.', hints: ['Dos criterios en el ORDER BY, separados por coma.', 'ORDER BY clientes DESC, cidade.', 'SELECT cidade, COUNT(*) AS clientes FROM clientes GROUP BY cidade ORDER BY clientes DESC, cidade;'] },
    { prompt: '¿Qué categorías tienen **más de 150 unidades en stock** sumando sus productos? Muestra **categoria** y la suma como **total_estoque**, de mayor a menor.', hints: ['La suma por categoría pide GROUP BY.', 'El filtro sobre la suma es HAVING, repitiendo la expresión: HAVING SUM(estoque) > 150.', 'SELECT categoria, SUM(estoque) AS total_estoque FROM produtos GROUP BY categoria HAVING SUM(estoque) > 150 ORDER BY total_estoque DESC;'] },
  ],
  recap: [
    'El banco ejecuta: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. Orden de escritura y de ejecución son distintos.',
    'El alias nace en el SELECT: el ORDER BY lo usa, el SQL estándar no deja usarlo en el WHERE. SQLite sí lo deja, pero no es portable.',
    'El resultado de una agregación solo se filtra en el HAVING; la condición de fila va en el WHERE.',
    'Para depurar, ejecuta la consulta por etapas y revisa las filas en cada etapa.',
  ],
});

export const lesson: LocalizedLesson = { number: 11, pt, en, es };
