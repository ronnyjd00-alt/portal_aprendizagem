import type { Activity, PhaseDef, SqlData, Table } from '../types';
import { choice } from './h';

type S = Extract<Activity, { kind: 'sql' }>;
const tablesOf = (schema: string, data: SqlData): Table[] => {
  const cols: Record<string, string[]> = {};
  for (const m of schema.matchAll(/CREATE TABLE (\w+)\s*\(([^)]*)\)/gi)) cols[m[1]] = m[2].split(',').map((c) => c.trim().split(/\s+/)[0]);
  return Object.entries(data).map(([name, rows]) => ({ name, columns: cols[name] ?? [], rows }));
};

/* ---------- Caso 1: a liga (equipes inscritas que ainda não jogaram uma partida válida) ---------- */
const LEAGUE = 'CREATE TABLE equipes (id INTEGER, nome TEXT);\nCREATE TABLE inscricoes (id INTEGER, equipe_id INTEGER, temporada INTEGER);\nCREATE TABLE partidas (id INTEGER, mandante_id INTEGER, visitante_id INTEGER, data TEXT, tipo TEXT, status TEXT);';
const L_MAIN: SqlData = {
  equipes: [[1, 'Leões'], [2, 'Falcões'], [3, 'Tubarões'], [4, 'Falcões'], [5, 'Águias'], [6, 'Lobos'], [7, 'Corujas']],
  inscricoes: [[1, 1, 2026], [2, 2, 2026], [3, 3, 2026], [4, 4, 2026], [5, 5, 2026], [6, 5, 2026], [7, 6, 2025], [8, 7, 2026]],
  partidas: [[1, 1, 2, '2026-03-10', 'oficial', 'realizada'], [2, 3, 1, '2026-03-20', 'amistoso', 'realizada'], [3, 3, 2, '2026-04-02', 'oficial', 'cancelada'], [4, 4, 1, '2026-02-28', 'oficial', 'realizada'], [5, 5, 6, '2026-06-01', 'oficial', 'realizada'], [6, 5, 3, null, 'oficial', 'realizada']],
};
const L_HIDDEN: SqlData = {
  equipes: [[1, 'Ana FC'], [2, 'Bia FC'], [3, 'Ana FC'], [4, 'Cid'], [5, 'Dom'], [6, 'Eva'], [7, 'Ana FC']],
  inscricoes: [[1, 1, 2026], [2, 2, 2026], [3, 2, 2026], [4, 3, 2026], [5, 4, 2026], [6, 5, 2025], [7, 6, 2026], [8, 7, 2026]],
  partidas: [[1, 1, 2, '2026-03-01', 'oficial', 'realizada'], [2, 4, 2, '2026-05-31', 'oficial', 'realizada'], [3, 5, 1, '2026-04-04', 'oficial', 'realizada'], [4, 6, 5, '2026-05-31', 'amistoso', 'realizada']],
};
// base sem nenhuma equipe a listar: qualquer linha devolvida está errada
const L_EXTRA: SqlData = {
  equipes: [[1, 'Zé'], [2, 'Zé'], [3, 'Ivo']],
  inscricoes: [[1, 1, 2026], [2, 2, 2026], [3, 3, 2026]],
  partidas: [[1, 1, 2, '2026-04-10', 'oficial', 'realizada'], [2, 3, 1, '2026-04-11', 'oficial', 'cancelada'], [3, 3, 2, '2026-04-12', 'oficial', 'realizada'], [4, 2, 3, '2026-04-13', null, null]],
};
const WIN = "p.data BETWEEN '2026-03-01' AND '2026-05-31'";
const LEAGUE_SOLUTION = `SELECT e.id, e.nome FROM equipes e WHERE e.id IN (SELECT equipe_id FROM inscricoes WHERE temporada = 2026) AND NOT EXISTS (SELECT 1 FROM partidas p WHERE (p.mandante_id = e.id OR p.visitante_id = e.id) AND p.tipo = 'oficial' AND p.status = 'realizada' AND ${WIN})`;
const ON = `(p.mandante_id = e.id OR p.visitante_id = e.id) AND p.tipo = 'oficial' AND p.status = 'realizada' AND ${WIN}`;

