import type { Lesson, World } from '../types';

// Mundo 1 — "Café da Raposa": consultas em UMA tabela.
// Cada lição segue o modelo fixo (docs/modelo-de-licao.md) e cita a documentação oficial usada.

const DOC = {
  select: { label: 'SQLite: SELECT', url: 'https://www.sqlite.org/lang_select.html' },
  expr: { label: 'SQLite: Expressões (operadores, LIKE, BETWEEN, IN)', url: 'https://www.sqlite.org/lang_expr.html' },
  nulls: { label: 'SQLite: NULL', url: 'https://www.sqlite.org/nulls.html' },
  pgTutorial: { label: 'PostgreSQL: Tutorial de consultas', url: 'https://www.postgresql.org/docs/current/tutorial-select.html' },
  pgNull: { label: 'PostgreSQL: Comparações e IS NULL', url: 'https://www.postgresql.org/docs/current/functions-comparison.html' },
  pgSort: { label: 'PostgreSQL: Ordenação (ORDER BY)', url: 'https://www.postgresql.org/docs/current/queries-order.html' },
  pgLimit: { label: 'PostgreSQL: LIMIT e OFFSET', url: 'https://www.postgresql.org/docs/current/queries-limit.html' },
  pgLike: { label: 'PostgreSQL: LIKE', url: 'https://www.postgresql.org/docs/current/functions-matching.html' },
  pgDistinct: { label: 'PostgreSQL: DISTINCT', url: 'https://www.postgresql.org/docs/current/queries-select-lists.html' },
};

const l1: Lesson = {
  id: 'sql-w1-l1',
  title: 'Abrindo o Café',
  subtitle: 'Tabelas, linhas, colunas e o primeiro SELECT',
  objectives: [
    'Entender o que é uma tabela (linhas = registros, colunas = atributos)',
    'Ler todos os dados de uma tabela com SELECT * FROM',
    'Saber que SQL não diferencia maiúsculas nas palavras-chave, e que o ; encerra o comando',
  ],
  sources: [DOC.select, DOC.pgTutorial],
  steps: [
    {
      kind: 'intro',
      id: 'i',
      fox: 'Oi! Eu sou a Rubi 🦊 e acabei de herdar um café. Os dados dele estão num banco de dados, e eu preciso da sua ajuda para entender o que tem lá. Bora?',
    },
    {
      kind: 'concept',
      id: 'c1',
      title: 'Um banco de dados é um conjunto de tabelas',
      body: [
        'Pense numa planilha: cada **tabela** guarda um assunto. No nosso café temos `clientes`, `produtos` e `pedidos`.',
        'Cada **linha** é um registro (um cliente, um produto). Cada **coluna** é uma informação sobre ele (nome, preço, cidade).',
        'Para *ler* dados usamos o comando `SELECT`. O `*` quer dizer "todas as colunas" e o `FROM` diz de qual tabela.',
      ],
      syntax: 'SELECT * FROM nome_da_tabela;',
      example: 'SELECT * FROM produtos;',
      tip: 'Toque em "Executar" e veja a tabela inteira. Doze produtos, cinco colunas.',
    },
    {
      kind: 'choice',
      id: 'q1',
      question: 'Na tabela `produtos`, o que é uma LINHA?',
      options: [
        { text: 'Um produto específico, como o Cappuccino', correct: true, why: 'Isso! Cada linha é um registro: um produto com todos os seus dados.' },
        { text: 'A coluna preco', why: 'Coluna é a informação (preço) que todo produto tem. A linha é o produto em si.' },
        { text: 'O banco de dados inteiro', why: 'O banco tem várias tabelas, e cada tabela tem várias linhas.' },
      ],
    },
    {
      kind: 'build',
      id: 'b1',
      prompt: 'Monte a consulta que mostra TODOS os dados da tabela clientes.',
      answer: ['SELECT', '*', 'FROM', 'clientes', ';'],
      distractors: ['WHERE', 'produtos'],
      explain: 'SELECT (o que trazer) → * (todas as colunas) → FROM (de onde) → clientes. O ; fecha o comando.',
    },
    {
      kind: 'mistake',
      id: 'm1',
      prompt: 'Essa consulta dá erro. Por quê?',
      wrongCode: 'SELECT * produtos;',
      options: [
        { text: 'Faltou o FROM antes do nome da tabela', correct: true, why: 'Exato. Sem FROM, o banco não sabe que "produtos" é uma tabela.' },
        { text: 'O * deveria estar no final', why: 'A ordem é sempre SELECT colunas FROM tabela. O * vem logo depois do SELECT.' },
        { text: 'As palavras-chave deveriam estar em minúsculas', why: 'SQL aceita select, SELECT ou Select. Usamos maiúsculas só para facilitar a leitura.' },
      ],
    },
    {
      kind: 'sql',
      id: 's1',
      prompt: 'Sua vez de digitar! Mostre todos os dados da tabela **pedidos**.',
      starter: '',
      solution: 'SELECT * FROM pedidos;',
      hints: ['Use o mesmo formato do exemplo: SELECT * FROM ...', 'A tabela se chama pedidos (no plural).'],
    },
    {
      kind: 'recap',
      id: 'r',
      points: [
        'Banco de dados → tabelas → linhas (registros) e colunas (atributos).',
        '`SELECT * FROM tabela;` lê todas as colunas de todas as linhas.',
        'Palavras-chave não diferenciam maiúsculas; o `;` encerra o comando.',
      ],
    },
  ],
};

