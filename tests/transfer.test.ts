import { beforeAll, expect, it } from 'vitest';
import init, { type SqlJsStatic } from 'sql.js';
import { checkLessonQuery } from '../src/engine/transfer';
import { localizeSql } from '../src/content/sql/w1/schema-i18n';
import { getWorld2 } from '../src/content/sql/w1';
let SQL: SqlJsStatic;
beforeAll(async () => { SQL = await init(); });
for (const lang of ['pt','en','es'] as const) {
  it('accepts all phase 14 solutions in ' + lang, () => {
    const phase = getWorld2(lang).levels.find(x => x.lesson?.id === 'sql-w1-p14')!.lesson!;
    for (const s of phase.steps) if (s.kind === 'sql')
      expect(checkLessonQuery(SQL, lang, s.solution, s.solution, s.ordered, phase.id).correct).toBe(true);
  });
  it('rejects a list tied to the original product IDs in ' + lang, () => {
    const q = localizeSql('SELECT nome FROM produtos', lang);
    const fixed = q + ' WHERE id < 900';
    expect(checkLessonQuery(SQL,lang,fixed,q).correct).toBe(true);
    expect(checkLessonQuery(SQL,lang,fixed,q,false,'sql-w1-p14').correct).toBe(false);
  });
}
