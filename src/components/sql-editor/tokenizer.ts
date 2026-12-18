export type SqlTokenType =
  | 'keyword'
  | 'function'
  | 'table'
  | 'column'
  | 'string'
  | 'number'
  | 'comment'
  | 'operator'
  | 'plain'
  | 'whitespace';

export interface SqlToken {
  type: SqlTokenType;
  value: string;
  start: number;
  end: number;
}

export type SuggestionKind = 'keyword' | 'function' | 'table' | 'column';

export interface SqlSuggestion {
  label: string;
  kind: SuggestionKind;
  detail?: string;
}

export const SQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'GROUP', 'BY', 'ORDER', 'LIMIT', 'OFFSET',
  'AS', 'AND', 'OR', 'NOT', 'IN', 'LIKE', 'IS', 'NULL', 'CASE', 'WHEN',
  'THEN', 'ELSE', 'END', 'DISTINCT', 'HAVING', 'BETWEEN', 'ASC', 'DESC',
  'JOIN', 'LEFT', 'RIGHT', 'INNER', 'ON', 'UNION', 'ALL', 'WITH',
  'EXISTS', 'TRUE', 'FALSE', 'CAST',
] as const;

export const SQL_FUNCTIONS = [
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'UPPER', 'LOWER',
  'LENGTH', 'SUBSTR', 'SUBSTRING', 'COALESCE', 'IFNULL', 'NULLIF',
  'TRIM', 'LTRIM', 'RTRIM', 'REPLACE', 'INSTR', 'ABS', 'STRFTIME',
  'DATE', 'TIME', 'DATETIME', 'TYPEOF', 'GROUP_CONCAT',
] as const;

const KEYWORD_SET = new Set<string>(SQL_KEYWORDS);
const FUNCTION_SET = new Set<string>(SQL_FUNCTIONS);

const OP_RE = /^(?:<>|!=|<=|>=|\|\||[=<>+\-*/%(),.;])/;
const NUM_RE = /^\d+(?:\.\d+)?/;
const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*/;

/** Tokeniza código SQL classificando palavras-chave, funções, tabelas e colunas conhecidas no esquema atual. */
export function tokenizeSql(sql: string, schema: Record<string, string[]>): SqlToken[] {
  const tableSet = new Set(Object.keys(schema).map((t) => t.toLowerCase()));
  const colSet = new Set<string>();
  for (const cols of Object.values(schema)) {
    for (const c of cols) colSet.add(c.toLowerCase());
  }

  const tokens: SqlToken[] = [];
  let i = 0;

  while (i < sql.length) {
    const start = i;
    const ch = sql[i];

    // Espaços em branco
    if (/\s/.test(ch)) {
      while (i < sql.length && /\s/.test(sql[i])) i++;
      tokens.push({ type: 'whitespace', value: sql.slice(start, i), start, end: i });
      continue;
    }

    // Comentário de linha (-- ...)
    if (ch === '-' && sql[i + 1] === '-') {
      i += 2;
      while (i < sql.length && sql[i] !== '\n') i++;
      tokens.push({ type: 'comment', value: sql.slice(start, i), start, end: i });
      continue;
    }

    // Texto entre aspas simples
    if (ch === "'") {
      i++;
      while (i < sql.length) {
        if (sql[i] === "'" && sql[i + 1] === "'") i += 2;
        else if (sql[i] === "'") {
          i++;
          break;
        } else i++;
      }
      tokens.push({ type: 'string', value: sql.slice(start, i), start, end: i });
      continue;
    }

    // Identificador entre aspas duplas (ex.: apelidos)
    if (ch === '"') {
      i++;
      while (i < sql.length && sql[i] !== '"') i++;
      if (sql[i] === '"') i++;
      tokens.push({ type: 'plain', value: sql.slice(start, i), start, end: i });
      continue;
    }

    // Número literal
    const numMatch = NUM_RE.exec(sql.slice(i));
    if (numMatch) {
      i += numMatch[0].length;
      tokens.push({ type: 'number', value: numMatch[0], start, end: i });
      continue;
    }

    // Identificadores: palavras-chave, funções, tabelas, colunas ou desconhecidos (plain)
    const idMatch = IDENT_RE.exec(sql.slice(i));
    if (idMatch) {
      const val = idMatch[0];
      i += val.length;
      const upper = val.toUpperCase();
      const lower = val.toLowerCase();

      let type: SqlTokenType = 'plain';
      if (KEYWORD_SET.has(upper)) type = 'keyword';
      else if (FUNCTION_SET.has(upper)) type = 'function';
      else if (tableSet.has(lower)) type = 'table';
      else if (colSet.has(lower)) type = 'column';

      tokens.push({ type, value: val, start, end: i });
      continue;
    }

    // Operadores e pontuação
    const opMatch = OP_RE.exec(sql.slice(i));
    if (opMatch) {
      i += opMatch[0].length;
      tokens.push({ type: 'operator', value: opMatch[0], start, end: i });
      continue;
    }

    // Fallback caractere isolado
    i++;
    tokens.push({ type: 'plain', value: ch, start, end: i });
  }

  return tokens;
}

