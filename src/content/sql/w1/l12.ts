import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 12: Chefe + caso aberto. Reaproveita "Chefe: A Inspeção" e acrescenta GROUP BY e HAVING.
// O SQL é compartilhado nos 3 idiomas; só os textos mudam.

const SRC = {
  select: 'https://www.sqlite.org/lang_select.html',
  expr: 'https://www.sqlite.org/lang_expr.html',
  nulls: 'https://www.sqlite.org/nulls.html',
  agg: 'https://www.sqlite.org/lang_aggfunc.html',
  pgAgg: 'https://www.postgresql.org/docs/current/tutorial-agg.html',
};

const S1 = 'SELECT nome, estoque FROM produtos WHERE estoque < 30 ORDER BY estoque;';
const S2 = "SELECT id, data, status FROM pedidos WHERE status <> 'entregue';";
const WRONG_M1 = "SELECT nome FROM clientes\nWHERE email IS NULL OR cidade = 'Recife';";
const S3 = 'SELECT nome, idade FROM clientes ORDER BY idade DESC LIMIT 1;';
const S4 =
  "SELECT nome, preco FROM produtos WHERE categoria = 'Bebida' AND (nome LIKE 'Ch%' OR preco < 7) ORDER BY preco;";
const S5 = 'SELECT cidade, COUNT(*) AS total FROM clientes GROUP BY cidade HAVING COUNT(*) >= 3;';
const WRONG_M2 = "SELECT status, COUNT(*) AS total\nFROM pedidos\nWHERE COUNT(*) > 2\nGROUP BY status;";
const S6 =
  "SELECT produto_id, SUM(quantidade) AS unidades FROM pedidos WHERE status = 'entregue' GROUP BY produto_id HAVING SUM(quantidade) < 3;";
const S7 =
  'SELECT categoria, SUM(estoque) AS total_estoque FROM produtos GROUP BY categoria HAVING SUM(estoque) > 150 ORDER BY total_estoque DESC;';

type Opt = [text: string, why: string];
const opts = (list: Opt[], correct: number) =>
  list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true } : {}) }));
interface Q {
  question: string;
  options: Opt[];
  correct: number;
}
interface M {
  prompt: string;
  options: Opt[];
  correct: number;
}
interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  fox: string;
  p: string[]; // prompts s1..s7
  hints: string[][]; // dicas de s1..s7
  m1: M;
  m2: M;
  q1: Q;
  q2: Q;
  recap: string[];
  sources: string[];
}

