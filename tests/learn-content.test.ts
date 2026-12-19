import { describe, expect, it } from 'vitest';
import { gradeActivity } from '../src/features/learn/grade';
import { runPython } from '../src/features/learn/pyinterp';
import { python } from '../src/features/learn/content/python';
import { powerbi } from '../src/features/learn/content/powerbi';
import { english } from '../src/features/learn/content/english';
import { spanish } from '../src/features/learn/content/spanish';
import type { TrackDef } from '../src/features/learn/types';

export const tracks: TrackDef[] = [python, powerbi, english, spanish];

describe.each(tracks)('conteúdo de $title', (t) => {
  const phases = t.worlds.flatMap((w) => w.phases);
  it('ids únicos, requisitos existentes, fases com atividades e explicação', () => {
    const ids = phases.map((p) => p.id); expect(new Set(ids).size).toBe(ids.length);
    const acts = phases.flatMap((p) => p.activities.map((a) => a.id)); expect(new Set(acts).size).toBe(acts.length);
    for (const p of phases) { for (const r of p.requires ?? []) expect(ids, `${p.id} requer ${r}`).toContain(r); if (!p.inDevelopment) { expect(p.activities.length, p.id).toBeGreaterThanOrEqual(3); expect(p.lesson.length).toBeGreaterThan(0); } }
    expect(phases.some((p) => p.assessment)).toBe(true);
  });
  it('escolhas têm exatamente 1 certa e todas explicam', () => {
    for (const a of phases.flatMap((p) => p.activities)) if (a.kind === 'choice' || a.kind === 'dashboard') { expect(a.options.filter((o) => o.correct), a.id).toHaveLength(1); for (const o of a.options) expect(o.why.length, a.id).toBeGreaterThan(5); }
  });
  it('previsões batem com a execução do simulador; soluções passam em todos os casos; erros conhecidos reprovam', () => {
    for (const a of phases.flatMap((p) => p.activities)) {
      if (a.kind === 'predict') { const r = runPython(a.code); expect(r.ok, a.id).toBe(true); expect(r.output.trim(), a.id).toBe(a.answers[0]); expect(gradeActivity(a, a.answers[0]).ok).toBe(true); expect(gradeActivity(a, 'zzz').ok).toBe(false); }
      if (a.kind === 'py') {
        expect(gradeActivity(a, a.solution), `${a.id}: ${gradeActivity(a, a.solution).message}`).toMatchObject({ ok: true });
        expect(gradeActivity(a, '').ok).toBe(false);
        for (const c of a.cases) expect(c.expected.length, a.id).toBeGreaterThan(0);
        expect(a.cases.length, `${a.id} precisa de ≥ 1 caso`).toBeGreaterThanOrEqual(1);
        for (const w of a.wrong ?? []) expect(gradeActivity(a, w.code).ok, `${a.id} wrong`).toBe(false);
        // valor digitado: imprime a saída do 1º caso fixa e deve reprovar quando há 2+ casos
        if (a.cases.length > 1 && !/^def /.test(a.solution)) expect(gradeActivity(a, `print(${JSON.stringify(a.cases[0].expected)})`).ok, `${a.id} hardcode`).toBe(false);
      }
      if (a.kind === 'order') { expect(gradeActivity(a, a.pieces).ok).toBe(true); expect(gradeActivity(a, [...a.pieces].reverse()).ok).toBe(a.pieces.length < 2); for (const o of a.orders ?? []) expect(gradeActivity(a, o).ok).toBe(true); }
      if (a.kind === 'fill') { expect(a.answers.length).toBeGreaterThan(0); for (const x of a.answers) expect(gradeActivity(a, x).ok).toBe(true); expect(gradeActivity(a, '').ok).toBe(false); }
      if (a.kind === 'match') { const ok = Object.fromEntries(a.pairs.map(([l, r]) => [l, r])); expect(gradeActivity(a, ok).ok).toBe(true); expect(gradeActivity(a, {}).ok).toBe(false); }
    }
  });
});
