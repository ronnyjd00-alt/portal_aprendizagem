import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 10: GROUP BY e HAVING. O SQL é compartilhado nos 3 idiomas; só os textos mudam.

const SRC = {
  agg: 'https://www.sqlite.org/lang_aggfunc.html',
  select: 'https://www.sqlite.org/lang_select.html',
  pgAgg: 'https://www.postgresql.org/docs/current/tutorial-agg.html',
  pgGroup: 'https://www.postgresql.org/docs/current/queries-table-expressions.html',
};

const EX_GROUP = 'SELECT categoria, COUNT(*) AS total FROM produtos GROUP BY categoria;';
const EX_HAVING = 'SELECT categoria, AVG(preco) AS preco_medio FROM produtos GROUP BY categoria HAVING AVG(preco) > 8;';
const EX_TWO = 'SELECT produto_id, status, SUM(quantidade) AS unidades FROM pedidos GROUP BY produto_id, status;';
const CODE_Q1 = 'SELECT status, COUNT(*) FROM pedidos GROUP BY status;';
const WRONG_M1 = 'SELECT categoria, COUNT(*) AS total\nFROM produtos\nWHERE COUNT(*) >= 4\nGROUP BY categoria;';
const WRONG_M2 = 'SELECT nome, categoria, COUNT(*) AS total\nFROM produtos\nGROUP BY categoria;';
const BUILD = ['SELECT', 'cidade, COUNT(*)', 'FROM', 'clientes', 'GROUP BY', 'cidade', ';'];
const BUILD_X = ['HAVING', 'WHERE', 'ORDER BY'];

const S1 = 'SELECT cidade, COUNT(*) AS total FROM clientes GROUP BY cidade;';
const S2 = "SELECT produto_id, SUM(quantidade) AS unidades FROM pedidos WHERE status = 'entregue' GROUP BY produto_id;";
const S3 = 'SELECT categoria, COUNT(*) AS produtos FROM produtos GROUP BY categoria HAVING COUNT(*) >= 4;';
const S4 =
  'SELECT cidade, COUNT(*) AS com_email FROM clientes WHERE email IS NOT NULL GROUP BY cidade HAVING COUNT(*) >= 2;';

type Opt = [text: string, why: string];
const opts = (list: Opt[], correct: number) =>
  list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true } : {}) }));

interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  fox: string;
  c1: { title: string; body: string[]; tip: string };
  c2: { title: string; body: string[]; tip: string };
  c3: { title: string; body: string[]; tip: string };
  q1: { question: string; options: Opt[]; correct: number };
  m1: { prompt: string; options: Opt[]; correct: number };
  b1: { prompt: string; explain: string };
  q2: { question: string; options: Opt[]; correct: number };
  m2: { prompt: string; options: Opt[]; correct: number };
  s: { prompt: string; hints: string[] }[];
  recap: string[];
  sources: string[];
}

function make(t: T): Lesson {
  return {
    id: 'sql-w1-p10',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: [
      { label: t.sources[0], url: SRC.agg },
      { label: t.sources[1], url: SRC.select },
      { label: t.sources[2], url: SRC.pgAgg },
      { label: t.sources[3], url: SRC.pgGroup },
    ],
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept',
        id: 'c1',
        title: t.c1.title,
        body: t.c1.body,
        syntax: 'SELECT coluna, COUNT(*) FROM tabela GROUP BY coluna;',
        example: EX_GROUP,
        tip: t.c1.tip,
      },
      {
        kind: 'concept',
        id: 'c2',
        title: t.c2.title,
        body: t.c2.body,
        syntax: 'SELECT ... FROM ... WHERE linha_filtro GROUP BY ... HAVING grupo_filtro;',
        example: EX_HAVING,
        tip: t.c2.tip,
      },
      {
        kind: 'choice',
        id: 'q1',
        question: t.q1.question,
        code: CODE_Q1,
        options: opts(t.q1.options, t.q1.correct),
      },
      {
        kind: 'mistake',
        id: 'm1',
        prompt: t.m1.prompt,
        wrongCode: WRONG_M1,
        options: opts(t.m1.options, t.m1.correct),
      },
      { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: BUILD, distractors: BUILD_X, explain: t.b1.explain },
      {
        kind: 'concept',
        id: 'c3',
        title: t.c3.title,
        body: t.c3.body,
        syntax: 'GROUP BY coluna1, coluna2',
        example: EX_TWO,
        tip: t.c3.tip,
      },
      { kind: 'choice', id: 'q2', question: t.q2.question, options: opts(t.q2.options, t.q2.correct) },
      {
        kind: 'mistake',
        id: 'm2',
        prompt: t.m2.prompt,
        wrongCode: WRONG_M2,
        options: opts(t.m2.options, t.m2.correct),
      },
      { kind: 'sql', id: 's1', prompt: t.s[0].prompt, solution: S1, hints: t.s[0].hints },
      { kind: 'sql', id: 's2', prompt: t.s[1].prompt, solution: S2, hints: t.s[1].hints },
      { kind: 'sql', id: 's3', prompt: t.s[2].prompt, solution: S3, hints: t.s[2].hints },
      { kind: 'sql', id: 's4', prompt: t.s[3].prompt, solution: S4, hints: t.s[3].hints },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}


