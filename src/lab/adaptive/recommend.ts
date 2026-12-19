import { DECISIONS, MISSION_ORDER, decision, missionDecisions } from './catalog';
import { atLeast, evidenceMap, evidenceOf, failStreak, provenConcepts } from './evidence';
import { dueReviews } from './review';
import type { Attempt, BaseName, DecisionInfo, Evidence, MissionId, Recommendation, Text } from './types';

export interface RecommendOptions {
  /** A pessoa pediu para ir direto ao desafio (pular prática). Pré-requisitos continuam valendo. */
  preferChallenge?: boolean;
  /** Erros seguidos numa decisão antes de liberar a próxima com apoio (evita loop). Padrão 2. */
  maxFails?: number;
}

const T = (pt: string, en: string, es: string): Text => ({ pt, en, es });
const REVIEW_BASE: BaseName[] = ['hidden', 'extra', 'hidden'];

/** Decisões adiadas: erradas maxFails vezes seguidas. Liberam o acesso, mas não contam como domínio. */
function postponed(history: Attempt[], maxFails: number): Set<string> {
  return new Set(DECISIONS.filter((d) => failStreak(history, d.id) >= maxFails).map((d) => d.id));
}

function satisfied(id: string, ev: Map<string, Evidence>, proven: Set<string>, later: Set<string>): boolean {
  const info = decision(id);
  return atLeast(evidenceOf(ev, id), 'assistida') || later.has(id) || info.concepts.every((c) => proven.has(c));
}

const requirementsMet = (d: DecisionInfo, ev: Map<string, Evidence>, proven: Set<string>, later: Set<string>) =>
  d.requires.every((r) => satisfied(r, ev, proven, later));

/** Decisão já resolvida? Prática: qualquer acerto. Caso novo: qualquer acerto (assistido preserva o acesso). */
const done = (d: DecisionInfo, ev: Map<string, Evidence>) => atLeast(evidenceOf(ev, d.id), 'assistida');

function kindOf(d: DecisionInfo): Recommendation['kind'] {
  if (d.transfer) return 'transferencia';
  return d.fase === 'caso_novo' ? 'caso_novo' : 'pratica';
}

/** Recomenda a próxima decisão. Puro: mesmo histórico e mesma data, mesma resposta. */
export function recommend(history: Attempt[], now: Date, opts: RecommendOptions = {}): Recommendation {
  const maxFails = opts.maxFails ?? 2;
  const review = dueReviews(history, now)[0];
  if (review) {
    const d = decision(review.decisionId);
    return { kind: 'revisao', missionId: d.missionId, decisionId: d.id, base: REVIEW_BASE[review.stage] ?? 'hidden',
      reason: T(`Revisão do dia: refaça ${d.id} com outros dados.`, `Today's review: redo ${d.id} with different data.`, `Repaso del día: rehaz ${d.id} con otros datos.`) };
  }
  const ev = evidenceMap(history);
  const proven = provenConcepts(ev);
  const later = postponed(history, maxFails);

  for (const m of MISSION_ORDER) {
    const list = missionDecisions(m);
    const pending = list.filter((d) => !done(d, ev) && !later.has(d.id));
    if (!pending.length) continue;
    // Prática comprovada: pula decisões não-desafio cujos conceitos já foram resolvidos sozinho.
    const useful = pending.filter((d) => d.fase === 'caso_novo' || !d.concepts.every((c) => proven.has(c)));
    const ordered = opts.preferChallenge ? [...useful.filter((d) => d.fase === 'caso_novo'), ...useful.filter((d) => d.fase !== 'caso_novo')] : useful;
    for (const d of ordered) {
      if (!requirementsMet(d, ev, proven, later)) {
        const missing = d.requires.find((r) => !satisfied(r, ev, proven, later))!;
        const md = decision(missing);
        if (md.missionId !== m || later.has(missing)) continue;
        return { kind: 'pratica', missionId: m, decisionId: missing,
          reason: T(`Antes de ${d.id}, resolva ${missing}: é pré-requisito.`, `Before ${d.id}, solve ${missing}: it is a prerequisite.`, `Antes de ${d.id}, resuelve ${missing}: es requisito previo.`) };
      }
      const fails = failStreak(history, d.id);
      if (fails > 0) {
        return { kind: 'variante', missionId: m, decisionId: d.id, base: fails === 1 ? 'hidden' : 'extra',
          reason: T(`Nova tentativa de ${d.id} com dados diferentes, depois da explicação do erro.`, `New attempt at ${d.id} with different data, after the error explanation.`, `Nuevo intento de ${d.id} con datos distintos, después de explicar el error.`) };
      }
      return { kind: kindOf(d), missionId: m, decisionId: d.id, base: 'main',
        reason: d.transfer
          ? T('Problema novo, em outro domínio, sem dicas: é aqui que se prova a transferência.', 'A new problem in another domain, with no hints: this is where transfer is shown.', 'Problema nuevo, en otro dominio, sin pistas: aquí se demuestra la transferencia.')
          : d.fase === 'caso_novo'
            ? T('Caso novo sem dicas: resolver sozinho vale como domínio.', 'New case with no hints: solving it alone counts as mastery.', 'Caso nuevo sin pistas: resolverlo solo cuenta como dominio.')
            : T('Próxima prática da missão.', 'Next practice step in the mission.', 'Siguiente práctica de la misión.') };
    }
  }
  return { kind: 'concluido', reason: T('Nada pendente agora. Volte quando houver revisão marcada.', 'Nothing pending now. Come back when a review is due.', 'Nada pendiente ahora. Vuelve cuando haya un repaso programado.') };
}

export interface MissionStatus { missionId: MissionId; access: boolean; mastery: Evidence; postponed: string[] }

/** Resumo por missão: acesso (pré-requisitos atendidos, mesmo com apoio) × domínio (só sem ajuda). */
export function missionStatus(history: Attempt[], maxFails = 2): MissionStatus[] {
  const ev = evidenceMap(history);
  const proven = provenConcepts(ev);
  const later = postponed(history, maxFails);
  return MISSION_ORDER.map((m) => {
    const list = missionDecisions(m);
    const access = list.every((d) => requirementsMet(d, ev, proven, later) || list.some((x) => d.requires.includes(x.id)));
    const challenges = list.filter((d) => d.fase === 'caso_novo').map((d) => evidenceOf(ev, d.id));
    const order: Evidence[] = ['transferencia', 'independente', 'assistida', 'nenhuma'];
    const mastery = order.find((e) => challenges.some((c) => c === e)) ?? 'nenhuma';
    return { missionId: m, access, mastery, postponed: list.filter((d) => later.has(d.id)).map((d) => d.id) };
  });
}
