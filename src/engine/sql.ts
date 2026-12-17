// Carrega o SQLite (WebAssembly) no navegador uma única vez. Roda 100% no aparelho do aluno: custo de servidor zero.
import initSqlJs from 'sql.js';
import type { SqlJsStatic } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { DATASET_SQL } from '../content/sql/dataset';
import { checkQuery, runQuery } from './sqlCore';

let loading: Promise<SqlJsStatic> | null = null;

export function loadSql(): Promise<SqlJsStatic> {
  if (!loading) loading = initSqlJs({ locateFile: () => wasmUrl });
  return loading;
}

export async function run(query: string) {
  return runQuery(await loadSql(), DATASET_SQL, query);
}

export async function check(query: string, solution: string, ordered?: boolean) {
  return checkQuery(await loadSql(), DATASET_SQL, query, solution, ordered);
}

export async function tablePreview(table: string) {
  return runQuery(await loadSql(), DATASET_SQL, `SELECT * FROM ${table}`);
}
