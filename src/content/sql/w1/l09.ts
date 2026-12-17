import type { Lesson, Step } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 9: agregações. O SQL é compartilhado; só os textos mudam por idioma.

const SRC = {
  agg: { label: 'SQLite: Aggregate functions', url: 'https://www.sqlite.org/lang_aggfunc.html' },
  select: { label: 'SQLite: SELECT', url: 'https://www.sqlite.org/lang_select.html' },
  nulls: { label: 'SQLite: NULL handling', url: 'https://www.sqlite.org/nulls.html' },
  pgAgg: { label: 'PostgreSQL: Aggregate functions', url: 'https://www.postgresql.org/docs/current/functions-aggregate.html' },
  pgTut: { label: 'PostgreSQL: Aggregate functions (tutorial)', url: 'https://www.postgresql.org/docs/current/tutorial-agg.html' },
};

const Q = {
  ex1: 'SELECT COUNT(*) AS linhas, COUNT(email) AS com_email, COUNT(DISTINCT cidade) AS cidades FROM clientes;',
  ex2: 'SELECT SUM(estoque) AS pecas, AVG(estoque) AS media_todos, AVG(NULLIF(estoque, 0)) AS media_sem_zero, MIN(preco) AS menor, MAX(preco) AS maior, MIN(nome) AS primeiro_nome FROM produtos;',
  ex3: "SELECT COUNT(*) AS pedidos, SUM(quantidade) AS itens FROM pedidos WHERE status = 'devolvido';",
  q1code: 'SELECT COUNT(*), COUNT(email) FROM clientes;',
  m1: 'SELECT nome, COUNT(*) FROM clientes;',
  m2: 'SELECT COUNT(quantidade) AS itens_vendidos FROM pedidos;',
  b1: ['SELECT', 'COUNT(*)', 'AS', 'total,', 'COUNT(email)', 'AS', 'com_email', 'FROM', 'clientes', ';'],
  b1d: ['SUM(email)', 'WHERE'],
  b2: ['SELECT', 'ROUND(AVG(preco), 2)', 'AS', 'media', 'FROM', 'produtos', 'WHERE', "categoria = 'Bebida'", ';'],
  b2d: ['SUM(preco)', 'GROUP BY'],
  s1: 'SELECT COUNT(*) AS total, COUNT(email) AS com_email FROM clientes;',
  s2: 'SELECT COUNT(DISTINCT cidade) AS cidades FROM clientes;',
  s3: "SELECT MIN(preco) AS menor, MAX(preco) AS maior, ROUND(AVG(preco), 2) AS media FROM produtos WHERE categoria = 'Doce';",
  s4: "SELECT SUM(quantidade) AS itens FROM pedidos WHERE status = 'entregue';",
  s5: 'SELECT ROUND(SUM(preco * estoque), 2) AS valor_estoque FROM produtos;',
};

type Opt = [string, string];
const O = (list: Opt[], correct: number) => list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true } : {}) }));

interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  fox: string;
  c1: { title: string; body: string[]; tip: string };
  c2: { title: string; body: string[]; tip: string };
  c3: { title: string; body: string[]; tip: string };
  q1: { question: string; opts: Opt[] };
  q2: { question: string; opts: Opt[] };
  q3: { question: string; opts: Opt[] };
  q4: { question: string; opts: Opt[] };
  m1: { prompt: string; opts: Opt[] };
  m2: { prompt: string; opts: Opt[] };
  b1: { prompt: string; explain: string };
  b2: { prompt: string; explain: string };
  s1: { prompt: string; hints: string[] };
  s2: { prompt: string; hints: string[] };
  s3: { prompt: string; hints: string[] };
  s4: { prompt: string; hints: string[] };
  s5: { prompt: string; hints: string[] };
  recap: string[];
}

function make(t: T): Lesson {
  const steps: Step[] = [
    { kind: 'intro', id: 'i', fox: t.fox },
    { kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body, syntax: 'COUNT(*)   COUNT(coluna)   COUNT(DISTINCT coluna)', example: Q.ex1, tip: t.c1.tip },
    { kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body, syntax: 'SUM(coluna)   AVG(coluna)   MIN(coluna)   MAX(coluna)', example: Q.ex2, tip: t.c2.tip },
    { kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body, syntax: 'SELECT funcao_de_agregacao(...) FROM tabela [WHERE ...];', example: Q.ex3, tip: t.c3.tip },
    { kind: 'choice', id: 'q1', question: t.q1.question, code: Q.q1code, options: O(t.q1.opts, 0) },
    { kind: 'choice', id: 'q2', question: t.q2.question, options: O(t.q2.opts, 1) },
    { kind: 'choice', id: 'q3', question: t.q3.question, options: O(t.q3.opts, 2) },
    { kind: 'choice', id: 'q4', question: t.q4.question, options: O(t.q4.opts, 0) },
    { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: Q.m1, options: O(t.m1.opts, 0) },
    { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: Q.m2, options: O(t.m2.opts, 1) },
    { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: Q.b1, distractors: Q.b1d, explain: t.b1.explain },
    { kind: 'build', id: 'b2', prompt: t.b2.prompt, answer: Q.b2, distractors: Q.b2d, explain: t.b2.explain },
    { kind: 'sql', id: 's1', prompt: t.s1.prompt, solution: Q.s1, hints: t.s1.hints },
    { kind: 'sql', id: 's2', prompt: t.s2.prompt, solution: Q.s2, hints: t.s2.hints },
    { kind: 'sql', id: 's3', prompt: t.s3.prompt, solution: Q.s3, hints: t.s3.hints },
    { kind: 'sql', id: 's4', prompt: t.s4.prompt, solution: Q.s4, hints: t.s4.hints },
    { kind: 'sql', id: 's5', prompt: t.s5.prompt, solution: Q.s5, hints: t.s5.hints },
    { kind: 'recap', id: 'r', points: t.recap },
  ];
  return { id: 'sql-w1-p09', title: t.title, subtitle: t.subtitle, objectives: t.objectives, sources: [SRC.agg, SRC.select, SRC.nulls, SRC.pgAgg, SRC.pgTut], steps };
}

