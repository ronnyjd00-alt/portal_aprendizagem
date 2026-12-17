import type { Lesson } from '../../types';
import type { LocalizedLesson } from './i18n';

// Fase 5: WHERE (comparações, AND/OR/NOT, IN, BETWEEN, LIKE, precedência).

type Opt = [text: string, why: string];
interface Cn { title: string; body: string[]; tip?: string }
interface Q { question: string; opts: Opt[] }
interface S { prompt: string; hints: string[] }
interface T {
  title: string; subtitle: string; objectives: string[]; src: string[];
  fox: string;
  c1: Cn; c2: Cn; c3: Cn; c4: Cn;
  q1: Q; q2: Q;
  m1: { prompt: string; opts: Opt[] };
  m2: { prompt: string; opts: Opt[] };
  b1: { prompt: string; explain: string };
  s1: S; s2: S; s3: S;
  recap: string[];
}

const SRC_URLS = [
  'https://www.sqlite.org/lang_expr.html',
  'https://www.sqlite.org/lang_select.html',
  'https://www.postgresql.org/docs/current/tutorial-select.html',
  'https://www.postgresql.org/docs/current/functions-matching.html',
];

const opts = (o: Opt[], correct: number) =>
  o.map(([text, why], i) => (i === correct ? { text, why, correct: true } : { text, why }));

function build(t: T): Lesson {
  return {
    id: 'sql-w1-p05',
    title: t.title,
    subtitle: t.subtitle,
    objectives: t.objectives,
    sources: SRC_URLS.map((url, i) => ({ label: t.src[i], url })),
    steps: [
      { kind: 'intro', id: 'i', fox: t.fox },
      {
        kind: 'concept', id: 'c1', title: t.c1.title, body: t.c1.body,
        syntax: 'SELECT colunas FROM tabela WHERE condição;',
        example: "SELECT nome, preco FROM produtos WHERE categoria = 'Bebida';",
        tip: t.c1.tip,
      },
      {
        kind: 'concept', id: 'c2', title: t.c2.title, body: t.c2.body,
        syntax: 'WHERE (condição1 OR condição2) AND condição3',
        example: "SELECT nome, categoria, preco FROM produtos WHERE (categoria = 'Doce' OR categoria = 'Salgado') AND preco < 7;",
        tip: t.c2.tip,
      },
      {
        kind: 'mistake', id: 'm1', prompt: t.m1.prompt,
        wrongCode: "SELECT nome, preco FROM produtos\nWHERE categoria = 'Bebida' OR categoria = 'Doce' AND preco < 7;",
        options: opts(t.m1.opts, 2),
      },
      {
        kind: 'concept', id: 'c3', title: t.c3.title, body: t.c3.body,
        syntax: 'WHERE coluna IN (valor1, valor2)\nWHERE coluna BETWEEN menor AND maior',
        example: "SELECT nome, categoria, preco FROM produtos WHERE categoria IN ('Doce', 'Salgado') AND preco BETWEEN 5 AND 8;",
        tip: t.c3.tip,
      },
      { kind: 'choice', id: 'q1', question: t.q1.question, options: opts(t.q1.opts, 1) },
      {
        kind: 'concept', id: 'c4', title: t.c4.title, body: t.c4.body,
        syntax: "WHERE coluna LIKE 'padrão'",
        example: "SELECT nome FROM produtos WHERE nome LIKE 'C%' AND nome NOT LIKE '%Chocolate%';",
        tip: t.c4.tip,
      },
      {
        kind: 'mistake', id: 'm2', prompt: t.m2.prompt,
        wrongCode: "SELECT nome FROM produtos WHERE nome = 'C%';",
        options: opts(t.m2.opts, 0),
      },
      {
        kind: 'choice', id: 'q2', question: t.q2.question,
        code: "SELECT nome FROM produtos WHERE nome LIKE 'ch%';",
        options: opts(t.q2.opts, 0),
      },
      {
        kind: 'build', id: 'b1', prompt: t.b1.prompt,
        answer: ['SELECT', 'id', ',', 'data', 'FROM', 'pedidos', 'WHERE', 'data', 'BETWEEN', "'2026-11-01'", 'AND', "'2026-11-15'", ';'],
        distractors: ['OR', 'IN'],
        explain: t.b1.explain,
      },
      { kind: 'sql', id: 's1', prompt: t.s1.prompt, solution: "SELECT nome, estoque FROM produtos WHERE categoria = 'Doce' AND estoque <= 30;", hints: t.s1.hints },
      { kind: 'sql', id: 's2', prompt: t.s2.prompt, solution: "SELECT nome, cidade, idade FROM clientes WHERE cidade IN ('Recife', 'Curitiba') AND idade BETWEEN 25 AND 35;", hints: t.s2.hints },
      {
        kind: 'sql', id: 's3', prompt: t.s3.prompt,
        solution: "SELECT nome, categoria, estoque FROM produtos WHERE (nome LIKE '%Chocolate%' OR categoria = 'Salgado') AND estoque > 0;",
        hints: t.s3.hints,
      },
      { kind: 'recap', id: 'r', points: t.recap },
    ],
  };
}

