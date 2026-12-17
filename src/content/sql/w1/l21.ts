import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 21: Chefe do Mundo 2 + caso aberto "quais clientes sumiram?".
// Junta JOIN, LEFT JOIN, UNION, subconsulta e CTE. O SQL é compartilhado nos 3 idiomas.

const SRC = [
  'https://www.sqlite.org/lang_select.html',
  'https://www.sqlite.org/lang_with.html',
  'https://www.postgresql.org/docs/current/tutorial-join.html',
  'https://www.postgresql.org/docs/current/queries-table-expressions.html',
];

const S1 =
  "SELECT c.nome AS cliente, pr.nome AS produto, p.quantidade FROM pedidos p JOIN clientes c ON c.id = p.cliente_id JOIN produtos pr ON pr.id = p.produto_id WHERE c.cidade = 'Recife' AND p.status = 'entregue' ORDER BY p.data, p.id;";
const S2 = 'SELECT pr.nome FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id WHERE p.id IS NULL;';
const WRONG_M1 =
  'SELECT pr.nome, COUNT(*) AS pedidos_feitos\nFROM produtos pr\nLEFT JOIN pedidos p ON p.produto_id = pr.id\nGROUP BY pr.nome;';
const Q1_CODE =
  "SELECT pr.nome, COUNT(p.id) AS entregues\nFROM produtos pr\nLEFT JOIN pedidos p ON p.produto_id = pr.id\nWHERE p.status = 'entregue'\nGROUP BY pr.nome;";
const S3 =
  "SELECT nome, 'sem estoque' AS motivo FROM produtos WHERE estoque = 0 UNION ALL SELECT nome, 'sem email' AS motivo FROM clientes WHERE email IS NULL ORDER BY motivo, nome;";
const WRONG_M2 = 'SELECT nome, cidade FROM clientes\nUNION\nSELECT nome FROM produtos;';
const S4 =
  "SELECT nome FROM clientes WHERE id IN (SELECT p.cliente_id FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE pr.categoria = 'Doce');";
const S5 =
  "WITH gasto AS (SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id) SELECT c.cidade, ROUND(AVG(g.total_gasto), 2) AS gasto_medio FROM clientes c JOIN gasto g ON g.cliente_id = c.id GROUP BY c.cidade ORDER BY gasto_medio DESC;";
const S6 =
  "SELECT c.nome, c.cidade, MAX(p.data) AS ultima_compra FROM clientes c JOIN pedidos p ON p.cliente_id = c.id WHERE p.status = 'entregue' GROUP BY c.id, c.nome, c.cidade HAVING MAX(p.data) < '2026-11-15' ORDER BY ultima_compra;";

type Opt = [text: string, why: string];
const opts = (list: Opt[], correct: number) =>
  list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true } : {}) }));
interface Q { question: string; options: Opt[]; correct: number }
interface M { prompt: string; options: Opt[]; correct: number }
interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  src: string[];
  fox: string;
  p: string[]; // prompts s1..s6
  hints: string[][];
  m1: M;
  m2: M;
  q1: Q;
  q2: Q;
  recap: string[];
}

// Nos relatórios 1 a 5 a última dica é a consulta inteira (entre crases, para ser traduzida com o banco).
// No caso aberto (s6) nenhuma dica entrega a consulta.
const H = (h: string[]) => h.map((x, i) => (i === h.length - 1 ? `\`${x}\`` : x));

