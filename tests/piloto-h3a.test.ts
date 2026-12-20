import { describe, expect, it } from 'vitest';
import {
  COURSE_OPTIONS,
  calcGoalState,
  computeStartedProgress,
  formatLocalHeader,
  getDayPhase,
} from '../src/features/piloto-h3a/data';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe('Piloto H3A / C2A / C2A+C5B', () => {
  it('calcula avanço somente sobre trilhas realmente iniciadas (ignora done === 0)', () => {
    const res = computeStartedProgress([
      { id: 'excel', title: 'Excel', color: '#217346', done: 4, total: 10, pct: 0, scene: 'loja', lessonTitle: 'A', lessonTip: '' },
      { id: 'sql', title: 'SQL', color: '#2F5D9E', done: 2, total: 10, pct: 0, scene: 'cafe', lessonTitle: 'B', lessonTip: '' },
      { id: 'python', title: 'Python', color: '#7A5A12', done: 0, total: 10, pct: 0, scene: 'loja', lessonTitle: 'C', lessonTip: '' },
    ]);
    expect(res.startedCount).toBe(2);
    expect(res.phasesDone).toBe(6);
    expect(res.phasesTotal).toBe(20);
    expect(res.pct).toBe(30);
  });

  it('retorna 0% e nenhuma trilha quando todas estão sem progresso', () => {
    const res = computeStartedProgress([
      { id: 'excel', title: 'Excel', color: '#217346', done: 0, total: 10, pct: 0, scene: 'loja', lessonTitle: 'A', lessonTip: '' },
    ]);
    expect(res.startedCount).toBe(0);
    expect(res.phasesTotal).toBe(0);
    expect(res.pct).toBe(0);
  });

  it('recalcula meta diária 10/15/20, zero, meta atingida e comentário da Rubi', () => {
    const g10 = calcGoalState(8, 10, { lessonMin: 7, hasFocus: true });
    expect(g10.remMin).toBe(2);
    expect(g10.met).toBe(false);
    expect(g10.rubiComment).toContain('revisão rápida de 2 min');

    const g15 = calcGoalState(8, 15, { lessonMin: 7, hasFocus: true });
    expect(g15.remMin).toBe(7);
    expect(g15.rubiComment).toBe('A próxima aula cabe na sua meta de hoje.');

    const gMet = calcGoalState(20, 20, { lessonMin: 7, hasFocus: true });
    expect(gMet.met).toBe(true);
    expect(gMet.rubiComment).toContain('Meta cumprida');
    expect(gMet.habitNote).toContain('não mede domínio');

    const gZero = calcGoalState(0, 10, { hasFocus: false });
    expect(gZero.remMin).toBe(10);
    expect(gZero.pct).toBe(0);
  });

  it('formata horário local e período do dia corretamente', () => {
    expect(getDayPhase(8)).toBe('manha');
    expect(getDayPhase(15)).toBe('tarde');
    expect(getDayPhase(20)).toBe('noite');
    const d = new Date('2026-12-19T15:20:00');
    const h = formatLocalHeader(d, 'Roni');
    expect(h.timeText).toBe('15:20');
    expect(h.greeting).toBe('Boa tarde, Roni');
  });

  it('mantém nota de ambiente única por curso e sem duplicar texto de Excel', () => {
    const excel = COURSE_OPTIONS.find((c) => c.key === 'excel')!;
    expect(excel.envNote).toContain('planilha simplificada');
    expect(excel.practice).not.toContain('planilha simplificada');
  });

  it('garante contraste WCAG AA (>= 4.5:1) nos botões primários e textos principais', () => {
    // H3A fiel (vinho) e H3A Rubi (laranja) — claro e escuro
    expect(contrast('#B3264A', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#C9335A', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#B84915', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#C85017', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#2A2024', '#FBF7F3')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#65575D', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#F3ECEE', '#171315')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#BEB0B6', '#221C1F')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#2A211B', '#FBF7F2')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#63554C', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#F4EDE4', '#16130F')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#C4B6A9', '#221D18')).toBeGreaterThanOrEqual(4.5);
  });
});