const l2: Lesson = {
  id: 'sql-w1-l2',
  title: 'O Cardápio',
  subtitle: 'Escolhendo colunas e dando apelidos (AS)',
  objectives: [
    'Selecionar só as colunas necessárias, separadas por vírgula',
    'Controlar a ordem das colunas no resultado',
    'Renomear colunas no resultado com AS',
    'Fazer contas simples nas colunas (preco * 2)',
  ],
  sources: [DOC.select, DOC.pgTutorial],
  steps: [
    { kind: 'intro', id: 'i', fox: 'Vou imprimir o cardápio! Mas o cliente não precisa ver o estoque nem o id... só o nome e o preço.' },
    {
      kind: 'concept',
      id: 'c1',
      title: 'Liste as colunas que você quer',
      body: [
        'No lugar do `*`, escreva os nomes das colunas separados por **vírgula**.',
        'O resultado vem na ordem em que você escreveu. `SELECT preco, nome` traz o preço primeiro.',
        'Trazer só o necessário deixa a consulta mais clara e, em bancos grandes, bem mais rápida.',
      ],
      syntax: 'SELECT coluna1, coluna2 FROM tabela;',
      example: 'SELECT nome, preco FROM produtos;',
    },
    {
      kind: 'concept',
      id: 'c2',
      title: 'Apelidos e contas',
      body: [
        'Com `AS` você dá um nome novo à coluna **só no resultado**. A tabela não muda.',
        'Dá para calcular: `preco * 2` mostra o preço de dois itens. Junto com AS, a coluna ganha um nome legível.',
      ],
      syntax: 'SELECT coluna AS apelido FROM tabela;',
      example: 'SELECT nome AS item, preco * 2 AS preco_dois FROM produtos;',
      tip: 'Apelido com espaço precisa de aspas duplas: AS "preço de dois". Sem espaço, não precisa.',
    },
    {
      kind: 'choice',
      id: 'q1',
      question: 'Qual consulta traz a CIDADE primeiro e depois o NOME de cada cliente?',
      options: [
        { text: 'SELECT cidade, nome FROM clientes;', correct: true, why: 'Isso. A ordem das colunas no SELECT é a ordem do resultado.' },
        { text: 'SELECT nome, cidade FROM clientes;', why: 'Traz as colunas certas, mas o nome vem primeiro.' },
        { text: 'SELECT cidade nome FROM clientes;', why: 'Sem vírgula, o SQL entende "nome" como APELIDO de cidade. Vem uma coluna só!' },
      ],
    },
    {
      kind: 'mistake',
      id: 'm1',
      prompt: 'O resultado dessa consulta veio com UMA coluna, chamada "preco". O que aconteceu?',
      wrongCode: 'SELECT nome preco FROM produtos;',
      options: [
        { text: 'Faltou a vírgula, então "preco" virou apelido da coluna nome', correct: true, why: 'Exato. O AS é opcional, então "nome preco" significa "nome AS preco". Erro silencioso clássico!' },
        { text: 'A coluna preco não existe', why: 'Ela existe. O problema é que, sem vírgula, ela nem foi lida como coluna.' },
        { text: 'O SQLite só aceita uma coluna por vez', why: 'Aceita quantas você quiser, separadas por vírgula.' },
      ],
    },
    {
      kind: 'build',
      id: 'b1',
      prompt: 'Monte: o nome do produto e o estoque, com a coluna estoque renomeada para "quantidade".',
      answer: ['SELECT', 'nome', ',', 'estoque', 'AS', 'quantidade', 'FROM', 'produtos', ';'],
      distractors: ['*', 'WHERE'],
      explain: 'Colunas separadas por vírgula, e o AS logo depois da coluna que ganha o apelido.',
    },
    {
      kind: 'sql',
      id: 's1',
      prompt: 'Monte a lista de contatos: **nome** e **email** de todos os clientes, nessa ordem.',
      solution: 'SELECT nome, email FROM clientes;',
      hints: ['Duas colunas separadas por vírgula.', 'SELECT nome, email FROM ...'],
    },
    {
      kind: 'sql',
      id: 's2',
      prompt: 'Promoção! Mostre o **nome** de cada produto e o preço com 10% de desconto (preco * 0.9) numa coluna chamada **promo**.',
      solution: 'SELECT nome, preco * 0.9 AS promo FROM produtos;',
      hints: ['A conta é preco * 0.9 (use ponto, não vírgula, nos decimais).', 'Depois da conta, escreva AS promo.'],
    },
    {
      kind: 'recap',
      id: 'r',
      points: [
        'Liste colunas separadas por vírgula; a ordem do SELECT é a ordem do resultado.',
        '`AS` renomeia só no resultado. Vírgula esquecida = apelido sem querer.',
        'Dá para calcular em colunas: `preco * 0.9`. Decimal usa ponto.',
      ],
    },
  ],
};

