import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 3 · Tipos de dados (SQLite: afinidade, typeof()).

type Opt = [text: string, why: string];
const opts = (list: Opt[], correct: number) =>
  list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true as const } : {}) }));

const SRC = [
  { label: 'SQLite: Tipos de dados (datatype3)', url: 'https://www.sqlite.org/datatype3.html' },
  { label: 'SQLite: Funções nativas (typeof)', url: 'https://www.sqlite.org/lang_corefunc.html' },
  { label: 'SQLite: Funções de data e hora', url: 'https://www.sqlite.org/lang_datefunc.html' },
  { label: 'PostgreSQL: Tipos de dados', url: 'https://www.postgresql.org/docs/current/datatype.html' },
];

const SQL = {
  c1: 'SELECT typeof(id) AS tipo_id, typeof(nome) AS tipo_nome, typeof(preco) AS tipo_preco, typeof(estoque) AS tipo_estoque FROM produtos WHERE id = 1;',
  c2: 'SELECT data, typeof(data) AS tipo_data, typeof(1 = 1) AS tipo_booleano FROM pedidos WHERE id = 1;',
  c3: 'SELECT nome, email, typeof(email) AS tipo_email FROM clientes;',
  c4: "SELECT typeof(1), typeof(1.5), typeof('1'), typeof(NULL), typeof(1 + 1.5), typeof('7' + 1);",
  q1code: 'SELECT typeof(email) FROM clientes WHERE id = 3;',
  q2code: 'SELECT 0.1 + 0.2;',
  b1: ['SELECT', 'typeof(preco)', 'FROM', 'produtos', ';'],
  b1d: ['nome', 'WHERE'],
  m1: "SELECT nome FROM clientes WHERE email = '';",
  m2: "SELECT '9' < '10';",
  s1: 'SELECT typeof(id), typeof(nome), typeof(cidade), typeof(email), typeof(idade) FROM clientes WHERE id = 1;',
  s2: "SELECT nome FROM clientes WHERE typeof(email) = 'null';",
  s3: 'SELECT typeof(preco), typeof(estoque), typeof(preco * estoque) FROM produtos WHERE id = 1;',
};

interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  fox: string;
  c1: { title: string; body: string[]; tip: string };
  c2: { title: string; body: string[]; tip: string };
  c3: { title: string; body: string[]; tip: string };
  c4: { title: string; body: string[]; tip: string };
  q1: { question: string; o: Opt[] };
  q2: { question: string; o: Opt[] };
  q3: { question: string; o: Opt[] };
  q4: { question: string; o: Opt[] };
  b1: { prompt: string; explain: string };
  m1: { prompt: string; o: Opt[] };
  m2: { prompt: string; o: Opt[] };
  s1: { prompt: string; hints: string[] };
  s2: { prompt: string; hints: string[] };
  s3: { prompt: string; hints: string[] };
  recap: string[];
}

const make = (t: T): Lesson => ({
  id: 'sql-w1-p03',
  title: t.title,
  subtitle: t.subtitle,
  objectives: t.objectives,
  sources: SRC,
  steps: [
    { kind: 'intro', id: 'i', fox: t.fox },
    { kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body, syntax: 'SELECT typeof(coluna) FROM tabela;', example: SQL.c1, tip: t.c1.tip },
    { kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body, example: SQL.c2, tip: t.c2.tip },
    { kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body, example: SQL.c3, tip: t.c3.tip },
    { kind: 'concept', id: 'c4', title: t.c4.title, body: t.c4.body, example: SQL.c4, tip: t.c4.tip },
    { kind: 'choice', id: 'q1', question: t.q1.question, code: SQL.q1code, options: opts(t.q1.o, 2) },
    { kind: 'choice', id: 'q2', question: t.q2.question, code: SQL.q2code, options: opts(t.q2.o, 0) },
    { kind: 'choice', id: 'q3', question: t.q3.question, options: opts(t.q3.o, 1) },
    { kind: 'choice', id: 'q4', question: t.q4.question, options: opts(t.q4.o, 2) },
    { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: SQL.b1, distractors: SQL.b1d, explain: t.b1.explain },
    { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: SQL.m1, options: opts(t.m1.o, 1) },
    { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: SQL.m2, options: opts(t.m2.o, 0) },
    { kind: 'sql', id: 's1', prompt: t.s1.prompt, starter: '', solution: SQL.s1, hints: t.s1.hints },
    { kind: 'sql', id: 's2', prompt: t.s2.prompt, starter: '', solution: SQL.s2, hints: t.s2.hints },
    { kind: 'sql', id: 's3', prompt: t.s3.prompt, starter: '', solution: SQL.s3, hints: t.s3.hints },
    { kind: 'recap', id: 'r', points: t.recap },
  ],
});

