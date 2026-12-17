import type { Lesson, Step } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 8: funções escalares, CASE, COALESCE e NULLIF. O SQL é compartilhado; só os textos mudam por idioma.

const SRC = {
  core: { label: 'SQLite: Core functions', url: 'https://www.sqlite.org/lang_corefunc.html' },
  date: { label: 'SQLite: Date and time functions', url: 'https://www.sqlite.org/lang_datefunc.html' },
  expr: { label: 'SQLite: Expressions (CASE, operators)', url: 'https://www.sqlite.org/lang_expr.html' },
  types: { label: 'SQLite: Datatypes', url: 'https://www.sqlite.org/datatype3.html' },
  pgString: { label: 'PostgreSQL: String functions', url: 'https://www.postgresql.org/docs/current/functions-string.html' },
  pgMath: { label: 'PostgreSQL: Mathematical functions', url: 'https://www.postgresql.org/docs/current/functions-math.html' },
  pgCond: { label: 'PostgreSQL: CASE, COALESCE and NULLIF', url: 'https://www.postgresql.org/docs/current/functions-conditional.html' },
  pgDate: { label: 'PostgreSQL: Date/time functions', url: 'https://www.postgresql.org/docs/current/functions-datetime.html' },
};

const Q = {
  ex1: "SELECT UPPER(nome) AS maiusculo, LENGTH(nome) AS letras, SUBSTR(nome, 1, 3) AS inicio, REPLACE(cidade, 'Recife', 'Rec') AS cidade_curta, TRIM('  ' || nome || '  ') AS sem_espacos, nome || ' de ' || cidade AS ficha FROM clientes WHERE id <= 5;",
  ex2: "SELECT id, data, quantidade, ROUND(quantidade / 3.0, 1) AS terco, ABS(quantidade - 5) AS distancia_de_5, strftime('%d/%m/%Y', data) AS data_br, date(data, '+7 days') AS prazo FROM pedidos;",
  ex3: "SELECT nome, CASE WHEN preco >= 10 THEN 'premium' WHEN preco >= 7 THEN 'normal' ELSE 'barato' END AS faixa, COALESCE(NULLIF(estoque, 0), 'esgotado') AS situacao FROM produtos;",
  q1code: 'SELECT 7 / 2, 7 / 2.0;',
  q4code: "SELECT nome, preco, CASE WHEN preco >= 5 THEN 'a' WHEN preco >= 10 THEN 'b' ELSE 'c' END AS letra FROM produtos WHERE nome = 'Cheesecake';",
  m1: "SELECT nome || ' - ' || email AS contato FROM clientes;",
  m2: "SELECT id, data FROM pedidos WHERE data = '02/11/2026';",
  b1: ['SELECT', 'nome,', 'CASE WHEN', 'estoque = 0', 'THEN', "'esgotado'", 'ELSE', "'disponivel'", 'END', 'AS', 'situacao', 'FROM', 'produtos', ';'],
  b1d: ['WHEN', 'IF'],
  b2: ['SELECT', 'nome,', 'COALESCE(email, ', "'sem email')", 'AS', 'contato', 'FROM', 'clientes', ';'],
  b2d: ['NULLIF(email, ', 'WHERE'],
  s1: "SELECT UPPER(nome) AS etiqueta, LENGTH(nome) AS letras FROM clientes WHERE cidade = 'Recife';",
  s2: "SELECT nome, ROUND(preco * 1.10, 2) AS preco_novo FROM produtos WHERE categoria = 'Bebida';",
  s3: "SELECT id, strftime('%d/%m/%Y', data) AS data_br FROM pedidos WHERE status = 'pendente';",
  s4: "SELECT nome, CASE WHEN preco >= 10 THEN 'premium' WHEN preco >= 7 THEN 'normal' ELSE 'barato' END AS faixa FROM produtos;",
  s5: "SELECT nome || ' - ' || COALESCE(email, 'sem email') AS contato FROM clientes;",
};

type Opt = [string, string];
const O = (list: Opt[], correct: number) => list.map(([text, why], i) => ({ text, why, ...(i === correct ? { correct: true } : {}) }));

interface T {
  title: string;
  subtitle: string;
  objectives: string[];
  fox: string;
  c1: { title: string; body: string[]; tip: string };
  c2: { title: string; body: string[]; tip: string };
  c3: { title: string; body: string[]; tip: string };
  q1: { question: string; opts: Opt[] };
  q2: { question: string; opts: Opt[] };
  q3: { question: string; opts: Opt[] };
  q4: { question: string; opts: Opt[] };
  m1: { prompt: string; opts: Opt[] };
  m2: { prompt: string; opts: Opt[] };
  b1: { prompt: string; explain: string };
  b2: { prompt: string; explain: string };
  s1: { prompt: string; hints: string[] };
  s2: { prompt: string; hints: string[] };
  s3: { prompt: string; hints: string[] };
  s4: { prompt: string; hints: string[] };
  s5: { prompt: string; hints: string[] };
  recap: string[];
}