const l3: Lesson = {
  id: 'sql-w1-l3',
  title: 'Peneira de Dados',
  subtitle: 'Filtrando linhas com WHERE',
  objectives: [
    'Filtrar linhas com WHERE',
    'Usar os operadores de comparação =, <>, >, <, >=, <=',
    'Escrever textos entre aspas simples',
    'Saber que o WHERE é avaliado antes do resultado sair (e por isso não enxerga apelidos do SELECT)',
  ],
  sources: [DOC.select, DOC.expr, DOC.pgTutorial],
  steps: [
    { kind: 'intro', id: 'i', fox: 'Um cliente perguntou o que tem de bebida. Não quero mostrar a tabela inteira... preciso de uma peneira!' },
    {
      kind: 'concept',
      id: 'c1',
      title: 'WHERE: só as linhas que passam no teste',
      body: [
        'O `WHERE` vem depois do `FROM` e traz uma **condição**. Só aparecem as linhas em que ela é verdadeira.',
        'Texto vai entre **aspas simples**: `\'Bebida\'`. Número vai sem aspas: `preco > 8`.',
        'Operadores: `=` igual, `<>` diferente (também aceita `!=`), `>`, `<`, `>=`, `<=`.',
      ],
      syntax: 'SELECT colunas FROM tabela WHERE condição;',
      example: "SELECT nome, preco FROM produtos WHERE categoria = 'Bebida';",
    },
    {
      kind: 'choice',
      id: 'q1',
      question: 'Quais produtos essa consulta traz?',
      code: 'SELECT nome FROM produtos WHERE estoque = 0;',
      options: [
        { text: 'Os que estão esgotados', correct: true, why: 'Isso: estoque igual a zero. No nosso café são o Croissant e o Cookie.' },
        { text: 'Todos, porque 0 significa "sem filtro"', why: 'O 0 é um valor comparado com a coluna estoque. Só passa quem tem estoque 0.' },
        { text: 'Dá erro, porque falta aspas no 0', why: 'Números não usam aspas. Aspas são para texto.' },
      ],
    },
    {
      kind: 'mistake',
      id: 'm1',
      prompt: 'Essa consulta dá erro "no such column: Doce". Por quê?',
      wrongCode: 'SELECT nome FROM produtos WHERE categoria = "Doce";',
      options: [
        { text: 'Texto deve ir entre aspas SIMPLES; aspas duplas são para nomes de colunas', correct: true, why: 'Exato. No padrão SQL, "Doce" é um nome de coluna. O valor de texto é \'Doce\'.' },
        { text: 'A categoria Doce não existe', why: 'Existe! O banco nem chegou a procurar o valor, porque leu "Doce" como coluna.' },
        { text: 'Faltou o AND', why: 'Só há uma condição, então não precisa de AND.' },
      ],
    },
    {
      kind: 'build',
      id: 'b1',
      prompt: 'Monte: nome dos clientes que moram em Recife.',
      answer: ['SELECT', 'nome', 'FROM', 'clientes', 'WHERE', 'cidade', '=', "'Recife'", ';'],
      distractors: ['"Recife"', '>'],
      explain: "WHERE vem depois do FROM, e o texto vai com aspas simples: 'Recife'.",
    },
    {
      kind: 'sql',
      id: 's1',
      prompt: 'Mostre **nome** e **preco** dos produtos que custam **mais de 8** reais.',
      solution: 'SELECT nome, preco FROM produtos WHERE preco > 8;',
      hints: ['Use o operador > (maior que).', 'Número sem aspas: WHERE preco > 8'],
    },
    {
      kind: 'sql',
      id: 's2',
      prompt: 'Mostre o **nome** dos clientes que **não** moram em São Paulo.',
      solution: "SELECT nome FROM clientes WHERE cidade <> 'São Paulo';",
      hints: ['"Diferente" em SQL é <> (ou !=).', "Não esqueça o acento e as aspas simples: 'São Paulo'."],
    },
    {
      kind: 'recap',
      id: 'r',
      points: [
        'Ordem: `SELECT … FROM … WHERE …`.',
        'Texto com aspas simples, número sem aspas. Aspas duplas = nome de coluna.',
        '`<>` (ou `!=`) é "diferente".',
      ],
    },
  ],
};

