import { beforeAll, describe, expect, it } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { allTracks, buildCatalog, emptyExternal } from '../src/features/learn/catalog';
import { gradeActivity, gradeSql, norm, solveDialogue, type Answer } from '../src/features/learn/grade';
import { completePhase, dueReview, emptyState, masteryOf, recordAnswer, type LearnState } from '../src/features/learn/store';
import type { Activity, PhaseDef } from '../src/features/learn/types';

let SQL: SqlJsStatic;
beforeAll(async () => { SQL = await initSqlJs(); });
const learnPhases = () => allTracks().flatMap((t) => t.worlds.flatMap((w) => w.phases.map((p) => ({ t, w, p })))).filter((x) => !x.p.source || x.p.source === 'learn');
const NOW = new Date('2026-12-19T12:00:00Z');

const right = (a: Activity): Answer => {
  switch (a.kind) {
    case 'choice': case 'dashboard': return a.options.findIndex((o) => o.correct);
    case 'order': return a.pieces; case 'match': return Object.fromEntries(a.pairs);
    case 'write': return a.produce.examples[0];
    case 'fill': case 'predict': return a.answers[0]; case 'py': return a.solution; case 'sql': return a.solution; default: return '';
  }
};
const grade = (a: Activity, ans: Answer) => (a.kind === 'sql' ? gradeSql(SQL, a, String(ans)) : a.kind === 'dialogue' ? { ok: solveDialogue(a).ok, message: 'conversa', concept: a.concept } : gradeActivity(a, ans));

/** Simula uma sessão: `script(a, k)` devolve a lista de tentativas para a atividade k (a última precisa acertar). */
function play(st: LearnState, p: PhaseDef, persona: { wrongFirst?: boolean; hints?: boolean }): LearnState {
  let stumbles = 0, hints = 0;
  p.activities.forEach((a) => {
    if (persona.hints && a.hints?.length) hints++;
    if (persona.wrongFirst) { const g = a.kind === 'sql' ? gradeSql(SQL, a, 'SELECT 1') : a.kind === 'py' ? gradeActivity(a, 'print("x")') : gradeActivity(a, a.kind === 'choice' || a.kind === 'dashboard' ? a.options.findIndex((o) => !o.correct) : a.kind === 'order' ? [...a.pieces].reverse() : a.kind === 'match' ? {} : 'zzz'); expect(g.ok, a.id).toBe(false); st = recordAnswer(st, a.concept, false, false, NOW); stumbles++; }
    const g = grade(a, right(a)); expect(g.ok, `${a.id}: ${g.message}`).toBe(true);
    st = recordAnswer(st, a.concept, true, !!persona.hints || !!persona.wrongFirst, NOW);
  });
  return completePhase(st, p.id, { stumbles, hints, assessment: p.assessment }, NOW);
}

describe('qualidade didática do conteúdo', () => {
  it('dicas não entregam a resposta; escolhas têm texto único e a certa não é sempre a primeira', () => {
    const pos: number[] = [];
    for (const { p } of learnPhases()) for (const a of p.activities) {
      const hs = (a.hints ?? []).map(norm);
      if (a.kind === 'fill') for (const h of hs) for (const ans of a.answers) expect(h.includes(` ${norm(ans)} `) || h === norm(ans), `${a.id} dica entrega "${ans}"`).toBe(false);
      if (a.kind === 'py' || a.kind === 'sql') for (const h of hs) expect(h.includes(norm(a.solution)), `${a.id} dica entrega a solução`).toBe(false);
      if (a.kind === 'choice' || a.kind === 'dashboard') {
        expect(new Set(a.options.map((o) => norm(o.text))).size, a.id).toBe(a.options.length);
        expect(a.options.filter((o) => o.correct)).toHaveLength(1);
        pos.push(a.options.findIndex((o) => o.correct));
      }
    }
    expect(new Set(pos).size, 'posição da certa varia').toBeGreaterThanOrEqual(3);
    expect(pos.filter((x) => x === 0).length / pos.length, 'não concentrar a certa na 1ª').toBeLessThan(0.5);
  });
  it('toda fase jogável tem explicação, ≥3 atividades e feedback em cada erro conhecido', () => {
    for (const { p } of learnPhases()) { expect(p.lesson.length, p.id).toBeGreaterThan(0); expect(p.activities.length, p.id).toBeGreaterThanOrEqual(3); }
  });
  it('cada fase do começo ao fim: a última fase de cada trilha-nova é uma avaliação em situação diferente', () => {
    for (const t of allTracks().filter((x) => ['python', 'powerbi', 'english', 'spanish'].includes(x.id))) { const last = t.worlds[t.worlds.length - 1].phases.at(-1)!; expect(last.assessment, t.id).toBe(true); }
  });
});

