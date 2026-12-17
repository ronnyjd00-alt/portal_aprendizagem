import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 4: SELECT (colunas, * e por que evitar, apelidos, cálculos).
// O SQL é único e vive no construtor `build`; só os textos mudam por idioma.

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
  b1: { prompt: string; explain: string };
  s1: S; s2: S; s3: S; s4: S;
  recap: string[];
}

const SRC_URLS = [
  'https://www.sqlite.org/lang_select.html',
  'https://www.sqlite.org/lang_expr.html',
  'https://www.postgresql.org/docs/current/tutorial-select.html',
  'https://www.postgresql.org/docs/current/queries-select-lists.html',
];

const opts = (o: Opt[], correct: number) =>
  o.map(([text, why], i) => (i === correct ? { text, why, correct: true } : { text, why }));

function build(t: T): Lesson {
  return {
    id: 'sql-w1-p04',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC_URLS.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body,
        syntax: 'SELECT coluna1, coluna2 FROM tabela;',
        example: 'SELECT nome, preco FROM produtos;',
        tip: t.c1.tip,
      },
      { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.opts, 1) },
      {
        kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body,
        syntax: 'SELECT coluna AS apelido FROM tabela;',
        example: 'SELECT nome AS item, estoque AS quantidade FROM produtos;',
        tip: t.c2.tip,
      },
      { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: 'SELECT nome preco FROM produtos;', options: opts(t.m1.opts, 1) },
      { kind: 'choice', id: 'q3', question: t.q3.question, code: 'SELECT preco AS valor FROM produtos;', options: opts(t.q3.opts, 0) },
      {
        kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body,
        syntax: 'SELECT coluna * 2, coluna1 || coluna2 FROM tabela;',
        example: "SELECT nome || ' (' || categoria || ')' AS item, preco * estoque AS valor_em_estoque FROM produtos;",
        tip: t.c3.tip,
      },
      { kind: 'choice', id: 'q2', question: t.q2.question, code: 'SELECT 7 / 2;', options: opts(t.q2.opts, 2) },
      {
        kind: 'build', id: 'b1', prompt: t.b1.prompt,
        answer: ['SELECT', 'nome', ',', 'estoque', 'AS', 'quantidade', 'FROM', 'produtos', ';'],
        distractors: ['*', 'WHERE'],
        explain: t.b1.explain,
      },
      { kind: 'sql', id: 's1', prompt: t.s1.prompt, solution: 'SELECT nome, email FROM clientes;', hints: t.s1.hints },
      { kind: 'sql', id: 's2', prompt: t.s2.prompt, solution: 'SELECT nome, preco + 1.5 AS preco_novo FROM produtos;', hints: t.s2.hints },
      { kind: 'sql', id: 's3', prompt: t.s3.prompt, solution: "SELECT nome || ' - ' || cidade AS etiqueta FROM clientes;", hints: t.s3.hints },
      { kind: 'sql', id: 's4', prompt: t.s4.prompt, solution: 'SELECT nome, preco * estoque AS valor_em_estoque FROM produtos;', hints: t.s4.hints },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt: T = {
  title: 'O Cardápio',
  subtitle: 'SELECT: colunas, apelidos e cálculos',
  objectives: [
    'Escolher as colunas que você quer, em vez de trazer a tabela inteira',
    'Explicar por que `SELECT *` serve para espiar, mas deve ser evitado em consultas de verdade',
    'Dar apelidos às colunas com AS',
    'Fazer contas e juntar textos dentro do SELECT',
  ],
  src: ['SQLite: SELECT', 'SQLite: Expressões (operadores)', 'PostgreSQL: Tutorial de consultas', 'PostgreSQL: Lista de colunas do SELECT'],
  fox: 'Oi, eu sou a Rubi, dona de um café pequeno e cheio de dados. Hoje preciso montar o cardápio e uma lista de contatos, e cada pessoa só quer ver o que importa para ela. Vamos aprender a escolher o que aparece?',
  c1: {
    title: 'Escolha as colunas, não a tabela inteira',
    body: [
      'O `SELECT` diz **o que** mostrar e o `FROM` diz **de onde**. Depois do `SELECT` você lista as colunas separadas por **vírgula**, e o resultado vem na ordem em que você escreveu.',
      'O `*` significa "todas as colunas". É ótimo para **espiar** uma tabela que você nunca viu. Mas em consultas que ficam guardadas, como relatórios e aplicativos, é melhor evitá-lo.',
      'Por quê? Primeiro, o resultado muda sozinho se alguém criar ou apagar uma coluna. Segundo, você leva dados que ninguém pediu, e isso deixa tudo mais pesado e mais difícil de ler. Terceiro, listar as colunas deixa clara a sua intenção.',
    ],
    tip: 'Toque em Executar e depois troque a ordem das colunas (`preco, nome`) para ver o resultado mudar.',
  },
  c2: {
    title: 'Apelidos com AS',
    body: [
      'O `AS` dá um nome novo à coluna **só no resultado**. A tabela não muda. É útil quando o nome original é feio, abreviado ou pouco claro para quem vai ler o relatório.',
      'O `AS` é opcional, mas escreva sempre: sem ele, uma vírgula esquecida vira apelido sem querer (você vai ver isso já já).',
      'Se o apelido tiver espaço ou acento, use aspas duplas: `AS "valor total"`. Aspas duplas servem para **nomes**; aspas simples servem para **textos**.',
    ],
    tip: 'O apelido existe só no resultado, então ainda não dá para usá-lo dentro do `WHERE`. Voltaremos a isso na fase sobre a ordem de execução.',
  },
  c3: {
    title: 'Contas e textos dentro do SELECT',
    body: [
      'O `SELECT` também calcula. Use `+`, `-`, `*` e `/` com colunas e números. A conta é feita linha a linha, e parênteses mandam na ordem, como na escola. Decimal usa **ponto**: `preco * 1.1`.',
      'Cuidado com a divisão de inteiros: no SQLite e no PostgreSQL, `7 / 2` dá `3`, e não 3,5. Para ter casas decimais, escreva um dos lados com decimal: `7 / 2.0`.',
      "Para juntar textos, o padrão SQL usa `||`: `nome || ' - ' || cidade`. Dá até para escrever `SELECT 2 + 3;` sem tabela nenhuma, como numa calculadora.",
    ],
    tip: 'Em outros bancos: o SQL Server junta textos com `+`, e o MySQL usa `CONCAT(a, b)` (por padrão, o `||` do MySQL significa OR). No MySQL, `7 / 2` dá `3.5000`.',
  },
  q1: {
    question: 'A dona do café vai guardar uma consulta num relatório que roda todo mês. Por que é melhor listar as colunas do que usar `SELECT *`?',
    opts: [
      ['Porque o SQLite não aceita `*` em tabelas com muitas colunas', 'Isso não existe: o `*` funciona em qualquer tabela. O problema dele é outro: traz tudo, inclusive o que ninguém pediu.'],
      ['Porque o resultado só muda quando você quiser: colunas novas na tabela não bagunçam o relatório, e nada desnecessário é trazido', 'Isso mesmo. Listar as colunas deixa a consulta estável, mais leve e mais fácil de entender. Para espiar uma tabela nova, o `*` continua ótimo.'],
      ['Porque o `*` mostra só as colunas de texto', 'Não: o `*` mostra todas as colunas, de qualquer tipo. É justamente esse "tudo" que causa problemas em relatórios fixos.'],
    ],
  },
  q2: {
    question: 'O que esta consulta mostra no SQLite?',
    opts: [
      ['3,5', 'Seria o resultado numa calculadora, mas aqui os dois números são inteiros. O SQLite faz divisão inteira e descarta o resto.'],
      ['Um erro, porque falta o FROM', 'Não dá erro. O SELECT aceita contas sem tabela, e funciona como uma calculadora.'],
      ['3', 'Isso. Inteiro dividido por inteiro dá inteiro. Para obter 3,5, escreva `7 / 2.0`.'],
    ],
  },
  q3: {
    question: 'O que acontece com a tabela `produtos` depois de rodar esta consulta?',
    opts: [
      ['Nada: só o resultado mostra a coluna com o nome valor', 'Isso. O apelido vale só para aquele resultado. A tabela continua com a coluna preco.'],
      ['A coluna preco passa a se chamar valor para sempre', 'Renomear uma coluna de verdade é outro comando (ALTER TABLE). O `AS` só muda o rótulo no resultado.'],
      ['Dá erro, porque o AS só funciona com contas', 'O AS funciona com qualquer coluna ou expressão, com ou sem conta.'],
    ],
  },
  m1: {
    prompt: 'A dona queria ver nome e preço, mas o resultado veio com UMA coluna só, chamada "preco". O que aconteceu?',
    opts: [
      ['A coluna preco não existe na tabela', 'Ela existe. O problema é que, sem vírgula, ela nem foi lida como uma coluna a mostrar.'],
      ['Faltou a vírgula, então "preco" virou apelido da coluna nome', 'Exato. Como o AS é opcional, "nome preco" significa "nome AS preco". Erro silencioso clássico: a consulta roda, mas o resultado está errado.'],
      ['O SQLite só aceita uma coluna por vez', 'Aceita quantas você quiser, separadas por vírgula.'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta: o nome do produto e o estoque, com a coluna estoque aparecendo como "quantidade".',
    explain: 'Colunas separadas por vírgula, e o AS logo depois da coluna que ganha o apelido. Nada de `*`: só o que foi pedido.',
  },
  s1: {
    prompt: 'A dona quer uma lista de contatos para mandar novidades. Mostre **nome** e **email** de todos os clientes, nessa ordem.',
    hints: ['Você quer duas colunas, separadas por vírgula.', 'Comece com `SELECT nome, ...` e não esqueça o `FROM`.', 'SELECT nome, email FROM clientes;'],
  },
  s2: {
    prompt: 'Os custos subiram. Mostre o **nome** de cada produto e o preço com reajuste de 1,50 real, numa coluna chamada **preco_novo**.',
    hints: ['A conta é `preco + 1.5` (use ponto nos decimais).', 'Depois da conta, dê o apelido com `AS preco_novo`.', 'SELECT nome, preco + 1.5 AS preco_novo FROM produtos;'],
  },
  s3: {
    prompt: 'Para a mala direta, monte uma etiqueta por cliente no formato `Nome - Cidade` (por exemplo, `Ana - Recife`), numa coluna chamada **etiqueta**.',
    hints: ['Para juntar textos use `||`.', "O meio é um texto fixo com espaços: `' - '`.", "SELECT nome || ' - ' || cidade AS etiqueta FROM clientes;"],
  },
  s4: {
    prompt: 'A dona quer saber quanto dinheiro está parado no estoque. Mostre o **nome** e o valor de cada produto em estoque (preço vezes estoque), numa coluna chamada **valor_em_estoque**.',
    hints: ['Multiplique duas colunas da mesma linha: `preco * estoque`.', 'Dê o apelido valor_em_estoque com AS.', 'SELECT nome, preco * estoque AS valor_em_estoque FROM produtos;'],
  },
  recap: [
    'Liste as colunas separadas por vírgula: a ordem do SELECT é a ordem do resultado.',
    'Use `*` para espiar; em consultas de verdade, prefira listar as colunas (mais estável e mais leve).',
    '`AS` renomeia só no resultado. Vírgula esquecida vira apelido sem querer.',
    'Dá para calcular e juntar textos no SELECT. Decimal usa ponto, `/` entre inteiros dá inteiro, e `||` junta textos.',
  ],
};

const en: T = {
  title: 'The Menu',
  subtitle: 'SELECT: columns, aliases and calculations',
  objectives: [
    'Pick only the columns you want instead of the whole table',
    'Explain why `SELECT *` is fine for a quick look but should be avoided in real queries',
    'Rename columns in the result with AS',
    'Do math and join text inside SELECT',
  ],
  src: ['SQLite: SELECT', 'SQLite: Expressions (operators)', 'PostgreSQL: Queries tutorial', 'PostgreSQL: SELECT lists'],
  fox: 'Hi, I am Rubi, the owner of a small café full of data. Today I need to build the menu and a contact list, and each person only wants to see what matters to them. Shall we learn how to choose what appears?',
  c1: {
    title: 'Pick the columns, not the whole table',
    body: [
      '`SELECT` says **what** to show and `FROM` says **where from**. After `SELECT` you list the columns separated by **commas**, and the result comes in the order you wrote them. The table and column names are in Portuguese because the café is Brazilian; the SQL words stay in English.',
      '`*` means "all columns". It is great for **peeking** at a table you have never seen. But in queries that you keep, such as reports and apps, it is better to avoid it.',
      'Why? First, the result changes by itself if someone adds or removes a column. Second, you carry data nobody asked for, which makes everything heavier and harder to read. Third, listing the columns makes your intention clear.',
    ],
    tip: 'Tap Run, then swap the order of the columns (`preco, nome`) and see the result change.',
  },
  c2: {
    title: 'Aliases with AS',
    body: [
      '`AS` gives a column a new name **only in the result**. The table does not change. It helps when the original name is ugly, abbreviated or unclear to whoever reads the report.',
      '`AS` is optional, but always write it: without it, a forgotten comma turns into an alias by accident (you will see this in a moment).',
      'If the alias has a space or an accent, use double quotes: `AS "total value"`. Double quotes are for **names**; single quotes are for **text**.',
    ],
    tip: 'The alias exists only in the result, so you cannot use it inside `WHERE` yet. We will come back to this in the lesson about the order of execution.',
  },
  c3: {
    title: 'Math and text inside SELECT',
    body: [
      '`SELECT` can also calculate. Use `+`, `-`, `*` and `/` with columns and numbers. The math is done row by row, and parentheses set the order, like in school. Decimals use a **dot**: `preco * 1.1`.',
      'Watch out for integer division: in SQLite and PostgreSQL, `7 / 2` gives `3`, not 3.5. To get decimals, write one side as a decimal: `7 / 2.0`.',
      "To join text, standard SQL uses `||`: `nome || ' - ' || cidade`. You can even write `SELECT 2 + 3;` with no table at all, like a calculator.",
    ],
    tip: 'In other databases: SQL Server joins text with `+`, and MySQL uses `CONCAT(a, b)` (by default, `||` in MySQL means OR). In MySQL, `7 / 2` gives `3.5000`.',
  },
  q1: {
    question: 'The café owner will save a query in a report that runs every month. Why is it better to list the columns than to use `SELECT *`?',
    opts: [
      ['Because SQLite does not accept `*` on tables with many columns', 'That does not exist: `*` works on any table. Its problem is different: it brings everything, including what nobody asked for.'],
      ['Because the result only changes when you want it to: new columns in the table do not mess up the report, and nothing unnecessary is brought', 'Right. Listing the columns makes the query stable, lighter and easier to understand. To peek at a new table, `*` is still great.'],
      ['Because `*` shows only the text columns', 'No: `*` shows all columns, of any type. It is exactly this "everything" that causes trouble in fixed reports.'],
    ],
  },
  q2: {
    question: 'What does this query show in SQLite?',
    opts: [
      ['3.5', 'That would be the result on a calculator, but here both numbers are integers. SQLite does integer division and drops the remainder.'],
      ['An error, because FROM is missing', 'There is no error. SELECT accepts calculations without a table, and works like a calculator.'],
      ['3', 'Right. Integer divided by integer gives an integer. To get 3.5, write `7 / 2.0`.'],
    ],
  },
  q3: {
    question: 'What happens to the table `produtos` after running this query?',
    opts: [
      ['Nothing: only the result shows the column named valor', 'Right. The alias is valid only for that result. The table still has the column preco.'],
      ['The column preco is renamed to valor forever', 'Really renaming a column is another command (ALTER TABLE). `AS` only changes the label in the result.'],
      ['It fails, because AS only works with calculations', 'AS works with any column or expression, with or without a calculation.'],
    ],
  },
  m1: {
    prompt: 'The owner wanted to see name and price, but the result came with ONE column only, called "preco". What happened?',
    opts: [
      ['The column preco does not exist in the table', 'It exists. The problem is that, without a comma, it was not even read as a column to show.'],
      ['The comma is missing, so "preco" became an alias of the column nome', 'Exactly. Since AS is optional, "nome preco" means "nome AS preco". A classic silent error: the query runs, but the result is wrong.'],
      ['SQLite accepts only one column at a time', 'It accepts as many as you want, separated by commas.'],
    ],
  },
  b1: {
    prompt: 'Build the query: the product name and the stock, with the stock column appearing as "quantidade".',
    explain: 'Columns separated by a comma, and AS right after the column that gets the alias. No `*`: only what was asked.',
  },
  s1: {
    prompt: 'The owner wants a contact list to send news. Show **nome** and **email** of all customers, in that order.',
    hints: ['You want two columns, separated by a comma.', 'Start with `SELECT nome, ...` and do not forget `FROM`.', 'SELECT nome, email FROM clientes;'],
  },
  s2: {
    prompt: 'Costs went up. Show the **nome** of each product and its price with a 1.50 increase, in a column called **preco_novo**.',
    hints: ['The calculation is `preco + 1.5` (use a dot for decimals).', 'After the calculation, add the alias with `AS preco_novo`.', 'SELECT nome, preco + 1.5 AS preco_novo FROM produtos;'],
  },
  s3: {
    prompt: 'For a mailing, build one label per customer in the format `Name - City` (for example, `Ana - Recife`), in a column called **etiqueta**.',
    hints: ['To join text use `||`.', "The middle is fixed text with spaces: `' - '`.", "SELECT nome || ' - ' || cidade AS etiqueta FROM clientes;"],
  },
  s4: {
    prompt: 'The owner wants to know how much money is sitting in stock. Show the **nome** and the value of each product in stock (price times stock), in a column called **valor_em_estoque**.',
    hints: ['Multiply two columns of the same row: `preco * estoque`.', 'Give the alias valor_em_estoque with AS.', 'SELECT nome, preco * estoque AS valor_em_estoque FROM produtos;'],
  },
  recap: [
    'List columns separated by commas: the order in SELECT is the order in the result.',
    'Use `*` to peek; in real queries, prefer listing the columns (more stable and lighter).',
    '`AS` renames only in the result. A forgotten comma becomes an alias by accident.',
    'You can calculate and join text in SELECT. Decimals use a dot, `/` between integers gives an integer, and `||` joins text.',
  ],
};

const es: T = {
  title: 'El Menú',
  subtitle: 'SELECT: columnas, alias y cálculos',
  objectives: [
    'Elegir solo las columnas que quieres, en vez de traer la tabla completa',
    'Explicar por qué `SELECT *` sirve para echar un vistazo, pero debe evitarse en consultas reales',
    'Ponerle alias a las columnas con AS',
    'Hacer cuentas y unir textos dentro del SELECT',
  ],
  src: ['SQLite: SELECT', 'SQLite: Expresiones (operadores)', 'PostgreSQL: Tutorial de consultas', 'PostgreSQL: Lista de columnas del SELECT'],
  fox: 'Hola, soy Rubi, dueña de un café pequeño y lleno de datos. Hoy tengo que armar el menú y una lista de contactos, y cada persona solo quiere ver lo que le importa. ¿Aprendemos a elegir qué aparece?',
  c1: {
    title: 'Elige las columnas, no la tabla completa',
    body: [
      '`SELECT` dice **qué** mostrar y `FROM` dice **de dónde**. Después de `SELECT` listas las columnas separadas por **comas**, y el resultado sale en el orden en que las escribiste. Los nombres de tablas y columnas están en portugués porque el café es brasileño; las palabras de SQL quedan en inglés.',
      '`*` significa "todas las columnas". Es excelente para **echar un vistazo** a una tabla que nunca viste. Pero en consultas que se guardan, como informes y aplicaciones, es mejor evitarlo.',
      '¿Por qué? Primero, el resultado cambia solo si alguien crea o borra una columna. Segundo, traes datos que nadie pidió, y eso lo vuelve más pesado y más difícil de leer. Tercero, listar las columnas deja clara tu intención.',
    ],
    tip: 'Toca Ejecutar y luego cambia el orden de las columnas (`preco, nome`) para ver cómo cambia el resultado.',
  },
  c2: {
    title: 'Alias con AS',
    body: [
      '`AS` le da un nombre nuevo a la columna **solo en el resultado**. La tabla no cambia. Sirve cuando el nombre original es feo, abreviado o poco claro para quien lee el informe.',
      '`AS` es opcional, pero escríbelo siempre: sin él, una coma olvidada se convierte en alias sin querer (lo verás enseguida).',
      'Si el alias tiene espacio o tilde, usa comillas dobles: `AS "valor total"`. Las comillas dobles son para **nombres**; las comillas simples son para **textos**.',
    ],
    tip: 'El alias existe solo en el resultado, así que todavía no se puede usar dentro de `WHERE`. Volveremos a esto en la lección sobre el orden de ejecución.',
  },
  c3: {
    title: 'Cuentas y textos dentro del SELECT',
    body: [
      '`SELECT` también calcula. Usa `+`, `-`, `*` y `/` con columnas y números. La cuenta se hace fila por fila, y los paréntesis mandan en el orden, como en la escuela. El decimal usa **punto**: `preco * 1.1`.',
      'Cuidado con la división de enteros: en SQLite y PostgreSQL, `7 / 2` da `3`, no 3,5. Para obtener decimales, escribe uno de los lados con decimal: `7 / 2.0`.',
      "Para unir textos, el SQL estándar usa `||`: `nome || ' - ' || cidade`. Incluso puedes escribir `SELECT 2 + 3;` sin ninguna tabla, como en una calculadora.",
    ],
    tip: 'En otros motores: SQL Server une textos con `+`, y MySQL usa `CONCAT(a, b)` (por defecto, el `||` de MySQL significa OR). En MySQL, `7 / 2` da `3.5000`.',
  },
  q1: {
    question: 'La dueña del café va a guardar una consulta en un informe que corre todos los meses. ¿Por qué es mejor listar las columnas que usar `SELECT *`?',
    opts: [
      ['Porque SQLite no acepta `*` en tablas con muchas columnas', 'Eso no existe: `*` funciona en cualquier tabla. Su problema es otro: trae todo, incluso lo que nadie pidió.'],
      ['Porque el resultado solo cambia cuando tú quieras: las columnas nuevas de la tabla no desordenan el informe y no se trae nada innecesario', 'Así es. Listar las columnas hace la consulta estable, más liviana y más fácil de entender. Para echar un vistazo a una tabla nueva, `*` sigue siendo excelente.'],
      ['Porque `*` muestra solo las columnas de texto', 'No: `*` muestra todas las columnas, de cualquier tipo. Justamente ese "todo" causa problemas en informes fijos.'],
    ],
  },
  q2: {
    question: '¿Qué muestra esta consulta en SQLite?',
    opts: [
      ['3,5', 'Sería el resultado en una calculadora, pero aquí los dos números son enteros. SQLite hace división entera y descarta el resto.'],
      ['Un error, porque falta el FROM', 'No hay error. SELECT acepta cuentas sin tabla y funciona como una calculadora.'],
      ['3', 'Así es. Entero dividido entre entero da entero. Para obtener 3,5, escribe `7 / 2.0`.'],
    ],
  },
  q3: {
    question: '¿Qué pasa con la tabla `produtos` después de ejecutar esta consulta?',
    opts: [
      ['Nada: solo el resultado muestra la columna con el nombre valor', 'Así es. El alias vale solo para ese resultado. La tabla sigue con la columna preco.'],
      ['La columna preco pasa a llamarse valor para siempre', 'Renombrar una columna de verdad es otro comando (ALTER TABLE). `AS` solo cambia la etiqueta en el resultado.'],
      ['Da error, porque AS solo funciona con cuentas', 'AS funciona con cualquier columna o expresión, con o sin cuenta.'],
    ],
  },
  m1: {
    prompt: 'La dueña quería ver nombre y precio, pero el resultado vino con UNA sola columna, llamada "preco". ¿Qué pasó?',
    opts: [
      ['La columna preco no existe en la tabla', 'Existe. El problema es que, sin coma, ni siquiera se leyó como una columna para mostrar.'],
      ['Faltó la coma, así que "preco" se volvió alias de la columna nome', 'Exacto. Como AS es opcional, "nome preco" significa "nome AS preco". Error silencioso clásico: la consulta corre, pero el resultado está mal.'],
      ['SQLite solo acepta una columna por vez', 'Acepta todas las que quieras, separadas por comas.'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta: el nombre del producto y el stock, con la columna stock apareciendo como "quantidade".',
    explain: 'Columnas separadas por coma, y el AS justo después de la columna que recibe el alias. Nada de `*`: solo lo pedido.',
  },
  s1: {
    prompt: 'La dueña quiere una lista de contactos para enviar novedades. Muestra **nome** y **email** de todos los clientes, en ese orden.',
    hints: ['Quieres dos columnas, separadas por coma.', 'Empieza con `SELECT nome, ...` y no olvides el `FROM`.', 'SELECT nome, email FROM clientes;'],
  },
  s2: {
    prompt: 'Los costos subieron. Muestra el **nome** de cada producto y el precio con un aumento de 1,50, en una columna llamada **preco_novo**.',
    hints: ['La cuenta es `preco + 1.5` (usa punto en los decimales).', 'Después de la cuenta, agrega el alias con `AS preco_novo`.', 'SELECT nome, preco + 1.5 AS preco_novo FROM produtos;'],
  },
  s3: {
    prompt: 'Para el envío por correo, arma una etiqueta por cliente con el formato `Nombre - Ciudad` (por ejemplo, `Ana - Recife`), en una columna llamada **etiqueta**.',
    hints: ['Para unir textos usa `||`.', "El medio es un texto fijo con espacios: `' - '`.", "SELECT nome || ' - ' || cidade AS etiqueta FROM clientes;"],
  },
  s4: {
    prompt: 'La dueña quiere saber cuánto dinero está parado en el stock. Muestra el **nome** y el valor de cada producto en stock (precio por stock), en una columna llamada **valor_em_estoque**.',
    hints: ['Multiplica dos columnas de la misma fila: `preco * estoque`.', 'Ponle el alias valor_em_estoque con AS.', 'SELECT nome, preco * estoque AS valor_em_estoque FROM produtos;'],
  },
  recap: [
    'Lista las columnas separadas por coma: el orden del SELECT es el orden del resultado.',
    'Usa `*` para echar un vistazo; en consultas reales, prefiere listar las columnas (más estable y liviano).',
    '`AS` renombra solo en el resultado. Una coma olvidada se vuelve alias sin querer.',
    'Puedes calcular y unir textos en el SELECT. El decimal usa punto, `/` entre enteros da entero y `||` une textos.',
  ],
};

export const lesson: LocalizedLesson = { number: 4, pt: build(pt), en: build(en), es: build(es) };