const l4: Lesson = {
  id: 'sql-w1-l4',
  title: 'Filtros Combinados',
  subtitle: 'AND, OR, NOT, IN e BETWEEN',
  objectives: [
    'Combinar condições com AND e OR',
    'Saber que AND tem prioridade sobre OR, e usar parênteses',
    'Simplificar listas com IN e faixas com BETWEEN (inclusivo nas duas pontas)',
    'Negar condições com NOT',
  ],
  sources: [DOC.expr, DOC.pgTutorial],
  steps: [
    { kind: 'intro', id: 'i', fox: 'Agora o pedido é mais chato: "um doce barato ou uma bebida". Uma peneira só não basta. Vamos combinar várias!' },
    {
      kind: 'concept',
      id: 'c1',
      title: 'AND e OR',
      body: [
        '`AND`: a linha precisa passar nas **duas** condições. `OR`: basta passar em **uma**.',
        'Atenção: o `AND` é resolvido **antes** do `OR` (como a multiplicação antes da soma). Na dúvida, use **parênteses**.',
      ],
      syntax: 'WHERE condição1 AND (condição2 OR condição3)',
      example: "SELECT nome, categoria, preco FROM produtos WHERE categoria = 'Doce' AND preco < 7;",
    },
    {
      kind: 'concept',
      id: 'c2',
      title: 'IN, BETWEEN e NOT: atalhos',
      body: [
        "`cidade IN ('Recife', 'Curitiba')` é o mesmo que `cidade = 'Recife' OR cidade = 'Curitiba'`.",
        '`preco BETWEEN 6 AND 9` é o mesmo que `preco >= 6 AND preco <= 9`. **As duas pontas entram.**',
        '`NOT` inverte: `NOT IN (...)`, `NOT BETWEEN ...`.',
      ],
      example: 'SELECT nome, preco FROM produtos WHERE preco BETWEEN 6 AND 9;',
    },
    {
      kind: 'choice',
      id: 'q1',
      question: 'O produto custa exatamente 9.00. Ele aparece em `WHERE preco BETWEEN 6 AND 9`?',
      options: [
        { text: 'Sim, BETWEEN inclui as duas pontas', correct: true, why: 'Isso. BETWEEN 6 AND 9 equivale a preco >= 6 AND preco <= 9.' },
        { text: 'Não, BETWEEN exclui o último valor', why: 'Essa é uma confusão comum com outras linguagens (como range do Python). Em SQL, o 9 entra.' },
        { text: 'Depende do banco de dados', why: 'O comportamento inclusivo é padrão SQL: SQLite, PostgreSQL e MySQL fazem igual.' },
      ],
    },
    {
      kind: 'mistake',
      id: 'm1',
      prompt: 'A intenção era: "bebidas OU doces, desde que custem menos de 7". Mas veio o Chocolate Quente (10.50)! Por quê?',
      wrongCode: "SELECT nome, preco FROM produtos\nWHERE categoria = 'Bebida' OR categoria = 'Doce' AND preco < 7;",
      options: [
        { text: 'O AND foi resolvido primeiro: virou "Bebida OU (Doce E barato)". Faltaram parênteses.', correct: true, why: 'Exato. O certo é WHERE (categoria = \'Bebida\' OR categoria = \'Doce\') AND preco < 7.' },
        { text: 'O SQLite ignora o preço quando tem OR', why: 'Ele não ignora: só aplica o preço apenas aos doces, por causa da prioridade do AND.' },
        { text: 'Deveria usar BETWEEN', why: 'BETWEEN ajuda com faixas, mas o problema aqui é a prioridade entre AND e OR.' },
      ],
    },
    {
      kind: 'build',
      id: 'b1',
      prompt: 'Monte: nome dos clientes de Recife ou Curitiba, usando IN.',
      answer: ['SELECT', 'nome', 'FROM', 'clientes', 'WHERE', 'cidade', 'IN', "('Recife', 'Curitiba')", ';'],
      distractors: ['BETWEEN', 'AND'],
      explain: 'IN recebe uma lista entre parênteses, com os itens separados por vírgula.',
    },
    {
      kind: 'sql',
      id: 's1',
      prompt: 'Mostre o **nome** dos produtos da categoria **Salgado** que **têm estoque** (estoque maior que 0).',
      solution: "SELECT nome FROM produtos WHERE categoria = 'Salgado' AND estoque > 0;",
      hints: ['São duas condições que precisam valer juntas: AND.', "WHERE categoria = 'Salgado' AND estoque > 0"],
    },
    {
      kind: 'sql',
      id: 's2',
      prompt: 'Mostre **nome** e **idade** dos clientes com idade **entre 25 e 35 anos** (incluindo 25 e 35).',
      solution: 'SELECT nome, idade FROM clientes WHERE idade BETWEEN 25 AND 35;',
      hints: ['BETWEEN já inclui as pontas.', 'WHERE idade BETWEEN 25 AND 35'],
    },
    {
      kind: 'recap',
      id: 'r',
      points: [
        '`AND` = todas valem; `OR` = pelo menos uma vale.',
        '`AND` vem antes do `OR`. Parênteses evitam surpresa.',
        '`IN (...)` para listas, `BETWEEN a AND b` para faixas (inclusivo).',
      ],
    },
  ],
};