function make(t: T): Lesson {
  return {
    id: 'sql-w1-p12',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: [
      { label: t.sources[0], url: SRC.select },
      { label: t.sources[1], url: SRC.expr },
      { label: t.sources[2], url: SRC.nulls },
      { label: t.sources[3], url: SRC.agg },
      { label: t.sources[4], url: SRC.pgAgg },
    ],
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      { kind: 'sql', id: 's1', prompt: t.p[0], solution: S1, hints: t.hints[0] },
      { kind: 'sql', id: 's2', prompt: t.p[1], solution: S2, hints: t.hints[1] },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: WRONG_M1, options: opts(t.m1.options, t.m1.correct) },
      { kind: 'sql', id: 's3', prompt: t.p[2], solution: S3, ordered: true, hints: t.hints[2] },
      { kind: 'sql', id: 's4', prompt: t.p[3], solution: S4, ordered: true, hints: t.hints[3] },
      { kind: 'sql', id: 's5', prompt: t.p[4], solution: S5, hints: t.hints[4] },
      { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: WRONG_M2, options: opts(t.m2.options, t.m2.correct) },
      { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.options, t.q1.correct) },
      { kind: 'sql', id: 's6', prompt: t.p[5], solution: S6, hints: t.hints[5] },
      { kind: 'choice', id: 'q2', question: t.q2.question, options: opts(t.q2.options, t.q2.correct) },
      { kind: 'sql', id: 's7', prompt: t.p[6], solution: S7, ordered: true, hints: t.hints[6] },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt = make({
  title: 'Chefe: A Inspeção e os Produtos Parados',
  subtitle: 'Tudo do Mundo 1, sem dicas de conceito, e um caso aberto',
  objectives: [
    'Combinar SELECT, WHERE, LIKE, NULL, ORDER BY e LIMIT numa mesma consulta',
    'Resumir dados com GROUP BY e HAVING',
    'Transformar uma pergunta vaga do negócio em uma consulta e defender a escolha',
  ],
  sources: [
    'SQLite: SELECT',
    'SQLite: expressões (operadores, LIKE, IN, BETWEEN)',
    'SQLite: NULL',
    'SQLite: funções de agregação',
    'PostgreSQL: Tutorial, funções de agregação',
  ],
  fox: 'A inspeção sanitária chegou e quer relatórios agora. Depois, a dona do café vai me perguntar quais produtos vendem mal. Você já sabe tudo que precisa, eu confio em você.',
  p: [
    'Relatório 1: **nome** e **estoque** dos produtos com estoque **abaixo de 30**, do **menor** estoque para o maior.',
    'Relatório 2: **id**, **data** e **status** dos pedidos que **não** foram entregues (pendentes ou cancelados).',
    'Relatório 3: **nome** e **idade** do cliente **mais velho** (só 1 linha).',
    'Relatório 4: **nome** e **preco** das **bebidas** com "Ch" no começo do nome **ou** que custam **menos de 7**, ordenadas pelo **preço**.',
    'Relatório 5: as cidades com **3 clientes ou mais**. Mostre **cidade** e a contagem como **total**.',
    'Caso aberto: a dona do café pergunta "quais produtos vendem mal?". Ela definiu: vender mal é ter **menos de 3 unidades entregues** no mês. Mostre **produto_id** e a soma de quantidade como **unidades**.',
    'Relatório final: as categorias com **mais de 150 unidades em estoque** somadas. Mostre **categoria** e a soma como **total_estoque**, da maior para a menor.',
  ],
  hints: [
    ['Filtre com WHERE e ordene.', 'WHERE estoque < 30 e depois ORDER BY estoque.'],
    ["Pode usar <> 'entregue' ou IN ('pendente', 'cancelado')."],
    ['Ordene pela idade do maior para o menor e pegue só a primeira linha.', 'ORDER BY idade DESC LIMIT 1.'],
    ['A categoria precisa valer sempre; o "ou" fica entre parênteses.', "WHERE categoria = 'Bebida' AND (nome LIKE 'Ch%' OR preco < 7)"],
    ['É preciso agrupar por cidade e filtrar o grupo.', 'GROUP BY cidade, e o filtro da contagem é HAVING COUNT(*) >= 3.'],
    ['Três etapas: escolher só os pedidos entregues, somar por produto, ficar com as somas baixas.', "WHERE status = 'entregue', GROUP BY produto_id, HAVING SUM(quantidade) < 3.", 'Atenção: produtos que nunca foram pedidos não aparecem, porque só existem na tabela produtos. No Mundo 2 você aprende a juntar as duas tabelas.'],
    ['Somar por categoria e filtrar a soma pede GROUP BY e HAVING; o ORDER BY vem por último.', 'HAVING SUM(estoque) > 150 e ORDER BY total_estoque DESC.'],
  ],
  m1: {
    prompt: 'O inspetor quer clientes de Recife sem email. Essa consulta trouxe gente de outras cidades. Por quê?',
    correct: 0,
    options: [
      ['Deveria ser AND: as duas condições precisam valer juntas', 'Exato. OR traz quem não tem email (de qualquer cidade) e também todo mundo de Recife.'],
      ['IS NULL deveria ser = NULL', 'Ao contrário: = NULL nunca funciona. IS NULL está certo.'],
      ['Faltaram parênteses', 'Com uma única ligação entre as condições, parênteses não mudam nada. O problema é OR no lugar de AND.'],
    ],
  },
  m2: {
    prompt: 'A dona quer os status com mais de 2 pedidos, mas a consulta dá erro. Qual é o diagnóstico?',
    correct: 1,
    options: [
      ['Falta um ORDER BY no final', 'Ordenar não resolve nem causa o erro.'],
      ['O filtro sobre COUNT(*) é de grupo e deveria estar em HAVING COUNT(*) > 2, depois do GROUP BY', 'Exato. O WHERE roda antes de existirem os grupos, então não enxerga a contagem.'],
      ['COUNT(*) não pode ser usado com status', 'Pode. O problema é o lugar do filtro, não a coluna.'],
    ],
  },
  q1: {
    question: 'Um colega escreve esta consulta no PostgreSQL e acaba no erro "column must appear in the GROUP BY clause": SELECT nome, categoria, COUNT(*) FROM produtos GROUP BY categoria. O que explica o erro, e por que o SQLite não reclamaria?',
    correct: 2,
    options: [
      ['O PostgreSQL não tem COUNT(*)', 'Tem, e é igual em todos os bancos.'],
      ['O SQLite só aceita GROUP BY com uma coluna', 'Aceita várias colunas, como qualquer banco.'],
      ['nome está fora do GROUP BY e fora de uma agregação; o PostgreSQL recusa, o SQLite deixa passar mostrando o nome de uma linha qualquer do grupo', 'Isso. Confiar nesse nome é um erro: agrupe também por nome, use MIN(nome) ou tire a coluna.'],
    ],
  },
  q2: {
    question: 'Outro caminho para a pergunta "vendem mal?": somar a quantidade de TODOS os pedidos (sem filtrar o status) com HAVING SUM(quantidade) < 3. A lista seria igual à sua?',
    correct: 0,
    options: [
      ['Não: pedidos pendentes e cancelados passariam a contar como venda, e a lista mudaria (o produto 12, só pendente, entraria)', 'Isso. Antes de escolher o caminho, defina o que é "vender": aqui, só pedido entregue.'],
      ['Sim, o status não muda nenhuma soma', 'Muda: há 3 pedidos pendentes e 2 cancelados que inflariam ou mudariam as somas.'],
      ['Sim, mas só se usar ORDER BY', 'ORDER BY muda a ordem das linhas, não quais linhas aparecem.'],
    ],
  },
  recap: [
    'Pergunta de negócio vira consulta em etapas: filtrar linhas (WHERE), agrupar (GROUP BY), filtrar grupos (HAVING), ordenar e cortar.',
    'Antes de escrever, defina o critério: o que significa "vender mal" muda o resultado.',
    'Condição de linha vai no WHERE; condição de contagem ou soma vai no HAVING.',
    'No Mundo 2 você vai juntar tabelas e descobrir também os produtos que nunca foram pedidos.',
  ],
});

