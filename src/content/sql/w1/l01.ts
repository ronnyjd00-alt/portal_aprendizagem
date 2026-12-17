import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 1 · O que é um banco de dados. Todo SQL é compartilhado; só os textos mudam por idioma.

type Opt = [text: string, why: string];
const opts = (list: Opt[], correct: number) =>
  list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true as const } : {}) }));

const SRC = [
  { label: 'SQLite: SELECT', url: 'https://www.sqlite.org/lang_select.html' },
  { label: 'PostgreSQL: Tutorial (conceitos)', url: 'https://www.postgresql.org/docs/current/tutorial-concepts.html' },
  { label: 'PostgreSQL: Tutorial (consultas)', url: 'https://www.postgresql.org/docs/current/tutorial-select.html' },
];

const SQL = {
  c1: 'SELECT * FROM produtos;',
  c2: 'SELECT nome, preco FROM produtos;',
  c3: 'SELECT COUNT(*) FROM pedidos;',
  b1: ['SELECT', '*', 'FROM', 'clientes', ';'],
  b1d: ['WHERE', 'produtos'],
  m1: 'SELECT * produtos;',
  m2: 'SELECT * FROM produto;',
  s1: 'SELECT * FROM pedidos;',
  s2: 'SELECT nome, cidade FROM clientes;',
  s3: 'SELECT COUNT(*) FROM clientes;',
};

interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  fox: string;
  c1: { title: string; body: string[]; tip: string };
  c2: { title: string; body: string[]; tip: string };
  c3: { title: string; body: string[]; tip: string };
  q1: { question: string; o: Opt[] };
  q2: { question: string; o: Opt[] };
  q3: { question: string; o: Opt[] };
  b1: { prompt: string; explain: string };
  m1: { prompt: string; o: Opt[] };
  m2: { prompt: string; o: Opt[] };
  s1: { prompt: string; hints: string[] };
  s2: { prompt: string; hints: string[] };
  s3: { prompt: string; hints: string[] };
  recap: string[];
}

const make = (t: T): Lesson => ({
  id: 'sql-w1-p01',
  title: t.title,
  subtitle: t.subtitle,
  objectives: t.objectives,
  sources: SRC,
  steps: [
    { kind: 'intro', id: 'i', fox: t.fox },
    { kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body, syntax: 'SELECT * FROM nome_da_tabela;', example: SQL.c1, tip: t.c1.tip },
    { kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body, example: SQL.c2, tip: t.c2.tip },
    { kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body, example: SQL.c3, tip: t.c3.tip },
    { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.o, 0) },
    { kind: 'choice', id: 'q2', question: t.q2.question, options: opts(t.q2.o, 1) },
    { kind: 'choice', id: 'q3', question: t.q3.question, options: opts(t.q3.o, 2) },
    { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: SQL.b1, distractors: SQL.b1d, explain: t.b1.explain },
    { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: SQL.m1, options: opts(t.m1.o, 0) },
    { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: SQL.m2, options: opts(t.m2.o, 2) },
    { kind: 'sql', id: 's1', prompt: t.s1.prompt, starter: '', solution: SQL.s1, hints: t.s1.hints },
    { kind: 'sql', id: 's2', prompt: t.s2.prompt, starter: '', solution: SQL.s2, hints: t.s2.hints },
    { kind: 'sql', id: 's3', prompt: t.s3.prompt, starter: '', solution: SQL.s3, hints: t.s3.hints },
    { kind: 'recap', id: 'r', points: t.recap },
  ],
});