const l5: Lesson = {
  id: 'sql-w1-l5',
  title: 'Caça-Palavras',
  subtitle: 'Buscando padrões de texto com LIKE',
  objectives: [
    'Buscar texto por padrão com LIKE',
    'Usar % (qualquer sequência, inclusive vazia) e _ (exatamente um caractere)',
    'Saber que no SQLite o LIKE ignora maiúsculas para letras sem acento, mas no PostgreSQL não (lá existe ILIKE)',
  ],
  sources: [DOC.expr, DOC.pgLike],
  steps: [
    { kind: 'intro', id: 'i', fox: 'Alguém pediu "aquele de chocolate". Qual deles? Vou procurar todo produto que tenha "Chocolate" no nome!' },
    {
      kind: 'concept',
      id: 'c1',
      title: 'LIKE com coringas',
      body: [
        '`LIKE` compara texto com um **padrão**. Dois coringas:',
        '`%` = qualquer quantidade de caracteres (até zero). `_` = exatamente **um** caractere.',
        "`'C%'` começa com C. `'%o'` termina com o. `'%late%'` tem \"late\" em qualquer lugar.",
      ],
      syntax: "WHERE coluna LIKE 'padrão'",
      example: "SELECT nome FROM produtos WHERE nome LIKE '%Chocolate%';",
      tip: 'No SQLite, LIKE ignora maiúsculas/minúsculas (só para letras sem acento). No PostgreSQL ele diferencia, e você usaria ILIKE.',
    },
    {
      kind: 'choice',
      id: 'q1',
      question: "Quais nomes passam em `nome LIKE '_na'`?",
      options: [
        { text: 'Ana', correct: true, why: 'Isso. O _ vale exatamente uma letra (A), seguida de "na".' },
        { text: 'Ana e Joana', why: 'Joana tem 3 letras antes de "na", e o _ aceita só uma. Para isso seria %na.' },
        { text: 'Nenhum, o _ não é coringa', why: 'O _ é coringa sim: vale exatamente um caractere.' },
      ],
    },
    {
      kind: 'mistake',
      id: 'm1',
      prompt: 'Queríamos os produtos que COMEÇAM com "C", mas não veio nada. Por quê?',
      wrongCode: "SELECT nome FROM produtos WHERE nome = 'C%';",
      options: [
        { text: 'Com = o % não é coringa: ele procura o texto literal "C%"', correct: true, why: "Exato. Coringas só funcionam com LIKE: WHERE nome LIKE 'C%'." },
        { text: 'Deveria ser "C*"', why: '* é coringa em outros lugares (como no explorador de arquivos). Em SQL é %.' },
        { text: 'Não existem produtos com C', why: 'Existem vários: Café, Cappuccino, Chá, Coxinha...' },
      ],
    },
    {
      kind: 'build',
      id: 'b1',
      prompt: 'Monte: emails que terminam com "@email.com".',
      answer: ['SELECT', 'email', 'FROM', 'clientes', 'WHERE', 'email', 'LIKE', "'%@email.com'", ';'],
      distractors: ['=', "'@email.com%'"],
      explain: '"Termina com" = o % vem ANTES do texto fixo.',
    },
    {
      kind: 'sql',
      id: 's1',
      prompt: 'Mostre o **nome** de todos os produtos que **começam com "C"**.',
      solution: "SELECT nome FROM produtos WHERE nome LIKE 'C%';",
      hints: ['"Começa com" = texto fixo primeiro, % depois.', "WHERE nome LIKE 'C%'"],
    },
    {
      kind: 'sql',
      id: 's2',
      prompt: 'Mostre o **nome** dos produtos que têm a palavra **"de"** separada no nome (ex.: "Chá de Hibisco").',
      solution: "SELECT nome FROM produtos WHERE nome LIKE '% de %';",
      hints: ['Use espaços dentro do padrão para pegar a palavra solta, e não o "de" dentro de outra palavra.', "WHERE nome LIKE '% de %'"],
    },
    {
      kind: 'recap',
      id: 'r',
      points: [
        '`LIKE` + `%` (qualquer sequência) e `_` (um caractere).',
        'Com `=` não existe coringa.',
        'Maiúsculas no LIKE variam entre bancos (SQLite ignora em ASCII; PostgreSQL usa ILIKE).',
      ],
    },
  ],
};

