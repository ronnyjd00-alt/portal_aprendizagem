import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 17: três ou mais tabelas e relação N-N. O SQL é único (em português) e vive aqui; só os textos mudam por idioma.

const SRC_URLS = [
  'https://www.sqlite.org/lang_select.html',
  'https://www.postgresql.org/docs/current/queries-table-expressions.html',
  'https://www.postgresql.org/docs/current/tutorial-join.html',
  'https://www.postgresql.org/docs/current/tutorial-fk.html',
];

const EX_CHAIN =
  'SELECT c.nome AS cliente_nome, pr.nome AS produto_nome, ped.quantidade FROM pedidos ped JOIN clientes c ON c.id = ped.cliente_id JOIN produtos pr ON pr.id = ped.produto_id ORDER BY ped.id;';
const EX_NN =
  'SELECT c.nome AS cliente_nome, COUNT(DISTINCT ped.produto_id) AS produtos_distintos FROM clientes c JOIN pedidos ped ON ped.cliente_id = c.id GROUP BY c.id, c.nome ORDER BY produtos_distintos DESC, c.nome;';
const EX_AGG =
  "SELECT pr.categoria, SUM(ped.quantidade * pr.preco) AS receita FROM pedidos ped JOIN produtos pr ON pr.id = ped.produto_id WHERE ped.status = 'entregue' GROUP BY pr.categoria ORDER BY receita DESC;";

const WRONG_M1 =
  'SELECT nome, quantidade\nFROM pedidos ped\nJOIN clientes c ON c.id = ped.cliente_id\nJOIN produtos pr ON pr.id = ped.produto_id;';
const WRONG_M2 =
  'SELECT pr.nome AS produto_nome, c.nome AS cliente_nome\nFROM produtos pr\nLEFT JOIN pedidos ped ON ped.produto_id = pr.id\nJOIN clientes c ON c.id = ped.cliente_id;';
const CODE_Q3 =
  'SELECT c.cidade, COUNT(*) AS clientes\nFROM clientes c\nJOIN pedidos ped ON ped.cliente_id = c.id\nGROUP BY c.cidade;';

const B1 = [
  'SELECT', 'c.nome, pr.nome, ped.quantidade',
  'FROM', 'pedidos ped',
  'JOIN', 'clientes c', 'ON', 'c.id = ped.cliente_id',
  'JOIN', 'produtos pr', 'ON', 'pr.id = ped.produto_id',
  ';',
];
const B1_X = ['c.id = ped.produto_id', 'pr.id = ped.cliente_id'];

const S1_START =
  'SELECT c.nome, ped.data\nFROM pedidos ped\nJOIN clientes c ON c.id = ped.cliente_id\nORDER BY ped.data;';
const S1 =
  "SELECT c.nome, ped.data FROM pedidos ped JOIN clientes c ON c.id = ped.cliente_id JOIN produtos pr ON pr.id = ped.produto_id WHERE pr.nome = 'Café Expresso' ORDER BY ped.data;";
const S2 =
  "SELECT c.cidade, SUM(ped.quantidade * pr.preco) AS receita FROM pedidos ped JOIN clientes c ON c.id = ped.cliente_id JOIN produtos pr ON pr.id = ped.produto_id WHERE ped.status = 'entregue' GROUP BY c.cidade ORDER BY receita DESC;";
const S3 =
  'SELECT pr.categoria, COUNT(DISTINCT ped.cliente_id) AS compradores FROM pedidos ped JOIN produtos pr ON pr.id = ped.produto_id GROUP BY pr.categoria ORDER BY compradores DESC, pr.categoria;';
const S4 =
  "SELECT pr.nome AS produto_nome, c.nome AS cliente_nome FROM produtos pr LEFT JOIN pedidos ped ON ped.produto_id = pr.id LEFT JOIN clientes c ON c.id = ped.cliente_id WHERE pr.categoria = 'Doce' ORDER BY pr.nome, c.nome;";

type Opt = [text: string, why: string];
const opts = (o: Opt[], correct: number) =>
  o.map(([text, why], i) => (i === correct ? { text, why, correct: true } : { text, why }));

interface Cn { title: string; body: string[]; tip?: string }
interface Q { question: string; opts: Opt[]; correct: number }
interface M { prompt: string; opts: Opt[]; correct: number }
interface S { prompt: string; hints: string[] }
interface T {
  title: string; subtitle: string; objectives: string[]; src: string[];
  fox: string;
  c1: Cn; c2: Cn; c3: Cn;
  q1: Q; q2: Q; q3: Q;
  m1: M; m2: M;
  b1: { prompt: string; explain: string; why: Record<string, string> };
  s1: S; s2: S; s3: S; s4: S;
  recap: string[];
}

