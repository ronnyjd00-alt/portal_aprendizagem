// Núcleo do corretor de SQL. Não depende do navegador, para poder ser testado no Node.
import type { SqlJsStatic, Database } from 'sql.js';

export interface QueryResult {
  columns: string[];
  rows: (string | number | null)[][];
}

/** Mensagem traduzível: a chave fica em src/i18n (sql.*). */
export interface Msg {
  key: 'sql.empty' | 'sql.readOnly' | 'sql.noColumn' | 'sql.noTable' | 'sql.syntax' | 'sql.incomplete' | 'sql.aggregate' | 'sql.ambiguous' | 'sql.raw' | 'sql.cols' | 'sql.rows' | 'sql.order' | 'sql.values';
  vars?: Record<string, string | number>;
}

export type RunOutcome = { ok: true; result: QueryResult } | { ok: false; error: Msg };

export type CheckOutcome =
  | { correct: true; result: QueryResult }
  | { correct: false; result?: QueryResult; reason: Msg };

const BLOCKED = /(^|;)\s*(insert|update|delete|drop|alter|create|attach|detach|pragma|vacuum|replace)\b/i;

export function freshDb(SQL: SqlJsStatic, setupSql: string): Database {
  const db = new SQL.Database();
  db.run(setupSql);
  return db;
}

/** Executa uma consulta num banco novo (o aluno nunca "estraga" os dados). */
export function runQuery(SQL: SqlJsStatic, setupSql: string, query: string): RunOutcome {
  const trimmed = query.trim();
  if (!trimmed) return { ok: false, error: { key: 'sql.empty' } };
  if (BLOCKED.test(stripStrings(trimmed))) {
    return { ok: false, error: { key: 'sql.readOnly' } };
  }
  const db = freshDb(SQL, setupSql);
  try {
    const res = db.exec(trimmed);
    if (res.length === 0) return { ok: true, result: { columns: [], rows: [] } };
    const last = res[res.length - 1];
    return { ok: true, result: { columns: last.columns, rows: last.values as QueryResult['rows'] } };
  } catch (e) {
    return { ok: false, error: friendlyError(String((e as Error).message ?? e), tablesOf(setupSql)) };
  } finally {
    db.close();
  }
}

function stripStrings(sql: string): string {
  return sql.replace(/'(?:[^']|'')*'/g, "''");
}

function norm(v: string | number | null): string {
  if (v === null) return '∅';
  if (typeof v === 'number') return (Math.round(v * 100) / 100).toString();
  return v;
}

const rowKey = (r: QueryResult['rows'][number]) => r.map(norm).join('\u0001');

/** Compara o resultado do aluno com o da solução oficial. Nomes de coluna não importam; valores sim. */
export function compareResults(got: QueryResult, expected: QueryResult, ordered: boolean): CheckOutcome {
  if (got.columns.length !== expected.columns.length) {
    return {
      correct: false,
      result: got,
      reason: { key: 'sql.cols', vars: { got: got.columns.length, exp: expected.columns.length, names: expected.columns.join(', ') } },
    };
  }
  if (got.rows.length !== expected.rows.length) {
    return {
      correct: false,
      result: got,
      reason: { key: 'sql.rows', vars: { got: got.rows.length, exp: expected.rows.length } },
    };
  }
  const a = got.rows.map(rowKey);
  const b = expected.rows.map(rowKey);
  if (ordered) {
    const sameSet = [...a].sort().join('|') === [...b].sort().join('|');
    if (a.join('|') !== b.join('|')) {
      return {
        correct: false,
        result: got,
        reason: { key: sameSet ? 'sql.order' : 'sql.values' },
      };
    }
  } else if ([...a].sort().join('|') !== [...b].sort().join('|')) {
    return { correct: false, result: got, reason: { key: 'sql.values' } };
  }
  return { correct: true, result: got };
}

export function checkQuery(SQL: SqlJsStatic, setupSql: string, query: string, solution: string, ordered = false): CheckOutcome {
  const mine = runQuery(SQL, setupSql, query);
  if (!mine.ok) return { correct: false, reason: mine.error };
  const official = runQuery(SQL, setupSql, solution);
  if (!official.ok) throw new Error(`Solução oficial inválida: ${JSON.stringify(official.error)}`);
  return compareResults(mine.result, official.result, ordered);
}

function tablesOf(setupSql: string): string {
  return [...setupSql.matchAll(/CREATE TABLE (\w+)/gi)].map((m) => m[1]).join(', ');
}

/** Converte os erros do SQLite em mensagens acolhedoras e acionáveis (texto em src/i18n). */
export function friendlyError(msg: string, tables = ''): Msg {
  let m: RegExpMatchArray | null;
  if ((m = msg.match(/no such column: (.+)/))) return { key: 'sql.noColumn', vars: { x: m[1] } };
  if ((m = msg.match(/no such table: (.+)/))) return { key: 'sql.noTable', vars: { x: m[1], tables } };
  if ((m = msg.match(/near "(.+?)": syntax error/))) return { key: 'sql.syntax', vars: { x: m[1] } };
  if (/incomplete input/.test(msg)) return { key: 'sql.incomplete' };
  if (/misuse of aggregate/.test(msg)) return { key: 'sql.aggregate' };
  if (/ambiguous column/.test(msg)) return { key: 'sql.ambiguous' };
  return { key: 'sql.raw', vars: { x: msg } };
}
