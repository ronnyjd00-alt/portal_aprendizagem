/** Tipos do motor de aprendizagem adaptativa do Laboratório SQL (módulo puro, sem React nem DOM). */

export type Lang = 'pt' | 'en' | 'es';
export type Text = Record<Lang, string>;
export type BaseName = 'main' | 'hidden' | 'extra';
export type Fase = 'prever' | 'montar' | 'depurar' | 'executar' | 'caso_novo' | 'justificar';
export type MissionId = 'missao-a-clientes-sem-pedido' | 'missao-b-where-group-having' | 'missao-c-transferencia-biblioteca';
export type Domain = 'loja' | 'vendas' | 'biblioteca';

/** Uma tentativa registrada. O histórico é só um array delas; o motor não guarda estado próprio. */
export interface Attempt {
  decisionId: string;
  /** ISO 8601. Vem de fora para os testes poderem injetar o tempo. */
  at: string;
  correct: boolean;
  /** Quantas dicas a pessoa abriu antes desta tentativa. */
  hintsUsed: number;
  /** Bases em que a consulta passou. Para escolhas (choice/mistake) fica vazio. */
  basesPassed: BaseName[];
  /** Impressão digital da resposta (consulta normalizada ou id da alternativa). Ver `answerFingerprint`. */
  answer?: string;
  /** true quando a tentativa foi numa variante mostrada após um erro. */
  variant?: boolean;
}

/** Nível de evidência por decisão, do mais fraco ao mais forte. */
export type Evidence = 'nenhuma' | 'assistida' | 'independente' | 'transferencia';

export interface DecisionInfo {
  id: string;
  missionId: MissionId;
  fase: Fase;
  /** Conceitos que a decisão exercita (ids estáveis, usados para pular prática comprovada). */
  concepts: string[];
  /** Bases em que a consulta precisa passar para a tentativa valer como independente. */
  requiredBases: BaseName[];
  /** Decisões cuja evidência mínima é exigida antes desta (pré-requisito). */
  requires: string[];
  /** Domínio do problema; transferência = independente num domínio diferente de onde o conceito foi praticado. */
  domain: Domain;
  /** Decisão que vale como prova de transferência. */
  transfer?: boolean;
}

export type RecommendationKind = 'revisao' | 'pratica' | 'variante' | 'caso_novo' | 'transferencia' | 'concluido';

export interface Recommendation {
  kind: RecommendationKind;
  missionId?: MissionId;
  decisionId?: string;
  /** Base em que a próxima tentativa deve rodar (variante usa outra base, nunca a mesma tela). */
  base?: BaseName;
  reason: Text;
}

export interface ReviewItem {
  decisionId: string;
  /** Etapa atual: 0 → revisão em 1 dia, 1 → 3 dias, 2 → 7 dias, 3 → concluída. */
  stage: number;
  due: string;
}
