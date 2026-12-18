// Regras de gamificação (ver docs/gamificacao.md). Funções puras + persistência em localStorage.

export const XP = {
  correctFirstTry: 10,
  correctAfterRetry: 5,
  lessonComplete: 20,
  perfectBonus: 15,
  reviewCorrect: 5,
} as const;

export const COMBO_STEP = 3; // a cada 3 acertos seguidos, +5 XP de bônus
export const COMBO_BONUS = 5;
export const DEFAULT_DAILY_GOAL = 50;
export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14, 30]; // caixas de Leitner

export interface ReviewItem {
  lessonId: string;
  stepId: string;
  box: number; // índice em REVIEW_INTERVALS_DAYS
  due: string; // AAAA-MM-DD
}

export interface Progress {
  version: 1;
  xpTotal: number;
  xpByDay: Record<string, number>;
  dailyGoal: number;
  streak: number;
  bestStreak: number;
  lastGoalDay: string | null; // último dia em que a meta diária foi batida
  freezes: number; // "protetor de ofensiva": salva 1 dia perdido
  stars: Record<string, number>; // lessonId -> 0..3
  review: ReviewItem[];
}

export function today(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return today(new Date(y, m - 1, d + n));
}

export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

export function emptyProgress(): Progress {
  return {
    version: 1,
    xpTotal: 0,
    xpByDay: {},
    dailyGoal: DEFAULT_DAILY_GOAL,
    streak: 0,
    bestStreak: 0,
    lastGoalDay: null,
    freezes: 1,
    stars: {},
    review: [],
  };
}

/**
 * Ofensiva "viva" hoje: se o último dia com meta batida foi ontem ou hoje, continua.
 * Se faltou exatamente 1 dia e há protetor, o protetor é consumido. Senão, zera.
 */
export function reconcileStreak(p: Progress, day = today()): Progress {
  if (!p.lastGoalDay) return p;
  const gap = daysBetween(p.lastGoalDay, day);
  if (gap <= 1) return p;
  if (gap === 2 && p.freezes > 0) {
    return { ...p, freezes: p.freezes - 1, lastGoalDay: addDays(day, -1) };
  }
  return { ...p, streak: 0 };
}

/** Soma XP no dia e, se a meta diária foi cruzada agora, avança a ofensiva. */
export function addXp(p: Progress, amount: number, day = today()): { progress: Progress; goalReachedNow: boolean } {
  const base = reconcileStreak(p, day);
  const before = base.xpByDay[day] ?? 0;
  const after = before + amount;
  const next: Progress = { ...base, xpTotal: base.xpTotal + amount, xpByDay: { ...base.xpByDay, [day]: after } };
  const goalReachedNow = before < base.dailyGoal && after >= base.dailyGoal;
  if (goalReachedNow && base.lastGoalDay !== day) {
    next.streak = base.streak + 1;
    next.bestStreak = Math.max(base.bestStreak, next.streak);
    next.lastGoalDay = day;
    if (next.streak % 7 === 0) next.freezes = Math.min(next.freezes + 1, 2); // 1 protetor a cada 7 dias, máx. 2
  }
  return { progress: next, goalReachedNow };
}

export function starsFor(mistakes: number): number {
  if (mistakes === 0) return 3;
  if (mistakes <= 2) return 2;
  return 1;
}

export function recordStars(p: Progress, lessonId: string, stars: number): Progress {
  return { ...p, stars: { ...p.stars, [lessonId]: Math.max(p.stars[lessonId] ?? 0, stars) } };
}

/** Errou: o passo entra (ou volta) para a caixa 0 e reaparece amanhã. */
export function scheduleMistake(p: Progress, lessonId: string, stepId: string, day = today()): Progress {
  const rest = p.review.filter((r) => !(r.lessonId === lessonId && r.stepId === stepId));
  return { ...p, review: [...rest, { lessonId, stepId, box: 0, due: addDays(day, REVIEW_INTERVALS_DAYS[0]) }] };
}

/** Resultado de uma revisão: acerto sobe de caixa (intervalo maior); erro volta para a caixa 0. */
export function answerReview(p: Progress, lessonId: string, stepId: string, correct: boolean, day = today()): Progress {
  const review = p.review.flatMap((r) => {
    if (r.lessonId !== lessonId || r.stepId !== stepId) return [r];
    if (!correct) return [{ ...r, box: 0, due: addDays(day, REVIEW_INTERVALS_DAYS[0]) }];
    const box = r.box + 1;
    if (box >= REVIEW_INTERVALS_DAYS.length) return []; // dominado
    return [{ ...r, box, due: addDays(day, REVIEW_INTERVALS_DAYS[box]) }];
  });
  return { ...p, review };
}

export function dueReviews(p: Progress, day = today()): ReviewItem[] {
  return p.review.filter((r) => r.due <= day);
}

export function comboBonus(comboCount: number): number {
  return comboCount > 0 && comboCount % COMBO_STEP === 0 ? COMBO_BONUS : 0;
}

export const PROGRESS_KEY = 'trilha-do-saber:progress:v1';
const KEY = PROGRESS_KEY;

const LEGACY_SQL_W1_ID_MAP: Record<string, string> = {
  'sql-w1-l1': 'sql-w1-p04',
  'sql-w1-l2': 'sql-w1-p04',
  'sql-w1-l3': 'sql-w1-p05',
  'sql-w1-l4': 'sql-w1-p05',
  'sql-w1-l5': 'sql-w1-p05',
  'sql-w1-l6': 'sql-w1-p06',
  'sql-w1-l7': 'sql-w1-p07',
  'sql-w1-boss': 'sql-w1-p12',
};

/** Migra estrelas e revisões salvas com ids antigos (sql-w1-l1..boss) para os novos (sql-w1-p04..p12). */
export function migrateProgress(p: Progress): Progress {
  const hasLegacyStars = Object.keys(p.stars).some((k) => k in LEGACY_SQL_W1_ID_MAP);
  const hasLegacyReview = p.review.some((r) => r.lessonId in LEGACY_SQL_W1_ID_MAP);
  if (!hasLegacyStars && !hasLegacyReview) return p;

  const stars: Record<string, number> = {};
  for (const [id, count] of Object.entries(p.stars)) {
    const mapped = LEGACY_SQL_W1_ID_MAP[id] ?? id;
    stars[mapped] = Math.max(stars[mapped] ?? 0, count);
  }

  const seenReview = new Set<string>();
  const review: ReviewItem[] = [];
  for (const item of p.review) {
    const lessonId = LEGACY_SQL_W1_ID_MAP[item.lessonId] ?? item.lessonId;
    const key = `${lessonId}:${item.stepId}`;
    if (seenReview.has(key)) continue;
    seenReview.add(key);
    review.push({ ...item, lessonId });
  }

  return { ...p, stars, review };
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyProgress();
    return reconcileStreak(migrateProgress({ ...emptyProgress(), ...JSON.parse(raw) }));
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* modo privado: segue sem salvar */
  }
}
