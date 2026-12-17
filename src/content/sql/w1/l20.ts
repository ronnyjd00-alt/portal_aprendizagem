import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 20: CTEs (WITH): legibilidade, várias CTEs, recursiva.
// O SQL é compartilhado nos 3 idiomas (nomes canônicos em português; o banco é traduzido por idioma).

const SRC = [
  'https://www.sqlite.org/lang_with.html',
  'https://www.sqlite.org/lang_select.html',
  'https://www.postgresql.org/docs/current/queries-with.html',
  'https://www.postgresql.org/docs/current/queries-table-expressions.html',
];

const GASTO =
  "SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id";
const DIAS =
  "WITH RECURSIVE dias(dia) AS (SELECT '2026-11-01' UNION ALL SELECT date(dia, '+1 day') FROM dias WHERE dia < '2026-11-07')";

const C1_SYN =
  'WITH totais AS (SELECT cliente_id, SUM(quantidade) AS unidades FROM pedidos GROUP BY cliente_id) SELECT * FROM totais;';
const C1_EX =
  "WITH totais AS (\n  SELECT cliente_id, SUM(quantidade) AS unidades\n  FROM pedidos\n  WHERE status = 'entregue'\n  GROUP BY cliente_id\n)\nSELECT c.nome, t.unidades\nFROM clientes c\nJOIN totais t ON t.cliente_id = c.id\nORDER BY t.unidades DESC;";
const C2_SYN = 'WITH a AS (SELECT ...), b AS (SELECT ... FROM a) SELECT ... FROM b;';
const C2_EX =
  "WITH vendas AS (\n  SELECT produto_id, SUM(quantidade) AS unidades\n  FROM pedidos\n  WHERE status = 'entregue'\n  GROUP BY produto_id\n),\nmedia AS (\n  SELECT AVG(unidades) AS valor_medio FROM vendas\n)\nSELECT pr.nome, v.unidades\nFROM vendas v\nJOIN produtos pr ON pr.id = v.produto_id\nWHERE v.unidades > (SELECT valor_medio FROM media)\nORDER BY v.unidades DESC;";
const C3_SYN = 'WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 5) SELECT n FROM seq;';
const C3_EX = `${DIAS.replace('(SELECT', '(\n  SELECT').replace(' UNION ALL SELECT', '\n  UNION ALL\n  SELECT').replace(' FROM dias WHERE', '\n  FROM dias WHERE').replace("'2026-11-07')", "'2026-11-07'\n)")}\nSELECT dia FROM dias;`;

const Q3_CODE = `${DIAS}\nSELECT dia FROM dias;`;
const WRONG_M1 =
  'WITH gasto AS (SELECT cliente_id, SUM(quantidade) AS unidades FROM pedidos GROUP BY cliente_id)\nWITH media AS (SELECT AVG(unidades) AS valor_medio FROM gasto)\nSELECT * FROM media;';
const WRONG_M2 =
  'WITH vendas AS (SELECT produto_id, SUM(quantidade) AS unidades FROM pedidos GROUP BY produto_id)\nSELECT * FROM vendas;\n\nSELECT * FROM vendas WHERE unidades > 5;';

const S1 = `WITH gasto AS (${GASTO}) SELECT c.nome, g.total_gasto FROM clientes c JOIN gasto g ON g.cliente_id = c.id WHERE g.total_gasto > 30 ORDER BY g.total_gasto DESC;`;
const S2 = `WITH gasto AS (${GASTO}), media AS (SELECT AVG(total_gasto) AS valor_medio FROM gasto) SELECT c.nome, g.total_gasto FROM gasto g JOIN clientes c ON c.id = g.cliente_id WHERE g.total_gasto > (SELECT valor_medio FROM media) ORDER BY g.total_gasto DESC;`;
const S3 = `${DIAS} SELECT d.dia, COUNT(p.id) AS pedidos_no_dia FROM dias d LEFT JOIN pedidos p ON p.data = d.dia GROUP BY d.dia ORDER BY d.dia;`;
const S4 = `${DIAS} SELECT d.dia FROM dias d LEFT JOIN pedidos p ON p.data = d.dia WHERE p.id IS NULL ORDER BY d.dia;`;

const B1_ANSWER = [
  'WITH', 'bebidas', 'AS', '(', 'SELECT', 'nome', ',', 'preco', 'FROM', 'produtos', 'WHERE', 'categoria', '=', "'Bebida'", ')',
  'SELECT', 'nome', ',', 'preco', 'FROM', 'bebidas', 'WHERE', 'preco', '<', '8', 'ORDER', 'BY', 'preco', ';',
];

type Opt = [text: string, why: string];
const opts = (list: Opt[], correct: number) =>
  list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true } : {}) }));
interface Q { question: string; options: Opt[]; correct: number }
interface M { prompt: string; options: Opt[]; correct: number }
interface Cn { title: string; body: string[]; tip?: string }
interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  src: string[];
  fox: string;
  c1: Cn;
  c2: Cn;
  c3: Cn;
  q1: Q;
  q2: Q;
  q3: Q;
  m1: M;
  m2: M;
  b1: { prompt: string; explain: string; why: [string, string] };
  p: string[]; // prompts s1..s4
  hints: string[][];
  recap: string[];
}

