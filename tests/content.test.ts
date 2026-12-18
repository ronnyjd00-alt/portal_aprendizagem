import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { DATASET_SQL } from '../src/content/sql/dataset';
import { runQuery, checkQuery } from '../src/engine/sqlCore';

let SQL: SqlJsStatic;
beforeAll(async () => {
  SQL = await initSqlJs();
});

describe('corretor', () => {
  it('aceita resposta equivalente escrita de outro jeito', () => {
    const r = checkQuery(SQL, DATASET_SQL, "select nome from clientes where cidade in ('Recife')", "SELECT nome FROM clientes WHERE cidade = 'Recife'");
    expect(r.correct).toBe(true);
  });
  it('ignora nome de coluna (apelido diferente)', () => {
    const r = checkQuery(SQL, DATASET_SQL, 'SELECT nome, preco*0.9 AS desconto FROM produtos', 'SELECT nome, preco * 0.9 AS promo FROM produtos');
    expect(r.correct).toBe(true);
  });
  it('acusa número de colunas errado', () => {
    const r = checkQuery(SQL, DATASET_SQL, 'SELECT * FROM clientes', 'SELECT nome FROM clientes');
    expect(r.correct).toBe(false);
    if (!r.correct) expect(r.reason).toMatch(/coluna/);
  });
  it('acusa ordem errada quando a ordem importa', () => {
    const r = checkQuery(SQL, DATASET_SQL, 'SELECT nome, preco FROM produtos ORDER BY preco ASC', 'SELECT nome, preco FROM produtos ORDER BY preco DESC', true);
    expect(r.correct).toBe(false);
    if (!r.correct) expect(r.reason).toMatch(/ordem/);
  });
  it('traduz erros e bloqueia comandos que alteram dados', () => {
    const a = runQuery(SQL, DATASET_SQL, 'SELECT nomee FROM clientes');
    expect(a.ok).toBe(false);
    if (!a.ok) expect(a.error).toMatch(/não existe/);
    const b = runQuery(SQL, DATASET_SQL, 'DELETE FROM clientes');
    expect(b.ok).toBe(false);
    const c = runQuery(SQL, DATASET_SQL, "SELECT replace(nome, 'a', 'o') FROM clientes");
    expect(c.ok).toBe(true);
  });
});