const pt: T = {
  title: 'Peneira de Dados',
  subtitle: 'WHERE: comparações, AND, OR, NOT, IN, BETWEEN e LIKE',
  objectives: [
    'Filtrar linhas com WHERE e os operadores de comparação',
    'Combinar condições com AND, OR e NOT, e usar parênteses para controlar a precedência',
    'Escolher entre IN e vários OR, e entre BETWEEN e `>=` com `<=`',
    'Buscar padrões de texto com LIKE, `%` e `_`, sabendo que os bancos diferem quanto às maiúsculas',
  ],
  src: ['SQLite: Expressões (operadores, LIKE, BETWEEN, IN)', 'SQLite: SELECT', 'PostgreSQL: Tutorial de consultas', 'PostgreSQL: LIKE e busca de padrões'],
  fox: 'Um cliente perguntou o que temos de barato, e eu quase mostrei o cardápio inteiro. Preciso de uma peneira para deixar passar só o que interessa. Vem comigo?',
  c1: {
    title: 'WHERE: só passa quem cumpre a condição',
    body: [
      'O `WHERE` vem depois do `FROM` e traz uma **condição**. O banco testa a condição em cada linha, e só ficam as linhas em que ela é verdadeira. Filtrar deixa o resultado menor, mais claro e mais rápido.',
      'Operadores de comparação: `=` igual, `<>` diferente (também vale `!=`), `>`, `<`, `>=` e `<=`. Em SQL a igualdade usa um `=` só.',
      "Texto vai entre **aspas simples** e número vai **sem aspas**: `categoria = 'Bebida'` e `preco > 8`. Com `=` o texto precisa ser idêntico: `'recife'` não é `'Recife'`, e `'Sao Paulo'` não é `'São Paulo'`.",
    ],
    tip: 'No padrão SQL, aspas duplas são para nomes de colunas. Alguns bancos, como o SQLite, aceitam "Doce" como texto por tolerância, mas o PostgreSQL dá erro. Use sempre aspas simples para textos.',
  },
  c2: {
    title: 'AND, OR e NOT, e quem vem primeiro',
    body: [
      "`AND`: a linha precisa passar nas **duas** condições. `OR`: basta passar em **uma**. `NOT` inverte a condição: `NOT categoria = 'Doce'`.",
      'Quando aparecem juntos, a ordem de resolução é: `NOT`, depois `AND`, depois `OR`, como a multiplicação vem antes da soma. Por isso `A OR B AND C` significa `A OR (B AND C)`.',
      'Regra de ouro: sempre que misturar `AND` com `OR`, **escreva parênteses**, mesmo quando o resultado seria o mesmo. Quem ler depois (inclusive você) agradece.',
    ],
  },
  c3: {
    title: 'IN e BETWEEN: duas formas de escrever a mesma ideia',
    body: [
      "`cidade IN ('Recife', 'Curitiba')` faz o mesmo que `cidade = 'Recife' OR cidade = 'Curitiba'`. Com dois itens a diferença é pequena, mas com dez o `IN` é bem mais curto e mais difícil de errar. Use `OR` quando as condições forem de colunas diferentes.",
      '`preco BETWEEN 6 AND 9` é o mesmo que `preco >= 6 AND preco <= 9`. **As duas pontas entram**, e o menor valor vem primeiro: `BETWEEN 9 AND 6` não devolve nada. Vale também para datas guardadas como texto no formato ano-mês-dia.',
      'Use `>=` e `<=` (ou `<`) quando quiser deixar uma ponta de fora, por exemplo `preco >= 6 AND preco < 9`. Para negar, escreva `NOT IN (...)` ou `NOT BETWEEN ...`.',
    ],
    tip: 'Cuidado com `NOT IN` quando a lista ou a coluna tem NULL: veremos essa armadilha na próxima fase.',
  },
  c4: {
    title: 'LIKE e os curingas',
    body: [
      'Com `=` o texto tem que ser idêntico. Para procurar **pedaços**, use `LIKE` com dois curingas: `%` vale qualquer quantidade de caracteres (até zero) e `_` vale exatamente **um** caractere.',
      "`'C%'` começa com C. `'%o'` termina com o. `'%late%'` tem \"late\" em qualquer lugar. `'_na'` é uma letra qualquer seguida de \"na\". `NOT LIKE` faz o contrário.",
      'Maiúsculas: o `LIKE` do SQLite ignora a diferença entre maiúsculas e minúsculas nas letras sem acento. O PostgreSQL diferencia, e por isso tem o `ILIKE` para ignorar. No MySQL depende da configuração do banco.',
      'Dois avisos: um `%` no começo do padrão obriga o banco a olhar todas as linhas, o que pesa em tabelas grandes; e coringas só funcionam com `LIKE`, nunca com `=`.',
    ],
    tip: 'Em outros bancos: no PostgreSQL use `ILIKE` para ignorar maiúsculas. No SQL Server e no MySQL, o resultado depende da configuração de comparação (collation) do banco.',
  },
  q1: {
    question: 'Qual condição é equivalente a `preco BETWEEN 6 AND 9`?',
    opts: [
      ['`preco > 6 AND preco < 9`', 'Essa deixa de fora os preços exatamente 6 e 9. O BETWEEN inclui as duas pontas.'],
      ['`preco >= 6 AND preco <= 9`', 'Isso. Os dois limites entram, então um produto de 9.00 aparece.'],
      ['`preco >= 6 OR preco <= 9`', 'Com OR, qualquer preço passa (todo número é maior que 6 ou menor que 9). O certo é AND.'],
    ],
  },
  q2: {
    question: 'No SQLite, quais produtos esta consulta traz?',
    opts: [
      ['Chá de Hibisco, Chocolate Quente e Cheesecake', 'Isso. O LIKE do SQLite ignora maiúsculas e minúsculas, então "ch" casa com "Ch". No PostgreSQL essa consulta não traria nada, e você usaria ILIKE.'],
      ['Nenhum, porque o padrão está em minúsculas e os nomes começam com maiúscula', 'Essa seria a resposta no PostgreSQL. No SQLite, o LIKE não diferencia maiúsculas de minúsculas (para letras sem acento).'],
      ['Dá erro, porque o LIKE só aceita maiúsculas', 'O LIKE aceita qualquer padrão. O que muda entre os bancos é só se ele diferencia maiúsculas.'],
    ],
  },
  m1: {
    prompt: 'A intenção era "bebidas ou doces, desde que custem menos de 7". Mas veio o Cappuccino, que custa 9.00! Por quê?',
    opts: [
      ['O SQLite ignora o preço quando há OR', 'Ele não ignora: aplica o preço, mas só junto de "Doce", por causa da prioridade do AND.'],
      ['Deveria usar BETWEEN', 'BETWEEN ajuda com faixas, mas o problema aqui é a prioridade entre AND e OR.'],
      ['O AND foi resolvido primeiro e a condição virou "Bebida OU (Doce E barato)". Faltaram parênteses.', "Exato. O certo é `WHERE (categoria = 'Bebida' OR categoria = 'Doce') AND preco < 7`."],
    ],
  },
  m2: {
    prompt: 'Queríamos os produtos cujo nome COMEÇA com "C", mas o resultado veio vazio. Por quê?',
    opts: [
      ['Com `=` o `%` não é coringa: o banco procura o texto literal "C%"', "Exato. Coringas só funcionam com LIKE: `WHERE nome LIKE 'C%'`."],
      ['O coringa deveria ser `*` em vez de `%`', 'O `*` é coringa em outros lugares (como no explorador de arquivos). Em SQL o coringa é `%`.'],
      ['Não existem produtos que começam com C', 'Existem vários: Café Expresso, Cappuccino, Chá de Hibisco, Coxinha...'],
    ],
  },
  b1: {
    prompt: 'Monte a consulta: id e data dos pedidos feitos entre 1 e 15 de novembro de 2026 (as duas datas entram).',
    explain: 'O BETWEEN já inclui as pontas. As datas são texto no formato ano-mês-dia, então vão entre aspas simples e se ordenam do jeito certo.',
  },
  s1: {
    prompt: 'A dona quer repor o que está acabando. Mostre **nome** e **estoque** dos produtos da categoria **Doce** que têm estoque de **no máximo 30** unidades.',
    hints: ['São duas condições que precisam valer ao mesmo tempo: use AND.', '"No máximo 30" inclui o 30, então use `<=`.', "WHERE categoria = 'Doce' AND estoque <= 30"],
  },
  s2: {
    prompt: 'Campanha regional: mostre **nome**, **cidade** e **idade** dos clientes de **Recife ou Curitiba** com idade **entre 25 e 35 anos** (as pontas entram).',
    hints: ['Duas cidades: o IN deixa a lista curta.', 'Para a faixa de idade, use BETWEEN. As duas condições se ligam com AND.', "WHERE cidade IN ('Recife', 'Curitiba') AND idade BETWEEN 25 AND 35"],
  },
  s3: {
    prompt: 'Vitrine de lanche: mostre **nome**, **categoria** e **estoque** dos produtos que têm "Chocolate" no nome **ou** são da categoria Salgado, mas só os que **têm estoque** (maior que 0).',
    hints: ['Procure "Chocolate" em qualquer posição do nome com LIKE e `%` dos dois lados.', 'O "ou" fica entre parênteses, e o estoque é ligado a ele com AND.', "WHERE (nome LIKE '%Chocolate%' OR categoria = 'Salgado') AND estoque > 0"],
  },
  recap: [
    '`WHERE` filtra linhas; texto leva aspas simples, número não leva, e `<>` é "diferente".',
    'A ordem é `NOT`, `AND`, `OR`. Ao misturar AND com OR, use parênteses.',
    '`IN (...)` substitui vários OR na mesma coluna; `BETWEEN a AND b` é `>= a AND <= b` e inclui as duas pontas.',
    '`LIKE` usa `%` (qualquer sequência) e `_` (um caractere); com `=` não existe coringa.',
    'Maiúsculas no LIKE variam: o SQLite ignora, o PostgreSQL diferencia (e tem ILIKE).',
  ],
};

