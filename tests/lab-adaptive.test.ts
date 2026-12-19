import { beforeAll, describe, expect, it } from 'vitest';
import init, { type SqlJsStatic } from 'sql.js';
import data from '../handoffs/2026-12-19-claude-missoes-v2/missoes.json';
import {
  ADAPTIVE_KEY, DECISIONS, VARIANTS, answerFingerprint, baseSql, dueReviews, evidenceMap, fromLabProgress,
  missionStatus, parseHistory, recommend, reviewSchedule, variantFor, type Attempt, type BaseName,
} from '../src/lab/adaptive';

const DAY = 86_400_000;
const t0 = Date.parse('2026-12-19T12:00:00Z');
const at = (days: number, min = 0) => new Date(t0 + days * DAY + min * 60_000).toISOString();
const ALL: BaseName[] = ['main', 'hidden', 'extra'];
const ok = (id: string, when = at(0), extra: Partial<Attempt> = {}): Attempt => ({ decisionId: id, at: when, correct: true, hintsUsed: 0, basesPassed: ALL, answer: 'ok-' + id, ...extra });
const bad = (id: string, when = at(0), extra: Partial<Attempt> = {}): Attempt => ({ decisionId: id, at: when, correct: false, hintsUsed: 0, basesPassed: [], answer: 'bad-' + id + when, ...extra });

describe('catálogo', () => {
  it('usa exatamente os IDs reais das 3 missões', () => {
    const real = data.missoes.flatMap((m) => m.decisoes.map((d) => `${m.id}/${d.id}/${d.fase}`));
    expect(DECISIONS.map((d) => `${d.missionId}/${d.id}/${d.fase}`)).toEqual(real);
  });
});

describe('evidência', () => {
  it('1ª tentativa, sem dica, em todas as bases = independente; em domínio novo = transferência', () => {
    const ev = evidenceMap([ok('a5'), ok('c2', at(0, 5))]);
    expect(ev.get('a5')).toBe('independente');
    expect(ev.get('c2')).toBe('transferencia');
  });
  it('dica, variante, bases incompletas ou 2ª tentativa = só assistida', () => {
    expect(evidenceMap([ok('a5', at(0), { hintsUsed: 1 })]).get('a5')).toBe('assistida');
    expect(evidenceMap([ok('a5', at(0), { basesPassed: ['main', 'hidden'] })]).get('a5')).toBe('assistida');
    expect(evidenceMap([ok('a2', at(0), { variant: true })]).get('a2')).toBe('assistida');
    // v4: escolha certa mostra contato, não domínio de SQL.
    expect(evidenceMap([ok('a1')]).get('a1')).toBe('concluida');
    expect(evidenceMap([bad('a5'), ok('a5', at(0, 1))]).get('a5')).toBe('assistida');
  });
  it('reload ou repetir a mesma resposta não gera domínio novo', () => {
    const reload = [bad('a5', at(0), { answer: 'x' }), bad('a5', at(0, 1), { answer: 'x' }), ok('a5', at(0, 2))];
    expect(evidenceMap(reload).get('a5')).toBe('assistida');
    const again = [ok('a2', at(0), { hintsUsed: 2 }), ok('a2', at(0, 3), { hintsUsed: 0 })];
    expect(evidenceMap(again).get('a2')).toBe('assistida');
  });
  it('a impressão digital ignora espaços, maiúsculas e ; final', () => {
    expect(answerFingerprint('SELECT  *\nFROM t;')).toBe(answerFingerprint('select * from t'));
    expect(answerFingerprint('select a from t')).not.toBe(answerFingerprint('select b from t'));
  });
});

describe('recomendação', () => {
  it('começa pela 1ª decisão e segue a ordem', () => {
    expect(recommend([], new Date(t0)).decisionId).toBe('a1');
    expect(recommend([ok('a1')], new Date(t0)).decisionId).toBe('a2');
  });
  it('depois de um erro oferece um caso novo com dados próprios, nunca a base escondida do desafio', () => {
    const r1 = recommend([ok('a1'), bad('a2', at(0, 1))], new Date(t0));
    expect(r1).toMatchObject({ kind: 'variante', decisionId: 'a2', itemId: 'v-join-oficina', base: 'main' });
  });
  it('não prende em loop: após 2 erros seguidos libera a próxima com apoio', () => {
    const h = [ok('a1'), bad('a2', at(0, 1)), bad('a2', at(0, 2))];
    expect(recommend(h, new Date(t0)).decisionId).toBe('a3');
    expect(missionStatus(h)[0].postponed).toEqual(['a2']);
  });
  it('ir direto ao desafio respeita pré-requisitos', () => {
    expect(recommend([], new Date(t0), { preferChallenge: true }).decisionId).toBe('a2');
    expect(recommend([ok('a2')], new Date(t0), { preferChallenge: true }).decisionId).toBe('a5');
  });
  it('v4: prática comprovada é oferecida para pular, não pulada sozinha', () => {
    const h = [ok('a1'), ok('a5', at(0, 1))];
    expect(recommend(h, new Date(t0)).decisionId).toBe('a2');
    expect(recommend(h, new Date(t0), { skipped: ['a2'] }).decisionId).toBe('a3');
  });
  it('a transferência (missão C) só abre depois dos casos novos de A e B', () => {
    const a = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map((id, i) => ok(id, at(0, i)));
    const b = ['b1', 'b2', 'b3', 'b4'].map((id, i) => ok(id, at(0, 10 + i)));
    expect(recommend([...a, ...b], new Date(t0)).decisionId).toBe('b5');
    const r = recommend([...a, ...b, ok('b5', at(0, 20))], new Date(t0));
    expect(r.missionId).toBe('missao-c-transferencia-biblioteca');
  });
  it('acesso com apoio × domínio só sem ajuda', () => {
    const s = missionStatus([ok('a5', at(0), { hintsUsed: 1 })]);
    expect(s[0].mastery).toBe('assistida');
    expect(missionStatus([ok('c2')])[2].mastery).toBe('transferencia');
  });
});

