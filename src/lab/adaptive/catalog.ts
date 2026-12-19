import type { BaseName, DecisionInfo, Domain, Fase, MissionId } from './types';

const A: MissionId = 'missao-a-clientes-sem-pedido';
const B: MissionId = 'missao-b-where-group-having';
const C: MissionId = 'missao-c-transferencia-biblioteca';
const ALL: BaseName[] = ['main', 'hidden', 'extra'];
const MH: BaseName[] = ['main', 'hidden'];

function d(id: string, missionId: MissionId, fase: Fase, domain: Domain, concepts: string[], requires: string[] = [], extra: Partial<DecisionInfo> = {}): DecisionInfo {
  const kind = fase === 'prever' || fase === 'depurar' || fase === 'justificar' ? [] : fase === 'caso_novo' ? ALL : MH;
  return { id, missionId, fase, domain, concepts, requires, requiredBases: kind, ...extra };
}

/** Catálogo das 3 missões com os IDs reais de handoffs/2026-12-19-claude-missoes-v2/missoes.json. */
export const DECISIONS: DecisionInfo[] = [
  d('a1', A, 'prever', 'loja', ['join.inner_vs_left']),
  d('a2', A, 'montar', 'loja', ['join.left_is_null']),
  d('a3', A, 'depurar', 'loja', ['join.count_null']),
  d('a4', A, 'executar', 'loja', ['join.on_vs_where', 'join.count_null', 'group.by_id']),
  d('a5', A, 'caso_novo', 'loja', ['join.left_is_null', 'join.on_vs_where'], ['a2']),
  d('a6', A, 'caso_novo', 'loja', ['join.on_vs_where', 'having.after_group', 'join.left_is_null'], ['a4']),
  d('b1', B, 'prever', 'vendas', ['where.before_group']),
  d('b2', B, 'montar', 'vendas', ['where.before_group', 'having.after_group']),
  d('b3', B, 'depurar', 'vendas', ['group.bare_column']),
  d('b4', B, 'executar', 'vendas', ['group.two_columns', 'count.null']),
  d('b5', B, 'caso_novo', 'vendas', ['where.before_group', 'order.ties'], ['b2']),
  d('c1', C, 'prever', 'biblioteca', ['where.dates'], ['a5', 'b5']),
  d('c2', C, 'caso_novo', 'biblioteca', ['join.left_is_null', 'join.on_vs_where'], ['a5'], { transfer: true }),
  d('c3', C, 'caso_novo', 'biblioteca', ['having.after_group', 'count.distinct'], ['b5'], { transfer: true }),
  d('c4', C, 'justificar', 'biblioteca', ['join.on_vs_where']),
];

export const MISSION_ORDER: MissionId[] = [A, B, C];
export const byId = new Map(DECISIONS.map((x) => [x.id, x]));
export function decision(id: string): DecisionInfo {
  const x = byId.get(id);
  if (!x) throw new Error(`Decisão desconhecida: ${id}`);
  return x;
}
export const missionDecisions = (m: MissionId) => DECISIONS.filter((x) => x.missionId === m);