function make(t: T): Lesson {
  const steps: Step[] = [
    { kind: 'intro', id: 'i', fox: t.fox },
    { kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body, syntax: 'UPPER(x)  LOWER(x)  LENGTH(x)  SUBSTR(x, inicio, tamanho)  TRIM(x)  REPLACE(x, velho, novo)  a || b', example: Q.ex1, tip: t.c1.tip },
    { kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body, syntax: "ROUND(x, casas)  ABS(x)  date(valor, modificador)  strftime(formato, valor)", example: Q.ex2, tip: t.c2.tip },
    { kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body, syntax: 'CASE WHEN condicao THEN resultado ... ELSE outro END   COALESCE(a, b, ...)   NULLIF(a, b)', example: Q.ex3, tip: t.c3.tip },
    { kind: 'choice', id: 'q1', question: t.q1.question, code: Q.q1code, options: O(t.q1.opts, 1) },
    { kind: 'choice', id: 'q2', question: t.q2.question, options: O(t.q2.opts, 0) },
    { kind: 'choice', id: 'q3', question: t.q3.question, options: O(t.q3.opts, 0) },
    { kind: 'choice', id: 'q4', question: t.q4.question, code: Q.q4code, options: O(t.q4.opts, 0) },
    { kind: 'mistake', id: 'm1', prompt: t.m1.prompt, wrongCode: Q.m1, options: O(t.m1.opts, 0) },
    { kind: 'mistake', id: 'm2', prompt: t.m2.prompt, wrongCode: Q.m2, options: O(t.m2.opts, 1) },
    { kind: 'build', id: 'b1', prompt: t.b1.prompt, answer: Q.b1, distractors: Q.b1d, explain: t.b1.explain },
    { kind: 'build', id: 'b2', prompt: t.b2.prompt, answer: Q.b2, distractors: Q.b2d, explain: t.b2.explain },
    { kind: 'sql', id: 's1', prompt: t.s1.prompt, solution: Q.s1, hints: t.s1.hints },
    { kind: 'sql', id: 's2', prompt: t.s2.prompt, solution: Q.s2, hints: t.s2.hints },
    { kind: 'sql', id: 's3', prompt: t.s3.prompt, solution: Q.s3, hints: t.s3.hints },
    { kind: 'sql', id: 's4', prompt: t.s4.prompt, solution: Q.s4, hints: t.s4.hints },
    { kind: 'sql', id: 's5', prompt: t.s5.prompt, solution: Q.s5, hints: t.s5.hints },
    { kind: 'recap', id: 'r', points: t.recap },
  ];
  return { id: 'sql-w1-p08', title: t.title, subtitle: t.subtitle, objectives: t.objectives, sources: [SRC.core, SRC.date, SRC.expr, SRC.types, SRC.pgString, SRC.pgMath, SRC.pgCond, SRC.pgDate], steps };
}