const pt: T = {
  title: 'O que é um banco de dados',
  subtitle: 'Tabelas, linhas, colunas e o primeiro olhar no SQL',
  objectives: [
    'Explicar o que é um banco de dados, uma tabela, uma linha e uma coluna',
    'Saber em que um banco se parece com uma planilha e em que ele é diferente',
    'Entender para que serve o SQL e ver as primeiras consultas rodando',
  ],
  fox: 'Oi, eu sou a Rubi. Acabei de herdar um café e tudo o que ele guarda está num banco de dados. Vem comigo descobrir o que tem lá dentro.',
  c1: {
    title: 'Um banco é um conjunto de tabelas',
    body: [
      'Um **banco de dados** é um lugar organizado para guardar informações. Dentro dele, cada assunto vive numa **tabela**. No café da Rubi temos três: `clientes`, `produtos` e `pedidos`.',
      'Cada **linha** da tabela é um registro, ou seja, uma coisa só: um cliente, um produto, um pedido. Cada **coluna** é uma informação que todo registro tem: nome, preço, cidade.',
      'Para olhar o que existe, usamos o comando `SELECT`. O `*` quer dizer "todas as colunas" e o `FROM` diz de qual tabela. Por enquanto é só um primeiro olhar: vamos estudar o `SELECT` com calma mais à frente.',
    ],
    tip: 'Execute e conte: são 12 linhas (produtos) e 5 colunas. Os nomes das tabelas e das colunas ficam sempre em português, igual ao banco do café.',
  },
  c2: {
    title: 'Planilha e banco: parecidos, mas não iguais',
    body: [
      'Uma planilha também tem linhas e colunas, então a ideia lhe é familiar. A diferença aparece quando o negócio cresce.',
      'No banco, cada coluna tem **regras** (o preço precisa ser número, o nome não pode ficar vazio), muitas pessoas leem e alteram **ao mesmo tempo**, e as tabelas podem se **ligar** umas às outras. Ele aguenta milhões de linhas, algo que uma planilha costuma travar para abrir.',
      'Outra diferença é como você trabalha: na planilha você clica, filtra e arrasta. No banco você **escreve uma pergunta** e ela pode ser repetida amanhã, igualzinha, sem refazer cliques.',
    ],
    tip: 'Em outros bancos: PostgreSQL, MySQL e SQL Server funcionam como servidores. O SQLite, que usamos aqui, é um arquivo só e roda dentro do navegador. A ideia de tabela, linha e coluna é a mesma nos quatro.',
  },
  c3: {
    title: 'O que o SQL faz',
    body: [
      'SQL é a linguagem para conversar com o banco. O nome vem de "linguagem de consulta estruturada" em inglês.',
      'Ele é **declarativo**: você diz **o que** quer, e o banco decide **como** buscar. Você não explica onde procurar nem em que ordem.',
      'Com SQL dá para ler dados, inserir, alterar e apagar. Neste primeiro mundo vamos só **ler**, que já responde muita pergunta da dona do café, como "quantos pedidos tivemos?".',
    ],
    tip: 'Cada banco fala um "dialeto" um pouco diferente (por exemplo, como limitar linhas). O básico que você aprende aqui vale em todos eles, e avisaremos onde muda.',
  },
  q1: {
    question: 'Na tabela `produtos`, o que é uma LINHA?',
    o: [
      ['Um produto específico, como o Cappuccino', 'Isso! Cada linha é um registro: um produto com todos os seus dados.'],
      ['A coluna preco', 'Coluna é a informação (preço) que todo produto tem. A linha é o produto em si.'],
      ['O banco de dados inteiro', 'O banco tem várias tabelas, e cada tabela tem várias linhas.'],
    ],
  },
  q2: {
    question: 'Qual destas é uma vantagem real de um banco de dados sobre uma planilha?',
    o: [
      ['O banco não usa linhas nem colunas', 'Usa sim. A tabela de um banco também tem linhas e colunas, como numa planilha.'],
      ['Ele impõe regras às colunas e muita gente pode usar ao mesmo tempo', 'Isso mesmo. Regras (tipo, campo obrigatório) e acesso simultâneo são o que mais separa os dois.'],
      ['A planilha não consegue guardar mais de cem linhas', 'Consegue bem mais que isso. O problema é que, com muitos dados e muita gente, ela fica lenta e sem regras.'],
    ],
  },
  q3: {
    question: 'SQL é uma linguagem declarativa. O que isso significa?',
    o: [
      ['Você precisa descrever passo a passo como o banco deve procurar', 'Isso seria o contrário. Em SQL você não ensina o caminho de busca.'],
      ['Ela só serve para apagar dados', 'SQL lê, insere, altera e apaga. Neste mundo usamos principalmente a leitura.'],
      ['Você diz o que quer ver, e o banco decide como buscar', 'Exato. Você descreve o resultado, e o banco escolhe o melhor caminho.'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta que mostra TODOS os dados da tabela clientes.',
    explain: 'SELECT (o que trazer), * (todas as colunas), FROM (de onde) e clientes (a tabela). O ponto e vírgula fecha o comando.',
  },
  m1: {
    prompt: 'Esta consulta dá erro. Por quê?',
    o: [
      ['Faltou o FROM antes do nome da tabela', 'Exato. Sem FROM, o banco não sabe que "produtos" é uma tabela.'],
      ['O * deveria ficar no final', 'A ordem é sempre SELECT colunas FROM tabela. O * vem logo depois do SELECT.'],
      ['As palavras-chave deveriam estar em minúsculas', 'SQL aceita select, SELECT ou Select. Usamos maiúsculas só para ler melhor.'],
    ],
  },
  m2: {
    prompt: 'A consulta dá o erro "no such table: produto". O que está errado?',
    o: [
      ['O banco não permite o asterisco', 'O asterisco é permitido e muito usado para ver uma tabela inteira.'],
      ['Falta um ponto e vírgula no meio', 'O ponto e vírgula só fecha o comando no final. Aqui o erro é outro.'],
      ['O nome da tabela está no singular, mas ela se chama produtos', 'Isso. O nome precisa ser idêntico ao da tabela. Aqui é "produtos", no plural.'],
    ],
  },
  s1: {
    prompt: 'A dona do café quer ver todos os pedidos que já foram feitos. Mostre todos os dados da tabela **pedidos**.',
    hints: ['Use o mesmo formato do exemplo da tabela produtos.', 'O formato é SELECT * FROM ...', 'A tabela se chama pedidos: SELECT * FROM pedidos;'],
  },
  s2: {
    prompt: 'Agora ela só quer uma lista de clientes com **nome** e **cidade**, nessa ordem.',
    hints: ['No lugar do *, escreva os nomes das colunas.', 'Separe as colunas com vírgula: nome, cidade.', 'SELECT nome, cidade FROM clientes;'],
  },
  s3: {
    prompt: 'A pergunta do dia: **quantos clientes** o café tem? Use `COUNT(*)`, que conta linhas.',
    hints: ['COUNT(*) conta quantas linhas existem.', 'Troque a tabela do exemplo dos pedidos pela tabela certa.', 'SELECT COUNT(*) FROM clientes;'],
  },
  recap: [
    'Um banco guarda assuntos em tabelas. Cada linha é um registro e cada coluna é uma informação sobre ele.',
    'Banco e planilha se parecem, mas o banco tem regras nas colunas, aguenta muito mais dados e deixa muita gente trabalhar ao mesmo tempo.',
    'SQL é declarativo: você escreve o que quer ver e o banco escolhe como buscar.',
    '`SELECT * FROM tabela;` mostra tudo. O nome da tabela precisa ser exato, e o FROM não pode faltar.',
  ],
};

const en: T = {
  title: 'What is a database',
  subtitle: 'Tables, rows, columns and a first look at SQL',
  objectives: [
    'Explain what a database, a table, a row and a column are',
    'Know how a database is like a spreadsheet and how it is different',
    'Understand what SQL is for and see the first queries run',
  ],
  fox: 'Hi, I am Rubi. I just inherited a café, and everything it keeps is stored in a database. Come with me and let us find out what is inside.',
  c1: {
    title: 'A database is a set of tables',
    body: [
      'A **database** is an organized place to keep information. Inside it, each subject lives in its own **table**. Rubi\'s café has three: `clientes` (customers), `produtos` (products) and `pedidos` (orders). The table names are in Portuguese because the café is Brazilian.',
      'Each **row** of a table is one record: one customer, one product, one order. Each **column** is a piece of information that every record has: name, price, city.',
      'To look at the data we use the `SELECT` command. The `*` means "all columns" and `FROM` says which table. For now this is just a first look. We will study `SELECT` properly later.',
    ],
    tip: 'Run it and count: 12 rows (products) and 5 columns. Table and column names always stay in Portuguese, just like the café\'s database.',
  },
  c2: {
    title: 'Spreadsheet and database: alike, but not the same',
    body: [
      'A spreadsheet also has rows and columns, so the idea feels familiar. The difference shows up when the business grows.',
      'In a database each column has **rules** (a price must be a number, a name cannot be empty), many people read and change data **at the same time**, and tables can be **linked** to each other. A database handles millions of rows, which a spreadsheet often cannot even open.',
      'You also work differently. In a spreadsheet you click, filter and drag. In a database you **write a question**, and you can run the same question again tomorrow without redoing any clicks.',
    ],
    tip: 'In other databases: PostgreSQL, MySQL and SQL Server run as servers. SQLite, which we use here, is a single file and runs inside your browser. The idea of table, row and column is the same in all four.',
  },
  c3: {
    title: 'What SQL does',
    body: [
      'SQL is the language we use to talk to a database. The name comes from "Structured Query Language".',
      'It is **declarative**: you say **what** you want, and the database decides **how** to find it. You do not explain where to look or in what order.',
      'With SQL you can read, insert, change and delete data. In this first world we only **read**, which already answers many questions from the café owner, like "how many orders did we have?".',
    ],
    tip: 'Each database speaks a slightly different "dialect" (for example, how to limit rows). The basics you learn here work in all of them, and we will point out where things change.',
  },
  q1: {
    question: 'In the `produtos` table, what is a ROW?',
    o: [
      ['One specific product, like the Cappuccino', 'Yes! Each row is a record: one product with all of its data.'],
      ['The preco column', 'A column is the piece of information (price) that every product has. The row is the product itself.'],
      ['The whole database', 'The database has several tables, and each table has several rows.'],
    ],
  },
  q2: {
    question: 'Which of these is a real advantage of a database over a spreadsheet?',
    o: [
      ['A database does not use rows or columns', 'It does. A database table also has rows and columns, like a spreadsheet.'],
      ['It enforces rules on columns and many people can use it at once', 'Right. Rules (type, required field) and simultaneous access are what separate them most.'],
      ['A spreadsheet cannot hold more than one hundred rows', 'It can hold far more. The problem is that with lots of data and many users it gets slow and has no rules.'],
    ],
  },
  q3: {
    question: 'SQL is a declarative language. What does that mean?',
    o: [
      ['You must describe step by step how the database should search', 'That would be the opposite. In SQL you do not teach the search path.'],
      ['It is only used to delete data', 'SQL reads, inserts, changes and deletes. In this world we mostly read.'],
      ['You say what you want to see, and the database decides how to find it', 'Exactly. You describe the result, and the database picks the best way to get it.'],
    ],
  },
  b1: {
    prompt: 'Build the query that shows ALL the data in the clientes table.',
    explain: 'SELECT (what to bring), * (all columns), FROM (from where) and clientes (the table). The semicolon ends the command.',
  },
  m1: {
    prompt: 'This query gives an error. Why?',
    o: [
      ['FROM is missing before the table name', 'Exactly. Without FROM, the database does not know that "produtos" is a table.'],
      ['The * should be at the end', 'The order is always SELECT columns FROM table. The * comes right after SELECT.'],
      ['Keywords should be in lowercase', 'SQL accepts select, SELECT or Select. We use capitals only to make reading easier.'],
    ],
  },
  m2: {
    prompt: 'The query gives the error "no such table: produto". What is wrong?',
    o: [
      ['The database does not allow the asterisk', 'The asterisk is allowed and very common to see a whole table.'],
      ['A semicolon is missing in the middle', 'The semicolon only ends the command at the very end. The error here is something else.'],
      ['The table name is singular, but the table is called produtos', 'Yes. The name must match the table exactly. Here it is "produtos", in the plural.'],
    ],
  },
  s1: {
    prompt: 'The café owner wants to see every order that was ever made. Show all the data in the **pedidos** table.',
    hints: ['Use the same format as the produtos example.', 'The format is SELECT * FROM ...', 'The table is called pedidos: SELECT * FROM pedidos;'],
  },
  s2: {
    prompt: 'Now she only wants a list of customers with **nome** (name) and **cidade** (city), in that order.',
    hints: ['Instead of *, write the column names.', 'Separate the columns with a comma: nome, cidade.', 'SELECT nome, cidade FROM clientes;'],
  },
  s3: {
    prompt: 'Today\'s question: **how many customers** does the café have? Use `COUNT(*)`, which counts rows.',
    hints: ['COUNT(*) counts how many rows exist.', 'Swap the table in the orders example for the right one.', 'SELECT COUNT(*) FROM clientes;'],
  },
  recap: [
    'A database keeps subjects in tables. Each row is a record and each column is a piece of information about it.',
    'A database and a spreadsheet look alike, but the database has rules on columns, handles much more data and lets many people work at once.',
    'SQL is declarative: you write what you want to see and the database chooses how to find it.',
    '`SELECT * FROM table;` shows everything. The table name must be exact, and FROM cannot be missing.',
  ],
};

const es: T = {
  title: 'Qué es una base de datos',
  subtitle: 'Tablas, filas, columnas y un primer vistazo a SQL',
  objectives: [
    'Explicar qué es una base de datos, una tabla, una fila y una columna',
    'Saber en qué se parece una base a una hoja de cálculo y en qué se diferencia',
    'Entender para qué sirve SQL y ver las primeras consultas funcionando',
  ],
  fox: 'Hola, soy Rubi. Acabo de heredar un café y todo lo que guarda está en una base de datos. Ven conmigo a descubrir qué hay dentro.',
  c1: {
    title: 'Una base de datos es un conjunto de tablas',
    body: [
      'Una **base de datos** es un lugar organizado para guardar información. Dentro de ella, cada tema vive en una **tabla**. El café de Rubi tiene tres: `clientes`, `produtos` (productos) y `pedidos`. Los nombres de las tablas están en portugués porque el café es brasileño.',
      'Cada **fila** de la tabla es un registro: un cliente, un producto, un pedido. Cada **columna** es un dato que todo registro tiene: nombre, precio, ciudad.',
      'Para mirar los datos usamos el comando `SELECT`. El `*` significa "todas las columnas" y `FROM` indica de qué tabla. Por ahora es solo un primer vistazo. Estudiaremos `SELECT` con calma más adelante.',
    ],
    tip: 'Ejecútalo y cuenta: son 12 filas (productos) y 5 columnas. Los nombres de tablas y columnas siempre quedan en portugués, igual que la base del café.',
  },
  c2: {
    title: 'Hoja de cálculo y base de datos: parecidas, pero no iguales',
    body: [
      'Una hoja de cálculo también tiene filas y columnas, así que la idea te resulta familiar. La diferencia aparece cuando el negocio crece.',
      'En la base, cada columna tiene **reglas** (el precio debe ser un número, el nombre no puede quedar vacío), muchas personas leen y cambian datos **al mismo tiempo**, y las tablas se pueden **relacionar** entre sí. Soporta millones de filas, algo que una hoja de cálculo a menudo ni siquiera logra abrir.',
      'También trabajas distinto. En la hoja haces clic, filtras y arrastras. En la base **escribes una pregunta**, y puedes repetirla mañana igual, sin rehacer los clics.',
    ],
    tip: 'En otras bases: PostgreSQL, MySQL y SQL Server funcionan como servidores. SQLite, que usamos aquí, es un solo archivo y corre dentro del navegador. La idea de tabla, fila y columna es la misma en los cuatro.',
  },
  c3: {
    title: 'Qué hace SQL',
    body: [
      'SQL es el lenguaje para hablar con la base de datos. El nombre viene del inglés "Structured Query Language", lenguaje de consulta estructurado.',
      'Es **declarativo**: tú dices **qué** quieres y la base decide **cómo** buscarlo. No explicas dónde mirar ni en qué orden.',
      'Con SQL se puede leer, insertar, cambiar y borrar datos. En este primer mundo solo vamos a **leer**, que ya responde muchas preguntas de la dueña del café, como "¿cuántos pedidos tuvimos?".',
    ],
    tip: 'Cada base habla un "dialecto" un poco distinto (por ejemplo, cómo limitar filas). Lo básico que aprendes aquí sirve en todas, y avisaremos dónde cambia.',
  },
  q1: {
    question: 'En la tabla `produtos`, ¿qué es una FILA?',
    o: [
      ['Un producto específico, como el Cappuccino', '¡Eso! Cada fila es un registro: un producto con todos sus datos.'],
      ['La columna preco', 'La columna es el dato (precio) que todo producto tiene. La fila es el producto en sí.'],
      ['La base de datos entera', 'La base tiene varias tablas, y cada tabla tiene varias filas.'],
    ],
  },
  q2: {
    question: '¿Cuál de estas es una ventaja real de una base de datos sobre una hoja de cálculo?',
    o: [
      ['La base no usa filas ni columnas', 'Sí las usa. La tabla de una base también tiene filas y columnas, como en una hoja.'],
      ['Impone reglas a las columnas y mucha gente puede usarla a la vez', 'Eso es. Las reglas (tipo, campo obligatorio) y el acceso simultáneo son lo que más las separa.'],
      ['La hoja de cálculo no puede guardar más de cien filas', 'Puede guardar bastante más. El problema es que con muchos datos y mucha gente se vuelve lenta y sin reglas.'],
    ],
  },
  q3: {
    question: 'SQL es un lenguaje declarativo. ¿Qué significa eso?',
    o: [
      ['Debes describir paso a paso cómo debe buscar la base', 'Eso sería lo contrario. En SQL no enseñas el camino de búsqueda.'],
      ['Solo sirve para borrar datos', 'SQL lee, inserta, cambia y borra. En este mundo usamos sobre todo la lectura.'],
      ['Dices qué quieres ver y la base decide cómo buscarlo', 'Exacto. Describes el resultado y la base elige el mejor camino.'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta que muestra TODOS los datos de la tabla clientes.',
    explain: 'SELECT (qué traer), * (todas las columnas), FROM (de dónde) y clientes (la tabla). El punto y coma cierra el comando.',
  },
  m1: {
    prompt: 'Esta consulta da error. ¿Por qué?',
    o: [
      ['Falta el FROM antes del nombre de la tabla', 'Exacto. Sin FROM, la base no sabe que "produtos" es una tabla.'],
      ['El * debería ir al final', 'El orden siempre es SELECT columnas FROM tabla. El * va justo después de SELECT.'],
      ['Las palabras clave deberían estar en minúsculas', 'SQL acepta select, SELECT o Select. Usamos mayúsculas solo para leer mejor.'],
    ],
  },
  m2: {
    prompt: 'La consulta da el error "no such table: produto". ¿Qué está mal?',
    o: [
      ['La base no permite el asterisco', 'El asterisco está permitido y se usa mucho para ver una tabla completa.'],
      ['Falta un punto y coma en el medio', 'El punto y coma solo cierra el comando al final. El error aquí es otro.'],
      ['El nombre de la tabla está en singular, pero se llama produtos', 'Eso. El nombre debe ser idéntico al de la tabla. Aquí es "produtos", en plural.'],
    ],
  },
  s1: {
    prompt: 'La dueña del café quiere ver todos los pedidos que se hicieron. Muestra todos los datos de la tabla **pedidos**.',
    hints: ['Usa el mismo formato del ejemplo de la tabla produtos.', 'El formato es SELECT * FROM ...', 'La tabla se llama pedidos: SELECT * FROM pedidos;'],
  },
  s2: {
    prompt: 'Ahora solo quiere una lista de clientes con **nome** (nombre) y **cidade** (ciudad), en ese orden.',
    hints: ['En lugar del *, escribe los nombres de las columnas.', 'Separa las columnas con coma: nome, cidade.', 'SELECT nome, cidade FROM clientes;'],
  },
  s3: {
    prompt: 'La pregunta del día: **¿cuántos clientes** tiene el café? Usa `COUNT(*)`, que cuenta filas.',
    hints: ['COUNT(*) cuenta cuántas filas existen.', 'Cambia la tabla del ejemplo de pedidos por la correcta.', 'SELECT COUNT(*) FROM clientes;'],
  },
  recap: [
    'Una base guarda temas en tablas. Cada fila es un registro y cada columna es un dato sobre él.',
    'Base y hoja de cálculo se parecen, pero la base tiene reglas en las columnas, soporta muchos más datos y deja trabajar a mucha gente a la vez.',
    'SQL es declarativo: escribes qué quieres ver y la base elige cómo buscarlo.',
    '`SELECT * FROM tabla;` muestra todo. El nombre de la tabla debe ser exacto y no puede faltar el FROM.',
  ],
};

export const lesson: LocalizedLesson = { number: 1, pt: make(pt), en: make(en), es: make(es) };
