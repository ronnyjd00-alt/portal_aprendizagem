import { DECISIONS, MISSION_ORDER, decision, missionDecisions } from './catalog';
import { atLeast, decisionsPerConcept, dedupe, evidenceMap, evidenceOf, failStreak, itemIdOf, provenConcepts, recovered } from './evidence';
import { ITEMS, recoveryItems } from './items';
import { dueReviews } from './review';
import type { Attempt, DecisionInfo, Evidence, MissionId, Recommendation, Text } from './types';

export interface RecommendOptions {
  /** A pessoa pediu para ir direto ao desafio (pular prática). Pré-requisitos continuam valendo. */
  preferChallenge?: boolean;
  /** Erros seguidos numa decisão antes de seguir com revisão pendente (evita loop). Padrão 2. */
  maxFails?: number;
  /** Fuso da pessoa (hora local − UTC, em minutos) para contar dias de revisão. */
  offsetMinutes?: number;
  /** Práticas que a pessoa aceitou pular. */
  skipped?: string[];
}

/** Evidência mínima por conceito para oferecer pular prática redundante. */
export const SKIP_MIN_DECISIONS = 3;

const T = (pt: string, en: string, es: string): Text => ({ pt, en, es });

/** Decisões adiadas: erradas maxFails vezes seguidas. Liberam o caminho, mas não contam como domínio. */
function postponed(history: Attempt[], maxFails: number): Set<string> {
  return new Set(DECISIONS.filter((d) => failStreak(history, d.id) >= maxFails).map((d) => d.id));
}

interface Ctx { ev: Map<string, Evidence>; proven: Set<string>; later: Set<string>; skipped: Set<string>; history: Attempt[] }

const done = (d: DecisionInfo, c: Ctx) => atLeast(evidenceOf(c.ev, d.id), 'concluida') || recovered(c.history, d.id) || c.skipped.has(d.id);
const satisfied = (id: string, c: Ctx) => done(decision(id), c) || c.later.has(id) || decision(id).concepts.every((k) => c.proven.has(k));
const requirementsMet = (d: DecisionInfo, c: Ctx) => d.requires.every((r) => satisfied(r, c));

function kindOf(d: DecisionInfo): Recommendation['kind'] {
  if (d.transfer) return 'transferencia';
  return d.fase === 'caso_novo' ? 'caso_novo' : 'pratica';
}

export interface Plan {
  /** Próximo passo do caminho recomendado. */
  next: Recommendation;
  /** Revisão do dia, opcional: nunca bloqueia o caminho. */
  review?: Recommendation;
  /** Práticas que dá para pular: conceitos já resolvidos sozinho e com evidência suficiente. */
  skippable: string[];
  /** Decisões adiadas depois de 2 erros, com revisão marcada. */
  pending: string[];
}

function context(history: Attempt[], opts: RecommendOptions): Ctx {
  return { ev: evidenceMap(history), proven: provenConcepts(history), later: postponed(history, opts.maxFails ?? 2), skipped: new Set(opts.skipped ?? []), history };
}

/** Práticas redundantes: todos os conceitos provados sozinho e com ≥ SKIP_MIN_DECISIONS decisões significativas. */
export function skippable(history: Attempt[], opts: RecommendOptions = {}): string[] {
  const c = context(history, opts);
  const count = decisionsPerConcept(history);
  return DECISIONS.filter((d) => d.fase !== 'caso_novo' && !done(d, c) && !c.later.has(d.id)
    && d.concepts.every((k) => c.proven.has(k) && (count.get(k) ?? 0) >= SKIP_MIN_DECISIONS)).map((d) => d.id);
}

