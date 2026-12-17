import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 14: LEFT JOIN, RIGHT JOIN e achar "quem não tem" (LEFT JOIN + IS NULL).
// O SQL é único e vive no construtor `build`; só os textos mudam por idioma.
// Nos textos, o SQL entre crases é escrito em português e traduzido automaticamente.

type Opt = [text: string, why: string];
interface Cn { title: string; body: string[]; tip?: string }
interface Q { question: string; opts: Opt[] }
interface S { prompt: string; hints: string[] }
interface T {
  title: string; subtitle: string; objectives: string[]; src: string[];
  fox: string;
  c1: Cn; c2: Cn; c3: Cn;
  q1: Q; q2: Q; q3: Q;
  m1: { prompt: string; opts: Opt[] };
  m2: { prompt: string; opts: Opt[] };
  b1: { prompt: string; explain: string; why: Record<string, string> };
  s1: S; s2: S; s3: S; s4: S;
  recap: string[];
}

const SRC_URLS = [
  'https://www.sqlite.org/lang_select.html',
  'https://www.sqlite.org/nulls.html',
  'https://www.postgresql.org/docs/current/tutorial-join.html',
  'https://www.postgresql.org/docs/current/queries-table-expressions.html',
];

const opts = (o: Opt[], correct: number) =>
  o.map(([text, why], i) => (i === correct ? { text, why, correct: true } : { text, why }));

const NUNCA_PEDIDOS =
  'SELECT pr.nome FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id WHERE p.id IS NULL;';

