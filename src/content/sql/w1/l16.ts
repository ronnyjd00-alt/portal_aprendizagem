import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 16: FULL, CROSS e SELF JOIN. O SQL é único (em português) e vive aqui; só os textos mudam por idioma.

const SRC_URLS = [
  'https://www.sqlite.org/lang_select.html',
  'https://www.postgresql.org/docs/current/queries-table-expressions.html',
  'https://www.postgresql.org/docs/current/tutorial-join.html',
];

const EX_FULL =
  'SELECT p.nome, ped.id AS num_pedido FROM produtos p FULL JOIN pedidos ped ON ped.produto_id = p.id ORDER BY p.nome, ped.id;';
const EX_CROSS =
  "SELECT c.nome AS quem, p.nome AS amostra FROM clientes c CROSS JOIN produtos p WHERE c.cidade = 'Curitiba' AND p.categoria = 'Bebida' ORDER BY c.nome, p.nome;";
const EX_SELF =
  'SELECT a.nome AS cliente_a, b.nome AS cliente_b, a.cidade FROM clientes a JOIN clientes b ON a.cidade = b.cidade AND a.id < b.id ORDER BY a.cidade, a.nome, b.nome;';

const CODE_Q2 = 'SELECT *\nFROM clientes\nCROSS JOIN produtos;';
const WRONG_M1 = 'SELECT c.nome, ped.id\nFROM clientes c, pedidos ped;';
const WRONG_M2 =
  'SELECT a.nome, b.nome, a.cidade\nFROM clientes a\nJOIN clientes b ON a.cidade = b.cidade AND a.id <> b.id;';

const B1 = ['SELECT', 'p.nome, ped.id', 'FROM', 'produtos p', 'FULL JOIN', 'pedidos ped', 'ON', 'ped.produto_id = p.id', ';'];
const B1_X = ['INNER JOIN', 'CROSS JOIN', 'ped.id = p.id'];
const B2 = ['SELECT', 'a.nome, b.nome', 'FROM', 'clientes a', 'JOIN', 'clientes b', 'ON', 'a.cidade = b.cidade', 'AND', 'a.id < b.id', ';'];
const B2_X = ['a.id <> b.id', 'a.id = b.id'];

const S1 =
  'SELECT p.nome, ped.id AS num_pedido FROM produtos p FULL JOIN pedidos ped ON ped.produto_id = p.id WHERE ped.id IS NULL OR p.id IS NULL;';
const S2 =
  "SELECT c.nome AS quem, p.nome AS amostra FROM clientes c CROSS JOIN produtos p WHERE c.cidade = 'Recife' AND p.categoria = 'Doce' ORDER BY c.nome, p.nome;";
const S3 =
  'SELECT a.nome AS cliente_a, b.nome AS cliente_b, ABS(a.idade - b.idade) AS diferenca FROM clientes a JOIN clientes b ON a.cidade = b.cidade AND a.id < b.id WHERE ABS(a.idade - b.idade) > 10 ORDER BY diferenca DESC, a.nome;';
const S4 =
  'SELECT a.id AS pedido_a, b.id AS pedido_b FROM pedidos a JOIN pedidos b ON a.cliente_id = b.cliente_id AND a.data = b.data AND a.id < b.id;';

type Opt = [text: string, why: string];
const opts = (o: Opt[], correct: number) =>
  o.map(([text, why], i) => (i === correct ? { text, why, correct: true } : { text, why }));

interface Cn { title: string; body: string[]; tip?: string }
interface Q { question: string; opts: Opt[]; correct: number }
interface M { prompt: string; opts: Opt[]; correct: number }
interface B { prompt: string; explain: string; why: Record<string, string> }
interface S { prompt: string; hints: string[] }
interface T {
  title: string; subtitle: string; objectives: string[]; src: string[];
  fox: string;
  c1: Cn; c2: Cn; c3: Cn;
  q1: Q; q2: Q; q3: Q; q4: Q;
  m1: M; m2: M;
  b1: B; b2: B;
  s1: S; s2: S; s3: S; s4: S;
  recap: string[];
}