function nextStep(history: Attempt[], c: Ctx, opts: RecommendOptions): Recommendation {
  const tried = new Set(dedupe(history).map(itemIdOf));
  for (const m of MISSION_ORDER) {
    const pending = missionDecisions(m).filter((d) => !done(d, c) && !c.later.has(d.id));
    if (!pending.length) continue;
    const ordered = opts.preferChallenge ? [...pending.filter((d) => d.fase === 'caso_novo'), ...pending.filter((d) => d.fase !== 'caso_novo')] : pending;
    for (const d of ordered) {
      if (!requirementsMet(d, c)) {
        const missing = d.requires.find((r) => !satisfied(r, c))!;
        if (decision(missing).missionId !== m) continue;
        return { kind: 'pratica', missionId: m, decisionId: missing, itemId: missing, base: 'main',
          reason: T(`Antes de ${d.id}, resolva ${missing}, que prepara o mesmo raciocínio.`, `Before ${d.id}, solve ${missing}, which builds the same reasoning.`, `Antes de ${d.id}, resuelve ${missing}, que prepara el mismo razonamiento.`) };
      }
      if (failStreak(history, d.id) > 0) {
        const fresh = recoveryItems(d.id).find((i) => !tried.has(i.id));
        if (fresh) return { kind: 'variante', missionId: m, decisionId: d.id, itemId: fresh.id, base: 'main', optional: true,
          reason: T('Caso novo, com outro cenário e outros dados: resolver sozinho mostra que o erro ficou para trás.', 'A new case, with another scenario and data: solving it alone shows the mistake is behind you.', 'Caso nuevo, con otro escenario y otros datos: resolverlo solo muestra que el error quedó atrás.') };
        return { kind: 'variante', missionId: m, decisionId: d.id, itemId: d.id, base: 'main',
          reason: T(`Nova tentativa de ${d.id}, agora com a explicação do erro em mente.`, `New attempt at ${d.id}, now with the error explanation in mind.`, `Nuevo intento de ${d.id}, ahora con la explicación del error en mente.`) };
      }
      return { kind: kindOf(d), missionId: m, decisionId: d.id, itemId: d.id, base: 'main',
        reason: d.transfer
          ? T('Problema novo, em outro domínio, sem dicas: é aqui que se prova a transferência.', 'A new problem in another domain, with no hints: this is where transfer is shown.', 'Problema nuevo, en otro dominio, sin pistas: aquí se demuestra la transferencia.')
          : d.fase === 'caso_novo'
            ? T('Caso novo sem dicas: resolver sozinho vale como domínio.', 'New case with no hints: solving it alone counts as mastery.', 'Caso nuevo sin pistas: resolverlo solo cuenta como dominio.')
            : T(`Próxima prática da missão: ${d.fase.replace('_', ' ')}.`, `Next practice step in the mission: ${d.fase.replace('_', ' ')}.`, `Siguiente práctica de la misión: ${d.fase.replace('_', ' ')}.`) };
    }
  }
  return { kind: 'concluido', reason: T('Nada pendente no caminho agora. Volte quando houver revisão marcada.', 'Nothing pending on the path now. Come back when a review is due.', 'Nada pendiente en el camino ahora. Vuelve cuando haya un repaso programado.') };
}

/** Plano completo: próximo passo, revisão do dia (opcional), práticas puláveis e pendências. Puro. */
export function plan(history: Attempt[], now: Date, opts: RecommendOptions = {}): Plan {
  const c = context(history, opts);
  const next = nextStep(history, c, opts);
  const r = dueReviews(history, now, opts.offsetMinutes)[0];
  let review: Recommendation | undefined;
  if (r) {
    const h = dedupe(history);
    const lastSeen = (id: string) => Math.max(-1, ...h.filter((a) => itemIdOf(a) === id).map((a) => Date.parse(a.at)));
    const candidates = ITEMS.filter((i) => i.defaultKind === 'sql' && i.concepts.includes(r.concept))
      .sort((x, y) => lastSeen(x.id) - lastSeen(y.id) || Number(y.recovery) - Number(x.recovery));
    const item = candidates[0];
    const d = decision(item.recovery ? r.decisionId : item.id);
    review = { kind: 'revisao', missionId: d.missionId, decisionId: d.id, itemId: item.id, base: 'main', optional: true,
      reason: T('Revisão do dia: o mesmo conceito num caso que você não vê há mais tempo.', 'Today\'s review: the same concept in the case you have not seen for longest.', 'Repaso del día: el mismo concepto en el caso que no ves hace más tiempo.') };
  }
  return { next, review, skippable: skippable(history, opts), pending: [...c.later] };
}

/** Compatível com a rodada 3: revisão do dia, se houver; senão o próximo passo. */
export function recommend(history: Attempt[], now: Date, opts: RecommendOptions = {}): Recommendation {
  const p = plan(history, now, opts);
  return p.review ?? p.next;
}

export interface MissionStatus { missionId: MissionId; access: boolean; mastery: Evidence; postponed: string[] }

/** Resumo por missão: acesso (pré-requisitos atendidos, mesmo com apoio) × domínio (só sem ajuda). */
export function missionStatus(history: Attempt[], maxFails = 2): MissionStatus[] {
  const c = context(history, { maxFails });
  return MISSION_ORDER.map((m) => {
    const list = missionDecisions(m);
    const access = list.every((d) => requirementsMet(d, c) || list.some((x) => d.requires.includes(x.id)));
    const challenges = list.filter((d) => d.fase === 'caso_novo').map((d) => evidenceOf(c.ev, d.id));
    const order: Evidence[] = ['transferencia', 'independente', 'assistida', 'concluida', 'nenhuma'];
    const mastery = order.find((e) => challenges.some((x) => x === e)) ?? 'nenhuma';
    return { missionId: m, access, mastery, postponed: list.filter((d) => c.later.has(d.id)).map((d) => d.id) };
  });
}