const pt: T = {
  title: 'Contando o Café',
  subtitle: 'COUNT, SUM, AVG, MIN e MAX',
  objectives: [
    'Diferenciar COUNT(*), COUNT(coluna) e COUNT(DISTINCT coluna)',
    'Calcular totais, médias, menores e maiores valores com SUM, AVG, MIN e MAX',
    'Saber como o NULL afeta cada função de agregação',
    'Entender que agregar sem GROUP BY devolve uma única linha, mesmo sem nenhuma linha de entrada',
    'Reconhecer o erro de misturar coluna comum com agregação',
  ],
  fox: 'A dona do café quer números para a reunião: quantos clientes, quantos deixaram email, quanto vale o estoque. Chegou a hora de resumir muitas linhas em um único número.',
  c1: {
    title: 'Contar: três jeitos de COUNT',
    body: [
      'Uma **função de agregação** pega muitas linhas e devolve um único valor. Serve para responder "quantos?", "quanto?" e "qual a média?" sem ler a tabela inteira. Um aviso: os nomes das tabelas e das colunas ficam em português porque o café é brasileiro.',
      '`COUNT(*)` conta **linhas**, não importa o que tem dentro. `COUNT(coluna)` conta só as linhas em que a coluna **não é NULL**. `COUNT(DISTINCT coluna)` conta os valores diferentes, ignorando repetidos e NULL. Na tabela de clientes, `COUNT(*)` dá 10, `COUNT(email)` dá 7 (três clientes sem email) e `COUNT(DISTINCT cidade)` dá 4.',
      'Por isso a escolha importa. Para "quantos clientes temos?", use `COUNT(*)`. Para "quantos têm email cadastrado?", use `COUNT(email)`. Para "em quantas cidades vendemos?", use `COUNT(DISTINCT cidade)`.',
    ],
    tip: 'Contar uma coluna que nunca é NULL, como o id, dá o mesmo que COUNT(*). Mas COUNT(*) deixa claro que você quer contar linhas.',
  },
  c2: {
    title: 'SUM, AVG, MIN e MAX',
    body: [
      '`SUM(coluna)` soma, `AVG(coluna)` tira a média, `MIN(coluna)` acha o menor e `MAX(coluna)` o maior. MIN e MAX também funcionam com texto (ordem alfabética) e com datas. SUM e AVG só fazem sentido com números.',
      '**Todas ignoram o NULL.** A média de 10, NULL e 20 é 15, porque o banco divide a soma (30) por 2, e não por 3. Isso costuma ser o que se quer, mas é bom saber. Se um zero estiver no lugar de um dado que não existe, ele puxa a média para baixo, e a solução é `NULLIF(estoque, 0)`, que você viu na fase anterior. O exemplo mostra as duas médias lado a lado.',
      'Dá para calcular dentro da agregação: `SUM(preco * estoque)` é o valor total parado no estoque. Cuidado: `SUM` de preço sozinho não faz sentido, porque soma preços de itens diferentes sem multiplicar pela quantidade.',
    ],
    tip: 'Em outros bancos: COUNT, SUM, AVG, MIN e MAX são padrão e existem em todos. No SQL Server, a média de uma coluna inteira devolve um inteiro cortado, então escreva AVG(1.0 * coluna). O SQLite também tem TOTAL(coluna), que devolve 0.0 em vez de NULL quando não há linhas.',
  },
  c3: {
    title: 'Uma linha só, e o erro de misturar',
    body: [
      'Agregar **sem GROUP BY** resume a tabela inteira (ou as linhas que passaram no WHERE) em **uma única linha**. O WHERE age antes: primeiro filtra, depois agrega.',
      'Isso vale até quando nenhuma linha passa no filtro. Nesse caso `COUNT(*)` devolve 0, mas `SUM`, `AVG`, `MIN` e `MAX` devolvem NULL, porque não há o que somar nem comparar. O exemplo mostra um status que não existe: ainda assim vem uma linha.',
      'O erro clássico é misturar **coluna comum com agregação**: `SELECT nome, COUNT(*) FROM clientes`. O COUNT devolve uma linha, mas existem 10 nomes. Qual mostrar? O PostgreSQL e a maioria dos bancos dão erro e avisam que a coluna precisa estar no GROUP BY. O SQLite não reclama: ele escolhe um nome qualquer e entrega um resultado enganoso. A solução é tirar a coluna comum ou usar GROUP BY, o assunto da próxima fase.',
    ],
    tip: 'Se a consulta tem uma agregação, toda coluna do SELECT precisa ser agregada ou estar no GROUP BY. Guarde essa regra, ela evita muito resultado errado no SQLite.',
  },
  q1: {
    question: 'A tabela clientes tem 10 linhas e 3 clientes sem email (NULL). O que a consulta abaixo devolve?',
    opts: [
      ['10 e 7', 'Isso. `COUNT(*)` conta as linhas e `COUNT(email)` só as que têm email.'],
      ['10 e 10', 'COUNT(email) pula os NULL. Só COUNT(*) conta a linha toda.'],
      ['7 e 7', 'COUNT(*) não olha para nenhuma coluna. Ele conta todas as 10 linhas.'],
    ],
  },
  q2: {
    question: 'Três pedidos têm desconto de 10, NULL e 20. Quanto vale o AVG(desconto)?',
    opts: [
      ['10, porque o NULL conta como zero', 'O NULL não vira zero. Ele sai do cálculo.'],
      ['15, porque o NULL é ignorado e a conta é 30 dividido por 2', 'Certo. O NULL fica de fora tanto da soma quanto da contagem de linhas.'],
      ['NULL, porque há um NULL no meio', 'Em contas com o operador `+`, sim. Já as funções de agregação ignoram o NULL e devolvem a média do que existe.'],
    ],
  },
  q3: {
    question: 'Nenhum pedido tem status "devolvido". O que `SELECT SUM(quantidade) FROM pedidos WHERE status = \'devolvido\'` devolve?',
    opts: [
      ['Nenhuma linha', 'Uma consulta com agregação e sem GROUP BY sempre devolve uma linha.'],
      ['Uma linha com o valor 0', 'O zero vem do COUNT(*). Já o SUM de um conjunto vazio não é zero.'],
      ['Uma linha com NULL', 'Certo. Não há nada para somar, então o SUM devolve NULL. Já o `COUNT(*)` devolveria 0.'],
    ],
  },
  q4: {
    question: 'Qual consulta responde "em quantas cidades diferentes moram os nossos clientes?"',
    opts: [
      ['`SELECT COUNT(DISTINCT cidade) FROM clientes`', 'Certo. Conta cada cidade uma vez só. O resultado é 4.'],
      ['`SELECT DISTINCT COUNT(cidade) FROM clientes`', 'O COUNT já conta as 10 linhas e vira uma linha só. Depois o DISTINCT não tem o que remover.'],
      ['`SELECT COUNT(*) FROM clientes`', 'Isso conta clientes, e não cidades. O resultado seria 10.'],
    ],
  },
  m1: {
    prompt: 'A dona quer o total de clientes junto com um nome, mas esta consulta devolve um nome qualquer e o número 10. O que está errado?',
    opts: [
      ['Mistura uma coluna comum (`nome`) com uma agregação. Tire o nome ou use GROUP BY', 'Exato. O COUNT devolve uma linha, mas há 10 nomes para escolher. O PostgreSQL daria erro. O SQLite escolhe um e engana você.'],
      ['O COUNT(*) precisa de uma coluna dentro dos parênteses', 'COUNT(*) é válido e conta linhas. O erro está no nome ao lado dele.'],
      ['Falta um DISTINCT antes do nome', 'DISTINCT não resolve: continuaria sem saber qual nome mostrar para uma única contagem.'],
    ],
  },
  m2: {
    prompt: 'A dona perguntou quantos itens foram vendidos no total. A consulta devolve 20, mas a soma das quantidades é bem maior. Por quê?',
    opts: [
      ['Faltou um GROUP BY', 'Sem GROUP BY a consulta resume tudo em uma linha, e é isso que se quer aqui.'],
      ['COUNT conta linhas (20 pedidos). Para somar as quantidades, use SUM(quantidade)', 'Certo. COUNT responde "quantas linhas?" e SUM responde "quanto no total?". São perguntas diferentes.'],
      ['O COUNT só conta números pares', 'Não existe essa regra. COUNT conta qualquer valor que não seja NULL.'],
    ],
  },
  b1: { prompt: 'Monte: o total de clientes e quantos têm email, com os apelidos total e com_email.', explain: 'COUNT(*) conta todas as linhas e COUNT(email) conta só as que têm email. SUM(email) não faz sentido com texto.' },
  b2: { prompt: 'Monte: a média de preço das bebidas, arredondada para 2 casas, com o apelido media.', explain: 'O WHERE filtra as bebidas primeiro, o AVG tira a média e o ROUND arredonda. O GROUP BY ainda não é necessário.' },
  s1: {
    prompt: 'Para a reunião: em uma única linha, mostre o total de clientes com o apelido **total** e quantos têm email cadastrado com o apelido **com_email**.',
    hints: ['Use duas funções COUNT na mesma consulta.', 'Uma conta linhas e a outra conta a coluna email.', '`SELECT COUNT(*) AS total, COUNT(email) AS com_email FROM clientes`'],
  },
  s2: {
    prompt: 'Em quantas cidades diferentes o café tem clientes? Mostre o número com o apelido **cidades**.',
    hints: ['Você quer contar valores diferentes.', 'Use DISTINCT dentro do COUNT.', '`SELECT COUNT(DISTINCT cidade) AS cidades FROM clientes`'],
  },
  s3: {
    prompt: 'A dona quer ver os doces: mostre o menor preço (**menor**), o maior preço (**maior**) e a média de preço arredondada para 2 casas (**media**), só da categoria Doce.',
    hints: ['Use MIN, MAX e AVG, e filtre com WHERE.', 'Envolva o AVG com ROUND(..., 2).', '`SELECT MIN(preco) AS menor, MAX(preco) AS maior, ROUND(AVG(preco), 2) AS media FROM produtos WHERE categoria = \'Doce\'`'],
  },
  s4: {
    prompt: 'Quantos itens já foram entregues no total? Some a quantidade dos pedidos com status entregue, com o apelido **itens**.',
    hints: ['Somar é SUM.', 'Filtre com `status = \'entregue\'`.', '`SELECT SUM(quantidade) AS itens FROM pedidos WHERE status = \'entregue\'`'],
  },
  s5: {
    prompt: 'Quanto dinheiro está parado no estoque? Some preço vezes estoque de todos os produtos, arredondado para 2 casas, com o apelido **valor_estoque**.',
    hints: ['Multiplique as duas colunas dentro do SUM.', 'Arredonde o resultado com ROUND(..., 2).', '`SELECT ROUND(SUM(preco * estoque), 2) AS valor_estoque FROM produtos`'],
  },
  recap: [
    '`COUNT(*)` conta linhas, `COUNT(coluna)` conta as que não são NULL e `COUNT(DISTINCT coluna)` conta valores diferentes.',
    '`SUM`, `AVG`, `MIN` e `MAX` ignoram o NULL. Em um conjunto vazio, `COUNT(*)` dá 0 e as outras dão NULL.',
    'Agregar sem `GROUP BY` devolve uma linha só, e o `WHERE` filtra antes de agregar.',
    'Misturar coluna comum com agregação dá erro na maioria dos bancos e resultado enganoso no SQLite. Em outros bancos, as mesmas funções existem, e o SQL Server corta a média de inteiros.',
  ],
};

