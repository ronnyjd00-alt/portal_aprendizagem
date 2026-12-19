import type { Activity, PhaseDef, SqlData, TrackDef } from '../types';
import { choice } from './h';
import { sqlCases } from './sqlCases';

const SQLITE = 'https://www.sqlite.org/lang_select.html';
const SCHEMA = 'CREATE TABLE clientes (id INTEGER, nome TEXT, cidade TEXT);\nCREATE TABLE pedidos (id INTEGER, cliente_id INTEGER, valor REAL, status TEXT);';
const MAIN: SqlData = {
  clientes: [[1, 'Ana', 'Recife'], [2, 'Bruno', 'Natal'], [3, 'Carla', null], [4, 'Davi', 'Recife'], [5, 'Eva', 'Natal']],
  pedidos: [[1, 1, 100, 'pago'], [2, 1, 50, 'pago'], [3, 2, 80, 'cancelado'], [4, 2, null, 'pago'], [5, 4, 200, 'pago'], [6, 4, 60, 'pago']],
};
const HIDDEN: SqlData = {
  clientes: [[1, 'Lia', 'Olinda'], [2, 'Max', null], [3, 'Noa', 'Olinda'], [4, 'Rui', 'Recife']],
  pedidos: [[1, 1, 60, 'pago'], [2, 1, 61, 'pago'], [3, 3, 500, 'cancelado'], [4, 3, 10, 'pago'], [5, 3, null, 'pago'], [6, 2, 120, 'pago'], [7, 2, 30, 'pago']],
};
const EXTRA: SqlData = {
  clientes: [[1, 'Zé', 'Natal'], [2, 'Ivo', null], [3, 'Joy', 'Natal']],
  pedidos: [[1, 2, 100, 'pago'], [2, 2, null, 'cancelado'], [3, 1, 59.99, 'pago'], [4, 1, 60.01, 'pago']],
};
const LIB_SCHEMA = 'CREATE TABLE leitores (id INTEGER, nome TEXT);\nCREATE TABLE emprestimos (id INTEGER, leitor_id INTEGER, dias_atraso INTEGER);';
const LIB_MAIN: SqlData = { leitores: [[1, 'Iara'], [2, 'Caio'], [3, 'Duda'], [4, 'Beto']], emprestimos: [[1, 1, 3], [2, 1, 0], [3, 1, 7], [4, 2, null], [5, 2, 2], [6, 4, 0], [7, 2, null]] };
const LIB_HIDDEN: SqlData = { leitores: [[1, 'Ana'], [2, 'Zeca'], [3, 'Lu']], emprestimos: [[1, 2, 1], [2, 2, 1], [3, 3, null], [4, 3, 0], [5, 1, 5]] };
const LIB_EXTRA: SqlData = { leitores: [[1, 'Mel'], [2, 'Teo']], emprestimos: [[1, 1, 0], [2, 1, null]] };

type S = Extract<Activity, { kind: 'sql' }>;
const q = (id: string, concept: string, prompt: string, solution: string, o: { hints?: string[]; wrong?: S['wrong']; ordered?: boolean; why?: string; lib?: boolean } = {}): S => ({
  kind: 'sql', id, concept, prompt, solution, ordered: o.ordered, hints: o.hints, wrong: o.wrong, why: o.why,
  schema: o.lib ? LIB_SCHEMA : SCHEMA, bases: o.lib ? { main: LIB_MAIN, hidden: LIB_HIDDEN, extra: LIB_EXTRA } : { main: MAIN, hidden: HIDDEN, extra: EXTRA },
});