describe('revisão 1/3/7 dias', () => {
  it('agenda, cobra na data e avança ou volta', () => {
    const h = [ok('a5', at(0))];
    const d0 = Math.floor(t0 / DAY);
    expect(reviewSchedule(h)[0]).toMatchObject({ stage: 0, dueDay: d0 + 1 });
    expect(dueReviews(h, new Date(t0 + DAY / 4))).toHaveLength(0);
    expect(recommend(h, new Date(t0 + DAY))).toMatchObject({ kind: 'revisao', optional: true, base: 'main' });
    const h2 = [...h, ok('a5', at(1), { answer: 'outra' })];
    expect(reviewSchedule(h2)[0]).toMatchObject({ stage: 1, dueDay: d0 + 4 });
    const h3 = [...h2, bad('a5', at(4))];
    expect(reviewSchedule(h3)[0]).toMatchObject({ stage: 0, dueDay: d0 + 5 });
  });
  it('a mesma resposta correta, dias depois, ainda vale como revisão', () => {
    const h = [ok('b5', at(0), { answer: 'q' }), ok('b5', at(1), { answer: 'q' })];
    expect(reviewSchedule(h)[0].stage).toBe(1);
  });
  it('sem histórico de caso novo independente não há revisão', () => {
    expect(reviewSchedule([ok('a5', at(0), { hintsUsed: 1 })])).toHaveLength(0);
  });
});

describe('integração sem substituir o progresso atual', () => {
  it('progresso antigo vira conclusão, nunca domínio', () => {
    const h = fromLabProgress({ a1: 'De primeira', a2: 'Com apoio', zz: 'x' }, at(0));
    expect(h.map((a) => a.decisionId)).toEqual(['a1', 'a2']);
    expect(evidenceMap(h).get('a1')).toBe('concluida');
    expect(evidenceMap(h).get('a2')).toBe('concluida');
    expect(recommend(h, new Date(t0)).decisionId).toBe('a3');
    expect(ADAPTIVE_KEY).not.toBe('portal.laboratorio.v2');
  });
  it('lê histórico inválido como vazio', () => {
    expect(parseHistory('{')).toEqual([]);
    expect(parseHistory(null)).toEqual([]);
  });
});

describe('variantes (sql.js)', () => {
  let SQL: SqlJsStatic;
  beforeAll(async () => { SQL = await init(); });
  const run = (setup: string, q: string) => { const db = new SQL.Database(); try { db.run(setup); const r = db.exec(q); return r.length ? r[r.length - 1].values : []; } catch (e) { return 'ERRO: ' + String(e); } finally { db.close(); } };
  const key = (rows: unknown, ordered: boolean) => {
    if (typeof rows === 'string') return rows;
    const k = (rows as unknown[][]).map((r) => JSON.stringify(r.map((v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v))));
    return (ordered ? k : [...k].sort()).join('\n'); // multiconjunto: duplicatas contam
  };
  it('tem 2 de JOIN e 2 de WHERE/HAVING, com textos nos 3 idiomas', () => {
    expect(VARIANTS.filter((v) => v.family === 'join')).toHaveLength(2);
    expect(VARIANTS.filter((v) => v.family === 'where_having')).toHaveLength(2);
    for (const v of VARIANTS) for (const t of [v.title, v.prompt, v.example, ...v.counterexamples.map((c) => c.why)])
      for (const l of ['pt', 'en', 'es'] as const) expect(t[l].length).toBeGreaterThan(3);
  });
  for (const v of VARIANTS) {
    it(`${v.id}: solução determinística e não vazia nas 3 bases`, () => {
      for (const b of ALL) {
        const a = run(baseSql(v, b), v.solution);
        expect(typeof a).not.toBe('string');
        expect((a as unknown[]).length).toBeGreaterThan(0);
        expect(key(run(baseSql(v, b, true), v.solution), v.ordered)).toBe(key(a, v.ordered));
      }
    });
    it(`${v.id}: equivalentes batem em todas as bases e ordens`, () => {
      for (const q of v.equivalents) for (const b of ALL) for (const rev of [false, true])
        expect(key(run(baseSql(v, b, rev), q), v.ordered)).toBe(key(run(baseSql(v, b, rev), v.solution), v.ordered));
    });
    it(`${v.id}: cada contraexemplo é pego em main e hidden, nas duas ordens`, () => {
      for (const c of v.counterexamples) for (const b of ['main', 'hidden'] as const) for (const rev of [false, true])
        expect(key(run(baseSql(v, b, rev), c.sql), v.ordered), `${c.sql} em ${b}`).not.toBe(key(run(baseSql(v, b, rev), v.solution), v.ordered));
    });
    if (v.ordered) it(`${v.id}: tem empate no 1º critério de ordem em main e hidden`, () => {
      for (const b of ['main', 'hidden'] as const) {
        const firstKey = (run(baseSql(v, b), v.solution) as unknown[][]).map((r) => r[1]);
        expect(new Set(firstKey).size).toBeLessThan(firstKey.length);
      }
    });
    it(`${v.id}: cita só fontes oficiais do SQLite`, () => {
      for (const s of v.sources) expect(s).toMatch(/^https:\/\/www\.sqlite\.org\/lang_[a-z]+\.html$/);
    });
  }
  it('variantFor não repete a última variante vista', () => {
    const first = variantFor('a4')!;
    expect(variantFor('a4', [first.id])!.id).not.toBe(first.id);
  });
});