const en: T = {
  title: 'Counting the Café',
  subtitle: 'COUNT, SUM, AVG, MIN and MAX',
  objectives: [
    'Tell apart COUNT(*), COUNT(column) and COUNT(DISTINCT column)',
    'Calculate totals, averages, smallest and largest values with SUM, AVG, MIN and MAX',
    'Know how NULL affects each aggregate function',
    'Understand that aggregating without GROUP BY returns a single row, even with no input rows',
    'Recognize the mistake of mixing a plain column with an aggregate',
  ],
  fox: 'The café owner wants numbers for the meeting: how many customers, how many left an email, how much the stock is worth. Time to squeeze many rows into one number.',
  c1: {
    title: 'Counting: three kinds of COUNT',
    body: [
      'An **aggregate function** takes many rows and returns a single value. It answers "how many?", "how much?" and "what is the average?" without reading the whole table. A note: the table and column names are in Portuguese because the café is Brazilian.',
      '`COUNT(*)` counts **rows**, no matter what is inside. `COUNT(column)` counts only the rows where the column is **not NULL**. `COUNT(DISTINCT column)` counts different values, ignoring repeats and NULL. In the clients table, `COUNT(*)` gives 10, `COUNT(email)` gives 7 (three customers have no email) and `COUNT(DISTINCT cidade)` gives 4.',
      'That is why the choice matters. For "how many customers do we have?", use `COUNT(*)`. For "how many have an email on file?", use `COUNT(email)`. For "in how many cities do we sell?", use `COUNT(DISTINCT cidade)`.',
    ],
    tip: 'Counting a column that is never NULL, like the id, gives the same as COUNT(*). But COUNT(*) makes it clear that you want to count rows.',
  },
  c2: {
    title: 'SUM, AVG, MIN and MAX',
    body: [
      '`SUM(column)` adds up, `AVG(column)` gives the average, `MIN(column)` finds the smallest and `MAX(column)` the largest. MIN and MAX also work with text (alphabetical order) and dates. SUM and AVG only make sense with numbers.',
      '**All of them ignore NULL.** The average of 10, NULL and 20 is 15, because the database divides the sum (30) by 2, not by 3. That is usually what you want, but it is good to know. If a zero stands in for data that does not exist, it pulls the average down, and the fix is `NULLIF(estoque, 0)`, which you saw in the previous phase. The example shows both averages side by side.',
      'You can calculate inside the aggregate: `SUM(preco * estoque)` is the total value sitting in stock. Careful: `SUM` of price alone makes no sense, because it adds prices of different items without multiplying by the quantity.',
    ],
    tip: 'In other databases: COUNT, SUM, AVG, MIN and MAX are standard and exist everywhere. In SQL Server, the average of an integer column returns a truncated integer, so write AVG(1.0 * column). SQLite also has TOTAL(column), which returns 0.0 instead of NULL when there are no rows.',
  },
  c3: {
    title: 'A single row, and the mixing mistake',
    body: [
      'Aggregating **without GROUP BY** squeezes the whole table (or the rows that passed the WHERE) into **one single row**. WHERE acts first: it filters, then it aggregates.',
      'This holds even when no row passes the filter. In that case `COUNT(*)` returns 0, but `SUM`, `AVG`, `MIN` and `MAX` return NULL, because there is nothing to add or compare. The example uses a status that does not exist, and still one row comes back.',
      'The classic mistake is mixing a **plain column with an aggregate**: `SELECT nome, COUNT(*) FROM clientes`. COUNT returns one row, but there are 10 names. Which one to show? PostgreSQL and most databases raise an error saying the column must be in GROUP BY. SQLite does not complain: it picks any name and hands you a misleading result. The fix is to remove the plain column or use GROUP BY, the topic of the next phase.',
    ],
    tip: 'If a query has an aggregate, every column in the SELECT must be aggregated or be in the GROUP BY. Keep that rule in mind, it prevents many wrong results in SQLite.',
  },
  q1: {
    question: 'The clientes table has 10 rows and 3 customers with no email (NULL). What does the query below return?',
    opts: [
      ['10 and 7', 'Yes. `COUNT(*)` counts rows and `COUNT(email)` only those with an email.'],
      ['10 and 10', 'COUNT(email) skips NULL. Only COUNT(*) counts the whole row.'],
      ['7 and 7', 'COUNT(*) does not look at any column. It counts all 10 rows.'],
    ],
  },
  q2: {
    question: 'Three orders have a discount of 10, NULL and 20. What is AVG(discount)?',
    opts: [
      ['10, because NULL counts as zero', 'NULL does not become zero. It is left out of the calculation.'],
      ['15, because NULL is ignored and the math is 30 divided by 2', 'Correct. NULL is left out of both the sum and the row count.'],
      ['NULL, because there is a NULL in the middle', 'With the `+` operator, yes. Aggregate functions ignore NULL and return the average of what exists.'],
    ],
  },
  q3: {
    question: 'No order has the status "devolvido". What does `SELECT SUM(quantidade) FROM pedidos WHERE status = \'devolvido\'` return?',
    opts: [
      ['No rows', 'A query with an aggregate and no GROUP BY always returns one row.'],
      ['One row with the value 0', 'The zero comes from COUNT(*). The SUM of an empty set is not zero.'],
      ['One row with NULL', 'Correct. There is nothing to add, so SUM returns NULL. `COUNT(*)` would return 0.'],
    ],
  },
  q4: {
    question: 'Which query answers "in how many different cities do our customers live?"',
    opts: [
      ['`SELECT COUNT(DISTINCT cidade) FROM clientes`', 'Correct. It counts each city once. The result is 4.'],
      ['`SELECT DISTINCT COUNT(cidade) FROM clientes`', 'COUNT already counts the 10 rows and becomes a single row. Then DISTINCT has nothing to remove.'],
      ['`SELECT COUNT(*) FROM clientes`', 'That counts customers, not cities. The result would be 10.'],
    ],
  },
  m1: {
    prompt: 'The owner wants the total of customers along with a name, but this query returns some random name and the number 10. What is wrong?',
    opts: [
      ['It mixes a plain column (`nome`) with an aggregate. Remove the name or use GROUP BY', 'Exactly. COUNT returns one row, but there are 10 names to pick from. PostgreSQL would raise an error. SQLite picks one and fools you.'],
      ['COUNT(*) needs a column inside the parentheses', 'COUNT(*) is valid and counts rows. The mistake is the name next to it.'],
      ['It needs a DISTINCT before the name', 'DISTINCT does not fix it: you still would not know which name to show for a single count.'],
    ],
  },
  m2: {
    prompt: 'The owner asked how many items were sold in total. The query returns 20, but the sum of the quantities is much larger. Why?',
    opts: [
      ['It needs a GROUP BY', 'Without GROUP BY the query squeezes everything into one row, which is what we want here.'],
      ['COUNT counts rows (20 orders). To add up the quantities, use SUM(quantidade)', 'Correct. COUNT answers "how many rows?" and SUM answers "how much in total?". They are different questions.'],
      ['COUNT only counts even numbers', 'There is no such rule. COUNT counts any value that is not NULL.'],
    ],
  },
  b1: { prompt: 'Build: the total number of customers and how many have an email, with the aliases total and com_email.', explain: 'COUNT(*) counts all rows and COUNT(email) counts only those with an email. SUM(email) makes no sense with text.' },
  b2: { prompt: 'Build: the average price of drinks, rounded to 2 decimals, with the alias media.', explain: 'WHERE filters the drinks first, AVG takes the average and ROUND rounds it. GROUP BY is not needed yet.' },
  s1: {
    prompt: 'For the meeting: in a single row, show the total number of customers with the alias **total** and how many have an email on file with the alias **com_email**.',
    hints: ['Use two COUNT functions in the same query.', 'One counts rows and the other counts the email column.', '`SELECT COUNT(*) AS total, COUNT(email) AS com_email FROM clientes`'],
  },
  s2: {
    prompt: 'In how many different cities does the café have customers? Show the number with the alias **cidades**.',
    hints: ['You want to count different values.', 'Use DISTINCT inside COUNT.', '`SELECT COUNT(DISTINCT cidade) AS cidades FROM clientes`'],
  },
  s3: {
    prompt: 'The owner wants to see desserts: show the lowest price (**menor**), the highest price (**maior**) and the average price rounded to 2 decimals (**media**), only for the category Doce.',
    hints: ['Use MIN, MAX and AVG, and filter with WHERE.', 'Wrap AVG with ROUND(..., 2).', '`SELECT MIN(preco) AS menor, MAX(preco) AS maior, ROUND(AVG(preco), 2) AS media FROM produtos WHERE categoria = \'Doce\'`'],
  },
  s4: {
    prompt: 'How many items have been delivered in total? Add up the quantity of the orders with status entregue, with the alias **itens**.',
    hints: ['Adding up is SUM.', 'Filter with `status = \'entregue\'`.', '`SELECT SUM(quantidade) AS itens FROM pedidos WHERE status = \'entregue\'`'],
  },
  s5: {
    prompt: 'How much money is sitting in stock? Add up price times stock for all products, rounded to 2 decimals, with the alias **valor_estoque**.',
    hints: ['Multiply the two columns inside SUM.', 'Round the result with ROUND(..., 2).', '`SELECT ROUND(SUM(preco * estoque), 2) AS valor_estoque FROM produtos`'],
  },
  recap: [
    '`COUNT(*)` counts rows, `COUNT(column)` counts the ones that are not NULL and `COUNT(DISTINCT column)` counts different values.',
    '`SUM`, `AVG`, `MIN` and `MAX` ignore NULL. On an empty set, `COUNT(*)` gives 0 and the others give NULL.',
    'Aggregating without `GROUP BY` returns a single row, and `WHERE` filters before aggregating.',
    'Mixing a plain column with an aggregate is an error in most databases and a misleading result in SQLite. In other databases the same functions exist, and SQL Server truncates the average of integers.',
  ],
};

