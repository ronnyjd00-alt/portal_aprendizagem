import { describe, it, expect } from 'vitest';
import { addXp, emptyProgress, reconcileStreak, scheduleMistake, answerReview, dueReviews, starsFor, comboBonus, migrateProgress } from '../src/engine/progress';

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

describe('migração de ids antigos do Mundo 1 de SQL', () => {
  it('mapeia l1..l7 e boss para p04..p12 preservando a maior nota de estrelas', () => {
    const legacy = {
      ...emptyProgress(),
      stars: {
        'sql-w1-l1': 2,
        'sql-w1-l2': 3,
        'sql-w1-l3': 1,
        'sql-w1-l4': 3,
        'sql-w1-l5': 2,
        'sql-w1-l6': 2,
        'sql-w1-l7': 3,
        'sql-w1-boss': 3,
        'sql-w1-p01': 3,
      },
      review: [
        { lessonId: 'sql-w1-l1', stepId: 's1', box: 0, due: '2026-12-02' },
        { lessonId: 'sql-w1-boss', stepId: 'b1', box: 1, due: '2026-12-03' },
      ],
    };

    const migrated = migrateProgress(legacy);
    expect(migrated.stars).toEqual({
      'sql-w1-p01': 3,
      'sql-w1-p04': 3,
      'sql-w1-p05': 3,
      'sql-w1-p06': 2,
      'sql-w1-p07': 3,
      'sql-w1-p12': 3,
    });
    expect(migrated.review.map((r) => r.lessonId)).toEqual(['sql-w1-p04', 'sql-w1-p12']);
  });
});