/** Encontra o par de parênteses correspondente quando o cursor está ao lado de '(' ou ')'. */
export function findMatchingParen(sql: string, cursor: number): [number, number] | null {
  const idx = sql[cursor] === '(' || sql[cursor] === ')'
    ? cursor
    : sql[cursor - 1] === '(' || sql[cursor - 1] === ')'
      ? cursor - 1
      : -1;
  if (idx < 0) return null;

  const ch = sql[idx];
  const step = ch === '(' ? 1 : -1;
  let depth = 0;
  let inStr = false;

  for (let i = idx; i >= 0 && i < sql.length; i += step) {
    const c = sql[i];
    if (c === "'") {
      inStr = !inStr;
      continue;
    }
    if (inStr) continue;
    if (c === '(') depth++;
    else if (c === ')') depth--;
    if (depth === 0) return idx < i ? [idx, i] : [i, idx];
  }
  return null;
}

/** Extrai tabelas citadas após FROM / JOIN na consulta inteira para priorizar colunas no autocompletar. */
function referencedTables(sql: string, schema: Record<string, string[]>): string[] {
  const tableLookup = new Map<string, string>();
  for (const tbl of Object.keys(schema)) tableLookup.set(tbl.toLowerCase(), tbl);

  const found: string[] = [];
  const re = /\b(?:FROM|JOIN)\s+([A-Za-z_][A-Za-z0-9_]*)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sql))) {
    const real = tableLookup.get(m[1].toLowerCase());
    if (real && !found.includes(real)) found.push(real);
  }
  return found;
}

/** Calcula sugestões contextuais de autocompletar na posição do cursor. */
export function getSuggestions(
  sql: string,
  cursor: number,
  schema: Record<string, string[]>,
): { prefix: string; replaceStart: number; items: SqlSuggestion[] } {
  const before = sql.slice(0, cursor);
  const dotMatch = /([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z0-9_]*)$/.exec(before);
  if (dotMatch) {
    const tblKey = Object.keys(schema).find((k) => k.toLowerCase() === dotMatch[1].toLowerCase());
    if (!tblKey) return { prefix: '', replaceStart: cursor, items: [] };
    const prefix = dotMatch[2];
    const replaceStart = cursor - prefix.length;
    const pLower = prefix.toLowerCase();
    const items: SqlSuggestion[] = schema[tblKey]
      .filter((col) => col.toLowerCase().startsWith(pLower))
      .map((col) => ({ label: col, kind: 'column', detail: tblKey }));
    return { prefix, replaceStart, items };
  }

  const wordMatch = /([A-Za-z_][A-Za-z0-9_]*)$/.exec(before);
  const prefix = wordMatch ? wordMatch[1] : '';
  const replaceStart = cursor - prefix.length;
  const ctxBefore = before.slice(0, replaceStart);

  const afterFromJoin = /\b(?:FROM|JOIN)\s*$/i.test(ctxBefore);
  const afterClause = /\b(?:SELECT|WHERE|ORDER\s+BY|GROUP\s+BY|HAVING|ON|AND|OR)\s*(?:[\w*,\s()+-]*,\s*)?$/i.test(ctxBefore);

  if (prefix.length < 2 && !afterFromJoin) {
    return { prefix, replaceStart, items: [] };
  }

  const pLower = prefix.toLowerCase();
  const matches = (label: string) => label.toLowerCase().startsWith(pLower) && label.toLowerCase() !== pLower;

  const tables = Object.keys(schema);
  const activeTables = referencedTables(sql, schema);
  const priorityCols = activeTables.length > 0
    ? activeTables.flatMap((t) => schema[t].map((col) => ({ col, tbl: t })))
    : tables.flatMap((t) => schema[t].map((col) => ({ col, tbl: t })));

  const seenCols = new Set<string>();
  const uniqueColSuggestions: SqlSuggestion[] = [];
  for (const { col, tbl } of priorityCols) {
    if (!seenCols.has(col.toLowerCase()) && matches(col)) {
      seenCols.add(col.toLowerCase());
      uniqueColSuggestions.push({ label: col, kind: 'column', detail: tbl });
    }
  }
  if (activeTables.length > 0) {
    for (const t of tables) {
      for (const col of schema[t]) {
        if (!seenCols.has(col.toLowerCase()) && matches(col)) {
          seenCols.add(col.toLowerCase());
          uniqueColSuggestions.push({ label: col, kind: 'column', detail: t });
        }
      }
    }
  }

  const tableSuggestions: SqlSuggestion[] = tables
    .filter(matches)
    .map((t) => ({ label: t, kind: 'table' }));
  const fnSuggestions: SqlSuggestion[] = SQL_FUNCTIONS
    .filter(matches)
    .map((fn) => ({ label: fn, kind: 'function' }));
  const kwSuggestions: SqlSuggestion[] = SQL_KEYWORDS
    .filter(matches)
    .map((kw) => ({ label: kw, kind: 'keyword' }));

  const ordered = afterFromJoin
    ? [...tableSuggestions, ...kwSuggestions]
    : afterClause
      ? [...uniqueColSuggestions, ...fnSuggestions, ...tableSuggestions, ...kwSuggestions]
      : [...kwSuggestions, ...fnSuggestions, ...tableSuggestions, ...uniqueColSuggestions];

  return { prefix, replaceStart, items: ordered.slice(0, 8) };
}

