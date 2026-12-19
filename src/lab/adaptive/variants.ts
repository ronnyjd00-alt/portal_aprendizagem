import type { BaseName, Text } from './types';

/** Variantes inéditas para depois de um erro (e para revisão): 2 de JOIN e 2 de WHERE/HAVING.
 *  Cada uma tem dados próprios em 3 bases discriminantes, contraexemplos com feedback causal e fontes oficiais. */
export type Row = (string | number | null)[];
export interface Variant {
  id: string;
  family: 'join' | 'where_having';
  /** Decisões das missões que esta variante pode substituir após um erro. */
  replaces: string[];
  title: Text;
  prompt: Text;
  schema: string;
  bases: Record<BaseName, Record<string, Row[]>>;
  solution: string;
  ordered: boolean;
  /** Outras formas corretas (devem dar o mesmo resultado em todas as bases). */
  equivalents: string[];
  /** Exemplo que a pessoa vê depois do erro: um caso mínimo que mostra a causa. */
  example: Text;
  counterexamples: { sql: string; why: Text }[];
  sources: string[];
}

const T = (pt: string, en: string, es: string): Text => ({ pt, en, es });
const N = null;

export const VARIANTS: Variant[] = [
  {
    id: 'v-join-oficina', family: 'join', replaces: ['a2', 'a4', 'a5', 'c2'],
    title: T('Oficina de bicicletas', 'Bike repair shop', 'Taller de bicicletas'),
    prompt: T("A oficina quer ligar para quem nunca fez uma 'revisao'. Mostre id e nome dos clientes sem nenhum serviço do tipo 'revisao' (quem só fez outros serviços também entra).",
      "The shop wants to call everyone who never had a 'revisao' (service check). Show id and name of customers with no service of type 'revisao' (those with only other services count too).",
      "El taller quiere llamar a quien nunca hizo una 'revisao'. Muestra id y nombre de los clientes sin ningún servicio de tipo 'revisao' (quien solo hizo otros servicios también entra)."),
    schema: `CREATE TABLE clientes (id INTEGER PRIMARY KEY, nome TEXT NOT NULL);
CREATE TABLE servicos (id INTEGER PRIMARY KEY, cliente_id INTEGER, tipo TEXT NOT NULL, preco REAL);`,
    bases: {
      main: { clientes: [[1, 'Leo'], [2, 'Bia'], [3, 'Leo'], [4, 'Gil']],
        servicos: [[1, 1, 'revisao', 80], [2, 1, 'pneu', 30], [3, 3, 'pneu', 30], [4, N, 'revisao', 80], [5, 2, 'revisao', N]] },
      hidden: { clientes: [[1, 'Rai'], [2, 'Rai'], [3, 'Zuh']],
        servicos: [[1, 1, 'pneu', 20], [2, 1, 'pneu', 20], [3, 2, 'revisao', 70], [4, N, 'pneu', 5], [5, N, 'revisao', 3]] },
      extra: { clientes: [[1, 'Ivo'], [2, 'Ana'], [3, 'Ana'], [4, 'Teo']],
        servicos: [[1, 2, 'revisao', 90], [2, 2, 'revisao', 90], [3, 4, 'freio', 40], [4, N, 'revisao', 1]] },
    },
    solution: "SELECT c.id, c.nome FROM clientes c LEFT JOIN servicos s ON s.cliente_id = c.id AND s.tipo = 'revisao' WHERE s.id IS NULL",
    ordered: false,
    equivalents: ["SELECT id, nome FROM clientes c WHERE NOT EXISTS (SELECT 1 FROM servicos s WHERE s.cliente_id = c.id AND s.tipo = 'revisao')"],
    example: T("Mínimo: o Leo(3) só trocou pneu. Com a condição no ON, a junção de revisão dele fica vazia (s.id NULL) e ele entra. Com a condição no WHERE, a linha dele é apagada.",
      "Minimal: Leo(3) only changed a tyre. With the condition in ON, his 'revisao' join is empty (s.id NULL) and he is included. With the condition in WHERE, his row is deleted.",
      "Mínimo: Leo(3) solo cambió un neumático. Con la condición en el ON, su unión de 'revisao' queda vacía (s.id NULL) y entra. Con la condición en el WHERE, su fila se borra."),
    counterexamples: [
      { sql: "SELECT c.id, c.nome FROM clientes c LEFT JOIN servicos s ON s.cliente_id = c.id WHERE s.tipo <> 'revisao' OR s.id IS NULL",
        why: T('Pega quem tem algum serviço que não é revisão, mesmo tendo feito revisão. O critério é "nenhuma revisão".', 'It catches anyone with some non-revisao service, even if they had a revisao. The rule is "no revisao at all".', 'Atrapa a quien tiene algún servicio que no es revisao, aunque haya hecho una. El criterio es "ninguna revisao".') },
      { sql: "SELECT id, nome FROM clientes WHERE id NOT IN (SELECT cliente_id FROM servicos WHERE tipo = 'revisao')",
        why: T('Há serviço de revisão sem cliente (cliente_id NULL). NOT IN com NULL na lista nunca é verdadeiro: volta vazio.', 'There is a revisao with no customer (NULL cliente_id). NOT IN with a NULL in the list is never true: it returns nothing.', 'Hay una revisao sin cliente (cliente_id NULL). NOT IN con NULL en la lista nunca es verdadero: vuelve vacío.') },
      { sql: "SELECT c.id, c.nome FROM clientes c LEFT JOIN servicos s ON s.cliente_id = c.id WHERE s.id IS NULL",
        why: T('Esqueceu o tipo: só achou quem não tem serviço nenhum.', 'It forgot the type: it only found customers with no service at all.', 'Olvidó el tipo: solo encontró a quien no tiene ningún servicio.') },
      { sql: "SELECT nome FROM clientes EXCEPT SELECT c.nome FROM clientes c JOIN servicos s ON s.cliente_id = c.id WHERE s.tipo = 'revisao'",
        why: T('Comparou por nome: homônimos se escondem um no outro e repetidos somem. Compare por id e mostre o id.', 'It compared by name: namesakes hide each other and repeats vanish. Compare by id and show the id.', 'Comparó por nombre: los homónimos se esconden entre sí y los repetidos desaparecen. Compara por id y muestra el id.') },
    ],
    sources: ['https://www.sqlite.org/lang_select.html', 'https://www.sqlite.org/lang_expr.html'],
  },
  {
    id: 'v-join-musica', family: 'join', replaces: ['a3', 'a4', 'c3'],
    title: T('Escola de música', 'Music school', 'Escuela de música'),
    prompt: T('Para cada aluno, mostre id, nome e quantos cursos DIFERENTES ele faz (coluna cursos), com 0 para quem não tem matrícula. Matrículas repetidas por erro não contam duas vezes.',
      'For each student, show id, name and how many DIFFERENT courses they take (column cursos), with 0 for those with no enrolment. Enrolments repeated by mistake do not count twice.',
      'Para cada alumno, muestra id, nombre y cuántos cursos DISTINTOS toma (columna cursos), con 0 para quien no tiene matrícula. Las matrículas repetidas por error no cuentan dos veces.'),
    schema: `CREATE TABLE alunos (id INTEGER PRIMARY KEY, nome TEXT NOT NULL);
CREATE TABLE matriculas (aluno_id INTEGER NOT NULL, curso TEXT NOT NULL);`,
    bases: {
      main: { alunos: [[1, 'Mia'], [2, 'Rafa'], [3, 'Mia'], [4, 'Duda']],
        matriculas: [[1, 'violao'], [1, 'piano'], [1, 'piano'], [2, 'canto'], [4, 'violao']] },
      hidden: { alunos: [[1, 'Ula'], [2, 'Vik'], [3, 'Wes'], [4, 'Vik']],
        matriculas: [[2, 'bateria'], [2, 'bateria'], [3, 'canto'], [3, 'piano'], [3, 'violao']] },
      extra: { alunos: [[1, 'Yan'], [2, 'Yan']],
        matriculas: [[1, 'flauta'], [1, 'flauta'], [1, 'flauta']] },
    },
    solution: 'SELECT a.id, a.nome, COUNT(DISTINCT m.curso) AS cursos FROM alunos a LEFT JOIN matriculas m ON m.aluno_id = a.id GROUP BY a.id, a.nome',
    ordered: false,
    equivalents: ['SELECT a.id, a.nome, (SELECT COUNT(DISTINCT curso) FROM matriculas m WHERE m.aluno_id = a.id) AS cursos FROM alunos a'],
    example: T('Mínimo: a Mia(1) tem piano duas vezes. COUNT(m.curso) dá 3; COUNT(DISTINCT m.curso) dá 2. E quem não tem matrícula: COUNT(*) dá 1 por causa da linha vazia do LEFT JOIN.',
      'Minimal: Mia(1) has piano twice. COUNT(m.curso) gives 3; COUNT(DISTINCT m.curso) gives 2. And for someone with no enrolment, COUNT(*) gives 1 because of the empty LEFT JOIN row.',
      'Mínimo: Mia(1) tiene piano dos veces. COUNT(m.curso) da 3; COUNT(DISTINCT m.curso) da 2. Y para quien no tiene matrícula, COUNT(*) da 1 por la fila vacía del LEFT JOIN.'),
    counterexamples: [
      { sql: 'SELECT a.id, a.nome, COUNT(m.curso) AS cursos FROM alunos a LEFT JOIN matriculas m ON m.aluno_id = a.id GROUP BY a.id, a.nome',
        why: T('Contou a matrícula repetida duas vezes. Cursos diferentes: COUNT(DISTINCT m.curso).', 'It counted the repeated enrolment twice. Different courses: COUNT(DISTINCT m.curso).', 'Contó dos veces la matrícula repetida. Cursos distintos: COUNT(DISTINCT m.curso).') },
      { sql: 'SELECT a.id, a.nome, COUNT(*) AS cursos FROM alunos a LEFT JOIN matriculas m ON m.aluno_id = a.id GROUP BY a.id, a.nome',
        why: T('COUNT(*) conta a linha vazia do LEFT JOIN (quem não tem matrícula aparece com 1) e conta repetidas.', 'COUNT(*) counts the empty LEFT JOIN row (those with no enrolment show 1) and counts repeats.', 'COUNT(*) cuenta la fila vacía del LEFT JOIN (quien no tiene matrícula sale con 1) y cuenta las repetidas.') },
      { sql: 'SELECT a.id, a.nome, COUNT(DISTINCT m.curso) AS cursos FROM alunos a JOIN matriculas m ON m.aluno_id = a.id GROUP BY a.id, a.nome',
        why: T('Com INNER JOIN, quem não tem matrícula some em vez de aparecer com 0.', 'With INNER JOIN, students with no enrolment disappear instead of showing 0.', 'Con INNER JOIN, quien no tiene matrícula desaparece en lugar de salir con 0.') },
      { sql: 'SELECT MIN(a.id) AS id, a.nome, COUNT(DISTINCT m.curso) AS cursos FROM alunos a LEFT JOIN matriculas m ON m.aluno_id = a.id GROUP BY a.nome',
        why: T('Agrupou por nome: dois alunos com o mesmo nome viram um só.', 'It grouped by name: two students with the same name became one.', 'Agrupó por nombre: dos alumnos con el mismo nombre se volvieron uno.') },
    ],
    sources: ['https://www.sqlite.org/lang_aggfunc.html', 'https://www.sqlite.org/lang_select.html'],
  },
  {
    id: 'v-wh-delivery', family: 'where_having', replaces: ['b2', 'b4', 'b5'],
    title: T('Entregas por bairro', 'Deliveries by neighborhood', 'Entregas por barrio'),
    prompt: T("Bairros lentos: considerando só entregas com status 'ok', mostre bairro, a média de minutos arredondada a 1 casa (coluna media) e o número dessas entregas (coluna qtd), só onde a média passa de 40. Ordene da maior média para a menor; empate, mais entregas primeiro; ainda empatado, nome do bairro.",
      "Slow neighborhoods: counting only deliveries with status 'ok', show bairro, the average minutes rounded to 1 decimal (column media) and the number of those deliveries (column qtd), only where the average is above 40. Sort by highest average; on a tie, more deliveries first; still tied, neighborhood name.",
      "Barrios lentos: contando solo entregas con status 'ok', muestra bairro, el promedio de minutos redondeado a 1 decimal (columna media) y el número de esas entregas (columna qtd), solo donde el promedio supera 40. Ordena del mayor promedio al menor; en empate, más entregas primero; si sigue el empate, nombre del barrio."),
    schema: 'CREATE TABLE entregas (id INTEGER PRIMARY KEY, bairro TEXT NOT NULL, minutos REAL, status TEXT NOT NULL);',
    bases: {
      main: { entregas: [[1, 'Alto', 50, 'ok'], [2, 'Alto', 40, 'ok'], [3, 'Baixo', 45, 'ok'], [4, 'Centro', 30, 'ok'], [5, 'Centro', 90, 'cancelada'],
        [6, 'Baixo', N, 'ok'], [7, 'Dique', 45, 'ok'], [8, 'Dique', 45, 'ok'], [9, 'Eira', 60, 'cancelada'], [10, 'Fonte', 40.04, 'ok']] },
      hidden: { entregas: [[1, 'Sul', 41, 'ok'], [2, 'Sul', 41, 'ok'], [3, 'Norte', 41, 'ok'], [4, 'Leste', 10, 'ok'], [5, 'Leste', 100, 'cancelada'], [6, 'Oeste', 80, 'ok'], [7, 'Oeste', N, 'ok'], [8, 'Oeste', 2, 'ok'], [9, 'Praia', 40.02, 'ok']] },
      extra: { entregas: [[1, 'Mar', 50, 'ok'], [2, 'Rio', 50, 'ok'], [3, 'Rio', 50, 'ok'], [4, 'Lago', 50, 'ok'], [5, 'Lago', 50, 'ok'], [6, 'Lago', 99, 'cancelada'], [7, 'Mar', N, 'ok']] },
    },
    solution: "SELECT bairro, ROUND(AVG(minutos), 1) AS media, COUNT(minutos) AS qtd FROM entregas WHERE status = 'ok' GROUP BY bairro HAVING AVG(minutos) > 40 ORDER BY media DESC, qtd DESC, bairro",
    ordered: true,
    equivalents: ["SELECT bairro, media, qtd FROM (SELECT bairro, ROUND(AVG(minutos), 1) AS media, COUNT(minutos) AS qtd, AVG(minutos) AS m FROM entregas WHERE status = 'ok' GROUP BY bairro) WHERE m > 40 ORDER BY 2 DESC, 3 DESC, 1"],
    example: T('Mínimo: no Centro há uma entrega ok de 30 min e uma cancelada de 90. Filtrando antes (WHERE), a média é 30 e o Centro não entra. Sem o WHERE, a média vira 60 por causa de uma entrega que nem aconteceu.',
      'Minimal: Centro has one ok delivery of 30 min and a cancelled one of 90. Filtering first (WHERE), the average is 30 and Centro is out. Without WHERE, the average becomes 60 because of a delivery that never happened.',
      'Mínimo: en Centro hay una entrega ok de 30 min y una cancelada de 90. Filtrando antes (WHERE), el promedio es 30 y Centro no entra. Sin el WHERE, el promedio sube a 60 por una entrega que ni ocurrió.'),
    counterexamples: [
      { sql: "SELECT bairro, ROUND(AVG(minutos), 1) AS media, COUNT(minutos) AS qtd FROM entregas GROUP BY bairro HAVING AVG(minutos) > 40 ORDER BY media DESC, qtd DESC, bairro",
        why: T('Sem o WHERE, entregas canceladas entram na média e na contagem.', 'Without WHERE, cancelled deliveries enter the average and the count.', 'Sin el WHERE, las entregas canceladas entran en el promedio y en el conteo.') },
      { sql: "SELECT bairro, ROUND(AVG(COALESCE(minutos, 0)), 1) AS media, COUNT(*) AS qtd FROM entregas WHERE status = 'ok' GROUP BY bairro HAVING AVG(COALESCE(minutos, 0)) > 40 ORDER BY media DESC, qtd DESC, bairro",
        why: T('Trocou tempo desconhecido por 0: a média cai e a contagem inclui entrega sem tempo. AVG e COUNT(coluna) já ignoram NULL.', 'It replaced unknown time with 0: the average drops and the count includes a delivery with no time. AVG and COUNT(column) already ignore NULL.', 'Cambió el tiempo desconocido por 0: el promedio baja y el conteo incluye una entrega sin tiempo. AVG y COUNT(columna) ya ignoran el NULL.') },
      { sql: "SELECT bairro, ROUND(AVG(minutos), 1) AS media, COUNT(minutos) AS qtd FROM entregas WHERE status = 'ok' GROUP BY bairro HAVING AVG(minutos) > 40 ORDER BY media DESC, bairro",
        why: T('Pulou o 2º critério de desempate (mais entregas primeiro).', 'It skipped the 2nd tie-break (more deliveries first).', 'Saltó el 2.º criterio de desempate (más entregas primero).') },
      { sql: "SELECT bairro, ROUND(AVG(minutos), 1) AS media, COUNT(minutos) AS qtd FROM entregas WHERE status = 'ok' GROUP BY bairro HAVING media > 40 ORDER BY media DESC, qtd DESC, bairro",
        why: T('Filtrou pela média já arredondada: 40,04 vira 40,0 e sai, 40,05 vira 40,1 e entra. Compare o valor real, AVG(minutos). (Usar o apelido no HAVING também só funciona no SQLite.)', 'It filtered on the rounded average: 40.04 becomes 40.0 and drops out, 40.05 becomes 40.1 and gets in. Compare the real value, AVG(minutos). (Using the alias in HAVING also only works in SQLite.)', 'Filtró por el promedio ya redondeado: 40,04 pasa a 40,0 y sale, 40,05 pasa a 40,1 y entra. Compara el valor real, AVG(minutos). (Usar el alias en el HAVING además solo funciona en SQLite.)') },
    ],
    sources: ['https://www.sqlite.org/lang_select.html', 'https://www.sqlite.org/lang_aggfunc.html', 'https://www.sqlite.org/lang_corefunc.html'],
  },
  {
    id: 'v-wh-academia', family: 'where_having', replaces: ['b1', 'b2', 'b4', 'c3'],
    title: T('Frequência na academia', 'Gym attendance', 'Asistencia al gimnasio'),
    prompt: T('Quem treinou de verdade em dezembro de 2026? Mostre aluno e o número de DIAS diferentes com check-in no mês (coluna dias), só de quem tem 3 dias ou mais. Ordene por dias (mais para menos) e, no empate, por nome.',
      'Who really trained in December 2026? Show aluno and the number of DIFFERENT days with a check-in that month (column dias), only for those with 3 days or more. Sort by days (most first) and, on a tie, by name.',
      '¿Quién entrenó de verdad en diciembre de 2026? Muestra aluno y el número de DÍAS distintos con check-in en el mes (columna dias), solo de quien tiene 3 días o más. Ordena por días (de más a menos) y, en empate, por nombre.'),
    schema: 'CREATE TABLE checkins (id INTEGER PRIMARY KEY, aluno TEXT NOT NULL, dia TEXT NOT NULL);',
    bases: {
      main: { checkins: [[1, 'Ravi', '2026-12-01'], [2, 'Ravi', '2026-12-01'], [3, 'Ravi', '2026-12-02'], [4, 'Ravi', '2026-12-31'], [5, 'Lia', '2026-12-05'], [6, 'Lia', '2026-12-06'],
        [7, 'Lia', '2026-11-30'], [8, 'Bel', '2026-12-03'], [9, 'Bel', '2026-12-04'], [10, 'Bel', '2026-12-09'], [11, 'Tom', '2026-12-10'], [12, 'Tom', '2026-12-10'], [13, 'Tom', '2026-12-10']] },
      hidden: { checkins: [[1, 'Ada', '2027-01-01'], [2, 'Ada', '2026-12-30'], [3, 'Ada', '2026-12-29'], [4, 'Ada', '2026-12-28'], [5, 'Bob', '2026-12-07'], [6, 'Bob', '2026-12-07'], [7, 'Bob', '2026-12-08'], [11, 'Bob', '2026-12-31'], [8, 'Cy', '2026-12-01'], [9, 'Cy', '2026-12-02'], [10, 'Cy', '2026-12-03']] },
      extra: { checkins: [[1, 'Zoe', '2026-12-01'], [2, 'Zoe', '2026-12-02'], [3, 'Zoe', '2026-12-03'], [4, 'Ana', '2026-12-11'], [5, 'Ana', '2026-12-12'], [6, 'Ana', '2026-12-13'], [7, 'Ana', '2026-12-13']] },
    },
    solution: "SELECT aluno, COUNT(DISTINCT dia) AS dias FROM checkins WHERE dia BETWEEN '2026-12-01' AND '2026-12-31' GROUP BY aluno HAVING COUNT(DISTINCT dia) >= 3 ORDER BY dias DESC, aluno",
    ordered: true,
    equivalents: ["SELECT aluno, COUNT(DISTINCT dia) AS dias FROM checkins WHERE dia >= '2026-12-01' AND dia < '2027-01-01' GROUP BY aluno HAVING COUNT(DISTINCT dia) >= 3 ORDER BY 2 DESC, 1"],
    example: T('Mínimo: o Tom fez 3 check-ins no mesmo dia 10. COUNT(*) dá 3; COUNT(DISTINCT dia) dá 1. Ele não treinou 3 dias.', 'Minimal: Tom checked in 3 times on the same day, the 10th. COUNT(*) gives 3; COUNT(DISTINCT dia) gives 1. He did not train on 3 days.', 'Mínimo: Tom hizo 3 check-ins el mismo día 10. COUNT(*) da 3; COUNT(DISTINCT dia) da 1. No entrenó 3 días.'),
    counterexamples: [
      { sql: "SELECT aluno, COUNT(*) AS dias FROM checkins WHERE dia BETWEEN '2026-12-01' AND '2026-12-31' GROUP BY aluno HAVING COUNT(*) >= 3 ORDER BY dias DESC, aluno",
        why: T('Contou check-ins, não dias: vários no mesmo dia viram vários "dias".', 'It counted check-ins, not days: several on the same day became several "days".', 'Contó check-ins, no días: varios el mismo día se volvieron varios "días".') },
      { sql: 'SELECT aluno, COUNT(DISTINCT dia) AS dias FROM checkins GROUP BY aluno HAVING COUNT(DISTINCT dia) >= 3 ORDER BY dias DESC, aluno',
        why: T('Sem o filtro do mês no WHERE, dias de novembro e janeiro entram na conta.', 'Without the month filter in WHERE, November and January days enter the count.', 'Sin el filtro del mes en el WHERE, entran los días de noviembre y enero.') },
      { sql: "SELECT aluno, COUNT(DISTINCT dia) AS dias FROM checkins WHERE dia BETWEEN '2026-12-01' AND '2026-12-30' GROUP BY aluno HAVING COUNT(DISTINCT dia) >= 3 ORDER BY dias DESC, aluno",
        why: T('Borda errada: dezembro tem 31 dias. BETWEEN inclui as duas pontas, então a ponta final precisa ser 31.', 'Wrong edge: December has 31 days. BETWEEN includes both ends, so the last end must be the 31st.', 'Borde equivocado: diciembre tiene 31 días. BETWEEN incluye ambos extremos, así que el final debe ser 31.') },
      { sql: "SELECT aluno, COUNT(DISTINCT dia) AS dias FROM checkins WHERE dia BETWEEN '2026-12-01' AND '2026-12-31' GROUP BY aluno HAVING COUNT(DISTINCT dia) >= 3 ORDER BY dias DESC",
        why: T('Sem desempate por nome, a ordem entre quem empata não é garantida.', 'Without the name tie-break, the order between tied people is not guaranteed.', 'Sin desempate por nombre, el orden entre empatados no está garantizado.') },
    ],
    sources: ['https://www.sqlite.org/lang_select.html', 'https://www.sqlite.org/lang_aggfunc.html', 'https://www.sqlite.org/lang_datefunc.html'],
  },
];

/** Monta o SQL de uma base; `reversed` insere as linhas na ordem inversa (teste de determinismo). */
export function baseSql(v: Pick<Variant, 'schema' | 'bases'>, base: BaseName, reversed = false): string {
  const lit = (x: string | number | null) => (x === null ? 'NULL' : typeof x === 'number' ? String(x) : `'${x.replace(/'/g, "''")}'`);
  let sql = v.schema + '\n';
  for (const [table, rows] of Object.entries(v.bases[base])) {
    for (const r of reversed ? [...rows].reverse() : rows) sql += `INSERT INTO ${table} VALUES (${r.map(lit).join(', ')});\n`;
  }
  return sql;
}

/** Variante para usar depois de um erro numa decisão, sem repetir a última vista. */
export function variantFor(decisionId: string, seen: string[] = []): Variant | undefined {
  const list = VARIANTS.filter((v) => v.replaces.includes(decisionId));
  return list.find((v) => !seen.includes(v.id)) ?? list[0];
}
