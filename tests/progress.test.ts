import { describe, it, expect } from 'vitest';
import { addXp, emptyProgress, reconcileStreak, scheduleMistake, answerReview, dueReviews, starsFor, comboBonus } from '../src/engine/progress';

describe('ofensiva e meta diária', () => {
  it('bate a meta e começa a ofensiva', () => {
    let p = emptyProgress();
    p = addXp(p, 30, '2026-12-01').progress;
    expect(p.streak).toBe(0);
    const r = addXp(p, 25, '2026-12-01');
    expect(r.goalReachedNow).toBe(true);
    expect(r.progress.streak).toBe(1);
    // XP extra no mesmo dia não conta duas vezes
    expect(addXp(r.progress, 100, '2026-12-01').progress.streak).toBe(1);
  });
  it('dias seguidos aumentam a ofensiva', () => {
    let p = addXp(emptyProgress(), 50, '2026-12-01').progress;
    p = addXp(p, 50, '2026-12-02').progress;
    expect(p.streak).toBe(2);
  });
  it('protetor salva um dia perdido; dois dias perdidos zeram', () => {
    let p = addXp(emptyProgress(), 50, '2026-12-01').progress; // freezes = 1
    const saved = reconcileStreak(p, '2026-12-03');
    expect(saved.streak).toBe(1);
    expect(saved.freezes).toBe(0);
    p = reconcileStreak(p, '2026-12-05');
    expect(p.streak).toBe(0);
  });
});

describe('revisão espaçada', () => {
  it('erro volta amanhã; acerto aumenta o intervalo; 5 acertos = dominado', () => {
    let p = scheduleMistake(emptyProgress(), 'l', 's', '2026-12-01');
    expect(dueReviews(p, '2026-12-01')).toHaveLength(0);
    expect(dueReviews(p, '2026-12-02')).toHaveLength(1);
    p = answerReview(p, 'l', 's', true, '2026-12-02');
    expect(p.review[0].due).toBe('2026-12-05');
    for (let i = 0; i < 4; i++) p = answerReview(p, 'l', 's', true, '2026-12-30');
    expect(p.review).toHaveLength(0);
  });
});

describe('estrelas e combo', () => {
  it('estrelas pela quantidade de erros', () => {
    expect(starsFor(0)).toBe(3);
    expect(starsFor(2)).toBe(2);
    expect(starsFor(5)).toBe(1);
  });
  it('combo a cada 3 acertos seguidos', () => {
    expect(comboBonus(3)).toBe(5);
    expect(comboBonus(4)).toBe(0);
  });
});

import { levelOf, xpForLevel, unlockedAchievements, lastDays } from '../src/engine/progress';
describe('nível e conquistas', () => {
  it('curva de níveis', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(100);
    expect(levelOf(0).level).toBe(1);
    expect(levelOf(99).level).toBe(1);
    expect(levelOf(100).level).toBe(2);
    expect(levelOf(350)).toEqual({ level: 3, into: 50, span: 300 });
  });
  it('conquistas', () => {
    const p = { ...emptyProgress(), stars: { a: 3, boss: 1 }, bestStreak: 3, xpTotal: 10 };
    const got = unlockedAchievements(p, ['boss']);
    expect([...got].sort()).toEqual(['boss', 'first', 'perfect', 'streak3']);
  });
  it('últimos dias', () => {
    const p = { ...emptyProgress(), xpByDay: { '2026-12-17': 40 } };
    const d = lastDays(p, 7, '2026-12-17');
    expect(d).toHaveLength(7);
    expect(d[6]).toEqual({ day: '2026-12-17', xp: 40 });
    expect(d[0].day).toBe('2026-12-11');
  });
});