const pt: T = {
  title: 'Tipos de dados',
  subtitle: 'Inteiro, decimal, texto, data, booleano e NULL',
  objectives: [
    'Reconhecer os tipos básicos: inteiro, decimal, texto, data e booleano',
    'Entender NULL como ausência de valor, diferente de zero e de texto vazio',
    'Usar typeof() para ver o tipo de um valor no SQLite',
    'Saber que o SQLite é flexível (afinidade) e como isso difere de PostgreSQL, MySQL e SQL Server',
  ],
  fox: 'A dona do café notou que alguns clientes estão sem email e quer saber como o banco guarda cada informação. Vou olhar o tipo de cada coluna.',
  c1: {
    title: 'Números e texto',
    body: [
      'Todo dado tem um **tipo**, que diz que tipo de coisa ele é e o que dá para fazer com ele. Os mais comuns: **inteiro** (1, 120, sem vírgula), **decimal** (6.50, com casas) e **texto** ("Cappuccino").',
      'No SQLite, o inteiro se chama `INTEGER`, o decimal `REAL` e o texto `TEXT`. A função `typeof(coluna)` mostra o tipo do valor que está guardado. O `AS` só dá um nome à coluna do resultado.',
      'Atenção com dinheiro: o decimal `REAL` é aproximado, e contas como 0.1 + 0.2 podem dar 0.30000000000000004. Em bancos como PostgreSQL existe `NUMERIC`, que é exato e mais indicado para valores em reais. Outra opção é guardar o valor em centavos, como inteiro.',
    ],
    tip: 'Execute e veja: id e estoque são integer, nome é text, preco é real.',
  },
  c2: {
    title: 'Datas e verdadeiro ou falso',
    body: [
      'O SQLite **não tem** um tipo próprio para datas. Ele guarda a data como **texto** no formato `AAAA-MM-DD` (ano, mês e dia), como `2026-11-02`. Esse formato ordena certo: quando você ordena o texto, as datas ficam em ordem cronológica.',
      'Para o **booleano** (verdadeiro ou falso), o SQLite usa números: **1** é verdadeiro e **0** é falso. O resultado de uma comparação como `1 = 1` já vem como integer.',
      'Já PostgreSQL, MySQL e SQL Server têm tipos próprios para data (`DATE`) e, em alguns, para booleano. Por isso, quando você ler datas em outros bancos, o jeito de montar e somar datas muda.',
    ],
    tip: 'Evite guardar datas como 02/11/2026: esse texto não ordena por data (o dia vem primeiro) e confunde quem lê no formato americano.',
  },
  c3: {
    title: 'NULL: a ausência de valor',
    body: [
      '`NULL` não é zero e não é texto vazio. É a marca de "não sabemos" ou "não existe". Na tabela `clientes`, a Carla, o Felipe e a Isabela não deixaram email, então o email deles é `NULL`.',
      'Zero é um número que significa "nenhum". Texto vazio é um texto sem letras. `NULL` é a **falta** de qualquer valor, e por isso o `typeof` devolve `null`.',
      'Essa diferença importa nas contas e nos filtros: comparar com `NULL` exige cuidado, e isso será assunto de uma fase só dele, mais adiante.',
    ],
    tip: 'Na coluna email aparecem três linhas com tipo null. Elas ficam vazias na tela, mas não são texto vazio.',
  },
  c4: {
    title: 'SQLite é flexível; os outros bancos são rígidos',
    body: [
      'No SQLite, o tipo da coluna é uma **afinidade**: uma preferência, não uma obrigação. Uma coluna `INTEGER` tenta transformar o que recebe em inteiro, mas aceita outro valor se não der. O `typeof` mostra o tipo do **valor**, e não da coluna.',
      'Observe no exemplo: `1` é integer, `1.5` é real, `\'1\'` (entre aspas) é text, `NULL` é null. Uma conta mistura tipos: `1 + 1.5` vira real, e `\'7\' + 1` converte o texto em número e dá integer.',
      'PostgreSQL, MySQL e SQL Server são **rígidos**: a coluna tem um tipo fixo (`INTEGER`, `NUMERIC(10,2)`, `VARCHAR`, `DATE`, `BOOLEAN` ou `BIT`) e rejeitam um valor que não cabe nele. Isso evita sujeira, mas exige declarar cada coluna com cuidado.',
    ],
    tip: 'Em outros bancos: o `typeof` é do SQLite. No PostgreSQL existe `pg_typeof(valor)`. No MySQL e no SQL Server você consulta o tipo na definição da tabela. O booleano é BOOLEAN no PostgreSQL e BIT no SQL Server.',
  },
  q1: {
    question: 'O que o `typeof(email)` devolve para a Carla (cliente 3), que não tem email cadastrado?',
    o: [
      ['text, porque o email é um texto', 'A coluna é de texto, mas o valor da Carla não existe. O typeof olha o valor guardado.'],
      ['integer, porque o resultado é zero', 'NULL não é zero. É a ausência de valor.'],
      ['null, porque não há valor guardado', 'Exato. O typeof devolve null quando o valor é NULL.'],
    ],
  },
  q2: {
    question: 'Esta conta pode devolver 0.30000000000000004 e não exatamente 0.3. Por quê?',
    o: [
      ['O decimal em formato REAL é aproximado, então pequenos erros aparecem', 'Isso. Por isso, para dinheiro, bancos usam NUMERIC (exato) ou guardam centavos como inteiro.'],
      ['O SQLite não sabe somar números com vírgula', 'Ele soma. O detalhe é a forma aproximada de guardar o decimal.'],
      ['Porque 0.1 e 0.2 são texto', 'Sem aspas, eles são números. Entre aspas seriam texto.'],
    ],
  },
  q3: {
    question: 'Qual forma de guardar uma data funciona melhor para ordenar do mais antigo ao mais novo no SQLite?',
    o: [
      ['02/11/2026 (dia, mês e ano)', 'Como texto, o dia vem primeiro e a ordem sai errada entre meses e anos.'],
      ['2026-11-02 (ano, mês e dia)', 'Isso. Com o ano na frente, a ordem do texto é a ordem cronológica.'],
      ['2 de novembro de 2026', 'Texto livre não ordena por data e muda de idioma para idioma.'],
    ],
  },
  q4: {
    question: 'Como o SQLite guarda um valor booleano, como verdadeiro ou falso?',
    o: [
      ['Como a palavra TRUE ou FALSE, em texto', 'Escrever assim cria um texto qualquer, sem o efeito de verdadeiro ou falso.'],
      ['Com um tipo próprio chamado BOOLEAN, igual ao PostgreSQL', 'O SQLite aceita o nome, mas não tem tipo próprio. Ele guarda um número.'],
      ['Como número: 1 para verdadeiro e 0 para falso', 'Exato. Por isso typeof(1 = 1) devolve integer.'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta que mostra o tipo guardado em cada preço da tabela produtos.',
    explain: 'typeof(preco) pergunta o tipo de cada valor de preço, e FROM produtos diz de qual tabela. O resultado é real em todas as linhas.',
  },
  m1: {
    prompt: 'A dona quer a lista de clientes sem email, mas esta consulta não devolve nenhuma linha. Por quê?',
    o: [
      ['A coluna email não existe na tabela clientes', 'Ela existe. O problema é o que se compara com ela.'],
      ['Os emails ausentes são NULL, não texto vazio, e NULL não é igual a \'\'', 'Isso. NULL é ausência de valor. Para achá-los, a fase de NULL ensina IS NULL.'],
      ['Faltou usar aspas duplas em volta do email', 'Aspas duplas serviriam para nomes de colunas. O texto vazio já usa aspas simples.'],
    ],
  },
  m2: {
    prompt: 'A dona esperava 1 (verdadeiro, porque 9 é menor que 10), mas a consulta devolve 0. O que aconteceu?',
    o: [
      ['Os valores estão entre aspas, são texto, e o texto compara letra por letra', 'Exato. Como texto, "9" vem depois de "1", então "9" não é menor que "10". Sem aspas seria número.'],
      ['O SQLite não sabe comparar dois números', 'Sabe sim, quando eles são números. Aqui, pelas aspas, são texto.'],
      ['O sinal < está invertido no SQLite', 'O sinal vale o mesmo em todos os bancos. A causa são as aspas.'],
    ],
  },
  s1: {
    prompt: 'Para conferir a tabela, mostre o `typeof` de cada coluna (`id`, `nome`, `cidade`, `email`, `idade`, nessa ordem) do cliente de `id` 1.',
    hints: ['Use typeof(coluna) para cada uma, separadas por vírgula.', 'Filtre com WHERE id = 1 no final.', 'SELECT typeof(id), typeof(nome), typeof(cidade), typeof(email), typeof(idade) FROM clientes WHERE id = 1;'],
  },
  s2: {
    prompt: 'A dona quer ligar para quem não deixou email. Mostre o **nome** dos clientes cujo `typeof(email)` é `null`.',
    hints: ['Use WHERE com typeof(email) na condição.', 'O texto a comparar é \'null\' (entre aspas simples).', "SELECT nome FROM clientes WHERE typeof(email) = 'null';"],
  },
  s3: {
    prompt: 'No produto de `id` 1, mostre `typeof(preco)`, `typeof(estoque)` e `typeof(preco * estoque)`, nessa ordem. Um decimal vezes um inteiro dá que tipo?',
    hints: ['Você pode usar typeof em cima de uma conta: typeof(preco * estoque).', 'Separe os três typeof com vírgula e filtre com WHERE id = 1.', 'SELECT typeof(preco), typeof(estoque), typeof(preco * estoque) FROM produtos WHERE id = 1;'],
  },
  recap: [
    'Tipos básicos: inteiro (`INTEGER`), decimal (`REAL`), texto (`TEXT`), data e booleano. No SQLite, data é texto `AAAA-MM-DD` e booleano é 1 ou 0.',
    '`NULL` é ausência de valor. Não é zero nem texto vazio, e o `typeof` devolve `null`.',
    '`typeof(coluna)` mostra o tipo do valor guardado. O SQLite tem afinidade (flexível), e PostgreSQL, MySQL e SQL Server são rígidos.',
    'Decimal aproximado (`REAL`) pode dar erros pequenos. Para dinheiro, prefira `NUMERIC` onde existir, ou guarde centavos como inteiro.',
  ],
};

const en: T = {
  title: 'Data types',
  subtitle: 'Integer, decimal, text, date, boolean and NULL',
  objectives: [
    'Recognize the basic types: integer, decimal, text, date and boolean',
    'Understand NULL as the absence of a value, different from zero and from empty text',
    'Use typeof() to see the type of a value in SQLite',
    'Know that SQLite is flexible (affinity) and how that differs from PostgreSQL, MySQL and SQL Server',
  ],
  fox: 'The café owner noticed that some customers have no email, and she wants to know how the database stores each piece of information. I will look at the type of each column.',
  c1: {
    title: 'Numbers and text',
    body: [
      'Every piece of data has a **type**, which says what kind of thing it is and what you can do with it. The most common ones: **integer** (1, 120, no decimals), **decimal** (6.50, with decimals) and **text** ("Cappuccino"). The table and column names stay in Portuguese because the café is Brazilian.',
      'In SQLite, integer is `INTEGER`, decimal is `REAL` and text is `TEXT`. The `typeof(column)` function shows the type of the stored value. The `AS` just gives a name to the result column.',
      'Careful with money: the `REAL` decimal is approximate, and sums like 0.1 + 0.2 can give 0.30000000000000004. In databases like PostgreSQL there is `NUMERIC`, which is exact and better for money. Another option is to store the amount in cents, as an integer.',
    ],
    tip: 'Run it and see: id and estoque are integer, nome is text, preco is real.',
  },
  c2: {
    title: 'Dates and true or false',
    body: [
      'SQLite **has no** type of its own for dates. It stores a date as **text** in the `YYYY-MM-DD` format (year, month, day), like `2026-11-02`. This format sorts correctly: when you sort the text, the dates come out in chronological order.',
      'For the **boolean** (true or false), SQLite uses numbers: **1** is true and **0** is false. The result of a comparison like `1 = 1` already comes as an integer.',
      'PostgreSQL, MySQL and SQL Server have their own type for dates (`DATE`) and, in some, for booleans. So when you read dates in other databases, the way to build and add dates changes.',
    ],
    tip: 'Avoid storing dates as 02/11/2026: that text does not sort by date (the day comes first) and confuses people who read the American format.',
  },
  c3: {
    title: 'NULL: the absence of a value',
    body: [
      '`NULL` is not zero and it is not empty text. It marks "we do not know" or "it does not exist". In the `clientes` table, Carla, Felipe and Isabela did not leave an email, so their email is `NULL`.',
      'Zero is a number that means "none". Empty text is text with no letters. `NULL` is the **lack** of any value, which is why `typeof` returns `null`.',
      'This difference matters in sums and filters: comparing with `NULL` needs care, and that will be the topic of a whole phase later on.',
    ],
    tip: 'In the email column, three rows show type null. They look blank on screen, but they are not empty text.',
  },
  c4: {
    title: 'SQLite is flexible; other databases are strict',
    body: [
      'In SQLite, a column\'s type is an **affinity**: a preference, not an obligation. An `INTEGER` column tries to turn what it receives into an integer, but accepts another value if it cannot. `typeof` shows the type of the **value**, not of the column.',
      'Look at the example: `1` is integer, `1.5` is real, `\'1\'` (in quotes) is text, `NULL` is null. A sum mixes types: `1 + 1.5` becomes real, and `\'7\' + 1` converts the text to a number and gives integer.',
      'PostgreSQL, MySQL and SQL Server are **strict**: the column has a fixed type (`INTEGER`, `NUMERIC(10,2)`, `VARCHAR`, `DATE`, `BOOLEAN` or `BIT`) and they reject a value that does not fit. This avoids messy data, but you must declare each column carefully.',
    ],
    tip: 'In other databases: `typeof` is SQLite. PostgreSQL has `pg_typeof(value)`. In MySQL and SQL Server you check the type in the table definition. Boolean is BOOLEAN in PostgreSQL and BIT in SQL Server.',
  },
  q1: {
    question: 'What does `typeof(email)` return for Carla (customer 3), who has no email on file?',
    o: [
      ['text, because an email is text', 'The column is text, but Carla\'s value does not exist. typeof looks at the stored value.'],
      ['integer, because the result is zero', 'NULL is not zero. It is the absence of a value.'],
      ['null, because there is no stored value', 'Exactly. typeof returns null when the value is NULL.'],
    ],
  },
  q2: {
    question: 'This sum can return 0.30000000000000004 instead of exactly 0.3. Why?',
    o: [
      ['The REAL decimal is approximate, so tiny errors show up', 'Yes. That is why for money, databases use NUMERIC (exact) or store cents as an integer.'],
      ['SQLite cannot add numbers with decimals', 'It can. The detail is the approximate way decimals are stored.'],
      ['Because 0.1 and 0.2 are text', 'Without quotes they are numbers. In quotes they would be text.'],
    ],
  },
  q3: {
    question: 'Which way of storing a date works best for sorting from oldest to newest in SQLite?',
    o: [
      ['02/11/2026 (day, month, year)', 'As text, the day comes first and the order comes out wrong across months and years.'],
      ['2026-11-02 (year, month, day)', 'Yes. With the year first, the text order is the chronological order.'],
      ['2 November 2026', 'Free text does not sort by date and changes from language to language.'],
    ],
  },
  q4: {
    question: 'How does SQLite store a boolean value, like true or false?',
    o: [
      ['As the word TRUE or FALSE, in text', 'Writing it that way creates plain text, without the effect of true or false.'],
      ['With its own type called BOOLEAN, like PostgreSQL', 'SQLite accepts the name, but has no real type for it. It stores a number.'],
      ['As a number: 1 for true and 0 for false', 'Exactly. That is why typeof(1 = 1) returns integer.'],
    ],
  },
  b1: {
    prompt: 'Build the query that shows the type stored in each price of the produtos table.',
    explain: 'typeof(preco) asks for the type of each price value, and FROM produtos says which table. The result is real in every row.',
  },
  m1: {
    prompt: 'The owner wants the list of customers without an email, but this query returns no rows. Why?',
    o: [
      ['The email column does not exist in the clientes table', 'It exists. The problem is what it is compared with.'],
      ['Missing emails are NULL, not empty text, and NULL is not equal to \'\'', 'Yes. NULL is the absence of a value. To find them, the NULL phase teaches IS NULL.'],
      ['Double quotes are missing around the email', 'Double quotes would be for column names. Empty text already uses single quotes.'],
    ],
  },
  m2: {
    prompt: 'The owner expected 1 (true, because 9 is less than 10), but the query returns 0. What happened?',
    o: [
      ['The values are in quotes, so they are text, and text is compared character by character', 'Exactly. As text, "9" comes after "1", so "9" is not less than "10". Without quotes they would be numbers.'],
      ['SQLite cannot compare two numbers', 'It can, when they are numbers. Here, because of the quotes, they are text.'],
      ['The < sign is reversed in SQLite', 'The sign means the same in every database. The cause is the quotes.'],
    ],
  },
  s1: {
    prompt: 'To check the table, show the `typeof` of each column (`id`, `nome`, `cidade`, `email`, `idade`, in that order) for the customer with `id` 1.',
    hints: ['Use typeof(column) for each one, separated by commas.', 'Filter with WHERE id = 1 at the end.', 'SELECT typeof(id), typeof(nome), typeof(cidade), typeof(email), typeof(idade) FROM clientes WHERE id = 1;'],
  },
  s2: {
    prompt: 'The owner wants to call whoever did not leave an email. Show the **nome** of customers whose `typeof(email)` is `null`.',
    hints: ['Use WHERE with typeof(email) in the condition.', 'The text to compare with is \'null\' (in single quotes).', "SELECT nome FROM clientes WHERE typeof(email) = 'null';"],
  },
  s3: {
    prompt: 'For the product with `id` 1, show `typeof(preco)`, `typeof(estoque)` and `typeof(preco * estoque)`, in that order. A decimal times an integer gives which type?',
    hints: ['You can use typeof on a calculation: typeof(preco * estoque).', 'Separate the three typeof with commas and filter with WHERE id = 1.', 'SELECT typeof(preco), typeof(estoque), typeof(preco * estoque) FROM produtos WHERE id = 1;'],
  },
  recap: [
    'Basic types: integer (`INTEGER`), decimal (`REAL`), text (`TEXT`), date and boolean. In SQLite, a date is text `YYYY-MM-DD` and a boolean is 1 or 0.',
    '`NULL` is the absence of a value. It is not zero or empty text, and `typeof` returns `null`.',
    '`typeof(column)` shows the type of the stored value. SQLite has affinity (flexible), while PostgreSQL, MySQL and SQL Server are strict.',
    'Approximate decimals (`REAL`) can give tiny errors. For money, prefer `NUMERIC` where it exists, or store cents as an integer.',
  ],
};

const es: T = {
  title: 'Tipos de datos',
  subtitle: 'Entero, decimal, texto, fecha, booleano y NULL',
  objectives: [
    'Reconocer los tipos básicos: entero, decimal, texto, fecha y booleano',
    'Entender NULL como ausencia de valor, distinto de cero y de texto vacío',
    'Usar typeof() para ver el tipo de un valor en SQLite',
    'Saber que SQLite es flexible (afinidad) y en qué se diferencia de PostgreSQL, MySQL y SQL Server',
  ],
  fox: 'La dueña del café notó que algunos clientes no tienen correo y quiere saber cómo guarda la base cada dato. Voy a mirar el tipo de cada columna.',
  c1: {
    title: 'Números y texto',
    body: [
      'Todo dato tiene un **tipo**, que dice qué clase de cosa es y qué se puede hacer con él. Los más comunes: **entero** (1, 120, sin decimales), **decimal** (6.50, con decimales) y **texto** ("Cappuccino"). Los nombres de tablas y columnas quedan en portugués porque el café es brasileño.',
      'En SQLite, el entero se llama `INTEGER`, el decimal `REAL` y el texto `TEXT`. La función `typeof(columna)` muestra el tipo del valor guardado. El `AS` solo le da un nombre a la columna del resultado.',
      'Cuidado con el dinero: el decimal `REAL` es aproximado, y cuentas como 0.1 + 0.2 pueden dar 0.30000000000000004. En bases como PostgreSQL existe `NUMERIC`, que es exacto y más indicado para dinero. Otra opción es guardar el valor en centavos, como entero.',
    ],
    tip: 'Ejecuta y mira: id y estoque son integer, nome es text, preco es real.',
  },
  c2: {
    title: 'Fechas y verdadero o falso',
    body: [
      'SQLite **no tiene** un tipo propio para fechas. Guarda la fecha como **texto** en el formato `AAAA-MM-DD` (año, mes y día), como `2026-11-02`. Ese formato ordena bien: al ordenar el texto, las fechas quedan en orden cronológico.',
      'Para el **booleano** (verdadero o falso), SQLite usa números: **1** es verdadero y **0** es falso. El resultado de una comparación como `1 = 1` ya viene como integer.',
      'PostgreSQL, MySQL y SQL Server tienen tipos propios para fecha (`DATE`) y, en algunos, para booleano. Por eso, al leer fechas en otras bases, cambia la forma de armar y sumar fechas.',
    ],
    tip: 'Evita guardar fechas como 02/11/2026: ese texto no ordena por fecha (el día va primero) y confunde a quien lee en formato estadounidense.',
  },
  c3: {
    title: 'NULL: la ausencia de valor',
    body: [
      '`NULL` no es cero ni texto vacío. Es la marca de "no sabemos" o "no existe". En la tabla `clientes`, Carla, Felipe e Isabela no dejaron correo, así que su correo es `NULL`.',
      'Cero es un número que significa "ninguno". El texto vacío es un texto sin letras. `NULL` es la **falta** de cualquier valor, y por eso `typeof` devuelve `null`.',
      'Esta diferencia importa en las cuentas y los filtros: comparar con `NULL` exige cuidado, y será tema de una fase completa más adelante.',
    ],
    tip: 'En la columna email aparecen tres filas con tipo null. Se ven en blanco en pantalla, pero no son texto vacío.',
  },
  c4: {
    title: 'SQLite es flexible; las otras bases son estrictas',
    body: [
      'En SQLite, el tipo de la columna es una **afinidad**: una preferencia, no una obligación. Una columna `INTEGER` intenta convertir lo que recibe en entero, pero acepta otro valor si no puede. `typeof` muestra el tipo del **valor**, no de la columna.',
      'Mira el ejemplo: `1` es integer, `1.5` es real, `\'1\'` (entre comillas) es text, `NULL` es null. Una cuenta mezcla tipos: `1 + 1.5` se vuelve real, y `\'7\' + 1` convierte el texto en número y da integer.',
      'PostgreSQL, MySQL y SQL Server son **estrictos**: la columna tiene un tipo fijo (`INTEGER`, `NUMERIC(10,2)`, `VARCHAR`, `DATE`, `BOOLEAN` o `BIT`) y rechazan un valor que no cabe. Eso evita datos sucios, pero exige declarar cada columna con cuidado.',
    ],
    tip: 'En otras bases: `typeof` es de SQLite. En PostgreSQL existe `pg_typeof(valor)`. En MySQL y SQL Server consultas el tipo en la definición de la tabla. El booleano es BOOLEAN en PostgreSQL y BIT en SQL Server.',
  },
  q1: {
    question: '¿Qué devuelve `typeof(email)` para Carla (cliente 3), que no tiene correo registrado?',
    o: [
      ['text, porque el correo es texto', 'La columna es de texto, pero el valor de Carla no existe. typeof mira el valor guardado.'],
      ['integer, porque el resultado es cero', 'NULL no es cero. Es la ausencia de valor.'],
      ['null, porque no hay valor guardado', 'Exacto. typeof devuelve null cuando el valor es NULL.'],
    ],
  },
  q2: {
    question: 'Esta cuenta puede devolver 0.30000000000000004 y no exactamente 0.3. ¿Por qué?',
    o: [
      ['El decimal REAL es aproximado, y aparecen pequeños errores', 'Eso. Por eso, para dinero, las bases usan NUMERIC (exacto) o guardan centavos como entero.'],
      ['SQLite no sabe sumar números con decimales', 'Sí suma. El detalle es la forma aproximada de guardar el decimal.'],
      ['Porque 0.1 y 0.2 son texto', 'Sin comillas son números. Entre comillas serían texto.'],
    ],
  },
  q3: {
    question: '¿Qué forma de guardar una fecha funciona mejor para ordenar de la más antigua a la más nueva en SQLite?',
    o: [
      ['02/11/2026 (día, mes y año)', 'Como texto, el día va primero y el orden sale mal entre meses y años.'],
      ['2026-11-02 (año, mes y día)', 'Eso. Con el año primero, el orden del texto es el orden cronológico.'],
      ['2 de noviembre de 2026', 'El texto libre no ordena por fecha y cambia de un idioma a otro.'],
    ],
  },
  q4: {
    question: '¿Cómo guarda SQLite un valor booleano, como verdadero o falso?',
    o: [
      ['Como la palabra TRUE o FALSE, en texto', 'Escribirlo así crea un texto cualquiera, sin el efecto de verdadero o falso.'],
      ['Con un tipo propio llamado BOOLEAN, igual que PostgreSQL', 'SQLite acepta el nombre, pero no tiene un tipo propio. Guarda un número.'],
      ['Como número: 1 para verdadero y 0 para falso', 'Exacto. Por eso typeof(1 = 1) devuelve integer.'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta que muestra el tipo guardado en cada precio de la tabla produtos.',
    explain: 'typeof(preco) pregunta el tipo de cada valor de precio, y FROM produtos dice de qué tabla. El resultado es real en todas las filas.',
  },
  m1: {
    prompt: 'La dueña quiere la lista de clientes sin correo, pero esta consulta no devuelve ninguna fila. ¿Por qué?',
    o: [
      ['La columna email no existe en la tabla clientes', 'Existe. El problema es con qué se la compara.'],
      ['Los correos ausentes son NULL, no texto vacío, y NULL no es igual a \'\'', 'Eso. NULL es ausencia de valor. Para encontrarlos, la fase de NULL enseña IS NULL.'],
      ['Faltaron comillas dobles alrededor del correo', 'Las comillas dobles serían para nombres de columnas. El texto vacío ya usa comillas simples.'],
    ],
  },
  m2: {
    prompt: 'La dueña esperaba 1 (verdadero, porque 9 es menor que 10), pero la consulta devuelve 0. ¿Qué pasó?',
    o: [
      ['Los valores están entre comillas, son texto, y el texto se compara letra por letra', 'Exacto. Como texto, "9" va después de "1", así que "9" no es menor que "10". Sin comillas serían números.'],
      ['SQLite no sabe comparar dos números', 'Sí sabe, cuando son números. Aquí, por las comillas, son texto.'],
      ['El signo < está invertido en SQLite', 'El signo significa lo mismo en todas las bases. La causa son las comillas.'],
    ],
  },
  s1: {
    prompt: 'Para revisar la tabla, muestra el `typeof` de cada columna (`id`, `nome`, `cidade`, `email`, `idade`, en ese orden) del cliente con `id` 1.',
    hints: ['Usa typeof(columna) para cada una, separadas por coma.', 'Filtra con WHERE id = 1 al final.', 'SELECT typeof(id), typeof(nome), typeof(cidade), typeof(email), typeof(idade) FROM clientes WHERE id = 1;'],
  },
  s2: {
    prompt: 'La dueña quiere llamar a quien no dejó correo. Muestra el **nome** de los clientes cuyo `typeof(email)` es `null`.',
    hints: ['Usa WHERE con typeof(email) en la condición.', 'El texto a comparar es \'null\' (entre comillas simples).', "SELECT nome FROM clientes WHERE typeof(email) = 'null';"],
  },
  s3: {
    prompt: 'Para el producto con `id` 1, muestra `typeof(preco)`, `typeof(estoque)` y `typeof(preco * estoque)`, en ese orden. ¿Un decimal por un entero da qué tipo?',
    hints: ['Puedes usar typeof sobre una cuenta: typeof(preco * estoque).', 'Separa los tres typeof con coma y filtra con WHERE id = 1.', 'SELECT typeof(preco), typeof(estoque), typeof(preco * estoque) FROM produtos WHERE id = 1;'],
  },
  recap: [
    'Tipos básicos: entero (`INTEGER`), decimal (`REAL`), texto (`TEXT`), fecha y booleano. En SQLite, la fecha es texto `AAAA-MM-DD` y el booleano es 1 o 0.',
    '`NULL` es ausencia de valor. No es cero ni texto vacío, y `typeof` devuelve `null`.',
    '`typeof(columna)` muestra el tipo del valor guardado. SQLite tiene afinidad (flexible), y PostgreSQL, MySQL y SQL Server son estrictos.',
    'El decimal aproximado (`REAL`) puede dar errores pequeños. Para dinero, prefiere `NUMERIC` donde exista, o guarda centavos como entero.',
  ],
};

export const lesson: LocalizedLesson = { number: 3, pt: make(pt), en: make(en), es: make(es) };