const l6: Lesson = {
  id: 'sql-w1-l6',
  title: 'O Mistério do Vazio',
  subtitle: 'NULL, IS NULL e IS NOT NULL',
  objectives: [
    'Entender que NULL significa "valor desconhecido/ausente", diferente de 0 ou texto vazio',
    'Saber que qualquer comparação com NULL (inclusive = NULL) não é verdadeira',
    'Filtrar com IS NULL e IS NOT NULL',
    'Trocar NULL por um valor padrão com COALESCE',
  ],
  sources: [DOC.nulls, DOC.pgNull, DOC.expr],
  steps: [
    { kind: 'intro', id: 'i', fox: 'Quero mandar um cupom por email... mas alguns clientes não têm email cadastrado. Como acho esses buracos?' },
    {
      kind: 'concept',
      id: 'c1',
      title: 'NULL não é zero, nem vazio',
      body: [
        '`NULL` significa **"não sabemos"**. Não é 0, não é texto vazio.',
        'Por isso `email = NULL` **nunca** é verdadeiro: comparar com algo desconhecido dá "desconhecido", e o WHERE descarta.',
        'O jeito certo é `IS NULL` e `IS NOT NULL`.',
      ],
      syntax: 'WHERE coluna IS NULL\nWHERE coluna IS NOT NULL',
      example: 'SELECT nome, email FROM clientes WHERE email IS NULL;',
    },
    {
      kind: 'concept',
      id: 'c2',
      title: 'COALESCE: um valor no lugar do vazio',
      body: ['`COALESCE(a, b)` devolve `a` se ele não for NULL; senão devolve `b`. Ótimo para relatórios.'],
      example: "SELECT nome, COALESCE(email, 'sem email') AS contato FROM clientes;",
    },
    {
      kind: 'mistake',
      id: 'm1',
      prompt: 'Três clientes não têm email, mas essa consulta não trouxe NINGUÉM. Por quê?',
      wrongCode: 'SELECT nome FROM clientes WHERE email = NULL;',
      options: [
        { text: 'Comparar com NULL usando = nunca dá verdadeiro; o certo é IS NULL', correct: true, why: 'Exato. NULL = NULL também não é verdadeiro! Use WHERE email IS NULL.' },
        { text: 'Faltou aspas: deveria ser \'NULL\'', why: "'NULL' com aspas é o TEXTO \"NULL\", que ninguém tem como email." },
        { text: 'NULL só funciona em colunas numéricas', why: 'NULL existe em qualquer tipo de coluna.' },
      ],
    },
    {
      kind: 'choice',
      id: 'q1',
      question: 'O produto Croissant tem estoque 0. Ele aparece em `WHERE estoque IS NULL`?',
      options: [
        { text: 'Não: 0 é um valor conhecido, não é NULL', correct: true, why: 'Isso. Zero é uma informação ("não tem nenhum"). NULL seria "não sabemos quantos tem".' },
        { text: 'Sim: 0 e NULL são a mesma coisa', why: 'São diferentes. Esse é um dos erros mais comuns em relatórios.' },
        { text: 'Depende do banco', why: 'Em todos os bancos SQL, 0 é diferente de NULL.' },
      ],
    },
    {
      kind: 'sql',
      id: 's1',
      prompt: 'Lista do cupom: mostre **nome** e **email** dos clientes que **têm** email cadastrado.',
      solution: 'SELECT nome, email FROM clientes WHERE email IS NOT NULL;',
      hints: ['O contrário de IS NULL é IS NOT NULL.', 'WHERE email IS NOT NULL'],
    },
    {
      kind: 'sql',
      id: 's2',
      prompt: 'Mostre o **nome** e a **cidade** dos clientes **sem email** que moram em **São Paulo**.',
      solution: "SELECT nome, cidade FROM clientes WHERE email IS NULL AND cidade = 'São Paulo';",
      hints: ['São duas condições com AND.', "WHERE email IS NULL AND cidade = 'São Paulo'"],
    },
    {
      kind: 'recap',
      id: 'r',
      points: [
        '`NULL` = desconhecido. Diferente de 0 e de texto vazio.',
        '`= NULL` nunca funciona. Use `IS NULL` / `IS NOT NULL`.',
        '`COALESCE(coluna, padrão)` troca NULL por um valor.',
      ],
    },
  ],
};