const en: T = {
  title: 'The Data Sieve',
  subtitle: 'WHERE: comparisons, AND, OR, NOT, IN, BETWEEN and LIKE',
  objectives: [
    'Filter rows with WHERE and the comparison operators',
    'Combine conditions with AND, OR and NOT, and use parentheses to control precedence',
    'Choose between IN and several ORs, and between BETWEEN and `>=` with `<=`',
    'Search text patterns with LIKE, `%` and `_`, knowing that databases differ about upper and lower case',
  ],
  src: ['SQLite: Expressions (operators, LIKE, BETWEEN, IN)', 'SQLite: SELECT', 'PostgreSQL: Queries tutorial', 'PostgreSQL: LIKE and pattern matching'],
  fox: 'A customer asked what we have that is cheap, and I almost showed the whole menu. I need a sieve that lets through only what matters. Come with me?',
  c1: {
    title: 'WHERE: only rows that meet the condition pass',
    body: [
      '`WHERE` comes after `FROM` and carries a **condition**. The database tests the condition on every row, and only the rows where it is true stay. Filtering makes the result smaller, clearer and faster.',
      'Comparison operators: `=` equal, `<>` different (`!=` also works), `>`, `<`, `>=` and `<=`. In SQL, equality uses a single `=`.',
      "Text goes in **single quotes** and numbers go **without quotes**: `categoria = 'Bebida'` and `preco > 8`. With `=` the text must be identical: `'recife'` is not `'Recife'`, and `'Sao Paulo'` is not `'São Paulo'`.",
    ],
    tip: 'In standard SQL, double quotes are for column names. Some databases, like SQLite, tolerate "Doce" as text, but PostgreSQL gives an error. Always use single quotes for text.',
  },
  c2: {
    title: 'AND, OR and NOT, and who goes first',
    body: [
      "`AND`: the row must pass **both** conditions. `OR`: passing **one** is enough. `NOT` flips a condition: `NOT categoria = 'Doce'`.",
      'When they appear together, the order is: `NOT`, then `AND`, then `OR`, like multiplication comes before addition. So `A OR B AND C` means `A OR (B AND C)`.',
      'Golden rule: whenever you mix `AND` with `OR`, **write parentheses**, even when the result would be the same. Whoever reads it later (including you) will thank you.',
    ],
  },
  c3: {
    title: 'IN and BETWEEN: two ways to write the same idea',
    body: [
      "`cidade IN ('Recife', 'Curitiba')` does the same as `cidade = 'Recife' OR cidade = 'Curitiba'`. With two items the difference is small, but with ten, `IN` is much shorter and harder to get wrong. Use `OR` when the conditions are about different columns.",
      '`preco BETWEEN 6 AND 9` is the same as `preco >= 6 AND preco <= 9`. **Both ends are included**, and the smaller value comes first: `BETWEEN 9 AND 6` returns nothing. It also works for dates stored as text in year-month-day format.',
      'Use `>=` and `<=` (or `<`) when you want to leave one end out, for example `preco >= 6 AND preco < 9`. To negate, write `NOT IN (...)` or `NOT BETWEEN ...`.',
    ],
    tip: 'Be careful with `NOT IN` when the list or the column has NULL: we will see that trap in the next lesson.',
  },
  c4: {
    title: 'LIKE and wildcards',
    body: [
      'With `=` the text must be identical. To search for **pieces**, use `LIKE` with two wildcards: `%` stands for any number of characters (even zero) and `_` stands for exactly **one** character.',
      "`'C%'` starts with C. `'%o'` ends with o. `'%late%'` has \"late\" anywhere. `'_na'` is any one letter followed by \"na\". `NOT LIKE` does the opposite.",
      'Upper and lower case: SQLite `LIKE` ignores the difference between upper and lower case for letters without accents. PostgreSQL does care, which is why it has `ILIKE` to ignore it. In MySQL it depends on the database setting.',
      'Two warnings: a `%` at the start of the pattern forces the database to look at every row, which is heavy on big tables; and wildcards only work with `LIKE`, never with `=`.',
    ],
    tip: 'In other databases: in PostgreSQL use `ILIKE` to ignore case. In SQL Server and MySQL, the result depends on the comparison setting (collation) of the database.',
  },
  q1: {
    question: 'Which condition is equivalent to `preco BETWEEN 6 AND 9`?',
    opts: [
      ['`preco > 6 AND preco < 9`', 'This one leaves out prices of exactly 6 and 9. BETWEEN includes both ends.'],
      ['`preco >= 6 AND preco <= 9`', 'Right. Both limits are included, so a product at 9.00 shows up.'],
      ['`preco >= 6 OR preco <= 9`', 'With OR, any price passes (every number is above 6 or below 9). It must be AND.'],
    ],
  },
  q2: {
    question: 'In SQLite, which products does this query return?',
    opts: [
      ['Chá de Hibisco, Chocolate Quente and Cheesecake', 'Right. SQLite LIKE ignores upper and lower case, so "ch" matches "Ch". In PostgreSQL this query would return nothing, and you would use ILIKE.'],
      ['None, because the pattern is in lower case and the names start with a capital letter', 'That would be the answer in PostgreSQL. In SQLite, LIKE does not tell upper from lower case (for letters without accents).'],
      ['An error, because LIKE only accepts capital letters', 'LIKE accepts any pattern. What changes between databases is only whether it tells upper from lower case.'],
    ],
  },
  m1: {
    prompt: 'The goal was "drinks or sweets, as long as they cost less than 7". But the Cappuccino, which costs 9.00, came back! Why?',
    opts: [
      ['SQLite ignores the price when there is an OR', 'It does not ignore it: it applies the price, but only together with "Doce", because AND has priority.'],
      ['It should use BETWEEN', 'BETWEEN helps with ranges, but the problem here is the priority between AND and OR.'],
      ['AND was resolved first and the condition became "Drink OR (Sweet AND cheap)". Parentheses are missing.', "Exactly. The right way is `WHERE (categoria = 'Bebida' OR categoria = 'Doce') AND preco < 7`."],
    ],
  },
  m2: {
    prompt: 'We wanted the products whose name STARTS with "C", but the result came back empty. Why?',
    opts: [
      ['With `=` the `%` is not a wildcard: the database looks for the literal text "C%"', "Exactly. Wildcards only work with LIKE: `WHERE nome LIKE 'C%'`."],
      ['The wildcard should be `*` instead of `%`', '`*` is a wildcard elsewhere (like in a file explorer). In SQL the wildcard is `%`.'],
      ['There are no products starting with C', 'There are several: Café Expresso, Cappuccino, Chá de Hibisco, Coxinha...'],
    ],
  },
  b1: {
    prompt: 'Build the query: id and date of the orders placed between November 1 and November 15, 2026 (both dates included).',
    explain: 'BETWEEN already includes both ends. Dates are text in year-month-day format, so they go in single quotes and sort the right way.',
  },
  s1: {
    prompt: 'The owner wants to restock what is running out. Show **nome** and **estoque** of the products in the **Doce** category with stock of **at most 30** units.',
    hints: ['Two conditions must be true at the same time: use AND.', '"At most 30" includes 30, so use `<=`.', "WHERE categoria = 'Doce' AND estoque <= 30"],
  },
  s2: {
    prompt: 'Regional campaign: show **nome**, **cidade** and **idade** of customers from **Recife or Curitiba** aged **between 25 and 35** (both ends included).',
    hints: ['Two cities: IN keeps the list short.', 'For the age range, use BETWEEN. The two conditions are joined with AND.', "WHERE cidade IN ('Recife', 'Curitiba') AND idade BETWEEN 25 AND 35"],
  },
  s3: {
    prompt: 'Snack window: show **nome**, **categoria** and **estoque** of the products that have "Chocolate" in the name **or** are in the Salgado category, but only those **in stock** (more than 0).',
    hints: ['Look for "Chocolate" anywhere in the name with LIKE and `%` on both sides.', 'The "or" goes inside parentheses, and stock is tied to it with AND.', "WHERE (nome LIKE '%Chocolate%' OR categoria = 'Salgado') AND estoque > 0"],
  },
  recap: [
    '`WHERE` filters rows; text takes single quotes, numbers do not, and `<>` means "different".',
    'The order is `NOT`, `AND`, `OR`. When you mix AND with OR, use parentheses.',
    '`IN (...)` replaces several ORs on the same column; `BETWEEN a AND b` is `>= a AND <= b` and includes both ends.',
    '`LIKE` uses `%` (any sequence) and `_` (one character); with `=` there are no wildcards.',
    'Case in LIKE varies: SQLite ignores it, PostgreSQL cares (and has ILIKE).',
  ],
};