function build(t: T): Lesson {
  return {
    id: 'sql-w1-p14',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC_URLS.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body,
        syntax: 'SELECT ...\nFROM tabela_esquerda e\nLEFT JOIN tabela_direita d ON d.e_id = e.id;',
        example: 'SELECT pr.nome, p.id AS pedido_id FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id;',
        tip: t.c1.tip,
      },
      {
        kind: 'choice', id: 'q1', question: t.q1.question,
        code: 'SELECT pr.nome, p.id AS pedido_id\nFROM produtos pr\nLEFT JOIN pedidos p ON p.produto_id = pr.id;',
        options: opts(t.q1.opts, 1),
      },
      {
        kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body,
        syntax: 'SELECT e.coluna\nFROM tabela_esquerda e\nLEFT JOIN tabela_direita d ON d.e_id = e.id\nWHERE d.id IS NULL;',
        example: NUNCA_PEDIDOS,
        tip: t.c2.tip,
      },
      {
        kind: 'mistake', id: 'm1', prompt: t.m1.prompt,
        wrongCode: 'SELECT pr.nome FROM produtos pr INNER JOIN pedidos p ON p.produto_id = pr.id WHERE p.id IS NULL;',
        options: opts(t.m1.opts, 0),
      },
      {
        kind: 'choice', id: 'q2', question: t.q2.question,
        code: 'SELECT pr.nome\nFROM produtos pr\nLEFT JOIN pedidos p ON p.produto_id = pr.id\nWHERE ??? IS NULL;',
        options: opts(t.q2.opts, 2),
      },
      {
        kind: 'mistake', id: 'm2', prompt: t.m2.prompt,
        wrongCode: 'SELECT pr.nome FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id WHERE p.id = NULL;',
        options: opts(t.m2.opts, 1),
      },
      {
        kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body,
        syntax: 'A LEFT JOIN B ON ...\n=\nB RIGHT JOIN A ON ...',
        example: 'SELECT pr.nome, p.id AS pedido_id FROM pedidos p RIGHT JOIN produtos pr ON pr.id = p.produto_id;',
        tip: t.c3.tip,
      },
      {
        kind: 'choice', id: 'q3', question: t.q3.question,
        code: 'SELECT pr.nome\nFROM pedidos p\nLEFT JOIN produtos pr ON pr.id = p.produto_id\nWHERE pr.id IS NULL;',
        options: opts(t.q3.opts, 1),
      },
      {
        kind: 'build', id: 'b1', prompt: t.b1.prompt,
        answer: ['SELECT', 'pr.nome', 'FROM', 'produtos', 'pr', 'LEFT JOIN', 'pedidos', 'p', 'ON', 'p.produto_id', '=', 'pr.id', 'WHERE', 'p.id', 'IS NULL', ';'],
        distractors: ['INNER JOIN', 'IS NOT NULL'],
        distractorWhy: t.b1.why,
        explain: t.b1.explain,
      },
      {
        kind: 'sql', id: 's1', prompt: t.s1.prompt,
        solution: 'SELECT pr.nome, p.quantidade FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id;',
        hints: t.s1.hints,
      },
      { kind: 'sql', id: 's2', prompt: t.s2.prompt, solution: NUNCA_PEDIDOS, hints: t.s2.hints },
      {
        kind: 'sql', id: 's3', prompt: t.s3.prompt,
        solution: "SELECT c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'cancelado' WHERE p.id IS NULL;",
        hints: t.s3.hints,
      },
      {
        kind: 'sql', id: 's4', prompt: t.s4.prompt,
        solution: 'SELECT pr.nome, pr.categoria FROM pedidos p RIGHT JOIN produtos pr ON p.produto_id = pr.id WHERE p.id IS NULL;',
        hints: t.s4.hints,
      },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt: T = {
  title: 'Quem Ficou de Fora',
  subtitle: 'LEFT e RIGHT JOIN: achar quem não tem',
  objectives: [
    'Explicar a diferença entre INNER JOIN e LEFT JOIN: o que acontece com quem não tem par',
    'Ler o NULL que aparece nas colunas do lado direito de um LEFT JOIN',
    'Achar "quem não tem" com LEFT JOIN + IS NULL, escolhendo a coluna certa para testar',
    'Entender o RIGHT JOIN como o espelho do LEFT JOIN e saber quando cada um existe',
  ],
  src: ['SQLite: SELECT (junções)', 'SQLite: NULL', 'PostgreSQL: Tutorial, junções entre tabelas', 'PostgreSQL: Tabelas juntadas (JOIN)'],
  fox: 'Oi, é a Rubi de novo. Tem produto no cardápio que parece nunca ter sido pedido, e eu quero saber qual é. Vamos aprender a achar quem ficou de fora.',
  c1: {
    title: 'LEFT JOIN: manter todo mundo da esquerda',
    body: [
      'O `INNER JOIN` joga fora quem não tem par. Mas às vezes é justamente quem não tem par que interessa. O `LEFT JOIN` resolve: ele **mantém todas as linhas da tabela da esquerda**, a que vem logo depois do `FROM`, tenha par ou não.',
      'Quando não existe par, as colunas da tabela da direita vêm preenchidas com **NULL** (vazio). Quando existe, o `LEFT JOIN` se comporta como o `INNER JOIN`.',
      'Veja o resultado: um produto pedido três vezes aparece **três vezes**, uma por pedido. Um produto nunca pedido aparece **uma vez**, com `pedido_id` vazio. Por isso o resultado pode ter mais linhas que a tabela da esquerda.',
      '`LEFT JOIN` é a forma curta de `LEFT OUTER JOIN`. Use quando a pergunta soa como "todos os produtos, mesmo os que ninguém pediu".',
    ],
    tip: 'Procure o Croissant e o Cookie de Chocolate no resultado: são os dois produtos que ninguém pediu, e é neles que o `pedido_id` vem NULL.',
  },
  c2: {
    title: 'Achar quem não tem: LEFT JOIN + IS NULL',
    body: [
      'Se as linhas sem par ganham NULL do lado direito, basta **filtrar esse NULL** para ficar só com elas: `WHERE p.id IS NULL`. Esse é o jeito clássico de responder "quais produtos nunca foram pedidos?" ou "quais clientes nunca compraram?".',
      'Teste uma coluna da tabela da **direita** que nunca é vazia quando existe par, normalmente a chave primária (`p.id`). Se testar uma coluna da esquerda, ela nunca é NULL e o resultado vem vazio. E lembre: é `IS NULL`, nunca `= NULL`.',
      'Para achar quem não tem **um tipo específico** de linha (por exemplo, clientes sem nenhum pedido cancelado), a condição do tipo entra no **ON**, com `AND`. Se ela ficar no `WHERE`, a conta muda. Na próxima fase você vê o porquê.',
      'Existem outras formas, como `NOT IN` e `NOT EXISTS`, que dão o mesmo resultado. O `LEFT JOIN ... IS NULL` é fácil de ler e funciona em qualquer banco.',
    ],
    tip: 'Cuidado com `WHERE id NOT IN (SELECT produto_id FROM pedidos)`: se a lista de dentro tiver um único NULL, nenhuma linha volta. O `LEFT JOIN` não tem essa armadilha.',
  },
  c3: {
    title: 'RIGHT JOIN e FULL JOIN',
    body: [
      'O `RIGHT JOIN` é o espelho do `LEFT JOIN`: ele mantém todas as linhas da tabela da **direita**. Escrever `A LEFT JOIN B` dá o mesmo resultado que escrever `B RIGHT JOIN A`. O exemplo ao lado devolve o mesmo que o da primeira consulta da fase.',
      'Na prática, quase todo mundo usa só `LEFT JOIN` e põe a tabela principal primeiro, porque lemos da esquerda para a direita. Você vai encontrar `RIGHT JOIN` em consultas de outras pessoas, então vale saber ler.',
      'O `FULL JOIN` mantém os **dois lados**: o que só existe na esquerda, o que só existe na direita e os pares. Ele serve para comparar duas listas e ver o que falta em cada uma.',
      'Atenção à versão: o SQLite só aceita `RIGHT JOIN` e `FULL JOIN` a partir da versão 3.39, de 2022. O PostgreSQL aceita os dois há muito tempo.',
    ],
    tip: 'Em outros bancos: o MySQL aceita `RIGHT JOIN`, mas não tem `FULL JOIN`. Lá, o `FULL JOIN` é feito com um `LEFT JOIN` e um `RIGHT JOIN` unidos por `UNION`.',
  },
  q1: {
    question: 'Quantas linhas o produto **Croissant**, que ninguém nunca pediu, ocupa no resultado desta consulta?',
    opts: [
      ['Nenhuma: sem pedido, ele não aparece', 'Isso seria o INNER JOIN. No LEFT JOIN, todo produto da tabela da esquerda aparece pelo menos uma vez.'],
      ['Uma, com `pedido_id` vazio (NULL)', 'Isso. O LEFT JOIN mantém o Croissant e completa com NULL as colunas que viriam de `pedidos`.'],
      ['Uma para cada pedido da tabela, porque falta o WHERE', 'Não: o `ON` já liga cada produto só aos pedidos dele. Sem pedido, sobra uma linha só, com NULL.'],
    ],
  },
  q2: {
    question: 'Para achar os produtos sem pedido, qual coluna deve ficar no lugar de `???` no teste `IS NULL`?',
    opts: [
      ['`pr.nome`, porque é o nome que queremos mostrar', 'Essa coluna vem da tabela da esquerda e nunca é NULL. O resultado ficaria vazio.'],
      ['`pr.id`, a chave dos produtos', 'Também é da esquerda, então nunca é NULL. O teste precisa olhar o lado que pode ficar vazio.'],
      ['`p.id`, a chave dos pedidos', 'Isso. Quando não há par, tudo o que vem de `pedidos` fica NULL. A chave primária é a escolha mais segura, porque nunca é vazia numa linha que tem par.'],
    ],
  },
  q3: {
    question: 'A Rubi trocou a ordem das tabelas e manteve o `LEFT JOIN`. O que esta consulta devolve?',
    opts: [
      ['Os produtos que nunca foram pedidos, como antes', 'Não. O `LEFT JOIN` preserva a tabela da esquerda, que agora é `pedidos`. Mudou o lado preservado, mudou a pergunta.'],
      ['Nada: ela procura pedidos sem produto, e todo pedido tem um produto', 'Isso. Agora a esquerda é `pedidos`, e o teste procura pedidos sem produto. Como todo pedido tem produto, volta vazio. Para achar produtos sem pedido, `produtos` precisa ficar à esquerda (ou use RIGHT JOIN).'],
      ['Um erro, porque o `LEFT JOIN` exige `produtos` primeiro', 'Não há erro. A ordem das tabelas é livre, mas ela decide qual lado é preservado.'],
    ],
  },
  m1: {
    prompt: 'A Rubi queria achar os produtos nunca pedidos, mas esta consulta devolveu **zero linhas**. Por quê?',
    opts: [
      ['O `INNER JOIN` já descartou os produtos sem pedido antes do `WHERE`. Só o `LEFT JOIN` os mantém', 'Exato. Com INNER JOIN não sobra nenhuma linha com `p.id` vazio para o filtro encontrar. Troque para LEFT JOIN.'],
      ['O `IS NULL` não funciona junto com JOIN', 'Funciona. Ele só não tem o que encontrar aqui, porque as linhas sem par já foram removidas.'],
      ['Falta um `GROUP BY pr.nome`', 'O `GROUP BY` não faz parte do problema. O resultado está vazio porque as linhas sem par nem chegam ao `WHERE`.'],
    ],
  },
  m2: {
    prompt: 'Agora com `LEFT JOIN`, mas a consulta continua devolvendo **zero linhas**. O que está errado no `WHERE`?',
    opts: [
      ['O `LEFT JOIN` não aceita `WHERE`', 'Aceita. O `WHERE` roda depois da junção e filtra normalmente.'],
      ['`= NULL` nunca é verdadeiro. Para testar vazio, o certo é `IS NULL`', 'Isso. NULL significa "sem valor" e não é igual a nada, nem a ele mesmo. A consulta não dá erro, só devolve zero linhas, o que torna esse erro difícil de notar.'],
      ['É preciso escrever `== NULL`, com dois sinais', 'No SQL a comparação usa um `=` só, e mesmo assim comparar com NULL nunca dá verdadeiro. O teste certo é `IS NULL`.'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta que lista o **nome dos produtos que nunca foram pedidos**.',
    explain: 'O LEFT JOIN mantém todos os produtos e o `WHERE p.id IS NULL` fica só com os que não encontraram pedido.',
    why: {
      'INNER JOIN': 'O INNER JOIN descarta justamente os produtos sem pedido, que são os que queremos achar.',
      'IS NOT NULL': 'O `IS NOT NULL` fica com quem **tem** pedido, o contrário do que se quer. Para achar quem não tem, o teste é `IS NULL`.',
    },
  },
  s1: {
    prompt: 'A Rubi quer ver o cardápio inteiro com os pedidos. Mostre o **nome** de todos os produtos e a **quantidade** de cada pedido. Produto que ninguém pediu deve aparecer, com a quantidade vazia.',
    hints: ['Você quer todos os produtos, então a tabela `produtos` precisa ser a preservada: a da esquerda.', 'Use `LEFT JOIN pedidos p ON p.produto_id = pr.id` depois de `FROM produtos pr`.', 'SELECT pr.nome, p.quantidade FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id;'],
  },
  s2: {
    prompt: 'Para enxugar o cardápio, a Rubi quer saber quais produtos **nunca foram pedidos**. Mostre só o **nome** deles.',
    hints: ['Comece com um LEFT JOIN de `produtos` para `pedidos`, ligando `p.produto_id` a `pr.id`.', 'Quem não tem pedido fica com a coluna `p.id` vazia. Filtre isso no WHERE.', 'SELECT pr.nome FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id WHERE p.id IS NULL;'],
  },
  s3: {
    prompt: 'A Rubi quer mandar uma mensagem de agradecimento aos clientes que **nunca tiveram um pedido cancelado**. Mostre o **nome** deles.',
    hints: ['Parta de `clientes` com LEFT JOIN em `pedidos`. A ideia é achar quem não tem pedido cancelado.', "A condição `p.status = 'cancelado'` faz parte da ligação: coloque no ON, com AND, junto da ligação por `cliente_id`.", "SELECT c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'cancelado' WHERE p.id IS NULL;"],
  },
  s4: {
    prompt: 'Refaça a busca dos produtos sem pedido, agora mostrando **nome** e **categoria**, mas partindo da tabela `pedidos` e usando **RIGHT JOIN** para preservar os produtos.',
    hints: ['Escreva `FROM pedidos p RIGHT JOIN produtos pr ON ...`: agora a tabela preservada é a da direita.', 'O teste de vazio continua olhando `p.id`, a chave de `pedidos`.', 'SELECT pr.nome, pr.categoria FROM pedidos p RIGHT JOIN produtos pr ON p.produto_id = pr.id WHERE p.id IS NULL;'],
  },
  recap: [
    'O `INNER JOIN` descarta quem não tem par. O `LEFT JOIN` mantém todas as linhas da tabela da esquerda e preenche com NULL o lado que não achou par.',
    'Para achar "quem não tem", use `LEFT JOIN ... WHERE tabela_direita.id IS NULL`. Teste a chave da tabela da direita, nunca uma coluna da esquerda.',
    'É `IS NULL`, nunca `= NULL`. E, se usar `INNER JOIN` por engano, o resultado fica vazio.',
    'A ordem das tabelas decide qual lado é preservado. `A LEFT JOIN B` equivale a `B RIGHT JOIN A`.',
    '`RIGHT JOIN` e `FULL JOIN` só existem no SQLite a partir da 3.39. No MySQL não há `FULL JOIN`.',
  ],
};

const en: T = {
  title: 'Who Was Left Out',
  subtitle: 'LEFT and RIGHT JOIN: finding who has none',
  objectives: [
    'Explain the difference between INNER JOIN and LEFT JOIN: what happens to rows without a match',
    'Read the NULL that appears in the right-side columns of a LEFT JOIN',
    'Find "who has none" with LEFT JOIN + IS NULL, choosing the right column to test',
    'Understand RIGHT JOIN as the mirror of LEFT JOIN and know where each one exists',
  ],
  src: ['SQLite: SELECT (joins)', 'SQLite: NULL', 'PostgreSQL: Tutorial, joins between tables', 'PostgreSQL: Joined tables (JOIN)'],
  fox: 'Hi, it is Rubi again. There is a product on the menu that seems never to have been ordered, and I want to know which one. Let us learn to find who was left out.',
  c1: {
    title: 'LEFT JOIN: keep everyone on the left',
    body: [
      '`INNER JOIN` throws away rows without a match. But sometimes the rows without a match are exactly what you want. `LEFT JOIN` solves this: it **keeps all rows of the left table**, the one right after `FROM`, with or without a match.',
      'When there is no match, the columns of the right table come filled with **NULL** (empty). When there is one, `LEFT JOIN` behaves like `INNER JOIN`.',
      'Look at the result: a product ordered three times appears **three times**, once per order. A product never ordered appears **once**, with an empty `pedido_id`. So the result can have more rows than the left table.',
      '`LEFT JOIN` is the short form of `LEFT OUTER JOIN`. Use it when the question sounds like "all products, even the ones nobody ordered".',
    ],
    tip: 'Look for the Croissant and the Cookie de Chocolate in the result: they are the two products nobody ordered, and they are the ones where `pedido_id` is NULL.',
  },
  c2: {
    title: 'Finding who has none: LEFT JOIN + IS NULL',
    body: [
      'If rows without a match get NULL on the right side, you only need to **filter that NULL** to keep just them: `WHERE p.id IS NULL`. This is the classic way to answer "which products were never ordered?" or "which customers never bought?".',
      'Test a column of the **right** table that is never empty when there is a match, normally the primary key (`p.id`). If you test a column from the left table, it is never NULL and the result comes back empty. And remember: it is `IS NULL`, never `= NULL`.',
      'To find who has no row of **a specific kind** (for example, customers with no cancelled order), the condition for that kind goes in the **ON**, with `AND`. If it stays in the `WHERE`, the result changes. You will see why in the next lesson.',
      'There are other ways, like `NOT IN` and `NOT EXISTS`, that give the same result. `LEFT JOIN ... IS NULL` is easy to read and works in every database.',
    ],
    tip: 'Be careful with `WHERE id NOT IN (SELECT produto_id FROM pedidos)`: if the inner list has a single NULL, no row comes back. `LEFT JOIN` does not have this trap.',
  },
  c3: {
    title: 'RIGHT JOIN and FULL JOIN',
    body: [
      '`RIGHT JOIN` is the mirror of `LEFT JOIN`: it keeps all rows of the **right** table. Writing `A LEFT JOIN B` gives the same result as writing `B RIGHT JOIN A`. The example next to this text returns the same as the first query of this lesson.',
      'In practice, almost everyone uses only `LEFT JOIN` and puts the main table first, because we read from left to right. You will find `RIGHT JOIN` in other people\'s queries, so it is worth knowing how to read it.',
      '`FULL JOIN` keeps **both sides**: what exists only on the left, what exists only on the right, and the matches. It is useful for comparing two lists and seeing what is missing in each.',
      'Watch the version: SQLite only accepts `RIGHT JOIN` and `FULL JOIN` from version 3.39 (2022). PostgreSQL has accepted both for a long time.',
    ],
    tip: 'In other databases: MySQL accepts `RIGHT JOIN`, but has no `FULL JOIN`. There, `FULL JOIN` is built with a `LEFT JOIN` and a `RIGHT JOIN` combined by `UNION`.',
  },
  q1: {
    question: 'How many rows does the product **Croissant**, which nobody ever ordered, take in the result of this query?',
    opts: [
      ['None: with no order, it does not appear', 'That would be INNER JOIN. In a LEFT JOIN, every product of the left table appears at least once.'],
      ['One, with an empty `pedido_id` (NULL)', 'Yes. LEFT JOIN keeps the Croissant and fills with NULL the columns that would come from `pedidos`.'],
      ['One for each order in the table, because the WHERE is missing', 'No: the `ON` already links each product only to its own orders. With no order, one single row is left, with NULL.'],
    ],
  },
  q2: {
    question: 'To find products with no orders, which column goes in place of `???` in the `IS NULL` test?',
    opts: [
      ['`pr.nome`, because it is the name we want to show', 'This column comes from the left table and is never NULL. The result would be empty.'],
      ['`pr.id`, the key of the products', 'It is also from the left side, so it is never NULL. The test must look at the side that can be empty.'],
      ['`p.id`, the key of the orders', 'Yes. When there is no match, everything coming from `pedidos` is NULL. The primary key is the safest choice, because it is never empty in a row that has a match.'],
    ],
  },
  q3: {
    question: 'Rubi swapped the order of the tables and kept `LEFT JOIN`. What does this query return?',
    opts: [
      ['The products that were never ordered, as before', 'No. `LEFT JOIN` preserves the left table, which is now `pedidos`. The preserved side changed, so the question changed.'],
      ['Nothing: it looks for orders without a product, and every order has a product', 'Yes. Now the left side is `pedidos`, and the test looks for orders with no product. Since every order has a product, it comes back empty. To find products with no orders, `produtos` must be on the left (or use RIGHT JOIN).'],
      ['An error, because `LEFT JOIN` requires `produtos` first', 'There is no error. The order of the tables is free, but it decides which side is preserved.'],
    ],
  },
  m1: {
    prompt: 'Rubi wanted to find the products never ordered, but this query returned **zero rows**. Why?',
    opts: [
      ['`INNER JOIN` already dropped the products with no order before the `WHERE`. Only `LEFT JOIN` keeps them', 'Exactly. With INNER JOIN there is no row left with an empty `p.id` for the filter to find. Switch to LEFT JOIN.'],
      ['`IS NULL` does not work together with JOIN', 'It works. It just has nothing to find here, because the rows without a match were already removed.'],
      ['A `GROUP BY pr.nome` is missing', '`GROUP BY` is not part of the problem. The result is empty because rows without a match never reach the `WHERE`.'],
    ],
  },
  m2: {
    prompt: 'Now with `LEFT JOIN`, but the query still returns **zero rows**. What is wrong in the `WHERE`?',
    opts: [
      ['`LEFT JOIN` does not accept `WHERE`', 'It does. The `WHERE` runs after the join and filters normally.'],
      ['`= NULL` is never true. To test for empty, the right way is `IS NULL`', 'Yes. NULL means "no value" and is not equal to anything, not even to itself. The query gives no error, it just returns zero rows, which makes this mistake hard to notice.'],
      ['You have to write `== NULL`, with two signs', 'In SQL a comparison uses a single `=`, and even so, comparing with NULL is never true. The right test is `IS NULL`.'],
    ],
  },
  b1: {
    prompt: 'Build the query that lists the **name of the products that were never ordered**.',
    explain: 'LEFT JOIN keeps all products, and `WHERE p.id IS NULL` keeps only the ones that found no order.',
    why: {
      'INNER JOIN': 'INNER JOIN drops exactly the products with no order, which are the ones we want to find.',
      'IS NOT NULL': '`IS NOT NULL` keeps the ones that **have** an order, the opposite of what we want. To find who has none, the test is `IS NULL`.',
    },
  },
  s1: {
    prompt: 'Rubi wants to see the whole menu with its orders. Show the **name** of all products and the **quantity** of each order. A product nobody ordered must appear, with an empty quantity.',
    hints: ['You want all products, so the `produtos` table must be the preserved one: the left one.', 'Use `LEFT JOIN pedidos p ON p.produto_id = pr.id` after `FROM produtos pr`.', 'SELECT pr.nome, p.quantidade FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id;'],
  },
  s2: {
    prompt: 'To slim down the menu, Rubi wants to know which products were **never ordered**. Show only their **name**.',
    hints: ['Start with a LEFT JOIN from `produtos` to `pedidos`, linking `p.produto_id` to `pr.id`.', 'Products with no order get an empty `p.id` column. Filter that in the WHERE.', 'SELECT pr.nome FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id WHERE p.id IS NULL;'],
  },
  s3: {
    prompt: 'Rubi wants to send a thank-you message to the customers who **never had a cancelled order**. Show their **name**.',
    hints: ['Start from `clientes` with a LEFT JOIN to `pedidos`. The idea is to find who has no cancelled order.', "The condition `p.status = 'cancelado'` is part of the link: put it in the ON, with AND, next to the link by `cliente_id`.", "SELECT c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'cancelado' WHERE p.id IS NULL;"],
  },
  s4: {
    prompt: 'Redo the search for products with no orders, now showing **name** and **category**, but starting from the `pedidos` table and using **RIGHT JOIN** to preserve the products.',
    hints: ['Write `FROM pedidos p RIGHT JOIN produtos pr ON ...`: now the preserved table is the right one.', 'The empty test still looks at `p.id`, the key of `pedidos`.', 'SELECT pr.nome, pr.categoria FROM pedidos p RIGHT JOIN produtos pr ON p.produto_id = pr.id WHERE p.id IS NULL;'],
  },
  recap: [
    '`INNER JOIN` drops rows without a match. `LEFT JOIN` keeps all rows of the left table and fills with NULL the side that found no match.',
    'To find "who has none", use `LEFT JOIN ... WHERE right_table.id IS NULL`. Test the key of the right table, never a column of the left one.',
    'It is `IS NULL`, never `= NULL`. And if you use `INNER JOIN` by mistake, the result comes back empty.',
    'The order of the tables decides which side is preserved. `A LEFT JOIN B` is the same as `B RIGHT JOIN A`.',
    '`RIGHT JOIN` and `FULL JOIN` only exist in SQLite from 3.39 on. MySQL has no `FULL JOIN`.',
  ],
};

const es: T = {
  title: 'Quién Quedó Afuera',
  subtitle: 'LEFT y RIGHT JOIN: encontrar a quien no tiene',
  objectives: [
    'Explicar la diferencia entre INNER JOIN y LEFT JOIN: qué pasa con lo que no tiene pareja',
    'Leer el NULL que aparece en las columnas del lado derecho de un LEFT JOIN',
    'Encontrar "quién no tiene" con LEFT JOIN + IS NULL, eligiendo la columna correcta para probar',
    'Entender el RIGHT JOIN como el espejo del LEFT JOIN y saber dónde existe cada uno',
  ],
  src: ['SQLite: SELECT (uniones)', 'SQLite: NULL', 'PostgreSQL: Tutorial, uniones entre tablas', 'PostgreSQL: Tablas unidas (JOIN)'],
  fox: 'Hola, soy Rubi otra vez. Hay un producto en el menú que parece que nunca lo pidieron, y quiero saber cuál es. Vamos a aprender a encontrar a quien quedó afuera.',
  c1: {
    title: 'LEFT JOIN: mantener a todos los de la izquierda',
    body: [
      'El `INNER JOIN` descarta lo que no tiene pareja. Pero a veces justamente lo que no tiene pareja es lo que interesa. El `LEFT JOIN` lo resuelve: **mantiene todas las filas de la tabla de la izquierda**, la que va justo después del `FROM`, tenga pareja o no.',
      'Cuando no hay pareja, las columnas de la tabla de la derecha vienen con **NULL** (vacío). Cuando la hay, el `LEFT JOIN` se comporta como el `INNER JOIN`.',
      'Mira el resultado: un producto pedido tres veces aparece **tres veces**, una por pedido. Un producto nunca pedido aparece **una vez**, con `pedido_id` vacío. Por eso el resultado puede tener más filas que la tabla de la izquierda.',
      '`LEFT JOIN` es la forma corta de `LEFT OUTER JOIN`. Úsalo cuando la pregunta suene como "todos los productos, incluso los que nadie pidió".',
    ],
    tip: 'Busca el Croissant y el Cookie de Chocolate en el resultado: son los dos productos que nadie pidió, y en ellos el `pedido_id` viene NULL.',
  },
  c2: {
    title: 'Encontrar a quien no tiene: LEFT JOIN + IS NULL',
    body: [
      'Si las filas sin pareja reciben NULL del lado derecho, basta **filtrar ese NULL** para quedarte solo con ellas: `WHERE p.id IS NULL`. Es la forma clásica de responder "¿qué productos nunca se pidieron?" o "¿qué clientes nunca compraron?".',
      'Prueba una columna de la tabla de la **derecha** que nunca esté vacía cuando hay pareja, normalmente la clave primaria (`p.id`). Si pruebas una columna de la izquierda, nunca es NULL y el resultado sale vacío. Y recuerda: es `IS NULL`, nunca `= NULL`.',
      'Para encontrar a quien no tiene **un tipo específico** de fila (por ejemplo, clientes sin ningún pedido cancelado), la condición de ese tipo va en el **ON**, con `AND`. Si se queda en el `WHERE`, el resultado cambia. En la próxima fase verás por qué.',
      'Hay otras formas, como `NOT IN` y `NOT EXISTS`, que dan el mismo resultado. El `LEFT JOIN ... IS NULL` es fácil de leer y funciona en cualquier base de datos.',
    ],
    tip: 'Cuidado con `WHERE id NOT IN (SELECT produto_id FROM pedidos)`: si la lista de adentro tiene un solo NULL, no vuelve ninguna fila. El `LEFT JOIN` no tiene esa trampa.',
  },
  c3: {
    title: 'RIGHT JOIN y FULL JOIN',
    body: [
      'El `RIGHT JOIN` es el espejo del `LEFT JOIN`: mantiene todas las filas de la tabla de la **derecha**. Escribir `A LEFT JOIN B` da el mismo resultado que escribir `B RIGHT JOIN A`. El ejemplo de al lado devuelve lo mismo que la primera consulta de la fase.',
      'En la práctica, casi todos usan solo `LEFT JOIN` y ponen primero la tabla principal, porque leemos de izquierda a derecha. Vas a encontrar `RIGHT JOIN` en consultas de otras personas, así que conviene saber leerlo.',
      'El `FULL JOIN` mantiene **los dos lados**: lo que solo existe a la izquierda, lo que solo existe a la derecha y las parejas. Sirve para comparar dos listas y ver qué falta en cada una.',
      'Atención a la versión: SQLite solo acepta `RIGHT JOIN` y `FULL JOIN` desde la versión 3.39, de 2022. PostgreSQL acepta los dos desde hace mucho.',
    ],
    tip: 'En otras bases de datos: MySQL acepta `RIGHT JOIN`, pero no tiene `FULL JOIN`. Allí el `FULL JOIN` se arma con un `LEFT JOIN` y un `RIGHT JOIN` unidos por `UNION`.',
  },
  q1: {
    question: '¿Cuántas filas ocupa el producto **Croissant**, que nadie pidió nunca, en el resultado de esta consulta?',
    opts: [
      ['Ninguna: sin pedido, no aparece', 'Eso sería el INNER JOIN. En el LEFT JOIN, todo producto de la tabla de la izquierda aparece al menos una vez.'],
      ['Una, con `pedido_id` vacío (NULL)', 'Eso. El LEFT JOIN mantiene el Croissant y completa con NULL las columnas que vendrían de `pedidos`.'],
      ['Una por cada pedido de la tabla, porque falta el WHERE', 'No: el `ON` ya une cada producto solo con sus pedidos. Sin pedido, queda una sola fila, con NULL.'],
    ],
  },
  q2: {
    question: 'Para encontrar los productos sin pedido, ¿qué columna va en lugar de `???` en la prueba `IS NULL`?',
    opts: [
      ['`pr.nome`, porque es el nombre que queremos mostrar', 'Esa columna viene de la tabla de la izquierda y nunca es NULL. El resultado saldría vacío.'],
      ['`pr.id`, la clave de los productos', 'También es de la izquierda, así que nunca es NULL. La prueba debe mirar el lado que puede quedar vacío.'],
      ['`p.id`, la clave de los pedidos', 'Eso. Cuando no hay pareja, todo lo que viene de `pedidos` queda NULL. La clave primaria es la opción más segura, porque nunca está vacía en una fila que tiene pareja.'],
    ],
  },
  q3: {
    question: 'Rubi cambió el orden de las tablas y mantuvo el `LEFT JOIN`. ¿Qué devuelve esta consulta?',
    opts: [
      ['Los productos que nunca se pidieron, como antes', 'No. El `LEFT JOIN` preserva la tabla de la izquierda, que ahora es `pedidos`. Cambió el lado preservado, cambió la pregunta.'],
      ['Nada: busca pedidos sin producto, y todo pedido tiene un producto', 'Eso. Ahora la izquierda es `pedidos`, y la prueba busca pedidos sin producto. Como todo pedido tiene producto, vuelve vacío. Para encontrar productos sin pedido, `produtos` debe quedar a la izquierda (o usa RIGHT JOIN).'],
      ['Un error, porque el `LEFT JOIN` exige `produtos` primero', 'No hay error. El orden de las tablas es libre, pero decide qué lado se preserva.'],
    ],
  },
  m1: {
    prompt: 'Rubi quería encontrar los productos nunca pedidos, pero esta consulta devolvió **cero filas**. ¿Por qué?',
    opts: [
      ['El `INNER JOIN` ya descartó los productos sin pedido antes del `WHERE`. Solo el `LEFT JOIN` los mantiene', 'Exacto. Con INNER JOIN no queda ninguna fila con `p.id` vacío para que el filtro la encuentre. Cámbialo a LEFT JOIN.'],
      ['El `IS NULL` no funciona junto con JOIN', 'Funciona. Solo que aquí no tiene qué encontrar, porque las filas sin pareja ya fueron eliminadas.'],
      ['Falta un `GROUP BY pr.nome`', 'El `GROUP BY` no es parte del problema. El resultado está vacío porque las filas sin pareja ni siquiera llegan al `WHERE`.'],
    ],
  },
  m2: {
    prompt: 'Ahora con `LEFT JOIN`, pero la consulta sigue devolviendo **cero filas**. ¿Qué está mal en el `WHERE`?',
    opts: [
      ['El `LEFT JOIN` no acepta `WHERE`', 'Lo acepta. El `WHERE` corre después de la unión y filtra normalmente.'],
      ['`= NULL` nunca es verdadero. Para probar si está vacío, lo correcto es `IS NULL`', 'Eso. NULL significa "sin valor" y no es igual a nada, ni siquiera a sí mismo. La consulta no da error, solo devuelve cero filas, y por eso este error es difícil de notar.'],
      ['Hay que escribir `== NULL`, con dos signos', 'En SQL la comparación usa un solo `=`, y aun así comparar con NULL nunca da verdadero. La prueba correcta es `IS NULL`.'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta que lista el **nombre de los productos que nunca se pidieron**.',
    explain: 'El LEFT JOIN mantiene todos los productos y el `WHERE p.id IS NULL` deja solo los que no encontraron pedido.',
    why: {
      'INNER JOIN': 'El INNER JOIN descarta justamente los productos sin pedido, que son los que queremos encontrar.',
      'IS NOT NULL': 'El `IS NOT NULL` deja a quienes **tienen** pedido, lo contrario de lo que se busca. Para encontrar a quien no tiene, la prueba es `IS NULL`.',
    },
  },
  s1: {
    prompt: 'Rubi quiere ver todo el menú con sus pedidos. Muestra el **nombre** de todos los productos y la **cantidad** de cada pedido. Un producto que nadie pidió debe aparecer, con la cantidad vacía.',
    hints: ['Quieres todos los productos, así que la tabla `produtos` debe ser la preservada: la de la izquierda.', 'Usa `LEFT JOIN pedidos p ON p.produto_id = pr.id` después de `FROM produtos pr`.', 'SELECT pr.nome, p.quantidade FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id;'],
  },
  s2: {
    prompt: 'Para reducir el menú, Rubi quiere saber qué productos **nunca se pidieron**. Muestra solo su **nombre**.',
    hints: ['Empieza con un LEFT JOIN de `produtos` a `pedidos`, uniendo `p.produto_id` con `pr.id`.', 'Quien no tiene pedido queda con la columna `p.id` vacía. Filtra eso en el WHERE.', 'SELECT pr.nome FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id WHERE p.id IS NULL;'],
  },
  s3: {
    prompt: 'Rubi quiere mandar un mensaje de agradecimiento a los clientes que **nunca tuvieron un pedido cancelado**. Muestra su **nombre**.',
    hints: ['Parte de `clientes` con LEFT JOIN a `pedidos`. La idea es encontrar a quien no tiene pedido cancelado.', "La condición `p.status = 'cancelado'` es parte de la unión: ponla en el ON, con AND, junto a la unión por `cliente_id`.", "SELECT c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'cancelado' WHERE p.id IS NULL;"],
  },
  s4: {
    prompt: 'Rehaz la búsqueda de productos sin pedido, ahora mostrando **nombre** y **categoría**, pero partiendo de la tabla `pedidos` y usando **RIGHT JOIN** para preservar los productos.',
    hints: ['Escribe `FROM pedidos p RIGHT JOIN produtos pr ON ...`: ahora la tabla preservada es la de la derecha.', 'La prueba de vacío sigue mirando `p.id`, la clave de `pedidos`.', 'SELECT pr.nome, pr.categoria FROM pedidos p RIGHT JOIN produtos pr ON p.produto_id = pr.id WHERE p.id IS NULL;'],
  },
  recap: [
    'El `INNER JOIN` descarta lo que no tiene pareja. El `LEFT JOIN` mantiene todas las filas de la tabla de la izquierda y llena con NULL el lado que no encontró pareja.',
    'Para encontrar "quién no tiene", usa `LEFT JOIN ... WHERE tabla_derecha.id IS NULL`. Prueba la clave de la tabla de la derecha, nunca una columna de la izquierda.',
    'Es `IS NULL`, nunca `= NULL`. Y si usas `INNER JOIN` por error, el resultado sale vacío.',
    'El orden de las tablas decide qué lado se preserva. `A LEFT JOIN B` equivale a `B RIGHT JOIN A`.',
    '`RIGHT JOIN` y `FULL JOIN` solo existen en SQLite desde la 3.39. En MySQL no hay `FULL JOIN`.',
  ],
};

export const lesson: LocalizedLesson = { number: 14, pt: build(pt), en: build(en), es: build(es) };