const pt = make({
  title: 'Contando por Grupo',
  subtitle: 'GROUP BY, HAVING e a diferença para o WHERE',
  objectives: [
    'Agrupar linhas com GROUP BY e calcular um resultado por grupo',
    'Escolher entre WHERE (filtra linhas) e HAVING (filtra grupos)',
    'Reconhecer a coluna fora do GROUP BY e saber que o SQLite deixa passar e outros bancos recusam',
    'Agrupar por mais de uma coluna',
  ],
  sources: [
    'SQLite: funções de agregação',
    'SQLite: SELECT (GROUP BY e HAVING)',
    'PostgreSQL: Tutorial, funções de agregação',
    'PostgreSQL: GROUP BY e HAVING',
  ],
  fox: 'A dona do café quer saber quantos produtos existem em cada categoria e quantos clientes moram em cada cidade. Contar tudo junto não ajuda, então vamos separar em grupos.',
  c1: {
    title: 'GROUP BY: um resultado por grupo',
    body: [
      'Na fase anterior, `COUNT(*)` e `SUM` resumiam a tabela inteira em **uma** linha. Com `GROUP BY` a tabela é dividida em grupos, um para cada valor da coluna, e a conta é feita **dentro de cada grupo**.',
      'Por que fazer isso? Porque quase toda pergunta de negócio tem a forma "quanto, **por** alguma coisa": vendas por produto, clientes por cidade, pedidos por status.',
      'Regra de ouro: no `SELECT` só podem aparecer as colunas do `GROUP BY` e as funções de agregação (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`).',
    ],
    tip: 'Se você agrupa por categoria, o resultado tem uma linha por categoria. O número de linhas é o número de grupos.',
  },
  c2: {
    title: 'WHERE filtra linhas, HAVING filtra grupos',
    body: [
      '`WHERE` age **antes** de agrupar: descarta linhas soltas. `HAVING` age **depois** de agrupar: descarta grupos inteiros, usando o resultado da conta (como `COUNT(*) >= 3`).',
      'Por isso `WHERE COUNT(*) > 1` dá erro: na hora do WHERE os grupos ainda nem existem. Para filtrar pelo resultado de uma agregação, use `HAVING`.',
      'Dá para usar os dois na mesma consulta: o WHERE reduz as linhas, o GROUP BY agrupa o que sobrou, o HAVING escolhe os grupos que interessam.',
    ],
    tip: 'Regra prática: a condição fala de uma linha (preço, status, cidade)? WHERE. Fala do grupo (quantidade, soma, média)? HAVING.',
  },
  c3: {
    title: 'Mais de uma coluna, e a coluna fora do grupo',
    body: [
      'Você pode agrupar por **várias colunas**: `GROUP BY produto_id, status` cria um grupo para cada combinação (o produto 2 entregue e o produto 2 cancelado ficam separados).',
      'E se você pedir no SELECT uma coluna que não está no GROUP BY nem dentro de uma agregação? O PostgreSQL e a maioria dos bancos **recusam** com erro. O **SQLite deixa passar** e mostra o valor de uma linha qualquer do grupo, sem avisar qual.',
      'Esse resultado parece certo, mas não é confiável. Mesmo no SQLite, trate como erro.',
      'Em outros bancos: no MySQL moderno e no PostgreSQL o erro aparece; no SQL Server também. Só o SQLite (e MySQL com modo antigo) é tolerante.',
    ],
    tip: 'Se a coluna precisa aparecer, ou ela entra no GROUP BY, ou vira uma agregação (MIN, MAX, COUNT).',
  },
  q1: {
    question: 'A tabela `pedidos` tem 20 linhas e 3 status diferentes (entregue, pendente, cancelado). Quantas linhas essa consulta devolve?',
    correct: 1,
    options: [
      ['20, uma por pedido', 'Sem GROUP BY seria assim. Com GROUP BY, as linhas viram grupos.'],
      ['3, uma por status', 'Isso. O resultado tem uma linha por grupo, e cada status é um grupo.'],
      ['1, a contagem total', 'Essa seria a consulta sem GROUP BY. Aqui há um grupo por status.'],
    ],
  },
  m1: {
    prompt: 'A dona quer as categorias com 4 produtos ou mais, mas a consulta dá erro. Qual é o diagnóstico?',
    correct: 0,
    options: [
      ['COUNT(*) é resultado de grupo e não pode ficar no WHERE; o filtro certo é HAVING COUNT(*) >= 4', 'Exato. O WHERE roda antes do agrupamento, então a contagem ainda não existe. O HAVING vem depois do GROUP BY.'],
      ['Falta uma vírgula depois de categoria', 'A vírgula já está certa. O problema é o lugar do filtro.'],
      ['O GROUP BY deveria vir antes do FROM', 'A ordem fixa é SELECT, FROM, WHERE, GROUP BY, HAVING.'],
    ],
  },
  b1: {
    prompt: 'Monte: quantos clientes existem em cada cidade (a cidade e a contagem).',
    explain: 'SELECT traz a coluna e a contagem, FROM diz a tabela e GROUP BY cidade cria um grupo por cidade. Não há filtro, então nem WHERE nem HAVING.',
  },
  q2: {
    question: 'Você quer contar pedidos por cliente, mas só os **entregues**. Onde entra a condição do status?',
    correct: 0,
    options: [
      ["No WHERE (WHERE status = 'entregue'), antes do GROUP BY", 'Isso. É uma condição sobre cada linha, então filtra as linhas antes de agrupar.'],
      ["No HAVING (HAVING status = 'entregue')", 'Status não é coluna do grupo. O SQLite aceitaria e olharia uma linha qualquer de cada grupo, um resultado errado; outros bancos dão erro.'],
      ['No GROUP BY (GROUP BY status)', 'Isso separa por status, mas não descarta os outros. Você ainda contaria pendentes e cancelados.'],
    ],
  },
  m2: {
    prompt: 'A consulta roda sem erro no SQLite e mostra um nome de produto ao lado de cada categoria. Qual é o problema?',
    correct: 1,
    options: [
      ['O SQLite não aceita três colunas no SELECT', 'Aceita quantas você quiser. A questão é qual coluna pode aparecer.'],
      ['nome não está no GROUP BY nem numa agregação, então o nome mostrado é de uma linha qualquer do grupo', 'Exato. O SQLite não reclama, mas o nome é arbitrário. PostgreSQL e outros dão erro. Use MIN(nome), agrupe por nome ou tire a coluna.'],
      ['COUNT(*) não pode ficar junto de categoria', 'Pode e deve: é exatamente o uso normal de GROUP BY.'],
    ],
  },
  s: [
    { prompt: 'A dona quer saber quantos clientes moram em cada cidade. Mostre a **cidade** e a contagem numa coluna chamada **total**.', hints: ['Agrupe pela cidade.', 'COUNT(*) AS total e GROUP BY cidade.', 'SELECT cidade, COUNT(*) AS total FROM clientes GROUP BY ...'] },
    { prompt: "Quantas unidades de cada produto foram **entregues**? Mostre **produto_id** e a soma de quantidade como **unidades**.", hints: ['A soma é SUM(quantidade), por produto_id.', "Filtre as linhas com WHERE status = 'entregue' antes do GROUP BY.", "SELECT produto_id, SUM(quantidade) AS unidades FROM pedidos WHERE status = 'entregue' GROUP BY ..."] },
    { prompt: 'Quais categorias têm **4 produtos ou mais**? Mostre **categoria** e a contagem como **produtos**.', hints: ['Conte por categoria.', 'O filtro é sobre a contagem do grupo: HAVING.', 'SELECT categoria, COUNT(*) AS produtos FROM produtos GROUP BY categoria HAVING COUNT(*) >= ...'] },
    { prompt: 'Só entre os clientes **com email**, quais cidades têm **2 clientes ou mais**? Mostre **cidade** e a contagem como **com_email**.', hints: ['Duas etapas: tirar quem não tem email e depois filtrar grupos.', 'WHERE email IS NOT NULL antes do GROUP BY, HAVING COUNT(*) >= 2 depois.', 'SELECT cidade, COUNT(*) AS com_email FROM clientes WHERE email IS NOT NULL GROUP BY cidade HAVING COUNT(*) >= 2;'] },
  ],
  recap: [
    '`GROUP BY` divide a tabela em grupos e a agregação roda em cada grupo: uma linha por grupo.',
    '`WHERE` filtra linhas antes de agrupar; `HAVING` filtra grupos depois, e só ele enxerga `COUNT`, `SUM` e `AVG`.',
    'No SELECT só entram colunas do GROUP BY ou agregações. O SQLite deixa passar o resto, outros bancos recusam: não confie.',
    'Dá para agrupar por várias colunas: cada combinação vira um grupo.',
  ],
});

