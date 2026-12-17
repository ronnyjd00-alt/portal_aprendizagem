import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 19: Subconsultas (WHERE, FROM, correlacionadas, IN × EXISTS).
// O SQL é compartilhado nos 3 idiomas (escrito com os nomes canônicos em português;
// o banco e os nomes são traduzidos por idioma em schema-i18n.ts). Só os textos mudam.

const SRC = [
  'https://www.sqlite.org/lang_expr.html',
  'https://www.sqlite.org/lang_select.html',
  'https://www.postgresql.org/docs/current/functions-subquery.html',
  'https://www.postgresql.org/docs/current/queries-table-expressions.html',
];

const C1_SYN = 'SELECT * FROM tabela WHERE coluna > (SELECT AVG(coluna) FROM tabela);';
const C1_EX = 'SELECT nome, preco FROM produtos WHERE preco > (SELECT AVG(preco) FROM produtos);';
const C2_SYN =
  'SELECT AVG(total) FROM (SELECT cliente_id, SUM(quantidade) AS total FROM pedidos GROUP BY cliente_id) AS t;';
const C2_EX =
  "SELECT c.nome, t.total FROM clientes c JOIN (SELECT cliente_id, SUM(quantidade) AS total FROM pedidos WHERE status = 'entregue' GROUP BY cliente_id) AS t ON t.cliente_id = c.id ORDER BY t.total DESC;";
const C3_SYN = 'SELECT nome FROM clientes c WHERE EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id);';
const C3_EX =
  "SELECT nome FROM clientes c WHERE EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id AND p.status = 'cancelado');";

const Q2_CODE = 'SELECT nome FROM clientes WHERE id IN (SELECT cliente_id FROM pedidos);';
const Q3_CODE =
  'SELECT AVG(total) FROM (SELECT cliente_id, SUM(quantidade) AS total FROM pedidos GROUP BY cliente_id);';
const WRONG_M1 = "SELECT nome, preco FROM produtos\nWHERE preco = (SELECT preco FROM produtos WHERE categoria = 'Doce');";
const WRONG_M2 = "SELECT nome FROM clientes\nWHERE email NOT IN (SELECT email FROM clientes WHERE cidade = 'Recife');";

const S1 = 'SELECT nome, preco FROM produtos WHERE preco > (SELECT AVG(preco) FROM produtos) ORDER BY preco DESC;';
const S2 = "SELECT nome FROM clientes WHERE id IN (SELECT cliente_id FROM pedidos WHERE status = 'cancelado');";
const S3 =
  "SELECT AVG(total) AS media_por_cliente FROM (SELECT cliente_id, SUM(quantidade) AS total FROM pedidos WHERE status = 'entregue' GROUP BY cliente_id) AS t;";
const S4 =
  'SELECT nome, categoria, preco FROM produtos p WHERE preco > (SELECT AVG(x.preco) FROM produtos x WHERE x.categoria = p.categoria) ORDER BY categoria, preco;';
const S5 =
  'SELECT nome FROM produtos p WHERE NOT EXISTS (SELECT 1 FROM pedidos o WHERE o.produto_id = p.id);';

const B1_ANSWER = [
  'SELECT', 'nome', 'FROM', 'clientes', 'c', 'WHERE', 'EXISTS', '(', 'SELECT', '1', 'FROM', 'pedidos', 'p',
  'WHERE', 'p.cliente_id', '=', 'c.id', 'AND', 'p.status', '=', "'pendente'", ')', ';',
];

type Opt = [text: string, why: string];
const opts = (list: Opt[], correct: number) =>
  list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true } : {}) }));
interface Q { question: string; options: Opt[]; correct: number }
interface M { prompt: string; options: Opt[]; correct: number }
interface Cn { title: string; body: string[]; tip?: string }
interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  src: string[];
  fox: string;
  c1: Cn;
  c2: Cn;
  c3: Cn;
  q1: Q;
  q2: Q;
  q3: Q;
  q4: Q;
  m1: M;
  m2: M;
  b1: { prompt: string; explain: string; why: [string, string] };
  p: string[]; // prompts s1..s5
  hints: string[][];
  recap: string[];
}

// A última dica é a consulta inteira: vai entre crases para ser traduzida junto com o banco.
const H = (h: string[]) => h.map((x, i) => (i === h.length - 1 ? `\`${x}\`` : x));