const en = make({
  title: 'Boss: The Inspection and the Slow Products',
  subtitle: 'Everything from World 1, with no concept hints, and an open case',
  objectives: [
    'Combine SELECT, WHERE, LIKE, NULL, ORDER BY and LIMIT in one query',
    'Summarize data with GROUP BY and HAVING',
    'Turn a vague business question into a query and defend the choice',
  ],
  sources: [
    'SQLite: SELECT',
    'SQLite: expressions (operators, LIKE, IN, BETWEEN)',
    'SQLite: NULL',
    'SQLite: aggregate functions',
    'PostgreSQL: Tutorial, aggregate functions',
  ],
  fox: 'The health inspection has arrived and wants reports right now. Later, the owner of the café will ask me which products sell badly. You already know everything you need, and I trust you. (The table names are in Portuguese because the café is Brazilian.)',
  p: [
    'Report 1: **nome** and **estoque** of products with stock **below 30**, from **lowest** stock to highest.',
    'Report 2: **id**, **data** and **status** of orders that were **not** delivered (pending or canceled).',
    'Report 3: **nome** and **idade** of the **oldest** customer (just 1 row).',
    'Report 4: **nome** and **preco** of **drinks** whose name starts with "Ch" **or** that cost **less than 7**, sorted by **price**.',
    'Report 5: the cities with **3 customers or more**. Show **cidade** and the count as **total**.',
    'Open case: the owner asks "which products sell badly?". She defined it: selling badly means **fewer than 3 units delivered** in the month. Show **produto_id** and the sum of quantidade as **unidades**.',
    'Final report: the categories with **more than 150 units in stock** added up. Show **categoria** and the sum as **total_estoque**, from highest to lowest.',
  ],
  hints: [
    ['Filter with WHERE and sort.', 'WHERE estoque < 30 and then ORDER BY estoque.'],
    ["You can use <> 'entregue' or IN ('pendente', 'cancelado')."],
    ['Sort by age from highest to lowest and take just the first row.', 'ORDER BY idade DESC LIMIT 1.'],
    ['The category must always hold; the "or" goes inside parentheses.', "WHERE categoria = 'Bebida' AND (nome LIKE 'Ch%' OR preco < 7)"],
    ['You need to group by city and filter the group.', 'GROUP BY cidade, and the filter on the count is HAVING COUNT(*) >= 3.'],
    ['Three stages: keep only delivered orders, sum per product, keep the low sums.', "WHERE status = 'entregue', GROUP BY produto_id, HAVING SUM(quantidade) < 3.", 'Careful: products that were never ordered do not show up, because they only exist in the produtos table. In World 2 you will learn to join both tables.'],
    ['Summing per category and filtering the sum needs GROUP BY and HAVING; ORDER BY comes last.', 'HAVING SUM(estoque) > 150 and ORDER BY total_estoque DESC.'],
  ],
  m1: {
    prompt: 'The inspector wants customers from Recife with no email. This query brought people from other cities. Why?',
    correct: 0,
    options: [
      ['It should be AND: both conditions must hold together', 'Exactly. OR brings anyone with no email (from any city) and also everyone from Recife.'],
      ['IS NULL should be = NULL', 'The opposite: = NULL never works. IS NULL is right.'],
      ['Parentheses are missing', 'With a single link between the conditions, parentheses change nothing. The problem is OR instead of AND.'],
    ],
  },
  m2: {
    prompt: 'The owner wants the statuses with more than 2 orders, but the query fails. What is the diagnosis?',
    correct: 1,
    options: [
      ['An ORDER BY is missing at the end', 'Sorting neither fixes nor causes the error.'],
      ['The filter on COUNT(*) is a group filter and should be HAVING COUNT(*) > 2, after GROUP BY', 'Exactly. WHERE runs before the groups exist, so it cannot see the count.'],
      ['COUNT(*) cannot be used with status', 'It can. The problem is where the filter is, not the column.'],
    ],
  },
  q1: {
    question: 'A colleague writes this query in PostgreSQL and gets the error "column must appear in the GROUP BY clause": SELECT nome, categoria, COUNT(*) FROM produtos GROUP BY categoria. What explains the error, and why would SQLite not complain?',
    correct: 2,
    options: [
      ['PostgreSQL does not have COUNT(*)', 'It does, and it is the same in every database.'],
      ['SQLite only accepts GROUP BY with one column', 'It accepts several columns, like any database.'],
      ['nome is outside GROUP BY and outside an aggregate; PostgreSQL refuses, SQLite lets it pass showing the name from some row of the group', 'Yes. Trusting that name is a mistake: also group by nome, use MIN(nome), or drop the column.'],
    ],
  },
  q2: {
    question: 'Another path for "do they sell badly?": sum the quantity of ALL orders (without filtering status) with HAVING SUM(quantidade) < 3. Would the list be the same as yours?',
    correct: 0,
    options: [
      ['No: pending and canceled orders would count as sales, and the list would change (product 12, only pending, would enter)', 'Yes. Before choosing the path, define what "selling" means: here, only delivered orders.'],
      ['Yes, status changes no sum', 'It does: there are 3 pending orders and 2 canceled ones that would inflate or change the sums.'],
      ['Yes, but only if you use ORDER BY', 'ORDER BY changes the order of rows, not which rows appear.'],
    ],
  },
  recap: [
    'A business question becomes a query in stages: filter rows (WHERE), group (GROUP BY), filter groups (HAVING), sort and cut.',
    'Before writing, define the criterion: what "selling badly" means changes the result.',
    'A row condition goes in WHERE; a count or sum condition goes in HAVING.',
    'In World 2 you will join tables and also discover the products that were never ordered.',
  ],
});

