import { beforeAll, describe, expect, it } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { gradeSql } from '../src/features/learn/grade';
import { sqlCases } from '../src/features/learn/content/sqlCases';
import type { Activity } from '../src/features/learn/types';

let SQL: SqlJsStatic;
beforeAll(async () => { SQL = await initSqlJs(); });
const act = (id: string) => sqlCases.flatMap((p) => p.activities).find((a) => a.id === id) as Extract<Activity, { kind: 'sql' }>;
const W = "p.data BETWEEN '2026-03-01' AND '2026-05-31'";
const VALID = `(p.mandante_id = e.id OR p.visitante_id = e.id) AND p.tipo = 'oficial' AND p.status = 'realizada' AND ${W}`;

describe('caso da liga (sq-9)', () => {
  const a = () => act('sq-9-b');
  it('referência passa; NOT EXISTS e LEFT JOIN equivalentes passam', () => {
    for (const q of [
      a().solution,
      `SELECT e.id, e.nome FROM equipes e WHERE EXISTS (SELECT 1 FROM inscricoes i WHERE i.equipe_id = e.id AND i.temporada = 2026) AND NOT EXISTS (SELECT 1 FROM partidas p WHERE ${VALID})`,
      `SELECT DISTINCT e.id, e.nome FROM equipes e JOIN inscricoes i ON i.equipe_id = e.id AND i.temporada = 2026 LEFT JOIN partidas p ON ${VALID} WHERE p.id IS NULL`,
      `SELECT e.id, e.nome FROM equipes e LEFT JOIN partidas p ON ${VALID} WHERE p.id IS NULL AND e.id IN (SELECT equipe_id FROM inscricoes WHERE temporada = 2026)`,
      `SELECT e.id, e.nome FROM equipes e WHERE e.id IN (SELECT equipe_id FROM inscricoes WHERE temporada = 2026) AND e.id NOT IN (SELECT mandante_id FROM partidas p WHERE tipo='oficial' AND status='realizada' AND data BETWEEN '2026-03-01' AND '2026-05-31' UNION SELECT visitante_id FROM partidas p WHERE tipo='oficial' AND status='realizada' AND data BETWEEN '2026-03-01' AND '2026-05-31')`,
    ]) { const g = gradeSql(SQL, a(), q); expect(g.ok, g.message + ' :: ' + q).toBe(true); }
  });
  it('erros plausíveis reprovam com a causa explicada', () => {
    for (const w of a().wrong!) { const g = gradeSql(SQL, a(), w.sql); expect(g.ok, w.why).toBe(false); expect(g.message).toContain(w.why); }
  });
  it('resposta literal que passa na base visível falha em outra base', () => {
    const lit = "SELECT 3, 'Tubarões' UNION ALL SELECT 4, 'Falcões' UNION ALL SELECT 5, 'Águias' UNION ALL SELECT 7, 'Corujas'";
    const g = gradeSql(SQL, a(), lit);
    expect(g.basesPassed).toEqual(['main']); expect(g.ok).toBe(false);
    expect(g.message).not.toMatch(/Eva|Zé|Ana FC/); // não vaza dados reservados
  });
  it('variações que erram só em fronteira/NULL/homônimo/duplicata são pegas', () => {
    const bad: [string, string][] = [
      ['fronteira exclusiva', a().solution.replace("BETWEEN '2026-03-01' AND '2026-05-31'", "> '2026-03-01' AND p.data < '2026-05-31'")],
      ['ignora status', a().solution.replace(" AND p.status = 'realizada'", '')],
      ['ignora tipo', a().solution.replace(" AND p.tipo = 'oficial'", '')],
      ['agrupa por nome', "SELECT MIN(e.id), e.nome FROM equipes e WHERE e.id IN (SELECT equipe_id FROM inscricoes WHERE temporada = 2026) AND NOT EXISTS (SELECT 1 FROM partidas p WHERE " + VALID + ") GROUP BY e.nome"],
      ['duplica quem tem 2 inscrições', `SELECT e.id, e.nome FROM equipes e JOIN inscricoes i ON i.equipe_id = e.id AND i.temporada = 2026 WHERE NOT EXISTS (SELECT 1 FROM partidas p WHERE ${VALID})`],
      ['esquece temporada', a().solution.replace(' WHERE temporada = 2026', '')],
      ['devolve tudo', 'SELECT id, nome FROM equipes'],
      ['vazio', 'SELECT id, nome FROM equipes WHERE 1 = 0'],
    ];
    for (const [name, q] of bad) expect(gradeSql(SQL, a(), q).ok, name).toBe(false);
  });
  it('limites: consulta infinita não trava e várias instruções são recusadas', () => {
    const t = Date.now();
    const g = gradeSql(SQL, a(), 'WITH RECURSIVE r(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM r) SELECT n, n FROM r');
    expect(g.ok).toBe(false); expect(Date.now() - t).toBeLessThan(15000);
    expect(gradeSql(SQL, a(), 'DELETE FROM equipes').ok).toBe(false);
    expect(gradeSql(SQL, a(), 'SELECT 1; SELECT 2').ok).toBe(false);
  });
});

describe('transferência: locadora (sq-10)', () => {
  const a = () => act('sq-10-b');
  it('referência e equivalentes passam, na ordem pedida', () => {
    const ok = [
      a().solution,
      "SELECT c.id, c.nome, n FROM clientes c JOIN (SELECT cliente_id, COUNT(*) AS n FROM alugueis WHERE devolvido_em IS NULL AND tipo = 'pago' AND vence_em < '2026-12-01' GROUP BY cliente_id) x ON x.cliente_id = c.id ORDER BY n DESC, c.id",
      "SELECT c.id, c.nome, COUNT(a.id) AS n FROM clientes c INNER JOIN alugueis a ON a.cliente_id = c.id WHERE a.tipo <> 'cortesia' AND a.devolvido_em IS NULL AND a.vence_em < '2026-12-01' GROUP BY c.id ORDER BY n DESC, c.id ASC",
    ];
    for (const q of ok) { const g = gradeSql(SQL, a(), q); expect(g.ok, g.message + q).toBe(true); }
  });
  it('erros plausíveis reprovam; empate e ordem importam', () => {
    for (const w of a().wrong!) { const g = gradeSql(SQL, a(), w.sql); expect(g.ok, w.why).toBe(false); expect(g.message).toContain(w.why); }
    expect(gradeSql(SQL, a(), a().solution.replace('COUNT(*) DESC, c.id', 'COUNT(*) DESC, c.id DESC')).ok).toBe(false);
    expect(gradeSql(SQL, a(), a().solution.replace('ORDER BY COUNT(*) DESC, c.id', 'ORDER BY c.id')).ok).toBe(false);
    expect(gradeSql(SQL, a(), a().solution.replace("a.tipo = 'pago'", "a.tipo IS NOT NULL")).ok).toBe(false);
  });
  it('literal e "sem NULL" não passam por sorte', () => {
    expect(gradeSql(SQL, a(), "SELECT 1, 'Iara', 2 UNION ALL SELECT 3, 'Iara', 1").ok).toBe(false);
    expect(gradeSql(SQL, a(), a().solution.replace("vence_em <", "vence_em IS NOT NULL AND a.vence_em >= '0000' AND a.vence_em <")).ok).toBe(true); // redundante, mas equivalente
  });
});