const league: S = {
  kind: 'sql', id: 'sq-9-b', concept: 'sql.anti', schema: LEAGUE, bases: { main: L_MAIN, hidden: L_HIDDEN, extra: L_EXTRA }, solution: LEAGUE_SOLUTION,
  skill: 'Você manteve no resultado as equipes sem nenhuma partida válida, deixando as regras da partida dentro do NOT EXISTS (ou do ON), e não no WHERE.', review: 'Rever: filtro no ON × no WHERE e NULL num LEFT JOIN.',
  prompt: 'Liste o id e o nome das equipes inscritas na temporada 2026 que ainda NÃO jogaram uma partida válida no período. Válida = tipo "oficial", status "realizada" e data de 2026-03-01 a 2026-05-31 (as duas datas contam). A equipe pode ter jogado como mandante ou como visitante. Cada equipe aparece uma vez, mesmo se tiver duas inscrições.',
  hints: ['Primeiro defina, em palavras, o que é "jogou uma partida válida". Só depois pense em como procurar quem NÃO tem uma.', 'Duas formas corretas: NOT EXISTS com uma subconsulta, ou LEFT JOIN com as regras da partida no ON e depois "sem par" no WHERE.', 'Atenção a quem aparece duas vezes na tabela de inscrições: o resultado não pode repetir a equipe.'],
  wrong: [
    { sql: `SELECT DISTINCT e.id, e.nome FROM equipes e JOIN inscricoes i ON i.equipe_id = e.id AND i.temporada = 2026 LEFT JOIN partidas p ON (p.mandante_id = e.id OR p.visitante_id = e.id) WHERE p.id IS NULL`, why: 'Qualquer partida contou como jogo: amistosos, canceladas e fora do período também. As regras de partida válida precisam estar no ON do LEFT JOIN.' },
    { sql: `SELECT DISTINCT e.id, e.nome FROM equipes e JOIN inscricoes i ON i.equipe_id = e.id AND i.temporada = 2026 LEFT JOIN partidas p ON (p.mandante_id = e.id OR p.visitante_id = e.id) WHERE p.status <> 'realizada'`, why: 'A condição no WHERE testa p.status, que é NULL para quem não tem partida nenhuma, e NULL não passa no teste: essas equipes somem do resultado.' },
    { sql: `SELECT e.id, e.nome FROM equipes e LEFT JOIN partidas p ON ${ON} GROUP BY e.id, e.nome HAVING COUNT(*) = 0`, why: 'COUNT(*) conta a linha sem par como 1, então nunca dá 0. Para contar partidas, conte uma coluna da tabela partidas (COUNT(p.id)).' },
    { sql: `SELECT e.id, e.nome FROM equipes e WHERE e.id IN (SELECT equipe_id FROM inscricoes WHERE temporada = 2026) AND NOT EXISTS (SELECT 1 FROM partidas p WHERE p.mandante_id = e.id AND p.tipo = 'oficial' AND p.status = 'realizada' AND ${WIN})`, why: 'A equipe também joga como visitante. Quem só jogou fora de casa foi tratado como se não tivesse jogado.' },
  ],
};
const MAIN_TABLES = tablesOf(LEAGUE, L_MAIN);
const predict = choice('sq-9-a', 'sql.anti', 'Antes de escrever: se você ligar as equipes inscritas às partidas com INNER JOIN (por mandante ou visitante), qual inscrita some do resultado?', [
  ['Corujas: nunca aparece em nenhuma partida', 'Certo: INNER JOIN só mantém quem tem par. Mas atenção: Tubarões, Falcões (id 4) e Águias continuam aparecendo, e elas só têm partidas inválidas. Por isso o INNER JOIN não responde a pergunta.', true],
  ['Tubarões: só jogou amistoso e partida cancelada', 'Para o JOIN, uma partida é uma partida: Tubarões aparece, mesmo sem nenhuma partida válida.'],
  ['Nenhuma: toda equipe tem partidas', 'A Corujas está inscrita e não aparece em nenhuma partida: ela some.'],
]);
(predict as { table?: Table[] }).table = MAIN_TABLES;
const debug = choice('sq-9-c', 'sql.anti', 'Um colega escreveu a consulta abaixo e a equipe Corujas (sem nenhuma partida) não apareceu. Qual é a causa?', [
  ['p.status é NULL quando não há partida, e NULL <> \'realizada\' não é verdadeiro: o WHERE derruba a linha', 'É isso. Num LEFT JOIN, a condição sobre a tabela da direita no WHERE desfaz o "manter quem não tem par".', true],
  ['LEFT JOIN não funciona com OR', 'O OR funciona; o problema é onde a condição foi colocada.'],
  ['<> não existe em SQL', 'Existe: o problema é o NULL.'],
], { code: "SELECT e.id, e.nome FROM equipes e\nLEFT JOIN partidas p ON p.mandante_id = e.id OR p.visitante_id = e.id\nWHERE p.status <> 'realizada';" });