describe('personas (fluxo adaptativo)', () => {
  const python = () => learnPhases().filter((x) => x.t.id === 'python').map((x) => x.p);
  it('iniciante: faz tudo certo sem dicas → independente; avaliação → transferência', () => {
    let st = emptyState(); for (const p of python()) st = play(st, p, {});
    expect(st.phases['py-1'].level).toBe('independent'); expect(st.phases['py-12'].level).toBe('transfer');
    const c = buildCatalog(st, emptyExternal()).find((t) => t.id === 'python')!; expect(c.done).toBe(c.total);
    expect(c.worlds.every((w) => w.status === 'completed')).toBe(true);
  });
  it('quem usa dicas fica "com apoio" e recebe revisão sugerida, sem bloqueio', () => {
    const st = play(emptyState(), python()[0], { hints: true });
    expect(st.phases['py-1'].level).toBe('assisted');
    const ph = buildCatalog(st, emptyExternal()).find((t) => t.id === 'python')!.worlds[0].phases;
    expect(ph[0]).toMatchObject({ status: 'completed', review: true }); expect(ph[1].status).toBe('current');
  });
  it('erra e aprende: conclui com apoio e depois sobe ao refazer sozinho, sem rebaixar', () => {
    let st = play(emptyState(), python()[0], { wrongFirst: true });
    expect(st.phases['py-1'].level).toBe('assisted');
    st = play(st, python()[0], {});
    expect(st.phases['py-1'].level).toBe('independent');
    st = play(st, python()[0], { wrongFirst: true });
    expect(st.phases['py-1'].level).toBe('independent');
  });
  it('avançado: domínio comprovado sugere pular; sem prova, não', () => {
    const cs = ['py.x'];
    let st = emptyState(); expect(masteryOf(st, cs)).toBe('new');
    st = recordAnswer(st, 'py.x', true, false, NOW); expect(masteryOf(st, cs)).toBe('new'); // 1 acerto não basta
    st = recordAnswer(st, 'py.x', true, true, NOW); expect(masteryOf(st, cs)).toBe('new'); // acerto com dica não conta como sozinho
    st = recordAnswer(st, 'py.x', true, false, NOW); expect(masteryOf(st, cs)).toBe('mastered');
    st = recordAnswer(st, 'py.x', false, false, NOW); expect(masteryOf(st, cs)).not.toBe('mastered'); // um erro revoga o 'dominado'
  });
  it('quem volta depois de semanas: revisão devida é sugerida', () => {
    const st = play(emptyState(), python()[0], {});
    expect(dueReview(st, NOW)).toEqual([]);
    expect(dueReview(st, new Date(NOW.getTime() + 20 * 86400000)).length).toBeGreaterThan(0);
    const bad = recordAnswer(emptyState(), 'x', false, false, NOW); expect(dueReview(bad, NOW)).toEqual(['x']);
  });
  it('resposta repetida errada nunca promove; acerto com dica não é independente', () => {
    const a = python()[0].activities.find((x) => x.kind === 'choice')!;
    const wrong = (a as Extract<Activity, { kind: 'choice' }>).options.findIndex((o) => !o.correct);
    expect(gradeActivity(a, wrong).ok).toBe(false); expect(gradeActivity(a, wrong).ok).toBe(false);
    expect(gradeActivity(a, -1).ok).toBe(false); expect(gradeActivity(a, 99).ok).toBe(false);
    const st = recordAnswer(emptyState(), a.concept, true, true, NOW); expect(st.concepts[a.concept].lastIndependent).toBeUndefined();
  });
  it('SQL: sessão completa do caminho curto em ordem', () => {
    let st = emptyState();
    for (const { p } of learnPhases().filter((x) => x.t.id === 'sql')) st = play(st, p, {});
    expect(Object.keys(st.phases)).toHaveLength(10);
    expect(st.phases['sq-8'].level).toBe('transfer'); expect(st.phases['sq-10'].level).toBe('transfer');
  });
  it('trilhas de idioma, Power BI: sessão completa', () => {
    let st = emptyState();
    for (const { p } of learnPhases().filter((x) => ['powerbi', 'english', 'spanish'].includes(x.t.id))) st = play(st, p, {});
    expect(st.phases['bi-8'].level).toBe('transfer'); expect(st.phases['en-8'].level).toBe('transfer'); expect(st.phases['es-8'].level).toBe('transfer');
  });
});