function build(t: T): Lesson {
  return {
    id: 'sql-w1-p17',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC_URLS.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body,
        syntax: 'FROM a JOIN b ON a.chave = b.chave JOIN c ON b.chave = c.chave',
        example: EX_CHAIN, tip: t.c1.tip,
      },
      { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.opts, t.q1.correct) },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: WRONG_M1, options: opts(t.m1.opts, t.m1.correct) },
      { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: B1, distractors: B1_X, distractorWhy: t.b1.why, explain: t.b1.explain },
      {
        kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body,
        example: EX_NN, tip: t.c2.tip,
      },
      { kind: 'choice', id: 'q2', question: t.q2.question, options: opts(t.q2.opts, t.q2.correct) },
      { kind: 'choice', id: 'q3', question: t.q3.question, code: CODE_Q3, options: opts(t.q3.opts, t.q3.correct) },
      {
        kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body,
        example: EX_AGG, tip: t.c3.tip,
      },
      { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: WRONG_M2, options: opts(t.m2.opts, t.m2.correct) },
      { kind: 'sql', id: 's1', prompt: t.s1.prompt, starter: S1_START, solution: S1, ordered: true, hints: t.s1.hints },
      { kind: 'sql', id: 's2', prompt: t.s2.prompt, solution: S2, ordered: true, hints: t.s2.hints },
      { kind: 'sql', id: 's3', prompt: t.s3.prompt, solution: S3, ordered: true, hints: t.s3.hints },
      { kind: 'sql', id: 's4', prompt: t.s4.prompt, solution: S4, ordered: true, hints: t.s4.hints },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt = build({
  title: 'Três ou mais tabelas e relação N-N',
  subtitle: 'Encadear junções e atravessar a tabela de ligação',
  objectives: [
    'Encadear três ou mais tabelas, com um JOIN e um ON para cada tabela nova',
    'Explicar a relação muitos para muitos e o papel da tabela de ligação (pedidos)',
    'Evitar colunas ambíguas e contagem inflada depois de juntar (COUNT DISTINCT)',
    'Manter linhas sem par numa cadeia de junções, usando LEFT JOIN em todos os degraus',
  ],
  src: ['SQLite: SELECT e junções', 'PostgreSQL: expressões de tabela (JOIN)', 'PostgreSQL: tutorial de junções', 'PostgreSQL: chaves estrangeiras'],
  fox: 'Um pedido do café só guarda números: quem comprou e o que comprou. A dona quer ler nomes, e eles moram em outras duas tabelas. Hoje vamos juntar tudo numa lista só.',
  c1: {
    title: 'Encadear JOINs: uma tabela por vez',
    body: [
      'Para juntar três tabelas, encadeie os JOINs: um `JOIN` para cada tabela nova, cada um com o **seu próprio** `ON`. Pense em degraus: primeiro pedidos com clientes; o resultado dessa junção vira a "esquerda", e o próximo JOIN acrescenta produtos. Com N tabelas, são N - 1 junções.',
      'Por que fazer isso? Porque a informação está espalhada. O pedido guarda só números (`cliente_id` e `produto_id`). O nome do cliente está em `clientes` e o do produto em `produtos`. Para uma lista que a dona consiga ler, é preciso buscar os nomes nas duas tabelas.',
      'Cuidado com o `nome`: as duas tabelas têm uma coluna com esse nome. Sem o apelido da tabela na frente (`c.nome`, `pr.nome`), o banco reclama de coluna ambígua. E use `AS` para dar um título diferente a cada uma, senão o resultado terá duas colunas chamadas nome.',
      'A tabela do `FROM` costuma ser a que guarda as chaves estrangeiras, aqui `pedidos`, porque dela partem os dois caminhos.',
    ],
    tip: 'Leia cada ON em voz alta: "o id do cliente é igual ao cliente_id do pedido". Se a frase não faz sentido, a ligação está errada.',
  },
  c2: {
    title: 'Relação N-N e a tabela de ligação',
    body: [
      'Um cliente compra vários produtos, e um produto é comprado por vários clientes. Essa relação **muitos para muitos** (N-N) não cabe em duas tabelas: onde guardar "Ana comprou café, brigadeiro e chá"? Numa célula só, ficaria impossível de consultar.',
      'A solução é uma **tabela de ligação**. Aqui é `pedidos`: cada linha tem um `cliente_id` e um `produto_id`, uma chave estrangeira para cada lado, mais dados da própria relação (`quantidade`, `data`, `status`). Cada pedido é um par cliente e produto.',
      'Para atravessar a relação, passa-se sempre pela tabela de ligação: cliente, pedidos, produto. Por isso consultas N-N têm pelo menos três tabelas. O exemplo conta quantos produtos diferentes cada cliente já provou.',
      'Repare no `COUNT(DISTINCT ...)`. Se Ana pedisse o mesmo café três vezes, `COUNT(*)` contaria 3 linhas, mas ela provou só 1 produto.',
    ],
    tip: 'Em outros bancos: a ideia é a mesma em qualquer banco relacional. Quem desenha o banco costuma criar a tabela de ligação com duas chaves estrangeiras (assunto do Mundo 5).',
  },
  c3: {
    title: 'Juntar primeiro, filtrar e somar depois',
    body: [
      'Com várias tabelas, a ordem lógica é a de sempre: o `FROM` com todos os `JOIN` monta uma tabela grande e temporária, depois vêm `WHERE`, `GROUP BY` e `SELECT`.',
      'No exemplo, cada linha montada é um pedido já com o preço do produto. Então `quantidade * preco` é o valor da linha, e `SUM` soma por categoria. Só entram os pedidos entregues.',
      'Atenção ao contar: depois de juntar, o cliente aparece uma vez por pedido. `COUNT(*)` conta pedidos. Para contar clientes de verdade, use `COUNT(DISTINCT c.id)`.',
      'Atenção ao LEFT JOIN em cadeia: para manter linhas sem par (como os produtos nunca pedidos), todo JOIN depois do LEFT precisa ser LEFT também. Um `JOIN` comum no meio da cadeia joga fora as linhas vazias.',
    ],
    tip: 'Se o resultado parecer estranho, rode a cadeia aos poucos: primeiro só o FROM com o primeiro JOIN, confira as linhas, e só então acrescente o próximo.',
  },
  q1: {
    question: 'Para ligar pedidos, clientes e produtos numa consulta só, quantos ON você escreve?',
    correct: 1,
    opts: [
      ['Um só, com todas as colunas', 'Um ON só liga um par de tabelas. Cada JOIN traz uma tabela nova e precisa da sua própria condição.'],
      ['Dois, um para cada JOIN', 'Isso. Três tabelas são duas junções, cada uma com o seu ON.'],
      ['Três, um para cada tabela', 'A tabela do FROM não tem ON, porque é o ponto de partida. Só as tabelas que entram com JOIN precisam de ON.'],
    ],
  },
  m1: {
    prompt: 'Essa consulta dá erro de "coluna ambígua". Qual é o diagnóstico?',
    correct: 0,
    opts: [
      ['A coluna nome existe em clientes e em produtos, e o banco não sabe qual usar. Escreva c.nome ou pr.nome', 'Isso. Sempre que duas tabelas têm uma coluna com o mesmo nome, ponha o apelido da tabela na frente.'],
      ['quantidade é uma palavra reservada do SQL', 'Não é. Quantidade é só uma coluna de pedidos e existe em uma tabela só.'],
      ['Falta um GROUP BY', 'GROUP BY só é necessário quando há agregação. Aqui o erro vem da coluna sem dono.'],
    ],
  },
  b1: {
    prompt: 'Monte a lista que a dona pediu: nome do cliente, nome do produto e quantidade, partindo dos pedidos.',
    explain: 'Cada JOIN traz uma tabela e o seu ON: o cliente se liga por cliente_id e o produto por produto_id, as duas chaves estrangeiras de pedidos.',
    why: {
      'c.id = ped.produto_id': 'Isso compara o id do cliente com o id do produto, que não têm relação. O cliente se liga por ped.cliente_id.',
      'pr.id = ped.cliente_id': 'Isso compara o id do produto com o do cliente. O produto se liga por ped.produto_id.',
    },
  },
  q2: {
    question: 'Qual é o papel da tabela pedidos entre clientes e produtos?',
    correct: 0,
    opts: [
      ['Tabela de ligação da relação N-N: tem uma chave estrangeira para cada lado e dados do próprio pedido', 'Isso. Ela transforma "muitos para muitos" em dois "um para muitos".'],
      ['É uma cópia da tabela de clientes com alguns campos a mais', 'Ela não repete os dados do cliente. Guarda só o cliente_id, que aponta para ele.'],
      ['Guarda os preços, porque a tabela produtos não tem preço', 'O preço está em produtos. Pedidos guarda a quantidade, a data e o status.'],
    ],
  },
  q3: {
    question: 'A dona queria saber quantos clientes compraram em cada cidade, mas Recife saiu com 7, e só há 3 clientes lá. Por quê?',
    correct: 0,
    opts: [
      ['Depois do JOIN, cada cliente aparece uma vez por pedido, e COUNT(*) conta pedidos. O certo é COUNT(DISTINCT c.id)', 'Isso. Os 3 clientes de Recife fizeram 7 pedidos juntos. COUNT(DISTINCT c.id) conta cada cliente uma vez.'],
      ['O GROUP BY soma errado', 'O GROUP BY agrupou certo. O que está inflado é a quantidade de linhas que ele recebe depois do JOIN.'],
      ['Faltou um WHERE para tirar os pedidos', 'Tirar pedidos mudaria o número, mas não resolve: um cliente com 2 pedidos entregues ainda contaria 2.'],
    ],
  },
  m2: {
    prompt: 'A dona quer TODOS os produtos, mesmo os que ninguém pediu, junto com o nome de quem comprou. Mas Croissant e Cookie de Chocolate sumiram. Por quê?',
    correct: 1,
    opts: [
      ['O LEFT JOIN não funciona com três tabelas', 'Funciona. O problema é outro: o que vem depois dele.'],
      ['O segundo JOIN é um JOIN comum e descarta as linhas em que o cliente está vazio. Precisa ser LEFT JOIN também', 'Isso. Croissant e Cookie ficam com pedido vazio, e o JOIN comum exige cliente: sem par, a linha cai.'],
      ['Falta um DISTINCT', 'DISTINCT remove repetidas e nunca devolve uma linha que já tinha sido descartada.'],
    ],
  },
  s1: {
    prompt: 'Quem pediu **Café Expresso**? Mostre o nome do cliente e a data do pedido, em ordem de data. A consulta inicial já liga pedidos a clientes; falta chegar ao produto.',
    hints: [
      'Acrescente um segundo JOIN, agora com produtos, ligando pr.id a ped.produto_id.',
      "O filtro vai no WHERE (pr.nome = 'Café Expresso'), antes do ORDER BY.",
      "`SELECT c.nome, ped.data FROM pedidos ped JOIN clientes c ON c.id = ped.cliente_id JOIN produtos pr ON pr.id = ped.produto_id WHERE pr.nome = 'Café Expresso' ORDER BY ped.data;`",
    ],
  },
  s2: {
    prompt: 'Receita por cidade: quanto cada cidade gerou em pedidos **entregues** (quantidade vezes preço)? Mostre **cidade** e a soma como **receita**, da maior para a menor.',
    hints: [
      'O valor está espalhado: a cidade em clientes, o preço em produtos e a quantidade em pedidos. São três tabelas.',
      "Valor de cada linha: ped.quantidade * pr.preco. Some com SUM, agrupe por c.cidade e filtre ped.status = 'entregue'.",
      "`SELECT c.cidade, SUM(ped.quantidade * pr.preco) AS receita FROM pedidos ped JOIN clientes c ON c.id = ped.cliente_id JOIN produtos pr ON pr.id = ped.produto_id WHERE ped.status = 'entregue' GROUP BY c.cidade ORDER BY receita DESC;`",
    ],
  },
  s3: {
    prompt: 'Alcance das categorias: quantos clientes **diferentes** já pediram cada categoria? Mostre **categoria** e a contagem como **compradores**, do maior para o menor e, em empate, pela categoria.',
    hints: [
      'Junte pedidos com produtos para saber a categoria de cada pedido.',
      'Um cliente pode pedir duas bebidas, mas só conta uma vez: use COUNT(DISTINCT ped.cliente_id).',
      '`SELECT pr.categoria, COUNT(DISTINCT ped.cliente_id) AS compradores FROM pedidos ped JOIN produtos pr ON pr.id = ped.produto_id GROUP BY pr.categoria ORDER BY compradores DESC, pr.categoria;`',
    ],
  },
  s4: {
    prompt: 'Mapa dos doces: liste cada produto da categoria **Doce** com o nome de quem o pediu, **incluindo** os doces que ninguém pediu (cliente vazio). Mostre **produto_nome** e **cliente_nome**, ordenados pelo produto e depois pelo cliente.',
    hints: [
      'Parta de produtos, para que nenhum doce seja perdido, e use LEFT JOIN para pedidos.',
      'O segundo JOIN, para clientes, também precisa ser LEFT JOIN.',
      "`SELECT pr.nome AS produto_nome, c.nome AS cliente_nome FROM produtos pr LEFT JOIN pedidos ped ON ped.produto_id = pr.id LEFT JOIN clientes c ON c.id = ped.cliente_id WHERE pr.categoria = 'Doce' ORDER BY pr.nome, c.nome;`",
    ],
  },
  recap: [
    'Para juntar N tabelas, encadeie N - 1 JOINs, cada um com o seu ON. Ponha o apelido da tabela em colunas de mesmo nome, como nome.',
    'Relação N-N pede uma tabela de ligação com uma chave estrangeira para cada lado. Aqui, pedidos liga clientes e produtos.',
    'Depois de juntar, uma linha pode se repetir por pedido. Para contar clientes ou produtos de verdade, use COUNT(DISTINCT ...).',
    'Para manter linhas sem par numa cadeia, todos os JOINs depois do primeiro LEFT também precisam ser LEFT.',
  ],
});