const l7: Lesson = {
  id: 'sql-w1-l7',
  title: 'Ranking do Café',
  subtitle: 'ORDER BY, LIMIT, OFFSET e DISTINCT',
  objectives: [
    'Ordenar com ORDER BY (ASC padrão, DESC decrescente) e por várias colunas',
    'Saber que sem ORDER BY a ordem do resultado NÃO é garantida',
    'Pegar os N primeiros com LIMIT e pular linhas com OFFSET',
    'Remover repetições com DISTINCT',
  ],
  sources: [DOC.select, DOC.pgSort, DOC.pgLimit, DOC.pgDistinct],
  steps: [
    { kind: 'intro', id: 'i', fox: 'Quero um quadro "Top 3 mais caros" na parede. Para isso preciso ORDENAR e CORTAR a lista.' },
    {
      kind: 'concept',
      id: 'c1',
      title: 'ORDER BY',
      body: [
        '`ORDER BY coluna` ordena do menor para o maior (`ASC`, padrão). `DESC` inverte.',
        'Dá para desempatar: `ORDER BY categoria, preco DESC` ordena por categoria e, dentro dela, do mais caro ao mais barato.',
        'Importante: **sem ORDER BY, o banco não promete ordem nenhuma**. Se a ordem importa, peça.',
      ],
      syntax: 'SELECT … FROM … WHERE … ORDER BY coluna [ASC|DESC];',
      example: 'SELECT nome, preco FROM produtos ORDER BY preco DESC;',
    },
    {
      kind: 'concept',
      id: 'c2',
      title: 'LIMIT, OFFSET e DISTINCT',
      body: [
        '`LIMIT 3` traz só as 3 primeiras linhas **depois** de ordenar. `OFFSET 3` pula as 3 primeiras (útil para "página 2").',
        '`SELECT DISTINCT cidade` mostra cada cidade uma vez só.',
      ],
      example: 'SELECT DISTINCT cidade FROM clientes ORDER BY cidade;',
      tip: 'LIMIT é do SQLite, PostgreSQL e MySQL. No SQL Server o equivalente é TOP ou FETCH FIRST.',
    },
    {
      kind: 'build',
      id: 'b1',
      prompt: 'Monte: os 3 produtos mais baratos (nome e preço).',
      answer: ['SELECT', 'nome, preco', 'FROM', 'produtos', 'ORDER BY', 'preco', 'ASC', 'LIMIT', '3', ';'],
      distractors: ['DESC', 'WHERE'],
      explain: 'Ordena do menor para o maior (ASC) e corta nos 3 primeiros com LIMIT.',
    },
    {
      kind: 'mistake',
      id: 'm1',
      prompt: 'Essa consulta dá erro de sintaxe. O que está errado?',
      wrongCode: 'SELECT nome, preco FROM produtos LIMIT 3 ORDER BY preco DESC;',
      options: [
        { text: 'O ORDER BY tem que vir antes do LIMIT', correct: true, why: 'Exato. A ordem das cláusulas é fixa: SELECT, FROM, WHERE, ORDER BY, LIMIT.' },
        { text: 'DESC deveria vir antes de preco', why: 'O DESC vem depois da coluna que ele afeta: ORDER BY preco DESC.' },
        { text: 'LIMIT não funciona junto com ORDER BY', why: 'Funciona e é a dupla mais comum: ordenar e depois cortar.' },
      ],
    },
    {
      kind: 'choice',
      id: 'q1',
      question: 'Você roda `SELECT nome FROM clientes LIMIT 3;` (sem ORDER BY). Quais 3 clientes vêm?',
      options: [
        { text: 'Não é garantido: sem ORDER BY o banco pode devolver em qualquer ordem', correct: true, why: 'Isso. Hoje pode vir Ana, Bruno e Carla, mas nada garante. Em relatórios, sempre ordene.' },
        { text: 'Sempre os 3 primeiros em ordem alfabética', why: 'Ordem alfabética só com ORDER BY nome.' },
        { text: 'Sempre os 3 mais recentes', why: 'O banco não ordena por data sozinho.' },
      ],
    },
    {
      kind: 'sql',
      id: 's1',
      prompt: 'Quadro da parede: **nome** e **preco** dos **3 produtos mais caros**, do mais caro para o mais barato.',
      solution: 'SELECT nome, preco FROM produtos ORDER BY preco DESC LIMIT 3;',
      ordered: true,
      hints: ['Mais caro primeiro = DESC.', 'ORDER BY preco DESC LIMIT 3'],
    },
    {
      kind: 'sql',
      id: 's2',
      prompt: 'Quais **categorias** existem? Mostre cada categoria **uma vez só**, em ordem alfabética.',
      solution: 'SELECT DISTINCT categoria FROM produtos ORDER BY categoria;',
      ordered: true,
      hints: ['DISTINCT logo depois do SELECT.', 'SELECT DISTINCT categoria FROM produtos ORDER BY categoria'],
    },
    {
      kind: 'recap',
      id: 'r',
      points: [
        'Ordem das cláusulas: `SELECT → FROM → WHERE → ORDER BY → LIMIT/OFFSET`.',
        'Sem `ORDER BY`, a ordem não é garantida.',
        '`DISTINCT` remove linhas repetidas do resultado.',
      ],
    },
  ],
};