/* ---------- Caso 2 (transferência): locadora de bicicletas ---------- */
const RENT = 'CREATE TABLE clientes (id INTEGER, nome TEXT);\nCREATE TABLE alugueis (id INTEGER, cliente_id INTEGER, vence_em TEXT, devolvido_em TEXT, tipo TEXT);';
const R_MAIN: SqlData = {
  clientes: [[1, 'Iara'], [2, 'Caio'], [3, 'Iara'], [4, 'Beto'], [5, 'Duda']],
  alugueis: [[1, 1, '2026-11-10', null, 'pago'], [2, 1, '2026-11-20', null, 'pago'], [3, 1, '2026-11-05', '2026-11-04', 'pago'], [4, 2, '2026-12-01', null, 'pago'], [5, 3, '2026-10-01', null, 'pago'], [6, 5, '2026-10-15', null, 'cortesia'], [7, 2, '2026-09-01', '2026-09-30', 'pago'], [8, 5, null, null, 'pago']],
};
const R_HIDDEN: SqlData = {
  clientes: [[1, 'Ana'], [2, 'Ana'], [3, 'Léo']],
  alugueis: [[1, 2, '2026-01-01', null, 'pago'], [2, 1, '2026-01-02', null, 'pago'], [3, 3, '2026-11-30', null, 'pago'], [4, 3, '2026-11-30', null, 'pago'], [5, 1, '2026-12-01', null, 'pago']],
};
const R_EXTRA: SqlData = { clientes: [[1, 'Zu'], [2, 'Ro']], alugueis: [[1, 1, '2026-12-01', null, 'pago'], [2, 2, '2026-01-01', '2026-01-02', 'pago'], [3, 2, '2026-01-01', null, 'cortesia']] };
const RENT_SOLUTION = "SELECT c.id, c.nome, COUNT(*) FROM clientes c JOIN alugueis a ON a.cliente_id = c.id WHERE a.devolvido_em IS NULL AND a.tipo = 'pago' AND a.vence_em < '2026-12-01' GROUP BY c.id, c.nome ORDER BY COUNT(*) DESC, c.id";
const rental: S = {
  kind: 'sql', id: 'sq-10-b', concept: 'sql.transfer', schema: RENT, bases: { main: R_MAIN, hidden: R_HIDDEN, extra: R_EXTRA }, solution: RENT_SOLUTION, ordered: true,
  skill: 'Você transferiu o raciocínio para outro negócio: filtrou em aberto e vencido com IS NULL e data, contou por id (não por nome) e desempatou a ordem.', review: 'Rever: IS NULL, COUNT por grupo com id e ORDER BY com desempate.',
  prompt: 'Outro negócio, outra regra. Uma locadora de bicicletas quer cobrar quem está com aluguel EM ABERTO e VENCIDO. Em aberto = ainda sem data de devolução. Vencido = vence_em antes de 2026-12-01 (o próprio dia 01 não conta como vencido). Aluguel "cortesia" nunca é cobrado. Mostre id, nome e quantos aluguéis vencidos o cliente tem, do maior para o menor número; em empate, pelo id do cliente. Só aparece quem tem pelo menos um.',
  hints: ['Aqui o resultado é o contrário do caso da liga: só aparece quem TEM aluguel vencido.', 'Dois clientes podem ter o mesmo nome. O que identifica o cliente?', 'Aluguéis sem data de vencimento (NULL) não podem ser considerados vencidos.'],
  wrong: [
    { sql: "SELECT c.id, c.nome, COUNT(*) FROM clientes c JOIN alugueis a ON a.cliente_id = c.id WHERE a.devolvido_em = NULL AND a.tipo = 'pago' AND a.vence_em < '2026-12-01' GROUP BY c.id, c.nome ORDER BY COUNT(*) DESC, c.id", why: '= NULL nunca é verdadeiro: use IS NULL para "ainda sem devolução".' },
    { sql: "SELECT MIN(c.id), c.nome, COUNT(*) FROM clientes c JOIN alugueis a ON a.cliente_id = c.id WHERE a.devolvido_em IS NULL AND a.tipo = 'pago' AND a.vence_em < '2026-12-01' GROUP BY c.nome ORDER BY COUNT(*) DESC, MIN(c.id)", why: 'Agrupar por nome junta clientes diferentes que têm o mesmo nome (duas "Iara"). Agrupe pelo id.' },
    { sql: "SELECT c.id, c.nome, COUNT(*) FROM clientes c JOIN alugueis a ON a.cliente_id = c.id WHERE a.devolvido_em IS NULL AND a.tipo = 'pago' AND a.vence_em <= '2026-12-01' GROUP BY c.id, c.nome ORDER BY COUNT(*) DESC, c.id", why: 'Com <= o aluguel que vence exatamente em 2026-12-01 entra, mas esse dia ainda não é vencido.' },
  ],
};
const rentPredict = choice('sq-10-a', 'sql.transfer', 'Na tabela, Beto e Duda aparecem no resultado esperado?', [
  ['Nenhum dos dois: Beto não tem aluguel; o único de Duda é cortesia (e outro sem vencimento)', 'Certo. Aqui "não ter aluguel vencido" faz a pessoa ficar de fora, e um JOIN comum já faz isso.', true],
  ['Beto aparece com contagem 0', 'O enunciado pede só quem tem pelo menos um aluguel vencido.'],
  ['Duda aparece, por ter um aluguel em aberto', 'O aluguel dela é cortesia e o outro não tem data de vencimento: nenhum conta.'],
]);
(rentPredict as { table?: Table[] }).table = tablesOf(RENT, R_MAIN);
const rentWhy = choice('sq-10-c', 'sql.transfer', 'Duas clientes se chamam "Iara", com ids 1 e 3. Se a consulta agrupar só por nome, o que acontece?', [
  ['As duas viram uma linha só, com a contagem somada', 'Isso mesmo: o nome não identifica a pessoa; a chave é o id.', true],
  ['O banco avisa que há nomes repetidos', 'O SQL não avisa: ele agrupa e devolve um número enganoso.'],
  ['Cada uma continua separada', 'Só continuariam separadas se o agrupamento usasse o id.'],
]);