const es: T = {
  title: 'El Colador de Datos',
  subtitle: 'WHERE: comparaciones, AND, OR, NOT, IN, BETWEEN y LIKE',
  objectives: [
    'Filtrar filas con WHERE y los operadores de comparación',
    'Combinar condiciones con AND, OR y NOT, y usar paréntesis para controlar la precedencia',
    'Elegir entre IN y varios OR, y entre BETWEEN y `>=` con `<=`',
    'Buscar patrones de texto con LIKE, `%` y `_`, sabiendo que los motores difieren en mayúsculas y minúsculas',
  ],
  src: ['SQLite: Expresiones (operadores, LIKE, BETWEEN, IN)', 'SQLite: SELECT', 'PostgreSQL: Tutorial de consultas', 'PostgreSQL: LIKE y búsqueda de patrones'],
  fox: 'Un cliente preguntó qué tenemos barato, y casi le muestro el menú completo. Necesito un colador que deje pasar solo lo que importa. ¿Vienes conmigo?',
  c1: {
    title: 'WHERE: solo pasa quien cumple la condición',
    body: [
      '`WHERE` va después de `FROM` y lleva una **condición**. La base de datos prueba la condición en cada fila, y solo quedan las filas donde es verdadera. Filtrar deja el resultado más pequeño, más claro y más rápido.',
      'Operadores de comparación: `=` igual, `<>` distinto (también vale `!=`), `>`, `<`, `>=` y `<=`. En SQL la igualdad usa un solo `=`.',
      "El texto va entre **comillas simples** y el número va **sin comillas**: `categoria = 'Bebida'` y `preco > 8`. Con `=` el texto debe ser idéntico: `'recife'` no es `'Recife'`, y `'Sao Paulo'` no es `'São Paulo'`.",
    ],
    tip: 'En el SQL estándar, las comillas dobles son para nombres de columnas. Algunos motores, como SQLite, toleran "Doce" como texto, pero PostgreSQL da error. Usa siempre comillas simples para los textos.',
  },
  c2: {
    title: 'AND, OR y NOT, y quién va primero',
    body: [
      "`AND`: la fila debe pasar **las dos** condiciones. `OR`: basta pasar **una**. `NOT` invierte la condición: `NOT categoria = 'Doce'`.",
      'Cuando aparecen juntos, el orden de resolución es: `NOT`, luego `AND`, luego `OR`, como la multiplicación va antes de la suma. Por eso `A OR B AND C` significa `A OR (B AND C)`.',
      'Regla de oro: siempre que mezcles `AND` con `OR`, **escribe paréntesis**, incluso cuando el resultado sería el mismo. Quien lo lea después (incluido tú) lo agradecerá.',
    ],
  },
  c3: {
    title: 'IN y BETWEEN: dos formas de escribir la misma idea',
    body: [
      "`cidade IN ('Recife', 'Curitiba')` hace lo mismo que `cidade = 'Recife' OR cidade = 'Curitiba'`. Con dos elementos la diferencia es pequeña, pero con diez `IN` es mucho más corto y más difícil de equivocar. Usa `OR` cuando las condiciones sean de columnas distintas.",
      '`preco BETWEEN 6 AND 9` es lo mismo que `preco >= 6 AND preco <= 9`. **Los dos extremos entran**, y el valor menor va primero: `BETWEEN 9 AND 6` no devuelve nada. También sirve para fechas guardadas como texto en formato año-mes-día.',
      'Usa `>=` y `<=` (o `<`) cuando quieras dejar un extremo afuera, por ejemplo `preco >= 6 AND preco < 9`. Para negar, escribe `NOT IN (...)` o `NOT BETWEEN ...`.',
    ],
    tip: 'Cuidado con `NOT IN` cuando la lista o la columna tienen NULL: veremos esa trampa en la próxima lección.',
  },
  c4: {
    title: 'LIKE y los comodines',
    body: [
      'Con `=` el texto debe ser idéntico. Para buscar **pedazos**, usa `LIKE` con dos comodines: `%` vale cualquier cantidad de caracteres (incluso cero) y `_` vale exactamente **un** carácter.',
      "`'C%'` empieza con C. `'%o'` termina en o. `'%late%'` tiene \"late\" en cualquier parte. `'_na'` es una letra cualquiera seguida de \"na\". `NOT LIKE` hace lo contrario.",
      'Mayúsculas: el `LIKE` de SQLite ignora la diferencia entre mayúsculas y minúsculas en las letras sin tilde. PostgreSQL sí distingue, y por eso tiene `ILIKE` para ignorarla. En MySQL depende de la configuración de la base.',
      'Dos avisos: un `%` al inicio del patrón obliga a la base a revisar todas las filas, lo que pesa en tablas grandes; y los comodines solo funcionan con `LIKE`, nunca con `=`.',
    ],
    tip: 'En otros motores: en PostgreSQL usa `ILIKE` para ignorar mayúsculas. En SQL Server y MySQL, el resultado depende de la configuración de comparación (collation) de la base.',
  },
  q1: {
    question: '¿Qué condición es equivalente a `preco BETWEEN 6 AND 9`?',
    opts: [
      ['`preco > 6 AND preco < 9`', 'Esa deja fuera los precios exactamente 6 y 9. BETWEEN incluye los dos extremos.'],
      ['`preco >= 6 AND preco <= 9`', 'Así es. Los dos límites entran, así que un producto de 9.00 aparece.'],
      ['`preco >= 6 OR preco <= 9`', 'Con OR pasa cualquier precio (todo número es mayor que 6 o menor que 9). Lo correcto es AND.'],
    ],
  },
  q2: {
    question: 'En SQLite, ¿qué productos trae esta consulta?',
    opts: [
      ['Chá de Hibisco, Chocolate Quente y Cheesecake', 'Así es. El LIKE de SQLite ignora mayúsculas y minúsculas, así que "ch" coincide con "Ch". En PostgreSQL esta consulta no traería nada, y usarías ILIKE.'],
      ['Ninguno, porque el patrón está en minúsculas y los nombres empiezan con mayúscula', 'Esa sería la respuesta en PostgreSQL. En SQLite, LIKE no distingue mayúsculas de minúsculas (en letras sin tilde).'],
      ['Da error, porque LIKE solo acepta mayúsculas', 'LIKE acepta cualquier patrón. Lo que cambia entre motores es solo si distingue mayúsculas.'],
    ],
  },
  m1: {
    prompt: 'La intención era "bebidas o dulces, siempre que cuesten menos de 7". ¡Pero salió el Cappuccino, que cuesta 9.00! ¿Por qué?',
    opts: [
      ['SQLite ignora el precio cuando hay OR', 'No lo ignora: aplica el precio, pero solo junto con "Doce", por la prioridad del AND.'],
      ['Debería usar BETWEEN', 'BETWEEN ayuda con rangos, pero el problema aquí es la prioridad entre AND y OR.'],
      ['El AND se resolvió primero y la condición quedó "Bebida O (Dulce Y barato)". Faltaron paréntesis.', "Exacto. Lo correcto es `WHERE (categoria = 'Bebida' OR categoria = 'Doce') AND preco < 7`."],
    ],
  },
  m2: {
    prompt: 'Queríamos los productos cuyo nombre EMPIEZA con "C", pero el resultado salió vacío. ¿Por qué?',
    opts: [
      ['Con `=` el `%` no es comodín: la base busca el texto literal "C%"', "Exacto. Los comodines solo funcionan con LIKE: `WHERE nome LIKE 'C%'`."],
      ['El comodín debería ser `*` en vez de `%`', 'El `*` es comodín en otros lugares (como en el explorador de archivos). En SQL el comodín es `%`.'],
      ['No existen productos que empiecen con C', 'Existen varios: Café Expresso, Cappuccino, Chá de Hibisco, Coxinha...'],
    ],
  },
  b1: {
    prompt: 'Arma la consulta: id y fecha de los pedidos hechos entre el 1 y el 15 de noviembre de 2026 (las dos fechas entran).',
    explain: 'BETWEEN ya incluye los extremos. Las fechas son texto en formato año-mes-día, así que van entre comillas simples y se ordenan de la forma correcta.',
  },
  s1: {
    prompt: 'La dueña quiere reponer lo que se está acabando. Muestra **nome** y **estoque** de los productos de la categoría **Doce** con stock de **máximo 30** unidades.',
    hints: ['Son dos condiciones que deben cumplirse a la vez: usa AND.', '"Máximo 30" incluye el 30, así que usa `<=`.', "WHERE categoria = 'Doce' AND estoque <= 30"],
  },
  s2: {
    prompt: 'Campaña regional: muestra **nome**, **cidade** e **idade** de los clientes de **Recife o Curitiba** con edad **entre 25 y 35 años** (los extremos entran).',
    hints: ['Dos ciudades: IN deja la lista corta.', 'Para el rango de edad usa BETWEEN. Las dos condiciones se unen con AND.', "WHERE cidade IN ('Recife', 'Curitiba') AND idade BETWEEN 25 AND 35"],
  },
  s3: {
    prompt: 'Vitrina de meriendas: muestra **nome**, **categoria** y **estoque** de los productos que tienen "Chocolate" en el nombre **o** son de la categoría Salgado, pero solo los que **tienen stock** (mayor que 0).',
    hints: ['Busca "Chocolate" en cualquier posición del nombre con LIKE y `%` a ambos lados.', 'El "o" va entre paréntesis, y el stock se une a él con AND.', "WHERE (nome LIKE '%Chocolate%' OR categoria = 'Salgado') AND estoque > 0"],
  },
  recap: [
    '`WHERE` filtra filas; el texto lleva comillas simples, el número no, y `<>` significa "distinto".',
    'El orden es `NOT`, `AND`, `OR`. Al mezclar AND con OR, usa paréntesis.',
    '`IN (...)` reemplaza varios OR sobre la misma columna; `BETWEEN a AND b` es `>= a AND <= b` e incluye los dos extremos.',
    '`LIKE` usa `%` (cualquier secuencia) y `_` (un carácter); con `=` no hay comodines.',
    'Las mayúsculas en LIKE varían: SQLite las ignora, PostgreSQL las distingue (y tiene ILIKE).',
  ],
};

export const lesson: LocalizedLesson = { number: 5, pt: build(pt), en: build(en), es: build(es) };
