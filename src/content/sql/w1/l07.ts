import type { Lesson, Step } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 7: ORDER BY, LIMIT, OFFSET e DISTINCT. O SQL é compartilhado; só os textos mudam por idioma.

const SRC = {
  select: { label: 'SQLite: SELECT', url: 'https://www.sqlite.org/lang_select.html' },
  pgSort: { label: 'PostgreSQL: ORDER BY', url: 'https://www.postgresql.org/docs/current/queries-order.html' },
  pgLimit: { label: 'PostgreSQL: LIMIT and OFFSET', url: 'https://www.postgresql.org/docs/current/queries-limit.html' },
  pgDistinct: { label: 'PostgreSQL: DISTINCT', url: 'https://www.postgresql.org/docs/current/queries-select-lists.html' },
};

const Q = {
  ex1: 'SELECT nome, categoria, preco FROM produtos ORDER BY categoria, preco DESC;',
  ex2: 'SELECT nome, cidade FROM clientes ORDER BY nome LIMIT 3 OFFSET 3;',
  ex3: 'SELECT DISTINCT cidade FROM clientes ORDER BY cidade;',
  q1code: 'SELECT nome FROM clientes LIMIT 3;',
  q3code: 'SELECT nome, email FROM clientes ORDER BY email;',
  m1: 'SELECT nome, preco FROM produtos LIMIT 3 ORDER BY preco DESC;',
  m2: 'SELECT DISTINCT cidade, nome FROM clientes;',
  b1: ['SELECT', 'nome, preco', 'FROM', 'produtos', 'ORDER BY', 'preco', 'ASC', 'LIMIT', '3', ';'],
  b1d: ['DESC', 'WHERE'],
  b2: ['SELECT', 'nome, cidade', 'FROM', 'clientes', 'ORDER BY', 'nome', 'LIMIT', '4', 'OFFSET', '4', ';'],
  b2d: ['DESC', 'WHERE'],
  s1: 'SELECT nome, preco FROM produtos ORDER BY preco DESC LIMIT 3;',
  s2: 'SELECT nome, categoria, preco FROM produtos ORDER BY categoria, preco DESC;',
  s3: 'SELECT nome, cidade FROM clientes ORDER BY nome LIMIT 4 OFFSET 4;',
  s4: 'SELECT DISTINCT status FROM pedidos ORDER BY status;',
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
  m1: { prompt: string; opts: Opt[] };
  m2: { prompt: string; opts: Opt[] };
  b1: { prompt: string; explain: string };
  b2: { prompt: string; explain: string };
  s1: { prompt: string; hints: string[] };
  s2: { prompt: string; hints: string[] };
  s3: { prompt: string; hints: string[] };
  s4: { prompt: string; hints: string[] };
  recap: string[];
}

function make(t: T): Lesson {
  const steps: Step[] = [
    { kind: 'intro', id: 'i', fox: t.fox },
    { kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body, syntax: 'SELECT ... FROM ... WHERE ... ORDER BY coluna [ASC | DESC], coluna2 [ASC | DESC];', example: Q.ex1, tip: t.c1.tip },
    { kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body, syntax: 'SELECT ... ORDER BY ... LIMIT quantas [OFFSET quantas_pular];', example: Q.ex2, tip: t.c2.tip },
    { kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body, syntax: 'SELECT DISTINCT coluna1, coluna2 FROM tabela;', example: Q.ex3, tip: t.c3.tip },
    { kind: 'choice', id: 'q1', question: t.q1.question, code: Q.q1code, options: O(t.q1.opts, 0) },
    { kind: 'choice', id: 'q2', question: t.q2.question, options: O(t.q2.opts, 1) },
    { kind: 'choice', id: 'q3', question: t.q3.question, code: Q.q3code, options: O(t.q3.opts, 0) },
    { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: Q.m1, options: O(t.m1.opts, 0) },
    { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: Q.m2, options: O(t.m2.opts, 1) },
    { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: Q.b1, distractors: Q.b1d, explain: t.b1.explain },
    { kind: 'build', id: 'b2', prompt: t.b2.prompt, answer: Q.b2, distractors: Q.b2d, explain: t.b2.explain },
    { kind: 'sql', id: 's1', prompt: t.s1.prompt, solution: Q.s1, ordered: true, hints: t.s1.hints },
    { kind: 'sql', id: 's2', prompt: t.s2.prompt, solution: Q.s2, ordered: true, hints: t.s2.hints },
    { kind: 'sql', id: 's3', prompt: t.s3.prompt, solution: Q.s3, ordered: true, hints: t.s3.hints },
    { kind: 'sql', id: 's4', prompt: t.s4.prompt, solution: Q.s4, ordered: true, hints: t.s4.hints },
    { kind: 'recap', id: 'r', points: t.recap },
  ];
  return { id: 'sql-w1-p07', title: t.title, subtitle: t.subtitle, objectives: t.objectives, sources: [SRC.select, SRC.pgSort, SRC.pgLimit, SRC.pgDistinct], steps };
}