export const sqlCases: PhaseDef[] = [
  {
    id: 'sq-9', title: 'Caso da liga: quem ainda não jogou?', goal: 'Investigar uma pergunta de "quem NÃO tem" com regras de negócio, sem perder quem não tem partida nenhuma.', minutes: 18,
    requires: ['sq-6'], recovery: ['sq-10'],
    lesson: ['A liga municipal precisa saber quais equipes inscritas em 2026 ainda não jogaram nenhuma partida válida entre 1º de março e 31 de maio. Antes de escrever SQL, escreva a regra em palavras: o que é "inscrita", o que é "partida válida", e como uma equipe pode ter jogado (como mandante ou visitante).', 'Tabelas: equipes(id, nome), inscricoes(id, equipe_id, temporada), partidas(id, mandante_id, visitante_id, data, tipo, status). Há equipes com o mesmo nome (o id é que as distingue), equipe inscrita duas vezes, partida sem data e equipe que nunca aparece em partida.', 'Use o botão Executar para consultar as tabelas visíveis e investigar antes de responder. O resultado é conferido também em outras bases de dados, com outras equipes e datas.'],
    activities: [predict, league, debug],
  },
  {
    id: 'sq-10', title: 'Transferência: locadora de bicicletas', goal: 'Aplicar JOIN, filtro com NULL, datas e contagem num negócio novo, onde a regra é outra.', minutes: 15, assessment: true,
    requires: ['sq-9'],
    lesson: ['Mesma habilidade, outro cenário: clientes(id, nome) e alugueis(id, cliente_id, vence_em, devolvido_em, tipo). Devolvido em NULL = ainda em aberto. Repare no que mudou: agora só aparece quem TEM o problema, e é preciso contar.', 'Sem dicas de sintaxe: use o que praticou no caso da liga.'],
    activities: [rentPredict, rental, rentWhy],
  },
];
