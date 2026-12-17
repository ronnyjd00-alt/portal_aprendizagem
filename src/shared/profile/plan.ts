import type { Goal, TrackId, UserProfile } from './types';
import { visibleTracks } from './tracks';

// Ordem preferida por meta. A trilha personalizada segue esta ordem,
// mas só com o que a pessoa escolheu como interesse.
const ORDER_BY_GOAL: Record<Goal, TrackId[]> = {
  job: ['sql', 'excel', 'powerbi', 'python', 'english', 'spanish', 'portuguese'],
  'career-change': ['sql', 'excel', 'powerbi', 'python', 'english', 'spanish', 'portuguese'],
  promotion: ['excel', 'powerbi', 'sql', 'python', 'english', 'spanish', 'portuguese'],
  studies: ['python', 'sql', 'excel', 'english', 'spanish', 'portuguese', 'powerbi'],
  travel: ['english', 'spanish', 'portuguese', 'excel', 'sql', 'python', 'powerbi'],
  'own-business': ['excel', 'powerbi', 'english', 'spanish', 'portuguese', 'sql', 'python'],
  curiosity: ['python', 'sql', 'english', 'spanish', 'portuguese', 'excel', 'powerbi'],
};

/** Monta a ordem das trilhas a partir da meta e dos interesses (sem a língua nativa). */
export function buildPlan(p: Pick<UserProfile, 'goal' | 'interests' | 'locale'>): TrackId[] {
  const allowed = new Set(visibleTracks(p.locale).map((t) => t.id));
  const order = ORDER_BY_GOAL[p.goal ?? 'curiosity'];
  const chosen = p.interests.filter((id) => allowed.has(id));
  if (chosen.length === 0) return order.filter((id) => allowed.has(id)).slice(0, 1);
  return [...chosen].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}