const pt: T = {
  title: 'Ranking do Café',
  subtitle: 'ORDER BY, LIMIT, OFFSET e DISTINCT',
  objectives: [
    'Ordenar com ORDER BY, em ordem crescente (ASC, o padrão) e decrescente (DESC)',
    'Ordenar por várias colunas e saber onde o NULL aparece na ordenação',
    'Pegar os N primeiros (top N) com LIMIT e paginar com OFFSET',
    'Remover repetições com DISTINCT e entender que ele olha a linha inteira',
    'Reconhecer como outros bancos fazem o mesmo (TOP, FETCH FIRST)',
  ],
  fox: 'A dona do café quer um quadro na parede com os produtos mais caros e uma lista de clientes em ordem. Vamos aprender a ordenar e a cortar uma lista.',
  c1: {
    title: 'ORDER BY: você escolhe a ordem',
    body: [
      '`ORDER BY coluna` ordena o resultado. `ASC` (crescente) é o padrão e `DESC` (decrescente) inverte. Em texto, a ordem é alfabética; em datas gravadas como texto, `2026-11-02` ordena certo porque ano, mês e dia vêm nessa ordem.',
      'Dá para ordenar por várias colunas, separadas por vírgula. A segunda só desempata o que a primeira deixou igual: `ORDER BY categoria, preco DESC` agrupa por categoria e, dentro de cada uma, mostra do mais caro ao mais barato. Cada coluna tem o seu próprio ASC ou DESC.',
      '**Sem ORDER BY, o banco não promete ordem nenhuma.** Ela pode até parecer certa hoje e mudar amanhã. Se a ordem importa para quem lê, sempre peça. Um detalhe: nas tabelas deste curso, os nomes estão em português porque o café é brasileiro.',
    ],
    tip: 'Dá para ordenar por uma coluna que você nem mostra no SELECT. A ordem dos clientes por idade não exige que a idade apareça.',
  },
  c2: {
    title: 'LIMIT e OFFSET: top N e páginas',
    body: [
      '`LIMIT 3` devolve só as 3 primeiras linhas **depois** de ordenar. É assim que se faz um "top 3": ordena do jeito certo e corta. Sem ORDER BY, o LIMIT corta linhas quaisquer.',
      '`OFFSET 3` pula as 3 primeiras linhas antes de contar o LIMIT. Juntos, viram páginas: com 4 itens por página, a página 1 é `LIMIT 4`, a página 2 é `LIMIT 4 OFFSET 4` e a página 3 é `LIMIT 4 OFFSET 8`. A conta é (página menos 1) vezes o tamanho da página. Isso só funciona se a ordem for estável, então ordene por uma coluna sem repetição ou desempate por `id`.',
      'Em outros bancos: PostgreSQL e MySQL usam `LIMIT` e `OFFSET` como o SQLite. O padrão oficial do SQL é `OFFSET 3 ROWS FETCH FIRST 3 ROWS ONLY`, aceito no PostgreSQL, no Oracle e no SQL Server. O SQL Server também tem `SELECT TOP 3 ...`, escrito logo depois do SELECT. No SQL Server, OFFSET e FETCH exigem um ORDER BY.',
    ],
    tip: 'Paginar com OFFSET grande fica lento em tabelas enormes, porque o banco ainda lê as linhas que vai pular. Para este curso, o importante é entender a conta da página.',
  },
  c3: {
    title: 'DISTINCT: sem repetidos',
    body: [
      '`SELECT DISTINCT cidade FROM clientes` mostra cada cidade uma única vez, mesmo que muitos clientes morem nela. É a forma de perguntar "quais valores existem?".',
      'O DISTINCT olha a **linha inteira** do resultado, não só a primeira coluna. `SELECT DISTINCT cidade, nome` só remove linhas em que cidade E nome se repetem juntos. Como cada nome é diferente, nada some.',
      'DISTINCT não é um conserto para uma consulta que devolve linhas repetidas por engano. Se as repetições aparecem sem você esperar, descubra a causa antes de escondê-las. Para contar quantos valores diferentes existem, a fase de agregações traz `COUNT(DISTINCT coluna)`.',
    ],
    tip: 'No DISTINCT, dois NULL contam como iguais e viram uma linha só. É uma exceção à regra de que NULL não é igual a nada.',
  },
  q1: {
    question: 'Você roda a consulta abaixo, sem ORDER BY. Quais 3 clientes vêm?',
    opts: [
      ['Não é garantido: sem ORDER BY o banco pode devolver quaisquer 3 linhas', 'Isso. Hoje podem vir Ana, Bruno e Carla, mas nada promete isso. Em relatório, sempre ordene antes de cortar.'],
      ['Sempre os 3 primeiros em ordem alfabética', 'Ordem alfabética só existe se você pedir com ORDER BY nome.'],
      ['Sempre os 3 clientes mais recentes', 'O banco não ordena por data sozinho. Ele só devolve o que achar mais fácil de ler.'],
    ],
  },
  q2: {
    question: 'Com 4 clientes por página, ordenados por nome, qual consulta mostra a página 3?',
    opts: [
      ['`LIMIT 4 OFFSET 4`', 'Isso pula 4 linhas, ou seja, mostra a página 2. Para a página 3 é preciso pular 8.'],
      ['`LIMIT 4 OFFSET 8`', 'Certo. Pula as páginas 1 e 2 (2 vezes 4 linhas) e mostra as 4 seguintes.'],
      ['`LIMIT 12`', 'Isso traz as 12 primeiras linhas de uma vez, e não só a página 3.'],
    ],
  },
  q3: {
    question: 'No SQLite, onde aparecem os clientes sem email (NULL) nesta consulta, em ordem crescente?',
    opts: [
      ['No começo, antes de todos os emails', 'Isso. No SQLite o NULL é tratado como o menor valor, então vem primeiro no ASC e por último no DESC.'],
      ['No fim, depois de todos os emails', 'Esse é o comportamento do PostgreSQL, que põe NULL por último no ASC. Cada banco decide, então confira.'],
      ['Eles são removidos do resultado', 'ORDER BY nunca remove linhas, só muda a posição delas. Quem remove é o WHERE.'],
    ],
  },
  m1: {
    prompt: 'A dona pediu os 3 produtos mais caros, mas esta consulta dá erro de sintaxe. O que está errado?',
    opts: [
      ['O ORDER BY precisa vir antes do LIMIT', 'Exato. A ordem das cláusulas é fixa: SELECT, FROM, WHERE, ORDER BY, LIMIT e OFFSET. Ordena primeiro, corta depois.'],
      ['O DESC deveria vir antes de preco', 'O DESC vem depois da coluna que ele afeta: `ORDER BY preco DESC`.'],
      ['LIMIT não funciona junto com ORDER BY', 'Funciona e é a dupla mais comum: ordenar e depois cortar.'],
    ],
  },
  m2: {
    prompt: 'A dona quer ver cada cidade uma vez só, mas a consulta devolve 10 linhas, uma por cliente. Por quê?',
    opts: [
      ['O DISTINCT só funciona com números', 'Funciona com texto, números e datas.'],
      ['O DISTINCT compara a linha inteira, e o nome torna cada linha diferente', 'Certo. Cada nome é diferente, então nenhuma linha se repete. Para ver só as cidades, selecione apenas `cidade`.'],
      ['Faltou um ORDER BY para o DISTINCT agir', 'O DISTINCT age sozinho. O ORDER BY só muda a ordem de exibição.'],
    ],
  },
  b1: { prompt: 'Monte a consulta: os 3 produtos mais baratos (nome e preço).', explain: 'Ordena do menor para o maior com ASC e corta nos 3 primeiros com LIMIT. O DESC e o WHERE não entram.' },
  b2: { prompt: 'Monte a consulta: a página 2 dos clientes (nome e cidade), 4 por página, em ordem de nome.', explain: 'Ordena por nome, pula as 4 primeiras linhas com OFFSET 4 e mostra as 4 seguintes com LIMIT 4.' },
  s1: {
    prompt: 'Quadro da parede: **nome** e **preco** dos **3 produtos mais caros**, do mais caro para o mais barato.',
    hints: ['O mais caro vem primeiro, então use DESC.', 'Depois de ordenar, corte com LIMIT.', '`SELECT nome, preco FROM produtos ORDER BY preco DESC LIMIT 3`'],
  },
  s2: {
    prompt: 'O cardápio: mostre **nome**, **categoria** e **preco** de todos os produtos, em ordem de categoria e, dentro de cada categoria, do mais caro ao mais barato.',
    hints: ['São duas colunas no ORDER BY, separadas por vírgula.', 'Só a segunda coluna precisa do DESC.', '`SELECT nome, categoria, preco FROM produtos ORDER BY categoria, preco DESC`'],
  },
  s3: {
    prompt: 'A lista de clientes tem 4 nomes por página. Mostre **nome** e **cidade** da **página 2**, em ordem alfabética de nome.',
    hints: ['Ordene por nome primeiro.', 'A página 2 pula as 4 linhas da página 1.', '`SELECT nome, cidade FROM clientes ORDER BY nome LIMIT 4 OFFSET 4`'],
  },
  s4: {
    prompt: 'Quais **status** de pedido existem? Mostre cada status uma vez só, em ordem alfabética.',
    hints: ['O DISTINCT vem logo depois do SELECT.', 'A tabela é pedidos e a coluna é status.', '`SELECT DISTINCT status FROM pedidos ORDER BY status`'],
  },
  recap: [
    'A ordem das cláusulas é fixa: `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `LIMIT` e `OFFSET`.',
    'Sem `ORDER BY` a ordem não é garantida. Com várias colunas, a segunda só desempata a primeira, e cada uma tem seu `ASC` ou `DESC`.',
    'Top N é ordenar e cortar com `LIMIT`. A página N é `LIMIT tamanho OFFSET (N - 1) * tamanho`. Em outros bancos: `TOP` e `FETCH FIRST`.',
    '`DISTINCT` remove linhas repetidas considerando a linha inteira. O NULL vem primeiro no SQLite e por último no PostgreSQL.',
  ],
};