function build(t: T): Lesson {
  return {
    id: 'sql-w1-p16',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC_URLS.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body,
        syntax: 'SELECT ... FROM tabela_a FULL JOIN tabela_b ON condicao;',
        example: EX_FULL, tip: t.c1.tip,
      },
      { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.opts, t.q1.correct) },
      {
        kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body,
        syntax: 'SELECT ... FROM tabela_a CROSS JOIN tabela_b;',
        example: EX_CROSS, tip: t.c2.tip,
      },
      { kind: 'choice', id: 'q2', question: t.q2.question, code: CODE_Q2, options: opts(t.q2.opts, t.q2.correct) },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: WRONG_M1, options: opts(t.m1.opts, t.m1.correct) },
      {
        kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body,
        syntax: 'SELECT ... FROM tabela a JOIN tabela b ON a.coluna = b.coluna AND a.id < b.id;',
        example: EX_SELF, tip: t.c3.tip,
      },
      { kind: 'choice', id: 'q3', question: t.q3.question, options: opts(t.q3.opts, t.q3.correct) },
      { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: WRONG_M2, options: opts(t.m2.opts, t.m2.correct) },
      { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: B1, distractors: B1_X, distractorWhy: t.b1.why, explain: t.b1.explain },
      { kind: 'build', id: 'b2', prompt: t.b2.prompt, answer: B2, distractors: B2_X, distractorWhy: t.b2.why, explain: t.b2.explain },
      { kind: 'choice', id: 'q4', question: t.q4.question, options: opts(t.q4.opts, t.q4.correct) },
      { kind: 'sql', id: 's1', prompt: t.s1.prompt, solution: S1, hints: t.s1.hints },
      { kind: 'sql', id: 's2', prompt: t.s2.prompt, solution: S2, ordered: true, hints: t.s2.hints },
      { kind: 'sql', id: 's3', prompt: t.s3.prompt, solution: S3, ordered: true, hints: t.s3.hints },
      { kind: 'sql', id: 's4', prompt: t.s4.prompt, solution: S4, hints: t.s4.hints },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt = build({
  title: 'FULL, CROSS e SELF JOIN',
  subtitle: 'Tudo dos dois lados, todas as combinações e uma tabela com ela mesma',
  objectives: [
    'Usar FULL JOIN para conferir duas tabelas e achar linhas sem par dos dois lados',
    'Saber o que é RIGHT JOIN e por que quase sempre basta trocar a ordem das tabelas',
    'Gerar combinações com CROSS JOIN e evitar o produto cartesiano acidental',
    'Juntar uma tabela com ela mesma (autojoin) usando apelidos e a.id < b.id',
  ],
  src: ['SQLite: SELECT e tipos de junção', 'PostgreSQL: expressões de tabela (JOIN)', 'PostgreSQL: tutorial de junções'],
  fox: 'A dona do café quer conferir o cardápio contra os pedidos e ainda montar uma degustação para os clientes. Para isso vamos juntar tabelas de três jeitos novos. Pegando tudo dos dois lados, combinando todos com todos e até juntando uma tabela com ela mesma.',
  c1: {
    title: 'FULL JOIN: tudo dos dois lados',
    body: [
      'O `INNER JOIN` guarda só as linhas que têm par nos dois lados. O `LEFT JOIN` guarda tudo da esquerda. O `FULL JOIN` guarda **tudo dos dois lados**: o que casa vem junto, e o que não casa vem com `NULL` no lado que faltou.',
      'Para que serve? Para **conferir** duas tabelas uma contra a outra: o produto do cardápio que nunca foi pedido (pedido vazio) e o pedido que aponta para um produto que não existe mais (produto vazio). É um relatório de inconsistências.',
      'O `RIGHT JOIN` é o espelho do LEFT: guarda tudo da tabela da direita. Na prática basta trocar a ordem das tabelas e usar LEFT, que é mais comum e mais fácil de ler. Você também pode escrever `FULL OUTER JOIN`: a palavra OUTER é opcional.',
      'No exemplo, Croissant e Cookie de Chocolate aparecem com o pedido vazio. Neste café nenhum pedido está órfão, então do lado dos pedidos não sobra nada. Num banco bagunçado, as duas pontas apareceriam.',
    ],
    tip: 'Em outros bancos: PostgreSQL, SQL Server e Oracle têm FULL JOIN. O MySQL não tem: lá se faz um LEFT JOIN, une com o LEFT JOIN invertido usando UNION (fase 18) e pronto. O SQLite só aceita FULL e RIGHT JOIN a partir da versão 3.39.',
  },
  c2: {
    title: 'CROSS JOIN: todas as combinações',
    body: [
      'O `CROSS JOIN` junta **cada linha da primeira tabela com cada linha da segunda**, sem condição nenhuma. É o produto cartesiano: 2 clientes × 5 bebidas = 10 linhas.',
      'Para que serve? Para gerar todas as combinações possíveis: cada cliente com cada produto, cada loja com cada mês, cada tamanho com cada cor. Quase sempre vem com um `WHERE` para reduzir o conjunto. No exemplo, a dona quer mandar uma amostra de cada bebida para os clientes de Curitiba.',
      'Atenção: escrever `FROM clientes, pedidos` com vírgula e sem condição faz o mesmo que um CROSS JOIN, sem você querer. É a causa mais comum de um resultado enorme e sem sentido. Quando as tabelas se ligam por uma chave, use `JOIN ... ON`.',
    ],
    tip: 'Cuidado com o tamanho: 10 mil clientes × 5 mil produtos dá 50 milhões de linhas.',
  },
  c3: {
    title: 'SELF JOIN: a tabela com ela mesma',
    body: [
      'O **autojoin** junta uma tabela com ela mesma. Não é um comando novo: usa-se o `JOIN` de sempre, mas a tabela aparece duas vezes, com **apelidos diferentes** (`a` e `b`), para o banco entender que são dois papéis.',
      'Quando serve? Quando a relação é entre linhas da mesma tabela. O exemplo clássico é funcionário e gerente: cada funcionário guarda o id do gerente, que é outra linha da mesma tabela. Aqui vamos formar **duplas de clientes da mesma cidade**.',
      'Repare: `a.cidade = b.cidade` casa clientes da mesma cidade, mas também casa cada cliente com ele mesmo e cada dupla duas vezes (Ana e Carla, Carla e Ana). A condição `a.id < b.id` resolve os dois problemas: só sobra a dupla em que o primeiro tem o id menor.',
    ],
    tip: 'Hierarquia (numa tabela imaginária de funcionários): `SELECT f.nome, g.nome FROM funcionarios f LEFT JOIN funcionarios g ON g.id = f.gerente_id`. Use LEFT para que a chefe, que não tem gerente, também apareça.',
  },
  q1: {
    question: 'A dona quer uma conferência: todos os produtos, mesmo os nunca pedidos, e todos os pedidos, mesmo os que apontam para um produto inexistente. Qual junção usar?',
    correct: 2,
    opts: [
      ['INNER JOIN', 'O INNER JOIN descarta justamente as linhas sem par, que são as que a conferência quer achar.'],
      ['LEFT JOIN de produtos com pedidos', 'Mostra os produtos sem pedido, mas perde os pedidos órfãos, porque só protege o lado esquerdo.'],
      ['FULL JOIN', 'Isso. Ele protege os dois lados: sobra linha de produto sem pedido e de pedido sem produto.'],
    ],
  },
  q2: {
    question: 'Quantas linhas devolve essa consulta, sabendo que há 10 clientes e 12 produtos?',
    correct: 1,
    opts: [
      ['22 linhas, a soma das duas tabelas', 'Somar é o que o UNION faz. O CROSS JOIN multiplica.'],
      ['120 linhas, porque cada cliente se combina com cada produto', 'Isso. 10 × 12 = 120.'],
      ['12 linhas, uma por produto', 'Sem condição de ligação, cada produto aparece uma vez para cada cliente, não uma vez só.'],
    ],
  },
  m1: {
    prompt: 'A dona pediu "cada cliente com os seus pedidos", mas a consulta devolveu 200 linhas em vez de 20. O que faltou?',
    correct: 0,
    opts: [
      ['A condição que liga as tabelas. Sem ela, vira um CROSS JOIN: 10 clientes × 20 pedidos = 200', 'Isso. O certo é JOIN pedidos ped ON ped.cliente_id = c.id (ou, no estilo antigo, WHERE ped.cliente_id = c.id).'],
      ['Um DISTINCT no SELECT', 'DISTINCT só remove linhas idênticas. Aqui as 200 linhas são combinações diferentes, e todas erradas.'],
      ['Aspas nos apelidos c e ped', 'Apelidos de tabela não levam aspas.'],
    ],
  },
  q3: {
    question: 'Num autojoin, por que os apelidos (a e b) são obrigatórios?',
    correct: 0,
    opts: [
      ['Porque a tabela aparece duas vezes e, sem apelido, o banco não sabe de qual das duas vem cada coluna', 'Isso. `clientes.cidade` seria ambíguo: é a cidade de qual das duas "cópias"?'],
      ['Porque o SQL só aceita apelidos de uma letra em autojoin', 'O apelido pode ter qualquer nome. Uma letra é só costume.'],
      ['Para a consulta rodar mais rápido', 'Apelido não muda a velocidade. Muda a clareza.'],
    ],
  },
  m2: {
    prompt: 'Quero cada dupla de clientes da mesma cidade uma única vez, mas Ana e Carla aparecem duas vezes (Ana e Carla, depois Carla e Ana). Qual é o erro?',
    correct: 1,
    opts: [
      ['Faltam apelidos nas tabelas', 'Os apelidos a e b estão lá. O problema é a condição.'],
      ['O <> deixa passar a dupla nos dois sentidos. O certo é a.id < b.id', 'Isso. Com <>, o par (1, 3) e o par (3, 1) passam. Com <, só passa o par em que o primeiro id é menor.'],
      ['Falta um GROUP BY cidade', 'GROUP BY agruparia as linhas, mas não resolve o espelho das duplas.'],
    ],
  },
  b1: {
    prompt: 'Monte a conferência do cardápio: nome do produto e número do pedido, guardando tudo dos dois lados.',
    explain: 'FULL JOIN protege os dois lados, e o ON liga a chave estrangeira do pedido (produto_id) à chave do produto (id).',
    why: {
      'INNER JOIN': 'INNER JOIN deixa só as linhas com par; a conferência quer justamente as que não têm.',
      'CROSS JOIN': 'CROSS JOIN não usa ON: combina todos com todos, e não liga produto ao seu pedido.',
      'ped.id = p.id': 'Isso compara o id do pedido com o id do produto, que são coisas diferentes. A ligação é ped.produto_id = p.id.',
    },
  },
  b2: {
    prompt: 'Monte as duplas de clientes da mesma cidade, cada dupla uma única vez.',
    explain: 'O ON tem duas partes: mesma cidade (a.cidade = b.cidade) e a regra do menor id primeiro (a.id < b.id), que tira o cliente consigo mesmo e a dupla espelhada.',
    why: {
      'a.id <> b.id': 'O <> tira o cliente consigo mesmo, mas deixa a dupla nos dois sentidos (Ana e Carla, Carla e Ana).',
      'a.id = b.id': 'Isso casa cada cliente só com ele mesmo, o contrário de uma dupla.',
    },
  },
  q4: {
    question: 'Seu banco não tem FULL JOIN (é o caso do MySQL). Como obter o mesmo resultado?',
    correct: 1,
    opts: [
      ['Um INNER JOIN em cada direção, somados', 'INNER JOIN nunca devolve linha sem par, então ainda faltaria o que se queria achar.'],
      ['Um LEFT JOIN e o LEFT JOIN invertido, unidos com UNION', 'Isso. Cada um protege um lado, e o UNION (sem ALL) tira as linhas casadas que apareceriam duas vezes.'],
      ['Um CROSS JOIN com WHERE', 'O CROSS JOIN gera todas as combinações; não existe um WHERE simples que traga só "quem não tem par" dos dois lados.'],
    ],
  },
  s1: {
    prompt: 'Conferência do cardápio: com um FULL JOIN entre produtos e pedidos, mostre o **nome** do produto e o número do pedido (**num_pedido**) só nas linhas que **não têm par** do outro lado.',
    hints: [
      'Junte produtos e pedidos com FULL JOIN, ligando pedidos.produto_id ao id do produto.',
      'Linha sem par tem NULL em um dos lados: o pedido vazio ou o produto vazio.',
      'WHERE ped.id IS NULL OR p.id IS NULL',
      '`SELECT p.nome, ped.id AS num_pedido FROM produtos p FULL JOIN pedidos ped ON ped.produto_id = p.id WHERE ped.id IS NULL OR p.id IS NULL;`',
    ],
  },
  s2: {
    prompt: 'Amostras de doces: combine cada cliente de **Recife** com cada produto da categoria **Doce**. Mostre o nome do cliente como **quem** e o do produto como **amostra**, ordenados pelo cliente e depois pelo produto.',
    hints: [
      'Sem chave de ligação, o caminho é o CROSS JOIN entre clientes e produtos.',
      'O WHERE tem duas condições, uma em cada tabela, ligadas por AND.',
      '`SELECT c.nome AS quem, p.nome AS amostra FROM clientes c CROSS JOIN produtos p WHERE c.cidade = \'Recife\' AND p.categoria = \'Doce\' ORDER BY c.nome, p.nome;`',
    ],
  },
  s3: {
    prompt: 'Encontro de gerações: ache as duplas de clientes da **mesma cidade** com **mais de 10 anos de diferença**. Mostre **cliente_a**, **cliente_b** e a diferença de idade como **diferenca**, da maior para a menor. Cada dupla só uma vez.',
    hints: [
      'É um autojoin de clientes, com a condição a.id < b.id para cada dupla sair uma vez só.',
      'A diferença de idade sem sinal é ABS(a.idade - b.idade). Use a mesma conta no SELECT e no WHERE.',
      '`SELECT a.nome AS cliente_a, b.nome AS cliente_b, ABS(a.idade - b.idade) AS diferenca FROM clientes a JOIN clientes b ON a.cidade = b.cidade AND a.id < b.id WHERE ABS(a.idade - b.idade) > 10 ORDER BY diferenca DESC, a.nome;`',
    ],
  },
  s4: {
    prompt: 'Pedidos em dobro: o caixa pode ter lançado duas vezes o mesmo pedido. Ache os pares de pedidos do **mesmo cliente no mesmo dia**. Mostre os dois números como **pedido_a** e **pedido_b**, cada par uma vez só.',
    hints: [
      'Autojoin na tabela pedidos, com dois apelidos.',
      'No ON, três condições: mesmo cliente, mesma data e a.id < b.id.',
      '`SELECT a.id AS pedido_a, b.id AS pedido_b FROM pedidos a JOIN pedidos b ON a.cliente_id = b.cliente_id AND a.data = b.data AND a.id < b.id;`',
    ],
  },
  recap: [
    'FULL JOIN guarda tudo dos dois lados; as linhas sem par vêm com NULL e servem para conferir duas tabelas. O RIGHT JOIN é o LEFT espelhado.',
    'CROSS JOIN combina cada linha com cada linha (n × m) e não tem ON. Uma vírgula sem condição no FROM faz isso por acidente.',
    'Autojoin é uma tabela duas vezes, com apelidos diferentes. Para duplas sem repetição e sem o cliente consigo mesmo, use a.id < b.id.',
    'Se o banco não tem FULL JOIN (MySQL), una um LEFT JOIN com o LEFT JOIN invertido usando UNION.',
  ],
});

