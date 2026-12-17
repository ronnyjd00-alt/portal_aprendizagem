import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { WORLD1 } from '../src/content/sql/world1';
import { DATASET_SQL } from '../src/content/sql/dataset';
import { runQuery, checkQuery } from '../src/engine/sqlCore';

let SQL: SqlJsStatic;
beforeAll(async () => {
  SQL = await initSqlJs();
});

const lessons = WORLD1.levels.flatMap((l) => (l.lesson ? [l.lesson] : []));

describe('conteúdo do Mundo 1', () => {
  for (const lesson of lessons) {
    describe(lesson.title, () => {
      it('tem fontes oficiais, objetivos e termina com revisão', () => {
        expect(lesson.sources.length).toBeGreaterThan(0);
        expect(lesson.objectives.length).toBeGreaterThan(0);
        expect(lesson.steps.at(-1)?.kind).toBe('recap');
        const ids = lesson.steps.map((s) => s.id);
        expect(new Set(ids).size).toBe(ids.length);
      });
      for (const step of lesson.steps) {
        if (step.kind === 'concept' && step.example) {
          it(`exemplo ${step.id} executa`, () => {
            const r = runQuery(SQL, DATASET_SQL, step.example!);
            expect(r.ok, JSON.stringify(r)).toBe(true);
          });
        }
        if (step.kind === 'sql') {
          it(`solução ${step.id} executa e devolve linhas`, () => {
            const r = runQuery(SQL, DATASET_SQL, step.solution);
            expect(r.ok, JSON.stringify(r)).toBe(true);
            if (r.ok) expect(r.result.rows.length).toBeGreaterThan(0);
          });
        }
        if (step.kind === 'build') {
          it(`blocos ${step.id} formam SQL válido`, () => {
            const r = runQuery(SQL, DATASET_SQL, step.answer.join(' '));
            expect(r.ok, JSON.stringify(r)).toBe(true);
          });
        }
        if (step.kind === 'choice' || step.kind === 'mistake') {
          it(`pergunta ${step.id} tem exatamente 1 resposta certa e explicação em todas`, () => {
            expect(step.options.filter((o) => o.correct).length).toBe(1);
            for (const o of step.options) expect(o.why.length).toBeGreaterThan(10);
          });
        }
      }
    });
  }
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
    if (!r.correct) expect(r.reason.key).toBe('sql.cols');
  });
  it('acusa ordem errada quando a ordem importa', () => {
    const r = checkQuery(SQL, DATASET_SQL, 'SELECT nome, preco FROM produtos ORDER BY preco ASC', 'SELECT nome, preco FROM produtos ORDER BY preco DESC', true);
    expect(r.correct).toBe(false);
    if (!r.correct) expect(r.reason.key).toBe('sql.order');
  });
  it('traduz erros e bloqueia comandos que alteram dados', () => {
    const a = runQuery(SQL, DATASET_SQL, 'SELECT nomee FROM clientes');
    expect(a.ok).toBe(false);
    if (!a.ok) expect(a.error.key).toBe('sql.noColumn');
    const b = runQuery(SQL, DATASET_SQL, 'DELETE FROM clientes');
    expect(b.ok).toBe(false);
    const c = runQuery(SQL, DATASET_SQL, "SELECT replace(nome, 'a', 'o') FROM clientes");
    expect(c.ok).toBe(true);
  });
});