const es = make({
  title: 'Jefe: La Inspección y los Productos Parados',
  subtitle: 'Todo el Mundo 1, sin pistas de concepto, y un caso abierto',
  objectives: [
    'Combinar SELECT, WHERE, LIKE, NULL, ORDER BY y LIMIT en una misma consulta',
    'Resumir datos con GROUP BY y HAVING',
    'Convertir una pregunta vaga del negocio en una consulta y defender la elección',
  ],
  sources: [
    'SQLite: SELECT',
    'SQLite: expresiones (operadores, LIKE, IN, BETWEEN)',
    'SQLite: NULL',
    'SQLite: funciones de agregación',
    'PostgreSQL: Tutorial, funciones de agregación',
  ],
  fox: 'Llegó la inspección sanitaria y quiere informes ahora mismo. Después, la dueña del café me va a preguntar qué productos se venden mal. Ya sabes todo lo que necesitas y confío en ti. (Los nombres de las tablas están en portugués porque el café es brasileño.)',
  p: [
    'Informe 1: **nome** y **estoque** de los productos con stock **menor a 30**, del **menor** stock al mayor.',
    'Informe 2: **id**, **data** y **status** de los pedidos que **no** fueron entregados (pendientes o cancelados).',
    'Informe 3: **nome** e **idade** del cliente **más viejo** (solo 1 fila).',
    'Informe 4: **nome** y **preco** de las **bebidas** cuyo nombre empieza con "Ch" **o** que cuestan **menos de 7**, ordenadas por **precio**.',
    'Informe 5: las ciudades con **3 clientes o más**. Muestra **cidade** y el conteo como **total**.',
    'Caso abierto: la dueña pregunta "¿qué productos se venden mal?". Ella definió: vender mal es tener **menos de 3 unidades entregadas** en el mes. Muestra **produto_id** y la suma de quantidade como **unidades**.',
    'Informe final: las categorías con **más de 150 unidades en stock** sumadas. Muestra **categoria** y la suma como **total_estoque**, de mayor a menor.',
  ],
  hints: [
    ['Filtra con WHERE y ordena.', 'WHERE estoque < 30 y luego ORDER BY estoque.'],
    ["Puedes usar <> 'entregue' o IN ('pendente', 'cancelado')."],
    ['Ordena por edad de mayor a menor y toma solo la primera fila.', 'ORDER BY idade DESC LIMIT 1.'],
    ['La categoría siempre debe cumplirse; el "o" va entre paréntesis.', "WHERE categoria = 'Bebida' AND (nome LIKE 'Ch%' OR preco < 7)"],
    ['Hay que agrupar por ciudad y filtrar el grupo.', 'GROUP BY cidade, y el filtro del conteo es HAVING COUNT(*) >= 3.'],
    ['Tres etapas: quedarse solo con los pedidos entregados, sumar por producto, conservar las sumas bajas.', "WHERE status = 'entregue', GROUP BY produto_id, HAVING SUM(quantidade) < 3.", 'Atención: los productos que nunca fueron pedidos no aparecen, porque solo existen en la tabla produtos. En el Mundo 2 aprenderás a unir las dos tablas.'],
    ['Sumar por categoría y filtrar la suma pide GROUP BY y HAVING; el ORDER BY va al final.', 'HAVING SUM(estoque) > 150 y ORDER BY total_estoque DESC.'],
  ],
  m1: {
    prompt: 'El inspector quiere clientes de Recife sin email. Esta consulta trajo gente de otras ciudades. ¿Por qué?',
    correct: 0,
    options: [
      ['Debería ser AND: las dos condiciones deben cumplirse juntas', 'Exacto. OR trae a quien no tiene email (de cualquier ciudad) y también a todos los de Recife.'],
      ['IS NULL debería ser = NULL', 'Al contrario: = NULL nunca funciona. IS NULL está bien.'],
      ['Faltaron paréntesis', 'Con un único enlace entre las condiciones, los paréntesis no cambian nada. El problema es OR en lugar de AND.'],
    ],
  },
  m2: {
    prompt: 'La dueña quiere los estados con más de 2 pedidos, pero la consulta da error. ¿Cuál es el diagnóstico?',
    correct: 1,
    options: [
      ['Falta un ORDER BY al final', 'Ordenar no resuelve ni causa el error.'],
      ['El filtro sobre COUNT(*) es de grupo y debería ir en HAVING COUNT(*) > 2, después del GROUP BY', 'Exacto. El WHERE corre antes de que existan los grupos, así que no ve el conteo.'],
      ['COUNT(*) no se puede usar con status', 'Se puede. El problema es el lugar del filtro, no la columna.'],
    ],
  },
  q1: {
    question: 'Un colega escribe esta consulta en PostgreSQL y recibe el error "column must appear in the GROUP BY clause": SELECT nome, categoria, COUNT(*) FROM produtos GROUP BY categoria. ¿Qué explica el error, y por qué SQLite no se quejaría?',
    correct: 2,
    options: [
      ['PostgreSQL no tiene COUNT(*)', 'Lo tiene, y es igual en todos los bancos.'],
      ['SQLite solo acepta GROUP BY con una columna', 'Acepta varias columnas, como cualquier banco.'],
      ['nome está fuera del GROUP BY y fuera de una agregación; PostgreSQL la rechaza, SQLite la deja pasar mostrando el nombre de una fila cualquiera del grupo', 'Sí. Confiar en ese nombre es un error: agrupa también por nome, usa MIN(nome) o quita la columna.'],
    ],
  },
  q2: {
    question: 'Otro camino para "¿se venden mal?": sumar la cantidad de TODOS los pedidos (sin filtrar el estado) con HAVING SUM(quantidade) < 3. ¿La lista sería igual a la tuya?',
    correct: 0,
    options: [
      ['No: los pedidos pendientes y cancelados pasarían a contar como venta, y la lista cambiaría (el producto 12, solo pendiente, entraría)', 'Sí. Antes de elegir el camino, define qué es "vender": aquí, solo pedido entregado.'],
      ['Sí, el estado no cambia ninguna suma', 'Sí cambia: hay 3 pedidos pendientes y 2 cancelados que inflarían o cambiarían las sumas.'],
      ['Sí, pero solo si usas ORDER BY', 'ORDER BY cambia el orden de las filas, no cuáles filas aparecen.'],
    ],
  },
  recap: [
    'Una pregunta de negocio se vuelve consulta por etapas: filtrar filas (WHERE), agrupar (GROUP BY), filtrar grupos (HAVING), ordenar y cortar.',
    'Antes de escribir, define el criterio: lo que significa "vender mal" cambia el resultado.',
    'La condición de fila va en el WHERE; la condición de conteo o suma va en el HAVING.',
    'En el Mundo 2 unirás tablas y descubrirás también los productos que nunca fueron pedidos.',
  ],
});

export const lesson: LocalizedLesson = { number: 12, boss: true, pt, en, es };
