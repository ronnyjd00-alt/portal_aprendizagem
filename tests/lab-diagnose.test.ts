import { beforeAll, describe, expect, it } from 'vitest';
import init, { type SqlJsStatic } from 'sql.js';
import data from '../handoffs/2026-12-19-claude-missoes-v2/missoes.json';
import { VARIANTS, baseSql, diagnoseSql, loadState, saveState, ADAPTIVE_KEY } from '../src/lab/adaptive';
import { runQuery, compareResults } from '../src/engine/sqlCore';

let SQL: SqlJsStatic;
beforeAll(async () => { SQL = await init(); });
const res = (setup: string, q: string) => { const r = runQuery(SQL, setup, q); if (!r.ok) throw new Error(r.error); return r.result; };

describe('diagnóstico específico', () => {
  it('LEFT JOIN com filtro da direita no WHERE', () => {
    expect(diagnoseSql("SELECT c.id FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.status = 'pago'")?.code).toBe('left_join_where');
    expect(diagnoseSql('SELECT c.id FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.id IS NULL')).toBeUndefined();
  });
  it('COUNT(*) com LEFT JOIN, agregado no WHERE, HAVING sem agregado e = NULL', () => {
    expect(diagnoseSql('SELECT c.id, COUNT(*) FROM clientes c LEFT JOIN pedidos p ON p.cliente_id=c.id GROUP BY c.id')?.code).toBe('count_star_left');
    expect(diagnoseSql('SELECT x FROM t WHERE COUNT(*) > 2 GROUP BY x')?.code).toBe('agg_in_where');
    expect(diagnoseSql("SELECT x, COUNT(*) FROM t GROUP BY x HAVING x = 'a'")?.code).toBe('having_no_agg');
    expect(diagnoseSql('SELECT * FROM t WHERE y = NULL')?.code).toBe('null_eq');
    expect(diagnoseSql("SELECT * FROM t WHERE y = 'NULL'")).toBeUndefined();
  });
  it('duplicatas, empates e colunas, com uma linha divergente só da base pública', () => {
    const v = VARIANTS.find((x) => x.id === 'v-wh-academia')!;
    const main = baseSql(v, 'main');
    const tie = v.counterexamples.at(-1)!.sql;
    const got = res(main, tie), exp = res(main, v.solution);
    if (!compareResults(got, exp, true).correct) expect(diagnoseSql(tie, got, exp, true)?.code).toBe('ties');
    const star = v.counterexamples[0].sql;
    const d = diagnoseSql(star, res(main, star), exp, true);
    expect(d?.row).toBeDefined();
    const a = data.missoes[0];
    const a2 = a.decisoes.find((x) => x.id === 'a2')!;
    const one = 'SELECT c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.id IS NULL';
    expect(diagnoseSql(one, res(a.bases_sql.main, one), res(a.bases_sql.main, a2.solucao!))?.code).toBe('columns');
  });
  it('não acusa erro em SQL equivalente das missões', () => {
    for (const m of data.missoes) for (const d of m.decisoes) for (const q of [d.solucao, ...(d.alternativas || [])].filter(Boolean) as string[]) {
      const code = diagnoseSql(q)?.code;
      expect(['left_join_where', 'agg_in_where', 'null_eq', 'having_no_agg', 'count_star_left'], `${d.id}: ${q}`).not.toContain(code);
    }
  });
  it('cada erro das missões é rejeitado por alguma base, e o relatório diz qual', () => {
    const report: string[] = [];
    for (const m of data.missoes) for (const d of m.decisoes) for (const w of d.erradas || []) {
      const by = (['main', 'hidden', 'extra'] as const).filter((b) => { const r = runQuery(SQL, m.bases_sql[b], w.sql); return !r.ok || !compareResults(r.result, res(m.bases_sql[b], d.solucao!), !!d.ordered).correct; });
      expect(by.length, `${d.id}: ${w.sql}`).toBeGreaterThan(0);
      report.push(`${d.id} ${by.join('+')}`);
    }
    expect(report.length).toBeGreaterThan(10);
  });
});

describe('armazenamento', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };
  it('sem espaço ou sem storage não quebra', () => {
    const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } };
    expect(saveState({ v: 2, attempts: [], skipped: [] }, full)).toBe(false);
    expect(loadState({ getItem: () => { throw new Error('denied'); }, setItem: () => {} }).attempts).toEqual([]);
  });
  it('lê formato da rodada 3, soma o registro antigo sem duplicar e não grava SQL bruto', () => {
    const s = mem();
    s.setItem('portal.laboratorio.v2', JSON.stringify({ a1: 'De primeira' }));
    s.setItem(ADAPTIVE_KEY, JSON.stringify([{ decisionId: 'a2', at: '2026-12-19T12:00:00Z', correct: true, hintsUsed: 0, basesPassed: ['main', 'hidden'] }]));
    const st = loadState(s);
    expect(st.attempts.map((a) => a.decisionId).sort()).toEqual(['a1', 'a2']);
    saveState(st, s);
    const again = loadState(s);
    expect(again.attempts).toHaveLength(2);
    expect(s.m.get(ADAPTIVE_KEY)).not.toMatch(/select/i);
  });
});