const pt: T = {
  title: 'Arrumando os dados',
  subtitle: 'Funções de texto, número e data, CASE, COALESCE e NULLIF',
  objectives: [
    'Transformar texto com UPPER, LOWER, LENGTH, SUBSTR, TRIM, REPLACE e a concatenação ||',
    'Arredondar e calcular com ROUND e ABS, e evitar a armadilha da divisão de inteiros',
    'Formatar e calcular datas com date() e strftime() sobre a coluna pedidos.data',
    'Criar rótulos com CASE WHEN e tratar vazios com COALESCE e NULLIF',
    'Conhecer os nomes equivalentes em outros bancos (CONCAT, SUBSTRING, TO_CHAR, DATE_FORMAT, ISNULL)',
  ],
  fox: 'A dona do café quer etiquetas bonitas, datas em formato brasileiro e um aviso quando o produto acabar. Hoje os dados estão crus, e vamos arrumá-los dentro da própria consulta.',
  c1: {
    title: 'Funções de texto',
    body: [
      'Uma **função escalar** recebe um valor e devolve outro valor, linha por linha. Ela não muda a tabela, só o que aparece no resultado. Para texto: `UPPER` e `LOWER` mudam a caixa, `LENGTH` conta as letras, `SUBSTR(texto, início, tamanho)` pega um pedaço (a primeira letra é a posição 1), `TRIM` tira espaços das pontas e `REPLACE(texto, velho, novo)` troca um trecho por outro.',
      'O operador `||` junta textos: `nome || \' de \' || cidade`. **Se qualquer parte for NULL, o resultado inteiro vira NULL.** Veremos como evitar isso mais adiante. Um aviso: os nomes das tabelas e das colunas ficam em português porque o café é brasileiro.',
      'Por que usar? Para limpar dados que vieram bagunçados (espaços sobrando, caixa misturada), montar etiquetas e comparar textos sem depender de como alguém digitou.',
    ],
    tip: 'No SQLite, UPPER e LOWER só convertem as letras de A a Z. Letras com acento, como o ã de São, não mudam. Outros bancos tratam isso de forma diferente. Em outros bancos: o SQL Server usa LEN em vez de LENGTH, o MySQL e o PostgreSQL têm CONCAT(a, b), e SUBSTRING(texto, início, tamanho) existe no PostgreSQL, no MySQL e no SQL Server. Cuidado: o CONCAT do MySQL devolve NULL se algum argumento for NULL, e o do PostgreSQL ignora os NULL.',
  },
  c2: {
    title: 'Números e datas',
    body: [
      '`ROUND(x, 2)` arredonda para 2 casas e `ABS(x)` tira o sinal negativo. Cuidado com a divisão: **entre dois inteiros, o resultado é inteiro**. `7 / 2` dá 3, não 3,5. Para ter casas decimais, escreva ao menos um número com ponto, como `7 / 2.0`.',
      'O SQLite não tem um tipo "data". Ele guarda a data como texto no formato `2026-11-02` (ano, mês, dia). Por isso `date()` e `strftime()` funcionam sobre esse texto. `date(data, \'+7 days\')` soma 7 dias. `strftime(\'%d/%m/%Y\', data)` reformata: `%Y` é o ano, `%m` o mês, `%d` o dia e `%w` o dia da semana (0 é domingo).',
      'A data de hoje é `date(\'now\')`, e o resultado muda a cada dia. Em outros bancos: o PostgreSQL usa `TO_CHAR(data, \'DD/MM/YYYY\')` e `data + INTERVAL \'7 days\'`, o MySQL usa `DATE_FORMAT(data, \'%d/%m/%Y\')` e `DATE_ADD`, e o SQL Server usa `FORMAT` e `DATEADD`.',
    ],
    tip: 'Formatar a data com strftime serve para mostrar. Para filtrar e ordenar, deixe a coluna no formato original, porque `2026-11-02` ordena certo e `02/11/2026` não.',
  },
  c3: {
    title: 'CASE, COALESCE e NULLIF',
    body: [
      '`CASE WHEN condição THEN resultado ... ELSE outro END` é o "se" do SQL: testa as condições de cima para baixo e usa a **primeira** verdadeira. Sem `ELSE`, o que não casar vira NULL.',
      '`COALESCE(a, b, c)` devolve o primeiro valor que não é NULL. É a forma de trocar um vazio por um padrão, como `COALESCE(email, \'sem email\')`. `NULLIF(a, b)` faz o contrário: devolve NULL quando a e b são iguais. Serve para transformar um valor "falso" em vazio, como estoque 0.',
      'Em outros bancos: o MySQL e o SQLite têm `IFNULL(a, b)`, o SQL Server tem `ISNULL(a, b)` e o Oracle tem `NVL(a, b)`. O `COALESCE` e o `CASE` funcionam em todos, e por isso são a melhor escolha quando o código precisa rodar em mais de um banco.',
    ],
    tip: 'No PostgreSQL, todos os resultados de um CASE ou de um COALESCE precisam ser do mesmo tipo. O exemplo acima mistura número e texto, o que o SQLite aceita, mas o PostgreSQL daria erro. Nele, use CAST(estoque AS TEXT).',
  },
  q1: {
    question: 'Qual é o resultado da consulta abaixo no SQLite?',
    opts: [
      ['3,5 nas duas colunas', 'Seria assim em uma calculadora. O SQLite divide inteiro por inteiro e devolve inteiro.'],
      ['3 na primeira e 3,5 na segunda', 'Isso. `7 / 2` é divisão de inteiros e dá 3. Em `7 / 2.0` há um decimal, então o resultado é decimal.'],
      ['4 na primeira e 3,5 na segunda', 'A divisão de inteiros corta a parte decimal, não arredonda. Para arredondar, use ROUND.'],
    ],
  },
  q2: {
    question: 'Qual função troca o NULL de uma coluna por um valor padrão, como "sem email"?',
    opts: [
      ['`COALESCE(email, \'sem email\')`', 'Certo. Ela devolve o primeiro argumento que não é NULL.'],
      ['`NULLIF(email, \'sem email\')`', 'NULLIF faz o oposto: devolve NULL quando os dois valores são iguais. Não preenche vazio nenhum.'],
      ['`ROUND(email, 2)`', 'ROUND é para arredondar números e nada tem a ver com NULL.'],
    ],
  },
  q3: {
    question: 'Qual expressão devolve só o mês (11) de uma data como `2026-11-02`?',
    opts: [
      ['`strftime(\'%m\', data)`', 'Certo. `%m` é o mês com 2 dígitos. O resultado vem como texto, `11`.'],
      ['`strftime(\'%M\', data)`', 'O `%M` maiúsculo é minuto. Em uma data sem hora, daria 00. Maiúscula e minúscula mudam tudo.'],
      ['`date(data, \'+11 months\')`', 'Isso soma 11 meses à data e devolve outra data inteira, não o número do mês.'],
    ],
  },
  q4: {
    question: 'O Cheesecake custa 14,00. Qual letra a consulta abaixo devolve para ele?',
    opts: [
      ['a', 'Isso. O CASE para na primeira condição verdadeira. 14 é maior que 5, então devolve a e nem olha a segunda.'],
      ['b', 'A segunda condição também seria verdadeira, mas o CASE só chega nela se a primeira falhar. Por isso a ordem das condições importa.'],
      ['c', 'O ELSE só vale quando nenhuma condição é verdadeira, e aqui a primeira já é.'],
    ],
  },
  m1: {
    prompt: 'A dona pediu uma lista de contatos, mas a linha da Carla (que não tem email) aparece vazia. Por quê?',
    opts: [
      ['O `||` devolve NULL quando qualquer parte é NULL. Troque `email` por `COALESCE(email, \'sem email\')`', 'Exato. Juntar texto com NULL dá NULL, e a linha toda some. COALESCE dá um valor padrão antes de juntar.'],
      ['O `||` só junta números', 'O `||` junta textos. Se juntasse só números, o nome nunca apareceria.'],
      ['Falta um TRIM no email', 'O TRIM tira espaços, mas não resolve NULL. A Carla não tem email nenhum.'],
    ],
  },
  m2: {
    prompt: 'A dona quer os pedidos do dia 2 de novembro, mas esta consulta não devolve nada. O que está errado?',
    opts: [
      ['O operador `=` não funciona com datas', 'Funciona. O problema é o formato do texto comparado.'],
      ['A coluna guarda `2026-11-02` (ano, mês, dia), então o filtro precisa usar esse mesmo formato', 'Certo. `strftime` serve para mostrar a data no formato brasileiro. Para filtrar, use `WHERE data = \'2026-11-02\'`.'],
      ['Falta um ORDER BY', 'ORDER BY só ordena. Ele não faz o filtro encontrar linhas.'],
    ],
  },
  b1: { prompt: 'Monte: nome do produto e a situação, "esgotado" quando o estoque é 0 e "disponivel" nos outros casos.', explain: 'O CASE testa se o estoque é 0. Se for, devolve esgotado, e se não, o ELSE devolve disponivel. O END fecha o CASE.' },
  b2: { prompt: 'Monte: nome e contato de cada cliente, com "sem email" quando o email for vazio.', explain: 'O COALESCE devolve o email e, se ele for NULL, o texto sem email.' },
  s1: {
    prompt: 'Etiquetas dos clientes de Recife: mostre o nome em maiúsculas com o apelido **etiqueta** e a quantidade de letras do nome com o apelido **letras**.',
    hints: ['Use `UPPER` e `LENGTH` sobre a coluna nome e filtre com WHERE.', 'Use os apelidos com AS. O filtro é `cidade = \'Recife\'`.', '`SELECT UPPER(nome) AS etiqueta, LENGTH(nome) AS letras FROM clientes WHERE cidade = \'Recife\'`'],
  },
  s2: {
    prompt: 'Reajuste de 10% nas bebidas: mostre **nome** e o novo preço, arredondado para 2 casas, com o apelido **preco_novo**.',
    hints: ['Multiplicar por 1,10 aumenta 10%.', 'Envolva a conta com ROUND(..., 2) e filtre a categoria Bebida.', '`SELECT nome, ROUND(preco * 1.10, 2) AS preco_novo FROM produtos WHERE categoria = \'Bebida\'`'],
  },
  s3: {
    prompt: 'A dona quer cobrar os pedidos pendentes. Mostre o **id** e a data no formato dia/mês/ano com o apelido **data_br**, só dos pedidos com status pendente.',
    hints: ['Use strftime com um texto de formato e a coluna data.', 'O formato brasileiro é `\'%d/%m/%Y\'`.', '`SELECT id, strftime(\'%d/%m/%Y\', data) AS data_br FROM pedidos WHERE status = \'pendente\'`'],
  },
  s4: {
    prompt: 'Faixa de preço: mostre **nome** e uma coluna **faixa** com "premium" para preço de 10 ou mais, "normal" de 7 até menos de 10, e "barato" abaixo de 7.',
    hints: ['Use CASE WHEN com duas condições e um ELSE.', 'Teste o preço maior primeiro: `WHEN preco >= 10 THEN \'premium\'`.', '`SELECT nome, CASE WHEN preco >= 10 THEN \'premium\' WHEN preco >= 7 THEN \'normal\' ELSE \'barato\' END AS faixa FROM produtos`'],
  },
  s5: {
    prompt: 'Lista de contatos: uma única coluna **contato** com o nome, um hífen com espaços e o email. Quem não tem email deve mostrar "sem email".',
    hints: ['Junte as partes com `||`.', 'Troque o email vazio com COALESCE antes de juntar.', '`SELECT nome || \' - \' || COALESCE(email, \'sem email\') AS contato FROM clientes`'],
  },
  recap: [
    'Funções escalares trabalham linha por linha e só mudam o que aparece. Em texto: `UPPER`, `LOWER`, `LENGTH`, `SUBSTR`, `TRIM`, `REPLACE` e `||`. Se uma parte for NULL, o `||` devolve NULL.',
    'Dois inteiros dividem como inteiro: `7 / 2` é 3. Use `ROUND` para arredondar. As datas são texto `AAAA-MM-DD`, e `strftime` e `date()` formatam e calculam.',
    '`CASE WHEN` usa a primeira condição verdadeira. `COALESCE` troca NULL por um padrão e `NULLIF` transforma um valor em NULL.',
    'Em outros bancos mudam os nomes: `CONCAT`, `SUBSTRING`, `LEN`, `TO_CHAR`, `DATE_FORMAT`, `ISNULL` e `NVL`. `CASE` e `COALESCE` valem em todos.',
  ],
};

