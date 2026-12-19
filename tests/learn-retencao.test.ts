import { describe, expect, it } from 'vitest';
import { allTracks, buildCatalog, emptyExternal, reviewSuggestions } from '../src/features/learn/catalog';
import { LEARN_KEY, completePhase, emptyState, loadState, recordAnswer, saveState } from '../src/features/learn/store';

const NOW = new Date('2026-12-19T12:00:00Z');
const mem = (init?: string) => { const m = new Map<string, string>(); if (init !== undefined) m.set(LEARN_KEY, init); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
const view = (st = emptyState(), ext = emptyExternal()) => buildCatalog(st, ext).flatMap((t) => t.worlds.flatMap((w) => w.phases));
const get = (id: string, st = emptyState(), ext = emptyExternal()) => view(st, ext).find((p) => p.id === id)!;

describe('ajuda, autonomia e aplicação nova', () => {
  it('com ajuda, sozinho e transferência ficam registrados e distintos', () => {
    let st = completePhase(emptyState(), 'sq-9', { stumbles: 1, hints: 0, recoverable: true }, NOW);
    expect(st.phases['sq-9'].level).toBe('assisted');
    st = completePhase(emptyState(), 'sq-9', { stumbles: 0, hints: 0, recoverable: true }, NOW); expect(st.phases['sq-9'].level).toBe('independent');
    st = completePhase(emptyState(), 'sq-10', { stumbles: 0, hints: 0, assessment: true }, NOW); expect(st.phases['sq-10'].level).toBe('transfer');
    st = completePhase(emptyState(), 'sq-10', { stumbles: 0, hints: 1, assessment: true }, NOW); expect(st.phases['sq-10'].level).toBe('assisted');
  });
  it('depois de ajuda, acertar o MESMO enunciado limpo não promove (fase com variante)', () => {
    let st = completePhase(emptyState(), 'sq-9', { stumbles: 2, hints: 1, recoverable: true, runId: 'a' }, NOW);
    st = completePhase(st, 'sq-9', { stumbles: 0, hints: 0, recoverable: true, runId: 'b' }, NOW);
    expect(st.phases['sq-9'].level).toBe('assisted'); expect(st.phases['sq-9'].retries).toBe(1);
    expect(get('sq-9', st).level).toBe('assisted'); expect(get('sq-9', st).review).toBe(true);
  });
  it('a variante real (outro enunciado) recupera o nível, sem mexer no registro guardado', () => {
    let st = completePhase(emptyState(), 'sq-9', { stumbles: 1, hints: 0, recoverable: true }, NOW);
    st = completePhase(st, 'sq-10', { stumbles: 0, hints: 0, assessment: true }, NOW);
    expect(st.phases['sq-9'].level).toBe('assisted'); // dado guardado intacto
    expect(get('sq-9', st)).toMatchObject({ level: 'independent', recoveredBy: 'sq-10', review: false });
    // variante feita com ajuda não recupera
    const st2 = completePhase(completePhase(emptyState(), 'sq-9', { stumbles: 1, hints: 0, recoverable: true }, NOW), 'sq-10', { stumbles: 1, hints: 0, assessment: true }, NOW);
    expect(get('sq-9', st2).level).toBe('assisted');
    // Excel: academia (transferência) recupera papelaria e categorias
    const ext = { sqlStars: {}, excel: { 'w3-5-papelaria': 'assistida', 'w3-6-categorias': 'assistida', 'w3-7-academia': 'transferencia' } };
    expect(get('w3-5-papelaria', emptyState(), ext)).toMatchObject({ level: 'independent', recoveredBy: 'w3-7-academia' });
    expect(get('w3-6-categorias', emptyState(), ext).recoveredBy).toBe('w3-7-academia');
    expect(get('w3-5-papelaria', emptyState(), { sqlStars: {}, excel: { 'w3-5-papelaria': 'assistida' } }).level).toBe('assisted');
  });
  it('fase sem variante continua podendo subir ao refazer limpo', () => {
    let st = completePhase(emptyState(), 'py-1', { stumbles: 1, hints: 0 }, NOW);
    st = completePhase(st, 'py-1', { stumbles: 0, hints: 0 }, NOW); expect(st.phases['py-1'].level).toBe('independent');
  });
});

describe('repetição, recarga e dados', () => {
  it('o mesmo runId não duplica crédito (clique duplo / recarga)', () => {
    let st = completePhase(emptyState(), 'py-1', { stumbles: 1, hints: 1, runId: 'x' }, NOW);
    const again = completePhase(st, 'py-1', { stumbles: 1, hints: 1, runId: 'x' }, NOW);
    expect(again).toBe(st); expect(again.phases['py-1'].attempts).toBe(2); expect(again.phases['py-1'].hints).toBe(1);
    st = completePhase(st, 'py-1', { stumbles: 0, hints: 0, runId: 'y' }, NOW); expect(st.phases['py-1'].attempts).toBe(3);
  });
  it('duas tentativas rápidas seguidas: nível nunca desce e a contagem soma uma vez cada', () => {
    let st = emptyState();
    st = completePhase(st, 'py-2', { stumbles: 0, hints: 0, runId: '1' }, NOW);
    st = completePhase(st, 'py-2', { stumbles: 3, hints: 2, runId: '2' }, NOW);
    expect(st.phases['py-2'].level).toBe('independent'); expect(st.phases['py-2'].attempts).toBe(5);
  });
  it('recarga: salvar e ler devolve o mesmo estado, inclusive run e retries', () => {
    const m = mem();
    let st = completePhase(emptyState(), 'sq-9', { stumbles: 1, hints: 0, recoverable: true, runId: 'r1' }, NOW);
    st = completePhase(st, 'sq-9', { stumbles: 0, hints: 0, recoverable: true, runId: 'r2' }, NOW);
    st = recordAnswer(st, 'sql.anti', true, false, NOW);
    expect(saveState(st, m)).toBe(true); expect(loadState(m)).toEqual(st);
  });
  it('dados antigos (sem run/retries/indep) carregam; campos novos inválidos são descartados', () => {
    const old = { v: 1, phases: { 'py-1': { level: 'assisted', at: '2026-12-01T00:00:00Z', attempts: 2, hints: 1 } }, concepts: { 'py.if': { ok: 2, bad: 1, last: '2026-12-01T00:00:00Z' } }, skipped: [] };
    const st = loadState(mem(JSON.stringify(old)));
    expect(st.phases['py-1']).toMatchObject({ level: 'assisted', attempts: 2 }); expect(st.concepts['py.if'].indep).toBeUndefined();
    const bad = loadState(mem(JSON.stringify({ ...old, phases: { 'py-1': { ...old.phases['py-1'], run: 7, retries: 'x' } } })));
    expect(bad.phases['py-1'].run).toBeUndefined(); expect(bad.phases['py-1'].retries).toBeUndefined();
    // completar sobre dado antigo funciona
    expect(completePhase(st, 'py-1', { stumbles: 0, hints: 0, runId: 'n' }, NOW).phases['py-1'].level).toBe('independent');
  });
  it('armazenamento indisponível: nada lança e a gravação avisa', () => {
    const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('quota'); } };
    expect(loadState(broken)).toEqual(emptyState()); expect(saveState(emptyState(), broken)).toBe(false);
  });
  it('contrato com os mapas é só aditivo: campos antigos continuam presentes', () => {
    const p = get('sq-9');
    for (const k of ['id', 'trackId', 'worldId', 'index', 'title', 'goal', 'status', 'minutes', 'assessment', 'activityCount', 'open', 'review']) expect(k in p, k).toBe(true);
  });
});