// A última dica é a consulta inteira: vai entre crases para ser traduzida junto com o banco.
const H = (h: string[]) => h.map((x, i) => (i === h.length - 1 ? `\`${x}\`` : x));

function make(t: T): Lesson {
  return {
    id: 'sql-w1-p20',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      { kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body, syntax: C1_SYN, example: C1_EX, tip: t.c1.tip },
      { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.options, t.q1.correct) },
      { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: B1_ANSWER, distractors: ['RECURSIVE', 'AND'], distractorWhy: { RECURSIVE: t.b1.why[0], AND: t.b1.why[1] }, explain: t.b1.explain },
      { kind: 'sql', id: 's1', prompt: t.p[0], solution: S1, ordered: true, hints: H(t.hints[0]) },
      { kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body, syntax: C2_SYN, example: C2_EX, tip: t.c2.tip },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: WRONG_M1, options: opts(t.m1.options, t.m1.correct) },
      { kind: 'choice', id: 'q2', question: t.q2.question, options: opts(t.q2.options, t.q2.correct) },
      { kind: 'sql', id: 's2', prompt: t.p[1], solution: S2, ordered: true, hints: H(t.hints[1]) },
      { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: WRONG_M2, options: opts(t.m2.options, t.m2.correct) },
      { kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body, syntax: C3_SYN, example: C3_EX, tip: t.c3.tip },
      { kind: 'choice', id: 'q3', question: t.q3.question, code: Q3_CODE, options: opts(t.q3.options, t.q3.correct) },
      { kind: 'sql', id: 's3', prompt: t.p[2], solution: S3, ordered: true, hints: H(t.hints[2]) },
      { kind: 'sql', id: 's4', prompt: t.p[3], solution: S4, ordered: true, hints: H(t.hints[3]) },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt: T = {
  title: 'A Receita Organizada',
  subtitle: 'CTEs com WITH: consultas legíveis, várias CTEs e recursão',
  objectives: [
    'Escrever uma CTE com WITH e usá-la como se fosse uma tabela',
    'Combinar várias CTEs numa só consulta, uma usando a outra',
    'Comparar CTE e subconsulta no FROM e escolher a mais clara',
    'Usar uma CTE recursiva com condição de parada para gerar uma sequência de dias',
  ],
  src: ['SQLite: cláusula WITH (CTEs)', 'SQLite: SELECT', 'PostgreSQL: consultas WITH', 'PostgreSQL: expressões de tabela'],
  fox: 'A consulta da última fase ficou com parênteses dentro de parênteses, e até eu me perdi. Hoje a gente aprende a dar nome a cada etapa e a ler a consulta de cima para baixo, como uma receita.',
  c1: {
    title: 'WITH: dar nome a uma etapa',
    body: [
      'Uma **CTE** (expressão de tabela comum) é uma consulta com nome, escrita antes da consulta principal com `WITH nome AS (...)`. Depois, você usa esse nome como se fosse uma tabela.',
      'É a mesma ideia da subconsulta no FROM, mas em outra ordem: primeiro você prepara cada etapa e dá um nome a ela, depois monta o resultado final. A consulta se lê de cima para baixo, como uma receita, em vez de "de dentro para fora".',
      'A CTE **só existe durante essa consulta**. Quando ela termina, o nome some e nada fica salvo no banco. A vantagem prática: o nome pode ser usado **várias vezes** na consulta de baixo, sem copiar o código de novo, o que uma subconsulta no FROM não permite.',
    ],
    tip: 'Em outros bancos: o `WITH` funciona igual no SQLite, PostgreSQL, MySQL (8 ou mais novo) e SQL Server. Para guardar a consulta para sempre, o nome é outro, **view**, assunto do Mundo 4.',
  },
  c2: {
    title: 'Várias CTEs, uma usando a outra',
    body: [
      'Para mais de uma etapa, escreva **um único** `WITH` e separe as CTEs por **vírgula**: `WITH a AS (...), b AS (...)`. Não se repete a palavra `WITH`.',
      'A segunda CTE pode ler a primeira (como `media` lendo `vendas` no exemplo), mas a primeira não enxerga a que vem depois. A ordem importa: escreva primeiro as etapas que não dependem de ninguém.',
      'Quando usar cada forma? Subconsulta no WHERE para uma pergunta pequena e pontual. CTE quando a consulta tem etapas, quando o mesmo resultado é usado mais de uma vez, ou quando você precisa explicar o raciocínio a outra pessoa.',
    ],
  },
  c3: {
    title: 'CTE recursiva: a consulta que se chama',
    body: [
      'Uma CTE **recursiva** lê dela mesma. Ela tem duas partes unidas por `UNION ALL`: a **âncora** (a linha de partida) e a **parte recursiva** (que pega as linhas do passo anterior e gera as novas). O banco repete o passo até ele não produzir mais linhas.',
      'Para que serve? Para gerar sequências (os dias de uma semana, inclusive os dias sem venda) e para percorrer **hierarquias**, como chefe e funcionário ou categoria e subcategoria, sem escrever um `JOIN` para cada nível.',
      '**Sempre** ponha uma condição de parada (`WHERE dia < ...`). Sem ela, a consulta nunca termina. O PostgreSQL também exige a palavra `RECURSIVE` (o SQLite aceita com ou sem), e o SQL Server não usa essa palavra.',
    ],
    tip: "Em outros bancos: `date(dia, '+1 day')` é do SQLite. No PostgreSQL, com a coluna do tipo data, o dia seguinte seria `dia + 1`. O MySQL (8 ou mais novo) usa `WITH RECURSIVE` como aqui.",
  },
  q1: {
    question: 'Até quando existe uma CTE criada com `WITH totais AS (...)`?',
    correct: 1,
    options: [
      ['Para sempre: ela fica salva no banco como uma tabela', 'Isso seria uma tabela ou uma view. A CTE é temporária e não deixa nada salvo.'],
      ['Só durante a consulta que a contém', 'Isso. Terminou a consulta, o nome `totais` deixa de existir.'],
      ['Até você fechar o programa', 'Não depende do programa: a CTE vale apenas para a consulta em que foi escrita.'],
    ],
  },
  q2: {
    question: 'Você precisa do total por cliente duas vezes na mesma consulta (para listar e para tirar a média). Qual a vantagem da CTE sobre a subconsulta no FROM?',
    correct: 0,
    options: [
      ['A CTE é escrita uma vez e usada pelo nome quantas vezes precisar; a subconsulta teria de ser copiada', 'Isso. Menos código repetido, menos chance de uma cópia ficar diferente da outra e uma leitura mais clara.'],
      ['A CTE é sempre mais rápida', 'Não é regra. Em geral ela é só uma forma mais legível de escrever; a velocidade depende do banco e da consulta.'],
      ['A subconsulta no FROM não aceita GROUP BY', 'Aceita sim; você usou isso na fase anterior. A diferença está na leitura e no reaproveitamento.'],
    ],
  },
  q3: {
    question: 'O que impede esta consulta de rodar para sempre?',
    correct: 2,
    options: [
      ['O `UNION ALL`', 'O `UNION ALL` só junta a âncora com a parte recursiva; ele não para nada.'],
      ['O SQLite limita as CTEs recursivas a 7 linhas', 'Não existe esse limite. O 7 vem das datas do exemplo, não de uma regra do banco.'],
      ["O `WHERE dia < '2026-11-07'` na parte recursiva: quando ele deixa de ser verdadeiro, nenhuma linha nova é gerada e a recursão acaba", 'Isso. Sem essa condição de parada, as datas continuariam sendo geradas sem fim.'],
    ],
  },
  m1: {
    prompt: 'A pessoa quis usar duas CTEs, mas o banco recusa a consulta com erro de sintaxe. Qual é o erro?',
    correct: 1,
    options: [
      ['Falta a palavra RECURSIVE', 'RECURSIVE só serve para CTEs que chamam a si mesmas. Aqui ninguém se chama.'],
      ['O WITH aparece duas vezes: é um só, e as CTEs são separadas por vírgula', 'Isso. O certo é `WITH gasto AS (...), media AS (...) SELECT ...`.'],
      ['SELECT * não pode ser usado com CTE', 'Pode. O erro está na repetição do `WITH`.'],
    ],
  },
  m2: {
    prompt: 'A primeira consulta funcionou. A segunda, que reaproveita `vendas`, deu erro "no such table: vendas". Por quê?',
    correct: 2,
    options: [
      ['Falta o ponto e vírgula depois do primeiro SELECT', 'O ponto e vírgula está lá, e é justamente ele que encerra a consulta e leva a CTE junto.'],
      ['O nome `vendas` é uma palavra reservada', 'Não é. Qualquer nome livre serviria; o problema é o alcance da CTE.'],
      ['A CTE só vale para a consulta que vem logo depois do WITH; a segunda não a enxerga', 'Isso. Para reaproveitar em outra consulta, escreva o `WITH` de novo, ou guarde a consulta como view (assunto do Mundo 4).'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta: crie uma CTE **bebidas** só com nome e preço das bebidas e, na consulta final, mostre as que custam **menos de 8**, da mais barata para a mais cara.',
    why: [
      'RECURSIVE só vale para CTEs que chamam a si mesmas. Esta CTE não se chama.',
      'Cada consulta tem uma condição só no WHERE; o AND juntaria uma segunda condição que ninguém pediu.',
    ],
    explain: 'A CTE prepara só as bebidas; a consulta final lê `bebidas` como se fosse uma tabela, filtra o preço e ordena.',
  },
  p: [
    'A dona quer premiar quem gasta bem. Crie uma CTE chamada **gasto** com o total gasto por cliente (preço vezes quantidade, só pedidos **entregues**). Na consulta final, mostre **nome** e **total_gasto** de quem gastou **mais de 30**, do maior para o menor.',
    'Agora a meta: quem gastou **acima da média** dos clientes? Use **duas CTEs**: **gasto** (como antes) e **media**, com a média dos totais numa coluna **valor_medio**. Mostre **nome** e **total_gasto** de quem passou da média, do maior para o menor.',
    'A dona quer a agenda da primeira semana de novembro de 2026 (dias 01 a 07) com o número de pedidos de cada dia, **inclusive os dias sem nenhum pedido** (com 0). Gere os dias com uma CTE recursiva chamada **dias** (coluna **dia**) e mostre **dia** e a contagem como **pedidos_no_dia**, em ordem de dia.',
    'Quais dias dessa mesma semana (01 a 07 de novembro de 2026) ficaram **sem nenhum pedido**? Mostre só a coluna **dia**, em ordem.',
  ],
  hints: [
    ['Passo 1: escreva sozinho o total por cliente (JOIN de pedidos com produtos, só entregues, GROUP BY cliente). Passo 2: coloque isso dentro de `WITH gasto AS (...)`.', 'Na consulta final, junte `clientes` com `gasto` pelo id e filtre `total_gasto > 30`.', "WITH gasto AS (SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id) SELECT c.nome, g.total_gasto FROM clientes c JOIN gasto g ON g.cliente_id = c.id WHERE g.total_gasto > 30 ORDER BY g.total_gasto DESC;"],
    ['A segunda CTE lê a primeira: `media` calcula a média de `total_gasto` a partir de `gasto`.', 'Um só `WITH`, com vírgula entre as CTEs. No filtro final, compare com `(SELECT valor_medio FROM media)`.', "WITH gasto AS (SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id), media AS (SELECT AVG(total_gasto) AS valor_medio FROM gasto) SELECT c.nome, g.total_gasto FROM gasto g JOIN clientes c ON c.id = g.cliente_id WHERE g.total_gasto > (SELECT valor_medio FROM media) ORDER BY g.total_gasto DESC;"],
    ["Primeiro só gere os dias (7 linhas): âncora `SELECT '2026-11-01'`, passo `date(dia, '+1 day')` e parada `WHERE dia < '2026-11-07'`.", 'Depois junte `dias` com `pedidos` por LEFT JOIN (para não perder os dias vazios) e conte com `COUNT(p.id)`, não com `COUNT(*)`.', "WITH RECURSIVE dias(dia) AS (SELECT '2026-11-01' UNION ALL SELECT date(dia, '+1 day') FROM dias WHERE dia < '2026-11-07') SELECT d.dia, COUNT(p.id) AS pedidos_no_dia FROM dias d LEFT JOIN pedidos p ON p.data = d.dia GROUP BY d.dia ORDER BY d.dia;"],
    ['Reaproveite a CTE dos dias e o LEFT JOIN com `pedidos`. Dia sem pedido é dia em que a coluna da direita veio vazia.', 'Filtre com `WHERE p.id IS NULL` e ordene por dia.', "WITH RECURSIVE dias(dia) AS (SELECT '2026-11-01' UNION ALL SELECT date(dia, '+1 day') FROM dias WHERE dia < '2026-11-07') SELECT d.dia FROM dias d LEFT JOIN pedidos p ON p.data = d.dia WHERE p.id IS NULL ORDER BY d.dia;"],
  ],
  recap: [
    '`WITH nome AS (consulta)` dá nome a uma etapa; a consulta de baixo usa o nome como tabela. A CTE só vive durante essa consulta.',
    'Várias CTEs: um só `WITH`, separadas por vírgula, e as de baixo podem usar as de cima.',
    'CTE e subconsulta no FROM fazem a mesma coisa; a CTE se lê de cima para baixo e pode ser usada várias vezes pelo nome.',
    'CTE recursiva: âncora, `UNION ALL`, passo recursivo e uma condição de parada. Sem parada, nunca termina.',
    'Erros comuns: escrever dois `WITH`, usar a CTE em outra consulta e esquecer a condição de parada.',
  ],
};

const en: T = {
  title: 'The Organized Recipe',
  subtitle: 'CTEs with WITH: readable queries, several CTEs and recursion',
  objectives: [
    'Write a CTE with WITH and use it as if it were a table',
    'Combine several CTEs in one query, one using the other',
    'Compare a CTE with a subquery in FROM and choose the clearer one',
    'Use a recursive CTE with a stop condition to generate a sequence of days',
  ],
  src: ['SQLite: WITH clause (CTEs)', 'SQLite: SELECT', 'PostgreSQL: WITH queries', 'PostgreSQL: table expressions'],
  fox: 'The query from the last lesson ended up with parentheses inside parentheses, and even I got lost. Today we learn to give each step a name and read the query from top to bottom, like a recipe.',
  c1: {
    title: 'WITH: giving a step a name',
    body: [
      'A **CTE** (common table expression) is a named query, written before the main query with `WITH name AS (...)`. After that, you use the name as if it were a table.',
      'It is the same idea as a subquery in FROM, but in a different order: first you prepare each step and name it, then you build the final result. The query reads from top to bottom, like a recipe, instead of "from the inside out".',
      'The CTE **exists only during that query**. When the query ends, the name disappears and nothing is saved in the database. A practical advantage: the name can be used **several times** in the query below without copying the code again, which a subquery in FROM does not allow.',
    ],
    tip: 'In other databases: `WITH` works the same in SQLite, PostgreSQL, MySQL (version 8 or newer) and SQL Server. To keep a query forever, the tool is called a **view**, a topic of World 4.',
  },
  c2: {
    title: 'Several CTEs, one using the other',
    body: [
      'For more than one step, write **a single** `WITH` and separate the CTEs with **commas**: `WITH a AS (...), b AS (...)`. The word `WITH` is not repeated.',
      'The second CTE can read the first (like `media` reading `vendas` in the example), but the first cannot see the one that comes after. Order matters: write first the steps that depend on nobody.',
      'When to use each form? A subquery in WHERE for a small, one-off question. A CTE when the query has steps, when the same result is used more than once, or when you need to explain your reasoning to someone else.',
    ],
  },
  c3: {
    title: 'Recursive CTE: the query that calls itself',
    body: [
      'A **recursive** CTE reads from itself. It has two parts joined by `UNION ALL`: the **anchor** (the starting row) and the **recursive part** (which takes the rows of the previous step and produces new ones). The database repeats the step until it produces no more rows.',
      'What is it for? To generate sequences (the days of a week, including days with no sales) and to walk through **hierarchies**, such as boss and employee or category and subcategory, without writing a `JOIN` for each level.',
      '**Always** add a stop condition (`WHERE dia < ...`). Without it, the query never ends. PostgreSQL also requires the word `RECURSIVE` (SQLite accepts it with or without), and SQL Server does not use that word.',
    ],
    tip: "In other databases: `date(dia, '+1 day')` is SQLite. In PostgreSQL, with a date-type column, the next day would be `dia + 1`. MySQL (version 8 or newer) uses `WITH RECURSIVE` as here.",
  },
  q1: {
    question: 'How long does a CTE created with `WITH totais AS (...)` exist?',
    correct: 1,
    options: [
      ['Forever: it is saved in the database like a table', 'That would be a table or a view. A CTE is temporary and leaves nothing saved.'],
      ['Only during the query that contains it', 'Right. When the query ends, the name `totais` no longer exists.'],
      ['Until you close the program', 'It does not depend on the program: a CTE is valid only for the query where it was written.'],
    ],
  },
  q2: {
    question: 'You need the total per customer twice in the same query (to list it and to take the average). What is the advantage of a CTE over a subquery in FROM?',
    correct: 0,
    options: [
      ['The CTE is written once and used by name as many times as needed; the subquery would have to be copied', 'Right. Less repeated code, less chance of one copy differing from the other, and clearer reading.'],
      ['A CTE is always faster', 'That is not a rule. Usually it is just a more readable way to write; speed depends on the database and the query.'],
      ['A subquery in FROM does not accept GROUP BY', 'It does; you used that in the previous lesson. The difference is in reading and reuse.'],
    ],
  },
  q3: {
    question: 'What stops this query from running forever?',
    correct: 2,
    options: [
      ['The `UNION ALL`', '`UNION ALL` only joins the anchor with the recursive part; it does not stop anything.'],
      ['SQLite limits recursive CTEs to 7 rows', 'There is no such limit. The 7 comes from the dates in the example, not from a rule of the database.'],
      ["The `WHERE dia < '2026-11-07'` in the recursive part: when it stops being true, no new row is produced and the recursion ends", 'Right. Without that stop condition, dates would keep being generated without end.'],
    ],
  },
  m1: {
    prompt: 'The person wanted two CTEs, but the database refuses the query with a syntax error. What is the mistake?',
    correct: 1,
    options: [
      ['The word RECURSIVE is missing', 'RECURSIVE is only for CTEs that call themselves. Here nobody calls itself.'],
      ['WITH appears twice: there is only one, and the CTEs are separated by a comma', 'Right. The correct form is `WITH gasto AS (...), media AS (...) SELECT ...`.'],
      ['SELECT * cannot be used with a CTE', 'It can. The mistake is the repeated `WITH`.'],
    ],
  },
  m2: {
    prompt: 'The first query worked. The second one, which reuses `vendas`, failed with "no such table: vendas". Why?',
    correct: 2,
    options: [
      ['A semicolon is missing after the first SELECT', 'The semicolon is there, and it is exactly what ends the query and takes the CTE with it.'],
      ['The name `vendas` is a reserved word', 'It is not. Any free name would do; the problem is the scope of the CTE.'],
      ['A CTE is valid only for the query right after the WITH; the second one cannot see it', 'Right. To reuse it in another query, write the `WITH` again, or save the query as a view (a topic of World 4).'],
    ],
  },
  b1: {
    prompt: 'Build the query: create a CTE **bebidas** with only the name and price of the drinks and, in the final query, show the ones that cost **less than 8**, from the cheapest to the most expensive.',
    why: [
      'RECURSIVE is only for CTEs that call themselves. This CTE does not.',
      'Each query has a single condition in WHERE; AND would add a second condition nobody asked for.',
    ],
    explain: 'The CTE prepares only the drinks; the final query reads `bebidas` as if it were a table, filters the price and sorts.',
  },
  p: [
    'The owner wants to reward good spenders. Create a CTE named **gasto** with the total spent per customer (price times quantity, **delivered** orders only). In the final query, show **nome** and **total_gasto** of those who spent **more than 30**, from highest to lowest.',
    'Now the goal: who spent **above the average** of the customers? Use **two CTEs**: **gasto** (as before) and **media**, with the average of the totals in a column **valor_medio**. Show **nome** and **total_gasto** of those above the average, from highest to lowest.',
    'The owner wants the agenda of the first week of November 2026 (days 01 to 07) with the number of orders of each day, **including days with no orders at all** (with 0). Generate the days with a recursive CTE named **dias** (column **dia**) and show **dia** and the count as **pedidos_no_dia**, in day order.',
    'Which days of that same week (November 1 to 7, 2026) had **no orders at all**? Show only the column **dia**, in order.',
  ],
  hints: [
    ['Step 1: write the total per customer on its own (JOIN of pedidos with produtos, delivered only, GROUP BY customer). Step 2: put it inside `WITH gasto AS (...)`.', 'In the final query, join `clientes` with `gasto` by id and filter `total_gasto > 30`.', "WITH gasto AS (SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id) SELECT c.nome, g.total_gasto FROM clientes c JOIN gasto g ON g.cliente_id = c.id WHERE g.total_gasto > 30 ORDER BY g.total_gasto DESC;"],
    ['The second CTE reads the first: `media` computes the average of `total_gasto` from `gasto`.', 'A single `WITH`, with a comma between the CTEs. In the final filter, compare with `(SELECT valor_medio FROM media)`.', "WITH gasto AS (SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id), media AS (SELECT AVG(total_gasto) AS valor_medio FROM gasto) SELECT c.nome, g.total_gasto FROM gasto g JOIN clientes c ON c.id = g.cliente_id WHERE g.total_gasto > (SELECT valor_medio FROM media) ORDER BY g.total_gasto DESC;"],
    ["First just generate the days (7 rows): anchor `SELECT '2026-11-01'`, step `date(dia, '+1 day')` and stop `WHERE dia < '2026-11-07'`.", 'Then join `dias` with `pedidos` using LEFT JOIN (so empty days are not lost) and count with `COUNT(p.id)`, not `COUNT(*)`.', "WITH RECURSIVE dias(dia) AS (SELECT '2026-11-01' UNION ALL SELECT date(dia, '+1 day') FROM dias WHERE dia < '2026-11-07') SELECT d.dia, COUNT(p.id) AS pedidos_no_dia FROM dias d LEFT JOIN pedidos p ON p.data = d.dia GROUP BY d.dia ORDER BY d.dia;"],
    ['Reuse the days CTE and the LEFT JOIN with `pedidos`. A day with no orders is a day where the right-side column came back empty.', 'Filter with `WHERE p.id IS NULL` and order by day.', "WITH RECURSIVE dias(dia) AS (SELECT '2026-11-01' UNION ALL SELECT date(dia, '+1 day') FROM dias WHERE dia < '2026-11-07') SELECT d.dia FROM dias d LEFT JOIN pedidos p ON p.data = d.dia WHERE p.id IS NULL ORDER BY d.dia;"],
  ],
  recap: [
    '`WITH name AS (query)` names a step; the query below uses the name as a table. The CTE lives only during that query.',
    'Several CTEs: a single `WITH`, separated by commas, and the lower ones can use the upper ones.',
    'A CTE and a subquery in FROM do the same job; the CTE reads from top to bottom and can be used several times by name.',
    'Recursive CTE: anchor, `UNION ALL`, recursive step and a stop condition. Without a stop, it never ends.',
    'Common mistakes: writing two `WITH`, using the CTE in another query and forgetting the stop condition.',
  ],
};

const es: T = {
  title: 'La Receta Ordenada',
  subtitle: 'CTE con WITH: consultas legibles, varias CTE y recursión',
  objectives: [
    'Escribir una CTE con WITH y usarla como si fuera una tabla',
    'Combinar varias CTE en una sola consulta, una usando a la otra',
    'Comparar una CTE con una subconsulta en el FROM y elegir la más clara',
    'Usar una CTE recursiva con condición de parada para generar una secuencia de días',
  ],
  src: ['SQLite: cláusula WITH (CTE)', 'SQLite: SELECT', 'PostgreSQL: consultas WITH', 'PostgreSQL: expresiones de tabla'],
  fox: 'La consulta de la lección anterior quedó con paréntesis dentro de paréntesis, y hasta yo me perdí. Hoy aprendemos a ponerle nombre a cada etapa y a leer la consulta de arriba hacia abajo, como una receta.',
  c1: {
    title: 'WITH: ponerle nombre a una etapa',
    body: [
      'Una **CTE** (expresión de tabla común) es una consulta con nombre, escrita antes de la consulta principal con `WITH nombre AS (...)`. Después, usas ese nombre como si fuera una tabla.',
      'Es la misma idea de la subconsulta en el FROM, pero en otro orden: primero preparas cada etapa y le pones nombre, y después armas el resultado final. La consulta se lee de arriba hacia abajo, como una receta, en vez de "de adentro hacia afuera".',
      'La CTE **solo existe durante esa consulta**. Cuando termina, el nombre desaparece y no queda nada guardado en la base. Una ventaja práctica: el nombre se puede usar **varias veces** en la consulta de abajo, sin copiar el código otra vez, algo que la subconsulta en el FROM no permite.',
    ],
    tip: 'En otros motores: `WITH` funciona igual en SQLite, PostgreSQL, MySQL (versión 8 o más nueva) y SQL Server. Para guardar una consulta para siempre, la herramienta se llama **vista**, tema del Mundo 4.',
  },
  c2: {
    title: 'Varias CTE, una usando a la otra',
    body: [
      'Para más de una etapa, escribe **un solo** `WITH` y separa las CTE con **comas**: `WITH a AS (...), b AS (...)`. La palabra `WITH` no se repite.',
      'La segunda CTE puede leer a la primera (como `media` leyendo `vendas` en el ejemplo), pero la primera no ve a la que viene después. El orden importa: escribe primero las etapas que no dependen de nadie.',
      '¿Cuándo usar cada forma? Subconsulta en el WHERE para una pregunta pequeña y puntual. CTE cuando la consulta tiene etapas, cuando el mismo resultado se usa más de una vez, o cuando necesitas explicar tu razonamiento a otra persona.',
    ],
  },
  c3: {
    title: 'CTE recursiva: la consulta que se llama a sí misma',
    body: [
      'Una CTE **recursiva** se lee a sí misma. Tiene dos partes unidas por `UNION ALL`: el **ancla** (la fila de partida) y la **parte recursiva** (que toma las filas del paso anterior y genera las nuevas). La base repite el paso hasta que ya no produce filas.',
      '¿Para qué sirve? Para generar secuencias (los días de una semana, incluso los días sin ventas) y para recorrer **jerarquías**, como jefe y empleado o categoría y subcategoría, sin escribir un `JOIN` por cada nivel.',
      '**Siempre** pon una condición de parada (`WHERE dia < ...`). Sin ella, la consulta nunca termina. PostgreSQL también exige la palabra `RECURSIVE` (SQLite la acepta con o sin ella), y SQL Server no usa esa palabra.',
    ],
    tip: "En otros motores: `date(dia, '+1 day')` es de SQLite. En PostgreSQL, con la columna de tipo fecha, el día siguiente sería `dia + 1`. MySQL (versión 8 o más nueva) usa `WITH RECURSIVE` como aquí.",
  },
  q1: {
    question: '¿Hasta cuándo existe una CTE creada con `WITH totais AS (...)`?',
    correct: 1,
    options: [
      ['Para siempre: queda guardada en la base como una tabla', 'Eso sería una tabla o una vista. La CTE es temporal y no deja nada guardado.'],
      ['Solo durante la consulta que la contiene', 'Así es. Terminada la consulta, el nombre `totais` deja de existir.'],
      ['Hasta que cierres el programa', 'No depende del programa: la CTE vale solo para la consulta en que fue escrita.'],
    ],
  },
  q2: {
    question: 'Necesitas el total por cliente dos veces en la misma consulta (para listar y para sacar el promedio). ¿Cuál es la ventaja de la CTE sobre la subconsulta en el FROM?',
    correct: 0,
    options: [
      ['La CTE se escribe una vez y se usa por su nombre cuantas veces haga falta; la subconsulta habría que copiarla', 'Así es. Menos código repetido, menos riesgo de que una copia quede distinta de la otra y una lectura más clara.'],
      ['La CTE siempre es más rápida', 'No es una regla. En general es solo una forma más legible de escribir; la velocidad depende de la base y de la consulta.'],
      ['La subconsulta en el FROM no acepta GROUP BY', 'Sí lo acepta; lo usaste en la lección anterior. La diferencia está en la lectura y en la reutilización.'],
    ],
  },
  q3: {
    question: '¿Qué impide que esta consulta corra para siempre?',
    correct: 2,
    options: [
      ['El `UNION ALL`', '`UNION ALL` solo une el ancla con la parte recursiva; no detiene nada.'],
      ['SQLite limita las CTE recursivas a 7 filas', 'No existe ese límite. El 7 viene de las fechas del ejemplo, no de una regla de la base.'],
      ["El `WHERE dia < '2026-11-07'` en la parte recursiva: cuando deja de ser verdadero, no se genera ninguna fila nueva y la recursión termina", 'Así es. Sin esa condición de parada, las fechas se seguirían generando sin fin.'],
    ],
  },
  m1: {
    prompt: 'La persona quiso usar dos CTE, pero la base rechaza la consulta con un error de sintaxis. ¿Cuál es el error?',
    correct: 1,
    options: [
      ['Falta la palabra RECURSIVE', 'RECURSIVE solo sirve para CTE que se llaman a sí mismas. Aquí ninguna lo hace.'],
      ['El WITH aparece dos veces: es uno solo, y las CTE se separan con coma', 'Así es. Lo correcto es `WITH gasto AS (...), media AS (...) SELECT ...`.'],
      ['SELECT * no se puede usar con una CTE', 'Sí se puede. El error está en la repetición del `WITH`.'],
    ],
  },
  m2: {
    prompt: 'La primera consulta funcionó. La segunda, que reutiliza `vendas`, dio el error "no such table: vendas". ¿Por qué?',
    correct: 2,
    options: [
      ['Falta el punto y coma después del primer SELECT', 'El punto y coma está ahí, y es justamente lo que termina la consulta y se lleva la CTE.'],
      ['El nombre `vendas` es una palabra reservada', 'No lo es. Cualquier nombre libre serviría; el problema es el alcance de la CTE.'],
      ['La CTE solo vale para la consulta que viene justo después del WITH; la segunda no la ve', 'Así es. Para reutilizarla en otra consulta, escribe el `WITH` de nuevo, o guarda la consulta como vista (tema del Mundo 4).'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta: crea una CTE **bebidas** solo con nombre y precio de las bebidas y, en la consulta final, muestra las que cuestan **menos de 8**, de la más barata a la más cara.',
    why: [
      'RECURSIVE solo vale para CTE que se llaman a sí mismas. Esta no lo hace.',
      'Cada consulta tiene una sola condición en el WHERE; el AND agregaría una segunda condición que nadie pidió.',
    ],
    explain: 'La CTE prepara solo las bebidas; la consulta final lee `bebidas` como si fuera una tabla, filtra el precio y ordena.',
  },
  p: [
    'La dueña quiere premiar a quien gasta bien. Crea una CTE llamada **gasto** con el total gastado por cliente (precio por cantidad, solo pedidos **entregados**). En la consulta final, muestra **nome** y **total_gasto** de quien gastó **más de 30**, del mayor al menor.',
    'Ahora la meta: ¿quién gastó **por encima del promedio** de los clientes? Usa **dos CTE**: **gasto** (como antes) y **media**, con el promedio de los totales en una columna **valor_medio**. Muestra **nome** y **total_gasto** de quien superó el promedio, del mayor al menor.',
    'La dueña quiere la agenda de la primera semana de noviembre de 2026 (días 01 al 07) con el número de pedidos de cada día, **incluidos los días sin ningún pedido** (con 0). Genera los días con una CTE recursiva llamada **dias** (columna **dia**) y muestra **dia** y el conteo como **pedidos_no_dia**, en orden de día.',
    '¿Qué días de esa misma semana (1 al 7 de noviembre de 2026) quedaron **sin ningún pedido**? Muestra solo la columna **dia**, en orden.',
  ],
  hints: [
    ['Paso 1: escribe aparte el total por cliente (JOIN de pedidos con produtos, solo entregados, GROUP BY cliente). Paso 2: ponlo dentro de `WITH gasto AS (...)`.', 'En la consulta final, une `clientes` con `gasto` por el id y filtra `total_gasto > 30`.', "WITH gasto AS (SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id) SELECT c.nome, g.total_gasto FROM clientes c JOIN gasto g ON g.cliente_id = c.id WHERE g.total_gasto > 30 ORDER BY g.total_gasto DESC;"],
    ['La segunda CTE lee a la primera: `media` calcula el promedio de `total_gasto` a partir de `gasto`.', 'Un solo `WITH`, con coma entre las CTE. En el filtro final, compara con `(SELECT valor_medio FROM media)`.', "WITH gasto AS (SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id), media AS (SELECT AVG(total_gasto) AS valor_medio FROM gasto) SELECT c.nome, g.total_gasto FROM gasto g JOIN clientes c ON c.id = g.cliente_id WHERE g.total_gasto > (SELECT valor_medio FROM media) ORDER BY g.total_gasto DESC;"],
    ["Primero solo genera los días (7 filas): ancla `SELECT '2026-11-01'`, paso `date(dia, '+1 day')` y parada `WHERE dia < '2026-11-07'`.", 'Después une `dias` con `pedidos` por LEFT JOIN (para no perder los días vacíos) y cuenta con `COUNT(p.id)`, no con `COUNT(*)`.', "WITH RECURSIVE dias(dia) AS (SELECT '2026-11-01' UNION ALL SELECT date(dia, '+1 day') FROM dias WHERE dia < '2026-11-07') SELECT d.dia, COUNT(p.id) AS pedidos_no_dia FROM dias d LEFT JOIN pedidos p ON p.data = d.dia GROUP BY d.dia ORDER BY d.dia;"],
    ['Reutiliza la CTE de los días y el LEFT JOIN con `pedidos`. Un día sin pedidos es un día en que la columna de la derecha vino vacía.', 'Filtra con `WHERE p.id IS NULL` y ordena por día.', "WITH RECURSIVE dias(dia) AS (SELECT '2026-11-01' UNION ALL SELECT date(dia, '+1 day') FROM dias WHERE dia < '2026-11-07') SELECT d.dia FROM dias d LEFT JOIN pedidos p ON p.data = d.dia WHERE p.id IS NULL ORDER BY d.dia;"],
  ],
  recap: [
    '`WITH nombre AS (consulta)` le pone nombre a una etapa; la consulta de abajo usa el nombre como tabla. La CTE solo vive durante esa consulta.',
    'Varias CTE: un solo `WITH`, separadas por comas, y las de abajo pueden usar las de arriba.',
    'CTE y subconsulta en el FROM hacen lo mismo; la CTE se lee de arriba hacia abajo y se puede usar varias veces por su nombre.',
    'CTE recursiva: ancla, `UNION ALL`, paso recursivo y una condición de parada. Sin parada, nunca termina.',
    'Errores comunes: escribir dos `WITH`, usar la CTE en otra consulta y olvidar la condición de parada.',
  ],
};

export const lesson: LocalizedLesson = { number: 20, pt: make(pt), en: make(en), es: make(es) };