const en: T = {
  title: 'Tidying the data',
  subtitle: 'Text, number and date functions, CASE, COALESCE and NULLIF',
  objectives: [
    'Transform text with UPPER, LOWER, LENGTH, SUBSTR, TRIM, REPLACE and the || concatenation',
    'Round and calculate with ROUND and ABS, and avoid the integer division trap',
    'Format and calculate dates with date() and strftime() on the pedidos.data column',
    'Create labels with CASE WHEN and handle empty values with COALESCE and NULLIF',
    'Know the equivalent names in other databases (CONCAT, SUBSTRING, TO_CHAR, DATE_FORMAT, ISNULL)',
  ],
  fox: 'The café owner wants nice labels, dates in Brazilian format and a warning when a product runs out. Right now the data is raw, and we will tidy it inside the query itself.',
  c1: {
    title: 'Text functions',
    body: [
      'A **scalar function** takes a value and returns another value, row by row. It does not change the table, only what shows up in the result. For text: `UPPER` and `LOWER` change the case, `LENGTH` counts the letters, `SUBSTR(text, start, length)` takes a piece (the first letter is position 1), `TRIM` removes spaces from the ends and `REPLACE(text, old, new)` swaps one piece for another.',
      'The `||` operator joins texts: `nome || \' de \' || cidade`. **If any part is NULL, the whole result becomes NULL.** We will see how to avoid that later. A note: the table and column names are in Portuguese because the café is Brazilian.',
      'Why use them? To clean messy data (extra spaces, mixed case), to build labels, and to compare texts without depending on how someone typed them.',
    ],
    tip: 'In SQLite, UPPER and LOWER only convert the letters A to Z. Accented letters, like the ã in São, do not change. Other databases handle this differently. In other databases: SQL Server uses LEN instead of LENGTH, MySQL and PostgreSQL have CONCAT(a, b), and SUBSTRING(text, start, length) exists in PostgreSQL, MySQL and SQL Server. Careful: MySQL CONCAT returns NULL if any argument is NULL, while PostgreSQL ignores NULL values.',
  },
  c2: {
    title: 'Numbers and dates',
    body: [
      '`ROUND(x, 2)` rounds to 2 decimals and `ABS(x)` removes a negative sign. Be careful with division: **between two integers, the result is an integer**. `7 / 2` gives 3, not 3.5. To get decimals, write at least one number with a dot, like `7 / 2.0`.',
      'SQLite has no "date" type. It stores a date as text in the format `2026-11-02` (year, month, day). That is why `date()` and `strftime()` work on that text. `date(data, \'+7 days\')` adds 7 days. `strftime(\'%d/%m/%Y\', data)` reformats it: `%Y` is the year, `%m` the month, `%d` the day and `%w` the weekday (0 is Sunday).',
      'Today\'s date is `date(\'now\')`, and the result changes every day. In other databases: PostgreSQL uses `TO_CHAR(data, \'DD/MM/YYYY\')` and `data + INTERVAL \'7 days\'`, MySQL uses `DATE_FORMAT(data, \'%d/%m/%Y\')` and `DATE_ADD`, and SQL Server uses `FORMAT` and `DATEADD`.',
    ],
    tip: 'Formatting a date with strftime is for display. To filter and sort, keep the column in its original format, because `2026-11-02` sorts correctly and `02/11/2026` does not.',
  },
  c3: {
    title: 'CASE, COALESCE and NULLIF',
    body: [
      '`CASE WHEN condition THEN result ... ELSE other END` is the "if" of SQL: it tests the conditions from top to bottom and uses the **first** true one. Without `ELSE`, anything that does not match becomes NULL.',
      '`COALESCE(a, b, c)` returns the first value that is not NULL. It is how you replace an empty value with a default, like `COALESCE(email, \'sem email\')`. `NULLIF(a, b)` does the opposite: it returns NULL when a and b are equal. It turns a "fake" value into an empty one, like stock 0.',
      'In other databases: MySQL and SQLite have `IFNULL(a, b)`, SQL Server has `ISNULL(a, b)` and Oracle has `NVL(a, b)`. `COALESCE` and `CASE` work everywhere, so they are the best choice when the code must run on more than one database.',
    ],
    tip: 'In PostgreSQL, all results of a CASE or a COALESCE must have the same type. The example above mixes a number and text, which SQLite accepts but PostgreSQL would reject. There, use CAST(estoque AS TEXT).',
  },
  q1: {
    question: 'What does the query below return in SQLite?',
    opts: [
      ['3.5 in both columns', 'That is what a calculator would show. SQLite divides integer by integer and returns an integer.'],
      ['3 in the first and 3.5 in the second', 'Yes. `7 / 2` is integer division and gives 3. In `7 / 2.0` there is a decimal, so the result is decimal.'],
      ['4 in the first and 3.5 in the second', 'Integer division cuts the decimal part, it does not round. To round, use ROUND.'],
    ],
  },
  q2: {
    question: 'Which function replaces the NULL of a column with a default value, like "sem email"?',
    opts: [
      ['`COALESCE(email, \'sem email\')`', 'Correct. It returns the first argument that is not NULL.'],
      ['`NULLIF(email, \'sem email\')`', 'NULLIF does the opposite: it returns NULL when both values are equal. It fills nothing.'],
      ['`ROUND(email, 2)`', 'ROUND is for rounding numbers and has nothing to do with NULL.'],
    ],
  },
  q3: {
    question: 'Which expression returns only the month (11) of a date like `2026-11-02`?',
    opts: [
      ['`strftime(\'%m\', data)`', 'Correct. `%m` is the month with 2 digits. The result comes as text, `11`.'],
      ['`strftime(\'%M\', data)`', 'Capital `%M` is minutes. In a date with no time it would give 00. Upper and lower case change everything.'],
      ['`date(data, \'+11 months\')`', 'That adds 11 months to the date and returns another full date, not the month number.'],
    ],
  },
  q4: {
    question: 'The Cheesecake costs 14.00. Which letter does the query below return for it?',
    opts: [
      ['a', 'Yes. CASE stops at the first true condition. 14 is greater than 5, so it returns a and never looks at the second.'],
      ['b', 'The second condition would also be true, but CASE only reaches it if the first one fails. That is why the order of conditions matters.'],
      ['c', 'ELSE only applies when no condition is true, and here the first one already is.'],
    ],
  },
  m1: {
    prompt: 'The owner asked for a contact list, but the row for Carla (who has no email) shows up empty. Why?',
    opts: [
      ['`||` returns NULL when any part is NULL. Replace `email` with `COALESCE(email, \'sem email\')`', 'Exactly. Joining text with NULL gives NULL, and the whole row vanishes. COALESCE provides a default before joining.'],
      ['`||` only joins numbers', '`||` joins texts. If it only joined numbers, the name would never show up.'],
      ['The email needs a TRIM', 'TRIM removes spaces, but it does not fix NULL. Carla has no email at all.'],
    ],
  },
  m2: {
    prompt: 'The owner wants the orders from November 2nd, but this query returns nothing. What is wrong?',
    opts: [
      ['The `=` operator does not work with dates', 'It works. The problem is the format of the text being compared.'],
      ['The column stores `2026-11-02` (year, month, day), so the filter must use that same format', 'Correct. `strftime` is for showing the date in the Brazilian format. To filter, use `WHERE data = \'2026-11-02\'`.'],
      ['It needs an ORDER BY', 'ORDER BY only sorts. It does not help the filter find rows.'],
    ],
  },
  b1: { prompt: 'Build: product name and its situation, "esgotado" when stock is 0 and "disponivel" otherwise.', explain: 'CASE tests whether stock is 0. If so, it returns esgotado, and if not, ELSE returns disponivel. END closes the CASE.' },
  b2: { prompt: 'Build: name and contact of each customer, with "sem email" when the email is empty.', explain: 'COALESCE returns the email and, if it is NULL, the text sem email.' },
  s1: {
    prompt: 'Labels for the customers in Recife: show the name in capital letters with the alias **etiqueta** and the number of letters in the name with the alias **letras**.',
    hints: ['Use `UPPER` and `LENGTH` on the nome column and filter with WHERE.', 'Use aliases with AS. The filter is `cidade = \'Recife\'`.', '`SELECT UPPER(nome) AS etiqueta, LENGTH(nome) AS letras FROM clientes WHERE cidade = \'Recife\'`'],
  },
  s2: {
    prompt: '10% price increase on drinks: show **nome** and the new price, rounded to 2 decimals, with the alias **preco_novo**.',
    hints: ['Multiplying by 1.10 adds 10%.', 'Wrap the calculation in ROUND(..., 2) and filter the category Bebida.', '`SELECT nome, ROUND(preco * 1.10, 2) AS preco_novo FROM produtos WHERE categoria = \'Bebida\'`'],
  },
  s3: {
    prompt: 'The owner wants to chase pending orders. Show the **id** and the date in day/month/year format with the alias **data_br**, only for orders with status pendente.',
    hints: ['Use strftime with a format text and the data column.', 'The Brazilian format is `\'%d/%m/%Y\'`.', '`SELECT id, strftime(\'%d/%m/%Y\', data) AS data_br FROM pedidos WHERE status = \'pendente\'`'],
  },
  s4: {
    prompt: 'Price band: show **nome** and a column **faixa** with "premium" for a price of 10 or more, "normal" from 7 up to less than 10, and "barato" below 7.',
    hints: ['Use CASE WHEN with two conditions and an ELSE.', 'Test the higher price first: `WHEN preco >= 10 THEN \'premium\'`.', '`SELECT nome, CASE WHEN preco >= 10 THEN \'premium\' WHEN preco >= 7 THEN \'normal\' ELSE \'barato\' END AS faixa FROM produtos`'],
  },
  s5: {
    prompt: 'Contact list: a single column **contato** with the name, a hyphen with spaces and the email. Customers without email must show "sem email".',
    hints: ['Join the parts with `||`.', 'Replace the empty email with COALESCE before joining.', '`SELECT nome || \' - \' || COALESCE(email, \'sem email\') AS contato FROM clientes`'],
  },
  recap: [
    'Scalar functions work row by row and only change what is shown. For text: `UPPER`, `LOWER`, `LENGTH`, `SUBSTR`, `TRIM`, `REPLACE` and `||`. If a part is NULL, `||` returns NULL.',
    'Two integers divide as an integer: `7 / 2` is 3. Use `ROUND` to round. Dates are `YYYY-MM-DD` text, and `strftime` and `date()` format and calculate.',
    '`CASE WHEN` uses the first true condition. `COALESCE` replaces NULL with a default and `NULLIF` turns a value into NULL.',
    'Names change in other databases: `CONCAT`, `SUBSTRING`, `LEN`, `TO_CHAR`, `DATE_FORMAT`, `ISNULL` and `NVL`. `CASE` and `COALESCE` work in all of them.',
  ],
};