const phases: PhaseDef[] = [
  {
    id: 'sq-1', title: 'SELECT e WHERE: escolher linhas', goal: 'Filtrar linhas com duas condições e entender que o limite exato não entra num ">".', minutes: 10,
    lesson: ['SELECT escolhe colunas; WHERE escolhe linhas. Cada condição vira verdadeiro ou falso para cada linha, e só as verdadeiras ficam.', 'AND exige as duas condições ao mesmo tempo. Um valor exatamente igual ao limite NÃO é maior que o limite: use >= quando ele deve entrar.', 'Se o valor é NULL (desconhecido), a comparação não dá verdadeiro, e a linha sai do resultado.'],
    activities: [
      choice('sq-1-a', 'sql.where', 'Antes de escrever: quais pedidos da tabela cumprem status = \'pago\' E valor > 60?', [['Os pedidos 1 e 5', 'O pedido 6 vale exatamente 60 (não é maior que 60) e o 4 tem valor NULL.', true], ['Os pedidos 1, 5 e 6', 'O 6 vale 60: "maior que 60" não inclui o 60.'], ['Os pedidos 1, 3 e 5', 'O 3 está cancelado, e o AND exige o status pago.']]),
      q('sq-1-b', 'sql.where', 'Escreva uma consulta que mostre id e valor dos pedidos pagos com valor maior que 60.', 'SELECT id, valor FROM pedidos WHERE status = \'pago\' AND valor > 60', {
        hints: ['Você precisa de duas condições ligadas por AND.', 'O status é texto: vai entre aspas simples.'],
        wrong: [{ sql: 'SELECT id, valor FROM pedidos WHERE valor > 60', why: 'Faltou o filtro de status: pedidos cancelados também passam.' }, { sql: 'SELECT id, valor FROM pedidos WHERE status = \'pago\' AND valor >= 60', why: 'Com >= o pedido de exatamente 60 entra, mas o enunciado pede maior que 60.' }],
      }),
      q('sq-1-c', 'sql.where', 'Agora outro pedido do mesmo tipo: mostre o id dos pedidos cancelados OU de valor menor que 55.', 'SELECT id FROM pedidos WHERE status = \'cancelado\' OR valor < 55', { hints: ['OU entre condições é OR.'], wrong: [{ sql: 'SELECT id FROM pedidos WHERE status = \'cancelado\' AND valor < 55', why: 'AND exige as duas condições; o enunciado pede uma OU outra.' }] }),
    ],
  },
  {
    id: 'sq-2', title: 'NULL: o valor desconhecido', goal: 'Procurar valores ausentes com IS NULL e saber por que "= NULL" não funciona.', minutes: 8,
    lesson: ['NULL não é zero nem texto vazio: é "não sei". Comparar qualquer coisa com NULL (inclusive NULL = NULL) não dá verdadeiro.', 'Por isso WHERE cidade = NULL nunca devolve linha. Use IS NULL (ou IS NOT NULL).'],
    activities: [
      choice('sq-2-a', 'sql.null', 'Prevendo: WHERE cidade = NULL devolve quantas linhas na tabela clientes?', [['Zero linhas', 'A comparação com NULL nunca é verdadeira, nem para a linha cuja cidade é NULL.', true], ['Uma linha (a da Carla)', 'Esse seria o resultado de IS NULL; "= NULL" não casa com nada.'], ['Todas as linhas', 'Nenhuma comparação com NULL é verdadeira.']]),
      q('sq-2-b', 'sql.null', 'Liste o nome dos clientes que não têm cidade cadastrada.', 'SELECT nome FROM clientes WHERE cidade IS NULL', { hints: ['O operador para NULL não é o sinal de igual.'], wrong: [{ sql: 'SELECT nome FROM clientes WHERE cidade = NULL', why: '= NULL nunca é verdadeiro: o resultado fica vazio. Troque por IS NULL.' }, { sql: 'SELECT nome FROM clientes WHERE cidade = \'\'', why: 'Texto vazio não é NULL: aqui a cidade está ausente, não vazia.' }] }),
      q('sq-2-c', 'sql.null', 'Outro caso: liste o id dos pedidos pagos que TÊM valor informado.', 'SELECT id FROM pedidos WHERE status = \'pago\' AND valor IS NOT NULL', { hints: ['O contrário de IS NULL.'] }),
    ],
  },
  {
    id: 'sq-3', title: 'COUNT(*) × COUNT(coluna)', goal: 'Contar linhas e contar valores informados, sabendo a diferença.', minutes: 8,
    lesson: ['COUNT(*) conta linhas. COUNT(coluna) conta só as linhas em que a coluna NÃO é NULL.', 'Quando há NULL, os dois números diferem, e a diferença é justamente o que está faltando.'],
    activities: [
      choice('sq-3-a', 'sql.count', 'A tabela pedidos tem 6 linhas e 1 valor NULL. Quanto dá SELECT COUNT(valor) FROM pedidos?', [['5', 'COUNT(valor) ignora o NULL.', true], ['6', 'Esse é o COUNT(*): ele conta a linha mesmo com NULL.'], ['1', '1 é quantos NULL existem, não quantos valores.']]),
      q('sq-3-b', 'sql.count', 'Mostre, em uma só consulta, quantos pedidos existem e, ao lado, quantos têm valor informado.', 'SELECT COUNT(*), COUNT(valor) FROM pedidos', { hints: ['Dois COUNT, separados por vírgula.'], wrong: [{ sql: 'SELECT COUNT(valor), COUNT(valor) FROM pedidos', why: 'Os dois contam valores informados; o primeiro deveria contar todas as linhas (COUNT(*)).' }] }),
      q('sq-3-c', 'sql.count', 'Outro caso: quantos clientes têm cidade cadastrada?', 'SELECT COUNT(cidade) FROM clientes', { wrong: [{ sql: 'SELECT COUNT(*) FROM clientes', why: 'COUNT(*) conta também quem não tem cidade (NULL).' }] }),
    ],
  },
  {
    id: 'sq-4', title: 'GROUP BY e HAVING', goal: 'Agrupar linhas, somar por grupo e filtrar grupos.', minutes: 12,
    lesson: ['GROUP BY junta as linhas com o mesmo valor e calcula uma linha por grupo (SUM, COUNT, AVG).', 'WHERE filtra linhas ANTES de agrupar; HAVING filtra grupos DEPOIS. Condição sobre SUM(...) só pode ficar no HAVING.'],
    activities: [
      choice('sq-4-a', 'sql.groupby', 'Você quer só os clientes cujo total pago passa de 150. Onde fica a condição?', [['No HAVING, depois do GROUP BY', 'O total só existe depois de agrupar; é o HAVING que filtra grupos.', true], ['No WHERE', 'WHERE roda antes de agrupar: o total ainda não existe.'], ['No ORDER BY', 'ORDER BY ordena, não filtra.']]),
      q('sq-4-b', 'sql.groupby', 'Mostre cliente_id e o total (SUM do valor) dos pedidos pagos de cada cliente.', 'SELECT cliente_id, SUM(valor) FROM pedidos WHERE status = \'pago\' GROUP BY cliente_id', { hints: ['O filtro de status é por linha: vem antes do GROUP BY.'], wrong: [{ sql: 'SELECT cliente_id, SUM(valor) FROM pedidos GROUP BY cliente_id', why: 'Sem o filtro, pedidos cancelados entram na soma.' }] }),
      q('sq-4-c', 'sql.groupby', 'Agora só os clientes cujo total pago é MAIOR que 150: mostre cliente_id e o total.', 'SELECT cliente_id, SUM(valor) FROM pedidos WHERE status = \'pago\' GROUP BY cliente_id HAVING SUM(valor) > 150', { hints: ['Condição sobre a soma vai no HAVING.'], wrong: [{ sql: 'SELECT cliente_id, SUM(valor) FROM pedidos WHERE status = \'pago\' AND SUM(valor) > 150 GROUP BY cliente_id', why: 'SUM não pode ficar no WHERE: o total só existe depois de agrupar. Use HAVING.' }] }),
    ],
  },
  {
    id: 'sq-5', title: 'INNER × LEFT JOIN', goal: 'Juntar tabelas e escolher entre manter só quem casa ou manter todos da esquerda.', minutes: 12,
    lesson: ['JOIN liga linhas de duas tabelas por uma chave (ON clientes.id = pedidos.cliente_id).', 'INNER JOIN mantém só as linhas que casam nos dois lados: quem não tem pedido some. LEFT JOIN mantém todas as linhas da tabela da esquerda; sem par, as colunas da direita ficam NULL.', 'Atenção: um cliente com 3 pedidos aparece em 3 linhas depois do JOIN. Contar linhas depois de juntar não conta clientes.'],
    activities: [
      choice('sq-5-a', 'sql.join', 'Cliente Eva não tem pedidos. Com INNER JOIN entre clientes e pedidos, o que acontece com ela?', [['Ela some do resultado', 'INNER JOIN só mantém quem tem par nos dois lados.', true], ['Aparece com valor NULL', 'Isso é o comportamento do LEFT JOIN.'], ['Dá erro', 'Não é erro: é só uma linha sem par.']]),
      q('sq-5-b', 'sql.join', 'Liste o nome de cada cliente e o valor de cada pedido dele (só quem tem pedido).', 'SELECT c.nome, p.valor FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id', { hints: ['A chave liga pedidos.cliente_id a clientes.id.'], wrong: [{ sql: 'SELECT c.nome, p.valor FROM clientes c, pedidos p', why: 'Sem ON, cada cliente é combinado com todos os pedidos (produto cartesiano).' }] }),
      q('sq-5-c', 'sql.join', 'Agora liste TODOS os clientes com a quantidade de pedidos de cada um (0 para quem não tem).', 'SELECT c.nome, COUNT(p.id) FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.id, c.nome', { hints: ['LEFT JOIN mantém quem não tem pedido.', 'Conte uma coluna da tabela da direita: COUNT(*) contaria a linha sem par como 1.'], wrong: [{ sql: 'SELECT c.nome, COUNT(*) FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.id, c.nome', why: 'COUNT(*) conta a linha sem par como 1; quem não tem pedido deveria ter 0. Conte uma coluna de pedidos, como COUNT(p.id).' }, { sql: 'SELECT c.nome, COUNT(p.id) FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.id, c.nome', why: 'INNER JOIN tira os clientes sem pedido; o enunciado pede todos.' }] }),
    ],
  },
  {
    id: 'sq-6', title: 'Filtro no ON × no WHERE', goal: 'Perceber que filtrar a tabela da direita no WHERE desfaz o LEFT JOIN, e evitar duplicar linhas.', minutes: 12,
    requires: ['sq-5'],
    lesson: ['Num LEFT JOIN, uma condição da tabela da direita no WHERE remove as linhas sem par (NULL não passa no teste), e o LEFT JOIN vira um INNER na prática.', 'Para filtrar a tabela da direita SEM perder a esquerda, ponha a condição no ON.', 'Contar depois de um JOIN conta linhas combinadas; para contar entidades distintas use COUNT(DISTINCT coluna).'],
    activities: [
      choice('sq-6-a', 'sql.onwhere', 'LEFT JOIN clientes → pedidos com WHERE p.status = \'pago\'. O que acontece com quem não tem pedido pago?', [['Some do resultado', 'O WHERE testa p.status, que é NULL para quem não tem par: NULL não passa, a linha sai.', true], ['Continua, com NULL', 'Continuaria se o filtro estivesse no ON.'], ['Continua com 0', 'O zero só aparece se você mandar (COALESCE ou COUNT).']]),
      q('sq-6-b', 'sql.onwhere', 'Mostre todos os clientes e o total dos pedidos pagos de cada um (0 para quem não tem pedido pago).', 'SELECT c.nome, COALESCE(SUM(p.valor), 0) FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = \'pago\' GROUP BY c.id, c.nome', { hints: ['O filtro do status vai no ON.', 'SUM de nada dá NULL; COALESCE(x, 0) troca por 0.'], wrong: [{ sql: 'SELECT c.nome, COALESCE(SUM(p.valor), 0) FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.status = \'pago\' GROUP BY c.id, c.nome', why: 'O filtro no WHERE tira os clientes sem pedido pago. Mova a condição para o ON.' }] }),
      q('sq-6-c', 'sql.onwhere', 'Quantos clientes DIFERENTES têm pelo menos um pedido pago?', 'SELECT COUNT(DISTINCT c.id) FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id WHERE p.status = \'pago\'', { hints: ['O mesmo cliente aparece em várias linhas depois do JOIN.'], wrong: [{ sql: 'SELECT COUNT(*) FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id WHERE p.status = \'pago\'', why: 'COUNT(*) conta pedidos (linhas do JOIN), não clientes: quem tem 2 pedidos entra duas vezes. Use COUNT(DISTINCT c.id).' }] }),
    ],
  },
  {
    id: 'sq-7', title: 'Subconsulta e CTE (introdução)', goal: 'Usar uma consulta dentro de outra para comparar com a média e nomear etapas.', minutes: 12,
    requires: ['sq-4'],
    lesson: ['Uma subconsulta é um SELECT entre parênteses usado como valor: WHERE valor > (SELECT AVG(valor) FROM pedidos).', 'WITH (CTE) dá nome a uma etapa e deixa a consulta legível: WITH totais AS (...) SELECT ... FROM totais.', 'AVG ignora NULL: a média é calculada só sobre os valores informados.'],
    activities: [
      choice('sq-7-a', 'sql.subquery', 'Por que não dá para escrever WHERE valor > AVG(valor) direto?', [['AVG precisa de um agrupamento ou de uma subconsulta: no WHERE ele não é calculado por linha', 'A média é um valor da tabela toda; traga-a de uma subconsulta.', true], ['Porque AVG só funciona com texto', 'AVG trabalha com números.'], ['Porque WHERE não aceita números', 'WHERE aceita números; o problema é a função de agregação.']]),
      q('sq-7-b', 'sql.subquery', 'Liste o id dos pedidos com valor acima da média de todos os valores.', 'SELECT id FROM pedidos WHERE valor > (SELECT AVG(valor) FROM pedidos)', { hints: ['A média vem de um SELECT entre parênteses.'], wrong: [{ sql: 'SELECT id FROM pedidos WHERE valor > AVG(valor)', why: 'AVG não pode ficar direto no WHERE. Calcule a média numa subconsulta.' }] }),
      q('sq-7-c', 'sql.subquery', 'Com uma CTE: calcule o total pago por cliente e mostre os cliente_id cujo total passa de 100.', 'WITH totais AS (SELECT cliente_id, SUM(valor) AS total FROM pedidos WHERE status = \'pago\' GROUP BY cliente_id) SELECT cliente_id FROM totais WHERE total > 100', { hints: ['Primeiro a etapa (WITH nome AS (...)), depois o SELECT sobre ela.'] }),
    ],
  },
  {
    id: 'sq-8', title: 'Desafio final: biblioteca', goal: 'Aplicar LEFT JOIN, filtro no ON, NULL, agrupamento e ordem num assunto novo.', minutes: 15, assessment: true,
    requires: ['sq-6', 'sq-7'],
    lesson: ['Outro assunto, as mesmas ideias. Tabelas: leitores(id, nome) e emprestimos(id, leitor_id, dias_atraso). dias_atraso NULL = empréstimo ainda não vencido; 0 = devolvido no prazo; maior que 0 = atrasado.', 'Sem dicas de sintaxe: use o que você praticou.'],
    activities: [
      q('sq-8-a', 'sql.final', 'Liste cada leitor e quantos empréstimos ATRASADOS (dias_atraso maior que 0) ele tem, com 0 para quem não tem nenhum. Ordene por mais atrasos primeiro e, em empate, pelo nome.',
        'SELECT l.nome, COUNT(e.id) FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id = l.id AND e.dias_atraso > 0 GROUP BY l.id, l.nome ORDER BY COUNT(e.id) DESC, l.nome',
        { lib: true, ordered: true, hints: ['O leitor sem atraso precisa continuar na lista.'], wrong: [{ sql: 'SELECT l.nome, COUNT(e.id) FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id = l.id WHERE e.dias_atraso > 0 GROUP BY l.id, l.nome ORDER BY COUNT(e.id) DESC, l.nome', why: 'O filtro no WHERE tirou os leitores sem atraso. Ponha a condição no ON.' }, { sql: 'SELECT l.nome, COUNT(*) FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id = l.id AND e.dias_atraso > 0 GROUP BY l.id, l.nome ORDER BY COUNT(*) DESC, l.nome', why: 'COUNT(*) conta a linha sem par como 1: quem não tem atraso apareceria com 1. Conte e.id.' }] }),
      q('sq-8-b', 'sql.final', 'Quantos leitores têm pelo menos um empréstimo ainda não vencido (dias_atraso NULL)?', 'SELECT COUNT(DISTINCT leitor_id) FROM emprestimos WHERE dias_atraso IS NULL', { lib: true, wrong: [{ sql: 'SELECT COUNT(*) FROM emprestimos WHERE dias_atraso IS NULL', why: 'Isso conta empréstimos, não leitores: um leitor com dois empréstimos abertos contaria duas vezes.' }, { sql: 'SELECT COUNT(DISTINCT leitor_id) FROM emprestimos WHERE dias_atraso = NULL', why: '= NULL nunca é verdadeiro. Use IS NULL.' }] }),
      choice('sq-8-c', 'sql.final', 'Um colega diz: "meu COUNT(*) deu 4 leitores com atraso, mas só 2 leitores têm atraso". Qual a causa mais provável?', [['COUNT(*) após o JOIN conta empréstimos (linhas), não leitores distintos', 'Quem tem 2 empréstimos atrasados aparece em 2 linhas. Use COUNT(DISTINCT leitor_id).', true], ['O banco está com erro', 'Não: a consulta é que conta outra coisa.'], ['COUNT ignora NULL e por isso subestima', 'Aqui o problema é contar a mais, não a menos.']]),
    ],
  },
];