const en: T = {
  title: 'Café Ranking',
  subtitle: 'ORDER BY, LIMIT, OFFSET and DISTINCT',
  objectives: [
    'Sort with ORDER BY, ascending (ASC, the default) and descending (DESC)',
    'Sort by several columns and know where NULL shows up when sorting',
    'Get the top N rows with LIMIT and paginate with OFFSET',
    'Remove repeated rows with DISTINCT and understand that it checks the whole row',
    'Recognize how other databases do the same thing (TOP, FETCH FIRST)',
  ],
  fox: 'The café owner wants a board on the wall with our priciest items, and a list of customers in order. Let us learn to sort a list and to cut it.',
  c1: {
    title: 'ORDER BY: you choose the order',
    body: [
      '`ORDER BY column` sorts the result. `ASC` (ascending) is the default and `DESC` (descending) reverses it. Text is sorted alphabetically. Dates stored as text, like `2026-11-02`, sort correctly because year, month and day come in that order.',
      'You can sort by several columns, separated by commas. The second one only breaks ties left by the first: `ORDER BY categoria, preco DESC` groups by category and, inside each one, shows the priciest first. Each column has its own ASC or DESC.',
      '**Without ORDER BY, the database promises no order at all.** It may look right today and change tomorrow. If the reader needs an order, always ask for it. A note: the table names are in Portuguese because the café is Brazilian.',
    ],
    tip: 'You can sort by a column you do not show in the SELECT. Sorting customers by age does not require showing the age.',
  },
  c2: {
    title: 'LIMIT and OFFSET: top N and pages',
    body: [
      '`LIMIT 3` returns only the first 3 rows **after** sorting. That is how you build a "top 3": sort the right way, then cut. Without ORDER BY, LIMIT cuts arbitrary rows.',
      '`OFFSET 3` skips the first 3 rows before LIMIT starts counting. Together they make pages: with 4 items per page, page 1 is `LIMIT 4`, page 2 is `LIMIT 4 OFFSET 4` and page 3 is `LIMIT 4 OFFSET 8`. The formula is (page minus 1) times the page size. It only works if the order is stable, so sort by a column without repeats or break ties with `id`.',
      'In other databases: PostgreSQL and MySQL use `LIMIT` and `OFFSET` like SQLite. The official SQL standard is `OFFSET 3 ROWS FETCH FIRST 3 ROWS ONLY`, accepted by PostgreSQL, Oracle and SQL Server. SQL Server also has `SELECT TOP 3 ...`, written right after SELECT. In SQL Server, OFFSET and FETCH require an ORDER BY.',
    ],
    tip: 'Paginating with a large OFFSET gets slow on huge tables, because the database still reads the rows it skips. For this course, what matters is understanding the page formula.',
  },
  c3: {
    title: 'DISTINCT: no repeats',
    body: [
      '`SELECT DISTINCT cidade FROM clientes` shows each city once, even if many customers live there. It is how you ask "which values exist?".',
      'DISTINCT looks at the **whole row** of the result, not only the first column. `SELECT DISTINCT cidade, nome` only removes rows where city AND name repeat together. Since every name is different, nothing disappears.',
      'DISTINCT is not a fix for a query that returns repeated rows by mistake. If repeats show up and you did not expect them, find the cause before hiding them. To count how many different values exist, the aggregates phase brings `COUNT(DISTINCT column)`.',
    ],
    tip: 'In DISTINCT, two NULL values count as equal and become one row. It is an exception to the rule that NULL is not equal to anything.',
  },
  q1: {
    question: 'You run the query below, with no ORDER BY. Which 3 customers come back?',
    opts: [
      ['It is not guaranteed: without ORDER BY the database may return any 3 rows', 'Right. Today you may get Ana, Bruno and Carla, but nothing promises it. In reports, always sort before cutting.'],
      ['Always the first 3 in alphabetical order', 'Alphabetical order only exists if you ask for it with ORDER BY nome.'],
      ['Always the 3 most recent customers', 'The database does not sort by date on its own. It returns whatever is easiest to read.'],
    ],
  },
  q2: {
    question: 'With 4 customers per page, sorted by name, which query shows page 3?',
    opts: [
      ['`LIMIT 4 OFFSET 4`', 'That skips 4 rows, so it shows page 2. For page 3 you must skip 8.'],
      ['`LIMIT 4 OFFSET 8`', 'Correct. It skips pages 1 and 2 (2 times 4 rows) and shows the next 4.'],
      ['`LIMIT 12`', 'That returns the first 12 rows at once, not only page 3.'],
    ],
  },
  q3: {
    question: 'In SQLite, where do the customers with no email (NULL) appear in this query, in ascending order?',
    opts: [
      ['At the start, before all the emails', 'Yes. SQLite treats NULL as the smallest value, so it comes first in ASC and last in DESC.'],
      ['At the end, after all the emails', 'That is PostgreSQL behavior: it puts NULL last in ASC. Each database decides, so check.'],
      ['They are removed from the result', 'ORDER BY never removes rows, it only changes their position. WHERE is what removes rows.'],
    ],
  },
  m1: {
    prompt: 'The owner asked for the 3 priciest products, but this query gives a syntax error. What is wrong?',
    opts: [
      ['ORDER BY must come before LIMIT', 'Exactly. The clause order is fixed: SELECT, FROM, WHERE, ORDER BY, LIMIT and OFFSET. Sort first, cut after.'],
      ['DESC should come before preco', 'DESC goes after the column it affects: `ORDER BY preco DESC`.'],
      ['LIMIT does not work together with ORDER BY', 'It does, and it is the most common pair: sort, then cut.'],
    ],
  },
  m2: {
    prompt: 'The owner wants each city once, but the query returns 10 rows, one per customer. Why?',
    opts: [
      ['DISTINCT only works with numbers', 'It works with text, numbers and dates.'],
      ['DISTINCT compares the whole row, and the name makes every row different', 'Correct. Every name is different, so no row repeats. To see only the cities, select just `cidade`.'],
      ['It needs an ORDER BY for DISTINCT to work', 'DISTINCT works alone. ORDER BY only changes the display order.'],
    ],
  },
  b1: { prompt: 'Build the query: the 3 cheapest products (name and price).', explain: 'Sort from smallest to largest with ASC and cut at the first 3 with LIMIT. DESC and WHERE are not needed.' },
  b2: { prompt: 'Build the query: page 2 of the customers (name and city), 4 per page, sorted by name.', explain: 'Sort by name, skip the first 4 rows with OFFSET 4 and show the next 4 with LIMIT 4.' },
  s1: {
    prompt: 'The wall board: **nome** and **preco** of the **3 priciest products**, from the priciest to the cheapest.',
    hints: ['The priciest comes first, so use DESC.', 'After sorting, cut with LIMIT.', '`SELECT nome, preco FROM produtos ORDER BY preco DESC LIMIT 3`'],
  },
  s2: {
    prompt: 'The menu: show **nome**, **categoria** and **preco** of all products, sorted by category and, inside each category, from the priciest to the cheapest.',
    hints: ['There are two columns in the ORDER BY, separated by a comma.', 'Only the second column needs DESC.', '`SELECT nome, categoria, preco FROM produtos ORDER BY categoria, preco DESC`'],
  },
  s3: {
    prompt: 'The customer list has 4 names per page. Show **nome** and **cidade** of **page 2**, in alphabetical order of name.',
    hints: ['Sort by name first.', 'Page 2 skips the 4 rows of page 1.', '`SELECT nome, cidade FROM clientes ORDER BY nome LIMIT 4 OFFSET 4`'],
  },
  s4: {
    prompt: 'Which order **status** values exist? Show each status once, in alphabetical order.',
    hints: ['DISTINCT goes right after SELECT.', 'The table is pedidos and the column is status.', '`SELECT DISTINCT status FROM pedidos ORDER BY status`'],
  },
  recap: [
    'The clause order is fixed: `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `LIMIT` and `OFFSET`.',
    'Without `ORDER BY` the order is not guaranteed. With several columns, the second only breaks ties, and each has its own `ASC` or `DESC`.',
    'Top N means sort and cut with `LIMIT`. Page N is `LIMIT size OFFSET (N - 1) * size`. In other databases: `TOP` and `FETCH FIRST`.',
    '`DISTINCT` removes repeated rows by looking at the whole row. NULL comes first in SQLite and last in PostgreSQL.',
  ],
};