/** Aplica indentação de 2 espaços com Tab ou remove até 2 espaços com Shift+Tab (linha única ou seleção). */
export function applyTabIndent(
  value: string,
  start: number,
  end: number,
  shift: boolean,
): { value: string; start: number; end: number } {
  if (!shift && start === end) {
    const next = value.slice(0, start) + '  ' + value.slice(end);
    return { value: next, start: start + 2, end: start + 2 };
  }

  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const lineEndRaw = value.indexOf('\n', end);
  const lineEnd = lineEndRaw === -1 ? value.length : lineEndRaw;
  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');

  let firstDelta = 0;
  let totalDelta = 0;
  const updated = lines.map((line, idx) => {
    if (!shift) {
      if (idx === 0) firstDelta = 2;
      totalDelta += 2;
      return '  ' + line;
    }
    const remove = line.startsWith('  ') ? 2 : line.startsWith(' ') ? 1 : 0;
    if (idx === 0) firstDelta = -remove;
    totalDelta -= remove;
    return line.slice(remove);
  });

  const next = value.slice(0, lineStart) + updated.join('\n') + value.slice(lineEnd);
  return {
    value: next,
    start: Math.max(lineStart, start + firstDelta),
    end: Math.max(lineStart, end + totalDelta),
  };
}

/** Fecha automaticamente aspas simples ou parênteses envolvendo seleção quando houver. */
export function applyAutoClose(
  value: string,
  start: number,
  end: number,
  openChar: "'" | '(',
): { value: string; cursor: number; selectionEnd?: number } {
  const closeChar = openChar === '(' ? ')' : "'";
  if (start === end && value[end] === closeChar && openChar === "'") {
    return { value, cursor: end + 1 };
  }
  const selected = value.slice(start, end);
  const next = value.slice(0, start) + openChar + selected + closeChar + value.slice(end);
  if (selected.length > 0) {
    return { value: next, cursor: start + 1, selectionEnd: end + 1 };
  }
  return { value: next, cursor: start + 1 };
}

/** Mantém a indentação da linha atual ao pressionar Enter. */
export function applyEnterIndent(value: string, start: number, end: number): { value: string; cursor: number } {
  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const indentMatch = /^[ \t]*/.exec(value.slice(lineStart, start));
  const indent = indentMatch ? indentMatch[0] : '';
  const next = value.slice(0, start) + '\n' + indent + value.slice(end);
  return { value: next, cursor: start + 1 + indent.length };
}

/** Substitui o prefixo digitado pela sugestão escolhida. */
export function applySuggestion(
  value: string,
  replaceStart: number,
  cursor: number,
  label: string,
): { value: string; cursor: number } {
  const next = value.slice(0, replaceStart) + label + value.slice(cursor);
  return { value: next, cursor: replaceStart + label.length };
}

/** Decide a ação da tecla Tab conforme popup aberto, Esc prévio (para sair do editor) ou indentação. */
export function resolveTabAction(opts: {
  showPopup: boolean;
  escArmed: boolean;
}): 'accept-suggestion' | 'release-focus' | 'indent' {
  if (opts.showPopup) return 'accept-suggestion';
  if (opts.escArmed) return 'release-focus';
  return 'indent';
}
