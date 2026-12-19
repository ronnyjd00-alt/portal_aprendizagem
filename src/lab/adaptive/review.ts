import { dedupe, isIndependent } from './evidence';
import { decision } from './catalog';
import type { Attempt, ReviewItem } from './types';

export const REVIEW_DAYS = [1, 3, 7] as const;
const DAY = 86_400_000;
const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * DAY).toISOString();

/** Agenda de revisão 1/3/7 dias para as decisões caso_novo resolvidas de forma independente.
 *  Acerto na revisão (sem dica, todas as bases, na data ou depois) avança a etapa; erro volta para 1 dia. */
export function reviewSchedule(history: Attempt[]): ReviewItem[] {
  const h = dedupe(history);
  const items = new Map<string, ReviewItem>();
  h.forEach((a, i) => {
    const info = decision(a.decisionId);
    if (info.fase !== 'caso_novo') return;
    const cur = items.get(a.decisionId);
    if (!cur) {
      if (isIndependent(a, h.slice(0, i))) items.set(a.decisionId, { decisionId: a.decisionId, stage: 0, due: addDays(a.at, REVIEW_DAYS[0]) });
      return;
    }
    if (cur.stage >= REVIEW_DAYS.length || a.at < cur.due) return; // antes da data não conta como revisão
    const ok = a.correct && a.hintsUsed === 0 && info.requiredBases.every((b) => a.basesPassed.includes(b));
    if (ok) {
      const stage = cur.stage + 1;
      items.set(a.decisionId, { decisionId: a.decisionId, stage, due: stage < REVIEW_DAYS.length ? addDays(a.at, REVIEW_DAYS[stage]) : cur.due });
    } else items.set(a.decisionId, { decisionId: a.decisionId, stage: 0, due: addDays(a.at, REVIEW_DAYS[0]) });
  });
  return [...items.values()];
}

export const dueReviews = (history: Attempt[], now: Date) =>
  reviewSchedule(history).filter((r) => r.stage < REVIEW_DAYS.length && Date.parse(r.due) <= now.getTime()).sort((x, y) => x.due.localeCompare(y.due));
