import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { PLACEMENT, placementStart } from '../src/content/sql/placement';
import { DATASET_SQL } from '../src/content/sql/dataset';
import { runQuery } from '../src/engine/sqlCore';
import { CONTENT_LANGS } from '../src/content/sql/w1/i18n';

let SQL: SqlJsStatic;
beforeAll(async () => { SQL = await initSqlJs(); });

describe('teste de nível do SQL', () => {
  for (const q of PLACEMENT) {
    it(`fase ${q.phase}: a opção certa bate com o resultado`, () => {
      const r = runQuery(SQL, DATASET_SQL, q.sql);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      const got = 'rows' in q.expect ? String(r.result.rows.length) : String(r.result.rows[0][0]);
      const want = 'rows' in q.expect ? String(q.expect.rows) : q.expect.cell;
      expect(got).toBe(want);
      expect(q.options[q.correct]).toBe(want);
      for (const l of CONTENT_LANGS) expect(q.ask[l].length).toBeGreaterThan(5);
    });
  }
  it('começa na fase do primeiro erro', () => {
    expect(placementStart([])).toBe(1);
    expect(placementStart([1, 1, 3, 1])).toBe(10);
    expect(placementStart(PLACEMENT.map((q) => q.correct))).toBe(19);
  });
});