const es: T = {
  title: 'Ordenando los datos',
  subtitle: 'Funciones de texto, número y fecha, CASE, COALESCE y NULLIF',
  objectives: [
    'Transformar texto con UPPER, LOWER, LENGTH, SUBSTR, TRIM, REPLACE y la concatenación ||',
    'Redondear y calcular con ROUND y ABS, y evitar la trampa de la división de enteros',
    'Dar formato y calcular fechas con date() y strftime() sobre la columna pedidos.data',
    'Crear etiquetas con CASE WHEN y tratar vacíos con COALESCE y NULLIF',
    'Conocer los nombres equivalentes en otros motores (CONCAT, SUBSTRING, TO_CHAR, DATE_FORMAT, ISNULL)',
  ],
  fox: 'La dueña del café quiere etiquetas lindas, fechas en formato brasileño y un aviso cuando se acabe un producto. Hoy los datos están crudos, y los vamos a ordenar dentro de la propia consulta.',
  c1: {
    title: 'Funciones de texto',
    body: [
      'Una **función escalar** recibe un valor y devuelve otro valor, fila por fila. No cambia la tabla, solo lo que aparece en el resultado. Para texto: `UPPER` y `LOWER` cambian las mayúsculas, `LENGTH` cuenta las letras, `SUBSTR(texto, inicio, largo)` toma un pedazo (la primera letra es la posición 1), `TRIM` quita espacios de los extremos y `REPLACE(texto, viejo, nuevo)` cambia un trozo por otro.',
      'El operador `||` une textos: `nome || \' de \' || cidade`. **Si cualquier parte es NULL, todo el resultado pasa a ser NULL.** Más adelante veremos cómo evitarlo. Una nota: los nombres de las tablas y de las columnas están en portugués porque el café es brasileño.',
      '¿Para qué sirven? Para limpiar datos desordenados (espacios de más, mayúsculas mezcladas), armar etiquetas y comparar textos sin depender de cómo los escribió alguien.',
    ],
    tip: 'En SQLite, UPPER y LOWER solo convierten las letras de la A a la Z. Las letras con tilde, como la ã de São, no cambian. Otros motores lo manejan distinto. En otros motores: SQL Server usa LEN en lugar de LENGTH, MySQL y PostgreSQL tienen CONCAT(a, b), y SUBSTRING(texto, inicio, largo) existe en PostgreSQL, MySQL y SQL Server. Cuidado: el CONCAT de MySQL devuelve NULL si algún argumento es NULL, y el de PostgreSQL ignora los NULL.',
  },
  c2: {
    title: 'Números y fechas',
    body: [
      '`ROUND(x, 2)` redondea a 2 decimales y `ABS(x)` quita el signo negativo. Cuidado con la división: **entre dos enteros, el resultado es entero**. `7 / 2` da 3, no 3,5. Para tener decimales, escribe al menos un número con punto, como `7 / 2.0`.',
      'SQLite no tiene un tipo "fecha". Guarda la fecha como texto en el formato `2026-11-02` (año, mes, día). Por eso `date()` y `strftime()` funcionan sobre ese texto. `date(data, \'+7 days\')` suma 7 días. `strftime(\'%d/%m/%Y\', data)` le da otro formato: `%Y` es el año, `%m` el mes, `%d` el día y `%w` el día de la semana (0 es domingo).',
      'La fecha de hoy es `date(\'now\')`, y el resultado cambia cada día. En otros motores: PostgreSQL usa `TO_CHAR(data, \'DD/MM/YYYY\')` y `data + INTERVAL \'7 days\'`, MySQL usa `DATE_FORMAT(data, \'%d/%m/%Y\')` y `DATE_ADD`, y SQL Server usa `FORMAT` y `DATEADD`.',
    ],
    tip: 'Dar formato a la fecha con strftime sirve para mostrar. Para filtrar y ordenar, deja la columna en su formato original, porque `2026-11-02` se ordena bien y `02/11/2026` no.',
  },
  c3: {
    title: 'CASE, COALESCE y NULLIF',
    body: [
      '`CASE WHEN condición THEN resultado ... ELSE otro END` es el "si" de SQL: prueba las condiciones de arriba hacia abajo y usa la **primera** verdadera. Sin `ELSE`, lo que no coincida pasa a ser NULL.',
      '`COALESCE(a, b, c)` devuelve el primer valor que no es NULL. Es la forma de cambiar un vacío por un valor por defecto, como `COALESCE(email, \'sem email\')`. `NULLIF(a, b)` hace lo contrario: devuelve NULL cuando a y b son iguales. Sirve para convertir un valor "falso" en vacío, como el stock 0.',
      'En otros motores: MySQL y SQLite tienen `IFNULL(a, b)`, SQL Server tiene `ISNULL(a, b)` y Oracle tiene `NVL(a, b)`. `COALESCE` y `CASE` funcionan en todos, por eso son la mejor opción cuando el código debe correr en más de un motor.',
    ],
    tip: 'En PostgreSQL, todos los resultados de un CASE o de un COALESCE deben tener el mismo tipo. El ejemplo de arriba mezcla número y texto, lo que SQLite acepta pero PostgreSQL rechazaría. Ahí, usa CAST(estoque AS TEXT).',
  },
  q1: {
    question: '¿Qué devuelve la consulta de abajo en SQLite?',
    opts: [
      ['3,5 en las dos columnas', 'Así sería en una calculadora. SQLite divide entero entre entero y devuelve un entero.'],
      ['3 en la primera y 3,5 en la segunda', 'Eso. `7 / 2` es división de enteros y da 3. En `7 / 2.0` hay un decimal, así que el resultado es decimal.'],
      ['4 en la primera y 3,5 en la segunda', 'La división de enteros corta la parte decimal, no redondea. Para redondear, usa ROUND.'],
    ],
  },
  q2: {
    question: '¿Qué función cambia el NULL de una columna por un valor por defecto, como "sem email"?',
    opts: [
      ['`COALESCE(email, \'sem email\')`', 'Correcto. Devuelve el primer argumento que no es NULL.'],
      ['`NULLIF(email, \'sem email\')`', 'NULLIF hace lo contrario: devuelve NULL cuando los dos valores son iguales. No rellena nada.'],
      ['`ROUND(email, 2)`', 'ROUND es para redondear números y no tiene nada que ver con NULL.'],
    ],
  },
  q3: {
    question: '¿Qué expresión devuelve solo el mes (11) de una fecha como `2026-11-02`?',
    opts: [
      ['`strftime(\'%m\', data)`', 'Correcto. `%m` es el mes con 2 dígitos. El resultado llega como texto, `11`.'],
      ['`strftime(\'%M\', data)`', 'La `%M` mayúscula es minuto. En una fecha sin hora daría 00. Mayúscula y minúscula cambian todo.'],
      ['`date(data, \'+11 months\')`', 'Eso suma 11 meses a la fecha y devuelve otra fecha completa, no el número del mes.'],
    ],
  },
  q4: {
    question: 'El Cheesecake cuesta 14,00. ¿Qué letra devuelve la consulta de abajo para él?',
    opts: [
      ['a', 'Eso. CASE se detiene en la primera condición verdadera. 14 es mayor que 5, así que devuelve a y ni mira la segunda.'],
      ['b', 'La segunda condición también sería verdadera, pero CASE solo llega a ella si la primera falla. Por eso importa el orden de las condiciones.'],
      ['c', 'ELSE solo vale cuando ninguna condición es verdadera, y aquí la primera ya lo es.'],
    ],
  },
  m1: {
    prompt: 'La dueña pidió una lista de contactos, pero la fila de Carla (que no tiene correo) aparece vacía. ¿Por qué?',
    opts: [
      ['`||` devuelve NULL cuando cualquier parte es NULL. Cambia `email` por `COALESCE(email, \'sem email\')`', 'Exacto. Unir texto con NULL da NULL, y toda la fila desaparece. COALESCE da un valor por defecto antes de unir.'],
      ['`||` solo une números', '`||` une textos. Si solo uniera números, el nombre nunca aparecería.'],
      ['Falta un TRIM en el correo', 'TRIM quita espacios, pero no resuelve el NULL. Carla no tiene ningún correo.'],
    ],
  },
  m2: {
    prompt: 'La dueña quiere los pedidos del 2 de noviembre, pero esta consulta no devuelve nada. ¿Qué está mal?',
    opts: [
      ['El operador `=` no funciona con fechas', 'Sí funciona. El problema es el formato del texto que se compara.'],
      ['La columna guarda `2026-11-02` (año, mes, día), así que el filtro debe usar ese mismo formato', 'Correcto. `strftime` sirve para mostrar la fecha en formato brasileño. Para filtrar, usa `WHERE data = \'2026-11-02\'`.'],
      ['Falta un ORDER BY', 'ORDER BY solo ordena. No ayuda al filtro a encontrar filas.'],
    ],
  },
  b1: { prompt: 'Arma: nombre del producto y su situación, "esgotado" cuando el stock es 0 y "disponivel" en los demás casos.', explain: 'CASE prueba si el stock es 0. Si lo es, devuelve esgotado, y si no, ELSE devuelve disponivel. END cierra el CASE.' },
  b2: { prompt: 'Arma: nombre y contacto de cada cliente, con "sem email" cuando el correo esté vacío.', explain: 'COALESCE devuelve el correo y, si es NULL, el texto sem email.' },
  s1: {
    prompt: 'Etiquetas de los clientes de Recife: muestra el nombre en mayúsculas con el alias **etiqueta** y la cantidad de letras del nombre con el alias **letras**.',
    hints: ['Usa `UPPER` y `LENGTH` sobre la columna nome y filtra con WHERE.', 'Usa los alias con AS. El filtro es `cidade = \'Recife\'`.', '`SELECT UPPER(nome) AS etiqueta, LENGTH(nome) AS letras FROM clientes WHERE cidade = \'Recife\'`'],
  },
  s2: {
    prompt: 'Aumento de 10% en las bebidas: muestra **nome** y el nuevo precio, redondeado a 2 decimales, con el alias **preco_novo**.',
    hints: ['Multiplicar por 1,10 sube 10%.', 'Envuelve la cuenta en ROUND(..., 2) y filtra la categoría Bebida.', '`SELECT nome, ROUND(preco * 1.10, 2) AS preco_novo FROM produtos WHERE categoria = \'Bebida\'`'],
  },
  s3: {
    prompt: 'La dueña quiere cobrar los pedidos pendientes. Muestra el **id** y la fecha en formato día/mes/año con el alias **data_br**, solo de los pedidos con status pendente.',
    hints: ['Usa strftime con un texto de formato y la columna data.', 'El formato brasileño es `\'%d/%m/%Y\'`.', '`SELECT id, strftime(\'%d/%m/%Y\', data) AS data_br FROM pedidos WHERE status = \'pendente\'`'],
  },
  s4: {
    prompt: 'Franja de precio: muestra **nome** y una columna **faixa** con "premium" para precio de 10 o más, "normal" de 7 hasta menos de 10, y "barato" por debajo de 7.',
    hints: ['Usa CASE WHEN con dos condiciones y un ELSE.', 'Prueba primero el precio mayor: `WHEN preco >= 10 THEN \'premium\'`.', '`SELECT nome, CASE WHEN preco >= 10 THEN \'premium\' WHEN preco >= 7 THEN \'normal\' ELSE \'barato\' END AS faixa FROM produtos`'],
  },
  s5: {
    prompt: 'Lista de contactos: una sola columna **contato** con el nombre, un guion con espacios y el correo. Quien no tenga correo debe mostrar "sem email".',
    hints: ['Une las partes con `||`.', 'Cambia el correo vacío con COALESCE antes de unir.', '`SELECT nome || \' - \' || COALESCE(email, \'sem email\') AS contato FROM clientes`'],
  },
  recap: [
    'Las funciones escalares trabajan fila por fila y solo cambian lo que se muestra. Para texto: `UPPER`, `LOWER`, `LENGTH`, `SUBSTR`, `TRIM`, `REPLACE` y `||`. Si una parte es NULL, `||` devuelve NULL.',
    'Dos enteros dividen como entero: `7 / 2` es 3. Usa `ROUND` para redondear. Las fechas son texto `AAAA-MM-DD`, y `strftime` y `date()` dan formato y calculan.',
    '`CASE WHEN` usa la primera condición verdadera. `COALESCE` cambia NULL por un valor por defecto y `NULLIF` convierte un valor en NULL.',
    'En otros motores cambian los nombres: `CONCAT`, `SUBSTRING`, `LEN`, `TO_CHAR`, `DATE_FORMAT`, `ISNULL` y `NVL`. `CASE` y `COALESCE` valen en todos.',
  ],
};

export const lesson: LocalizedLesson = { number: 8, pt: make(pt), en: make(en), es: make(es) };