const es: T = {
  title: 'Ranking del Café',
  subtitle: 'ORDER BY, LIMIT, OFFSET y DISTINCT',
  objectives: [
    'Ordenar con ORDER BY, de forma ascendente (ASC, el valor por defecto) y descendente (DESC)',
    'Ordenar por varias columnas y saber dónde aparece el NULL al ordenar',
    'Obtener los primeros N con LIMIT y paginar con OFFSET',
    'Quitar repetidos con DISTINCT y entender que mira la fila completa',
    'Reconocer cómo otros motores hacen lo mismo (TOP, FETCH FIRST)',
  ],
  fox: 'La dueña del café quiere un cuadro en la pared con los productos más caros y una lista de clientes en orden. Vamos a aprender a ordenar y a cortar una lista.',
  c1: {
    title: 'ORDER BY: tú eliges el orden',
    body: [
      '`ORDER BY columna` ordena el resultado. `ASC` (ascendente) es el valor por defecto y `DESC` (descendente) lo invierte. El texto se ordena alfabéticamente. Las fechas guardadas como texto, como `2026-11-02`, se ordenan bien porque el año, el mes y el día vienen en ese orden.',
      'Puedes ordenar por varias columnas, separadas por comas. La segunda solo desempata lo que la primera dejó igual: `ORDER BY categoria, preco DESC` agrupa por categoría y, dentro de cada una, muestra primero lo más caro. Cada columna tiene su propio ASC o DESC.',
      '**Sin ORDER BY, la base de datos no promete ningún orden.** Puede verse bien hoy y cambiar mañana. Si quien lee necesita un orden, siempre pídelo. Una nota: los nombres de las tablas están en portugués porque el café es brasileño.',
    ],
    tip: 'Puedes ordenar por una columna que no muestras en el SELECT. Ordenar clientes por edad no obliga a mostrar la edad.',
  },
  c2: {
    title: 'LIMIT y OFFSET: top N y páginas',
    body: [
      '`LIMIT 3` devuelve solo las 3 primeras filas **después** de ordenar. Así se arma un "top 3": ordenas como corresponde y cortas. Sin ORDER BY, LIMIT corta filas cualesquiera.',
      '`OFFSET 3` salta las 3 primeras filas antes de que LIMIT empiece a contar. Juntos forman páginas: con 4 elementos por página, la página 1 es `LIMIT 4`, la página 2 es `LIMIT 4 OFFSET 4` y la página 3 es `LIMIT 4 OFFSET 8`. La cuenta es (página menos 1) por el tamaño de la página. Solo funciona si el orden es estable, así que ordena por una columna sin repetidos o desempata con `id`.',
      'En otros motores: PostgreSQL y MySQL usan `LIMIT` y `OFFSET` como SQLite. El estándar oficial de SQL es `OFFSET 3 ROWS FETCH FIRST 3 ROWS ONLY`, aceptado por PostgreSQL, Oracle y SQL Server. SQL Server también tiene `SELECT TOP 3 ...`, escrito justo después de SELECT. En SQL Server, OFFSET y FETCH exigen un ORDER BY.',
    ],
    tip: 'Paginar con un OFFSET grande se vuelve lento en tablas enormes, porque el motor igual lee las filas que salta. Para este curso, lo importante es entender la cuenta de la página.',
  },
  c3: {
    title: 'DISTINCT: sin repetidos',
    body: [
      '`SELECT DISTINCT cidade FROM clientes` muestra cada ciudad una sola vez, aunque vivan muchos clientes en ella. Es la forma de preguntar "¿qué valores existen?".',
      'DISTINCT mira la **fila completa** del resultado, no solo la primera columna. `SELECT DISTINCT cidade, nome` solo quita las filas donde ciudad Y nombre se repiten juntos. Como cada nombre es distinto, no desaparece nada.',
      'DISTINCT no es un arreglo para una consulta que devuelve filas repetidas por error. Si aparecen repetidos que no esperabas, busca la causa antes de esconderlos. Para contar cuántos valores distintos hay, la fase de agregaciones trae `COUNT(DISTINCT columna)`.',
    ],
    tip: 'En DISTINCT, dos NULL cuentan como iguales y quedan en una sola fila. Es una excepción a la regla de que NULL no es igual a nada.',
  },
  q1: {
    question: 'Ejecutas la consulta de abajo, sin ORDER BY. ¿Cuáles 3 clientes llegan?',
    opts: [
      ['No está garantizado: sin ORDER BY la base puede devolver cualquier 3 filas', 'Eso. Hoy pueden venir Ana, Bruno y Carla, pero nada lo promete. En un informe, siempre ordena antes de cortar.'],
      ['Siempre los 3 primeros en orden alfabético', 'El orden alfabético solo existe si lo pides con ORDER BY nome.'],
      ['Siempre los 3 clientes más recientes', 'La base no ordena por fecha por su cuenta. Devuelve lo que le resulte más fácil de leer.'],
    ],
  },
  q2: {
    question: 'Con 4 clientes por página, ordenados por nombre, ¿qué consulta muestra la página 3?',
    opts: [
      ['`LIMIT 4 OFFSET 4`', 'Eso salta 4 filas, o sea muestra la página 2. Para la página 3 hay que saltar 8.'],
      ['`LIMIT 4 OFFSET 8`', 'Correcto. Salta las páginas 1 y 2 (2 por 4 filas) y muestra las 4 siguientes.'],
      ['`LIMIT 12`', 'Eso trae las 12 primeras filas de una vez, no solo la página 3.'],
    ],
  },
  q3: {
    question: 'En SQLite, ¿dónde aparecen los clientes sin correo (NULL) en esta consulta, en orden ascendente?',
    opts: [
      ['Al principio, antes de todos los correos', 'Eso. SQLite trata el NULL como el valor más pequeño, así que va primero en ASC y al final en DESC.'],
      ['Al final, después de todos los correos', 'Ese es el comportamiento de PostgreSQL, que pone el NULL al final en ASC. Cada motor decide, así que verifica.'],
      ['Se eliminan del resultado', 'ORDER BY nunca elimina filas, solo cambia su posición. Quien elimina es el WHERE.'],
    ],
  },
  m1: {
    prompt: 'La dueña pidió los 3 productos más caros, pero esta consulta da error de sintaxis. ¿Qué está mal?',
    opts: [
      ['El ORDER BY debe ir antes del LIMIT', 'Exacto. El orden de las cláusulas es fijo: SELECT, FROM, WHERE, ORDER BY, LIMIT y OFFSET. Primero ordenas, después cortas.'],
      ['El DESC debería ir antes de preco', 'El DESC va después de la columna a la que afecta: `ORDER BY preco DESC`.'],
      ['LIMIT no funciona junto con ORDER BY', 'Sí funciona y es la pareja más común: ordenar y luego cortar.'],
    ],
  },
  m2: {
    prompt: 'La dueña quiere ver cada ciudad una sola vez, pero la consulta devuelve 10 filas, una por cliente. ¿Por qué?',
    opts: [
      ['DISTINCT solo funciona con números', 'Funciona con texto, números y fechas.'],
      ['DISTINCT compara la fila completa, y el nombre hace distinta cada fila', 'Correcto. Cada nombre es distinto, así que ninguna fila se repite. Para ver solo las ciudades, selecciona solo `cidade`.'],
      ['Falta un ORDER BY para que DISTINCT actúe', 'DISTINCT actúa solo. ORDER BY solo cambia el orden en que se muestra.'],
    ],
  },
  b1: { prompt: 'Arma la consulta: los 3 productos más baratos (nombre y precio).', explain: 'Ordena de menor a mayor con ASC y corta en los 3 primeros con LIMIT. DESC y WHERE no hacen falta.' },
  b2: { prompt: 'Arma la consulta: la página 2 de los clientes (nombre y ciudad), 4 por página, ordenados por nombre.', explain: 'Ordena por nombre, salta las 4 primeras filas con OFFSET 4 y muestra las 4 siguientes con LIMIT 4.' },
  s1: {
    prompt: 'El cuadro de la pared: **nome** y **preco** de los **3 productos más caros**, del más caro al más barato.',
    hints: ['Lo más caro va primero, así que usa DESC.', 'Después de ordenar, corta con LIMIT.', '`SELECT nome, preco FROM produtos ORDER BY preco DESC LIMIT 3`'],
  },
  s2: {
    prompt: 'El menú: muestra **nome**, **categoria** y **preco** de todos los productos, ordenados por categoría y, dentro de cada categoría, del más caro al más barato.',
    hints: ['Hay dos columnas en el ORDER BY, separadas por coma.', 'Solo la segunda columna necesita DESC.', '`SELECT nome, categoria, preco FROM produtos ORDER BY categoria, preco DESC`'],
  },
  s3: {
    prompt: 'La lista de clientes tiene 4 nombres por página. Muestra **nome** y **cidade** de la **página 2**, en orden alfabético de nombre.',
    hints: ['Ordena primero por nombre.', 'La página 2 salta las 4 filas de la página 1.', '`SELECT nome, cidade FROM clientes ORDER BY nome LIMIT 4 OFFSET 4`'],
  },
  s4: {
    prompt: '¿Qué **status** de pedido existen? Muestra cada status una sola vez, en orden alfabético.',
    hints: ['DISTINCT va justo después de SELECT.', 'La tabla es pedidos y la columna es status.', '`SELECT DISTINCT status FROM pedidos ORDER BY status`'],
  },
  recap: [
    'El orden de las cláusulas es fijo: `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `LIMIT` y `OFFSET`.',
    'Sin `ORDER BY` el orden no está garantizado. Con varias columnas, la segunda solo desempata, y cada una tiene su `ASC` o `DESC`.',
    'Top N es ordenar y cortar con `LIMIT`. La página N es `LIMIT tamaño OFFSET (N - 1) * tamaño`. En otros motores: `TOP` y `FETCH FIRST`.',
    '`DISTINCT` quita filas repetidas mirando la fila completa. El NULL va primero en SQLite y al final en PostgreSQL.',
  ],
};

export const lesson: LocalizedLesson = { number: 7, pt: make(pt), en: make(en), es: make(es) };