export const sqlPath: TrackDef = {
  id: 'sql', title: 'SQL', instructionLang: 'pt',
  description: 'Consultar dados com SQL: do SELECT aos JOINs, passando por NULL, agrupamentos e subconsultas.',
  objectives: ['Filtrar linhas com WHERE', 'Tratar NULL', 'Agrupar com GROUP BY e HAVING', 'Juntar tabelas com INNER e LEFT JOIN', 'Usar subconsultas e CTE'],
  estimateNote: 'Tempos são estimativas para quem está começando.',
  engine: { kind: 'sql.js', simulated: false, note: 'SQL roda de verdade no navegador (SQLite via sql.js). Pode haver diferenças de sintaxe em relação a PostgreSQL e outros bancos.' },
  sources: [
    { title: 'SQLite: SELECT', url: SQLITE },
    { title: 'SQLite: funções de agregação', url: 'https://www.sqlite.org/lang_aggfunc.html' },
    { title: 'SQLite: WITH (CTE)', url: 'https://www.sqlite.org/lang_with.html' },
    { title: 'PostgreSQL: consultas de tabelas (JOIN)', url: 'https://www.postgresql.org/docs/current/queries-table-expressions.html' },
  ],
  route: '/trilha/sql/mapa',
  worlds: [{ id: 'sql-w3', title: 'Caminho curto · Consultas na prática', description: 'Do filtro ao desafio final e a dois casos de investigação, com tabelas visíveis e dados diferentes na correção.', phases: [...phases, ...sqlCases] }],
};
