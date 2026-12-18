// Carrega o SQLite (WebAssembly) no navegador sob demanda: zero peso no bundle inicial.
import type { SqlJsStatic } from 'sql.js';
import { getDatasetSql, tableNames } from '../content/sql/w1/schema-i18n';
import type { ContentLang } from '../content/sql/w1/i18n';
import { checkQuery, runQuery } from './sqlCore';

let loading: Promise<SqlJsStatic> | null = null;

/** Idioma do banco do café (nomes de tabelas e colunas). Padrão pt = comportamento antigo.
 *  Quem usa as lições de `content/sql/w1` (getWorld1) deve chamar setSqlLang com o idioma da pessoa. */
let lang: ContentLang = 'pt';
export function setSqlLang(next: ContentLang) {
  lang = next;
}
export function getSqlLang(): ContentLang {
  return lang;
}
export function getTableNames(): string[] {
  return tableNames(lang);
}

export function loadSql(): Promise<SqlJsStatic> {
  if (!loading) {
    loading = Promise.all([
      import('sql.js'),
      import('sql.js/dist/sql-wasm-browser.wasm?url'),
    ]).then(([{ default: initSqlJs }, { default: wasmUrl }]) =>
      initSqlJs({ locateFile: () => wasmUrl }),
    );
  }
  return loading;
}

export async function run(query: string) {
  return runQuery(await loadSql(), getDatasetSql(lang), query);
}

export async function check(query: string, solution: string, ordered?: boolean) {
  return checkQuery(await loadSql(), getDatasetSql(lang), query, solution, ordered);
}

export async function tablePreview(table: string) {
  return runQuery(await loadSql(), getDatasetSql(lang), `SELECT * FROM ${table}`);
}
