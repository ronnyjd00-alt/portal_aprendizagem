import { beforeAll, describe, expect, it } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { gradeSql, sqlSetup } from '../src/features/learn/grade';
import { sqlPath } from '../src/features/learn/content/sql';
import type { Activity } from '../src/features/learn/types';

let SQL: SqlJsStatic;
beforeAll(async () => { SQL = await initSqlJs(); });
const acts = sqlPath.worlds.flatMap((w) => w.phases.flatMap((p) => p.activities)).filter((a): a is Extract<Activity, { kind: 'sql' }> => a.kind === 'sql');

describe('trilha SQL (caminho curto)', () => {
  it('a solução de referência passa nas três bases', () => { for (const a of acts) { const g = gradeSql(SQL, a, a.solution); expect(g.ok, a.id + ' ' + g.message).toBe(true); expect(g.basesPassed).toEqual(['main', 'hidden', 'extra']); } });
  it('exemplos errados conhecidos reprovam e trazem a explicação', () => {
    let n = 0;
    for (const a of acts) for (const w of a.wrong ?? []) { n++; const g = gradeSql(SQL, a, w.sql); expect(g.ok, a.id + ' ' + w.sql).toBe(false); expect(g.message, a.id).toContain(w.why); }
    expect(n).toBeGreaterThan(12);
  });
  it('a ordem de inserção não muda o resultado (sem depender de rowid)', () => {
    for (const a of acts) for (const b of ['main', 'hidden', 'extra'] as const) {
      const run = (rev: boolean) => { const db = new SQL.Database(); db.run(sqlSetup(a.schema, a.bases[b], rev)); const r = db.exec(a.solution); db.close(); return JSON.stringify(r[0]?.values.map((v) => JSON.stringify(v)).sort()); };
      expect(run(true), a.id + b).toBe(run(false));
    }
  });
  it('equivalentes são aceitos', () => {
    const by = (id: string) => acts.find((a) => a.id === id)!;
    const ok = (id: string, s: string) => expect(gradeSql(SQL, by(id), s).ok, s).toBe(true);
    ok('sq-1-b', "select id, valor from pedidos where valor > 60 and status = 'pago';");
    ok('sq-1-b', "SELECT id, valor FROM pedidos WHERE NOT (valor <= 60) AND status = 'pago'");
    ok('sq-2-b', 'SELECT nome FROM clientes WHERE cidade IS NULL ORDER BY nome');
    ok('sq-3-b', 'SELECT COUNT(1), COUNT(valor) FROM pedidos');
    ok('sq-4-c', "SELECT cliente_id AS c, SUM(valor) AS t FROM pedidos WHERE status = 'pago' GROUP BY cliente_id HAVING t > 150");
    ok('sq-5-c', 'SELECT c.nome, (SELECT COUNT(*) FROM pedidos p WHERE p.cliente_id = c.id) FROM clientes c');
    ok('sq-6-b', "SELECT c.nome, IFNULL(SUM(p.valor), 0) FROM clientes c LEFT JOIN pedidos p ON c.id = p.cliente_id AND p.status = 'pago' GROUP BY c.nome");
    ok('sq-6-c', "SELECT COUNT(*) FROM clientes WHERE id IN (SELECT cliente_id FROM pedidos WHERE status = 'pago')");
    ok('sq-7-b', 'WITH m AS (SELECT AVG(valor) AS a FROM pedidos) SELECT id FROM pedidos, m WHERE valor > a');
    ok('sq-8-a', 'SELECT l.nome, (SELECT COUNT(*) FROM emprestimos e WHERE e.leitor_id = l.id AND e.dias_atraso > 0) AS n FROM leitores l ORDER BY n DESC, l.nome');
  });
  it('resposta memorizada não passa; erro de sintaxe não é promovido', () => {
    const a = acts.find((x) => x.id === 'sq-1-b')!;
    expect(gradeSql(SQL, a, 'SELECT 1 AS id, 100 AS valor UNION SELECT 5, 200').ok).toBe(false);
    expect(gradeSql(SQL, a, 'SELEC id FROM pedidos').ok).toBe(false);
    expect(gradeSql(SQL, a, 'DROP TABLE pedidos').ok).toBe(false);
    expect(gradeSql(SQL, a, 'SELECT 1; SELECT 2').ok).toBe(false);
    expect(gradeSql(SQL, a, '').ok).toBe(false);
  });
});
