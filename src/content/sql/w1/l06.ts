import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 6: NULL e a lógica de três valores.

type Opt = [text: string, why: string];
interface Cn { title: string; body: string[]; tip?: string }
interface Q { question: string; opts: Opt[] }
interface S { prompt: string; hints: string[] }
interface T {
  title: string; subtitle: string; objectives: string[]; src: string[];
  fox: string;
  c1: Cn; c2: Cn; c3: Cn;
  q1: Q; q2: Q;
  m1: { prompt: string; opts: Opt[] };
  m2: { prompt: string; opts: Opt[] };
  b1: { prompt: string; explain: string };
  s1: S; s2: S; s3: S; s4: S;
  recap: string[];
}

const SRC_URLS = [
  'https://www.sqlite.org/nulls.html',
  'https://www.sqlite.org/lang_expr.html',
  'https://www.sqlite.org/lang_corefunc.html',
  'https://www.postgresql.org/docs/current/functions-comparison.html',
];

const opts = (o: Opt[], correct: number) =>
  o.map(([text, why], i) => (i === correct ? { text, why, correct: true } : { text, why }));

function build(t: T): Lesson {
  return {
    id: 'sql-w1-p06',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC_URLS.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body,
        syntax: 'WHERE coluna IS NULL\nWHERE coluna IS NOT NULL',
        example: 'SELECT nome, email FROM clientes WHERE email IS NULL;',
        tip: t.c1.tip,
      },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: 'SELECT nome FROM clientes WHERE email = NULL;', options: opts(t.m1.opts, 0) },
      {
        kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body,
        syntax: 'verdadeiro, falso ou desconhecido (NULL)',
        example: 'SELECT 10 + NULL AS conta, NULL = NULL AS igual, NULL IS NULL AS e_nulo;',
        tip: t.c2.tip,
      },
      {
        kind: 'choice', id: 'q1', question: t.q1.question,
        code: "SELECT nome FROM clientes WHERE email <> 'ana@email.com';",
        options: opts(t.q1.opts, 2),
      },
      {
        kind: 'mistake', id: 'm2', prompt: t.m2.prompt,
        wrongCode: "SELECT nome, 'Email: ' || email AS contato FROM clientes;",
        options: opts(t.m2.opts, 1),
      },
      {
        kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body,
        syntax: 'COALESCE(valor1, valor2, ...)',
        example: "SELECT nome, COALESCE(email, 'sem email') AS contato FROM clientes;",
        tip: t.c3.tip,
      },
      {
        kind: 'choice', id: 'q2', question: t.q2.question,
        code: "SELECT nome FROM clientes WHERE cidade NOT IN ('Recife', NULL);",
        options: opts(t.q2.opts, 0),
      },
      {
        kind: 'build', id: 'b1', prompt: t.b1.prompt,
        answer: ['SELECT', 'nome', ',', 'cidade', 'FROM', 'clientes', 'WHERE', 'email', 'IS NULL', ';'],
        distractors: ['= NULL', 'IS NOT NULL'],
        explain: t.b1.explain,
      },
      { kind: 'sql', id: 's1', prompt: t.s1.prompt, solution: 'SELECT nome, email FROM clientes WHERE email IS NOT NULL;', hints: t.s1.hints },
      { kind: 'sql', id: 's2', prompt: t.s2.prompt, solution: "SELECT nome, cidade FROM clientes WHERE email IS NULL AND cidade = 'São Paulo';", hints: t.s2.hints },
      { kind: 'sql', id: 's3', prompt: t.s3.prompt, solution: "SELECT nome, COALESCE(email, 'sem email') AS contato FROM clientes;", hints: t.s3.hints },
      {
        kind: 'sql', id: 's4', prompt: t.s4.prompt,
        solution: "SELECT nome, email FROM clientes WHERE email NOT IN ('ana@email.com', 'gabi@email.com') OR email IS NULL;",
        hints: t.s4.hints,
      },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt: T = {
  title: 'O Mistério do Vazio',
  subtitle: 'NULL e a lógica de três valores',
  objectives: [
    'Entender que NULL é "valor desconhecido", diferente de 0 e de texto vazio',
    'Filtrar com IS NULL e IS NOT NULL, sabendo por que `= NULL` não funciona',
    'Prever o que acontece com NULL em contas, comparações e filtros (verdadeiro, falso ou desconhecido)',
    'Trocar NULL por um valor com COALESCE e evitar a armadilha do NOT IN',
  ],
  src: ['SQLite: NULL', 'SQLite: Expressões (operadores, IS)', 'SQLite: Funções (COALESCE, IFNULL)', 'PostgreSQL: Comparações e IS NULL'],
  fox: 'Quero mandar um cupom por email, mas alguns clientes não têm email cadastrado. E toda vez que tento achar esses buracos, a consulta me responde com silêncio. Vamos descobrir o que está acontecendo?',
  c1: {
    title: 'NULL é "não sabemos"',
    body: [
      '`NULL` não é zero e não é texto vazio. Significa **ausência de valor**: o dado não foi informado, não existe ou não se sabe. Estoque `0` diz "não tem nenhum"; estoque `NULL` diria "não sabemos quantos tem".',
      'Por que isso importa? Porque tratar o desconhecido como zero estraga relatórios: uma média que conta zero no lugar de dado faltante mente. O SQL deixa o vazio explícito para você decidir o que fazer com ele.',
      'Para achar linhas vazias, o teste é `IS NULL` (e `IS NOT NULL` para o contrário). Não é `= NULL`: o motivo vem já já.',
    ],
    tip: "Em outros bancos: no Oracle, o texto vazio '' é tratado como NULL. No SQLite, no PostgreSQL e no MySQL, texto vazio e NULL são coisas diferentes.",
  },
  c2: {
    title: 'A lógica de três valores',
    body: [
      'Em SQL uma condição pode dar **verdadeiro**, **falso** ou **desconhecido**. Qualquer comparação com `NULL` dá desconhecido, até `NULL = NULL`, porque dois desconhecidos podem ser diferentes. O `WHERE` só deixa passar o **verdadeiro**: falso e desconhecido são descartados.',
      "Por isso `email <> 'ana@email.com'` **não** traz quem não tem email. Para a Carla, \"desconhecido é diferente de ana@email.com?\" é desconhecido, e a linha some sem aviso. É um dos erros mais silenciosos do SQL.",
      "Em contas, o NULL contamina tudo: `10 + NULL` dá `NULL`, e juntar texto com NULL (`'Email: ' || email`) também dá `NULL`. Já `AND` e `OR` seguem a lógica: `FALSE AND NULL` é falso, `TRUE OR NULL` é verdadeiro, e `NOT NULL` continua desconhecido.",
    ],
    tip: 'Para comparar tratando NULL como um valor comum, o SQLite aceita `a IS b`, e o PostgreSQL tem `a IS NOT DISTINCT FROM b`.',
  },
  c3: {
    title: 'COALESCE e a armadilha do NOT IN',
    body: [
      "`COALESCE(a, b, ...)` devolve o **primeiro valor que não é NULL**. Serve para colocar um padrão nos relatórios: `COALESCE(email, 'sem email')`. É padrão SQL e funciona em todos os bancos; `IFNULL` (SQLite e MySQL) e `ISNULL` (SQL Server) são parentes que aceitam só dois valores.",
      'A armadilha do `NOT IN`: `x NOT IN (1, 2, NULL)` equivale a `x <> 1 AND x <> 2 AND x <> NULL`, e a última parte é desconhecida. Resultado: **nenhuma linha passa**, e não há erro nenhum. Se a lista (ou uma subconsulta) puder ter NULL, remova os NULL antes ou use outra forma.',
      'Resumo prático: para dados que podem faltar, pergunte-se "e se vier NULL aqui?" antes de dar a consulta por pronta.',
    ],
    tip: "Rode `SELECT nome FROM clientes WHERE cidade NOT IN ('Recife', NULL);` e veja o resultado vazio.",
  },
  q1: {
    question: 'A tabela clientes tem 10 linhas e 3 delas não têm email. Quantos clientes esta consulta traz?',
    opts: [
      ['9, todos menos a Ana', 'Parece lógico, mas os 3 sem email também somem: para eles a comparação dá desconhecido, e o WHERE só deixa passar o verdadeiro.'],
      ['0, porque há NULL na coluna', 'O NULL só afeta as linhas que o têm. As outras 6 linhas passam normalmente.'],
      ['6, porque as linhas sem email também ficam de fora', 'Isso. São 10, menos a Ana, menos 3 sem email. Para incluí-los, acrescente `OR email IS NULL`.'],
    ],
  },
  q2: {
    question: 'O que esta consulta devolve?',
    opts: [
      ['Nenhuma linha', 'Isso. Para cada cidade diferente de Recife, a comparação com NULL dá desconhecido e o resultado todo vira desconhecido. Com NOT IN, um NULL na lista derruba tudo.'],
      ['Todos os clientes que não moram em Recife', 'Seria o esperado, mas o NULL na lista estraga o NOT IN e nenhuma linha passa.'],
      ['Um erro, porque NULL não pode ficar dentro de IN', 'O banco aceita o NULL na lista sem reclamar. É por isso que a armadilha é perigosa: não há erro, só faltam linhas.'],
    ],
  },
  m1: {
    prompt: 'Três clientes não têm email, mas esta consulta não trouxe ninguém. Por quê?',
    opts: [
      ['`= NULL` nunca é verdadeiro; o certo é `IS NULL`', 'Exato. Comparar com NULL dá desconhecido, até `NULL = NULL`. Use `WHERE email IS NULL`.'],
      ["Faltaram aspas: deveria ser 'NULL'", "'NULL' com aspas é o TEXTO \"NULL\", que ninguém tem como email."],
      ['NULL só funciona em colunas numéricas', 'NULL existe em colunas de qualquer tipo.'],
    ],
  },
  m2: {
    prompt: 'O relatório mostra a coluna contato vazia para três clientes, em vez de "Email: ...". Por quê?',
    opts: [
      ['O operador `||` não funciona com colunas', 'Funciona: ele junta textos de colunas e de textos fixos. O problema é o valor ausente.'],
      ['Juntar texto com NULL dá NULL, e faltou tratar o vazio com COALESCE', "Isso. Uma solução: `'Email: ' || COALESCE(email, 'não informado')`."],
      ['A coluna email está escrita errado', 'A coluna existe e funciona para quem tem email. Só falha nas linhas com NULL.'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta: nome e cidade dos clientes que não têm email cadastrado.',
    explain: 'O teste de vazio é `IS NULL`, nunca `= NULL`. O `IS NOT NULL` faria o contrário.',
  },
  s1: {
    prompt: 'Lista do cupom: mostre **nome** e **email** dos clientes que **têm** email cadastrado.',
    hints: ['O contrário de IS NULL é IS NOT NULL.', 'O filtro vai no WHERE, depois do FROM.', 'WHERE email IS NOT NULL'],
  },
  s2: {
    prompt: 'A dona vai ligar para quem não tem email. Mostre **nome** e **cidade** dos clientes **sem email** que moram em **São Paulo**.',
    hints: ['São duas condições que valem juntas: AND.', 'Uma delas é um teste de vazio, a outra é uma comparação de texto (com acento e aspas simples).', "WHERE email IS NULL AND cidade = 'São Paulo'"],
  },
  s3: {
    prompt: 'Mostre o **nome** de cada cliente e uma coluna **contato** com o email ou, se não houver, o texto `sem email`.',
    hints: ['Use COALESCE para trocar o NULL por um texto.', 'COALESCE recebe o valor e o substituto: `COALESCE(email, ...)`.', "SELECT nome, COALESCE(email, 'sem email') AS contato FROM clientes;"],
  },
  s4: {
    prompt: 'Pesquisa de satisfação: mostre **nome** e **email** de todos os clientes, exceto os que têm o email `ana@email.com` ou `gabi@email.com`, **incluindo** quem não tem email (a dona vai ligar para eles).',
    hints: ['`NOT IN` sozinho descarta quem tem email vazio (desconhecido).', 'Some uma segunda condição com OR para trazer de volta os NULL.', "WHERE email NOT IN ('ana@email.com', 'gabi@email.com') OR email IS NULL"],
  },
  recap: [
    '`NULL` significa desconhecido: não é 0 e não é texto vazio.',
    'Compare com `IS NULL` e `IS NOT NULL`. `= NULL` nunca é verdadeiro, nem `NULL = NULL`.',
    'Uma condição pode dar verdadeiro, falso ou desconhecido, e o WHERE só deixa passar o verdadeiro. Por isso `<>` e `NOT IN` perdem linhas com NULL sem avisar.',
    'Contas e junção de texto com NULL dão NULL. `COALESCE(coluna, padrão)` troca o vazio por um valor.',
  ],
};

const en: T = {
  title: 'The Mystery of the Empty Cell',
  subtitle: 'NULL and three-valued logic',
  objectives: [
    'Understand that NULL means "unknown value", different from 0 and from empty text',
    'Filter with IS NULL and IS NOT NULL, knowing why `= NULL` does not work',
    'Predict what happens with NULL in math, comparisons and filters (true, false or unknown)',
    'Replace NULL with a value using COALESCE and avoid the NOT IN trap',
  ],
  src: ['SQLite: NULL', 'SQLite: Expressions (operators, IS)', 'SQLite: Functions (COALESCE, IFNULL)', 'PostgreSQL: Comparisons and IS NULL'],
  fox: 'I want to send a coupon by email, but some customers have no email on file. And every time I try to find these gaps, the query answers me with silence. Shall we find out what is going on?',
  c1: {
    title: 'NULL means "we do not know"',
    body: [
      '`NULL` is not zero and it is not empty text. It means **absence of a value**: the data was not given, does not exist or is not known. Stock `0` says "there are none"; stock `NULL` would say "we do not know how many there are".',
      'Why does it matter? Because treating the unknown as zero ruins reports: an average that counts zero in place of missing data lies. SQL makes the gap explicit so you can decide what to do with it.',
      'To find empty cells, the test is `IS NULL` (and `IS NOT NULL` for the opposite). It is not `= NULL`: the reason comes in a moment.',
    ],
    tip: "In other databases: in Oracle, empty text '' is treated as NULL. In SQLite, PostgreSQL and MySQL, empty text and NULL are different things.",
  },
  c2: {
    title: 'Three-valued logic',
    body: [
      'In SQL a condition can be **true**, **false** or **unknown**. Any comparison with `NULL` is unknown, even `NULL = NULL`, because two unknowns may be different. `WHERE` only lets **true** pass: false and unknown are discarded.',
      "That is why `email <> 'ana@email.com'` does **not** bring people without an email. For Carla, \"is unknown different from ana@email.com?\" is unknown, and the row disappears without warning. It is one of the quietest errors in SQL.",
      "In math, NULL spoils everything: `10 + NULL` gives `NULL`, and joining text with NULL (`'Email: ' || email`) also gives `NULL`. `AND` and `OR` follow the logic: `FALSE AND NULL` is false, `TRUE OR NULL` is true, and `NOT NULL` is still unknown.",
    ],
    tip: 'To compare treating NULL as an ordinary value, SQLite accepts `a IS b`, and PostgreSQL has `a IS NOT DISTINCT FROM b`.',
  },
  c3: {
    title: 'COALESCE and the NOT IN trap',
    body: [
      "`COALESCE(a, b, ...)` returns the **first value that is not NULL**. It is used to put a default in reports: `COALESCE(email, 'sem email')`. It is standard SQL and works in every database; `IFNULL` (SQLite and MySQL) and `ISNULL` (SQL Server) are relatives that accept only two values.",
      'The `NOT IN` trap: `x NOT IN (1, 2, NULL)` is the same as `x <> 1 AND x <> 2 AND x <> NULL`, and the last part is unknown. Result: **no row passes**, and there is no error at all. If the list (or a subquery) may contain NULL, remove the NULLs first or use another form.',
      'Practical summary: for data that may be missing, ask yourself "what if NULL shows up here?" before calling the query done.',
    ],
    tip: "Run `SELECT nome FROM clientes WHERE cidade NOT IN ('Recife', NULL);` and see the empty result.",
  },
  q1: {
    question: 'The table clientes has 10 rows and 3 of them have no email. How many customers does this query return?',
    opts: [
      ['9, everyone except Ana', 'It sounds logical, but the 3 without email also disappear: for them the comparison is unknown, and WHERE only lets true pass.'],
      ['0, because there is NULL in the column', 'NULL only affects the rows that have it. The other 6 rows pass normally.'],
      ['6, because the rows without email are also left out', 'Right. That is 10, minus Ana, minus 3 without email. To include them, add `OR email IS NULL`.'],
    ],
  },
  q2: {
    question: 'What does this query return?',
    opts: [
      ['No rows', 'Right. For each city other than Recife, the comparison with NULL is unknown and the whole result becomes unknown. With NOT IN, one NULL in the list brings everything down.'],
      ['All customers who do not live in Recife', 'That would be expected, but the NULL in the list breaks the NOT IN and no row passes.'],
      ['An error, because NULL cannot be inside IN', 'The database accepts the NULL in the list without complaining. That is why the trap is dangerous: there is no error, rows are just missing.'],
    ],
  },
  m1: {
    prompt: 'Three customers have no email, but this query returned nobody. Why?',
    opts: [
      ['`= NULL` is never true; the right way is `IS NULL`', 'Exactly. Comparing with NULL gives unknown, even `NULL = NULL`. Use `WHERE email IS NULL`.'],
      ["Quotes are missing: it should be 'NULL'", "'NULL' with quotes is the TEXT \"NULL\", which nobody has as an email."],
      ['NULL only works on numeric columns', 'NULL exists in columns of any type.'],
    ],
  },
  m2: {
    prompt: 'The report shows the contato column empty for three customers, instead of "Email: ...". Why?',
    opts: [
      ['The `||` operator does not work with columns', 'It works: it joins text from columns and from fixed text. The problem is the missing value.'],
      ['Joining text with NULL gives NULL, and the gap was not handled with COALESCE', "Right. One fix: `'Email: ' || COALESCE(email, 'not given')`."],
      ['The column email is spelled wrong', 'The column exists and works for people who have an email. It only fails on the rows with NULL.'],
    ],
  },
  b1: {
    prompt: 'Build the query: name and city of the customers who have no email on file.',
    explain: 'The test for empty is `IS NULL`, never `= NULL`. `IS NOT NULL` would do the opposite.',
  },
  s1: {
    prompt: 'Coupon list: show **nome** and **email** of the customers who **have** an email on file.',
    hints: ['The opposite of IS NULL is IS NOT NULL.', 'The filter goes in WHERE, after FROM.', 'WHERE email IS NOT NULL'],
  },
  s2: {
    prompt: 'The owner will call those without an email. Show **nome** and **cidade** of the customers **without an email** who live in **São Paulo**.',
    hints: ['Two conditions must hold together: AND.', 'One is a test for empty, the other is a text comparison (with the accent and single quotes).', "WHERE email IS NULL AND cidade = 'São Paulo'"],
  },
  s3: {
    prompt: 'Show the **nome** of each customer and a column **contato** with the email or, if there is none, the text `sem email`.',
    hints: ['Use COALESCE to replace NULL with a text.', 'COALESCE takes the value and the replacement: `COALESCE(email, ...)`.', "SELECT nome, COALESCE(email, 'sem email') AS contato FROM clientes;"],
  },
  s4: {
    prompt: 'Satisfaction survey: show **nome** and **email** of all customers except those whose email is `ana@email.com` or `gabi@email.com`, **including** those without an email (the owner will call them).',
    hints: ['`NOT IN` alone drops people with an empty email (unknown).', 'Add a second condition with OR to bring the NULLs back.', "WHERE email NOT IN ('ana@email.com', 'gabi@email.com') OR email IS NULL"],
  },
  recap: [
    '`NULL` means unknown: it is not 0 and not empty text.',
    'Compare with `IS NULL` and `IS NOT NULL`. `= NULL` is never true, not even `NULL = NULL`.',
    'A condition can be true, false or unknown, and WHERE only lets true pass. That is why `<>` and `NOT IN` lose rows with NULL without warning.',
    'Math and text joining with NULL give NULL. `COALESCE(column, default)` replaces the gap with a value.',
  ],
};

const es: T = {
  title: 'El Misterio del Vacío',
  subtitle: 'NULL y la lógica de tres valores',
  objectives: [
    'Entender que NULL es "valor desconocido", distinto de 0 y de texto vacío',
    'Filtrar con IS NULL e IS NOT NULL, sabiendo por qué `= NULL` no funciona',
    'Prever qué pasa con NULL en cuentas, comparaciones y filtros (verdadero, falso o desconocido)',
    'Cambiar NULL por un valor con COALESCE y evitar la trampa del NOT IN',
  ],
  src: ['SQLite: NULL', 'SQLite: Expresiones (operadores, IS)', 'SQLite: Funciones (COALESCE, IFNULL)', 'PostgreSQL: Comparaciones e IS NULL'],
  fox: 'Quiero mandar un cupón por correo, pero algunos clientes no tienen email registrado. Y cada vez que intento encontrar esos huecos, la consulta me responde con silencio. ¿Descubrimos qué está pasando?',
  c1: {
    title: 'NULL es "no sabemos"',
    body: [
      '`NULL` no es cero y no es texto vacío. Significa **ausencia de valor**: el dato no se informó, no existe o no se sabe. Un stock `0` dice "no hay ninguno"; un stock `NULL` diría "no sabemos cuántos hay".',
      '¿Por qué importa? Porque tratar lo desconocido como cero arruina los informes: un promedio que cuenta cero en lugar de un dato faltante miente. SQL deja el vacío explícito para que decidas qué hacer con él.',
      'Para encontrar celdas vacías, la prueba es `IS NULL` (e `IS NOT NULL` para lo contrario). No es `= NULL`: el motivo viene enseguida.',
    ],
    tip: "En otros motores: en Oracle, el texto vacío '' se trata como NULL. En SQLite, PostgreSQL y MySQL, texto vacío y NULL son cosas distintas.",
  },
  c2: {
    title: 'La lógica de tres valores',
    body: [
      'En SQL una condición puede dar **verdadero**, **falso** o **desconocido**. Cualquier comparación con `NULL` da desconocido, incluso `NULL = NULL`, porque dos desconocidos pueden ser distintos. `WHERE` solo deja pasar lo **verdadero**: falso y desconocido se descartan.',
      "Por eso `email <> 'ana@email.com'` **no** trae a quien no tiene email. Para Carla, \"¿desconocido es distinto de ana@email.com?\" es desconocido, y la fila desaparece sin aviso. Es uno de los errores más silenciosos de SQL.",
      "En cuentas, NULL contamina todo: `10 + NULL` da `NULL`, y unir texto con NULL (`'Email: ' || email`) también da `NULL`. `AND` y `OR` siguen la lógica: `FALSE AND NULL` es falso, `TRUE OR NULL` es verdadero, y `NOT NULL` sigue siendo desconocido.",
    ],
    tip: 'Para comparar tratando NULL como un valor común, SQLite acepta `a IS b`, y PostgreSQL tiene `a IS NOT DISTINCT FROM b`.',
  },
  c3: {
    title: 'COALESCE y la trampa del NOT IN',
    body: [
      "`COALESCE(a, b, ...)` devuelve el **primer valor que no es NULL**. Sirve para poner un valor por defecto en los informes: `COALESCE(email, 'sem email')`. Es SQL estándar y funciona en todos los motores; `IFNULL` (SQLite y MySQL) e `ISNULL` (SQL Server) son parientes que aceptan solo dos valores.",
      'La trampa del `NOT IN`: `x NOT IN (1, 2, NULL)` equivale a `x <> 1 AND x <> 2 AND x <> NULL`, y la última parte es desconocida. Resultado: **ninguna fila pasa**, y no hay ningún error. Si la lista (o una subconsulta) puede tener NULL, quita los NULL antes o usa otra forma.',
      'Resumen práctico: para datos que pueden faltar, pregúntate "¿y si aquí llega NULL?" antes de dar la consulta por terminada.',
    ],
    tip: "Ejecuta `SELECT nome FROM clientes WHERE cidade NOT IN ('Recife', NULL);` y mira el resultado vacío.",
  },
  q1: {
    question: 'La tabla clientes tiene 10 filas y 3 de ellas no tienen email. ¿Cuántos clientes trae esta consulta?',
    opts: [
      ['9, todos menos Ana', 'Parece lógico, pero los 3 sin email también desaparecen: para ellos la comparación da desconocido, y WHERE solo deja pasar lo verdadero.'],
      ['0, porque hay NULL en la columna', 'NULL solo afecta a las filas que lo tienen. Las otras 6 filas pasan normalmente.'],
      ['6, porque las filas sin email también quedan fuera', 'Así es. Son 10, menos Ana, menos 3 sin email. Para incluirlas, agrega `OR email IS NULL`.'],
    ],
  },
  q2: {
    question: '¿Qué devuelve esta consulta?',
    opts: [
      ['Ninguna fila', 'Así es. Para cada ciudad distinta de Recife, la comparación con NULL da desconocido y todo el resultado se vuelve desconocido. Con NOT IN, un NULL en la lista tumba todo.'],
      ['Todos los clientes que no viven en Recife', 'Sería lo esperado, pero el NULL en la lista arruina el NOT IN y ninguna fila pasa.'],
      ['Un error, porque NULL no puede estar dentro de IN', 'La base acepta el NULL en la lista sin quejarse. Por eso la trampa es peligrosa: no hay error, solo faltan filas.'],
    ],
  },
  m1: {
    prompt: 'Tres clientes no tienen email, pero esta consulta no trajo a nadie. ¿Por qué?',
    opts: [
      ['`= NULL` nunca es verdadero; lo correcto es `IS NULL`', 'Exacto. Comparar con NULL da desconocido, incluso `NULL = NULL`. Usa `WHERE email IS NULL`.'],
      ["Faltaron comillas: debería ser 'NULL'", "'NULL' con comillas es el TEXTO \"NULL\", que nadie tiene como email."],
      ['NULL solo funciona en columnas numéricas', 'NULL existe en columnas de cualquier tipo.'],
    ],
  },
  m2: {
    prompt: 'El informe muestra la columna contato vacía para tres clientes, en vez de "Email: ...". ¿Por qué?',
    opts: [
      ['El operador `||` no funciona con columnas', 'Funciona: une textos de columnas y de textos fijos. El problema es el valor ausente.'],
      ['Unir texto con NULL da NULL, y faltó tratar el vacío con COALESCE', "Así es. Una solución: `'Email: ' || COALESCE(email, 'no informado')`."],
      ['La columna email está mal escrita', 'La columna existe y funciona para quien tiene email. Solo falla en las filas con NULL.'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta: nombre y ciudad de los clientes que no tienen email registrado.',
    explain: 'La prueba de vacío es `IS NULL`, nunca `= NULL`. `IS NOT NULL` haría lo contrario.',
  },
  s1: {
    prompt: 'Lista del cupón: muestra **nome** y **email** de los clientes que **tienen** email registrado.',
    hints: ['Lo contrario de IS NULL es IS NOT NULL.', 'El filtro va en el WHERE, después del FROM.', 'WHERE email IS NOT NULL'],
  },
  s2: {
    prompt: 'La dueña va a llamar a quienes no tienen email. Muestra **nome** y **cidade** de los clientes **sin email** que viven en **São Paulo**.',
    hints: ['Son dos condiciones que valen juntas: AND.', 'Una es una prueba de vacío, la otra es una comparación de texto (con la tilde y comillas simples).', "WHERE email IS NULL AND cidade = 'São Paulo'"],
  },
  s3: {
    prompt: 'Muestra el **nome** de cada cliente y una columna **contato** con el email o, si no hay, el texto `sem email`.',
    hints: ['Usa COALESCE para cambiar el NULL por un texto.', 'COALESCE recibe el valor y el reemplazo: `COALESCE(email, ...)`.', "SELECT nome, COALESCE(email, 'sem email') AS contato FROM clientes;"],
  },
  s4: {
    prompt: 'Encuesta de satisfacción: muestra **nome** y **email** de todos los clientes, excepto los que tienen el email `ana@email.com` o `gabi@email.com`, **incluyendo** a quienes no tienen email (la dueña los va a llamar).',
    hints: ['`NOT IN` solo descarta a quienes tienen email vacío (desconocido).', 'Suma una segunda condición con OR para traer de vuelta los NULL.', "WHERE email NOT IN ('ana@email.com', 'gabi@email.com') OR email IS NULL"],
  },
  recap: [
    '`NULL` significa desconocido: no es 0 y no es texto vacío.',
    'Compara con `IS NULL` e `IS NOT NULL`. `= NULL` nunca es verdadero, ni siquiera `NULL = NULL`.',
    'Una condición puede dar verdadero, falso o desconocido, y WHERE solo deja pasar lo verdadero. Por eso `<>` y `NOT IN` pierden filas con NULL sin avisar.',
    'Cuentas y unión de texto con NULL dan NULL. `COALESCE(columna, valor)` cambia el vacío por un valor.',
  ],
};

export const lesson: LocalizedLesson = { number: 6, pt: build(pt), en: build(en), es: build(es) };
