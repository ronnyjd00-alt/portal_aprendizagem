import { DECISIONS, byId } from './catalog';
import { VARIANTS } from './variants';
import type { AttemptKind, BaseName } from './types';

/** Algo que a pessoa resolve: uma decisão da missão ou um caso de recuperação com dados próprios. */
export interface Item {
  id: string;
  /** Decisões que o item cobre. Para uma decisão, ela mesma. */
  covers: string[];
  concepts: string[];
  requiredBases: BaseName[];
  /** Domínio do problema (para variante, o próprio caso). */
  domain: string;
  defaultKind: AttemptKind;
  recovery: boolean;
}

const ALL: BaseName[] = ['main', 'hidden', 'extra'];

/** Conceitos que cada caso de recuperação exercita (conferidos nos contraexemplos de variants.ts). */
const VARIANT_CONCEPTS: Record<string, string[]> = {
  'v-join-oficina': ['join.left_is_null', 'join.on_vs_where'],
  'v-join-musica': ['join.count_null', 'count.distinct', 'group.by_id'],
  'v-wh-delivery': ['where.before_group', 'having.after_group', 'order.ties', 'count.null'],
  'v-wh-academia': ['count.distinct', 'where.dates', 'having.after_group', 'order.ties'],
};

const choiceFase = new Set(['prever', 'depurar', 'justificar']);

export const ITEMS: Item[] = [
  ...DECISIONS.map((d) => ({ id: d.id, covers: [d.id], concepts: d.concepts, requiredBases: d.requiredBases, domain: d.domain,
    defaultKind: (choiceFase.has(d.fase) ? 'choice' : 'sql') as AttemptKind, recovery: false })),
  ...VARIANTS.map((v) => ({ id: v.id, covers: v.replaces, concepts: VARIANT_CONCEPTS[v.id] ?? [], requiredBases: ALL, domain: v.id,
    defaultKind: 'sql' as AttemptKind, recovery: true })),
];
export const itemById = new Map(ITEMS.map((i) => [i.id, i]));
export const isKnownDecision = (id: string) => byId.has(id);
/** Casos de recuperação para uma decisão errada (nunca a base escondida do próprio desafio). */
export const recoveryItems = (decisionId: string) => ITEMS.filter((i) => i.recovery && i.covers.includes(decisionId));
