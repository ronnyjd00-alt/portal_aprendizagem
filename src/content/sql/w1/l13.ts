import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 13: INNER JOIN, ON x WHERE, apelidos de tabela.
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
  'https://www.postgresql.org/docs/current/tutorial-join.html',
  'https://www.postgresql.org/docs/current/queries-table-expressions.html',
];

const opts = (o: Opt[], correct: number) =>
  o.map(([text, why], i) => (i === correct ? { text, why, correct: true } : { text, why }));

const JOIN_CLIENTES = 'SELECT c.nome, p.data FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id;';

function build(t: T): Lesson {
  return {
    id: 'sql-w1-p13',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC_URLS.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body,
        example: 'SELECT id, cliente_id, produto_id, quantidade FROM pedidos LIMIT 5;',
        tip: t.c1.tip,
      },
      { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.opts, 1) },
      {
        kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body,
        syntax: 'SELECT a.coluna, b.coluna\nFROM tabela_a a\nINNER JOIN tabela_b b ON b.id = a.b_id;',
        example: 'SELECT c.nome, p.data, p.quantidade FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id;',
        tip: t.c2.tip,
      },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: 'SELECT id, nome FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id;', options: opts(t.m1.opts, 0) },
      { kind: 'choice', id: 'q3', question: t.q3.question, code: 'SELECT c.nome, p.data FROM pedidos p INNER JOIN clientes c ON c.id = p.id;', options: opts(t.q3.opts, 2) },
      {
        kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body,
        syntax: 'FROM a\nINNER JOIN b ON ...\nINNER JOIN c ON ...\nWHERE filtro;',
        example: "SELECT c.nome AS cliente, pr.nome AS produto, p.quantidade FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id INNER JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue';",
        tip: t.c3.tip,
      },
      { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: 'SELECT c.nome, p.id FROM clientes c JOIN pedidos p;', options: opts(t.m2.opts, 1) },
      {
        kind: 'choice', id: 'q2', question: t.q2.question,
        code: "SELECT c.nome, p.quantidade\nFROM pedidos p\nINNER JOIN clientes c ON c.id = p.cliente_id\nWHERE p.status = 'entregue';",
        options: opts(t.q2.opts, 0),
      },
      {
        kind: 'build', id: 'b1', prompt: t.b1.prompt,
        answer: ['SELECT', 'c.nome', ',', 'p.data', 'FROM', 'pedidos', 'p', 'INNER JOIN', 'clientes', 'c', 'ON', 'c.id', '=', 'p.cliente_id', ';'],
        distractors: ['WHERE', 'p.id'],
        distractorWhy: t.b1.why,
        explain: t.b1.explain,
      },
      { kind: 'sql', id: 's1', prompt: t.s1.prompt, solution: JOIN_CLIENTES, hints: t.s1.hints },
      {
        kind: 'sql', id: 's2', prompt: t.s2.prompt,
        solution: "SELECT pr.nome, p.quantidade FROM pedidos p INNER JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue';",
        hints: t.s2.hints,
      },
      {
        kind: 'sql', id: 's3', prompt: t.s3.prompt,
        solution: "SELECT c.nome AS cliente, pr.nome AS produto, p.quantidade FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id INNER JOIN produtos pr ON pr.id = p.produto_id WHERE c.cidade = 'Recife';",
        hints: t.s3.hints,
      },
      {
        kind: 'sql', id: 's4', prompt: t.s4.prompt, ordered: true,
        solution: 'SELECT p.id, pr.nome, pr.preco * p.quantidade AS valor FROM pedidos p INNER JOIN produtos pr ON pr.id = p.produto_id WHERE pr.preco * p.quantidade > 25 ORDER BY valor DESC, p.id;',
        hints: t.s4.hints,
      },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt: T = {
  title: 'Juntando as Fichas',
  subtitle: 'INNER JOIN: ligar tabelas pelo ON',
  objectives: [
    'Explicar por que os dados ficam em tabelas separadas e como uma chave liga uma tabela à outra',
    'Escrever um INNER JOIN com ON e dar apelidos curtos às tabelas',
    'Qualificar colunas (`c.nome`) para evitar o erro de coluna ambígua',
    'Diferenciar a condição de ligação (ON) do filtro (WHERE) e juntar três tabelas',
  ],
  src: ['SQLite: SELECT (junções)', 'PostgreSQL: Tutorial, junções entre tabelas', 'PostgreSQL: Tabelas juntadas (JOIN)'],
  fox: 'Oi, aqui é a Rubi. Os dados do meu café moram em fichas separadas: uma de clientes, uma de produtos e uma de pedidos. Hoje vamos juntar tudo para eu descobrir quem comprou o quê.',
  c1: {
    title: 'Por que existem várias tabelas',
    body: [
      'A tabela `pedidos` não guarda o nome de quem comprou nem o nome do produto. Ela guarda só **números**: `cliente_id` e `produto_id`. Cada número aponta para o `id` de uma linha em `clientes` ou em `produtos`.',
      'O `id` que identifica uma linha é a **chave primária**. O número que aponta para a chave de outra tabela é a **chave estrangeira**. É essa ligação que permite juntar as fichas.',
      'Por que não escrever o nome da Ana em todo pedido dela? Porque, se ela mudar de nome ou de cidade, você corrigiria em vários lugares e poderia esquecer algum. Com tabelas separadas, cada fato mora em **um lugar só**.',
      'O preço desse cuidado: para ver o nome da Ana ao lado do pedido, é preciso **juntar** as tabelas. Isso se chama **JOIN**.',
    ],
    tip: 'Execute e olhe os números: o pedido 1 tem `cliente_id` 1, que é a Ana. Você acabou de fazer, de cabeça, o que o JOIN faz sozinho.',
  },
  c2: {
    title: 'INNER JOIN: juntar o que combina',
    body: [
      'O `INNER JOIN` pega cada linha da primeira tabela e procura, na segunda, as linhas que satisfazem a condição do `ON`. Cada par encontrado vira **uma linha** do resultado, com as colunas das duas tabelas.',
      'Quem **não tem par some**: um cliente sem pedidos não aparece, e um pedido sem cliente também não. O `INNER` pode ser omitido: `JOIN` sozinho significa `INNER JOIN`.',
      'Dê **apelidos** curtos às tabelas: `FROM pedidos p` e `INNER JOIN clientes c`. E escreva o apelido antes de cada coluna (`c.nome`, `p.data`). Isso mostra de onde vem cada coluna e é **obrigatório** quando as duas tabelas têm uma coluna com o mesmo nome, como `id` e `nome`.',
      'Depois de dar o apelido, use sempre o apelido. Misturar o apelido com o nome original da tabela funciona em alguns bancos e dá erro em outros.',
    ],
    tip: 'Em outros bancos: o `AS` entre a tabela e o apelido (`pedidos AS p`) também vale na maioria deles. O Oracle é a exceção: não aceita `AS` para apelido de tabela.',
  },
  c3: {
    title: 'ON × WHERE, três tabelas e a forma antiga',
    body: [
      'O `ON` diz **como** as tabelas se ligam. O `WHERE` diz **quais linhas do resultado** você quer. No `INNER JOIN`, mover um filtro entre o `ON` e o `WHERE` dá o mesmo resultado, mas a regra de ouro é: **ligação no ON, filtro no WHERE**. Fica mais fácil de ler e, na próxima fase, você vai ver que no `LEFT JOIN` essa escolha muda tudo.',
      'Para juntar três tabelas, encadeie os JOINs. Cada `JOIN` traz o seu próprio `ON`: aqui, `pedidos` liga com `clientes` e também com `produtos`. A tabela do meio, `pedidos`, é a que **liga** as outras duas.',
      'Se as duas tabelas tiverem a coluna de ligação com o mesmo nome, existe o atalho `USING (coluna)`. Aqui os nomes são diferentes (`id` contra `cliente_id`), então usamos `ON`.',
      'Existe ainda a forma antiga: `FROM pedidos p, clientes c WHERE c.id = p.cliente_id`. Ela funciona, mas se você esquecer a condição o banco combina **cada linha com cada linha** (o produto cartesiano). Com `JOIN ... ON`, esquecer a ligação fica muito mais difícil.',
    ],
    tip: 'Dá para ler o `ON` em voz alta: "o id do cliente é igual ao cliente_id do pedido". Se a frase não faz sentido, a ligação está errada.',
  },
  q1: {
    question: 'A Rubi junta `clientes` com `pedidos` usando INNER JOIN. O que acontece com um cliente que nunca fez pedido?',
    opts: [
      ['Aparece no resultado, com as colunas do pedido vazias', 'Esse é o comportamento do LEFT JOIN, que você vai ver na próxima fase. No INNER JOIN, quem não tem par fica de fora.'],
      ['Não aparece: o INNER JOIN só devolve linhas que têm par nas duas tabelas', 'Isso mesmo. Por isso o INNER JOIN serve para "tudo o que tem os dois lados", e não para achar quem ficou de fora.'],
      ['O banco devolve um erro avisando que falta um pedido', 'Não há erro. Sem par, a linha simplesmente não entra no resultado.'],
    ],
  },
  q2: {
    question: 'Nesta consulta, o filtro está no `WHERE`. Se a Rubi mover `p.status = \'entregue\'` para dentro do `ON` (com `AND`), o resultado muda?',
    opts: [
      ['Não: num INNER JOIN, as mesmas linhas aparecem. Mas o filtro fica mais claro no WHERE', 'Certo. No INNER JOIN as duas formas dão o mesmo resultado. A convenção (ligação no ON, filtro no WHERE) facilita a leitura e evita surpresas no LEFT JOIN.'],
      ['Sim: o banco devolve um erro de sintaxe', 'Não é erro. Qualquer condição é permitida no ON, não só a de ligação.'],
      ['Sim: aparecem também os clientes sem pedido entregue', 'Isso só acontece no LEFT JOIN. No INNER JOIN, quem não tem par some, esteja o filtro onde estiver.'],
    ],
  },
  q3: {
    question: 'Esta consulta roda sem erro, mas mostra o cliente errado em quase todo pedido. Qual é o problema?',
    opts: [
      ['O apelido `p` deveria ser escrito depois do JOIN', 'O apelido está certo. O problema está no que vem depois do `ON`.'],
      ['Falta o `WHERE`, porque sem ele o JOIN não filtra', 'O JOIN não precisa de WHERE. A ligação é feita pelo `ON`, e é ela que está errada.'],
      ['O `ON` liga o `id` do pedido ao `id` do cliente. O certo é ligar `p.cliente_id` a `c.id`', 'Isso. O pedido 7 foi ligado ao cliente 7 só porque os números coincidem. Sempre ligue a chave estrangeira (`cliente_id`) à chave primária (`id`) da outra tabela.'],
    ],
  },
  m1: {
    prompt: 'A Rubi rodou esta consulta e o banco respondeu "ambiguous column name: id". O que aconteceu?',
    opts: [
      ['As duas tabelas têm uma coluna `id`, e o banco não sabe de qual falar. Falta escrever `p.id` ou `c.id`', 'Exato. Quando o nome existe nas duas tabelas, é preciso dizer de qual. Aqui `nome` só existe em `clientes`, então passa, mas é boa prática qualificar tudo.'],
      ['INNER JOIN não pode ser usado com apelidos de tabela', 'Pode, e é o costume. O erro vem de outro lugar: uma coluna com nome repetido nas duas tabelas.'],
      ['A coluna `nome` não existe em nenhuma das duas tabelas', 'Ela existe em `clientes`. O erro aponta para `id`, que existe nas duas.'],
    ],
  },
  m2: {
    prompt: 'A Rubi esperava 20 linhas, uma por pedido, mas esta consulta devolveu 200. Por quê?',
    opts: [
      ['Falta o `DISTINCT`, que tira as linhas repetidas', 'O `DISTINCT` esconderia o sintoma, mas não corrige a causa: a ligação entre as tabelas nunca foi escrita.'],
      ['Faltou o `ON`: sem condição, cada cliente se combina com cada pedido (10 × 20 = 200)', 'Isso. Sem `ON`, o banco gera todas as combinações, o produto cartesiano. Sinal clássico: o número de linhas é o produto do tamanho das duas tabelas.'],
      ['O JOIN só funciona quando o apelido da tabela tem duas letras', 'O tamanho do apelido não importa. O que falta é a condição de ligação.'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta: o nome do cliente e a data de cada pedido, ligando o pedido ao cliente pelo `cliente_id`.',
    explain: 'Colunas qualificadas pelo apelido, o INNER JOIN com a tabela nova e o ON ligando a chave estrangeira `p.cliente_id` à chave primária `c.id`.',
    why: {
      WHERE: 'O WHERE filtra linhas depois de juntar. A ligação entre as tabelas precisa vir logo depois do JOIN, no ON.',
      'p.id': 'O `p.id` é o número do pedido. A coluna que aponta para o cliente é `p.cliente_id`.',
    },
  },
  s1: {
    prompt: 'A Rubi quer um caderno de vendas. Mostre o **nome** do cliente e a **data** de cada pedido.',
    hints: ['O nome está em `clientes` e a data está em `pedidos`: você precisa das duas tabelas.', 'Junte `pedidos p` com `clientes c`, ligando `c.id` a `p.cliente_id`.', 'SELECT c.nome, p.data FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id;'],
  },
  s2: {
    prompt: 'A Rubi vai repor o estoque. Mostre o **nome do produto** e a **quantidade** de cada pedido com status `entregue`.',
    hints: ['O nome do produto está em `produtos`, e a quantidade e o status estão em `pedidos`.', 'A ligação aqui é entre `pr.id` e `p.produto_id`. O filtro de status vai no WHERE.', "SELECT pr.nome, p.quantidade FROM pedidos p INNER JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue';"],
  },
  s3: {
    prompt: 'A Rubi quer mandar um brinde para os clientes de **Recife**. Mostre o nome do cliente (coluna **cliente**), o nome do produto (coluna **produto**) e a **quantidade** de cada pedido deles.',
    hints: ['Você precisa de três tabelas: `pedidos` liga `clientes` e `produtos`.', 'Use dois JOINs, cada um com o seu ON: um por `cliente_id` e outro por `produto_id`. A cidade é filtrada no WHERE.', "SELECT c.nome AS cliente, pr.nome AS produto, p.quantidade FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id INNER JOIN produtos pr ON pr.id = p.produto_id WHERE c.cidade = 'Recife';"],
  },
  s4: {
    prompt: 'A Rubi quer ver os **pedidos grandes**: aqueles em que preço do produto vezes a quantidade passa de 25. Mostre o **id** do pedido, o **nome** do produto e o **valor** (preço vezes quantidade). Ordene do maior valor para o menor e, em caso de empate, pelo id do pedido.',
    hints: ['O preço está em `produtos` e a quantidade em `pedidos`: junte as duas e multiplique `pr.preco * p.quantidade`.', 'No WHERE, repita a conta (`pr.preco * p.quantidade > 25`). No ORDER BY, use o apelido `valor DESC` e depois `p.id`.', 'SELECT p.id, pr.nome, pr.preco * p.quantidade AS valor FROM pedidos p INNER JOIN produtos pr ON pr.id = p.produto_id WHERE pr.preco * p.quantidade > 25 ORDER BY valor DESC, p.id;'],
  },
  recap: [
    'Os dados ficam em tabelas separadas e se ligam por chaves: a chave estrangeira (`cliente_id`) aponta para a chave primária (`id`) da outra tabela.',
    '`INNER JOIN ... ON` devolve só os pares que combinam. Quem não tem par fica de fora.',
    'Use apelidos curtos e escreva `apelido.coluna`: é obrigatório quando a coluna existe nas duas tabelas.',
    'Ligação no `ON`, filtro no `WHERE`. Sem `ON`, o banco combina tudo com tudo e você recebe linhas demais.',
    'Para três tabelas, encadeie os JOINs, cada um com seu `ON`. A tabela de ligação (`pedidos`) fica no meio.',
  ],
};

const en: T = {
  title: 'Joining the Cards',
  subtitle: 'INNER JOIN: linking tables with ON',
  objectives: [
    'Explain why data is kept in separate tables and how a key links one table to another',
    'Write an INNER JOIN with ON and give short aliases to tables',
    'Qualify columns (`c.nome`) to avoid the ambiguous column error',
    'Tell the linking condition (ON) from the filter (WHERE) and join three tables',
  ],
  src: ['SQLite: SELECT (joins)', 'PostgreSQL: Tutorial, joins between tables', 'PostgreSQL: Joined tables (JOIN)'],
  fox: "Hi, I am Rubi. The data of my café lives on separate cards: one for customers, one for products and one for orders. Today we will put them together so I can find out who bought what.",
  c1: {
    title: 'Why there are several tables',
    body: [
      'The `pedidos` table (`orders`) does not store the name of the buyer or the name of the product. It stores only **numbers**: `cliente_id` and `produto_id`. Each number points to the `id` of a row in `clientes` or in `produtos`.',
      'The `id` that identifies a row is the **primary key**. The number that points to the key of another table is the **foreign key**. This link is what lets us join the cards.',
      'Why not write Ana\'s name on each of her orders? Because if she changes her name or her city, you would fix it in many places and might miss one. With separate tables, each fact lives in **one place only**.',
      'The price of this care: to see Ana\'s name next to an order, you have to **join** the tables. This is called a **JOIN**.',
    ],
    tip: 'Run it and look at the numbers: order 1 has `cliente_id` 1, which is Ana. You just did in your head what JOIN does by itself.',
  },
  c2: {
    title: 'INNER JOIN: join what matches',
    body: [
      '`INNER JOIN` takes each row of the first table and looks in the second table for the rows that satisfy the `ON` condition. Each pair found becomes **one row** in the result, with the columns of both tables.',
      'Rows **without a match disappear**: a customer with no orders does not show up, and an order with no customer does not either. `INNER` can be left out: a plain `JOIN` means `INNER JOIN`.',
      'Give the tables short **aliases**: `FROM pedidos p` and `INNER JOIN clientes c`. And write the alias before each column (`c.nome`, `p.data`). This shows where each column comes from and it is **required** when both tables have a column with the same name, like `id` and `nome`.',
      'Once you give an alias, always use the alias. Mixing the alias with the original table name works in some databases and fails in others.',
    ],
    tip: 'In other databases: `AS` between the table and its alias (`pedidos AS p`) is also accepted in most of them. Oracle is the exception: it does not accept `AS` for table aliases.',
  },
  c3: {
    title: 'ON vs WHERE, three tables and the old way',
    body: [
      '`ON` says **how** the tables are linked. `WHERE` says **which rows of the result** you want. In an `INNER JOIN`, moving a filter between `ON` and `WHERE` gives the same result, but the golden rule is: **link in ON, filter in WHERE**. It is easier to read and, in the next lesson, you will see that in a `LEFT JOIN` this choice changes everything.',
      'To join three tables, chain the JOINs. Each `JOIN` brings its own `ON`: here `pedidos` links to `clientes` and also to `produtos`. The middle table, `pedidos`, is the one that **links** the other two.',
      'If both tables have the linking column with the same name, there is a shortcut: `USING (coluna)`. Here the names are different (`id` versus `cliente_id`), so we use `ON`.',
      'There is also the old way: `FROM pedidos p, clientes c WHERE c.id = p.cliente_id`. It works, but if you forget the condition the database combines **every row with every row** (the Cartesian product). With `JOIN ... ON`, forgetting the link is much harder.',
    ],
    tip: 'You can read the `ON` out loud: "the customer id equals the customer_id of the order". If the sentence makes no sense, the link is wrong.',
  },
  q1: {
    question: 'Rubi joins `clientes` with `pedidos` using INNER JOIN. What happens to a customer who never placed an order?',
    opts: [
      ['It appears in the result, with the order columns empty', 'That is how LEFT JOIN behaves, which you will see in the next lesson. In an INNER JOIN, rows without a match are left out.'],
      ['It does not appear: INNER JOIN returns only rows that have a match in both tables', 'Exactly. That is why INNER JOIN is for "everything that has both sides", not for finding who was left out.'],
      ['The database returns an error saying an order is missing', 'There is no error. Without a match, the row simply does not enter the result.'],
    ],
  },
  q2: {
    question: 'In this query the filter is in the `WHERE`. If Rubi moves `p.status = \'entregue\'` into the `ON` (with `AND`), does the result change?',
    opts: [
      ['No: in an INNER JOIN the same rows appear. But the filter is clearer in the WHERE', 'Right. In an INNER JOIN both ways give the same result. The convention (link in ON, filter in WHERE) makes reading easier and avoids surprises in LEFT JOIN.'],
      ['Yes: the database returns a syntax error', 'It is not an error. Any condition is allowed in ON, not only the linking one.'],
      ['Yes: customers without a delivered order also appear', 'That only happens in a LEFT JOIN. In an INNER JOIN, rows without a match disappear wherever the filter is.'],
    ],
  },
  q3: {
    question: 'This query runs without errors, but it shows the wrong customer on almost every order. What is the problem?',
    opts: [
      ['The alias `p` should be written after the JOIN', 'The alias is fine. The problem is in what comes after `ON`.'],
      ['The `WHERE` is missing, because without it the JOIN does not filter', 'A JOIN does not need a WHERE. The link is made by `ON`, and that is what is wrong.'],
      ['The `ON` links the `id` of the order to the `id` of the customer. It should link `p.cliente_id` to `c.id`', 'Yes. Order 7 was linked to customer 7 only because the numbers happen to match. Always link the foreign key (`cliente_id`) to the primary key (`id`) of the other table.'],
    ],
  },
  m1: {
    prompt: 'Rubi ran this query and the database answered "ambiguous column name: id". What happened?',
    opts: [
      ['Both tables have an `id` column, and the database does not know which one you mean. You need to write `p.id` or `c.id`', 'Exactly. When a name exists in both tables, you must say which one. Here `nome` exists only in `clientes`, so it passes, but it is good practice to qualify everything.'],
      ['INNER JOIN cannot be used with table aliases', 'It can, and it is the usual way. The error comes from somewhere else: a column name repeated in both tables.'],
      ['The column `nome` does not exist in either table', 'It exists in `clientes`. The error points to `id`, which exists in both.'],
    ],
  },
  m2: {
    prompt: 'Rubi expected 20 rows, one per order, but this query returned 200. Why?',
    opts: [
      ['`DISTINCT` is missing, which removes repeated rows', '`DISTINCT` would hide the symptom, but it does not fix the cause: the link between the tables was never written.'],
      ['The `ON` is missing: with no condition, each customer is combined with each order (10 × 20 = 200)', 'Yes. Without `ON`, the database builds every combination, the Cartesian product. Classic sign: the number of rows is the product of the sizes of both tables.'],
      ['JOIN only works when the table alias has two letters', 'The length of the alias does not matter. What is missing is the linking condition.'],
    ],
  },
  b1: {
    prompt: 'Build the query: the customer name and the date of each order, linking the order to the customer through `cliente_id`.',
    explain: 'Columns qualified by alias, the INNER JOIN with the new table, and the ON linking the foreign key `p.cliente_id` to the primary key `c.id`.',
    why: {
      WHERE: 'WHERE filters rows after joining. The link between the tables must come right after the JOIN, in the ON.',
      'p.id': '`p.id` is the order number. The column that points to the customer is `p.customer_id`.',
    },
  },
  s1: {
    prompt: 'Rubi wants a sales notebook. Show the customer **name** and the **date** of each order.',
    hints: ['The name is in `clientes` and the date is in `pedidos`: you need both tables.', 'Join `pedidos p` with `clientes c`, linking `c.id` to `p.cliente_id`.', 'SELECT c.nome, p.data FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id;'],
  },
  s2: {
    prompt: 'Rubi is going to restock. Show the **product name** and the **quantity** of each order with status `entregue`.',
    hints: ['The product name is in `produtos`, and the quantity and status are in `pedidos`.', 'Here the link is between `pr.id` and `p.produto_id`. The status filter goes in the WHERE.', "SELECT pr.nome, p.quantidade FROM pedidos p INNER JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue';"],
  },
  s3: {
    prompt: 'Rubi wants to send a gift to the customers from **Recife**. Show the customer name (column **cliente**), the product name (column **produto**) and the **quantity** of each of their orders.',
    hints: ['You need three tables: `pedidos` links `clientes` and `produtos`.', 'Use two JOINs, each with its own ON: one through `cliente_id` and another through `produto_id`. The city is filtered in the WHERE.', "SELECT c.nome AS cliente, pr.nome AS produto, p.quantidade FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id INNER JOIN produtos pr ON pr.id = p.produto_id WHERE c.cidade = 'Recife';"],
  },
  s4: {
    prompt: 'Rubi wants to see the **big orders**: those where product price times quantity is above 25. Show the order **id**, the product **name** and the **valor** (price times quantity). Sort from the largest value to the smallest and, on a tie, by order id.',
    hints: ['The price is in `produtos` and the quantity is in `pedidos`: join them and multiply `pr.preco * p.quantidade`.', 'In the WHERE, repeat the calculation (`pr.preco * p.quantidade > 25`). In ORDER BY, use the alias `valor DESC` and then `p.id`.', 'SELECT p.id, pr.nome, pr.preco * p.quantidade AS valor FROM pedidos p INNER JOIN produtos pr ON pr.id = p.produto_id WHERE pr.preco * p.quantidade > 25 ORDER BY valor DESC, p.id;'],
  },
  recap: [
    'Data lives in separate tables linked by keys: the foreign key (`cliente_id`) points to the primary key (`id`) of the other table.',
    '`INNER JOIN ... ON` returns only the pairs that match. Rows without a match are left out.',
    'Use short aliases and write `alias.column`: it is required when the column exists in both tables.',
    'Link in `ON`, filter in `WHERE`. Without `ON`, the database combines everything with everything and you get too many rows.',
    'For three tables, chain the JOINs, each with its own `ON`. The linking table (`pedidos`) sits in the middle.',
  ],
};

const es: T = {
  title: 'Uniendo las Fichas',
  subtitle: 'INNER JOIN: unir tablas con ON',
  objectives: [
    'Explicar por qué los datos están en tablas separadas y cómo una clave une una tabla con otra',
    'Escribir un INNER JOIN con ON y ponerles alias cortos a las tablas',
    'Calificar las columnas (`c.nome`) para evitar el error de columna ambigua',
    'Distinguir la condición de unión (ON) del filtro (WHERE) y unir tres tablas',
  ],
  src: ['SQLite: SELECT (uniones)', 'PostgreSQL: Tutorial, uniones entre tablas', 'PostgreSQL: Tablas unidas (JOIN)'],
  fox: 'Hola, soy Rubi. Los datos de mi café viven en fichas separadas: una de clientes, una de productos y una de pedidos. Hoy vamos a unirlas para que yo descubra quién compró qué.',
  c1: {
    title: 'Por qué hay varias tablas',
    body: [
      'La tabla `pedidos` no guarda el nombre de quien compró ni el nombre del producto. Guarda solo **números**: `cliente_id` y `produto_id`. Cada número apunta al `id` de una fila de `clientes` o de `produtos`.',
      'El `id` que identifica una fila es la **clave primaria**. El número que apunta a la clave de otra tabla es la **clave foránea**. Esa unión es lo que permite juntar las fichas.',
      '¿Por qué no escribir el nombre de Ana en cada uno de sus pedidos? Porque, si ella cambia de nombre o de ciudad, tendrías que corregirlo en muchos lugares y podrías olvidar alguno. Con tablas separadas, cada dato vive en **un solo lugar**.',
      'El precio de este cuidado: para ver el nombre de Ana junto al pedido, hay que **unir** las tablas. Eso se llama **JOIN**.',
    ],
    tip: 'Ejecuta y mira los números: el pedido 1 tiene `cliente_id` 1, que es Ana. Acabas de hacer de memoria lo que el JOIN hace solo.',
  },
  c2: {
    title: 'INNER JOIN: unir lo que coincide',
    body: [
      'El `INNER JOIN` toma cada fila de la primera tabla y busca, en la segunda, las filas que cumplen la condición del `ON`. Cada par encontrado se vuelve **una fila** del resultado, con las columnas de las dos tablas.',
      'Lo que **no tiene pareja desaparece**: un cliente sin pedidos no aparece, y un pedido sin cliente tampoco. El `INNER` se puede omitir: `JOIN` solo significa `INNER JOIN`.',
      'Ponles **alias** cortos a las tablas: `FROM pedidos p` e `INNER JOIN clientes c`. Y escribe el alias antes de cada columna (`c.nome`, `p.data`). Eso muestra de dónde viene cada columna y es **obligatorio** cuando las dos tablas tienen una columna con el mismo nombre, como `id` y `nome`.',
      'Después de poner el alias, usa siempre el alias. Mezclar el alias con el nombre original de la tabla funciona en algunas bases de datos y da error en otras.',
    ],
    tip: 'En otras bases de datos: el `AS` entre la tabla y el alias (`pedidos AS p`) también vale en la mayoría. Oracle es la excepción: no acepta `AS` para alias de tabla.',
  },
  c3: {
    title: 'ON × WHERE, tres tablas y la forma antigua',
    body: [
      'El `ON` dice **cómo** se unen las tablas. El `WHERE` dice **qué filas del resultado** quieres. En el `INNER JOIN`, mover un filtro entre el `ON` y el `WHERE` da el mismo resultado, pero la regla de oro es: **unión en el ON, filtro en el WHERE**. Se lee mejor y, en la próxima fase, verás que en el `LEFT JOIN` esa elección lo cambia todo.',
      'Para unir tres tablas, encadena los JOIN. Cada `JOIN` trae su propio `ON`: aquí `pedidos` se une con `clientes` y también con `produtos`. La tabla del medio, `pedidos`, es la que **conecta** las otras dos.',
      'Si las dos tablas tienen la columna de unión con el mismo nombre, existe el atajo `USING (coluna)`. Aquí los nombres son distintos (`id` contra `cliente_id`), así que usamos `ON`.',
      'También existe la forma antigua: `FROM pedidos p, clientes c WHERE c.id = p.cliente_id`. Funciona, pero si olvidas la condición la base combina **cada fila con cada fila** (el producto cartesiano). Con `JOIN ... ON`, olvidar la unión es mucho más difícil.',
    ],
    tip: 'Puedes leer el `ON` en voz alta: "el id del cliente es igual al cliente_id del pedido". Si la frase no tiene sentido, la unión está mal.',
  },
  q1: {
    question: 'Rubi une `clientes` con `pedidos` usando INNER JOIN. ¿Qué pasa con un cliente que nunca hizo un pedido?',
    opts: [
      ['Aparece en el resultado, con las columnas del pedido vacías', 'Ese es el comportamiento del LEFT JOIN, que verás en la próxima fase. En el INNER JOIN, quien no tiene pareja queda afuera.'],
      ['No aparece: el INNER JOIN solo devuelve filas que tienen pareja en las dos tablas', 'Eso es. Por eso el INNER JOIN sirve para "todo lo que tiene los dos lados", y no para encontrar a quien quedó afuera.'],
      ['La base devuelve un error avisando que falta un pedido', 'No hay error. Sin pareja, la fila simplemente no entra en el resultado.'],
    ],
  },
  q2: {
    question: 'En esta consulta el filtro está en el `WHERE`. Si Rubi mueve `p.status = \'entregue\'` al `ON` (con `AND`), ¿cambia el resultado?',
    opts: [
      ['No: en un INNER JOIN aparecen las mismas filas. Pero el filtro queda más claro en el WHERE', 'Correcto. En el INNER JOIN las dos formas dan el mismo resultado. La convención (unión en el ON, filtro en el WHERE) facilita la lectura y evita sorpresas en el LEFT JOIN.'],
      ['Sí: la base devuelve un error de sintaxis', 'No es un error. Cualquier condición se permite en el ON, no solo la de unión.'],
      ['Sí: aparecen también los clientes sin pedido entregado', 'Eso solo pasa en el LEFT JOIN. En el INNER JOIN, quien no tiene pareja desaparece, esté donde esté el filtro.'],
    ],
  },
  q3: {
    question: 'Esta consulta corre sin errores, pero muestra el cliente equivocado en casi todos los pedidos. ¿Cuál es el problema?',
    opts: [
      ['El alias `p` debería escribirse después del JOIN', 'El alias está bien. El problema está en lo que viene después del `ON`.'],
      ['Falta el `WHERE`, porque sin él el JOIN no filtra', 'El JOIN no necesita WHERE. La unión se hace con el `ON`, y es la que está mal.'],
      ['El `ON` une el `id` del pedido con el `id` del cliente. Lo correcto es unir `p.cliente_id` con `c.id`', 'Eso. El pedido 7 se unió al cliente 7 solo porque los números coinciden. Siempre une la clave foránea (`cliente_id`) con la clave primaria (`id`) de la otra tabla.'],
    ],
  },
  m1: {
    prompt: 'Rubi ejecutó esta consulta y la base respondió "ambiguous column name: id". ¿Qué pasó?',
    opts: [
      ['Las dos tablas tienen una columna `id`, y la base no sabe de cuál hablas. Falta escribir `p.id` o `c.id`', 'Exacto. Cuando el nombre existe en las dos tablas, hay que decir de cuál. Aquí `nome` solo existe en `clientes`, así que pasa, pero es buena práctica calificar todo.'],
      ['INNER JOIN no se puede usar con alias de tabla', 'Se puede, y es lo habitual. El error viene de otro lado: un nombre de columna repetido en las dos tablas.'],
      ['La columna `nome` no existe en ninguna de las dos tablas', 'Existe en `clientes`. El error señala `id`, que existe en las dos.'],
    ],
  },
  m2: {
    prompt: 'Rubi esperaba 20 filas, una por pedido, pero esta consulta devolvió 200. ¿Por qué?',
    opts: [
      ['Falta el `DISTINCT`, que quita las filas repetidas', 'El `DISTINCT` escondería el síntoma, pero no corrige la causa: la unión entre las tablas nunca se escribió.'],
      ['Faltó el `ON`: sin condición, cada cliente se combina con cada pedido (10 × 20 = 200)', 'Eso. Sin `ON`, la base genera todas las combinaciones, el producto cartesiano. Señal clásica: el número de filas es el producto del tamaño de las dos tablas.'],
      ['El JOIN solo funciona cuando el alias de la tabla tiene dos letras', 'El largo del alias no importa. Lo que falta es la condición de unión.'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta: el nombre del cliente y la fecha de cada pedido, uniendo el pedido con el cliente por el `cliente_id`.',
    explain: 'Columnas calificadas con el alias, el INNER JOIN con la tabla nueva y el ON uniendo la clave foránea `p.cliente_id` con la clave primaria `c.id`.',
    why: {
      WHERE: 'El WHERE filtra filas después de unir. La unión entre las tablas debe ir justo después del JOIN, en el ON.',
      'p.id': '`p.id` es el número del pedido. La columna que apunta al cliente es `p.cliente_id`.',
    },
  },
  s1: {
    prompt: 'Rubi quiere un cuaderno de ventas. Muestra el **nombre** del cliente y la **fecha** de cada pedido.',
    hints: ['El nombre está en `clientes` y la fecha está en `pedidos`: necesitas las dos tablas.', 'Une `pedidos p` con `clientes c`, relacionando `c.id` con `p.cliente_id`.', 'SELECT c.nome, p.data FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id;'],
  },
  s2: {
    prompt: 'Rubi va a reponer existencias. Muestra el **nombre del producto** y la **cantidad** de cada pedido con estado `entregue`.',
    hints: ['El nombre del producto está en `produtos`, y la cantidad y el estado están en `pedidos`.', 'Aquí la unión es entre `pr.id` y `p.produto_id`. El filtro de estado va en el WHERE.', "SELECT pr.nome, p.quantidade FROM pedidos p INNER JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue';"],
  },
  s3: {
    prompt: 'Rubi quiere mandar un obsequio a los clientes de **Recife**. Muestra el nombre del cliente (columna **cliente**), el nombre del producto (columna **produto**) y la **cantidad** de cada pedido de ellos.',
    hints: ['Necesitas tres tablas: `pedidos` une `clientes` y `produtos`.', 'Usa dos JOIN, cada uno con su ON: uno por `cliente_id` y otro por `produto_id`. La ciudad se filtra en el WHERE.', "SELECT c.nome AS cliente, pr.nome AS produto, p.quantidade FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id INNER JOIN produtos pr ON pr.id = p.produto_id WHERE c.cidade = 'Recife';"],
  },
  s4: {
    prompt: 'Rubi quiere ver los **pedidos grandes**: aquellos donde precio del producto por cantidad pasa de 25. Muestra el **id** del pedido, el **nombre** del producto y el **valor** (precio por cantidad). Ordena del mayor valor al menor y, en caso de empate, por el id del pedido.',
    hints: ['El precio está en `produtos` y la cantidad en `pedidos`: únelas y multiplica `pr.preco * p.quantidade`.', 'En el WHERE, repite la cuenta (`pr.preco * p.quantidade > 25`). En el ORDER BY, usa el alias `valor DESC` y luego `p.id`.', 'SELECT p.id, pr.nome, pr.preco * p.quantidade AS valor FROM pedidos p INNER JOIN produtos pr ON pr.id = p.produto_id WHERE pr.preco * p.quantidade > 25 ORDER BY valor DESC, p.id;'],
  },
  recap: [
    'Los datos viven en tablas separadas unidas por claves: la clave foránea (`cliente_id`) apunta a la clave primaria (`id`) de la otra tabla.',
    '`INNER JOIN ... ON` devuelve solo los pares que coinciden. Lo que no tiene pareja queda afuera.',
    'Usa alias cortos y escribe `alias.columna`: es obligatorio cuando la columna existe en las dos tablas.',
    'Unión en el `ON`, filtro en el `WHERE`. Sin `ON`, la base combina todo con todo y recibes filas de más.',
    'Para tres tablas, encadena los JOIN, cada uno con su `ON`. La tabla de unión (`pedidos`) queda en el medio.',
  ],
};

export const lesson: LocalizedLesson = { number: 13, pt: build(pt), en: build(en), es: build(es) };