const es: T = {
  title: 'Contando el Café',
  subtitle: 'COUNT, SUM, AVG, MIN y MAX',
  objectives: [
    'Diferenciar COUNT(*), COUNT(columna) y COUNT(DISTINCT columna)',
    'Calcular totales, promedios, el menor y el mayor valor con SUM, AVG, MIN y MAX',
    'Saber cómo afecta el NULL a cada función de agregación',
    'Entender que agregar sin GROUP BY devuelve una sola fila, incluso sin filas de entrada',
    'Reconocer el error de mezclar una columna común con una agregación',
  ],
  fox: 'La dueña del café quiere números para la reunión: cuántos clientes hay, cuántos dejaron correo, cuánto vale el stock. Llegó la hora de resumir muchas filas en un solo número.',
  c1: {
    title: 'Contar: tres formas de COUNT',
    body: [
      'Una **función de agregación** toma muchas filas y devuelve un solo valor. Sirve para responder "¿cuántos?", "¿cuánto?" y "¿cuál es el promedio?" sin leer toda la tabla. Una nota: los nombres de las tablas y de las columnas están en portugués porque el café es brasileño.',
      '`COUNT(*)` cuenta **filas**, no importa lo que tengan dentro. `COUNT(columna)` cuenta solo las filas en que la columna **no es NULL**. `COUNT(DISTINCT columna)` cuenta los valores distintos, ignorando repetidos y NULL. En la tabla de clientes, `COUNT(*)` da 10, `COUNT(email)` da 7 (tres clientes sin correo) y `COUNT(DISTINCT cidade)` da 4.',
      'Por eso importa la elección. Para "¿cuántos clientes tenemos?", usa `COUNT(*)`. Para "¿cuántos tienen correo registrado?", usa `COUNT(email)`. Para "¿en cuántas ciudades vendemos?", usa `COUNT(DISTINCT cidade)`.',
    ],
    tip: 'Contar una columna que nunca es NULL, como el id, da lo mismo que COUNT(*). Pero COUNT(*) deja claro que quieres contar filas.',
  },
  c2: {
    title: 'SUM, AVG, MIN y MAX',
    body: [
      '`SUM(columna)` suma, `AVG(columna)` saca el promedio, `MIN(columna)` encuentra el menor y `MAX(columna)` el mayor. MIN y MAX también funcionan con texto (orden alfabético) y con fechas. SUM y AVG solo tienen sentido con números.',
      '**Todas ignoran el NULL.** El promedio de 10, NULL y 20 es 15, porque la base divide la suma (30) entre 2, y no entre 3. Eso suele ser lo que se quiere, pero conviene saberlo. Si un cero ocupa el lugar de un dato que no existe, baja el promedio, y la solución es `NULLIF(estoque, 0)`, que viste en la fase anterior. El ejemplo muestra los dos promedios lado a lado.',
      'Puedes calcular dentro de la agregación: `SUM(preco * estoque)` es el valor total parado en el stock. Cuidado: `SUM` del precio solo no tiene sentido, porque suma precios de productos distintos sin multiplicar por la cantidad.',
    ],
    tip: 'En otros motores: COUNT, SUM, AVG, MIN y MAX son estándar y existen en todos. En SQL Server, el promedio de una columna entera devuelve un entero truncado, así que escribe AVG(1.0 * columna). SQLite también tiene TOTAL(columna), que devuelve 0.0 en lugar de NULL cuando no hay filas.',
  },
  c3: {
    title: 'Una sola fila, y el error de mezclar',
    body: [
      'Agregar **sin GROUP BY** resume toda la tabla (o las filas que pasaron el WHERE) en **una sola fila**. El WHERE actúa primero: filtra y después agrega.',
      'Esto vale incluso cuando ninguna fila pasa el filtro. En ese caso `COUNT(*)` devuelve 0, pero `SUM`, `AVG`, `MIN` y `MAX` devuelven NULL, porque no hay nada que sumar ni comparar. El ejemplo usa un status que no existe, y aun así llega una fila.',
      'El error clásico es mezclar una **columna común con una agregación**: `SELECT nome, COUNT(*) FROM clientes`. COUNT devuelve una fila, pero hay 10 nombres. ¿Cuál mostrar? PostgreSQL y la mayoría de los motores dan error y avisan que la columna debe estar en el GROUP BY. SQLite no se queja: elige un nombre cualquiera y te entrega un resultado engañoso. La solución es quitar la columna común o usar GROUP BY, el tema de la próxima fase.',
    ],
    tip: 'Si la consulta tiene una agregación, toda columna del SELECT debe estar agregada o estar en el GROUP BY. Guarda esa regla, evita muchos resultados errados en SQLite.',
  },
  q1: {
    question: 'La tabla clientes tiene 10 filas y 3 clientes sin correo (NULL). ¿Qué devuelve la consulta de abajo?',
    opts: [
      ['10 y 7', 'Eso. `COUNT(*)` cuenta las filas y `COUNT(email)` solo las que tienen correo.'],
      ['10 y 10', 'COUNT(email) salta los NULL. Solo COUNT(*) cuenta la fila completa.'],
      ['7 y 7', 'COUNT(*) no mira ninguna columna. Cuenta las 10 filas.'],
    ],
  },
  q2: {
    question: 'Tres pedidos tienen descuento de 10, NULL y 20. ¿Cuánto vale AVG(descuento)?',
    opts: [
      ['10, porque el NULL cuenta como cero', 'El NULL no se convierte en cero. Queda fuera del cálculo.'],
      ['15, porque el NULL se ignora y la cuenta es 30 dividido entre 2', 'Correcto. El NULL queda fuera tanto de la suma como del conteo de filas.'],
      ['NULL, porque hay un NULL en medio', 'Con el operador `+`, sí. Las funciones de agregación ignoran el NULL y devuelven el promedio de lo que existe.'],
    ],
  },
  q3: {
    question: 'Ningún pedido tiene el status "devolvido". ¿Qué devuelve `SELECT SUM(quantidade) FROM pedidos WHERE status = \'devolvido\'`?',
    opts: [
      ['Ninguna fila', 'Una consulta con agregación y sin GROUP BY siempre devuelve una fila.'],
      ['Una fila con el valor 0', 'El cero viene del COUNT(*). El SUM de un conjunto vacío no es cero.'],
      ['Una fila con NULL', 'Correcto. No hay nada que sumar, así que SUM devuelve NULL. `COUNT(*)` devolvería 0.'],
    ],
  },
  q4: {
    question: '¿Qué consulta responde "¿en cuántas ciudades distintas viven nuestros clientes?"',
    opts: [
      ['`SELECT COUNT(DISTINCT cidade) FROM clientes`', 'Correcto. Cuenta cada ciudad una sola vez. El resultado es 4.'],
      ['`SELECT DISTINCT COUNT(cidade) FROM clientes`', 'COUNT ya cuenta las 10 filas y queda en una sola fila. Después DISTINCT no tiene qué quitar.'],
      ['`SELECT COUNT(*) FROM clientes`', 'Eso cuenta clientes, no ciudades. El resultado sería 10.'],
    ],
  },
  m1: {
    prompt: 'La dueña quiere el total de clientes junto con un nombre, pero esta consulta devuelve un nombre cualquiera y el número 10. ¿Qué está mal?',
    opts: [
      ['Mezcla una columna común (`nome`) con una agregación. Quita el nombre o usa GROUP BY', 'Exacto. COUNT devuelve una fila, pero hay 10 nombres para elegir. PostgreSQL daría error. SQLite elige uno y te engaña.'],
      ['COUNT(*) necesita una columna dentro de los paréntesis', 'COUNT(*) es válido y cuenta filas. El error está en el nombre que lo acompaña.'],
      ['Falta un DISTINCT antes del nombre', 'DISTINCT no lo arregla: seguirías sin saber qué nombre mostrar para un único conteo.'],
    ],
  },
  m2: {
    prompt: 'La dueña preguntó cuántos productos se vendieron en total. La consulta devuelve 20, pero la suma de las cantidades es mucho mayor. ¿Por qué?',
    opts: [
      ['Faltó un GROUP BY', 'Sin GROUP BY la consulta resume todo en una fila, y eso es lo que se quiere aquí.'],
      ['COUNT cuenta filas (20 pedidos). Para sumar las cantidades, usa SUM(quantidade)', 'Correcto. COUNT responde "¿cuántas filas?" y SUM responde "¿cuánto en total?". Son preguntas distintas.'],
      ['COUNT solo cuenta números pares', 'No existe esa regla. COUNT cuenta cualquier valor que no sea NULL.'],
    ],
  },
  b1: { prompt: 'Arma: el total de clientes y cuántos tienen correo, con los alias total y com_email.', explain: 'COUNT(*) cuenta todas las filas y COUNT(email) cuenta solo las que tienen correo. SUM(email) no tiene sentido con texto.' },
  b2: { prompt: 'Arma: el precio promedio de las bebidas, redondeado a 2 decimales, con el alias media.', explain: 'El WHERE filtra primero las bebidas, AVG saca el promedio y ROUND redondea. GROUP BY todavía no hace falta.' },
  s1: {
    prompt: 'Para la reunión: en una sola fila, muestra el total de clientes con el alias **total** y cuántos tienen correo registrado con el alias **com_email**.',
    hints: ['Usa dos funciones COUNT en la misma consulta.', 'Una cuenta filas y la otra cuenta la columna email.', '`SELECT COUNT(*) AS total, COUNT(email) AS com_email FROM clientes`'],
  },
  s2: {
    prompt: '¿En cuántas ciudades distintas tiene clientes el café? Muestra el número con el alias **cidades**.',
    hints: ['Quieres contar valores distintos.', 'Usa DISTINCT dentro de COUNT.', '`SELECT COUNT(DISTINCT cidade) AS cidades FROM clientes`'],
  },
  s3: {
    prompt: 'La dueña quiere ver los dulces: muestra el menor precio (**menor**), el mayor precio (**maior**) y el precio promedio redondeado a 2 decimales (**media**), solo de la categoría Doce.',
    hints: ['Usa MIN, MAX y AVG, y filtra con WHERE.', 'Envuelve el AVG con ROUND(..., 2).', '`SELECT MIN(preco) AS menor, MAX(preco) AS maior, ROUND(AVG(preco), 2) AS media FROM produtos WHERE categoria = \'Doce\'`'],
  },
  s4: {
    prompt: '¿Cuántos productos se entregaron en total? Suma la cantidad de los pedidos con status entregue, con el alias **itens**.',
    hints: ['Sumar es SUM.', 'Filtra con `status = \'entregue\'`.', '`SELECT SUM(quantidade) AS itens FROM pedidos WHERE status = \'entregue\'`'],
  },
  s5: {
    prompt: '¿Cuánto dinero está parado en el stock? Suma precio por stock de todos los productos, redondeado a 2 decimales, con el alias **valor_estoque**.',
    hints: ['Multiplica las dos columnas dentro del SUM.', 'Redondea el resultado con ROUND(..., 2).', '`SELECT ROUND(SUM(preco * estoque), 2) AS valor_estoque FROM produtos`'],
  },
  recap: [
    '`COUNT(*)` cuenta filas, `COUNT(columna)` cuenta las que no son NULL y `COUNT(DISTINCT columna)` cuenta valores distintos.',
    '`SUM`, `AVG`, `MIN` y `MAX` ignoran el NULL. En un conjunto vacío, `COUNT(*)` da 0 y las demás dan NULL.',
    'Agregar sin `GROUP BY` devuelve una sola fila, y el `WHERE` filtra antes de agregar.',
    'Mezclar una columna común con una agregación da error en la mayoría de los motores y un resultado engañoso en SQLite. En otros motores existen las mismas funciones, y SQL Server trunca el promedio de enteros.',
  ],
};

export const lesson: LocalizedLesson = { number: 9, pt: make(pt), en: make(en), es: make(es) };
