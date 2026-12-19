import { describe, expect, it } from 'vitest';
import { allTracks, buildCatalog, emptyExternal, findPhase } from '../src/features/learn/catalog';
import { completePhase, emptyState, loadState, saveState, recordAnswer, LEARN_KEY } from '../src/features/learn/store';

const mem = (init?: string) => { const m = new Map<string, string>(); if (init !== undefined) m.set(LEARN_KEY, init); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
const NOW = new Date('2026-12-19T12:00:00Z');
const cat = (st = emptyState(), ext = emptyExternal()) => buildCatalog(st, ext);

describe('catálogo', () => {
  it('ids são únicos no portal inteiro e cada trilha tem fases reais', () => {
    const ids = allTracks().flatMap((t) => t.worlds.flatMap((w) => w.phases.map((p) => p.id)));
    expect(new Set(ids).size).toBe(ids.length);
    const c = cat();
    expect(c.map((t) => t.id)).toEqual(['sql', 'excel', 'python', 'powerbi', 'english', 'spanish']);
    for (const t of c) expect(t.total, t.id).toBeGreaterThanOrEqual(8);
    expect(c.find((t) => t.id === 'excel')!.total).toBe(19);
    expect(c.find((t) => t.id === 'python')!.total).toBe(13);
    expect(c.find((t) => t.id === 'sql')!.total).toBe(21 + 10);
  });
  it('estado inicial: uma fase atual por trilha, resto bloqueado conforme os pré-requisitos', () => {
    for (const t of cat()) {
      const ph = t.worlds.flatMap((w) => w.phases);
      expect(ph.filter((p) => p.status === 'current'), t.id).toHaveLength(1);
      expect(t.current).toBe(ph.find((p) => p.status === 'current')!.id);
    }
    const py = cat().find((t) => t.id === 'python')!.worlds[0].phases;
    expect(py[0].status).toBe('current'); expect(py[1].status).toBe('locked'); expect(py[1].lockedBy).toEqual([py[0].id]);
  });
  it('concluir uma fase libera a seguinte e guarda o nível sem rebaixar', () => {
    let st = completePhase(emptyState(), 'py-1', { stumbles: 2, hints: 1 }, NOW);
    expect(cat(st).find((t) => t.id === 'python')!.worlds[0].phases[0]).toMatchObject({ status: 'completed', level: 'assisted', review: true });
    expect(cat(st).find((t) => t.id === 'python')!.worlds[0].phases[1].status).toBe('current');
    st = completePhase(st, 'py-1', { stumbles: 0, hints: 0 }, NOW);
    expect(st.phases['py-1'].level).toBe('independent');
    st = completePhase(st, 'py-1', { stumbles: 3, hints: 2 }, NOW);
    expect(st.phases['py-1'].level).toBe('independent');
  });
  it('Excel e SQL antigo vêm do progresso externo', () => {
    const c = buildCatalog(emptyState(), { sqlStars: { [allTracks()[0].worlds[0].phases[0].id]: 3 }, excel: { 'x1-total': 'independente', 'x2-media': 'assistida' } });
    const x = c.find((t) => t.id === 'excel')!;
    expect(x.worlds[0].phases[0]).toMatchObject({ status: 'completed', level: 'independent' });
    expect(x.worlds[0].phases[1]).toMatchObject({ status: 'completed', level: 'assisted', review: true });
    expect(x.worlds[1].phases[0].status).toBe('locked'); // Mundo 2 só abre depois do SE
    const s = c.find((t) => t.id === 'sql')!;
    expect(s.worlds[0].phases[0]).toMatchObject({ status: 'completed', level: 'independent' });
    const c2 = buildCatalog(emptyState(), { sqlStars: {}, excel: { 'x1-total': 'independente', 'x2-media': 'independente', 'x3-se': 'independente' } });
    expect(c2.find((t) => t.id === 'excel')!.worlds[1].phases[0].status).not.toBe('locked');
    expect(c2.find((t) => t.id === 'excel')!.worlds[2].phases[0].status).not.toBe('locked');
  });
  it('abrir por id: rota de cada tipo de fase', () => {
    expect(findPhase('py-3')!.phase.title).toBeTruthy();
    expect(findPhase('nao-existe')).toBeUndefined();
    const c = cat();
    expect(c.find((t) => t.id === 'python')!.worlds[0].phases[0].open).toBe('/aprender/py-1');
    expect(c.find((t) => t.id === 'excel')!.worlds[0].phases[0].open).toBe('/excel?missao=x1-total');
    expect(c.find((t) => t.id === 'sql')!.worlds[0].phases[0].open).toContain('/trilha/sql/mapa?mundo=1&fase=');
  });
  it('fase em desenvolvimento aparece como tal e não vira disponível', () => {
    const t = allTracks().find((x) => x.id === 'python')!;
    const fake = { ...t, worlds: [{ ...t.worlds[0], phases: [{ ...t.worlds[0].phases[0], inDevelopment: true }, ...t.worlds[0].phases.slice(1)] }] };
    const c = buildCatalog(emptyState(), emptyExternal(), [fake])[0];
    expect(c.worlds[0].phases[0].status).toBe('in_development');
    expect(c.current).toBeUndefined() ;
  });
});

describe('armazenamento do progresso', () => {
  it('ida e volta, e dados inválidos viram estado vazio ou são descartados', () => {
    const m = mem();
    const st = completePhase(recordAnswer(emptyState(), 'py.if', true, false, NOW), 'py-1', { stumbles: 0, hints: 0 }, NOW);
    expect(saveState(st, m)).toBe(true);
    expect(loadState(m)).toEqual(st);
    for (const bad of ['', '{', 'null', '[]', '"x"', '{"v":2}', '{"v":1,"phases":5,"concepts":"x","skipped":7}']) expect(loadState(mem(bad)), bad).toEqual(emptyState());
    const mixed = loadState(mem(JSON.stringify({ v: 1, phases: { a: { level: 'transfer', at: 'x', attempts: 2, hints: 0 }, b: { level: 'deus', at: 'x' }, c: null }, concepts: { k: { ok: 1, bad: 0, last: 'z' }, l: { ok: 'x' } }, skipped: ['ok', 3] })));
    expect(Object.keys(mixed.phases)).toEqual(['a']); expect(Object.keys(mixed.concepts)).toEqual(['k']); expect(mixed.skipped).toEqual(['ok']);
  });
  it('armazenamento indisponível não derruba nada', () => {
    const broken = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('cheio'); } };
    expect(loadState(broken)).toEqual(emptyState());
    expect(saveState(emptyState(), broken)).toBe(false);
    expect(loadState(null)).toEqual(emptyState());
  });
  it('dica ou erro não contam como independente', () => {
    let st = recordAnswer(emptyState(), 'c', true, true, NOW);
    expect(st.concepts.c.lastIndependent).toBeUndefined();
    st = recordAnswer(st, 'c', false, false, NOW); expect(st.concepts.c).toMatchObject({ ok: 1, bad: 1 }); expect(st.concepts.c.lastIndependent).toBeUndefined();
    st = recordAnswer(st, 'c', true, false, NOW); expect(st.concepts.c.lastIndependent).toBeDefined();
  });
});