const en = build({
  title: 'FULL, CROSS and SELF JOIN',
  subtitle: 'Everything from both sides, all combinations, and a table with itself',
  objectives: [
    'Use FULL JOIN to check two tables against each other and find rows with no match on either side',
    'Know what RIGHT JOIN is and why swapping the table order is almost always enough',
    'Generate combinations with CROSS JOIN and avoid the accidental cartesian product',
    'Join a table with itself (self join) using aliases and a.id < b.id',
  ],
  src: ['SQLite: SELECT and join types', 'PostgreSQL: table expressions (JOIN)', 'PostgreSQL: joins tutorial'],
  fox: 'The café owner wants to check the menu against the orders and also plan a tasting for the customers. To do that we will join tables in three new ways. Taking everything from both sides, combining everyone with everyone, and even joining a table with itself.',
  c1: {
    title: 'FULL JOIN: everything from both sides',
    body: [
      '`INNER JOIN` keeps only rows that have a match on both sides. `LEFT JOIN` keeps everything from the left. `FULL JOIN` keeps **everything from both sides**: matches come together, and rows without a match come with `NULL` on the side that is missing.',
      'What is it for? To **check** two tables against each other: the menu item that was never ordered (empty order) and the order that points to a product that no longer exists (empty product). It is an inconsistency report.',
      '`RIGHT JOIN` is the mirror of LEFT: it keeps everything from the right table. In practice you can just swap the table order and use LEFT, which is more common and easier to read. You can also write `FULL OUTER JOIN`: the word OUTER is optional.',
      'In the example, Croissant and Cookie de Chocolate show up with an empty order. In this café no order is orphaned, so nothing is left over on the orders side. In a messy database, both ends would show up.',
    ],
    tip: 'In other databases: PostgreSQL, SQL Server and Oracle have FULL JOIN. MySQL does not: there you do a LEFT JOIN, combine it with the reversed LEFT JOIN using UNION (phase 18) and you are done. SQLite only accepts FULL and RIGHT JOIN from version 3.39 on.',
  },
  c2: {
    title: 'CROSS JOIN: all combinations',
    body: [
      '`CROSS JOIN` joins **every row of the first table with every row of the second**, with no condition at all. It is the cartesian product: 2 customers × 5 drinks = 10 rows.',
      'What is it for? To generate every possible combination: each customer with each product, each store with each month, each size with each color. It almost always comes with a `WHERE` to shrink the set. In the example, the owner wants to send a sample of each drink to the customers from Curitiba.',
      'Watch out: writing `FROM clientes, pedidos` with a comma and no condition does the same as a CROSS JOIN, without you meaning to. It is the most common cause of a huge, meaningless result. When tables are linked by a key, use `JOIN ... ON`.',
    ],
    tip: 'Mind the size: 10 thousand customers × 5 thousand products gives 50 million rows.',
  },
  c3: {
    title: 'SELF JOIN: a table with itself',
    body: [
      'A **self join** joins a table with itself. It is not a new command: you use the usual `JOIN`, but the table appears twice, with **different aliases** (`a` and `b`), so the database understands they are two roles.',
      'When is it useful? When the relationship is between rows of the same table. The classic example is employee and manager: each employee stores the id of the manager, who is another row in the same table. Here we will form **pairs of customers from the same city**.',
      'Notice: `a.cidade = b.cidade` matches customers from the same city, but it also matches each customer with themselves and each pair twice (Ana and Carla, Carla and Ana). The condition `a.id < b.id` solves both problems: only the pair where the first has the smaller id is left.',
    ],
    tip: 'Hierarchy (in an imaginary table of employees): `SELECT f.nome, g.nome FROM funcionarios f LEFT JOIN funcionarios g ON g.id = f.gerente_id`. Use LEFT so the boss, who has no manager, also shows up.',
  },
  q1: {
    question: 'The owner wants a check: all products, even those never ordered, and all orders, even those pointing to a product that does not exist. Which join should you use?',
    correct: 2,
    opts: [
      ['INNER JOIN', 'INNER JOIN drops exactly the rows with no match, which are the ones the check wants to find.'],
      ['LEFT JOIN from products to orders', 'It shows the products with no order, but loses the orphan orders, because it only protects the left side.'],
      ['FULL JOIN', 'Yes. It protects both sides: you get products with no order and orders with no product.'],
    ],
  },
  q2: {
    question: 'How many rows does this query return, given there are 10 customers and 12 products?',
    correct: 1,
    opts: [
      ['22 rows, the sum of both tables', 'Adding is what UNION does. CROSS JOIN multiplies.'],
      ['120 rows, because each customer is combined with each product', 'Yes. 10 × 12 = 120.'],
      ['12 rows, one per product', 'With no linking condition, each product appears once for every customer, not just once.'],
    ],
  },
  m1: {
    prompt: 'The owner asked for "each customer with their orders", but the query returned 200 rows instead of 20. What is missing?',
    correct: 0,
    opts: [
      ['The condition that links the tables. Without it, it becomes a CROSS JOIN: 10 customers × 20 orders = 200', 'Yes. The right way is JOIN pedidos ped ON ped.cliente_id = c.id (or, in the old style, WHERE ped.cliente_id = c.id).'],
      ['A DISTINCT in the SELECT', 'DISTINCT only removes identical rows. Here the 200 rows are different combinations, and all of them are wrong.'],
      ['Quotes around the aliases c and ped', 'Table aliases do not take quotes.'],
    ],
  },
  q3: {
    question: 'In a self join, why are the aliases (a and b) mandatory?',
    correct: 0,
    opts: [
      ['Because the table appears twice and, without aliases, the database cannot tell which one each column comes from', 'Yes. `clientes.cidade` would be ambiguous: the city of which of the two "copies"?'],
      ['Because SQL only accepts one-letter aliases in a self join', 'An alias can have any name. One letter is just a habit.'],
      ['To make the query run faster', 'An alias does not change speed. It changes clarity.'],
    ],
  },
  m2: {
    prompt: 'I want each pair of customers from the same city only once, but Ana and Carla show up twice (Ana and Carla, then Carla and Ana). What is the mistake?',
    correct: 1,
    opts: [
      ['The tables have no aliases', 'The aliases a and b are there. The problem is the condition.'],
      ['The <> lets the pair through in both directions. The right condition is a.id < b.id', 'Yes. With <>, the pair (1, 3) and the pair (3, 1) both pass. With <, only the pair where the first id is smaller passes.'],
      ['A GROUP BY cidade is missing', 'GROUP BY would group the rows, but it does not fix the mirrored pairs.'],
    ],
  },
  b1: {
    prompt: 'Build the menu check: product name and order number, keeping everything from both sides.',
    explain: 'FULL JOIN protects both sides, and ON links the order foreign key (produto_id) to the product key (id).',
    why: {
      'INNER JOIN': 'INNER JOIN keeps only rows with a match; the check wants exactly the ones without.',
      'CROSS JOIN': 'CROSS JOIN has no ON: it combines everyone with everyone and does not link a product to its order.',
      'ped.id = p.id': 'This compares the order id with the product id, which are different things. The link is ped.produto_id = p.id.',
    },
  },
  b2: {
    prompt: 'Build the pairs of customers from the same city, each pair only once.',
    explain: 'ON has two parts: same city (a.cidade = b.cidade) and the smaller id first rule (a.id < b.id), which removes the customer with themselves and the mirrored pair.',
    why: {
      'a.id <> b.id': 'The <> removes the customer with themselves, but keeps the pair in both directions (Ana and Carla, Carla and Ana).',
      'a.id = b.id': 'This matches each customer only with themselves, the opposite of a pair.',
    },
  },
  q4: {
    question: 'Your database has no FULL JOIN (that is the case of MySQL). How do you get the same result?',
    correct: 1,
    opts: [
      ['An INNER JOIN in each direction, added together', 'INNER JOIN never returns a row without a match, so what you wanted to find would still be missing.'],
      ['A LEFT JOIN and the reversed LEFT JOIN, combined with UNION', 'Yes. Each one protects one side, and UNION (without ALL) removes the matched rows that would show up twice.'],
      ['A CROSS JOIN with WHERE', 'CROSS JOIN generates all combinations; there is no simple WHERE that brings only "who has no match" on both sides.'],
    ],
  },
  s1: {
    prompt: 'Menu check: with a FULL JOIN between products and orders, show the product **name** and the order number (**num_pedido**) only on rows that have **no match** on the other side.',
    hints: [
      'Join produtos and pedidos with FULL JOIN, linking pedidos.produto_id to the product id.',
      'A row with no match has NULL on one side: the empty order or the empty product.',
      'WHERE ped.id IS NULL OR p.id IS NULL',
      '`SELECT p.nome, ped.id AS num_pedido FROM produtos p FULL JOIN pedidos ped ON ped.produto_id = p.id WHERE ped.id IS NULL OR p.id IS NULL;`',
    ],
  },
  s2: {
    prompt: 'Dessert samples: combine each customer from **Recife** with each product in the **Doce** category. Show the customer name as **quem** and the product name as **amostra**, sorted by customer and then by product.',
    hints: [
      'With no linking key, the way is CROSS JOIN between clientes and produtos.',
      'WHERE has two conditions, one on each table, joined by AND.',
      '`SELECT c.nome AS quem, p.nome AS amostra FROM clientes c CROSS JOIN produtos p WHERE c.cidade = \'Recife\' AND p.categoria = \'Doce\' ORDER BY c.nome, p.nome;`',
    ],
  },
  s3: {
    prompt: 'Generations meetup: find the pairs of customers from the **same city** with **more than 10 years of age difference**. Show **cliente_a**, **cliente_b** and the age difference as **diferenca**, from largest to smallest. Each pair only once.',
    hints: [
      'It is a self join on clientes, with the condition a.id < b.id so each pair comes out only once.',
      'The age difference without sign is ABS(a.idade - b.idade). Use the same calculation in SELECT and in WHERE.',
      '`SELECT a.nome AS cliente_a, b.nome AS cliente_b, ABS(a.idade - b.idade) AS diferenca FROM clientes a JOIN clientes b ON a.cidade = b.cidade AND a.id < b.id WHERE ABS(a.idade - b.idade) > 10 ORDER BY diferenca DESC, a.nome;`',
    ],
  },
  s4: {
    prompt: 'Double orders: the cashier may have entered the same order twice. Find the pairs of orders from the **same customer on the same day**. Show both numbers as **pedido_a** and **pedido_b**, each pair only once.',
    hints: [
      'Self join on the pedidos table, with two aliases.',
      'In ON, three conditions: same customer, same date and a.id < b.id.',
      '`SELECT a.id AS pedido_a, b.id AS pedido_b FROM pedidos a JOIN pedidos b ON a.cliente_id = b.cliente_id AND a.data = b.data AND a.id < b.id;`',
    ],
  },
  recap: [
    'FULL JOIN keeps everything from both sides; rows with no match come with NULL and are used to check two tables. RIGHT JOIN is LEFT mirrored.',
    'CROSS JOIN combines each row with each row (n × m) and has no ON. A comma with no condition in FROM does this by accident.',
    'A self join is one table twice, with different aliases. For pairs without repeats and without the customer with themselves, use a.id < b.id.',
    'If the database has no FULL JOIN (MySQL), combine a LEFT JOIN with the reversed LEFT JOIN using UNION.',
  ],
});

