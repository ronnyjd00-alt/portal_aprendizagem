import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { W1_LESSONS } from '../src/content/sql/w1';
import { CONTENT_LANGS } from '../src/content/sql/w1/i18n';
import { DATASET_SQL } from '../src/content/sql/dataset';
import { runQuery } from '../src/engine/sqlCore';
import { getDatasetSql, localizeLesson } from '../src/content/sql/w1/schema-i18n';
import type { Step } from '../src/content/types';

let SQL: SqlJsStatic;
beforeAll(async () => {
  SQL = await initSqlJs();
});

const sqlOf = (s: Step): string[] => {
  if (s.kind === 'concept') return [s.example ?? '', s.syntax ?? ''];
  if (s.kind === 'sql') return [s.solution, s.starter ?? ''];
  if (s.kind === 'build') return [s.answer.join('|'), (s.distractors ?? []).join('|')];
  if (s.kind === 'mistake') return [s.wrongCode];
  if (s.kind === 'choice') return [s.code ?? ''];
  return [];
};

describe('Mundo 1 (novo) em 3 idiomas', () => {
  it('tem lições', () => expect(W1_LESSONS.length).toBeGreaterThan(0));
  for (const loc of W1_LESSONS) {
    describe(`fase ${loc.number}`, () => {
      const pt = loc.pt;
      for (const lang of CONTENT_LANGS) {
        const lesson = loc[lang];
        describe(lang, () => {
          it('estrutura completa e termina com revisão', () => {
            expect(lesson, 'idioma faltando').toBeTruthy();
            expect(lesson.sources.length).toBeGreaterThan(0);
            expect(lesson.objectives.length).toBeGreaterThan(0);
            expect(lesson.steps.at(-1)?.kind).toBe('recap');
            const ids = lesson.steps.map((s) => s.id);
            expect(new Set(ids).size).toBe(ids.length);
          });
          it('mesmos passos, tipos e SQL do português', () => {
            expect(lesson.id).toBe(pt.id);
            expect(lesson.steps.map((s) => `${s.id}:${s.kind}`)).toEqual(pt.steps.map((s) => `${s.id}:${s.kind}`));
            lesson.steps.forEach((s, i) => expect(sqlOf(s)).toEqual(sqlOf(pt.steps[i])));
          });
          it('alternativas: 1 certa e explicação em todas', () => {
            for (const s of lesson.steps) {
              if (s.kind === 'choice' || s.kind === 'mistake') {
                expect(s.options.filter((o) => o.correct).length, s.id).toBe(1);
                for (const o of s.options) expect(o.why.length, s.id).toBeGreaterThan(10);
              }
            }
          });
          it('todo SQL executa no banco traduzido e dá o mesmo número de linhas que em português', () => {
            const ds = getDatasetSql(lang);
            const loc2 = localizeLesson(lesson, lang);
            lesson.steps.forEach((orig, i) => {
              const s = loc2.steps[i];
              const pairs: [string, string][] = [];
              if (s.kind === 'concept' && s.example && orig.kind === 'concept') pairs.push([s.example, orig.example!]);
              if (s.kind === 'sql' && orig.kind === 'sql') pairs.push([s.solution, orig.solution]);
              if (s.kind === 'build') pairs.push([s.answer.join(' '), s.answer.join(' ')]);
              for (const [q] of pairs) {
                const r = runQuery(SQL, ds, q);
                expect(r.ok, `${lang} ${s.id}: ${q} ${JSON.stringify(r)}`).toBe(true);
                if (r.ok && s.kind === 'sql') expect(r.result.rows.length, `${lang} ${s.id}`).toBeGreaterThan(0);
              }
              if (s.kind === 'sql' && orig.kind === 'sql') {
                const a = runQuery(SQL, DATASET_SQL, orig.solution);
                const b = runQuery(SQL, ds, s.solution);
                if (a.ok && b.ok) expect(b.result.rows.length, `${lang} ${s.id} linhas`).toBe(a.result.rows.length);
              }
            });
          });
        });
      }
    });
  }
});
