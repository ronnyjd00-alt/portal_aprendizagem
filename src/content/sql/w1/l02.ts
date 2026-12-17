import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 2 · Como os dados se organizam: chave primária, chave estrangeira, relação 1-N (sem JOIN).

type Opt = [text: string, why: string];
const opts = (list: Opt[], correct: number) =>
  list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true as const } : {}) }));

const SRC = [
  { label: 'PostgreSQL: Tutorial (chaves estrangeiras)', url: 'https://www.postgresql.org/docs/current/tutorial-fk.html' },
  { label: 'PostgreSQL: Restrições (chave primária e estrangeira)', url: 'https://www.postgresql.org/docs/current/ddl-constraints.html' },
  { label: 'SQLite: SELECT', url: 'https://www.sqlite.org/lang_select.html' },
];

const SQL = {
  c1: 'SELECT id, nome, cidade FROM clientes;',
  c2: 'SELECT * FROM pedidos WHERE cliente_id = 1;',
  c3: 'SELECT * FROM pedidos WHERE cliente_id NOT IN (SELECT id FROM clientes);',
  b1: ['SELECT', '*', 'FROM', 'pedidos', 'WHERE', 'cliente_id', '=', '1', ';'],
  b1d: ['clientes', 'id'],
  m1: 'SELECT * FROM pedidos WHERE id = 1;',
  s1: 'SELECT * FROM clientes WHERE id = 4;',
  s2: 'SELECT * FROM pedidos WHERE cliente_id = 2;',
  s3: 'SELECT COUNT(*) FROM pedidos WHERE produto_id = 1;',
};

interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  fox: string;
  c1: { title: string; body: string[]; tip: string };
  c2: { title: string; body: string[]; tip: string };
  c3: { title: string; body: string[]; tip: string };
  q1: { question: string; o: Opt[] };
  q2: { question: string; o: Opt[] };
  q3: { question: string; o: Opt[] };
  b1: { prompt: string; explain: string };
  m1: { prompt: string; o: Opt[] };
  s1: { prompt: string; hints: string[] };
  s2: { prompt: string; hints: string[] };
  s3: { prompt: string; hints: string[] };
  recap: string[];
}

const make = (t: T): Lesson => ({
  id: 'sql-w1-p02',
  title: t.title,
  subtitle: t.subtitle,
  objectives: t.objectives,
  sources: SRC,
  steps: [
    { kind: 'intro', id: 'i', fox: t.fox },
    { kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body, example: SQL.c1, tip: t.c1.tip },
    { kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body, syntax: 'SELECT * FROM tabela WHERE coluna = valor;', example: SQL.c2, tip: t.c2.tip },
    { kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body, example: SQL.c3, tip: t.c3.tip },
    { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.o, 1) },
    { kind: 'choice', id: 'q2', question: t.q2.question, options: opts(t.q2.o, 0) },
    { kind: 'choice', id: 'q3', question: t.q3.question, options: opts(t.q3.o, 2) },
    { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: SQL.b1, distractors: SQL.b1d, explain: t.b1.explain },
    { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: SQL.m1, options: opts(t.m1.o, 1) },
    { kind: 'sql', id: 's1', prompt: t.s1.prompt, starter: '', solution: SQL.s1, hints: t.s1.hints },
    { kind: 'sql', id: 's2', prompt: t.s2.prompt, starter: '', solution: SQL.s2, hints: t.s2.hints },
    { kind: 'sql', id: 's3', prompt: t.s3.prompt, starter: '', solution: SQL.s3, hints: t.s3.hints },
    { kind: 'recap', id: 'r', points: t.recap },
  ],
});