const en = make({
  title: 'Counting by Group',
  subtitle: 'GROUP BY, HAVING and how they differ from WHERE',
  objectives: [
    'Group rows with GROUP BY and compute one result per group',
    'Choose between WHERE (filters rows) and HAVING (filters groups)',
    'Spot a column outside GROUP BY, and know SQLite lets it pass while other databases refuse',
    'Group by more than one column',
  ],
  sources: [
    'SQLite: aggregate functions',
    'SQLite: SELECT (GROUP BY and HAVING)',
    'PostgreSQL: Tutorial, aggregate functions',
    'PostgreSQL: GROUP BY and HAVING',
  ],
  fox: 'The owner of the café wants to know how many products we have in each category, and how many customers live in each city. Counting everything together does not help, so let us split the rows into groups.',
  c1: {
    title: 'GROUP BY: one result per group',
    body: [
      'Remember: the table names are in Portuguese because the café is Brazilian (`produtos` = products, `clientes` = customers, `pedidos` = orders).',
      'Before, `COUNT(*)` and `SUM` summed up the whole table in **one** row. With `GROUP BY` the table is split into groups, one for each value of the column, and the calculation runs **inside each group**.',
      'Why do this? Because most business questions look like "how much, **per** something": sales per product, customers per city, orders per status.',
      'Golden rule: in the `SELECT` you can only put the `GROUP BY` columns and aggregate functions (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`).',
    ],
    tip: 'If you group by category, you get one row per category. The number of rows is the number of groups.',
  },
  c2: {
    title: 'WHERE filters rows, HAVING filters groups',
    body: [
      '`WHERE` acts **before** grouping: it drops single rows. `HAVING` acts **after** grouping: it drops whole groups, using the result of the calculation (like `COUNT(*) >= 3`).',
      'That is why `WHERE COUNT(*) > 1` fails: when WHERE runs, the groups do not exist yet. To filter by the result of an aggregate, use `HAVING`.',
      'You can use both in one query: WHERE reduces the rows, GROUP BY groups what is left, HAVING picks the groups you care about.',
    ],
    tip: 'Rule of thumb: does the condition talk about one row (price, status, city)? WHERE. Does it talk about the group (count, sum, average)? HAVING.',
  },
  c3: {
    title: 'More than one column, and the column outside the group',
    body: [
      'You can group by **several columns**: `GROUP BY produto_id, status` makes one group for each combination (product 2 delivered and product 2 canceled stay apart).',
      'What if you put in the SELECT a column that is not in the GROUP BY nor inside an aggregate? PostgreSQL and most databases **refuse** with an error. **SQLite lets it pass** and shows the value from some row of the group, without saying which.',
      'That result looks right but you cannot trust it. Even in SQLite, treat it as an error.',
      'In other databases: PostgreSQL and SQL Server give an error. Only SQLite (and old MySQL modes) are tolerant.',
    ],
    tip: 'If the column must appear, either put it in GROUP BY or turn it into an aggregate (MIN, MAX, COUNT).',
  },
  q1: {
    question: 'The table `pedidos` has 20 rows and 3 different statuses (entregue, pendente, cancelado). How many rows does this query return?',
    correct: 1,
    options: [
      ['20, one per order', 'It would be like that without GROUP BY. With GROUP BY, rows become groups.'],
      ['3, one per status', 'Yes. The result has one row per group, and each status is a group.'],
      ['1, the total count', 'That is the query without GROUP BY. Here there is one group per status.'],
    ],
  },
  m1: {
    prompt: 'The owner wants the categories with 4 products or more, but the query fails. What is the diagnosis?',
    correct: 0,
    options: [
      ['COUNT(*) is a group result and cannot be in WHERE; the right filter is HAVING COUNT(*) >= 4', 'Exactly. WHERE runs before grouping, so the count does not exist yet. HAVING comes after GROUP BY.'],
      ['A comma is missing after categoria', 'The comma is fine. The problem is where the filter is placed.'],
      ['GROUP BY should come before FROM', 'The fixed order is SELECT, FROM, WHERE, GROUP BY, HAVING.'],
    ],
  },
  b1: {
    prompt: 'Build: how many customers live in each city (the city and the count).',
    explain: 'SELECT brings the column and the count, FROM names the table and GROUP BY cidade makes one group per city. There is no filter, so no WHERE and no HAVING.',
  },
  q2: {
    question: 'You want to count orders per customer, but only the **delivered** ones. Where does the status condition go?',
    correct: 0,
    options: [
      ["In WHERE (WHERE status = 'entregue'), before GROUP BY", 'Yes. It is a condition about each row, so it filters the rows before grouping.'],
      ["In HAVING (HAVING status = 'entregue')", 'Status is not a group column. SQLite would accept it and look at some row of each group, a wrong result; other databases give an error.'],
      ['In GROUP BY (GROUP BY status)', 'That separates by status but does not drop the others. You would still count pending and canceled orders.'],
    ],
  },
  m2: {
    prompt: 'The query runs with no error in SQLite and shows a product name next to each category. What is the problem?',
    correct: 1,
    options: [
      ['SQLite does not accept three columns in SELECT', 'It accepts as many as you want. The question is which column may appear.'],
      ['nome is not in GROUP BY nor in an aggregate, so the name shown comes from some row of the group', 'Exactly. SQLite does not complain, but the name is arbitrary. PostgreSQL and others give an error. Use MIN(nome), group by nome, or drop the column.'],
      ['COUNT(*) cannot sit next to categoria', 'It can and should: that is the normal use of GROUP BY.'],
    ],
  },
  s: [
    { prompt: 'The owner wants to know how many customers live in each city. Show the **cidade** and the count in a column called **total**.', hints: ['Group by city.', 'COUNT(*) AS total and GROUP BY cidade.', 'SELECT cidade, COUNT(*) AS total FROM clientes GROUP BY ...'] },
    { prompt: 'How many units of each product were **delivered**? Show **produto_id** and the sum of quantidade as **unidades**.', hints: ['The sum is SUM(quantidade), per produto_id.', "Filter the rows with WHERE status = 'entregue' before GROUP BY.", "SELECT produto_id, SUM(quantidade) AS unidades FROM pedidos WHERE status = 'entregue' GROUP BY ..."] },
    { prompt: 'Which categories have **4 products or more**? Show **categoria** and the count as **produtos**.', hints: ['Count by category.', 'The filter is about the group count: HAVING.', 'SELECT categoria, COUNT(*) AS produtos FROM produtos GROUP BY categoria HAVING COUNT(*) >= ...'] },
    { prompt: 'Only among customers **with an email**, which cities have **2 customers or more**? Show **cidade** and the count as **com_email**.', hints: ['Two steps: remove those without email, then filter groups.', 'WHERE email IS NOT NULL before GROUP BY, HAVING COUNT(*) >= 2 after.', 'SELECT cidade, COUNT(*) AS com_email FROM clientes WHERE email IS NOT NULL GROUP BY cidade HAVING COUNT(*) >= 2;'] },
  ],
  recap: [
    '`GROUP BY` splits the table into groups and the aggregate runs in each group: one row per group.',
    '`WHERE` filters rows before grouping; `HAVING` filters groups after, and only it can see `COUNT`, `SUM` and `AVG`.',
    'In SELECT only GROUP BY columns or aggregates belong. SQLite lets the rest pass, other databases refuse: do not rely on it.',
    'You can group by several columns: each combination becomes a group.',
  ],
});

