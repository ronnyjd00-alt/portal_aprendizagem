import type { Text } from './types';

/** Diagnóstico específico de erros comuns, a partir do texto SQL e dos resultados da base PÚBLICA (main).
 *  Nunca olha as bases de avaliação: só diz o que a pessoa já pode ver. Puro e testável. */
export type Cell = string | number | null;
export interface Table { columns: string[]; rows: Cell[][] }
export interface Diagnosis { code: string; text: Text; /** Uma linha que diverge, só da base pública. */ row?: { side: 'sobrando' | 'faltando'; values: Cell[] } }

const T = (pt: string, en: string, es: string): Text => ({ pt, en, es });
const clean = (sql: string) => sql.replace(/--[^\n]*/g, ' ').replace(/'(?:[^']|'')*'/g, "''").replace(/\s+/g, ' ').trim();
const AGG = /\b(count|sum|avg|min|max)\s*\(/i;
const key = (r: Cell[]) => JSON.stringify(r.map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)));

/** Primeira linha que está a mais ou a menos (multiconjunto), na base pública. */
export function divergentRow(got: Table, expected: Table): Diagnosis['row'] {
  const count = new Map<string, number>();
  for (const r of expected.rows) count.set(key(r), (count.get(key(r)) ?? 0) + 1);
  for (const r of got.rows) { const k = key(r); const c = count.get(k) ?? 0; if (c === 0) return { side: 'sobrando', values: r }; count.set(k, c - 1); }
  const left = new Map(count);
  for (const r of expected.rows) { const k = key(r); if ((left.get(k) ?? 0) > 0) return { side: 'faltando', values: r }; }
  return undefined;
}

/** Aliases/tabelas do lado direito de LEFT JOINs. */
function rightSides(sql: string): string[] {
  const out: string[] = [];
  for (const m of sql.matchAll(/\bleft\s+(?:outer\s+)?join\s+(\w+)(?:\s+(?:as\s+)?(\w+))?/gi)) {
    out.push(m[1].toLowerCase());
    if (m[2] && !/^(on|using|where|left|inner|join|group|order)$/i.test(m[2])) out.push(m[2].toLowerCase());
  }
  return out;
}

export function diagnoseSql(sqlRaw: string, got?: Table, expected?: Table, ordered = false): Diagnosis | undefined {
  const sql = clean(sqlRaw);
  const low = sql.toLowerCase();
  const where = /\bwhere\b(.*?)(\bgroup\s+by\b|\bhaving\b|\border\s+by\b|\blimit\b|$)/i.exec(sql)?.[1] ?? '';
  const having = /\bhaving\b(.*?)(\border\s+by\b|\blimit\b|$)/i.exec(sql)?.[1] ?? '';
  const row = got && expected ? divergentRow(got, expected) : undefined;

  if (/(=|<>|!=)\s*null\b/i.test(sql))
    return { code: 'null_eq', row, text: T('Comparar com NULL usando = ou <> nunca é verdadeiro: use IS NULL ou IS NOT NULL.', 'Comparing with NULL using = or <> is never true: use IS NULL or IS NOT NULL.', 'Comparar con NULL usando = o <> nunca es verdadero: usa IS NULL o IS NOT NULL.') };
  if (AGG.test(where))
    return { code: 'agg_in_where', row, text: T('WHERE filtra linhas antes de agrupar, então não enxerga COUNT/SUM. Filtro sobre o total vai no HAVING.', 'WHERE filters rows before grouping, so it cannot see COUNT/SUM. A filter on the total goes in HAVING.', 'WHERE filtra filas antes de agrupar, así que no ve COUNT/SUM. Un filtro sobre el total va en HAVING.') };
  const right = rightSides(sql);
  if (right.length && where) {
    const hit = right.find((a) => new RegExp(`\\b${a}\\.\\w+\\s*(=|<>|!=|<|>|like|in|between)`, 'i').test(where) && !new RegExp(`\\b${a}\\.\\w+\\s+is\\s+(not\\s+)?null`, 'i').test(where));
    if (hit) return { code: 'left_join_where', row, text: T(`O filtro em ${hit} está no WHERE: ele descarta as linhas que o LEFT JOIN completou com NULL, e o LEFT vira INNER. Leve essa condição para o ON.`, `The filter on ${hit} is in WHERE: it drops the rows LEFT JOIN filled with NULL, so LEFT becomes INNER. Move that condition into ON.`, `El filtro en ${hit} está en el WHERE: descarta las filas que el LEFT JOIN completó con NULL, y el LEFT se vuelve INNER. Lleva esa condición al ON.`) };
  }
  if (right.length && /count\s*\(\s*\*\s*\)/i.test(sql))
    return { code: 'count_star_left', row, text: T('Com LEFT JOIN, COUNT(*) conta também a linha vazia de quem não tem par e dá 1 em vez de 0. Conte uma coluna da tabela da direita, como COUNT(p.id).', 'With LEFT JOIN, COUNT(*) also counts the empty row of those without a match and gives 1 instead of 0. Count a right-table column, like COUNT(p.id).', 'Con LEFT JOIN, COUNT(*) cuenta también la fila vacía de quien no tiene pareja y da 1 en vez de 0. Cuenta una columna de la tabla derecha, como COUNT(p.id).') };
  if (having && !AGG.test(having))
    return { code: 'having_no_agg', row, text: T('Este HAVING não usa total nenhum: é um filtro de linha. Coloque-o no WHERE, antes de agrupar.', 'This HAVING uses no total: it is a row filter. Put it in WHERE, before grouping.', 'Este HAVING no usa ningún total: es un filtro de fila. Ponlo en el WHERE, antes de agrupar.') };
  if (got && expected && got.columns.length !== expected.columns.length)
    return { code: 'columns', row: undefined, text: T(`O pedido tem ${expected.columns.length} coluna(s) (${expected.columns.join(', ')}); sua consulta trouxe ${got.columns.length}.`, `The task asks for ${expected.columns.length} column(s) (${expected.columns.join(', ')}); your query returned ${got.columns.length}.`, `La consigna pide ${expected.columns.length} columna(s) (${expected.columns.join(', ')}); tu consulta trajo ${got.columns.length}.`) };
  if (got && expected && got.rows.length > expected.rows.length && /\bjoin\b/i.test(low) && !/\bdistinct\b|\bgroup\s+by\b/i.test(low))
    return { code: 'duplicates', row, text: T('Sobram linhas: o JOIN repete a pessoa uma vez para cada par encontrado. Agrupe ou use DISTINCT conforme o pedido.', 'There are extra rows: the JOIN repeats a person once per match. Group or use DISTINCT as the task asks.', 'Sobran filas: el JOIN repite a la persona una vez por cada pareja. Agrupa o usa DISTINCT según la consigna.') };
  if (got && expected && ordered && got.rows.length === expected.rows.length && !divergentRow(got, expected))
    return { code: 'ties', row: undefined, text: T('As linhas estão certas, a ordem não. Quando há empate no primeiro critério, acrescente um desempate no ORDER BY.', 'The rows are right, the order is not. When the first criterion ties, add a tie-break to ORDER BY.', 'Las filas están bien, el orden no. Cuando hay empate en el primer criterio, agrega un desempate al ORDER BY.') };
  return row ? { code: 'rows', row, text: T('Algumas linhas diferem do esperado nos dados que você vê.', 'Some rows differ from what is expected in the data you can see.', 'Algunas filas difieren de lo esperado en los datos que ves.') } : undefined;
}