function make(t: T): Lesson {
  return {
    id: 'sql-w1-p21',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      { kind: 'sql', id: 's1', prompt: t.p[0], solution: S1, ordered: true, hints: H(t.hints[0]) },
      { kind: 'sql', id: 's2', prompt: t.p[1], solution: S2, hints: H(t.hints[1]) },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: WRONG_M1, options: opts(t.m1.options, t.m1.correct) },
      { kind: 'choice', id: 'q1', question: t.q1.question, code: Q1_CODE, options: opts(t.q1.options, t.q1.correct) },
      { kind: 'sql', id: 's3', prompt: t.p[2], solution: S3, ordered: true, hints: H(t.hints[2]) },
      { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: WRONG_M2, options: opts(t.m2.options, t.m2.correct) },
      { kind: 'sql', id: 's4', prompt: t.p[3], solution: S4, hints: H(t.hints[3]) },
      { kind: 'sql', id: 's5', prompt: t.p[4], solution: S5, ordered: true, hints: H(t.hints[4]) },
      { kind: 'sql', id: 's6', prompt: t.p[5], solution: S6, ordered: true, hints: t.hints[5] },
      { kind: 'choice', id: 'q2', question: t.q2.question, options: opts(t.q2.options, t.q2.correct) },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt: T = {
  title: 'Chefe: Os Clientes que Sumiram',
  subtitle: 'JOIN, LEFT JOIN, UNION, subconsulta e CTE num só desafio, mais um caso aberto',
  objectives: [
    'Combinar JOIN, LEFT JOIN, UNION ALL, subconsultas e CTE em consultas de negócio',
    'Reconhecer erros típicos do Mundo 2: COUNT(*) com LEFT JOIN, filtro no lugar errado e UNION com colunas diferentes',
    'Transformar uma pergunta vaga ("quem sumiu?") numa regra clara, escrever a consulta e defender a definição',
  ],
  src: ['SQLite: SELECT (JOIN e operadores compostos)', 'SQLite: cláusula WITH (CTEs)', 'PostgreSQL: tutorial de junções', 'PostgreSQL: expressões de tabela'],
  fox: 'A reunião de fim de mês chegou, e a dona do café quer relatórios com dados de mais de uma tabela. No fim, ela vai fazer uma pergunta sem resposta pronta: quais clientes sumiram? Desta vez não tem aula antes, mas as dicas estão aqui se você precisar.',
  p: [
    'Relatório 1: o **cliente**, o **produto** e a **quantidade** de cada pedido **entregue** de clientes de **Recife**, do mais antigo para o mais recente (se a data empatar, pelo id do pedido).',
    'Relatório 2: o **nome** dos produtos que **nunca** foram pedidos. Use `LEFT JOIN` e procure o lado sem correspondência.',
    "Relatório 3: uma lista única de avisos para a equipe. Mostre o **nome** de cada produto **sem estoque** (estoque zero) com o motivo `'sem estoque'`, e o **nome** de cada cliente **sem email** com o motivo `'sem email'`. A coluna do motivo se chama **motivo**. Use `UNION ALL` e ordene por motivo e depois por nome.",
    'Relatório 4: o **nome** dos clientes que já pediram algum produto da categoria **Doce**, sem repetir ninguém. Use uma subconsulta com `IN`.',
    'Relatório 5: o gasto médio por cidade. Primeiro calcule o total gasto por cliente (preço vezes quantidade, só pedidos **entregues**) numa CTE chamada **gasto**; depois mostre a **cidade** e a média desses totais, arredondada para 2 casas, como **gasto_medio**, da maior para a menor.',
    'Caso aberto: a dona do café pergunta "quais clientes sumiram?". Ela definiu: **sumiu** quem **não tem nenhum pedido entregue desde 15/11/2026** (uma compra entregue no dia 15 ainda conta como presença). Mostre **nome**, **cidade** e a data da última compra entregue como **ultima_compra**, da mais antiga para a mais recente. Há mais de um caminho possível: escolha o que você consegue explicar.',
  ],
  hints: [
    ['A tabela `pedidos` liga clientes a produtos. Você precisa de dois JOINs, um depois do outro.', 'Os filtros de cidade e de status ficam no WHERE, e o apelido de coluna **cliente** vem de `c.nome`.', "SELECT c.nome AS cliente, pr.nome AS produto, p.quantidade FROM pedidos p JOIN clientes c ON c.id = p.cliente_id JOIN produtos pr ON pr.id = p.produto_id WHERE c.cidade = 'Recife' AND p.status = 'entregue' ORDER BY p.data, p.id;"],
    ['Comece pelos produtos e junte os pedidos com LEFT JOIN: todo produto aparece, com ou sem pedido.', 'Produto sem pedido tem as colunas de `pedidos` vazias. Filtre com `WHERE p.id IS NULL`.', 'SELECT pr.nome FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id WHERE p.id IS NULL;'],
    ["Escreva cada metade sozinha, com uma coluna de texto fixo (`'sem estoque' AS motivo`), e depois una com `UNION ALL`.", 'O `ORDER BY` vem uma vez só, no final de tudo.', "SELECT nome, 'sem estoque' AS motivo FROM produtos WHERE estoque = 0 UNION ALL SELECT nome, 'sem email' AS motivo FROM clientes WHERE email IS NULL ORDER BY motivo, nome;"],
    ['A subconsulta devolve os `cliente_id` de quem pediu algum doce; para saber a categoria, ela precisa juntar `pedidos` com `produtos`.', 'Na consulta de fora: `WHERE id IN (...)`.', "SELECT nome FROM clientes WHERE id IN (SELECT p.cliente_id FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE pr.categoria = 'Doce');"],
    ['A CTE `gasto` tem uma linha por cliente. Depois, junte com `clientes` e agrupe por cidade.', 'A média dos totais é `AVG(g.total_gasto)` e o arredondamento é `ROUND(..., 2)`.', "WITH gasto AS (SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id) SELECT c.cidade, ROUND(AVG(g.total_gasto), 2) AS gasto_medio FROM clientes c JOIN gasto g ON g.cliente_id = c.id GROUP BY c.cidade ORDER BY gasto_medio DESC;"],
    [
      'Antes de escrever, releia a regra da dona: só pedido **entregue** conta, e a data limite é 15/11/2026, inclusive.',
      'Pense em cada cliente: qual foi a data da última compra entregue? Quem tem essa data antes do limite sumiu.',
      'Há mais de um caminho: agrupar por cliente e filtrar o grupo, excluir quem tem compra recente (`NOT EXISTS`), ou separar a etapa numa CTE. Qualquer um vale, desde que o resultado seja o mesmo.',
    ],
  ],
  m1: {
    prompt: 'A dona pediu quantos pedidos cada produto teve. O Croissant nunca foi pedido, mas a consulta mostra 1 pedido para ele. O que há de errado?',
    correct: 1,
    options: [
      ['Faltou um HAVING para tirar os produtos sem pedido', 'HAVING filtra grupos; não corrige a contagem. E a dona quer ver o produto com 0, não escondê-lo.'],
      ['`COUNT(*)` conta linhas, e o LEFT JOIN mantém uma linha (com valores vazios) para o produto sem pedido. O certo é contar uma coluna da tabela da direita, como `COUNT(p.id)`', 'Isso. `COUNT(coluna)` ignora NULL, então o produto sem pedido fica com 0, como deveria.'],
      ['O LEFT JOIN deveria ser um INNER JOIN', 'Com INNER JOIN o Croissant sumiria do resultado, em vez de aparecer com 0. O problema está na contagem, não no tipo de junção.'],
    ],
  },
  q1: {
    question: 'Esta consulta deveria listar todos os produtos, com 0 para quem não tem pedido entregue, mas os produtos sem pedido sumiram do resultado. Qual é a correção?',
    correct: 1,
    options: [
      ['Trocar `LEFT JOIN` por `INNER JOIN`', 'O INNER JOIN também descarta produtos sem correspondência; só pioraria. O que se quer é manter todos.'],
      ["Mover o filtro para o `ON`: `ON p.produto_id = pr.id AND p.status = 'entregue'`", 'Isso. No WHERE, o filtro roda depois da junção e elimina as linhas vazias do LEFT JOIN. No ON, ele só decide quais pedidos casam, e o produto sem pedido entregue continua na lista, com 0.'],
      ['Trocar `COUNT(p.id)` por `COUNT(*)`', 'Isso não devolve os produtos que sumiram, e ainda conta uma linha onde deveria contar zero.'],
    ],
  },
  m2: {
    prompt: 'A dona quer uma lista única com o nome dos clientes (com a cidade) e o nome dos produtos. O banco devolve erro. Qual é o problema?',
    correct: 0,
    options: [
      ['Cada SELECT de um UNION precisa ter o mesmo número de colunas (e tipos compatíveis). O segundo tem uma coluna a menos', 'Isso. Para juntar as listas, o segundo SELECT precisa de uma segunda coluna, por exemplo um texto fixo como `\'produto\'`.'],
      ['O UNION não aceita tabelas diferentes', 'Aceita: a condição é que as colunas combinem em número e tipo, não que venham da mesma tabela.'],
      ['Faltou escrever UNION ALL em vez de UNION', 'ALL só decide se linhas repetidas ficam. O erro é de número de colunas e acontece com ou sem ALL.'],
    ],
  },
  q2: {
    question: 'Se a dona decidisse que um pedido **pendente** também conta como sinal de vida (a pessoa está comprando, só falta entregar), o que mudaria no caso aberto?',
    correct: 2,
    options: [
      ['Nada: o status do pedido não influencia quem "sumiu"', 'Influencia muito. Neste banco, só pedidos entregues contavam; incluir os pendentes muda quem entra na lista.'],
      ['Gabi também sairia da lista, por causa do pedido cancelado', 'Não: pedido cancelado não é sinal de vida. Gabi continuaria na lista, porque a última compra entregue dela é de 10/11.'],
      ['Elisa e Felipe deixariam de aparecer, porque têm pedido pendente recente. A regra de negócio muda a lista, por isso vale combinar a definição com quem pediu o relatório', 'Isso. Quem "sumiu" é uma decisão de negócio, não da consulta. Escreva a regra no relatório, para ninguém ler o resultado com outra definição na cabeça.'],
    ],
  },
  recap: [
    'JOINs ligam as tabelas pelas chaves; com `pedidos` no meio você alcança clientes e produtos ao mesmo tempo.',
    'Para "quem não tem": `LEFT JOIN` com `IS NULL`, ou `NOT EXISTS`. Com LEFT JOIN, conte uma coluna da direita, não `COUNT(*)`.',
    'Filtro de LEFT JOIN: no WHERE ele elimina as linhas vazias; no ON ele só escolhe os pares.',
    '`UNION ALL` empilha listas com o mesmo número de colunas; subconsulta e CTE dividem um problema grande em etapas.',
    'Perguntas vagas ("quem sumiu?") viram regra de negócio. Escreva a definição, faça a consulta e deixe a regra visível no relatório.',
  ],
};

const en: T = {
  title: 'Boss: The Customers Who Disappeared',
  subtitle: 'JOIN, LEFT JOIN, UNION, subquery and CTE in one challenge, plus an open case',
  objectives: [
    'Combine JOIN, LEFT JOIN, UNION ALL, subqueries and CTEs in business queries',
    'Recognize typical World 2 mistakes: COUNT(*) with LEFT JOIN, a filter in the wrong place and UNION with different columns',
    'Turn a vague question ("who disappeared?") into a clear rule, write the query and defend the definition',
  ],
  src: ['SQLite: SELECT (JOIN and compound operators)', 'SQLite: WITH clause (CTEs)', 'PostgreSQL: joins tutorial', 'PostgreSQL: table expressions'],
  fox: 'The end-of-month meeting is here, and the café owner wants reports with data from more than one table. At the end, she will ask a question with no ready answer: which customers disappeared? This time there is no lesson first, but the hints are here if you need them.',
  p: [
    'Report 1: the **cliente**, the **produto** and the **quantidade** of each **delivered** order from customers in **Recife**, from the oldest to the newest (if the date ties, by order id).',
    'Report 2: the **nome** of the products that were **never** ordered. Use `LEFT JOIN` and look for the side with no match.',
    "Report 3: a single list of warnings for the team. Show the **nome** of each product **out of stock** (stock zero) with the reason `'sem estoque'`, and the **nome** of each customer **without email** with the reason `'sem email'`. The reason column is called **motivo**. Use `UNION ALL` and order by reason and then by name.",
    'Report 4: the **nome** of the customers who ever ordered a product of the category **Doce**, without repeating anyone. Use a subquery with `IN`.',
    'Report 5: the average spending per city. First compute the total spent per customer (price times quantity, **delivered** orders only) in a CTE named **gasto**; then show the **cidade** and the average of those totals, rounded to 2 decimals, as **gasto_medio**, from highest to lowest.',
    'Open case: the café owner asks "which customers disappeared?". She defined it: someone **disappeared** if they have **no delivered order since 2026-11-15** (a delivered purchase on the 15th still counts as present). Show **nome**, **cidade** and the date of the last delivered purchase as **ultima_compra**, from the oldest to the newest. There is more than one possible path: choose the one you can explain.',
  ],
  hints: [
    ['The table `pedidos` links customers to products. You need two JOINs, one after the other.', 'The city and status filters go in WHERE, and the column alias **cliente** comes from `c.nome`.', "SELECT c.nome AS cliente, pr.nome AS produto, p.quantidade FROM pedidos p JOIN clientes c ON c.id = p.cliente_id JOIN produtos pr ON pr.id = p.produto_id WHERE c.cidade = 'Recife' AND p.status = 'entregue' ORDER BY p.data, p.id;"],
    ['Start from the products and join the orders with LEFT JOIN: every product appears, with or without an order.', 'A product with no order has empty `pedidos` columns. Filter with `WHERE p.id IS NULL`.', 'SELECT pr.nome FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id WHERE p.id IS NULL;'],
    ["Write each half on its own, with a fixed text column (`'sem estoque' AS motivo`), then join them with `UNION ALL`.", 'The `ORDER BY` comes only once, at the very end.', "SELECT nome, 'sem estoque' AS motivo FROM produtos WHERE estoque = 0 UNION ALL SELECT nome, 'sem email' AS motivo FROM clientes WHERE email IS NULL ORDER BY motivo, nome;"],
    ['The subquery returns the `cliente_id` of whoever ordered a sweet; to know the category, it needs to join `pedidos` with `produtos`.', 'In the outer query: `WHERE id IN (...)`.', "SELECT nome FROM clientes WHERE id IN (SELECT p.cliente_id FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE pr.categoria = 'Doce');"],
    ['The CTE `gasto` has one row per customer. Then join it with `clientes` and group by city.', 'The average of the totals is `AVG(g.total_gasto)` and the rounding is `ROUND(..., 2)`.', "WITH gasto AS (SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id) SELECT c.cidade, ROUND(AVG(g.total_gasto), 2) AS gasto_medio FROM clientes c JOIN gasto g ON g.cliente_id = c.id GROUP BY c.cidade ORDER BY gasto_medio DESC;"],
    [
      'Before writing, reread the owner\'s rule: only **delivered** orders count, and the limit date is 2026-11-15, inclusive.',
      'Think about each customer: what was the date of the last delivered purchase? Whoever has that date before the limit disappeared.',
      'There is more than one path: group by customer and filter the group, exclude whoever has a recent purchase (`NOT EXISTS`), or split the step into a CTE. Any of them is fine, as long as the result is the same.',
    ],
  ],
  m1: {
    prompt: 'The owner asked how many orders each product had. The Croissant was never ordered, but the query shows 1 order for it. What is wrong?',
    correct: 1,
    options: [
      ['A HAVING is missing to remove products with no orders', 'HAVING filters groups; it does not fix the count. And the owner wants to see the product with 0, not hide it.'],
      ['`COUNT(*)` counts rows, and LEFT JOIN keeps one row (with empty values) for the product with no order. The right way is to count a column of the right-hand table, like `COUNT(p.id)`', 'Right. `COUNT(column)` ignores NULL, so the product with no orders gets 0, as it should.'],
      ['The LEFT JOIN should be an INNER JOIN', 'With INNER JOIN the Croissant would vanish from the result, instead of showing 0. The problem is in the count, not in the join type.'],
    ],
  },
  q1: {
    question: 'This query should list all products, with 0 for those with no delivered order, but products with no orders vanished from the result. What is the fix?',
    correct: 1,
    options: [
      ['Change `LEFT JOIN` to `INNER JOIN`', 'INNER JOIN also drops products without a match; it would only make it worse. What we want is to keep them all.'],
      ["Move the filter to `ON`: `ON p.produto_id = pr.id AND p.status = 'entregue'`", 'Right. In WHERE, the filter runs after the join and removes the empty rows of the LEFT JOIN. In ON, it only decides which orders match, and a product with no delivered order stays in the list, with 0.'],
      ['Change `COUNT(p.id)` to `COUNT(*)`', 'That does not bring back the missing products, and it counts one row where it should count zero.'],
    ],
  },
  m2: {
    prompt: 'The owner wants a single list with the name of the customers (with the city) and the name of the products. The database returns an error. What is the problem?',
    correct: 0,
    options: [
      ['Each SELECT of a UNION needs the same number of columns (and compatible types). The second one has one column less', 'Right. To join the lists, the second SELECT needs a second column, for example a fixed text like `\'produto\'`.'],
      ['UNION does not accept different tables', 'It does: the condition is that the columns match in number and type, not that they come from the same table.'],
      ['It should be UNION ALL instead of UNION', 'ALL only decides whether repeated rows are kept. The error is about the number of columns and happens with or without ALL.'],
    ],
  },
  q2: {
    question: 'If the owner decided that a **pending** order also counts as a sign of life (the person is buying, it just has not been delivered), what would change in the open case?',
    correct: 2,
    options: [
      ['Nothing: the order status does not affect who "disappeared"', 'It matters a lot. Here only delivered orders counted; including pending ones changes who is on the list.'],
      ['Gabi would also leave the list, because of the cancelled order', 'No: a cancelled order is not a sign of life. Gabi would stay on the list, because her last delivered purchase is from 11/10.'],
      ['Elisa and Felipe would stop appearing, because they have a recent pending order. The business rule changes the list, so it is worth agreeing on the definition with whoever asked for the report', 'Right. Who "disappeared" is a business decision, not the query\'s. Write the rule in the report, so nobody reads the result with another definition in mind.'],
    ],
  },
  recap: [
    'JOINs link tables through keys; with `pedidos` in the middle you reach customers and products at the same time.',
    'For "who has none": `LEFT JOIN` with `IS NULL`, or `NOT EXISTS`. With LEFT JOIN, count a right-hand column, not `COUNT(*)`.',
    'Filter on a LEFT JOIN: in WHERE it removes the empty rows; in ON it only chooses the pairs.',
    '`UNION ALL` stacks lists with the same number of columns; subqueries and CTEs split a big problem into steps.',
    'Vague questions ("who disappeared?") become business rules. Write the definition, build the query and keep the rule visible in the report.',
  ],
};

const es: T = {
  title: 'Jefe: Los Clientes que Desaparecieron',
  subtitle: 'JOIN, LEFT JOIN, UNION, subconsulta y CTE en un solo desafío, más un caso abierto',
  objectives: [
    'Combinar JOIN, LEFT JOIN, UNION ALL, subconsultas y CTE en consultas de negocio',
    'Reconocer errores típicos del Mundo 2: COUNT(*) con LEFT JOIN, un filtro en el lugar equivocado y UNION con columnas distintas',
    'Convertir una pregunta vaga ("¿quién desapareció?") en una regla clara, escribir la consulta y defender la definición',
  ],
  src: ['SQLite: SELECT (JOIN y operadores compuestos)', 'SQLite: cláusula WITH (CTE)', 'PostgreSQL: tutorial de uniones', 'PostgreSQL: expresiones de tabla'],
  fox: 'Llegó la reunión de fin de mes, y la dueña del café quiere informes con datos de más de una tabla. Al final, hará una pregunta sin respuesta lista: ¿qué clientes desaparecieron? Esta vez no hay lección antes, pero las pistas están aquí si las necesitas.',
  p: [
    'Informe 1: el **cliente**, el **producto** y la **cantidad** de cada pedido **entregado** de clientes de **Recife**, del más antiguo al más reciente (si la fecha empata, por el id del pedido).',
    'Informe 2: el **nombre** de los productos que **nunca** se pidieron. Usa `LEFT JOIN` y busca el lado sin correspondencia.',
    "Informe 3: una lista única de avisos para el equipo. Muestra el **nombre** de cada producto **sin existencias** (cero) con el motivo `'sem estoque'`, y el **nombre** de cada cliente **sin email** con el motivo `'sem email'`. La columna del motivo se llama **motivo**. Usa `UNION ALL` y ordena por motivo y después por nombre.",
    'Informe 4: el **nombre** de los clientes que alguna vez pidieron un producto de la categoría **Doce**, sin repetir a nadie. Usa una subconsulta con `IN`.',
    'Informe 5: el gasto promedio por ciudad. Primero calcula el total gastado por cliente (precio por cantidad, solo pedidos **entregados**) en una CTE llamada **gasto**; después muestra la **ciudad** y el promedio de esos totales, redondeado a 2 decimales, como **gasto_medio**, de mayor a menor.',
    'Caso abierto: la dueña del café pregunta "¿qué clientes desaparecieron?". Ella lo definió: **desapareció** quien **no tiene ningún pedido entregado desde el 15/11/2026** (una compra entregada el día 15 todavía cuenta como presencia). Muestra **nombre**, **ciudad** y la fecha de la última compra entregada como **ultima_compra**, de la más antigua a la más reciente. Hay más de un camino posible: elige el que puedas explicar.',
  ],
  hints: [
    ['La tabla `pedidos` liga clientes con productos. Necesitas dos JOIN, uno después del otro.', 'Los filtros de ciudad y de estado van en el WHERE, y el alias de columna **cliente** sale de `c.nome`.', "SELECT c.nome AS cliente, pr.nome AS produto, p.quantidade FROM pedidos p JOIN clientes c ON c.id = p.cliente_id JOIN produtos pr ON pr.id = p.produto_id WHERE c.cidade = 'Recife' AND p.status = 'entregue' ORDER BY p.data, p.id;"],
    ['Empieza por los productos y une los pedidos con LEFT JOIN: todo producto aparece, con pedido o sin él.', 'Un producto sin pedido tiene vacías las columnas de `pedidos`. Filtra con `WHERE p.id IS NULL`.', 'SELECT pr.nome FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id WHERE p.id IS NULL;'],
    ["Escribe cada mitad por separado, con una columna de texto fijo (`'sem estoque' AS motivo`), y después únelas con `UNION ALL`.", 'El `ORDER BY` va una sola vez, al final de todo.', "SELECT nome, 'sem estoque' AS motivo FROM produtos WHERE estoque = 0 UNION ALL SELECT nome, 'sem email' AS motivo FROM clientes WHERE email IS NULL ORDER BY motivo, nome;"],
    ['La subconsulta devuelve los `cliente_id` de quien pidió algún dulce; para saber la categoría, necesita unir `pedidos` con `produtos`.', 'En la consulta de afuera: `WHERE id IN (...)`.', "SELECT nome FROM clientes WHERE id IN (SELECT p.cliente_id FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE pr.categoria = 'Doce');"],
    ['La CTE `gasto` tiene una fila por cliente. Después, únela con `clientes` y agrupa por ciudad.', 'El promedio de los totales es `AVG(g.total_gasto)` y el redondeo es `ROUND(..., 2)`.', "WITH gasto AS (SELECT p.cliente_id, SUM(pr.preco * p.quantidade) AS total_gasto FROM pedidos p JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY p.cliente_id) SELECT c.cidade, ROUND(AVG(g.total_gasto), 2) AS gasto_medio FROM clientes c JOIN gasto g ON g.cliente_id = c.id GROUP BY c.cidade ORDER BY gasto_medio DESC;"],
    [
      'Antes de escribir, relee la regla de la dueña: solo cuenta el pedido **entregado**, y la fecha límite es el 15/11/2026, inclusive.',
      'Piensa en cada cliente: ¿cuál fue la fecha de la última compra entregada? Quien tenga esa fecha antes del límite desapareció.',
      'Hay más de un camino: agrupar por cliente y filtrar el grupo, excluir a quien tiene una compra reciente (`NOT EXISTS`), o separar la etapa en una CTE. Cualquiera vale, siempre que el resultado sea el mismo.',
    ],
  ],
  m1: {
    prompt: 'La dueña pidió cuántos pedidos tuvo cada producto. El Croissant nunca se pidió, pero la consulta muestra 1 pedido para él. ¿Qué está mal?',
    correct: 1,
    options: [
      ['Faltó un HAVING para quitar los productos sin pedidos', 'HAVING filtra grupos; no corrige el conteo. Y la dueña quiere ver el producto con 0, no esconderlo.'],
      ['`COUNT(*)` cuenta filas, y el LEFT JOIN mantiene una fila (con valores vacíos) para el producto sin pedido. Lo correcto es contar una columna de la tabla de la derecha, como `COUNT(p.id)`', 'Así es. `COUNT(columna)` ignora NULL, así que el producto sin pedidos queda en 0, como debe.'],
      ['El LEFT JOIN debería ser un INNER JOIN', 'Con INNER JOIN el Croissant desaparecería del resultado, en vez de aparecer con 0. El problema está en el conteo, no en el tipo de unión.'],
    ],
  },
  q1: {
    question: 'Esta consulta debería listar todos los productos, con 0 para los que no tienen pedido entregado, pero los productos sin pedidos desaparecieron del resultado. ¿Cuál es la corrección?',
    correct: 1,
    options: [
      ['Cambiar `LEFT JOIN` por `INNER JOIN`', 'El INNER JOIN también descarta los productos sin correspondencia; solo empeoraría. Lo que se quiere es conservarlos todos.'],
      ["Mover el filtro al `ON`: `ON p.produto_id = pr.id AND p.status = 'entregue'`", 'Así es. En el WHERE, el filtro corre después de la unión y elimina las filas vacías del LEFT JOIN. En el ON, solo decide qué pedidos coinciden, y el producto sin pedido entregado se queda en la lista, con 0.'],
      ['Cambiar `COUNT(p.id)` por `COUNT(*)`', 'Eso no devuelve los productos que desaparecieron, y además cuenta una fila donde debería contar cero.'],
    ],
  },
  m2: {
    prompt: 'La dueña quiere una lista única con el nombre de los clientes (con la ciudad) y el nombre de los productos. La base devuelve un error. ¿Cuál es el problema?',
    correct: 0,
    options: [
      ['Cada SELECT de un UNION necesita el mismo número de columnas (y tipos compatibles). El segundo tiene una columna menos', 'Así es. Para unir las listas, el segundo SELECT necesita una segunda columna, por ejemplo un texto fijo como `\'produto\'`.'],
      ['UNION no acepta tablas distintas', 'Sí las acepta: la condición es que las columnas coincidan en número y tipo, no que vengan de la misma tabla.'],
      ['Debería ser UNION ALL en vez de UNION', 'ALL solo decide si se conservan las filas repetidas. El error es de número de columnas y ocurre con o sin ALL.'],
    ],
  },
  q2: {
    question: 'Si la dueña decidiera que un pedido **pendiente** también cuenta como señal de vida (la persona está comprando, solo falta entregar), ¿qué cambiaría en el caso abierto?',
    correct: 2,
    options: [
      ['Nada: el estado del pedido no influye en quién "desapareció"', 'Influye mucho. Aquí solo contaban los pedidos entregados; incluir los pendientes cambia quién entra en la lista.'],
      ['Gabi también saldría de la lista, por el pedido cancelado', 'No: un pedido cancelado no es señal de vida. Gabi seguiría en la lista, porque su última compra entregada es del 10/11.'],
      ['Elisa y Felipe dejarían de aparecer, porque tienen un pedido pendiente reciente. La regla de negocio cambia la lista, por eso conviene acordar la definición con quien pidió el informe', 'Así es. Quién "desapareció" es una decisión de negocio, no de la consulta. Escribe la regla en el informe, para que nadie lea el resultado con otra definición en mente.'],
    ],
  },
  recap: [
    'Los JOIN ligan las tablas por las claves; con `pedidos` en el medio llegas a clientes y productos a la vez.',
    'Para "quién no tiene": `LEFT JOIN` con `IS NULL`, o `NOT EXISTS`. Con LEFT JOIN, cuenta una columna de la derecha, no `COUNT(*)`.',
    'Filtro en un LEFT JOIN: en el WHERE elimina las filas vacías; en el ON solo elige los pares.',
    '`UNION ALL` apila listas con el mismo número de columnas; subconsulta y CTE dividen un problema grande en etapas.',
    'Las preguntas vagas ("¿quién desapareció?") se vuelven reglas de negocio. Escribe la definición, haz la consulta y deja la regla visible en el informe.',
  ],
};

export const lesson: LocalizedLesson = { number: 21, boss: true, pt: make(pt), en: make(en), es: make(es) };