function make(t: T): Lesson {
  return {
    id: 'sql-w1-p19',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      { kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body, syntax: C1_SYN, example: C1_EX, tip: t.c1.tip },
      { kind: 'choice', id: 'q1', question: t.q1.question, code: 'WHERE preco > (SELECT AVG(preco) FROM produtos)', options: opts(t.q1.options, t.q1.correct) },
      { kind: 'sql', id: 's1', prompt: t.p[0], solution: S1, ordered: true, hints: H(t.hints[0]) },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: WRONG_M1, options: opts(t.m1.options, t.m1.correct) },
      { kind: 'sql', id: 's2', prompt: t.p[1], solution: S2, hints: H(t.hints[1]) },
      { kind: 'choice', id: 'q2', question: t.q2.question, code: Q2_CODE, options: opts(t.q2.options, t.q2.correct) },
      { kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body, syntax: C2_SYN, example: C2_EX, tip: t.c2.tip },
      { kind: 'choice', id: 'q3', question: t.q3.question, code: Q3_CODE, options: opts(t.q3.options, t.q3.correct) },
      { kind: 'sql', id: 's3', prompt: t.p[2], solution: S3, hints: H(t.hints[2]) },
      { kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body, syntax: C3_SYN, example: C3_EX, tip: t.c3.tip },
      { kind: 'choice', id: 'q4', question: t.q4.question, options: opts(t.q4.options, t.q4.correct) },
      {
        kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: B1_ANSWER, distractors: ['NOT', 'HAVING'],
        distractorWhy: { NOT: t.b1.why[0], HAVING: t.b1.why[1] }, explain: t.b1.explain,
      },
      { kind: 'sql', id: 's4', prompt: t.p[3], solution: S4, ordered: true, hints: H(t.hints[3]) },
      { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: WRONG_M2, options: opts(t.m2.options, t.m2.correct) },
      { kind: 'sql', id: 's5', prompt: t.p[4], solution: S5, hints: H(t.hints[4]) },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt: T = {
  title: 'Pergunta dentro de pergunta',
  subtitle: 'Subconsultas no WHERE, no FROM, correlacionadas, IN e EXISTS',
  objectives: [
    'Usar uma subconsulta no WHERE para comparar com um valor calculado na hora',
    'Usar IN e NOT IN com uma lista vinda de outra consulta',
    'Usar uma subconsulta no FROM como tabela temporária',
    'Explicar o que é uma subconsulta correlacionada e escolher entre IN e EXISTS',
  ],
  src: ['SQLite: expressões e subconsultas', 'SQLite: SELECT', 'PostgreSQL: expressões de subconsulta (EXISTS, IN)', 'PostgreSQL: subconsultas no FROM'],
  fox: 'Hoje a dona do café quer saber quem está acima da média, e a média muda toda vez que o cardápio muda. Em vez de decorar um número, vamos fazer uma pergunta dentro da outra. Vem comigo?',
  c1: {
    title: 'Uma consulta dentro de outra',
    body: [
      'Uma **subconsulta** é um `SELECT` escrito entre parênteses dentro de outro `SELECT`. O banco resolve primeiro a de dentro e usa a resposta na de fora.',
      'Por que usar? Porque o valor certo muda. Para achar os produtos acima do preço médio, você poderia olhar a média e digitar `WHERE preco > 7.92`. Amanhã o cardápio muda e o número digitado fica errado, sem avisar. Com a subconsulta, a média é recalculada a cada execução.',
      'Quando a subconsulta devolve **um valor só** (uma coluna, uma linha), compare com `=`, `>` ou `<`. Quando devolve uma **lista** (uma coluna, várias linhas), use `IN`: `WHERE id IN (SELECT cliente_id FROM pedidos)`. O `IN` é um monte de `OR` escrito de forma curta, e a lista cresce sozinha.',
      'Muitas subconsultas no WHERE também podem ser feitas com `JOIN`. A diferença: o `JOIN` repete a linha para cada combinação encontrada, e o `IN` só pergunta "está na lista?", então não repete.',
    ],
    tip: 'Em outros bancos: se uma subconsulta de valor único devolver mais de uma linha, o PostgreSQL dá erro. O SQLite não reclama: usa a primeira linha e segue, o que esconde o problema. Para valor único, use uma agregação como `AVG` ou `MAX`.',
  },
  c2: {
    title: 'Subconsulta no FROM: uma tabela temporária',
    body: [
      'Depois do `FROM` você pode colocar uma subconsulta no lugar de uma tabela. O resultado dela vira uma **tabela temporária**, que existe só durante a consulta, e a consulta de fora trabalha em cima dela. Isso se chama **tabela derivada**.',
      'Por que isso ajuda? Algumas contas têm dois passos. Para saber a **média de unidades por cliente**, primeiro soma-se por cliente e depois tira-se a média das somas. Não dá para escrever `AVG(SUM(...))` direto, mas dá para somar dentro e tirar a média fora. Também serve para juntar o resumo de uma tabela com os dados de outra, como no exemplo.',
      'Dê sempre um apelido à tabela derivada (`AS t`). O PostgreSQL exige o apelido, o SQLite aceita sem, e com ele o resto da consulta consegue citar as colunas dela (`t.total`).',
    ],
  },
  c3: {
    title: 'Correlacionada e EXISTS',
    body: [
      'Até aqui a subconsulta rodava **uma vez** e entregava a resposta. Uma subconsulta **correlacionada** usa uma coluna da consulta de fora, então é refeita **para cada linha** de fora. Exemplo: "produtos mais caros que a média da **própria categoria**": a média muda conforme o produto.',
      'O `EXISTS` é o uso mais comum. `EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id)` pergunta: "para este cliente, existe ao menos um pedido?". A resposta é sim ou não. O que vem depois do `SELECT` dentro dele não importa (por isso o `1`): só interessa se alguma linha apareceu. Com `NOT EXISTS` você acha quem **não tem**.',
      '**IN × EXISTS**: os dois respondem "tem ou não tem". O `IN` compara com uma lista pronta; o `EXISTS` testa uma condição ligada à linha de fora. Para o caso "não tem", prefira `NOT EXISTS`, porque `NOT IN` falha quando a lista tem NULL (você vai ver no erro comum). Dá ainda para pôr uma subconsulta no `SELECT`, que devolve um valor por linha, como a contagem de pedidos de cada cliente.',
    ],
    tip: 'Em outros bancos: `EXISTS` e `NOT EXISTS` funcionam igual no SQLite, PostgreSQL, MySQL e SQL Server. Escolha pela clareza e pela segurança com NULL, não por velocidade: para o seu tamanho de dados, a diferença não aparece.',
  },
  q1: {
    question: 'Por que `WHERE preco > (SELECT AVG(preco) FROM produtos)` é melhor do que `WHERE preco > 7.92`?',
    correct: 1,
    options: [
      ['Porque é mais curto de digitar', 'Não é mais curto, e digitar menos nunca é o motivo. O ganho real é outro: o valor não fica "congelado".'],
      ['Porque a média é recalculada a cada execução, então o resultado acompanha o cardápio', 'Isso mesmo. Com o número digitado, qualquer mudança de preço deixa a consulta errada sem avisar. A subconsulta se atualiza sozinha.'],
      ['Porque o SQLite não aceita número solto no WHERE', 'Aceita sim: `WHERE preco > 7.92` funciona. O problema é que o número vai ficando desatualizado.'],
    ],
  },
  q2: {
    question: 'Ana tem 3 pedidos. Quantas vezes o nome dela aparece no resultado desta consulta?',
    correct: 2,
    options: [
      ['3 vezes, uma por pedido', 'Seria assim com um `JOIN`, que cria uma linha para cada pedido. O `IN` só pergunta "o id está na lista?" para cada cliente.'],
      ['Dá erro, porque a lista tem valores repetidos', 'A lista pode ter repetidos sem problema. O `IN` só confere se o valor está nela.'],
      ['1 vez', 'Isso. Cada cliente da tabela `clientes` é avaliado uma única vez: está na lista ou não está. Por isso o `IN` não multiplica linhas.'],
    ],
  },
  q3: {
    question: 'Esta consulta funciona no SQLite, mas dá erro no PostgreSQL. Por quê?',
    correct: 0,
    options: [
      ['Falta o apelido da tabela derivada, depois do parêntese de fechamento', 'Isso. O PostgreSQL exige que toda subconsulta no `FROM` tenha apelido. Escreva `) AS t`; é boa prática em qualquer banco.'],
      ['O PostgreSQL não aceita AVG sobre uma soma', 'Aceita: somar dentro e tirar a média fora funciona em qualquer banco. O que falta é outra coisa.'],
      ['Subconsulta não pode ficar no FROM no PostgreSQL', 'Pode, e é muito comum. Só exige que ela tenha um apelido.'],
    ],
  },
  q4: {
    question: 'O que torna uma subconsulta **correlacionada**?',
    correct: 1,
    options: [
      ['Ela está dentro de um EXISTS', 'Dentro de `EXISTS` ela costuma ser correlacionada, mas não é isso que a define. Uma subconsulta pode estar num `EXISTS` sem usar nada da consulta de fora.'],
      ['Ela usa uma coluna da consulta de fora, então é refeita para cada linha de fora', 'Isso. É essa ligação (por exemplo `p.cliente_id = c.id`) que a faz depender da linha atual.'],
      ['Ela devolve mais de uma coluna', 'Devolver várias colunas não tem relação com ser correlacionada. Aliás, na maioria dos usos a subconsulta devolve só uma.'],
    ],
  },
  m1: {
    prompt: 'A dona pediu os produtos com o mesmo preço de algum doce. A consulta rodou sem erro no SQLite, mas o resultado veio com poucas linhas. O que há de errado?',
    correct: 1,
    options: [
      ['Falta um GROUP BY na subconsulta', 'GROUP BY não resolve: o problema é que a subconsulta devolve várias linhas e o `=` espera um valor só.'],
      ['A subconsulta devolve vários preços, mas o `=` compara com um só; o SQLite usa o primeiro e esconde o erro. Para uma lista, use `IN`', 'Exato. O PostgreSQL daria erro; o SQLite segue em silêncio com a primeira linha, e o resultado fica incompleto. Trocando `=` por `IN`, todos os preços de doce entram.'],
      ['Subconsulta não pode ficar dentro do WHERE', 'Pode, e é um dos usos mais comuns. O erro está no operador, não no lugar.'],
    ],
  },
  m2: {
    prompt: 'A dona quer os clientes cujo email **não** está entre os emails de Recife (uma campanha para as outras cidades). A consulta devolveu **zero linhas**, mas há muita gente fora de Recife. O que aconteceu?',
    correct: 0,
    options: [
      ['Há um cliente de Recife sem email (NULL) na lista. Com NOT IN, a comparação com NULL nunca é verdadeira, então nenhuma linha passa', 'Isso. `x NOT IN (a, b, NULL)` vira "x diferente de a, de b e de NULL", e comparar com NULL dá "desconhecido". Uma saída é usar `NOT EXISTS`; outra é filtrar `email IS NOT NULL` dentro da subconsulta.'],
      ['NOT IN não existe no SQLite', 'Existe e funciona; o problema é o valor nulo na lista, não o operador.'],
      ['Faltou DISTINCT na subconsulta', 'Repetidos na lista não atrapalham o `IN` nem o `NOT IN`. O vilão aqui é o NULL.'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta: o **nome** dos clientes que têm **pelo menos um pedido pendente**, usando EXISTS.',
    why: [
      'Com NOT EXISTS você acharia quem **não** tem pedido pendente, o contrário do que foi pedido.',
      'HAVING filtra grupos depois do GROUP BY. Aqui não há grupo: a condição fica no WHERE da subconsulta.',
    ],
    explain: 'A subconsulta liga o pedido ao cliente de fora (`p.cliente_id = c.id`) e filtra o status. O `EXISTS` só quer saber se ela achou alguma linha.',
  },
  p: [
    'A dona quer destacar os produtos **premium**: os que custam **mais do que o preço médio** do cardápio. Mostre **nome** e **preco**, do mais caro para o mais barato.',
    'A dona quer ligar para quem já teve um pedido **cancelado**, para pedir desculpas. Mostre o **nome** desses clientes. Use uma subconsulta com `IN`.',
    'A dona quer uma meta para o mês: em média, quantas unidades **entregues** cada cliente comprou? Some por cliente e depois tire a média das somas. Mostre uma coluna chamada **media_por_cliente**.',
    'A dona quer rever o preço dos itens que custam **mais do que a média da própria categoria** (bebida compara com bebida, doce com doce). Mostre **nome**, **categoria** e **preco**, ordenados por categoria e, dentro dela, por preço.',
    'A dona quer tirar do cardápio o que ninguém pede. Mostre o **nome** dos produtos que **nunca** apareceram em nenhum pedido. (Pode usar `NOT EXISTS` ou `NOT IN`: aqui o resultado é o mesmo.)',
  ],
  hints: [
    ['Duas perguntas: qual é a média? Quais produtos passam dela? A primeira vira a subconsulta.', 'A média é `AVG(preco)` e fica entre parênteses, dentro do WHERE. Depois ordene pelo preço, do maior para o menor.', 'SELECT nome, preco FROM produtos WHERE preco > (SELECT AVG(preco) FROM produtos) ORDER BY preco DESC;'],
    ['Primeiro ache os `cliente_id` dos pedidos cancelados. Isso é a subconsulta e devolve uma lista.', 'Na consulta de fora, use `WHERE id IN (...)` com a subconsulta entre os parênteses.', "SELECT nome FROM clientes WHERE id IN (SELECT cliente_id FROM pedidos WHERE status = 'cancelado');"],
    ['Dois passos: somar as unidades por cliente (só pedidos entregues) e depois tirar a média dessas somas.', 'A soma por cliente vai no FROM, entre parênteses e com apelido. Por fora, `AVG(total)`.', "SELECT AVG(total) AS media_por_cliente FROM (SELECT cliente_id, SUM(quantidade) AS total FROM pedidos WHERE status = 'entregue' GROUP BY cliente_id) AS t;"],
    ['Para cada produto, a média muda: a subconsulta precisa saber a categoria do produto de fora.', 'Dê um apelido à tabela de fora (`p`) e outro à de dentro (`x`), e ligue as duas com `x.categoria = p.categoria`.', 'SELECT nome, categoria, preco FROM produtos p WHERE preco > (SELECT AVG(x.preco) FROM produtos x WHERE x.categoria = p.categoria) ORDER BY categoria, preco;'],
    ['Para cada produto, pergunte: existe algum pedido com este produto? Você quer os que **não** têm.', 'Use `NOT EXISTS (SELECT 1 FROM pedidos o WHERE o.produto_id = p.id)`, com `produtos p` na consulta de fora.', 'SELECT nome FROM produtos p WHERE NOT EXISTS (SELECT 1 FROM pedidos o WHERE o.produto_id = p.id);'],
  ],
  recap: [
    'Subconsulta é um SELECT entre parênteses dentro de outro. Para um valor só, compare com `=`, `>` ou `<`; para uma lista, use `IN`.',
    'Prefira a subconsulta a um número digitado: ela se recalcula quando os dados mudam.',
    'No FROM, a subconsulta vira uma tabela temporária (tabela derivada). Dê sempre um apelido a ela: o PostgreSQL exige.',
    'Subconsulta correlacionada usa colunas da consulta de fora e é refeita por linha. `EXISTS` e `NOT EXISTS` só testam se achou alguma linha.',
    'Para "quem não tem", prefira `NOT EXISTS`: `NOT IN` não devolve nada se a lista tiver NULL.',
  ],
};

const en: T = {
  title: 'A Question Inside a Question',
  subtitle: 'Subqueries in WHERE and FROM, correlated subqueries, IN and EXISTS',
  objectives: [
    'Use a subquery in WHERE to compare with a value calculated on the spot',
    'Use IN and NOT IN with a list that comes from another query',
    'Use a subquery in FROM as a temporary table',
    'Explain what a correlated subquery is and choose between IN and EXISTS',
  ],
  src: ['SQLite: expressions and subqueries', 'SQLite: SELECT', 'PostgreSQL: subquery expressions (EXISTS, IN)', 'PostgreSQL: subqueries in FROM'],
  fox: 'Today the café owner wants to know who is above average, and the average changes every time the menu changes. Instead of memorizing a number, we will ask one question inside another. Come with me?',
  c1: {
    title: 'One query inside another',
    body: [
      'A **subquery** is a `SELECT` written in parentheses inside another `SELECT`. The database solves the inner one first and uses its answer in the outer one.',
      'Why use it? Because the right value changes. To find the products above the average price, you could look up the average and type `WHERE preco > 7.92`. Tomorrow the menu changes and the typed number is wrong, with no warning. With a subquery, the average is recalculated on every run.',
      'When the subquery returns **one value** (one column, one row), compare it with `=`, `>` or `<`. When it returns a **list** (one column, many rows), use `IN`: `WHERE id IN (SELECT cliente_id FROM pedidos)`. `IN` is a bunch of `OR`s written in a short way, and the list grows by itself.',
      'Many subqueries in WHERE can also be written with `JOIN`. The difference: `JOIN` repeats the row for each match it finds, while `IN` only asks "is it in the list?", so it does not repeat.',
    ],
    tip: 'In other databases: if a single-value subquery returns more than one row, PostgreSQL raises an error. SQLite does not complain: it uses the first row and goes on, which hides the problem. For a single value, use an aggregate such as `AVG` or `MAX`.',
  },
  c2: {
    title: 'Subquery in FROM: a temporary table',
    body: [
      'After `FROM` you can put a subquery where a table would go. Its result becomes a **temporary table** that exists only during the query, and the outer query works on top of it. This is called a **derived table**.',
      'Why does it help? Some calculations take two steps. To find the **average units per customer**, first you add up per customer and then you average the sums. You cannot write `AVG(SUM(...))` directly, but you can sum inside and average outside. It also helps when you join the summary of one table with the data of another, as in the example.',
      'Always give the derived table an alias (`AS t`). PostgreSQL requires the alias, SQLite accepts it without, and with it the rest of the query can name its columns (`t.total`).',
    ],
  },
  c3: {
    title: 'Correlated subqueries and EXISTS',
    body: [
      'So far the subquery ran **once** and handed over the answer. A **correlated** subquery uses a column of the outer query, so it is redone **for each row** of the outer query. Example: "products more expensive than the average of **their own category**": the average changes with the product.',
      '`EXISTS` is the most common use. `EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id)` asks: "for this customer, is there at least one order?". The answer is yes or no. What comes after `SELECT` inside it does not matter (that is why the `1`): all that counts is whether some row showed up. With `NOT EXISTS` you find who has **none**.',
      '**IN × EXISTS**: both answer "has it or not". `IN` compares with a ready-made list; `EXISTS` tests a condition tied to the outer row. For the "has none" case, prefer `NOT EXISTS`, because `NOT IN` fails when the list has a NULL (you will see it in the common mistake). You can also put a subquery in the `SELECT`, returning one value per row, such as the number of orders of each customer.',
    ],
    tip: 'In other databases: `EXISTS` and `NOT EXISTS` work the same in SQLite, PostgreSQL, MySQL and SQL Server. Choose by clarity and by safety with NULL, not by speed: with data this small you will not see a difference.',
  },
  q1: {
    question: 'Why is `WHERE preco > (SELECT AVG(preco) FROM produtos)` better than `WHERE preco > 7.92`?',
    correct: 1,
    options: [
      ['Because it is shorter to type', 'It is not shorter, and typing less is never the point. The real gain is different: the value does not get "frozen".'],
      ['Because the average is recalculated on every run, so the result follows the menu', 'Right. With a typed number, any price change makes the query wrong without warning. The subquery updates by itself.'],
      ['Because SQLite does not accept a loose number in WHERE', 'It does: `WHERE preco > 7.92` works. The problem is that the number becomes outdated.'],
    ],
  },
  q2: {
    question: 'Ana has 3 orders. How many times does her name appear in the result of this query?',
    correct: 2,
    options: [
      ['3 times, one per order', 'It would be like that with a `JOIN`, which creates one row for each order. `IN` only asks "is the id in the list?" for each customer.'],
      ['It fails, because the list has repeated values', 'The list can have repeats without any problem. `IN` only checks whether the value is in it.'],
      ['1 time', 'Right. Each customer of the table `clientes` is checked exactly once: in the list or not. That is why `IN` does not multiply rows.'],
    ],
  },
  q3: {
    question: 'This query works in SQLite but fails in PostgreSQL. Why?',
    correct: 0,
    options: [
      ['The derived table has no alias after the closing parenthesis', 'Right. PostgreSQL requires every subquery in `FROM` to have an alias. Write `) AS t`; it is good practice in any database.'],
      ['PostgreSQL does not accept AVG over a sum', 'It does: summing inside and averaging outside works in any database. Something else is missing.'],
      ['A subquery cannot be in FROM in PostgreSQL', 'It can, and it is very common. It only requires the subquery to have an alias.'],
    ],
  },
  q4: {
    question: 'What makes a subquery **correlated**?',
    correct: 1,
    options: [
      ['It is inside an EXISTS', 'Inside `EXISTS` it is usually correlated, but that is not what defines it. A subquery can be inside `EXISTS` without using anything from the outer query.'],
      ['It uses a column of the outer query, so it is redone for each outer row', 'Right. That link (for example `p.cliente_id = c.id`) is what makes it depend on the current row.'],
      ['It returns more than one column', 'Returning several columns has nothing to do with being correlated. In most uses a subquery returns just one column.'],
    ],
  },
  m1: {
    prompt: 'The owner asked for the products with the same price as some sweet. The query ran with no error in SQLite, but the result came with few rows. What is wrong?',
    correct: 1,
    options: [
      ['A GROUP BY is missing in the subquery', 'GROUP BY does not fix it: the problem is that the subquery returns many rows and `=` expects a single value.'],
      ['The subquery returns many prices, but `=` compares with only one; SQLite uses the first and hides the error. For a list, use `IN`', 'Exactly. PostgreSQL would raise an error; SQLite silently keeps the first row, and the result is incomplete. Swapping `=` for `IN` brings in every sweet price.'],
      ['A subquery cannot be inside WHERE', 'It can, and it is one of the most common uses. The mistake is in the operator, not in the place.'],
    ],
  },
  m2: {
    prompt: 'The owner wants the customers whose email is **not** among the emails from Recife (a campaign for the other cities). The query returned **zero rows**, but there are many people outside Recife. What happened?',
    correct: 0,
    options: [
      ['A customer from Recife has no email (NULL) in the list. With NOT IN, comparing with NULL is never true, so no row passes', 'Right. `x NOT IN (a, b, NULL)` becomes "x different from a, from b and from NULL", and comparing with NULL gives "unknown". One fix is `NOT EXISTS`; another is to filter `email IS NOT NULL` inside the subquery.'],
      ['NOT IN does not exist in SQLite', 'It exists and works; the problem is the null value in the list, not the operator.'],
      ['DISTINCT is missing in the subquery', 'Repeats in the list do not hurt `IN` or `NOT IN`. The villain here is NULL.'],
    ],
  },
  b1: {
    prompt: 'Build the query: the **name** of the customers who have **at least one pending order**, using EXISTS.',
    why: [
      'With NOT EXISTS you would find who has **no** pending order, the opposite of what was asked.',
      'HAVING filters groups after GROUP BY. There is no group here: the condition goes in the WHERE of the subquery.',
    ],
    explain: 'The subquery links the order to the outer customer (`p.cliente_id = c.id`) and filters the status. `EXISTS` only wants to know whether it found any row.',
  },
  p: [
    'The owner wants to highlight the **premium** products: the ones that cost **more than the average price** on the menu. Show **nome** and **preco**, from the most expensive to the cheapest.',
    'The owner wants to call everyone who ever had a **cancelled** order, to apologize. Show the **nome** of those customers. Use a subquery with `IN`.',
    'The owner wants a goal for the month: on average, how many **delivered** units did each customer buy? Add up per customer and then average the sums. Show one column named **media_por_cliente**.',
    'The owner wants to review the price of items that cost **more than the average of their own category** (drinks compared with drinks, sweets with sweets). Show **nome**, **categoria** and **preco**, ordered by category and, within it, by price.',
    'The owner wants to drop what nobody orders. Show the **nome** of the products that **never** appeared in any order. (You can use `NOT EXISTS` or `NOT IN`: here the result is the same.)',
  ],
  hints: [
    ['Two questions: what is the average? Which products go above it? The first one becomes the subquery.', 'The average is `AVG(preco)` and goes in parentheses, inside WHERE. Then order by price, from highest to lowest.', 'SELECT nome, preco FROM produtos WHERE preco > (SELECT AVG(preco) FROM produtos) ORDER BY preco DESC;'],
    ['First find the `cliente_id` values of the cancelled orders. That is the subquery, and it returns a list.', 'In the outer query, use `WHERE id IN (...)` with the subquery between the parentheses.', "SELECT nome FROM clientes WHERE id IN (SELECT cliente_id FROM pedidos WHERE status = 'cancelado');"],
    ['Two steps: add up the units per customer (delivered orders only) and then average those sums.', 'The sum per customer goes in FROM, in parentheses and with an alias. Outside, `AVG(total)`.', "SELECT AVG(total) AS media_por_cliente FROM (SELECT cliente_id, SUM(quantidade) AS total FROM pedidos WHERE status = 'entregue' GROUP BY cliente_id) AS t;"],
    ['For each product the average changes: the subquery needs to know the category of the outer product.', 'Give the outer table an alias (`p`) and the inner one another (`x`), and link them with `x.categoria = p.categoria`.', 'SELECT nome, categoria, preco FROM produtos p WHERE preco > (SELECT AVG(x.preco) FROM produtos x WHERE x.categoria = p.categoria) ORDER BY categoria, preco;'],
    ['For each product, ask: is there any order with this product? You want the ones that have **none**.', 'Use `NOT EXISTS (SELECT 1 FROM pedidos o WHERE o.produto_id = p.id)`, with `produtos p` in the outer query.', 'SELECT nome FROM produtos p WHERE NOT EXISTS (SELECT 1 FROM pedidos o WHERE o.produto_id = p.id);'],
  ],
  recap: [
    'A subquery is a SELECT in parentheses inside another one. For a single value, compare with `=`, `>` or `<`; for a list, use `IN`.',
    'Prefer the subquery to a typed number: it recalculates itself when the data changes.',
    'In FROM, the subquery becomes a temporary table (derived table). Always give it an alias: PostgreSQL requires it.',
    'A correlated subquery uses columns of the outer query and is redone per row. `EXISTS` and `NOT EXISTS` only test whether any row was found.',
    'For "who has none", prefer `NOT EXISTS`: `NOT IN` returns nothing if the list has a NULL.',
  ],
};

const es: T = {
  title: 'Pregunta dentro de pregunta',
  subtitle: 'Subconsultas en WHERE y FROM, correlacionadas, IN y EXISTS',
  objectives: [
    'Usar una subconsulta en el WHERE para comparar con un valor calculado en el momento',
    'Usar IN y NOT IN con una lista que viene de otra consulta',
    'Usar una subconsulta en el FROM como tabla temporal',
    'Explicar qué es una subconsulta correlacionada y elegir entre IN y EXISTS',
  ],
  src: ['SQLite: expresiones y subconsultas', 'SQLite: SELECT', 'PostgreSQL: expresiones de subconsulta (EXISTS, IN)', 'PostgreSQL: subconsultas en el FROM'],
  fox: 'Hoy la dueña del café quiere saber quién está por encima del promedio, y el promedio cambia cada vez que cambia el menú. En vez de memorizar un número, vamos a hacer una pregunta dentro de otra. ¿Vienes conmigo?',
  c1: {
    title: 'Una consulta dentro de otra',
    body: [
      'Una **subconsulta** es un `SELECT` escrito entre paréntesis dentro de otro `SELECT`. La base de datos resuelve primero el de adentro y usa su respuesta en el de afuera.',
      '¿Por qué usarla? Porque el valor correcto cambia. Para encontrar los productos por encima del precio promedio, podrías mirar el promedio y escribir `WHERE preco > 7.92`. Mañana cambia el menú y el número escrito queda mal, sin avisar. Con la subconsulta, el promedio se recalcula en cada ejecución.',
      'Cuando la subconsulta devuelve **un solo valor** (una columna, una fila), compara con `=`, `>` o `<`. Cuando devuelve una **lista** (una columna, varias filas), usa `IN`: `WHERE id IN (SELECT cliente_id FROM pedidos)`. El `IN` es un montón de `OR` escrito en forma corta, y la lista crece sola.',
      'Muchas subconsultas en el WHERE también se pueden hacer con `JOIN`. La diferencia: el `JOIN` repite la fila por cada coincidencia, y el `IN` solo pregunta "¿está en la lista?", así que no repite.',
    ],
    tip: 'En otros motores: si una subconsulta de valor único devuelve más de una fila, PostgreSQL da error. SQLite no reclama: usa la primera fila y sigue, lo que esconde el problema. Para un valor único, usa una agregación como `AVG` o `MAX`.',
  },
  c2: {
    title: 'Subconsulta en el FROM: una tabla temporal',
    body: [
      'Después del `FROM` puedes poner una subconsulta en lugar de una tabla. Su resultado se vuelve una **tabla temporal**, que existe solo durante la consulta, y la consulta de afuera trabaja sobre ella. Esto se llama **tabla derivada**.',
      '¿Por qué ayuda? Algunos cálculos tienen dos pasos. Para saber el **promedio de unidades por cliente**, primero se suma por cliente y después se saca el promedio de las sumas. No se puede escribir `AVG(SUM(...))` directo, pero sí sumar adentro y promediar afuera. También sirve para unir el resumen de una tabla con los datos de otra, como en el ejemplo.',
      'Ponle siempre un alias a la tabla derivada (`AS t`). PostgreSQL exige el alias, SQLite lo acepta sin él, y con alias el resto de la consulta puede nombrar sus columnas (`t.total`).',
    ],
  },
  c3: {
    title: 'Correlacionada y EXISTS',
    body: [
      'Hasta aquí la subconsulta corría **una vez** y entregaba la respuesta. Una subconsulta **correlacionada** usa una columna de la consulta de afuera, así que se rehace **para cada fila** de afuera. Ejemplo: "productos más caros que el promedio de **su propia categoría**": el promedio cambia según el producto.',
      '`EXISTS` es el uso más común. `EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id)` pregunta: "¿para este cliente existe al menos un pedido?". La respuesta es sí o no. Lo que viene después del `SELECT` adentro no importa (por eso el `1`): solo interesa si apareció alguna fila. Con `NOT EXISTS` encuentras a quien **no tiene**.',
      '**IN × EXISTS**: los dos responden "tiene o no tiene". `IN` compara con una lista ya lista; `EXISTS` prueba una condición ligada a la fila de afuera. Para el caso "no tiene", prefiere `NOT EXISTS`, porque `NOT IN` falla cuando la lista tiene un NULL (lo verás en el error común). También puedes poner una subconsulta en el `SELECT`, que devuelve un valor por fila, como el conteo de pedidos de cada cliente.',
    ],
    tip: 'En otros motores: `EXISTS` y `NOT EXISTS` funcionan igual en SQLite, PostgreSQL, MySQL y SQL Server. Elige por claridad y por seguridad con NULL, no por velocidad: con datos tan pequeños no verás diferencia.',
  },
  q1: {
    question: '¿Por qué `WHERE preco > (SELECT AVG(preco) FROM produtos)` es mejor que `WHERE preco > 7.92`?',
    correct: 1,
    options: [
      ['Porque es más corto de escribir', 'No es más corto, y escribir menos nunca es la razón. La ganancia real es otra: el valor no queda "congelado".'],
      ['Porque el promedio se recalcula en cada ejecución, así que el resultado acompaña al menú', 'Así es. Con el número escrito, cualquier cambio de precio deja la consulta mal sin avisar. La subconsulta se actualiza sola.'],
      ['Porque SQLite no acepta un número suelto en el WHERE', 'Sí lo acepta: `WHERE preco > 7.92` funciona. El problema es que el número se va quedando desactualizado.'],
    ],
  },
  q2: {
    question: 'Ana tiene 3 pedidos. ¿Cuántas veces aparece su nombre en el resultado de esta consulta?',
    correct: 2,
    options: [
      ['3 veces, una por pedido', 'Sería así con un `JOIN`, que crea una fila por cada pedido. El `IN` solo pregunta "¿el id está en la lista?" para cada cliente.'],
      ['Da error, porque la lista tiene valores repetidos', 'La lista puede tener repetidos sin problema. El `IN` solo revisa si el valor está en ella.'],
      ['1 vez', 'Así es. Cada cliente de la tabla `clientes` se evalúa una sola vez: está en la lista o no. Por eso el `IN` no multiplica filas.'],
    ],
  },
  q3: {
    question: 'Esta consulta funciona en SQLite, pero da error en PostgreSQL. ¿Por qué?',
    correct: 0,
    options: [
      ['Falta el alias de la tabla derivada, después del paréntesis de cierre', 'Así es. PostgreSQL exige que toda subconsulta en el `FROM` tenga alias. Escribe `) AS t`; es buena práctica en cualquier motor.'],
      ['PostgreSQL no acepta AVG sobre una suma', 'Sí lo acepta: sumar adentro y promediar afuera funciona en cualquier motor. Falta otra cosa.'],
      ['Una subconsulta no puede estar en el FROM en PostgreSQL', 'Sí puede, y es muy común. Solo exige que tenga un alias.'],
    ],
  },
  q4: {
    question: '¿Qué hace que una subconsulta sea **correlacionada**?',
    correct: 1,
    options: [
      ['Está dentro de un EXISTS', 'Dentro de `EXISTS` suele ser correlacionada, pero eso no la define. Una subconsulta puede estar en un `EXISTS` sin usar nada de la consulta de afuera.'],
      ['Usa una columna de la consulta de afuera, así que se rehace para cada fila de afuera', 'Así es. Ese vínculo (por ejemplo `p.cliente_id = c.id`) es lo que la hace depender de la fila actual.'],
      ['Devuelve más de una columna', 'Devolver varias columnas no tiene relación con ser correlacionada. De hecho, en la mayoría de los usos la subconsulta devuelve una sola.'],
    ],
  },
  m1: {
    prompt: 'La dueña pidió los productos con el mismo precio que algún dulce. La consulta corrió sin error en SQLite, pero el resultado vino con pocas filas. ¿Qué está mal?',
    correct: 1,
    options: [
      ['Falta un GROUP BY en la subconsulta', 'GROUP BY no lo arregla: el problema es que la subconsulta devuelve varias filas y el `=` espera un solo valor.'],
      ['La subconsulta devuelve varios precios, pero `=` compara con uno solo; SQLite usa el primero y esconde el error. Para una lista, usa `IN`', 'Exacto. PostgreSQL daría error; SQLite sigue en silencio con la primera fila, y el resultado queda incompleto. Cambiando `=` por `IN`, entran todos los precios de dulce.'],
      ['Una subconsulta no puede estar dentro del WHERE', 'Sí puede, y es uno de los usos más comunes. El error está en el operador, no en el lugar.'],
    ],
  },
  m2: {
    prompt: 'La dueña quiere los clientes cuyo email **no** está entre los emails de Recife (una campaña para las otras ciudades). La consulta devolvió **cero filas**, pero hay mucha gente fuera de Recife. ¿Qué pasó?',
    correct: 0,
    options: [
      ['Hay un cliente de Recife sin email (NULL) en la lista. Con NOT IN, comparar con NULL nunca es verdadero, así que ninguna fila pasa', 'Así es. `x NOT IN (a, b, NULL)` se vuelve "x distinto de a, de b y de NULL", y comparar con NULL da "desconocido". Una salida es `NOT EXISTS`; otra es filtrar `email IS NOT NULL` dentro de la subconsulta.'],
      ['NOT IN no existe en SQLite', 'Existe y funciona; el problema es el valor nulo en la lista, no el operador.'],
      ['Faltó DISTINCT en la subconsulta', 'Los repetidos en la lista no estorban a `IN` ni a `NOT IN`. El villano aquí es el NULL.'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta: el **nombre** de los clientes que tienen **al menos un pedido pendiente**, usando EXISTS.',
    why: [
      'Con NOT EXISTS encontrarías a quienes **no** tienen pedido pendiente, lo contrario de lo pedido.',
      'HAVING filtra grupos después del GROUP BY. Aquí no hay grupo: la condición va en el WHERE de la subconsulta.',
    ],
    explain: 'La subconsulta liga el pedido con el cliente de afuera (`p.cliente_id = c.id`) y filtra el estado. `EXISTS` solo quiere saber si encontró alguna fila.',
  },
  p: [
    'La dueña quiere destacar los productos **premium**: los que cuestan **más que el precio promedio** del menú. Muestra **nome** y **preco**, del más caro al más barato.',
    'La dueña quiere llamar a quien alguna vez tuvo un pedido **cancelado**, para pedir disculpas. Muestra el **nome** de esos clientes. Usa una subconsulta con `IN`.',
    'La dueña quiere una meta para el mes: en promedio, ¿cuántas unidades **entregadas** compró cada cliente? Suma por cliente y después saca el promedio de las sumas. Muestra una columna llamada **media_por_cliente**.',
    'La dueña quiere revisar el precio de los artículos que cuestan **más que el promedio de su propia categoría** (bebida se compara con bebida, dulce con dulce). Muestra **nome**, **categoria** y **preco**, ordenados por categoría y, dentro de ella, por precio.',
    'La dueña quiere sacar del menú lo que nadie pide. Muestra el **nome** de los productos que **nunca** aparecieron en ningún pedido. (Puedes usar `NOT EXISTS` o `NOT IN`: aquí el resultado es el mismo.)',
  ],
  hints: [
    ['Dos preguntas: ¿cuál es el promedio? ¿Qué productos lo superan? La primera se vuelve la subconsulta.', 'El promedio es `AVG(preco)` y va entre paréntesis, dentro del WHERE. Después ordena por precio, del mayor al menor.', 'SELECT nome, preco FROM produtos WHERE preco > (SELECT AVG(preco) FROM produtos) ORDER BY preco DESC;'],
    ['Primero encuentra los `cliente_id` de los pedidos cancelados. Eso es la subconsulta y devuelve una lista.', 'En la consulta de afuera, usa `WHERE id IN (...)` con la subconsulta entre los paréntesis.', "SELECT nome FROM clientes WHERE id IN (SELECT cliente_id FROM pedidos WHERE status = 'cancelado');"],
    ['Dos pasos: sumar las unidades por cliente (solo pedidos entregados) y después sacar el promedio de esas sumas.', 'La suma por cliente va en el FROM, entre paréntesis y con alias. Por fuera, `AVG(total)`.', "SELECT AVG(total) AS media_por_cliente FROM (SELECT cliente_id, SUM(quantidade) AS total FROM pedidos WHERE status = 'entregue' GROUP BY cliente_id) AS t;"],
    ['Para cada producto el promedio cambia: la subconsulta necesita saber la categoría del producto de afuera.', 'Ponle un alias a la tabla de afuera (`p`) y otro a la de adentro (`x`), y únelas con `x.categoria = p.categoria`.', 'SELECT nome, categoria, preco FROM produtos p WHERE preco > (SELECT AVG(x.preco) FROM produtos x WHERE x.categoria = p.categoria) ORDER BY categoria, preco;'],
    ['Para cada producto, pregunta: ¿existe algún pedido con este producto? Quieres los que **no** tienen.', 'Usa `NOT EXISTS (SELECT 1 FROM pedidos o WHERE o.produto_id = p.id)`, con `produtos p` en la consulta de afuera.', 'SELECT nome FROM produtos p WHERE NOT EXISTS (SELECT 1 FROM pedidos o WHERE o.produto_id = p.id);'],
  ],
  recap: [
    'Una subconsulta es un SELECT entre paréntesis dentro de otro. Para un solo valor, compara con `=`, `>` o `<`; para una lista, usa `IN`.',
    'Prefiere la subconsulta a un número escrito a mano: se recalcula sola cuando cambian los datos.',
    'En el FROM, la subconsulta se vuelve una tabla temporal (tabla derivada). Ponle siempre un alias: PostgreSQL lo exige.',
    'Una subconsulta correlacionada usa columnas de la consulta de afuera y se rehace por fila. `EXISTS` y `NOT EXISTS` solo prueban si se encontró alguna fila.',
    'Para "quién no tiene", prefiere `NOT EXISTS`: `NOT IN` no devuelve nada si la lista tiene un NULL.',
  ],
};

export const lesson: LocalizedLesson = { number: 19, pt: make(pt), en: make(en), es: make(es) };