const boss: Lesson = {
  id: 'sql-w1-boss',
  title: 'Chefe: A Inspeção',
  subtitle: 'Tudo do Mundo 1, sem dicas de conceito',
  objectives: ['Aplicar SELECT, WHERE, operadores, LIKE, NULL, ORDER BY e LIMIT juntos'],
  sources: [DOC.select, DOC.expr, DOC.nulls],
  steps: [
    { kind: 'intro', id: 'i', fox: 'A inspeção sanitária chegou e quer relatórios AGORA! Você já sabe tudo que precisa. Eu confio em você! 💪' },
    {
      kind: 'sql',
      id: 's1',
      prompt: 'Relatório 1: **nome** e **estoque** dos produtos com estoque **abaixo de 30**, do **menor** estoque para o maior.',
      solution: 'SELECT nome, estoque FROM produtos WHERE estoque < 30 ORDER BY estoque;',
      ordered: false,
      hints: ['Filtre com WHERE estoque < 30.', 'Ordene com ORDER BY estoque.'],
    },
    {
      kind: 'sql',
      id: 's2',
      prompt: 'Relatório 2: **id**, **data** e **status** dos pedidos que **não** foram entregues (pendentes ou cancelados).',
      solution: "SELECT id, data, status FROM pedidos WHERE status <> 'entregue';",
      hints: ["Pode usar <> 'entregue' ou IN ('pendente', 'cancelado')."],
    },
    {
      kind: 'mistake',
      id: 'm1',
      prompt: 'O inspetor quer clientes de Recife sem email. Essa consulta trouxe gente de outras cidades. Por quê?',
      wrongCode: "SELECT nome FROM clientes\nWHERE email IS NULL OR cidade = 'Recife';",
      options: [
        { text: 'Deveria ser AND: as duas condições precisam valer juntas', correct: true, why: 'Exato. OR traz quem não tem email (de qualquer cidade) e também todo mundo de Recife.' },
        { text: 'IS NULL deveria ser = NULL', why: 'Ao contrário! = NULL nunca funciona. IS NULL está certo.' },
        { text: 'Faltaram parênteses', why: 'Com uma única ligação entre as condições, parênteses não mudam nada. O problema é OR no lugar de AND.' },
      ],
    },
    {
      kind: 'sql',
      id: 's3',
      prompt: 'Relatório 3: **nome** e **idade** do cliente **mais velho** (só 1 linha).',
      solution: 'SELECT nome, idade FROM clientes ORDER BY idade DESC LIMIT 1;',
      ordered: true,
      hints: ['Ordene pela idade do maior para o menor e pegue só a primeira linha.'],
    },
    {
      kind: 'sql',
      id: 's4',
      prompt: 'Relatório final: **nome** e **preco** das **bebidas** com "Ch" no começo do nome **ou** que custam **menos de 7**, ordenadas pelo **preço**.',
      solution: "SELECT nome, preco FROM produtos WHERE categoria = 'Bebida' AND (nome LIKE 'Ch%' OR preco < 7) ORDER BY preco;",
      ordered: true,
      hints: ['A categoria precisa valer sempre; o "ou" fica entre parênteses.', "WHERE categoria = 'Bebida' AND (nome LIKE 'Ch%' OR preco < 7)"],
    },
    {
      kind: 'recap',
      id: 'r',
      points: ['Você venceu o Mundo 1! 🏆', 'Próximo mundo: contar, somar e agrupar (COUNT, SUM, GROUP BY, HAVING).'],
    },
  ],
};

export const WORLD1: World = {
  id: 'sql-w1',
  title: 'Mundo 1 · Café da Raposa',
  description: 'Consultas em uma tabela: SELECT, WHERE, LIKE, NULL, ORDER BY',
  levels: [
    { id: 'l1', number: 1, title: l1.title, lesson: l1 },
    { id: 'l2', number: 2, title: l2.title, lesson: l2 },
    { id: 'l3', number: 3, title: l3.title, lesson: l3 },
    { id: 'l4', number: 4, title: l4.title, lesson: l4 },
    { id: 'l5', number: 5, title: l5.title, lesson: l5 },
    { id: 'l6', number: 6, title: l6.title, lesson: l6 },
    { id: 'l7', number: 7, title: l7.title, lesson: l7 },
    { id: 'boss', number: 8, title: boss.title, boss: true, lesson: boss },
    { id: 'l9', number: 9, title: 'Contando Xícaras (COUNT, SUM, AVG)' },
    { id: 'l10', number: 10, title: 'Separando por Grupos (GROUP BY)' },
    { id: 'l11', number: 11, title: 'Filtro de Grupos (HAVING)' },
    { id: 'l12', number: 12, title: 'Chefe: Fechamento do Mês', boss: true },
  ],
};

export function findLesson(lessonId: string): Lesson | undefined {
  return WORLD1.levels.find((l) => l.lesson?.id === lessonId)?.lesson;
}