const en = build({
  title: 'Three or more tables and N-N relationships',
  subtitle: 'Chaining joins and crossing the link table',
  objectives: [
    'Chain three or more tables, with one JOIN and one ON for each new table',
    'Explain the many-to-many relationship and the role of the link table (orders)',
    'Avoid ambiguous columns and inflated counts after joining (COUNT DISTINCT)',
    'Keep rows without a match in a chain of joins, using LEFT JOIN at every step',
  ],
  src: ['SQLite: SELECT and joins', 'PostgreSQL: table expressions (JOIN)', 'PostgreSQL: joins tutorial', 'PostgreSQL: foreign keys'],
  fox: 'An order at the café only stores numbers: who bought and what they bought. The owner wants to read names, and they live in two other tables. Today we will join everything into one list.',
  c1: {
    title: 'Chaining JOINs: one table at a time',
    body: [
      'To join three tables, chain the JOINs: one `JOIN` for each new table, each with **its own** `ON`. Think of steps: first orders with customers; the result of that join becomes the "left", and the next JOIN adds products. With N tables, you need N - 1 joins.',
      'Why do this? Because the information is spread out. An order stores only numbers (`cliente_id` and `produto_id`). The customer name is in `clientes` and the product name in `produtos`. For a list the owner can read, you need to fetch the names from both tables.',
      'Careful with `nome`: both tables have a column with that name. Without the table alias in front (`c.nome`, `pr.nome`), the database complains about an ambiguous column. And use `AS` to give each one a different title, or the result will have two columns called name.',
      'The table in `FROM` is usually the one that holds the foreign keys, here `pedidos`, because both paths start from it.',
    ],
    tip: 'Read each ON out loud: "the customer id equals the order customer_id". If the sentence makes no sense, the link is wrong.',
  },
  c2: {
    title: 'N-N relationship and the link table',
    body: [
      'A customer buys many products, and a product is bought by many customers. This **many-to-many** (N-N) relationship does not fit in two tables: where do you store "Ana bought coffee, brigadeiro and tea"? In a single cell, it would be impossible to query.',
      'The solution is a **link table**. Here it is `pedidos`: each row has a `cliente_id` and a `produto_id`, one foreign key for each side, plus data about the relationship itself (`quantidade`, `data`, `status`). Each order is a pair of customer and product.',
      'To cross the relationship, you always go through the link table: customer, orders, product. That is why N-N queries have at least three tables. The example counts how many different products each customer has tried.',
      'Notice `COUNT(DISTINCT ...)`. If Ana ordered the same coffee three times, `COUNT(*)` would count 3 rows, but she tried only 1 product.',
    ],
    tip: 'In other databases: the idea is the same in any relational database. Whoever designs the database usually creates the link table with two foreign keys (a topic for World 5).',
  },
  c3: {
    title: 'Join first, filter and add up later',
    body: [
      'With several tables, the logical order is the usual one: `FROM` with all the `JOIN`s builds one big temporary table, then come `WHERE`, `GROUP BY` and `SELECT`.',
      'In the example, each row built is an order already with the product price. So `quantidade * preco` is the line value, and `SUM` adds it up per category. Only delivered orders count.',
      'Watch out when counting: after joining, the customer appears once per order. `COUNT(*)` counts orders. To really count customers, use `COUNT(DISTINCT c.id)`.',
      'Watch out for a chain of LEFT JOINs: to keep rows with no match (like products never ordered), every JOIN after the LEFT must be LEFT too. A plain `JOIN` in the middle of the chain throws away the empty rows.',
    ],
    tip: 'If the result looks strange, run the chain bit by bit: first only the FROM with the first JOIN, check the rows, and only then add the next one.',
  },
  q1: {
    question: 'To link orders, customers and products in a single query, how many ON clauses do you write?',
    correct: 1,
    opts: [
      ['Just one, with all the columns', 'One ON links only one pair of tables. Each JOIN brings a new table and needs its own condition.'],
      ['Two, one for each JOIN', 'Yes. Three tables means two joins, each with its own ON.'],
      ['Three, one for each table', 'The FROM table has no ON, because it is the starting point. Only tables that come in with JOIN need an ON.'],
    ],
  },
  m1: {
    prompt: 'This query gives an "ambiguous column" error. What is the diagnosis?',
    correct: 0,
    opts: [
      ['The column nome exists in clientes and in produtos, and the database does not know which one to use. Write c.nome or pr.nome', 'Yes. Whenever two tables have a column with the same name, put the table alias in front.'],
      ['quantidade is a reserved word in SQL', 'It is not. Quantidade is just a column of pedidos and exists in only one table.'],
      ['A GROUP BY is missing', 'GROUP BY is only needed when there is an aggregate. Here the error comes from a column with no owner.'],
    ],
  },
  b1: {
    prompt: 'Build the list the owner asked for: customer name, product name and quantity, starting from the orders.',
    explain: 'Each JOIN brings one table and its ON: the customer links through cliente_id and the product through produto_id, the two foreign keys of pedidos.',
    why: {
      'c.id = ped.produto_id': 'This compares the customer id with the product id, which are unrelated. The customer links through ped.cliente_id.',
      'pr.id = ped.cliente_id': 'This compares the product id with the customer id. The product links through ped.produto_id.',
    },
  },
  q2: {
    question: 'What is the role of the pedidos table between clientes and produtos?',
    correct: 0,
    opts: [
      ['Link table of the N-N relationship: it has a foreign key for each side and data about the order itself', 'Yes. It turns "many to many" into two "one to many" relationships.'],
      ['It is a copy of the customers table with a few extra fields', 'It does not repeat the customer data. It stores only the cliente_id, which points to it.'],
      ['It stores prices, because the products table has no price', 'The price is in produtos. Pedidos stores the quantity, the date and the status.'],
    ],
  },
  q3: {
    question: 'The owner wanted to know how many customers bought in each city, but Recife came out as 7, and there are only 3 customers there. Why?',
    correct: 0,
    opts: [
      ['After the JOIN, each customer appears once per order, and COUNT(*) counts orders. The right way is COUNT(DISTINCT c.id)', 'Yes. The 3 customers in Recife made 7 orders together. COUNT(DISTINCT c.id) counts each customer once.'],
      ['GROUP BY adds wrongly', 'GROUP BY grouped correctly. What is inflated is the number of rows it receives after the JOIN.'],
      ['A WHERE was missing to remove orders', 'Removing orders would change the number, but would not fix it: a customer with 2 delivered orders would still count 2.'],
    ],
  },
  m2: {
    prompt: 'The owner wants ALL products, even those nobody ordered, together with the name of who bought. But Croissant and Cookie de Chocolate disappeared. Why?',
    correct: 1,
    opts: [
      ['LEFT JOIN does not work with three tables', 'It does work. The problem is something else: what comes after it.'],
      ['The second JOIN is a plain JOIN and drops the rows where the customer is empty. It must be a LEFT JOIN too', 'Yes. Croissant and Cookie get an empty order, and the plain JOIN demands a customer: with no match, the row is dropped.'],
      ['A DISTINCT is missing', 'DISTINCT removes repeated rows and never brings back a row that was already dropped.'],
    ],
  },
  s1: {
    prompt: 'Who ordered **Café Expresso**? Show the customer name and the order date, sorted by date. The starting query already links orders to customers; you still need to reach the product.',
    hints: [
      'Add a second JOIN, now with produtos, linking pr.id to ped.produto_id.',
      "The filter goes in WHERE (pr.nome = 'Café Expresso'), before ORDER BY.",
      "`SELECT c.nome, ped.data FROM pedidos ped JOIN clientes c ON c.id = ped.cliente_id JOIN produtos pr ON pr.id = ped.produto_id WHERE pr.nome = 'Café Expresso' ORDER BY ped.data;`",
    ],
  },
  s2: {
    prompt: 'Revenue per city: how much did each city generate in **delivered** orders (quantity times price)? Show **cidade** and the sum as **receita**, from highest to lowest.',
    hints: [
      'The values are spread out: the city in clientes, the price in produtos and the quantity in pedidos. That is three tables.',
      "Value of each row: ped.quantidade * pr.preco. Add with SUM, group by c.cidade and filter ped.status = 'entregue'.",
      "`SELECT c.cidade, SUM(ped.quantidade * pr.preco) AS receita FROM pedidos ped JOIN clientes c ON c.id = ped.cliente_id JOIN produtos pr ON pr.id = ped.produto_id WHERE ped.status = 'entregue' GROUP BY c.cidade ORDER BY receita DESC;`",
    ],
  },
  s3: {
    prompt: 'Category reach: how many **different** customers have ordered each category? Show **categoria** and the count as **compradores**, from highest to lowest and, on a tie, by category.',
    hints: [
      'Join pedidos with produtos to know the category of each order.',
      'A customer may order two drinks but counts only once: use COUNT(DISTINCT ped.cliente_id).',
      '`SELECT pr.categoria, COUNT(DISTINCT ped.cliente_id) AS compradores FROM pedidos ped JOIN produtos pr ON pr.id = ped.produto_id GROUP BY pr.categoria ORDER BY compradores DESC, pr.categoria;`',
    ],
  },
  s4: {
    prompt: 'Dessert map: list each product in the **Doce** category with the name of who ordered it, **including** the desserts nobody ordered (empty customer). Show **produto_nome** and **cliente_nome**, sorted by product and then by customer.',
    hints: [
      'Start from produtos, so no dessert is lost, and use LEFT JOIN to pedidos.',
      'The second JOIN, to clientes, must also be a LEFT JOIN.',
      "`SELECT pr.nome AS produto_nome, c.nome AS cliente_nome FROM produtos pr LEFT JOIN pedidos ped ON ped.produto_id = pr.id LEFT JOIN clientes c ON c.id = ped.cliente_id WHERE pr.categoria = 'Doce' ORDER BY pr.nome, c.nome;`",
    ],
  },
  recap: [
    'To join N tables, chain N - 1 JOINs, each with its own ON. Put the table alias on columns with the same name, like nome.',
    'An N-N relationship needs a link table with a foreign key for each side. Here, pedidos links clientes and produtos.',
    'After joining, a row can repeat per order. To really count customers or products, use COUNT(DISTINCT ...).',
    'To keep rows with no match in a chain, every JOIN after the first LEFT must also be LEFT.',
  ],
});

