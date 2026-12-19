import { loadProgress as loadExcelProgress } from '../features/excel/progress';
import { getWorld1, getWorld2 } from '../content/sql/w1';
import type { ContentLang } from '../content/sql/w1/i18n';
import { addDays, dueReviews, today, type Progress } from '../engine/progress';
import { trackById } from './profile/tracks';
import type { TrackId } from './profile/types';

export interface TrackProgress {
  id: TrackId;
  ready: boolean;
  done: number;
  total: number;
  /** próxima fase (número e título) quando a trilha tem conteúdo */
  next?: { number: number; title: string; lessonId: string };
}

export function trackProgress(id: TrackId, p: Progress, lang: ContentLang = 'pt'): TrackProgress {
  const info = trackById(id);
  if (id === 'excel') {
    const excelProgress = loadExcelProgress();
    const ids = ['x1-total', 'x2-media', 'x3-se', 'x4-absoluta', 'x5-transferencia'];
    return { id, ready: true, done: ids.filter(id => !!excelProgress[id]).length, total: ids.length };
  }
  if (id !== 'sql') return { id, ready: info.ready, done: 0, total: info.world1Levels };
  const levels = [...getWorld1(lang).levels, ...getWorld2(lang).levels].filter((l) => l.lesson);
  const done = levels.filter((l) => (p.stars[l.lesson!.id] ?? 0) > 0).length;
  const nextLevel = levels.find((l) => !p.stars[l.lesson!.id]) ?? levels[levels.length - 1];
  return {
    id,
    ready: true,
    done,
    total: levels.length,
    next: { number: nextLevel.number, title: nextLevel.title, lessonId: nextLevel.lesson!.id },
  };
}

/** Os últimos 7 dias (do mais antigo a hoje) e se a meta foi batida em cada um. */
export function lastWeek(p: Progress, goal: number, day = today()) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(day, i - 6);
    return { day: d, met: (p.xpByDay[d] ?? 0) >= goal, isToday: d === day };
  });
}

/** XP da semana atual (segunda a domingo). */
export function weekXp(p: Progress, day = today()) {
  const dow = (new Date(`${day}T12:00:00`).getDay() + 6) % 7; // 0 = segunda
  let sum = 0;
  for (let i = 0; i <= dow; i++) sum += p.xpByDay[addDays(day, -i)] ?? 0;
  return sum;
}

export type AchievementId = 'firstLesson' | 'streak3' | 'xp100' | 'goalMet' | 'boss1' | 'streak7';

export function achievements(p: Progress): { id: AchievementId; unlocked: boolean }[] {
  const lessons = Object.values(p.stars).filter((s) => s > 0).length;
  const goalDays = Object.values(p.xpByDay).filter((x) => x >= p.dailyGoal).length;
  return [
    { id: 'firstLesson', unlocked: lessons >= 1 },
    { id: 'goalMet', unlocked: goalDays >= 1 },
    { id: 'xp100', unlocked: p.xpTotal >= 100 },
    { id: 'streak3', unlocked: p.bestStreak >= 3 },
    { id: 'boss1', unlocked: (p.stars['sql-w1-p12'] ?? p.stars['sql-w1-boss'] ?? 0) > 0 },
    { id: 'streak7', unlocked: p.bestStreak >= 7 },
  ];
}

export const reviewCount = (p: Progress) => dueReviews(p).length;
