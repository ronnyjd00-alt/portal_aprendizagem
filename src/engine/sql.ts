// Carrega o SQLite (WebAssembly) no navegador sob demanda: zero peso no bundle inicial.
import type { SqlJsStatic } from 'sql.js';
import { getDatasetSql, LOCALE_NAMES, tableNames } from '../content/sql/w1/schema-i18n';
import type { ContentLang } from '../content/sql/w1/i18n';
import { checkLessonQuery } from './transfer';
import { runQuery } from './sqlCore';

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
const CANONICAL_COLUMNS: Record<string, string[]> = {
  clientes: ['id', 'nome', 'cidade', 'email', 'idade'],
  produtos: ['id', 'nome', 'categoria', 'preco', 'estoque'],
  pedidos: ['id', 'cliente_id', 'produto_id', 'quantidade', 'data', 'status'],
};

export function getTableNames(targetLang: ContentLang = lang): string[] {
  return tableNames(targetLang);
}

/** Mapa de tabela → colunas no idioma especificado (ou idioma ativo do motor SQL). */
export function getSchemaColumns(targetLang: ContentLang = lang): Record<string, string[]> {
  const names = LOCALE_NAMES[targetLang].names;
  const out: Record<string, string[]> = {};
  for (const [tbl, cols] of Object.entries(CANONICAL_COLUMNS)) {
    const locTbl = names[tbl] ?? tbl;
    out[locTbl] = cols.map((c) => names[c] ?? c);
  }
  return out;
}

/** Lista de colunas do banco no idioma atual (opcionalmente filtrada por tabela). */
export function getColumnNames(table?: string, targetLang: ContentLang = lang): string[] {
  const schema = getSchemaColumns(targetLang);
  if (table) {
    const lower = table.toLowerCase();
    const hit = Object.entries(schema).find(([k]) => k.toLowerCase() === lower);
    return hit ? [...hit[1]] : [];
  }
  const seen = new Set<string>();
  for (const cols of Object.values(schema)) {
    for (const c of cols) seen.add(c);
  }
  return Array.from(seen);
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

export async function check(query: string, solution: string, ordered?: boolean, lessonId?: string) {
  return checkLessonQuery(await loadSql(), lang, query, solution, ordered, lessonId);
}

export async function tablePreview(table: string) {
  return runQuery(await loadSql(), getDatasetSql(lang), `SELECT * FROM ${table}`);
}