const es = make({
  title: 'Contar por Grupo',
  subtitle: 'GROUP BY, HAVING y la diferencia con WHERE',
  objectives: [
    'Agrupar filas con GROUP BY y calcular un resultado por grupo',
    'Elegir entre WHERE (filtra filas) y HAVING (filtra grupos)',
    'Reconocer la columna fuera del GROUP BY y saber que SQLite la deja pasar mientras otros bancos la rechazan',
    'Agrupar por más de una columna',
  ],
  sources: [
    'SQLite: funciones de agregación',
    'SQLite: SELECT (GROUP BY y HAVING)',
    'PostgreSQL: Tutorial, funciones de agregación',
    'PostgreSQL: GROUP BY y HAVING',
  ],
  fox: 'La dueña del café quiere saber cuántos productos hay en cada categoría y cuántos clientes viven en cada ciudad. Contar todo junto no ayuda, así que vamos a separar las filas en grupos.',
  c1: {
    title: 'GROUP BY: un resultado por grupo',
    body: [
      'Recuerda: los nombres de las tablas están en portugués porque el café es brasileño (`produtos` = productos, `clientes` = clientes, `pedidos` = pedidos).',
      'Antes, `COUNT(*)` y `SUM` resumían toda la tabla en **una** fila. Con `GROUP BY` la tabla se divide en grupos, uno por cada valor de la columna, y el cálculo se hace **dentro de cada grupo**.',
      '¿Para qué? Porque casi toda pregunta de negocio tiene la forma "cuánto, **por** algo": ventas por producto, clientes por ciudad, pedidos por estado.',
      'Regla de oro: en el `SELECT` solo pueden aparecer las columnas del `GROUP BY` y las funciones de agregación (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`).',
    ],
    tip: 'Si agrupas por categoría, el resultado tiene una fila por categoría. El número de filas es el número de grupos.',
  },
  c2: {
    title: 'WHERE filtra filas, HAVING filtra grupos',
    body: [
      '`WHERE` actúa **antes** de agrupar: descarta filas sueltas. `HAVING` actúa **después**: descarta grupos enteros, usando el resultado del cálculo (como `COUNT(*) >= 3`).',
      'Por eso `WHERE COUNT(*) > 1` da error: cuando corre el WHERE los grupos aún no existen. Para filtrar por el resultado de una agregación, usa `HAVING`.',
      'Se pueden usar los dos en la misma consulta: WHERE reduce las filas, GROUP BY agrupa lo que queda, HAVING elige los grupos que importan.',
    ],
    tip: 'Regla práctica: ¿la condición habla de una fila (precio, estado, ciudad)? WHERE. ¿Habla del grupo (cantidad, suma, promedio)? HAVING.',
  },
  c3: {
    title: 'Más de una columna, y la columna fuera del grupo',
    body: [
      'Puedes agrupar por **varias columnas**: `GROUP BY produto_id, status` crea un grupo por cada combinación (el producto 2 entregado y el producto 2 cancelado quedan separados).',
      '¿Y si pides en el SELECT una columna que no está en el GROUP BY ni dentro de una agregación? PostgreSQL y la mayoría de los bancos **la rechazan** con un error. **SQLite la deja pasar** y muestra el valor de una fila cualquiera del grupo, sin decir cuál.',
      'Ese resultado parece correcto, pero no es confiable. Incluso en SQLite, trátalo como un error.',
      'En otros bancos: PostgreSQL y SQL Server dan error. Solo SQLite (y modos antiguos de MySQL) son tolerantes.',
    ],
    tip: 'Si la columna debe aparecer, o entra en el GROUP BY o se convierte en una agregación (MIN, MAX, COUNT).',
  },
  q1: {
    question: 'La tabla `pedidos` tiene 20 filas y 3 estados distintos (entregue, pendente, cancelado). ¿Cuántas filas devuelve esta consulta?',
    correct: 1,
    options: [
      ['20, una por pedido', 'Sería así sin GROUP BY. Con GROUP BY, las filas se vuelven grupos.'],
      ['3, una por estado', 'Sí. El resultado tiene una fila por grupo, y cada estado es un grupo.'],
      ['1, el conteo total', 'Esa es la consulta sin GROUP BY. Aquí hay un grupo por estado.'],
    ],
  },
  m1: {
    prompt: 'La dueña quiere las categorías con 4 productos o más, pero la consulta da error. ¿Cuál es el diagnóstico?',
    correct: 0,
    options: [
      ['COUNT(*) es resultado de grupo y no puede ir en el WHERE; el filtro correcto es HAVING COUNT(*) >= 4', 'Exacto. El WHERE corre antes de agrupar, así que el conteo aún no existe. El HAVING va después del GROUP BY.'],
      ['Falta una coma después de categoria', 'La coma está bien. El problema es el lugar del filtro.'],
      ['El GROUP BY debería ir antes del FROM', 'El orden fijo es SELECT, FROM, WHERE, GROUP BY, HAVING.'],
    ],
  },
  b1: {
    prompt: 'Arma: cuántos clientes hay en cada ciudad (la ciudad y el conteo).',
    explain: 'SELECT trae la columna y el conteo, FROM indica la tabla y GROUP BY cidade crea un grupo por ciudad. No hay filtro, así que ni WHERE ni HAVING.',
  },
  q2: {
    question: 'Quieres contar pedidos por cliente, pero solo los **entregados**. ¿Dónde va la condición del estado?',
    correct: 0,
    options: [
      ["En el WHERE (WHERE status = 'entregue'), antes del GROUP BY", 'Sí. Es una condición sobre cada fila, así que filtra las filas antes de agrupar.'],
      ["En el HAVING (HAVING status = 'entregue')", 'Status no es columna del grupo. SQLite lo aceptaría y miraría una fila cualquiera de cada grupo, un resultado errado; otros bancos dan error.'],
      ['En el GROUP BY (GROUP BY status)', 'Eso separa por estado, pero no descarta los demás. Seguirías contando pendientes y cancelados.'],
    ],
  },
  m2: {
    prompt: 'La consulta corre sin error en SQLite y muestra un nombre de producto junto a cada categoría. ¿Cuál es el problema?',
    correct: 1,
    options: [
      ['SQLite no acepta tres columnas en el SELECT', 'Acepta las que quieras. La cuestión es qué columna puede aparecer.'],
      ['nome no está en el GROUP BY ni en una agregación, así que el nombre mostrado es de una fila cualquiera del grupo', 'Exacto. SQLite no reclama, pero el nombre es arbitrario. PostgreSQL y otros dan error. Usa MIN(nome), agrupa por nome o quita la columna.'],
      ['COUNT(*) no puede ir junto a categoria', 'Puede y debe: es el uso normal de GROUP BY.'],
    ],
  },
  s: [
    { prompt: 'La dueña quiere saber cuántos clientes viven en cada ciudad. Muestra la **cidade** y el conteo en una columna llamada **total**.', hints: ['Agrupa por ciudad.', 'COUNT(*) AS total y GROUP BY cidade.', 'SELECT cidade, COUNT(*) AS total FROM clientes GROUP BY ...'] },
    { prompt: '¿Cuántas unidades de cada producto fueron **entregadas**? Muestra **produto_id** y la suma de quantidade como **unidades**.', hints: ['La suma es SUM(quantidade), por produto_id.', "Filtra las filas con WHERE status = 'entregue' antes del GROUP BY.", "SELECT produto_id, SUM(quantidade) AS unidades FROM pedidos WHERE status = 'entregue' GROUP BY ..."] },
    { prompt: '¿Qué categorías tienen **4 productos o más**? Muestra **categoria** y el conteo como **produtos**.', hints: ['Cuenta por categoría.', 'El filtro es sobre el conteo del grupo: HAVING.', 'SELECT categoria, COUNT(*) AS produtos FROM produtos GROUP BY categoria HAVING COUNT(*) >= ...'] },
    { prompt: 'Solo entre los clientes **con email**, ¿qué ciudades tienen **2 clientes o más**? Muestra **cidade** y el conteo como **com_email**.', hints: ['Dos etapas: quitar a quien no tiene email y luego filtrar grupos.', 'WHERE email IS NOT NULL antes del GROUP BY, HAVING COUNT(*) >= 2 después.', 'SELECT cidade, COUNT(*) AS com_email FROM clientes WHERE email IS NOT NULL GROUP BY cidade HAVING COUNT(*) >= 2;'] },
  ],
  recap: [
    '`GROUP BY` divide la tabla en grupos y la agregación corre en cada grupo: una fila por grupo.',
    '`WHERE` filtra filas antes de agrupar; `HAVING` filtra grupos después, y solo él ve `COUNT`, `SUM` y `AVG`.',
    'En el SELECT solo entran columnas del GROUP BY o agregaciones. SQLite deja pasar el resto, otros bancos lo rechazan: no confíes.',
    'Se puede agrupar por varias columnas: cada combinación se vuelve un grupo.',
  ],
});

export const lesson: LocalizedLesson = { number: 10, pt, en, es };
