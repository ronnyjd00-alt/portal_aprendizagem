import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { getColumnNames, getSchemaColumns, getTableNames } from '../src/engine/sql';
import { getDatasetSql } from '../src/content/sql/w1/schema-i18n';
import { checkQuery } from '../src/engine/sqlCore';
import {
  applyAutoClose,
  applyEnterIndent,
  applySuggestion,
  applyTabIndent,
  findMatchingParen,
  getSuggestions,
  resolveTabAction,
  tokenizeSql,
} from '../src/components/sql-editor/tokenizer';

let SQL: SqlJsStatic;
beforeAll(async () => {
  SQL = await initSqlJs();
});

describe('schema i18n do editor SQL', () => {
  it('devolve tabelas e colunas no idioma correto (pt/en/es)', () => {
    expect(getTableNames('pt')).toEqual(['clientes', 'produtos', 'pedidos']);
    expect(getTableNames('en')).toEqual(['customers', 'products', 'orders']);
    expect(getTableNames('es')).toEqual(['clientes', 'productos', 'pedidos']);

    expect(getColumnNames('produtos', 'pt')).toContain('preco');
    expect(getColumnNames('products', 'en')).toContain('price');
    expect(getColumnNames('productos', 'es')).toContain('precio');
  });
});

describe('tokenizador SQL (pt, en, es)', () => {
  it('classifica palavra-chave, função, tabela, coluna, texto, número, comentário e desconhecido', () => {
    const schemaPt = getSchemaColumns('pt');
    const tokens = tokenizeSql(
      "-- café\nSELECT COUNT(nome), preco, desconhecida FROM produtos WHERE preco > 5 AND cidade = 'Recife'",
      schemaPt,
    ).filter((t) => t.type !== 'whitespace');

    const byVal = (v: string) => tokens.find((t) => t.value === v)?.type;
    expect(byVal('-- café')).toBe('comment');
    expect(byVal('SELECT')).toBe('keyword');
    expect(byVal('COUNT')).toBe('function');
    expect(byVal('nome')).toBe('column');
    expect(byVal('produtos')).toBe('table');
    expect(byVal('preco')).toBe('column');
    expect(byVal('desconhecida')).toBe('plain');
    expect(byVal('5')).toBe('number');
    expect(byVal("'Recife'")).toBe('string');
  });

  it('reconhece tabelas e colunas em inglês e espanhol sem marcar português como tabela', () => {
    const enTokens = tokenizeSql('SELECT name, price FROM products WHERE produtos > 0', getSchemaColumns('en'));
    expect(enTokens.find((t) => t.value === 'products')?.type).toBe('table');
    expect(enTokens.find((t) => t.value === 'price')?.type).toBe('column');
    expect(enTokens.find((t) => t.value === 'produtos')?.type).toBe('plain');

    const esTokens = tokenizeSql('SELECT nombre, existencias FROM productos', getSchemaColumns('es'));
    expect(esTokens.find((t) => t.value === 'productos')?.type).toBe('table');
    expect(esTokens.find((t) => t.value === 'existencias')?.type).toBe('column');
  });
});

describe('autocompletar, Tab acessível e integridade no corretor', () => {
  it('sugere tabelas após FROM e prioriza colunas da tabela selecionada', () => {
    const schemaEn = getSchemaColumns('en');
    const afterFrom = getSuggestions('SELECT * FROM ', 'SELECT * FROM '.length, schemaEn);
    expect(afterFrom.items.some((s) => s.kind === 'table' && s.label === 'products')).toBe(true);

    const sql = 'SELECT pr FROM products';
    const res = getSuggestions(sql, 'SELECT pr'.length, schemaEn);
    expect(res.items[0]).toMatchObject({ label: 'price', kind: 'column', detail: 'products' });
  });

  it('Tab aceita sugestão, indenta, Shift+Tab desindenta e Esc+Tab libera o foco sem prender o usuário', () => {
    expect(resolveTabAction({ showPopup: true, escArmed: false })).toBe('accept-suggestion');
    expect(resolveTabAction({ showPopup: false, escArmed: false })).toBe('indent');
    expect(resolveTabAction({ showPopup: false, escArmed: true })).toBe('release-focus');

    const accepted = applySuggestion('SELECT pr FROM products', 7, 9, 'price');
    expect(accepted.value).toBe('SELECT price FROM products');

    const ind = applyTabIndent('SELECT 1\nFROM a', 0, 15, false);
    expect(ind.value).toBe('  SELECT 1\n  FROM a');
    const unind = applyTabIndent(ind.value, 0, ind.value.length, true);
    expect(unind.value).toBe('SELECT 1\nFROM a');

    const closed = applyAutoClose('COUNT', 5, 5, '(');
    expect(closed.value).toBe('COUNT()');
    expect(findMatchingParen('COUNT(nome)', 5)).toEqual([5, 10]);

    const enter = applyEnterIndent('  SELECT nome', 13, 13);
    expect(enter.value).toBe('  SELECT nome\n  ');
  });

  it('texto editado via sugestão e Tab chega íntegro para aprovação no checkQuery em inglês e espanhol', () => {
    const base = 'SELECT na, price FROM products';
    const edited = applySuggestion(base, 7, 9, 'name').value;
    expect(edited).toBe('SELECT name, price FROM products');

    const checkEn = checkQuery(SQL, getDatasetSql('en'), edited, 'SELECT name, price FROM products');
    expect(checkEn.correct).toBe(true);

    const checkEs = checkQuery(
      SQL,
      getDatasetSql('es'),
      applySuggestion('SELECT no, precio FROM productos', 7, 9, 'nombre').value,
      'SELECT nombre, precio FROM productos',
    );
    expect(checkEs.correct).toBe(true);
  });
});