const pt: T = {
  title: 'Como os dados se organizam',
  subtitle: 'Chave primária, chave estrangeira e relacionamento 1-N',
  objectives: [
    'Explicar para que serve a chave primária e por que ela precisa ser única',
    'Entender a chave estrangeira e o relacionamento um para muitos (1-N)',
    'Seguir com SELECT o caminho de pedidos.cliente_id até clientes.id',
    'Reconhecer um dado órfão e saber por que ele é um problema',
  ],
  fox: 'Hoje a dona do café quer saber quem fez o pedido cancelado. O pedido guarda só um número, então preciso descobrir a quem esse número pertence.',
  c1: {
    title: 'Chave primária: o número de identidade da linha',
    body: [
      'Duas clientes podem se chamar Ana e morar na mesma cidade. Para o banco não se confundir, cada linha recebe um **identificador único**: a **chave primária**. No café, é a coluna `id` de cada tabela.',
      'A chave primária **não se repete** e **não pode ficar vazia**. Por isso nome e cidade não servem como chave: dois valores iguais deixariam o banco sem saber qual linha é qual.',
      'Quando o café cresce, o `id` evita que alguém altere ou apague a linha errada.',
    ],
    tip: 'Em outros bancos: PostgreSQL, MySQL e SQL Server também usam PRIMARY KEY. O número costuma ser gerado sozinho (SERIAL, AUTO_INCREMENT ou IDENTITY).',
  },
  c2: {
    title: 'Chave estrangeira: um número que aponta para outra tabela',
    body: [
      'A tabela `pedidos` não repete o nome nem o email do cliente. Ela guarda só `cliente_id`, que é o `id` de uma linha de `clientes`. Essa coluna que aponta para outra tabela é a **chave estrangeira**.',
      'Isso forma um relacionamento **um para muitos (1-N)**: **um** cliente pode ter **muitos** pedidos, mas cada pedido pertence a **um** só cliente. A chave estrangeira sempre fica no lado do "muitos".',
      'Por que fazer assim? Se a Ana mudar de email, você corrige em **um lugar**, e todos os pedidos dela continuam certos. O exemplo ao lado usa `WHERE` só para escolher as linhas em que `cliente_id` vale 1, e estudaremos o `WHERE` em outra fase. Veja que são os pedidos da Ana, a cliente de `id` 1.',
    ],
    tip: 'O mesmo vale para `produto_id`: ele aponta para o `id` da tabela `produtos`. Nesta base, cada pedido tem um produto só. Juntar as duas tabelas numa consulta é assunto do Mundo 2.',
  },
  c3: {
    title: 'Dado órfão: um ponteiro para lugar nenhum',
    body: [
      'Um **dado órfão** é uma chave estrangeira que aponta para uma linha que não existe. Exemplo: um pedido com `cliente_id` 99, quando não há cliente 99. Não dá para saber quem comprou, e os relatórios saem errados.',
      'Os bancos evitam isso com uma regra (a restrição de chave estrangeira), mas nem toda base a ativa, e dados importados de planilhas costumam trazer órfãos.',
      'Esta consulta procura pedidos cujo `cliente_id` não está na lista de ids de `clientes`. Se voltar **zero linhas**, não há órfãos. É o resultado que você vê aqui: o banco do café está saudável.',
    ],
    tip: 'Se alguém apagar o cliente 4 da tabela clientes, os pedidos 5 e 14 ficariam órfãos. Por isso os bancos costumam recusar esse apagamento, ou pedem que você decida o que fazer com os pedidos.',
  },
  q1: {
    question: 'Qual coluna da tabela `clientes` serve como chave primária?',
    o: [
      ['nome', 'Dois clientes podem ter o mesmo nome. Uma chave primária nunca pode se repetir.'],
      ['id', 'Isso. Cada cliente tem um id diferente, e ele nunca fica vazio.'],
      ['cidade', 'Vários clientes moram na mesma cidade. Não identifica ninguém sozinha.'],
    ],
  },
  q2: {
    question: 'Na tabela `pedidos`, o pedido 5 tem `cliente_id` = 4. O que isso quer dizer?',
    o: [
      ['O pedido foi feito pelo cliente cujo id é 4 na tabela clientes', 'Exato. cliente_id é a chave estrangeira: aponta para clientes.id.'],
      ['O cliente 4 fez exatamente 4 pedidos', 'cliente_id não conta pedidos. É só o endereço do cliente na outra tabela.'],
      ['O pedido tem 4 itens', 'A quantidade de itens fica na coluna quantidade. cliente_id identifica quem comprou.'],
    ],
  },
  q3: {
    question: 'Existe um pedido com `cliente_id` = 99, mas a tabela `clientes` só vai até o id 10. Como se chama isso e por que é ruim?',
    o: [
      ['Chave primária repetida: o banco perde a ordem dos pedidos', 'A chave primária é o id do próprio pedido. O problema aqui é o ponteiro cliente_id.'],
      ['Relacionamento N-N: o pedido tem clientes demais', 'N-N seria muitos para muitos. Aqui o pedido aponta para um cliente que nem existe.'],
      ['Dado órfão: não dá saber quem comprou e os relatórios ficam errados', 'Isso. A chave estrangeira aponta para uma linha inexistente.'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta que mostra todos os pedidos do cliente de id 1.',
    explain: 'FROM pedidos escolhe a tabela. O WHERE filtra: só as linhas em que cliente_id é igual a 1. Atenção: o filtro usa cliente_id, a chave estrangeira.',
  },
  m1: {
    prompt: 'A dona quer os pedidos do cliente 1 (a Ana), mas a consulta traz só uma linha. Por quê?',
    o: [
      ['O banco só mostra uma linha por vez', 'Ele mostra todas as linhas que combinam. Se vem uma, é porque só uma combina.'],
      ['id é o número do próprio pedido. Para o cliente, o filtro deveria ser cliente_id', 'Exato. Na tabela pedidos, id identifica o pedido. A Ana aparece em cliente_id.'],
      ['Faltou trocar o = por um sinal de maior', 'O = está certo. O problema é a coluna escolhida, não o sinal.'],
    ],
  },
  s1: {
    prompt: 'O pedido 5 foi cancelado e pertence ao cliente de `id` 4. Mostre **todos os dados** desse cliente na tabela **clientes**.',
    hints: ['Escolha a tabela clientes e filtre com WHERE pela coluna id.', 'O filtro é WHERE id = 4.', 'SELECT * FROM clientes WHERE id = 4;'],
  },
  s2: {
    prompt: 'A dona quer ver todos os pedidos do Bruno, que tem `id` 2 em clientes. Mostre **todos os dados** desses pedidos.',
    hints: ['Os pedidos ficam na tabela pedidos. Qual coluna aponta para o cliente?', 'A coluna é cliente_id, não id. O filtro é WHERE cliente_id = 2.', 'SELECT * FROM pedidos WHERE cliente_id = 2;'],
  },
  s3: {
    prompt: 'Quantos pedidos tiveram o produto de `id` 1 (o Café Expresso)? Use `COUNT(*)` e a chave estrangeira `produto_id`.',
    hints: ['Conte linhas da tabela pedidos com COUNT(*).', 'Filtre com WHERE produto_id = 1.', 'SELECT COUNT(*) FROM pedidos WHERE produto_id = 1;'],
  },
  recap: [
    'A chave primária (o `id`) identifica cada linha, não se repete e não fica vazia.',
    'A chave estrangeira é uma coluna que guarda o id de outra tabela. Em `pedidos`, `cliente_id` aponta para `clientes.id`.',
    'No relacionamento 1-N, um cliente tem muitos pedidos e cada pedido tem um cliente. A chave estrangeira fica no lado N.',
    'Dado órfão é uma chave estrangeira que aponta para uma linha que não existe. Ele estraga relatórios e deve ser evitado.',
  ],
};

const en: T = {
  title: 'How data is organized',
  subtitle: 'Primary key, foreign key and one-to-many relationships',
  objectives: [
    'Explain what a primary key is for and why it must be unique',
    'Understand the foreign key and the one-to-many (1-N) relationship',
    'Follow pedidos.cliente_id to clientes.id using SELECT',
    'Recognize an orphan record and know why it is a problem',
  ],
  fox: 'Today the café owner wants to know who made the cancelled order. The order keeps only a number, so I need to find out whom that number belongs to.',
  c1: {
    title: 'Primary key: the row\'s ID number',
    body: [
      'Two customers can both be called Ana and live in the same city. So the database does not get confused, every row gets a **unique identifier**: the **primary key**. In the café, it is the `id` column of each table. (The table names are in Portuguese because the café is Brazilian.)',
      'A primary key **never repeats** and **can never be empty**. That is why name and city do not work as keys: two equal values would leave the database unsure which row is which.',
      'When the café grows, the `id` stops anyone from changing or deleting the wrong row.',
    ],
    tip: 'In other databases: PostgreSQL, MySQL and SQL Server also use PRIMARY KEY. The number is usually generated automatically (SERIAL, AUTO_INCREMENT or IDENTITY).',
  },
  c2: {
    title: 'Foreign key: a number that points to another table',
    body: [
      'The `pedidos` (orders) table does not repeat the customer\'s name or email. It keeps only `cliente_id`, which is the `id` of one row in `clientes`. A column that points to another table is a **foreign key**.',
      'This makes a **one-to-many (1-N)** relationship: **one** customer can have **many** orders, but each order belongs to only **one** customer. The foreign key always sits on the "many" side.',
      'Why do it this way? If Ana changes her email, you fix it in **one place**, and all her orders stay correct. The example uses `WHERE` just to pick the rows where `cliente_id` is 1. We will study `WHERE` in another phase. Notice these are the orders of Ana, the customer with `id` 1.',
    ],
    tip: 'The same goes for `produto_id`: it points to the `id` of the `produtos` table. In this database each order has only one product. Joining the two tables in one query is the topic of World 2.',
  },
  c3: {
    title: 'Orphan record: a pointer to nowhere',
    body: [
      'An **orphan record** is a foreign key that points to a row that does not exist. For example, an order with `cliente_id` 99 when there is no customer 99. You cannot tell who bought, and reports come out wrong.',
      'Databases prevent this with a rule (the foreign key constraint), but not every database turns it on, and data imported from spreadsheets often carries orphans.',
      'This query looks for orders whose `cliente_id` is not in the list of ids from `clientes`. If it returns **zero rows**, there are no orphans. That is what you see here: the café\'s database is healthy.',
    ],
    tip: 'If someone deleted customer 4 from the clientes table, orders 5 and 14 would become orphans. That is why databases usually refuse the delete, or ask you to decide what to do with the orders.',
  },
  q1: {
    question: 'Which column of the `clientes` table works as the primary key?',
    o: [
      ['nome', 'Two customers can have the same name. A primary key can never repeat.'],
      ['id', 'Yes. Each customer has a different id, and it is never empty.'],
      ['cidade', 'Many customers live in the same city. It does not identify anyone on its own.'],
    ],
  },
  q2: {
    question: 'In the `pedidos` table, order 5 has `cliente_id` = 4. What does that mean?',
    o: [
      ['The order was made by the customer whose id is 4 in the clientes table', 'Exactly. cliente_id is the foreign key: it points to clientes.id.'],
      ['Customer 4 made exactly 4 orders', 'cliente_id does not count orders. It is only the customer\'s address in the other table.'],
      ['The order has 4 items', 'The number of items is in the quantidade column. cliente_id says who bought.'],
    ],
  },
  q3: {
    question: 'There is an order with `cliente_id` = 99, but the `clientes` table only goes up to id 10. What is this called and why is it bad?',
    o: [
      ['Repeated primary key: the database loses the order of the orders', 'The primary key is the order\'s own id. The problem here is the cliente_id pointer.'],
      ['N-N relationship: the order has too many customers', 'N-N would be many-to-many. Here the order points to a customer that does not even exist.'],
      ['Orphan record: you cannot tell who bought and reports become wrong', 'Yes. The foreign key points to a row that does not exist.'],
    ],
  },
  b1: {
    prompt: 'Build the query that shows all the orders of the customer with id 1.',
    explain: 'FROM pedidos picks the table. WHERE filters: only rows where cliente_id equals 1. Note that the filter uses cliente_id, the foreign key.',
  },
  m1: {
    prompt: 'The owner wants the orders of customer 1 (Ana), but the query returns only one row. Why?',
    o: [
      ['The database only shows one row at a time', 'It shows every row that matches. If one comes back, only one matches.'],
      ['id is the order\'s own number. For the customer, the filter should use cliente_id', 'Exactly. In the pedidos table, id identifies the order. Ana appears in cliente_id.'],
      ['The = should be replaced by a greater-than sign', 'The = is right. The problem is the chosen column, not the sign.'],
    ],
  },
  s1: {
    prompt: 'Order 5 was cancelled and belongs to the customer with `id` 4. Show **all the data** of that customer from the **clientes** table.',
    hints: ['Pick the clientes table and filter with WHERE on the id column.', 'The filter is WHERE id = 4.', 'SELECT * FROM clientes WHERE id = 4;'],
  },
  s2: {
    prompt: 'The owner wants to see all orders from Bruno, who has `id` 2 in clientes. Show **all the data** of those orders.',
    hints: ['Orders live in the pedidos table. Which column points to the customer?', 'The column is cliente_id, not id. The filter is WHERE cliente_id = 2.', 'SELECT * FROM pedidos WHERE cliente_id = 2;'],
  },
  s3: {
    prompt: 'How many orders included the product with `id` 1 (Café Expresso)? Use `COUNT(*)` and the foreign key `produto_id`.',
    hints: ['Count rows of the pedidos table with COUNT(*).', 'Filter with WHERE produto_id = 1.', 'SELECT COUNT(*) FROM pedidos WHERE produto_id = 1;'],
  },
  recap: [
    'The primary key (the `id`) identifies each row, never repeats and is never empty.',
    'A foreign key is a column that holds the id of another table. In `pedidos`, `cliente_id` points to `clientes.id`.',
    'In a 1-N relationship, one customer has many orders and each order has one customer. The foreign key sits on the N side.',
    'An orphan record is a foreign key pointing to a row that does not exist. It ruins reports and should be avoided.',
  ],
};

const es: T = {
  title: 'Cómo se organizan los datos',
  subtitle: 'Clave primaria, clave foránea y relación uno a muchos',
  objectives: [
    'Explicar para qué sirve la clave primaria y por qué debe ser única',
    'Entender la clave foránea y la relación uno a muchos (1-N)',
    'Seguir con SELECT el camino de pedidos.cliente_id hasta clientes.id',
    'Reconocer un dato huérfano y saber por qué es un problema',
  ],
  fox: 'Hoy la dueña del café quiere saber quién hizo el pedido cancelado. El pedido guarda solo un número, así que debo descubrir a quién pertenece.',
  c1: {
    title: 'Clave primaria: el número de identidad de la fila',
    body: [
      'Dos clientas pueden llamarse Ana y vivir en la misma ciudad. Para que la base no se confunda, cada fila recibe un **identificador único**: la **clave primaria**. En el café es la columna `id` de cada tabla. (Los nombres de las tablas están en portugués porque el café es brasileño.)',
      'La clave primaria **no se repite** y **no puede quedar vacía**. Por eso nombre y ciudad no sirven como clave: dos valores iguales dejarían a la base sin saber qué fila es cuál.',
      'Cuando el café crece, el `id` evita que alguien cambie o borre la fila equivocada.',
    ],
    tip: 'En otras bases: PostgreSQL, MySQL y SQL Server también usan PRIMARY KEY. El número suele generarse solo (SERIAL, AUTO_INCREMENT o IDENTITY).',
  },
  c2: {
    title: 'Clave foránea: un número que apunta a otra tabla',
    body: [
      'La tabla `pedidos` no repite el nombre ni el correo del cliente. Guarda solo `cliente_id`, que es el `id` de una fila de `clientes`. Una columna que apunta a otra tabla es una **clave foránea**.',
      'Eso forma una relación **uno a muchos (1-N)**: **un** cliente puede tener **muchos** pedidos, pero cada pedido pertenece a **un** solo cliente. La clave foránea siempre queda del lado de los "muchos".',
      '¿Por qué así? Si Ana cambia de correo, lo corriges en **un solo lugar** y todos sus pedidos siguen correctos. El ejemplo usa `WHERE` solo para elegir las filas donde `cliente_id` vale 1, y estudiaremos `WHERE` en otra fase. Fíjate: son los pedidos de Ana, la clienta con `id` 1.',
    ],
    tip: 'Lo mismo vale para `produto_id`: apunta al `id` de la tabla `produtos`. En esta base cada pedido tiene un solo producto. Unir las dos tablas en una consulta es tema del Mundo 2.',
  },
  c3: {
    title: 'Dato huérfano: un puntero a ninguna parte',
    body: [
      'Un **dato huérfano** es una clave foránea que apunta a una fila que no existe. Por ejemplo, un pedido con `cliente_id` 99 cuando no hay cliente 99. No se sabe quién compró y los informes salen mal.',
      'Las bases lo evitan con una regla (la restricción de clave foránea), pero no toda base la activa, y los datos importados de hojas de cálculo suelen traer huérfanos.',
      'Esta consulta busca pedidos cuyo `cliente_id` no está en la lista de ids de `clientes`. Si devuelve **cero filas**, no hay huérfanos. Es lo que ves aquí: la base del café está sana.',
    ],
    tip: 'Si alguien borrara al cliente 4 de la tabla clientes, los pedidos 5 y 14 quedarían huérfanos. Por eso las bases suelen rechazar ese borrado, o te piden decidir qué hacer con los pedidos.',
  },
  q1: {
    question: '¿Qué columna de la tabla `clientes` sirve como clave primaria?',
    o: [
      ['nome', 'Dos clientes pueden tener el mismo nombre. Una clave primaria nunca puede repetirse.'],
      ['id', 'Sí. Cada cliente tiene un id distinto y nunca queda vacío.'],
      ['cidade', 'Varios clientes viven en la misma ciudad. No identifica a nadie por sí sola.'],
    ],
  },
  q2: {
    question: 'En la tabla `pedidos`, el pedido 5 tiene `cliente_id` = 4. ¿Qué significa?',
    o: [
      ['El pedido lo hizo el cliente cuyo id es 4 en la tabla clientes', 'Exacto. cliente_id es la clave foránea: apunta a clientes.id.'],
      ['El cliente 4 hizo exactamente 4 pedidos', 'cliente_id no cuenta pedidos. Es solo la dirección del cliente en la otra tabla.'],
      ['El pedido tiene 4 artículos', 'La cantidad de artículos está en la columna quantidade. cliente_id dice quién compró.'],
    ],
  },
  q3: {
    question: 'Existe un pedido con `cliente_id` = 99, pero la tabla `clientes` solo llega hasta el id 10. ¿Cómo se llama esto y por qué es malo?',
    o: [
      ['Clave primaria repetida: la base pierde el orden de los pedidos', 'La clave primaria es el id del propio pedido. El problema aquí es el puntero cliente_id.'],
      ['Relación N-N: el pedido tiene demasiados clientes', 'N-N sería muchos a muchos. Aquí el pedido apunta a un cliente que ni siquiera existe.'],
      ['Dato huérfano: no se sabe quién compró y los informes quedan mal', 'Eso. La clave foránea apunta a una fila que no existe.'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta que muestra todos los pedidos del cliente con id 1.',
    explain: 'FROM pedidos elige la tabla. WHERE filtra: solo las filas donde cliente_id es igual a 1. Ojo: el filtro usa cliente_id, la clave foránea.',
  },
  m1: {
    prompt: 'La dueña quiere los pedidos del cliente 1 (Ana), pero la consulta trae solo una fila. ¿Por qué?',
    o: [
      ['La base solo muestra una fila a la vez', 'Muestra todas las filas que coinciden. Si viene una, es porque solo una coincide.'],
      ['id es el número del propio pedido. Para el cliente, el filtro debería ser cliente_id', 'Exacto. En la tabla pedidos, id identifica el pedido. Ana aparece en cliente_id.'],
      ['Faltó cambiar el = por un signo de mayor', 'El = está bien. El problema es la columna elegida, no el signo.'],
    ],
  },
  s1: {
    prompt: 'El pedido 5 fue cancelado y pertenece al cliente con `id` 4. Muestra **todos los datos** de ese cliente en la tabla **clientes**.',
    hints: ['Elige la tabla clientes y filtra con WHERE por la columna id.', 'El filtro es WHERE id = 4.', 'SELECT * FROM clientes WHERE id = 4;'],
  },
  s2: {
    prompt: 'La dueña quiere ver todos los pedidos de Bruno, que tiene `id` 2 en clientes. Muestra **todos los datos** de esos pedidos.',
    hints: ['Los pedidos están en la tabla pedidos. ¿Qué columna apunta al cliente?', 'La columna es cliente_id, no id. El filtro es WHERE cliente_id = 2.', 'SELECT * FROM pedidos WHERE cliente_id = 2;'],
  },
  s3: {
    prompt: '¿Cuántos pedidos incluyeron el producto con `id` 1 (el Café Expresso)? Usa `COUNT(*)` y la clave foránea `produto_id`.',
    hints: ['Cuenta filas de la tabla pedidos con COUNT(*).', 'Filtra con WHERE produto_id = 1.', 'SELECT COUNT(*) FROM pedidos WHERE produto_id = 1;'],
  },
  recap: [
    'La clave primaria (el `id`) identifica cada fila, no se repite y no queda vacía.',
    'Una clave foránea es una columna que guarda el id de otra tabla. En `pedidos`, `cliente_id` apunta a `clientes.id`.',
    'En una relación 1-N, un cliente tiene muchos pedidos y cada pedido tiene un cliente. La clave foránea queda del lado N.',
    'Un dato huérfano es una clave foránea que apunta a una fila que no existe. Arruina los informes y debe evitarse.',
  ],
};

export const lesson: LocalizedLesson = { number: 2, pt: make(pt), en: make(en), es: make(es) };
