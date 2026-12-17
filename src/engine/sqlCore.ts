// Núcleo do corretor de SQL. Não depende do navegador, para poder ser testado no Node.
import type { SqlJsStatic, Database } from 'sql.js';

export interface QueryResult {
  columns: string[];
  rows: (string | number | null)[][];
}

export type RunOutcome = { ok: true; result: QueryResult } | { ok: false; error: string };

export type CheckOutcome =
  | { correct: true; result: QueryResult }
  | { correct: false; result?: QueryResult; reason: string };

const BLOCKED = /(^|;)\s*(insert|update|delete|drop|alter|create|attach|detach|pragma|vacuum|replace)\b/i;

export function freshDb(SQL: SqlJsStatic, setupSql: string): Database {
  const db = new SQL.Database();
  db.run(setupSql);
  return db;
}

/** Executa uma consulta num banco novo (o aluno nunca "estraga" os dados). */
export function runQuery(SQL: SqlJsStatic, setupSql: string, query: string): RunOutcome {
  const trimmed = query.trim();
  if (!trimmed) return { ok: false, error: 'Escreva uma consulta antes de executar.' };
  if (BLOCKED.test(stripStrings(trimmed))) {
    return { ok: false, error: 'Neste mundo usamos só consultas de leitura (SELECT). Comandos que alteram dados chegam no Mundo 4!' };
  }
  const db = freshDb(SQL, setupSql);
  try {
    const res = db.exec(trimmed);
    if (res.length === 0) return { ok: true, result: { columns: [], rows: [] } };
    const last = res[res.length - 1];
    return { ok: true, result: { columns: last.columns, rows: last.values as QueryResult['rows'] } };
  } catch (e) {
    return { ok: false, error: friendlyError(String((e as Error).message ?? e)) };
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
      reason: `Sua consulta trouxe ${got.columns.length} coluna(s), mas o desafio pede ${expected.columns.length}: ${expected.columns.join(', ')}.`,
    };
  }
  if (got.rows.length !== expected.rows.length) {
    return {
      correct: false,
      result: got,
      reason: `Vieram ${got.rows.length} linha(s), mas o esperado são ${expected.rows.length}. Confira o filtro.`,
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
        reason: sameSet
          ? 'Os dados estão certos, mas a ordem não. Confira o ORDER BY (ASC ou DESC?).'
          : 'Algumas linhas têm valores diferentes do esperado. Confira as colunas e o filtro.',
      };
    }
  } else if ([...a].sort().join('|') !== [...b].sort().join('|')) {
    return { correct: false, result: got, reason: 'Algumas linhas têm valores diferentes do esperado. Confira as colunas e o filtro.' };
  }
  return { correct: true, result: got };
}

export function checkQuery(SQL: SqlJsStatic, setupSql: string, query: string, solution: string, ordered = false): CheckOutcome {
  const mine = runQuery(SQL, setupSql, query);
  if (!mine.ok) return { correct: false, reason: mine.error };
  const official = runQuery(SQL, setupSql, solution);
  if (!official.ok) throw new Error(`Solução oficial inválida: ${official.error}`);
  return compareResults(mine.result, official.result, ordered);
}

/** Traduz os erros do SQLite para algo acolhedor e acionável. */
export function friendlyError(msg: string): string {
  let m: RegExpMatchArray | null;
  if ((m = msg.match(/no such column: (.+)/))) return `A coluna "${m[1]}" não existe. Confira o nome (sem acento? singular ou plural?) na aba Tabelas.`;
  if ((m = msg.match(/no such table: (.+)/))) return `A tabela "${m[1]}" não existe. As tabelas são: clientes, produtos e pedidos.`;
  if ((m = msg.match(/near "(.+?)": syntax error/))) return `Erro de sintaxe perto de "${m[1]}". Falta uma vírgula, aspas ou alguma palavra está no lugar errado?`;
  if (/incomplete input/.test(msg)) return 'A consulta parece incompleta. Faltou fechar aspas ou parênteses?';
  if (/misuse of aggregate/.test(msg)) return 'Funções como COUNT e SUM não podem ir no WHERE. Para filtrar grupos, use HAVING.';
  if (/ambiguous column/.test(msg)) return 'Essa coluna existe em mais de uma tabela. Diga de qual tabela ela é (ex.: clientes.id).';
  return `O banco respondeu: ${msg}`;
}
