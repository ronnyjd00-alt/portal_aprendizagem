import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 15: armadilhas de JOIN (linhas multiplicadas, filtro no ON x WHERE, contar errado).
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
  'https://www.sqlite.org/lang_aggfunc.html',
  'https://www.postgresql.org/docs/current/queries-table-expressions.html',
  'https://www.postgresql.org/docs/current/tutorial-agg.html',
];

const opts = (o: Opt[], correct: number) =>
  o.map(([text, why], i) => (i === correct ? { text, why, correct: true } : { text, why }));

const ON_PENDENTE =
  "SELECT c.nome, p.id AS pedido_id FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'pendente';";
const WHERE_PENDENTE =
  "SELECT c.nome, p.id AS pedido_id\nFROM clientes c\nLEFT JOIN pedidos p ON p.cliente_id = c.id\nWHERE p.status = 'pendente';";

function build(t: T): Lesson {
  return {
    id: 'sql-w1-p15',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC_URLS.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body,
        example: 'SELECT c.nome, p.id AS pedido_id FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id ORDER BY c.nome, p.id;',
        tip: t.c1.tip,
      },
      {
        kind: 'choice', id: 'q3', question: t.q3.question,
        code: 'SELECT AVG(c.idade) AS idade_media\nFROM clientes c\nINNER JOIN pedidos p ON p.cliente_id = c.id;',
        options: opts(t.q3.opts, 0),
      },
      {
        kind: 'mistake', id: 'm1', prompt: t.m1.prompt,
        wrongCode: 'SELECT c.cidade, COUNT(*) AS total FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.cidade;',
        options: opts(t.m1.opts, 0),
      },
      {
        kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body,
        syntax: 'LEFT JOIN d ON d.e_id = e.id AND d.coluna = valor',
        example: ON_PENDENTE,
        tip: t.c2.tip,
      },
      { kind: 'choice', id: 'q2', question: t.q2.question, code: WHERE_PENDENTE, options: opts(t.q2.opts, 1) },
      {
        kind: 'mistake', id: 'm2', prompt: t.m2.prompt,
        wrongCode: 'SELECT pr.nome, COUNT(*) AS total FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id GROUP BY pr.id, pr.nome;',
        options: opts(t.m2.opts, 1),
      },
      {
        kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body,
        syntax: 'COUNT(*)  COUNT(coluna)  COUNT(DISTINCT coluna)',
        example: 'SELECT pr.nome, COUNT(p.id) AS qtd_pedidos FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id GROUP BY pr.id, pr.nome;',
        tip: t.c3.tip,
      },
      {
        kind: 'choice', id: 'q1', question: t.q1.question,
        code: 'SELECT COUNT(*) FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id WHERE c.nome = \'Ana\';',
        options: opts(t.q1.opts, 2),
      },
      {
        kind: 'build', id: 'b1', prompt: t.b1.prompt,
        answer: ['SELECT', 'c.nome', ',', 'COUNT(p.id)', 'AS', 'qtd_pedidos', 'FROM', 'clientes', 'c', 'LEFT JOIN', 'pedidos', 'p', 'ON', 'p.cliente_id', '=', 'c.id', 'GROUP BY', 'c.id', ',', 'c.nome', ';'],
        distractors: ['COUNT(*)', 'WHERE'],
        distractorWhy: t.b1.why,
        explain: t.b1.explain,
      },
      {
        kind: 'sql', id: 's1', prompt: t.s1.prompt,
        solution: 'SELECT c.cidade, COUNT(DISTINCT c.id) AS clientes_ativos FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.cidade;',
        hints: t.s1.hints,
      },
      {
        kind: 'sql', id: 's2', prompt: t.s2.prompt, ordered: true,
        solution: "SELECT c.nome, SUM(pr.preco * p.quantidade) AS gasto FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id INNER JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY c.id, c.nome ORDER BY gasto DESC LIMIT 3;",
        hints: t.s2.hints,
      },
      {
        kind: 'sql', id: 's3', prompt: t.s3.prompt,
        solution: "SELECT c.nome, COUNT(p.id) AS qtd_pendentes FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'pendente' GROUP BY c.id, c.nome;",
        hints: t.s3.hints,
      },
      {
        kind: 'sql', id: 's4', prompt: t.s4.prompt,
        solution: "SELECT pr.nome, COALESCE(SUM(p.quantidade), 0) AS unidades FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id AND p.status = 'entregue' GROUP BY pr.id, pr.nome;",
        hints: t.s4.hints,
      },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt: T = {
  title: 'Armadilhas do JOIN',
  subtitle: 'Linhas multiplicadas, ON × WHERE e contas erradas',
  objectives: [
    'Reconhecer quando o JOIN multiplica linhas (um cliente com vários pedidos) e como isso estraga contagens e médias',
    'Escolher entre `ON` e `WHERE` num LEFT JOIN sem perder as linhas sem par',
    'Contar certo: `COUNT(*)`, `COUNT(coluna)` e `COUNT(DISTINCT coluna)` depois de um JOIN',
    'Ganhar o hábito de conferir o número de linhas antes e depois de juntar',
  ],
  src: ['SQLite: SELECT (junções)', 'SQLite: Funções de agregação', 'PostgreSQL: Tabelas juntadas (JOIN)', 'PostgreSQL: Tutorial, funções de agregação'],
  fox: 'Oi, aqui é a Rubi. Fiz um relatório juntando tabelas e os números saíram estranhos: clientes demais num lugar, produtos sumindo em outro. Vamos descobrir onde o JOIN me enganou.',
  c1: {
    title: 'Linhas multiplicadas',
    body: [
      'Um cliente pode ter **vários pedidos**. Quando você junta `clientes` com `pedidos`, a linha do cliente se **repete uma vez para cada pedido**. A Ana, que tem três pedidos, aparece três vezes. Isso é normal: o JOIN faz uma linha por par.',
      'O problema vem depois. Qualquer conta feita em cima desse resultado enxerga as linhas repetidas: `COUNT(*)` conta **pedidos**, e não clientes. `SUM` e `AVG` de uma coluna do cliente (como a idade) contam a Ana três vezes.',
      'Regra prática: depois de um JOIN, pergunte "uma linha agora representa o quê?". Aqui, um pedido. Se a pergunta é sobre clientes, é preciso lembrar que cada um pode vir várias vezes.',
      'Cuidado também com juntar tabelas sem ligação direta. Para relacionar `clientes` e `produtos`, o caminho passa por `pedidos`. Juntar as duas sem passar por ela gera o produto cartesiano.',
    ],
    tip: 'Hábito que salva relatórios: rode `SELECT COUNT(*) FROM clientes;` e compare com o número de linhas depois do JOIN. Se mudou sem você esperar, algo multiplicou ou removeu linhas.',
  },
  c2: {
    title: 'No LEFT JOIN, ON e WHERE não são iguais',
    body: [
      'No `INNER JOIN`, trocar um filtro de lugar entre `ON` e `WHERE` não muda nada. No `LEFT JOIN`, muda tudo. O `ON` decide **quem faz par** (quem não faz fica com NULL, mas continua na lista). O `WHERE` roda **depois** e apaga linhas do resultado, inclusive as que ficaram com NULL.',
      'Exemplo: a Rubi quer **todos** os clientes e, quando houver, o pedido pendente. Se ela escrever `WHERE p.status = \'pendente\'`, os clientes sem pedido pendente ficam com `p.status` vazio, o teste não dá verdadeiro e eles **somem**. O `LEFT JOIN` virou, na prática, um `INNER JOIN`.',
      'A regra: filtro sobre a tabela da **direita** que não deve eliminar ninguém vai no **ON**, com `AND`. Filtro sobre a tabela da **esquerda** (quais clientes quero ver) vai no **WHERE**, sem problema.',
      'E o contrário também vale: quando você usa `LEFT JOIN ... WHERE p.id IS NULL` para achar quem não tem, o `WHERE` está certo, porque ele quer justamente as linhas com NULL.',
    ],
    tip: 'Teste mental: "se um cliente não tiver par, ele ainda deve aparecer?". Se a resposta é sim, o filtro da tabela da direita não pode estar no WHERE.',
  },
  c3: {
    title: 'Contar certo depois do JOIN',
    body: [
      '`COUNT(*)` conta **linhas**, não importa o que tem dentro. Num `LEFT JOIN`, a linha de quem não tem par existe (com NULL), então `COUNT(*)` conta 1 para quem tem zero pedidos.',
      '`COUNT(coluna)` conta só as linhas em que a coluna **não é NULL**. Com `COUNT(p.id)`, quem não tem pedido dá 0, que é o certo.',
      '`COUNT(DISTINCT coluna)` conta valores diferentes. Use quando a mesma entidade se repete: `COUNT(DISTINCT c.id)` conta clientes, e não pedidos.',
      'Para somas e médias, use colunas da tabela que representa **cada linha** (aqui, `pedidos`): `SUM(pr.preco * p.quantidade)` está seguro. Somar uma coluna do cliente depois de juntar com pedidos soma o mesmo valor várias vezes.',
      'Ao agrupar depois de um JOIN, agrupe pelo `id` e pelo nome (`GROUP BY c.id, c.nome`). Assim, dois clientes com o mesmo nome não são misturados.',
    ],
    tip: 'Em outros bancos: o PostgreSQL e o SQL Server não aceitam uma coluna solta no SELECT que não esteja no GROUP BY (o SQLite deixa passar e escolhe um valor qualquer). Por isso colocamos `c.id` e `c.nome` no GROUP BY.',
  },
  q1: {
    question: 'A Ana tem 3 pedidos. Quanto devolve esta consulta?',
    opts: [
      ['1, porque existe um cliente chamado Ana', 'O `COUNT(*)` não conta clientes, conta linhas do resultado. E depois do JOIN, a Ana aparece uma vez por pedido.'],
      ['0, porque o INNER JOIN esconde a Ana', 'A Ana tem pedidos, então ela tem par e continua no resultado. O INNER JOIN só esconde quem não tem par.'],
      ['3, porque o JOIN gera uma linha por pedido da Ana e o `COUNT(*)` conta linhas', 'Isso. Para contar clientes, use `COUNT(DISTINCT c.id)`. Para contar pedidos, o `COUNT(*)` está certo.'],
    ],
  },
  q2: {
    question: 'A Rubi queria **todos** os clientes, mostrando o pedido pendente quando existir. O que acontece com os clientes sem pedido pendente nesta consulta?',
    opts: [
      ['Aparecem com `pedido_id` vazio, como esperado num LEFT JOIN', 'Seria assim se o filtro estivesse no `ON`. No `WHERE`, essas linhas são apagadas depois da junção.'],
      ['Somem: o `WHERE` descarta as linhas com NULL e o LEFT JOIN vira um INNER JOIN', 'Exato. `NULL = \'pendente\'` não é verdadeiro, então a linha cai fora. Para manter todos os clientes, o filtro de status vai para o `ON`, com `AND`.'],
      ['O banco devolve um erro, porque o WHERE não pode usar colunas da tabela da direita', 'Pode usar. O problema não é erro: é o resultado sair diferente do que a Rubi queria.'],
    ],
  },
  q3: {
    question: 'A Rubi quer a idade média dos **clientes**. Esta consulta dá o número certo?',
    opts: [
      ['Não: depois do JOIN, cada cliente aparece uma vez por pedido, então quem pede mais pesa mais na média', 'Isso. É uma média por pedido, não por cliente. A média dos clientes é `SELECT AVG(idade) FROM clientes;`, sem JOIN.'],
      ['Sim: o AVG sempre ignora as linhas repetidas', 'O AVG não sabe que as linhas são repetidas. Ele calcula a média de todas as linhas que recebe.'],
      ['Não: o AVG não funciona com INNER JOIN', 'Funciona com qualquer JOIN. O erro está em usar uma coluna do cliente depois de multiplicar as linhas dele.'],
    ],
  },
  m1: {
    prompt: 'A Rubi queria saber quantos **clientes** existem em cada cidade (que já fizeram pedido). O relatório mostra 7 para Recife, mas ela só tem 3 clientes lá. O que está errado?',
    opts: [
      ['O `COUNT(*)` conta linhas depois do JOIN, uma por pedido. Para contar clientes, o certo é `COUNT(DISTINCT c.id)`', 'Isso. Os 3 clientes de Recife fizeram 7 pedidos juntos, e é isso que o `COUNT(*)` contou.'],
      ['O INNER JOIN deveria ser LEFT JOIN', 'Trocar o tipo de JOIN não resolve: o problema é o que o `COUNT(*)` está contando, não quem fica no resultado.'],
      ['Falta um `WHERE` para limitar a cidade', 'O `GROUP BY c.cidade` já separa as cidades. O erro está no que é contado.'],
    ],
  },
  m2: {
    prompt: 'No relatório da Rubi, o Croissant aparece com `total = 1`, mas ninguém nunca pediu Croissant. Por quê?',
    opts: [
      ['O LEFT JOIN inventou um pedido para o Croissant', 'O LEFT JOIN não inventa nada: ele só completa com NULL a parte que não achou par.'],
      ['O `COUNT(*)` conta a linha do Croissant, mesmo ela só tendo NULL do lado do pedido. O certo é `COUNT(p.id)`', 'Exato. `COUNT(p.id)` ignora NULL, então quem não tem pedido dá 0. Esse erro passa despercebido, porque o resultado parece razoável.'],
      ['Falta o `DISTINCT` no GROUP BY', 'O `DISTINCT` não ajuda aqui. O que precisa mudar é a coluna contada, para uma que fique NULL quando não há par.'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta que mostra **todos os clientes** e quantos pedidos cada um fez, com 0 para quem nunca pediu.',
    explain: 'LEFT JOIN para manter todos os clientes e `COUNT(p.id)` para contar só os pedidos que existem. O agrupamento é por `c.id` e `c.nome`.',
    why: {
      'COUNT(*)': 'O `COUNT(*)` conta também a linha do cliente sem par, então daria 1 em vez de 0.',
      WHERE: 'Aqui não há filtro a fazer. A ligação entre as tabelas já está no ON.',
    },
  },
  s1: {
    prompt: 'A Rubi quer saber, por **cidade**, quantos clientes diferentes já fizeram pedido. Mostre a **cidade** e a coluna **clientes_ativos**.',
    hints: ['Junte `clientes` com `pedidos` e agrupe por cidade.', 'Cada cliente aparece uma vez por pedido: conte com `COUNT(DISTINCT c.id)`.', 'SELECT c.cidade, COUNT(DISTINCT c.id) AS clientes_ativos FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.cidade;'],
  },
  s2: {
    prompt: 'A Rubi quer premiar os **3 clientes que mais gastaram** em pedidos entregues. Mostre o **nome** e o total gasto, na coluna **gasto** (preço vezes quantidade, somado). Ordene do maior para o menor.',
    hints: ['Você precisa de três tabelas: `pedidos`, `clientes` e `produtos`. O valor de cada pedido é `pr.preco * p.quantidade`.', "Filtre `p.status = 'entregue'` no WHERE, agrupe por `c.id, c.nome`, ordene por `gasto DESC` e limite a 3.", "SELECT c.nome, SUM(pr.preco * p.quantidade) AS gasto FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id INNER JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY c.id, c.nome ORDER BY gasto DESC LIMIT 3;"],
  },
  s3: {
    prompt: 'A Rubi quer acompanhar os pedidos pendentes. Mostre **todos os clientes**, com a quantidade de pedidos pendentes de cada um na coluna **qtd_pendentes**. Quem não tem nenhum deve aparecer com 0.',
    hints: ['Para manter todos os clientes, parta de `clientes` com LEFT JOIN em `pedidos`.', "O filtro de status é sobre a tabela da direita: se ficar no WHERE, os clientes sem pendente somem. Coloque `AND p.status = 'pendente'` no ON e conte com `COUNT(p.id)`.", "SELECT c.nome, COUNT(p.id) AS qtd_pendentes FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'pendente' GROUP BY c.id, c.nome;"],
  },
  s4: {
    prompt: 'Para decidir o que repor, a Rubi quer ver **todos os produtos** com as **unidades** já entregues (soma das quantidades dos pedidos entregues). Produto sem nenhuma entrega deve aparecer com 0.',
    hints: ['Parta de `produtos` com LEFT JOIN em `pedidos`, e filtre o status entregue no ON.', 'A soma de quem não tem par é NULL. Para trocar por 0, envolva a soma com `COALESCE(SUM(...), 0)`.', "SELECT pr.nome, COALESCE(SUM(p.quantidade), 0) AS unidades FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id AND p.status = 'entregue' GROUP BY pr.id, pr.nome;"],
  },
  recap: [
    'O JOIN gera uma linha por par. Num vínculo um-para-muitos, o lado "um" (o cliente) se repete, e contas sobre ele ficam infladas.',
    'Para contar entidades depois de um JOIN, use `COUNT(DISTINCT id)`. Para contar linhas do lado direito, use `COUNT(p.id)`, que ignora NULL.',
    '`COUNT(*)` num LEFT JOIN conta também a linha sem par, e dá 1 onde o certo é 0.',
    'Num LEFT JOIN, filtro da tabela da direita vai no `ON`. No `WHERE`, ele apaga as linhas com NULL e o LEFT vira INNER.',
    'Confira sempre: compare o número de linhas antes e depois do JOIN. Mudança inesperada é sinal de multiplicação ou perda de linhas.',
  ],
};

const en: T = {
  title: 'JOIN Traps',
  subtitle: 'Multiplied rows, ON vs WHERE and wrong counts',
  objectives: [
    'Recognize when a JOIN multiplies rows (one customer with several orders) and how this ruins counts and averages',
    'Choose between `ON` and `WHERE` in a LEFT JOIN without losing the rows with no match',
    'Count correctly: `COUNT(*)`, `COUNT(column)` and `COUNT(DISTINCT column)` after a JOIN',
    'Build the habit of checking the number of rows before and after joining',
  ],
  src: ['SQLite: SELECT (joins)', 'SQLite: Aggregate functions', 'PostgreSQL: Joined tables (JOIN)', 'PostgreSQL: Tutorial, aggregate functions'],
  fox: 'Hi, Rubi here. I made a report joining tables and the numbers came out strange: too many customers in one place, products vanishing in another. Let us find out where the JOIN fooled me.',
  c1: {
    title: 'Multiplied rows',
    body: [
      'A customer can have **several orders**. When you join `clientes` with `pedidos`, the customer row is **repeated once for each order**. Ana, who has three orders, appears three times. This is normal: the JOIN makes one row per pair.',
      'The problem comes later. Any calculation on top of this result sees the repeated rows: `COUNT(*)` counts **orders**, not customers. `SUM` and `AVG` of a customer column (like age) count Ana three times.',
      'Practical rule: after a JOIN, ask "what does one row represent now?". Here, one order. If the question is about customers, remember that each one may come many times.',
      'Also be careful when joining tables that have no direct link. To relate `clientes` and `produtos`, the path goes through `pedidos`. Joining the two without going through it creates the Cartesian product.',
    ],
    tip: 'A habit that saves reports: run `SELECT COUNT(*) FROM clientes;` and compare it with the number of rows after the JOIN. If it changed when you did not expect it, something multiplied or removed rows.',
  },
  c2: {
    title: 'In a LEFT JOIN, ON and WHERE are not the same',
    body: [
      'In an `INNER JOIN`, moving a filter between `ON` and `WHERE` changes nothing. In a `LEFT JOIN`, it changes everything. `ON` decides **who matches** (rows that do not match get NULL, but stay on the list). `WHERE` runs **afterwards** and deletes rows from the result, including the ones that got NULL.',
      'Example: Rubi wants **all** customers and, when there is one, the pending order. If she writes `WHERE p.status = \'pendente\'`, customers without a pending order have an empty `p.status`, the test is not true and they **disappear**. The `LEFT JOIN` became, in practice, an `INNER JOIN`.',
      'The rule: a filter on the **right** table that must not eliminate anyone goes in the **ON**, with `AND`. A filter on the **left** table (which customers I want to see) goes in the **WHERE**, no problem.',
      'The opposite also holds: when you use `LEFT JOIN ... WHERE p.id IS NULL` to find who has none, the `WHERE` is right, because it wants exactly the rows with NULL.',
    ],
    tip: 'Mental test: "if a customer has no match, should it still appear?". If the answer is yes, the filter on the right table cannot be in the WHERE.',
  },
  c3: {
    title: 'Counting correctly after a JOIN',
    body: [
      '`COUNT(*)` counts **rows**, no matter what is inside them. In a `LEFT JOIN`, the row of someone with no match exists (with NULL), so `COUNT(*)` gives 1 to someone with zero orders.',
      '`COUNT(column)` counts only the rows where the column is **not NULL**. With `COUNT(p.id)`, someone with no orders gets 0, which is right.',
      '`COUNT(DISTINCT column)` counts different values. Use it when the same entity repeats: `COUNT(DISTINCT c.id)` counts customers, not orders.',
      'For sums and averages, use columns of the table that represents **each row** (here, `pedidos`): `SUM(pr.preco * p.quantidade)` is safe. Summing a customer column after joining with orders adds the same value several times.',
      'When grouping after a JOIN, group by the `id` and the name (`GROUP BY c.id, c.nome`). That way, two customers with the same name are not mixed.',
    ],
    tip: 'In other databases: PostgreSQL and SQL Server do not accept a loose column in the SELECT that is not in the GROUP BY (SQLite lets it pass and picks any value). That is why we put `c.id` and `c.nome` in the GROUP BY.',
  },
  q1: {
    question: 'Ana has 3 orders. What does this query return?',
    opts: [
      ['1, because there is one customer named Ana', '`COUNT(*)` does not count customers, it counts rows of the result. And after the JOIN, Ana appears once per order.'],
      ['0, because the INNER JOIN hides Ana', 'Ana has orders, so she has a match and stays in the result. INNER JOIN only hides those without a match.'],
      ['3, because the JOIN makes one row per order of Ana and `COUNT(*)` counts rows', 'Yes. To count customers, use `COUNT(DISTINCT c.id)`. To count orders, `COUNT(*)` is right.'],
    ],
  },
  q2: {
    question: 'Rubi wanted **all** customers, showing the pending order when there is one. What happens to customers without a pending order in this query?',
    opts: [
      ['They appear with an empty `pedido_id`, as expected in a LEFT JOIN', 'It would be like that if the filter were in the `ON`. In the `WHERE`, those rows are deleted after the join.'],
      ['They disappear: the `WHERE` drops rows with NULL and the LEFT JOIN becomes an INNER JOIN', 'Exactly. `NULL = \'pendente\'` is not true, so the row falls out. To keep all customers, the status filter goes in the `ON`, with `AND`.'],
      ['The database returns an error, because WHERE cannot use columns of the right table', 'It can. The problem is not an error: it is that the result differs from what Rubi wanted.'],
    ],
  },
  q3: {
    question: 'Rubi wants the average age of the **customers**. Does this query give the right number?',
    opts: [
      ['No: after the JOIN, each customer appears once per order, so whoever orders more weighs more in the average', 'Yes. It is an average per order, not per customer. The average of the customers is `SELECT AVG(idade) FROM clientes;`, with no JOIN.'],
      ['Yes: AVG always ignores repeated rows', 'AVG does not know the rows are repeated. It averages all the rows it receives.'],
      ['No: AVG does not work with INNER JOIN', 'It works with any JOIN. The mistake is using a customer column after multiplying the customer rows.'],
    ],
  },
  m1: {
    prompt: 'Rubi wanted to know how many **customers** exist in each city (who already placed an order). The report shows 7 for Recife, but she has only 3 customers there. What is wrong?',
    opts: [
      ['`COUNT(*)` counts rows after the JOIN, one per order. To count customers, the right way is `COUNT(DISTINCT c.id)`', 'Yes. The 3 customers of Recife placed 7 orders together, and that is what `COUNT(*)` counted.'],
      ['The INNER JOIN should be a LEFT JOIN', 'Changing the type of JOIN does not fix it: the problem is what `COUNT(*)` is counting, not who stays in the result.'],
      ['A `WHERE` is missing to limit the city', '`GROUP BY c.cidade` already separates the cities. The mistake is in what is counted.'],
    ],
  },
  m2: {
    prompt: 'In Rubi\'s report, the Croissant shows `total = 1`, but nobody ever ordered a Croissant. Why?',
    opts: [
      ['The LEFT JOIN invented an order for the Croissant', 'LEFT JOIN invents nothing: it only fills with NULL the part that found no match.'],
      ['`COUNT(*)` counts the Croissant row, even though it only has NULL on the order side. The right way is `COUNT(p.id)`', 'Exactly. `COUNT(p.id)` ignores NULL, so someone with no orders gets 0. This mistake goes unnoticed because the result looks reasonable.'],
      ['`DISTINCT` is missing in the GROUP BY', '`DISTINCT` does not help here. What has to change is the counted column, to one that is NULL when there is no match.'],
    ],
  },
  b1: {
    prompt: 'Build the query that shows **all customers** and how many orders each one placed, with 0 for those who never ordered.',
    explain: 'LEFT JOIN to keep all customers and `COUNT(p.id)` to count only the orders that exist. The grouping is by `c.id` and `c.nome`.',
    why: {
      'COUNT(*)': '`COUNT(*)` also counts the row of the customer with no match, so it would give 1 instead of 0.',
      WHERE: 'There is no filter to make here. The link between the tables is already in the ON.',
    },
  },
  s1: {
    prompt: 'Rubi wants to know, per **city**, how many different customers have already placed an order. Show the **city** and the column **clientes_ativos**.',
    hints: ['Join `clientes` with `pedidos` and group by city.', 'Each customer appears once per order: count with `COUNT(DISTINCT c.id)`.', 'SELECT c.cidade, COUNT(DISTINCT c.id) AS clientes_ativos FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.cidade;'],
  },
  s2: {
    prompt: 'Rubi wants to reward the **3 customers who spent the most** on delivered orders. Show the **name** and the total spent, in the column **gasto** (price times quantity, summed). Sort from largest to smallest.',
    hints: ['You need three tables: `pedidos`, `clientes` and `produtos`. The value of each order is `pr.preco * p.quantidade`.', "Filter `p.status = 'entregue'` in the WHERE, group by `c.id, c.nome`, sort by `gasto DESC` and limit to 3.", "SELECT c.nome, SUM(pr.preco * p.quantidade) AS gasto FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id INNER JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY c.id, c.nome ORDER BY gasto DESC LIMIT 3;"],
  },
  s3: {
    prompt: 'Rubi wants to follow the pending orders. Show **all customers**, with the number of pending orders of each one in the column **qtd_pendentes**. Whoever has none must appear with 0.',
    hints: ['To keep all customers, start from `clientes` with a LEFT JOIN to `pedidos`.', "The status filter is on the right table: if it stays in the WHERE, customers without a pending order vanish. Put `AND p.status = 'pendente'` in the ON and count with `COUNT(p.id)`.", "SELECT c.nome, COUNT(p.id) AS qtd_pendentes FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'pendente' GROUP BY c.id, c.nome;"],
  },
  s4: {
    prompt: 'To decide what to restock, Rubi wants to see **all products** with the **unidades** already delivered (sum of the quantities of delivered orders). A product with no deliveries must appear with 0.',
    hints: ['Start from `produtos` with a LEFT JOIN to `pedidos`, and put the delivered status filter in the ON.', 'The sum for someone with no match is NULL. To turn it into 0, wrap the sum in `COALESCE(SUM(...), 0)`.', "SELECT pr.nome, COALESCE(SUM(p.quantidade), 0) AS unidades FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id AND p.status = 'entregue' GROUP BY pr.id, pr.nome;"],
  },
  recap: [
    'A JOIN makes one row per pair. In a one-to-many link, the "one" side (the customer) repeats, and calculations on it get inflated.',
    'To count entities after a JOIN, use `COUNT(DISTINCT id)`. To count rows on the right side, use `COUNT(p.id)`, which ignores NULL.',
    '`COUNT(*)` in a LEFT JOIN also counts the row with no match, and gives 1 where the right answer is 0.',
    'In a LEFT JOIN, a filter on the right table goes in the `ON`. In the `WHERE`, it deletes the rows with NULL and the LEFT becomes INNER.',
    'Always check: compare the number of rows before and after the JOIN. An unexpected change is a sign of multiplied or lost rows.',
  ],
};

const es: T = {
  title: 'Trampas del JOIN',
  subtitle: 'Filas multiplicadas, ON × WHERE y cuentas erróneas',
  objectives: [
    'Reconocer cuándo el JOIN multiplica filas (un cliente con varios pedidos) y cómo eso arruina conteos y promedios',
    'Elegir entre `ON` y `WHERE` en un LEFT JOIN sin perder las filas sin pareja',
    'Contar bien: `COUNT(*)`, `COUNT(columna)` y `COUNT(DISTINCT columna)` después de un JOIN',
    'Crear el hábito de comprobar el número de filas antes y después de unir',
  ],
  src: ['SQLite: SELECT (uniones)', 'SQLite: Funciones de agregación', 'PostgreSQL: Tablas unidas (JOIN)', 'PostgreSQL: Tutorial, funciones de agregación'],
  fox: 'Hola, soy Rubi. Hice un informe uniendo tablas y los números salieron raros: demasiados clientes en un lugar, productos que desaparecen en otro. Vamos a descubrir dónde me engañó el JOIN.',
  c1: {
    title: 'Filas multiplicadas',
    body: [
      'Un cliente puede tener **varios pedidos**. Cuando unes `clientes` con `pedidos`, la fila del cliente se **repite una vez por cada pedido**. Ana, que tiene tres pedidos, aparece tres veces. Es normal: el JOIN hace una fila por pareja.',
      'El problema viene después. Cualquier cuenta hecha sobre ese resultado ve las filas repetidas: `COUNT(*)` cuenta **pedidos**, no clientes. `SUM` y `AVG` de una columna del cliente (como la edad) cuentan a Ana tres veces.',
      'Regla práctica: después de un JOIN, pregunta "¿qué representa ahora una fila?". Aquí, un pedido. Si la pregunta es sobre clientes, hay que recordar que cada uno puede venir varias veces.',
      'Cuidado también al unir tablas sin relación directa. Para relacionar `clientes` y `produtos`, el camino pasa por `pedidos`. Unir las dos sin pasar por ella genera el producto cartesiano.',
    ],
    tip: 'Un hábito que salva informes: ejecuta `SELECT COUNT(*) FROM clientes;` y compáralo con el número de filas después del JOIN. Si cambió sin que lo esperaras, algo multiplicó o quitó filas.',
  },
  c2: {
    title: 'En el LEFT JOIN, ON y WHERE no son iguales',
    body: [
      'En el `INNER JOIN`, cambiar un filtro de lugar entre `ON` y `WHERE` no cambia nada. En el `LEFT JOIN`, cambia todo. El `ON` decide **quién tiene pareja** (quien no la tiene queda con NULL, pero sigue en la lista). El `WHERE` corre **después** y borra filas del resultado, incluso las que quedaron con NULL.',
      'Ejemplo: Rubi quiere **todos** los clientes y, cuando exista, el pedido pendiente. Si escribe `WHERE p.status = \'pendente\'`, los clientes sin pedido pendiente quedan con `p.status` vacío, la prueba no da verdadero y **desaparecen**. El `LEFT JOIN` se volvió, en la práctica, un `INNER JOIN`.',
      'La regla: un filtro sobre la tabla de la **derecha** que no debe eliminar a nadie va en el **ON**, con `AND`. Un filtro sobre la tabla de la **izquierda** (qué clientes quiero ver) va en el **WHERE**, sin problema.',
      'Y lo contrario también vale: cuando usas `LEFT JOIN ... WHERE p.id IS NULL` para encontrar a quien no tiene, el `WHERE` está bien, porque quiere justamente las filas con NULL.',
    ],
    tip: 'Prueba mental: "si un cliente no tiene pareja, ¿debe aparecer igual?". Si la respuesta es sí, el filtro de la tabla de la derecha no puede estar en el WHERE.',
  },
  c3: {
    title: 'Contar bien después del JOIN',
    body: [
      '`COUNT(*)` cuenta **filas**, no importa qué haya dentro. En un `LEFT JOIN`, la fila de quien no tiene pareja existe (con NULL), así que `COUNT(*)` da 1 a quien tiene cero pedidos.',
      '`COUNT(columna)` cuenta solo las filas donde la columna **no es NULL**. Con `COUNT(p.id)`, quien no tiene pedidos da 0, que es lo correcto.',
      '`COUNT(DISTINCT columna)` cuenta valores diferentes. Úsalo cuando la misma entidad se repite: `COUNT(DISTINCT c.id)` cuenta clientes, no pedidos.',
      'Para sumas y promedios, usa columnas de la tabla que representa **cada fila** (aquí, `pedidos`): `SUM(pr.preco * p.quantidade)` es seguro. Sumar una columna del cliente después de unir con pedidos suma el mismo valor varias veces.',
      'Al agrupar después de un JOIN, agrupa por el `id` y por el nombre (`GROUP BY c.id, c.nome`). Así, dos clientes con el mismo nombre no se mezclan.',
    ],
    tip: 'En otras bases de datos: PostgreSQL y SQL Server no aceptan una columna suelta en el SELECT que no esté en el GROUP BY (SQLite lo deja pasar y elige un valor cualquiera). Por eso pusimos `c.id` y `c.nome` en el GROUP BY.',
  },
  q1: {
    question: 'Ana tiene 3 pedidos. ¿Qué devuelve esta consulta?',
    opts: [
      ['1, porque existe un cliente llamado Ana', 'El `COUNT(*)` no cuenta clientes, cuenta filas del resultado. Y después del JOIN, Ana aparece una vez por pedido.'],
      ['0, porque el INNER JOIN esconde a Ana', 'Ana tiene pedidos, así que tiene pareja y sigue en el resultado. El INNER JOIN solo esconde a quien no tiene pareja.'],
      ['3, porque el JOIN genera una fila por pedido de Ana y el `COUNT(*)` cuenta filas', 'Eso. Para contar clientes, usa `COUNT(DISTINCT c.id)`. Para contar pedidos, el `COUNT(*)` está bien.'],
    ],
  },
  q2: {
    question: 'Rubi quería **todos** los clientes, mostrando el pedido pendiente cuando exista. ¿Qué pasa con los clientes sin pedido pendiente en esta consulta?',
    opts: [
      ['Aparecen con `pedido_id` vacío, como se espera en un LEFT JOIN', 'Sería así si el filtro estuviera en el `ON`. En el `WHERE`, esas filas se borran después de la unión.'],
      ['Desaparecen: el `WHERE` descarta las filas con NULL y el LEFT JOIN se vuelve un INNER JOIN', 'Exacto. `NULL = \'pendente\'` no es verdadero, así que la fila queda afuera. Para mantener todos los clientes, el filtro de estado va al `ON`, con `AND`.'],
      ['La base devuelve un error, porque el WHERE no puede usar columnas de la tabla de la derecha', 'Sí puede. El problema no es un error: es que el resultado sale distinto de lo que Rubi quería.'],
    ],
  },
  q3: {
    question: 'Rubi quiere la edad promedio de los **clientes**. ¿Esta consulta da el número correcto?',
    opts: [
      ['No: después del JOIN, cada cliente aparece una vez por pedido, así que quien pide más pesa más en el promedio', 'Eso. Es un promedio por pedido, no por cliente. El promedio de los clientes es `SELECT AVG(idade) FROM clientes;`, sin JOIN.'],
      ['Sí: el AVG siempre ignora las filas repetidas', 'El AVG no sabe que las filas están repetidas. Calcula el promedio de todas las filas que recibe.'],
      ['No: el AVG no funciona con INNER JOIN', 'Funciona con cualquier JOIN. El error está en usar una columna del cliente después de multiplicar sus filas.'],
    ],
  },
  m1: {
    prompt: 'Rubi quería saber cuántos **clientes** hay en cada ciudad (que ya hicieron pedido). El informe muestra 7 para Recife, pero ella solo tiene 3 clientes allí. ¿Qué está mal?',
    opts: [
      ['El `COUNT(*)` cuenta filas después del JOIN, una por pedido. Para contar clientes, lo correcto es `COUNT(DISTINCT c.id)`', 'Eso. Los 3 clientes de Recife hicieron 7 pedidos en total, y eso es lo que contó el `COUNT(*)`.'],
      ['El INNER JOIN debería ser LEFT JOIN', 'Cambiar el tipo de JOIN no lo arregla: el problema es lo que el `COUNT(*)` está contando, no quién queda en el resultado.'],
      ['Falta un `WHERE` para limitar la ciudad', 'El `GROUP BY c.cidade` ya separa las ciudades. El error está en lo que se cuenta.'],
    ],
  },
  m2: {
    prompt: 'En el informe de Rubi, el Croissant aparece con `total = 1`, pero nadie pidió nunca un Croissant. ¿Por qué?',
    opts: [
      ['El LEFT JOIN inventó un pedido para el Croissant', 'El LEFT JOIN no inventa nada: solo completa con NULL la parte que no encontró pareja.'],
      ['El `COUNT(*)` cuenta la fila del Croissant, aunque solo tenga NULL del lado del pedido. Lo correcto es `COUNT(p.id)`', 'Exacto. `COUNT(p.id)` ignora NULL, así que quien no tiene pedidos da 0. Este error pasa desapercibido porque el resultado parece razonable.'],
      ['Falta el `DISTINCT` en el GROUP BY', 'El `DISTINCT` no ayuda aquí. Lo que debe cambiar es la columna contada, por una que quede NULL cuando no hay pareja.'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta que muestra **todos los clientes** y cuántos pedidos hizo cada uno, con 0 para quien nunca pidió.',
    explain: 'LEFT JOIN para mantener todos los clientes y `COUNT(p.id)` para contar solo los pedidos que existen. La agrupación es por `c.id` y `c.nome`.',
    why: {
      'COUNT(*)': 'El `COUNT(*)` cuenta también la fila del cliente sin pareja, así que daría 1 en vez de 0.',
      WHERE: 'Aquí no hay filtro que hacer. La unión entre las tablas ya está en el ON.',
    },
  },
  s1: {
    prompt: 'Rubi quiere saber, por **ciudad**, cuántos clientes diferentes ya hicieron pedido. Muestra la **ciudad** y la columna **clientes_ativos**.',
    hints: ['Une `clientes` con `pedidos` y agrupa por ciudad.', 'Cada cliente aparece una vez por pedido: cuenta con `COUNT(DISTINCT c.id)`.', 'SELECT c.cidade, COUNT(DISTINCT c.id) AS clientes_ativos FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.cidade;'],
  },
  s2: {
    prompt: 'Rubi quiere premiar a los **3 clientes que más gastaron** en pedidos entregados. Muestra el **nombre** y el total gastado, en la columna **gasto** (precio por cantidad, sumado). Ordena de mayor a menor.',
    hints: ['Necesitas tres tablas: `pedidos`, `clientes` y `produtos`. El valor de cada pedido es `pr.preco * p.quantidade`.', "Filtra `p.status = 'entregue'` en el WHERE, agrupa por `c.id, c.nome`, ordena por `gasto DESC` y limita a 3.", "SELECT c.nome, SUM(pr.preco * p.quantidade) AS gasto FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id INNER JOIN produtos pr ON pr.id = p.produto_id WHERE p.status = 'entregue' GROUP BY c.id, c.nome ORDER BY gasto DESC LIMIT 3;"],
  },
  s3: {
    prompt: 'Rubi quiere seguir los pedidos pendientes. Muestra **todos los clientes**, con la cantidad de pedidos pendientes de cada uno en la columna **qtd_pendentes**. Quien no tenga ninguno debe aparecer con 0.',
    hints: ['Para mantener todos los clientes, parte de `clientes` con LEFT JOIN a `pedidos`.', "El filtro de estado es sobre la tabla de la derecha: si queda en el WHERE, los clientes sin pendiente desaparecen. Pon `AND p.status = 'pendente'` en el ON y cuenta con `COUNT(p.id)`.", "SELECT c.nome, COUNT(p.id) AS qtd_pendentes FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'pendente' GROUP BY c.id, c.nome;"],
  },
  s4: {
    prompt: 'Para decidir qué reponer, Rubi quiere ver **todos los productos** con las **unidades** ya entregadas (suma de las cantidades de los pedidos entregados). Un producto sin ninguna entrega debe aparecer con 0.',
    hints: ['Parte de `produtos` con LEFT JOIN a `pedidos`, y pon el filtro de estado entregado en el ON.', 'La suma de quien no tiene pareja es NULL. Para cambiarla por 0, envuelve la suma con `COALESCE(SUM(...), 0)`.', "SELECT pr.nome, COALESCE(SUM(p.quantidade), 0) AS unidades FROM produtos pr LEFT JOIN pedidos p ON p.produto_id = pr.id AND p.status = 'entregue' GROUP BY pr.id, pr.nome;"],
  },
  recap: [
    'El JOIN genera una fila por pareja. En un vínculo uno a muchos, el lado "uno" (el cliente) se repite, y las cuentas sobre él se inflan.',
    'Para contar entidades después de un JOIN, usa `COUNT(DISTINCT id)`. Para contar filas del lado derecho, usa `COUNT(p.id)`, que ignora NULL.',
    '`COUNT(*)` en un LEFT JOIN cuenta también la fila sin pareja, y da 1 donde lo correcto es 0.',
    'En un LEFT JOIN, el filtro de la tabla de la derecha va en el `ON`. En el `WHERE`, borra las filas con NULL y el LEFT se vuelve INNER.',
    'Comprueba siempre: compara el número de filas antes y después del JOIN. Un cambio inesperado es señal de filas multiplicadas o perdidas.',
  ],
};

export const lesson: LocalizedLesson = { number: 15, pt: build(pt), en: build(en), es: build(es) };