describe('revisão opcional que não bloqueia', () => {
  it('sugere o conceito fraco com a fase que o ensina, e respeita a exclusão', () => {
    let st = recordAnswer(emptyState(), 'sql.anti', false, false, NOW);
    st = recordAnswer(st, 'py.fronteira', false, false, NOW);
    const r = reviewSuggestions(st, NOW, 5);
    expect(r.map((x) => x.concept).sort()).toEqual(['py.fronteira', 'sql.anti']);
    expect(r.find((x) => x.concept === 'sql.anti')).toMatchObject({ phaseId: 'sq-9', open: '/aprender/sq-9' });
    expect(reviewSuggestions(st, NOW, 5, ['sql.anti']).map((x) => x.concept)).toEqual(['py.fronteira']);
    expect(reviewSuggestions(emptyState(), NOW)).toEqual([]);
  });
  it('ter revisão pendente não muda status nem desbloqueios', () => {
    const base = view().map((p) => p.status);
    const weak = recordAnswer(recordAnswer(emptyState(), 'sql.anti', false, false, NOW), 'py.laco', false, false, NOW);
    expect(view(weak).map((p) => p.status)).toEqual(base);
  });
  it('todo conceito de atividade com skill/review tem texto útil e a fase-variante existe', () => {
    const ids = new Set(allTracks().flatMap((t) => t.worlds.flatMap((w) => w.phases.map((p) => p.id))));
    for (const t of allTracks()) for (const w of t.worlds) for (const p of w.phases) { for (const r of p.recovery ?? []) expect(ids.has(r), p.id + '→' + r).toBe(true); for (const a of p.activities) { if (a.skill) expect(a.skill.length).toBeGreaterThan(30); if (a.skill) expect(a.review, a.id).toBeTruthy(); } }
    const s9 = allTracks().flatMap((t) => t.worlds.flatMap((w) => w.phases)).find((p) => p.id === 'sq-9')!;
    expect(s9.activities.find((a) => a.id === 'sq-9-b')!.skill).toMatch(/manteve .*sem nenhuma partida/);
  });
});
