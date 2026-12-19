import { allBases, failStreak, itemOf, kindOf, scored } from './evidence';
import { atLeast } from './evidence';
import { DECISIONS } from './catalog';
import { dedupe } from './evidence';
import type { Attempt, ReviewItem } from './types';

export const REVIEW_DAYS = [1, 3, 7] as const;
const DAY = 86_400_000;

/** Relógio e fuso injetáveis. offsetMinutes = hora local − UTC (Brasília = −180). */
export interface Clock { now: Date; offsetMinutes?: number }
/** Dia local (inteiro) de uma data ISO, no fuso dado. */
export const localDay = (iso: string | Date, offsetMinutes = 0) =>
  Math.floor(((typeof iso === 'string' ? Date.parse(iso) : iso.getTime()) + offsetMinutes * 60_000) / DAY);

/** Agenda de revisão 1/3/7 dias, por conceito e por dia do calendário local.
 *  Começa quando o conceito é resolvido de forma independente em qualquer item (decisão ou recuperação),
 *  ou como revisão pendente quando a pessoa segue adiante depois de 2 erros.
 *  Na data ou depois: acerto sem dica, com SQL escrito e todas as bases avança; erro volta para 1 dia.
 *  Atraso não pune: a revisão só fica disponível até ser feita. Antes da data, nada muda. */
export function reviewSchedule(history: Attempt[], offsetMinutes = 0): ReviewItem[] {
  const items = new Map<string, ReviewItem>();
  const h = dedupe(history);
  const s = scored(h);
  s.forEach(({ a, level }, i) => {
    const day = localDay(a.at, offsetMinutes);
    const item = itemOf(a)!;
    for (const concept of item.concepts) {
      const cur = items.get(concept);
      if (!cur) {
        if (atLeast(level, 'independente')) items.set(concept, { concept, decisionId: a.decisionId, stage: 0, dueDay: day + REVIEW_DAYS[0], origin: 'prova' });
        continue;
      }
      if (cur.stage >= REVIEW_DAYS.length || day < cur.dueDay) continue;
      const ok = a.correct && a.hintsUsed === 0 && kindOf(a) === 'sql' && allBases(a);
      if (ok) {
        const stage = cur.stage + 1;
        items.set(concept, { ...cur, stage, dueDay: stage < REVIEW_DAYS.length ? day + REVIEW_DAYS[stage] : cur.dueDay });
      } else if (kindOf(a) !== 'choice') items.set(concept, { ...cur, stage: 0, dueDay: day + REVIEW_DAYS[0] });
    }
    // Pendência: no 2º erro seguido, a pessoa segue com os conceitos marcados para revisar amanhã.
    if (!a.correct && failStreak(h.slice(0, i + 1), a.decisionId) === 2) {
      const d = DECISIONS.find((x) => x.id === a.decisionId)!;
      for (const concept of d.concepts) if (!items.has(concept)) items.set(concept, { concept, decisionId: d.id, stage: 0, dueDay: day + 1, origin: 'pendente' });
    }
  });
  return [...items.values()];
}

/** Revisões disponíveis hoje (no fuso da pessoa), as mais antigas primeiro. */
export function dueReviews(history: Attempt[], now: Date, offsetMinutes = 0): ReviewItem[] {
  const today = localDay(now, offsetMinutes);
  return reviewSchedule(history, offsetMinutes).filter((r) => r.stage < REVIEW_DAYS.length && r.dueDay <= today)
    .sort((x, y) => x.dueDay - y.dueDay || x.concept.localeCompare(y.concept));
}