const es = build({
  title: 'Tres o más tablas y relación N-N',
  subtitle: 'Encadenar uniones y cruzar la tabla de enlace',
  objectives: [
    'Encadenar tres o más tablas, con un JOIN y un ON por cada tabla nueva',
    'Explicar la relación muchos a muchos y el papel de la tabla de enlace (pedidos)',
    'Evitar columnas ambiguas y conteos inflados después de unir (COUNT DISTINCT)',
    'Mantener filas sin pareja en una cadena de uniones, usando LEFT JOIN en cada escalón',
  ],
  src: ['SQLite: SELECT y uniones', 'PostgreSQL: expresiones de tabla (JOIN)', 'PostgreSQL: tutorial de uniones', 'PostgreSQL: claves foráneas'],
  fox: 'Un pedido del café solo guarda números: quién compró y qué compró. La dueña quiere leer nombres, y esos viven en otras dos tablas. Hoy vamos a unir todo en una sola lista.',
  c1: {
    title: 'Encadenar JOINs: una tabla a la vez',
    body: [
      'Para unir tres tablas, encadena los JOINs: un `JOIN` por cada tabla nueva, cada uno con **su propio** `ON`. Piensa en escalones: primero pedidos con clientes; el resultado de esa unión pasa a ser la "izquierda", y el siguiente JOIN agrega productos. Con N tablas, son N - 1 uniones.',
      '¿Por qué hacerlo? Porque la información está repartida. El pedido guarda solo números (`cliente_id` y `produto_id`). El nombre del cliente está en `clientes` y el del producto en `produtos`. Para una lista que la dueña pueda leer, hay que traer los nombres de las dos tablas.',
      'Cuidado con `nome`: las dos tablas tienen una columna con ese nombre. Sin el alias de la tabla delante (`c.nome`, `pr.nome`), el banco se queja de columna ambigua. Y usa `AS` para dar un título distinto a cada una, o el resultado tendrá dos columnas llamadas nombre.',
      'La tabla del `FROM` suele ser la que guarda las claves foráneas, aquí `pedidos`, porque de ella parten los dos caminos.',
    ],
    tip: 'Lee cada ON en voz alta: "el id del cliente es igual al cliente_id del pedido". Si la frase no tiene sentido, la unión está mal.',
  },
  c2: {
    title: 'Relación N-N y la tabla de enlace',
    body: [
      'Un cliente compra muchos productos, y un producto es comprado por muchos clientes. Esta relación **muchos a muchos** (N-N) no cabe en dos tablas: ¿dónde guardar "Ana compró café, brigadeiro y té"? En una sola celda sería imposible de consultar.',
      'La solución es una **tabla de enlace**. Aquí es `pedidos`: cada fila tiene un `cliente_id` y un `produto_id`, una clave foránea para cada lado, además de datos de la relación misma (`quantidade`, `data`, `status`). Cada pedido es una pareja cliente y producto.',
      'Para cruzar la relación se pasa siempre por la tabla de enlace: cliente, pedidos, producto. Por eso las consultas N-N tienen al menos tres tablas. El ejemplo cuenta cuántos productos distintos ha probado cada cliente.',
      'Fíjate en `COUNT(DISTINCT ...)`. Si Ana pidiera el mismo café tres veces, `COUNT(*)` contaría 3 filas, pero ella probó solo 1 producto.',
    ],
    tip: 'En otros bancos: la idea es la misma en cualquier banco relacional. Quien diseña la base suele crear la tabla de enlace con dos claves foráneas (tema del Mundo 5).',
  },
  c3: {
    title: 'Unir primero, filtrar y sumar después',
    body: [
      'Con varias tablas, el orden lógico es el de siempre: el `FROM` con todos los `JOIN` arma una tabla grande y temporal, y luego vienen `WHERE`, `GROUP BY` y `SELECT`.',
      'En el ejemplo, cada fila armada es un pedido que ya trae el precio del producto. Entonces `quantidade * preco` es el valor de la fila, y `SUM` suma por categoría. Solo entran los pedidos entregados.',
      'Atención al contar: después de unir, el cliente aparece una vez por pedido. `COUNT(*)` cuenta pedidos. Para contar clientes de verdad, usa `COUNT(DISTINCT c.id)`.',
      'Atención a los LEFT JOIN encadenados: para mantener filas sin pareja (como los productos nunca pedidos), todo JOIN después del LEFT debe ser LEFT también. Un `JOIN` común en medio de la cadena descarta las filas vacías.',
    ],
    tip: 'Si el resultado se ve raro, ejecuta la cadena de a poco: primero solo el FROM con el primer JOIN, revisa las filas, y solo después agrega el siguiente.',
  },
  q1: {
    question: 'Para unir pedidos, clientes y productos en una sola consulta, ¿cuántos ON escribes?',
    correct: 1,
    opts: [
      ['Uno solo, con todas las columnas', 'Un solo ON une solo un par de tablas. Cada JOIN trae una tabla nueva y necesita su propia condición.'],
      ['Dos, uno por cada JOIN', 'Así es. Tres tablas son dos uniones, cada una con su ON.'],
      ['Tres, uno por cada tabla', 'La tabla del FROM no lleva ON, porque es el punto de partida. Solo las tablas que entran con JOIN necesitan ON.'],
    ],
  },
  m1: {
    prompt: 'Esta consulta da un error de "columna ambigua". ¿Cuál es el diagnóstico?',
    correct: 0,
    opts: [
      ['La columna nome existe en clientes y en produtos, y el banco no sabe cuál usar. Escribe c.nome o pr.nome', 'Así es. Siempre que dos tablas tengan una columna con el mismo nombre, pon el alias de la tabla delante.'],
      ['quantidade es una palabra reservada de SQL', 'No lo es. Quantidade es solo una columna de pedidos y existe en una sola tabla.'],
      ['Falta un GROUP BY', 'GROUP BY solo hace falta cuando hay una agregación. Aquí el error viene de una columna sin dueño.'],
    ],
  },
  b1: {
    prompt: 'Arma la lista que pidió la dueña: nombre del cliente, nombre del producto y cantidad, partiendo de los pedidos.',
    explain: 'Cada JOIN trae una tabla y su ON: el cliente se une por cliente_id y el producto por produto_id, las dos claves foráneas de pedidos.',
    why: {
      'c.id = ped.produto_id': 'Esto compara el id del cliente con el id del producto, que no tienen relación. El cliente se une por ped.cliente_id.',
      'pr.id = ped.cliente_id': 'Esto compara el id del producto con el del cliente. El producto se une por ped.produto_id.',
    },
  },
  q2: {
    question: '¿Cuál es el papel de la tabla pedidos entre clientes y productos?',
    correct: 0,
    opts: [
      ['Tabla de enlace de la relación N-N: tiene una clave foránea para cada lado y datos del pedido mismo', 'Así es. Convierte "muchos a muchos" en dos relaciones "uno a muchos".'],
      ['Es una copia de la tabla de clientes con algunos campos más', 'No repite los datos del cliente. Guarda solo el cliente_id, que apunta a él.'],
      ['Guarda los precios, porque la tabla productos no tiene precio', 'El precio está en productos. Pedidos guarda la cantidad, la fecha y el estado.'],
    ],
  },
  q3: {
    question: 'La dueña quería saber cuántos clientes compraron en cada ciudad, pero Recife salió con 7, y allí solo hay 3 clientes. ¿Por qué?',
    correct: 0,
    opts: [
      ['Después del JOIN, cada cliente aparece una vez por pedido, y COUNT(*) cuenta pedidos. Lo correcto es COUNT(DISTINCT c.id)', 'Así es. Los 3 clientes de Recife hicieron 7 pedidos entre todos. COUNT(DISTINCT c.id) cuenta cada cliente una vez.'],
      ['El GROUP BY suma mal', 'El GROUP BY agrupó bien. Lo inflado es la cantidad de filas que recibe después del JOIN.'],
      ['Faltó un WHERE para quitar pedidos', 'Quitar pedidos cambiaría el número, pero no lo arregla: un cliente con 2 pedidos entregados seguiría contando 2.'],
    ],
  },
  m2: {
    prompt: 'La dueña quiere TODOS los productos, incluso los que nadie pidió, junto con el nombre de quien compró. Pero Croissant y Cookie de Chocolate desaparecieron. ¿Por qué?',
    correct: 1,
    opts: [
      ['LEFT JOIN no funciona con tres tablas', 'Sí funciona. El problema es otro: lo que viene después.'],
      ['El segundo JOIN es un JOIN común y descarta las filas en que el cliente está vacío. Debe ser LEFT JOIN también', 'Así es. Croissant y Cookie quedan con pedido vacío, y el JOIN común exige cliente: sin pareja, la fila cae.'],
      ['Falta un DISTINCT', 'DISTINCT quita repetidas y nunca devuelve una fila que ya fue descartada.'],
    ],
  },
  s1: {
    prompt: '¿Quién pidió **Café Expresso**? Muestra el nombre del cliente y la fecha del pedido, en orden de fecha. La consulta inicial ya une pedidos con clientes; falta llegar al producto.',
    hints: [
      'Agrega un segundo JOIN, ahora con produtos, uniendo pr.id con ped.produto_id.',
      "El filtro va en el WHERE (pr.nome = 'Café Expresso'), antes del ORDER BY.",
      "`SELECT c.nome, ped.data FROM pedidos ped JOIN clientes c ON c.id = ped.cliente_id JOIN produtos pr ON pr.id = ped.produto_id WHERE pr.nome = 'Café Expresso' ORDER BY ped.data;`",
    ],
  },
  s2: {
    prompt: 'Ingresos por ciudad: ¿cuánto generó cada ciudad en pedidos **entregados** (cantidad por precio)? Muestra **cidade** y la suma como **receita**, de mayor a menor.',
    hints: [
      'Los valores están repartidos: la ciudad en clientes, el precio en produtos y la cantidad en pedidos. Son tres tablas.',
      "Valor de cada fila: ped.quantidade * pr.preco. Suma con SUM, agrupa por c.cidade y filtra ped.status = 'entregue'.",
      "`SELECT c.cidade, SUM(ped.quantidade * pr.preco) AS receita FROM pedidos ped JOIN clientes c ON c.id = ped.cliente_id JOIN produtos pr ON pr.id = ped.produto_id WHERE ped.status = 'entregue' GROUP BY c.cidade ORDER BY receita DESC;`",
    ],
  },
  s3: {
    prompt: 'Alcance de las categorías: ¿cuántos clientes **distintos** han pedido cada categoría? Muestra **categoria** y el conteo como **compradores**, de mayor a menor y, en empate, por categoría.',
    hints: [
      'Une pedidos con produtos para saber la categoría de cada pedido.',
      'Un cliente puede pedir dos bebidas, pero cuenta una sola vez: usa COUNT(DISTINCT ped.cliente_id).',
      '`SELECT pr.categoria, COUNT(DISTINCT ped.cliente_id) AS compradores FROM pedidos ped JOIN produtos pr ON pr.id = ped.produto_id GROUP BY pr.categoria ORDER BY compradores DESC, pr.categoria;`',
    ],
  },
  s4: {
    prompt: 'Mapa de los dulces: lista cada producto de la categoría **Doce** con el nombre de quien lo pidió, **incluyendo** los dulces que nadie pidió (cliente vacío). Muestra **produto_nome** y **cliente_nome**, ordenados por producto y luego por cliente.',
    hints: [
      'Parte de produtos, para no perder ningún dulce, y usa LEFT JOIN hacia pedidos.',
      'El segundo JOIN, hacia clientes, también debe ser LEFT JOIN.',
      "`SELECT pr.nome AS produto_nome, c.nome AS cliente_nome FROM produtos pr LEFT JOIN pedidos ped ON ped.produto_id = pr.id LEFT JOIN clientes c ON c.id = ped.cliente_id WHERE pr.categoria = 'Doce' ORDER BY pr.nome, c.nome;`",
    ],
  },
  recap: [
    'Para unir N tablas, encadena N - 1 JOINs, cada uno con su ON. Pon el alias de la tabla en columnas con el mismo nombre, como nome.',
    'Una relación N-N pide una tabla de enlace con una clave foránea para cada lado. Aquí, pedidos une clientes y productos.',
    'Después de unir, una fila puede repetirse por pedido. Para contar clientes o productos de verdad, usa COUNT(DISTINCT ...).',
    'Para mantener filas sin pareja en una cadena, todos los JOINs después del primer LEFT también deben ser LEFT.',
  ],
});

export const lesson: LocalizedLesson = { number: 17, pt, en, es };
