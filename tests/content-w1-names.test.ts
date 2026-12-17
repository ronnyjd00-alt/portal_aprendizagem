import { describe, it, expect } from 'vitest';
import { W1_LESSONS } from '../src/content/sql/w1';
import { LESSON_NAMES, LOCALE_NAMES } from '../src/content/sql/w1/schema-i18n';

/** Todo apelido (AS nome) usado no SQL das lições precisa ter tradução registrada em en e es
 *  (pode ser igual ao original). Registre em src/content/sql/w1/names-NN.ts. */
describe('apelidos das consultas têm tradução', () => {
  for (const loc of W1_LESSONS) {
    it(`fase ${loc.number}`, () => {
      const aliases = new Set<string>();
      for (const s of loc.pt.steps) {
        const qs: string[] = [];
        if (s.kind === 'concept') qs.push(s.example ?? '', s.syntax ?? '');
        if (s.kind === 'sql') qs.push(s.solution, s.starter ?? '');
        if (s.kind === 'build') qs.push(s.answer.join(' '), (s.distractors ?? []).join(' '));
        if (s.kind === 'mistake') qs.push(s.wrongCode);
        if (s.kind === 'choice') qs.push(s.code ?? '');
        for (const q of qs) for (const m of q.matchAll(/\bAS\s+([A-Za-z_][A-Za-z_0-9]*)/g)) aliases.add(m[1]);
      }
      for (const lang of ['en', 'es'] as const) {
        const known = { ...LOCALE_NAMES[lang].names, ...LESSON_NAMES[lang].names };
        const lower = new Set(Object.keys(known).map((k) => k.toLowerCase()));
        const missing = [...aliases].filter((a) => !lower.has(a.toLowerCase()) && !/^[A-Z]+$/.test(a));
        expect(missing, `${lang}: apelidos sem tradução`).toEqual([]);
      }
    });
  }
});