const es = build({
  title: 'FULL, CROSS y SELF JOIN',
  subtitle: 'Todo de los dos lados, todas las combinaciones y una tabla consigo misma',
  objectives: [
    'Usar FULL JOIN para comparar dos tablas y encontrar filas sin pareja en cualquiera de los lados',
    'Saber qué es RIGHT JOIN y por qué casi siempre basta cambiar el orden de las tablas',
    'Generar combinaciones con CROSS JOIN y evitar el producto cartesiano accidental',
    'Unir una tabla consigo misma (autojoin) usando alias y a.id < b.id',
  ],
  src: ['SQLite: SELECT y tipos de unión', 'PostgreSQL: expresiones de tabla (JOIN)', 'PostgreSQL: tutorial de uniones'],
  fox: 'La dueña del café quiere comparar el menú con los pedidos y además armar una degustación para los clientes. Para eso vamos a unir tablas de tres maneras nuevas. Tomando todo de los dos lados, combinando a todos con todos e incluso uniendo una tabla consigo misma.',
  c1: {
    title: 'FULL JOIN: todo de los dos lados',
    body: [
      '`INNER JOIN` guarda solo las filas que tienen pareja en los dos lados. `LEFT JOIN` guarda todo lo de la izquierda. `FULL JOIN` guarda **todo de los dos lados**: lo que coincide va junto, y lo que no coincide viene con `NULL` en el lado que faltó.',
      '¿Para qué sirve? Para **comparar** dos tablas entre sí: el producto del menú que nunca fue pedido (pedido vacío) y el pedido que apunta a un producto que ya no existe (producto vacío). Es un informe de inconsistencias.',
      '`RIGHT JOIN` es el espejo de LEFT: guarda todo lo de la tabla de la derecha. En la práctica basta cambiar el orden de las tablas y usar LEFT, que es más común y más fácil de leer. También puedes escribir `FULL OUTER JOIN`: la palabra OUTER es opcional.',
      'En el ejemplo, Croissant y Cookie de Chocolate aparecen con el pedido vacío. En este café ningún pedido está huérfano, así que del lado de los pedidos no sobra nada. En una base desordenada aparecerían las dos puntas.',
    ],
    tip: 'En otros bancos: PostgreSQL, SQL Server y Oracle tienen FULL JOIN. MySQL no: allí se hace un LEFT JOIN, se une con el LEFT JOIN invertido usando UNION (fase 18) y listo. SQLite solo acepta FULL y RIGHT JOIN desde la versión 3.39.',
  },
  c2: {
    title: 'CROSS JOIN: todas las combinaciones',
    body: [
      '`CROSS JOIN` une **cada fila de la primera tabla con cada fila de la segunda**, sin ninguna condición. Es el producto cartesiano: 2 clientes × 5 bebidas = 10 filas.',
      '¿Para qué sirve? Para generar todas las combinaciones posibles: cada cliente con cada producto, cada tienda con cada mes, cada talla con cada color. Casi siempre viene con un `WHERE` para reducir el conjunto. En el ejemplo, la dueña quiere mandar una muestra de cada bebida a los clientes de Curitiba.',
      'Atención: escribir `FROM clientes, pedidos` con coma y sin condición hace lo mismo que un CROSS JOIN, sin que lo quieras. Es la causa más común de un resultado enorme y sin sentido. Cuando las tablas se relacionan por una clave, usa `JOIN ... ON`.',
    ],
    tip: 'Cuidado con el tamaño: 10 mil clientes × 5 mil productos da 50 millones de filas.',
  },
  c3: {
    title: 'SELF JOIN: la tabla consigo misma',
    body: [
      'El **autojoin** une una tabla consigo misma. No es un comando nuevo: se usa el `JOIN` de siempre, pero la tabla aparece dos veces, con **alias distintos** (`a` y `b`), para que el banco entienda que son dos papeles.',
      '¿Cuándo sirve? Cuando la relación es entre filas de la misma tabla. El ejemplo clásico es empleado y jefe: cada empleado guarda el id del jefe, que es otra fila de la misma tabla. Aquí vamos a formar **parejas de clientes de la misma ciudad**.',
      'Fíjate: `a.cidade = b.cidade` une clientes de la misma ciudad, pero también une a cada cliente consigo mismo y a cada pareja dos veces (Ana y Carla, Carla y Ana). La condición `a.id < b.id` resuelve los dos problemas: solo queda la pareja en que el primero tiene el id menor.',
    ],
    tip: 'Jerarquía (en una tabla imaginaria de empleados): `SELECT f.nome, g.nome FROM funcionarios f LEFT JOIN funcionarios g ON g.id = f.gerente_id`. Usa LEFT para que la jefa, que no tiene jefe, también aparezca.',
  },
  q1: {
    question: 'La dueña quiere una comparación: todos los productos, incluso los nunca pedidos, y todos los pedidos, incluso los que apuntan a un producto inexistente. ¿Qué unión usar?',
    correct: 2,
    opts: [
      ['INNER JOIN', 'INNER JOIN descarta justamente las filas sin pareja, que son las que la comparación quiere encontrar.'],
      ['LEFT JOIN de productos con pedidos', 'Muestra los productos sin pedido, pero pierde los pedidos huérfanos, porque solo protege el lado izquierdo.'],
      ['FULL JOIN', 'Así es. Protege los dos lados: quedan productos sin pedido y pedidos sin producto.'],
    ],
  },
  q2: {
    question: '¿Cuántas filas devuelve esta consulta, sabiendo que hay 10 clientes y 12 productos?',
    correct: 1,
    opts: [
      ['22 filas, la suma de las dos tablas', 'Sumar es lo que hace UNION. CROSS JOIN multiplica.'],
      ['120 filas, porque cada cliente se combina con cada producto', 'Así es. 10 × 12 = 120.'],
      ['12 filas, una por producto', 'Sin condición de unión, cada producto aparece una vez por cada cliente, no una sola vez.'],
    ],
  },
  m1: {
    prompt: 'La dueña pidió "cada cliente con sus pedidos", pero la consulta devolvió 200 filas en vez de 20. ¿Qué faltó?',
    correct: 0,
    opts: [
      ['La condición que une las tablas. Sin ella, se vuelve un CROSS JOIN: 10 clientes × 20 pedidos = 200', 'Así es. Lo correcto es JOIN pedidos ped ON ped.cliente_id = c.id (o, al estilo antiguo, WHERE ped.cliente_id = c.id).'],
      ['Un DISTINCT en el SELECT', 'DISTINCT solo quita filas idénticas. Aquí las 200 filas son combinaciones distintas, y todas equivocadas.'],
      ['Comillas en los alias c y ped', 'Los alias de tabla no llevan comillas.'],
    ],
  },
  q3: {
    question: 'En un autojoin, ¿por qué los alias (a y b) son obligatorios?',
    correct: 0,
    opts: [
      ['Porque la tabla aparece dos veces y, sin alias, el banco no sabe de cuál de las dos viene cada columna', 'Así es. `clientes.cidade` sería ambiguo: ¿la ciudad de cuál de las dos "copias"?'],
      ['Porque SQL solo acepta alias de una letra en un autojoin', 'El alias puede tener cualquier nombre. Una letra es solo costumbre.'],
      ['Para que la consulta corra más rápido', 'El alias no cambia la velocidad. Cambia la claridad.'],
    ],
  },
  m2: {
    prompt: 'Quiero cada pareja de clientes de la misma ciudad una sola vez, pero Ana y Carla aparecen dos veces (Ana y Carla, luego Carla y Ana). ¿Cuál es el error?',
    correct: 1,
    opts: [
      ['Faltan alias en las tablas', 'Los alias a y b están. El problema es la condición.'],
      ['El <> deja pasar la pareja en los dos sentidos. Lo correcto es a.id < b.id', 'Así es. Con <>, la pareja (1, 3) y la pareja (3, 1) pasan. Con <, solo pasa la pareja en que el primer id es menor.'],
      ['Falta un GROUP BY cidade', 'GROUP BY agruparía las filas, pero no arregla las parejas en espejo.'],
    ],
  },
  b1: {
    prompt: 'Arma la comparación del menú: nombre del producto y número del pedido, guardando todo de los dos lados.',
    explain: 'FULL JOIN protege los dos lados, y el ON une la clave foránea del pedido (produto_id) con la clave del producto (id).',
    why: {
      'INNER JOIN': 'INNER JOIN deja solo las filas con pareja; la comparación quiere justamente las que no la tienen.',
      'CROSS JOIN': 'CROSS JOIN no usa ON: combina a todos con todos y no une el producto con su pedido.',
      'ped.id = p.id': 'Esto compara el id del pedido con el id del producto, que son cosas distintas. La unión es ped.produto_id = p.id.',
    },
  },
  b2: {
    prompt: 'Arma las parejas de clientes de la misma ciudad, cada pareja una sola vez.',
    explain: 'El ON tiene dos partes: misma ciudad (a.cidade = b.cidade) y la regla del id menor primero (a.id < b.id), que quita al cliente consigo mismo y la pareja en espejo.',
    why: {
      'a.id <> b.id': 'El <> quita al cliente consigo mismo, pero deja la pareja en los dos sentidos (Ana y Carla, Carla y Ana).',
      'a.id = b.id': 'Esto une a cada cliente solo consigo mismo, lo contrario de una pareja.',
    },
  },
  q4: {
    question: 'Tu banco no tiene FULL JOIN (es el caso de MySQL). ¿Cómo obtienes el mismo resultado?',
    correct: 1,
    opts: [
      ['Un INNER JOIN en cada dirección, sumados', 'INNER JOIN nunca devuelve una fila sin pareja, así que seguiría faltando lo que se quería encontrar.'],
      ['Un LEFT JOIN y el LEFT JOIN invertido, unidos con UNION', 'Así es. Cada uno protege un lado, y el UNION (sin ALL) quita las filas coincidentes que aparecerían dos veces.'],
      ['Un CROSS JOIN con WHERE', 'CROSS JOIN genera todas las combinaciones; no hay un WHERE simple que traiga solo "quién no tiene pareja" en los dos lados.'],
    ],
  },
  s1: {
    prompt: 'Comparación del menú: con un FULL JOIN entre productos y pedidos, muestra el **nombre** del producto y el número del pedido (**num_pedido**) solo en las filas que **no tienen pareja** del otro lado.',
    hints: [
      'Une produtos y pedidos con FULL JOIN, relacionando pedidos.produto_id con el id del producto.',
      'Una fila sin pareja tiene NULL en uno de los lados: el pedido vacío o el producto vacío.',
      'WHERE ped.id IS NULL OR p.id IS NULL',
      '`SELECT p.nome, ped.id AS num_pedido FROM produtos p FULL JOIN pedidos ped ON ped.produto_id = p.id WHERE ped.id IS NULL OR p.id IS NULL;`',
    ],
  },
  s2: {
    prompt: 'Muestras de dulces: combina cada cliente de **Recife** con cada producto de la categoría **Doce**. Muestra el nombre del cliente como **quem** y el del producto como **amostra**, ordenados por cliente y luego por producto.',
    hints: [
      'Sin clave de unión, el camino es el CROSS JOIN entre clientes y produtos.',
      'El WHERE tiene dos condiciones, una en cada tabla, unidas por AND.',
      '`SELECT c.nome AS quem, p.nome AS amostra FROM clientes c CROSS JOIN produtos p WHERE c.cidade = \'Recife\' AND p.categoria = \'Doce\' ORDER BY c.nome, p.nome;`',
    ],
  },
  s3: {
    prompt: 'Encuentro de generaciones: busca las parejas de clientes de la **misma ciudad** con **más de 10 años de diferencia**. Muestra **cliente_a**, **cliente_b** y la diferencia de edad como **diferenca**, de mayor a menor. Cada pareja una sola vez.',
    hints: [
      'Es un autojoin de clientes, con la condición a.id < b.id para que cada pareja salga una sola vez.',
      'La diferencia de edad sin signo es ABS(a.idade - b.idade). Usa el mismo cálculo en el SELECT y en el WHERE.',
      '`SELECT a.nome AS cliente_a, b.nome AS cliente_b, ABS(a.idade - b.idade) AS diferenca FROM clientes a JOIN clientes b ON a.cidade = b.cidade AND a.id < b.id WHERE ABS(a.idade - b.idade) > 10 ORDER BY diferenca DESC, a.nome;`',
    ],
  },
  s4: {
    prompt: 'Pedidos dobles: la caja pudo haber registrado dos veces el mismo pedido. Busca las parejas de pedidos del **mismo cliente en el mismo día**. Muestra los dos números como **pedido_a** y **pedido_b**, cada pareja una sola vez.',
    hints: [
      'Autojoin en la tabla pedidos, con dos alias.',
      'En el ON, tres condiciones: mismo cliente, misma fecha y a.id < b.id.',
      '`SELECT a.id AS pedido_a, b.id AS pedido_b FROM pedidos a JOIN pedidos b ON a.cliente_id = b.cliente_id AND a.data = b.data AND a.id < b.id;`',
    ],
  },
  recap: [
    'FULL JOIN guarda todo de los dos lados; las filas sin pareja vienen con NULL y sirven para comparar dos tablas. RIGHT JOIN es el LEFT en espejo.',
    'CROSS JOIN combina cada fila con cada fila (n × m) y no tiene ON. Una coma sin condición en el FROM lo hace por accidente.',
    'Un autojoin es una tabla dos veces, con alias distintos. Para parejas sin repetición y sin el cliente consigo mismo, usa a.id < b.id.',
    'Si el banco no tiene FULL JOIN (MySQL), une un LEFT JOIN con el LEFT JOIN invertido usando UNION.',
  ],
});

export const lesson: LocalizedLesson = { number: 16, pt, en, es };
