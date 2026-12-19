/** Tipos do motor de aprendizagem adaptativa do Laboratório SQL (módulo puro, sem React nem DOM). */

export type Lang = 'pt' | 'en' | 'es';
export type Text = Record<Lang, string>;
export type BaseName = 'main' | 'hidden' | 'extra';
export type Fase = 'prever' | 'montar' | 'depurar' | 'executar' | 'caso_novo' | 'justificar';
export type MissionId = 'missao-a-clientes-sem-pedido' | 'missao-b-where-group-having' | 'missao-c-transferencia-biblioteca';
export type Domain = 'loja' | 'vendas' | 'biblioteca';

/** choice = escolher alternativa; build = montou com blocos prontos (andaime); sql = escreveu a consulta. */
export type AttemptKind = 'choice' | 'build' | 'sql';

/** Uma tentativa registrada. O histórico é só um array delas; o motor não guarda estado próprio.
 *  Campos marcados v2 são opcionais para continuar lendo históricos da rodada 3. */
export interface Attempt {
  /** v2: versão do formato do registro. */
  v?: 2;
  /** v2: id estável da tentativa (evita contar duas vezes o mesmo evento). */
  id?: string;
  /** v2: versão do conteúdo avaliado (ex.: 'missoes-v2'). */
  contentVersion?: string;
  /** Decisão da missão a que a tentativa se refere (numa recuperação, a decisão que foi errada). */
  decisionId: string;
  /** v2: item realmente resolvido: o próprio id da decisão ou o id de um caso de recuperação (variante). */
  itemId?: string;
  /** v2: tipo de resposta. Sem ele, deduz pela fase da decisão. */
  kind?: AttemptKind;
  /** v2: veio do registro antigo (portal.laboratorio.v2), sem evidência: nunca vira domínio. */
  legacy?: boolean;
  /** v2: bases que o verificador chegou a rodar (ele para na primeira que falha). */
  basesEvaluated?: BaseName[];
  /** ISO 8601. Vem de fora para os testes poderem injetar o tempo. */
  at: string;
  correct: boolean;
  /** Quantas dicas a pessoa abriu antes desta tentativa. */
  hintsUsed: number;
  /** Bases em que a consulta passou. Para escolhas (choice/mistake) fica vazio. */
  basesPassed: BaseName[];
  /** Impressão digital da resposta (consulta normalizada ou id da alternativa). Ver `answerFingerprint`. */
  answer?: string;
  /** Rodada 3: true quando a tentativa foi numa variante. Sem itemId, é tratada como apoio. */
  variant?: boolean;
}

/** Nível de evidência, do mais fraco ao mais forte.
 *  concluida: acertou uma escolha ou veio do registro antigo (mostra contato, não domínio de SQL).
 *  assistida: escreveu SQL certo com dica, blocos prontos, nova tentativa ou bases incompletas.
 *  independente: 1ª tentativa naquele item, SQL escrito sem dica, passou em todas as bases exigidas.
 *  transferencia: independente num caso de outro domínio marcado para transferência (c2, c3). */
export type Evidence = 'nenhuma' | 'concluida' | 'assistida' | 'independente' | 'transferencia';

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
  /** Item a abrir: id da decisão ou de um caso de recuperação (variante com dados próprios). */
  itemId?: string;
  /** Revisões e recuperações nunca bloqueiam: a pessoa pode seguir a trilha. */
  optional?: boolean;
  /** Base em que a próxima tentativa deve rodar (variante usa outra base, nunca a mesma tela). */
  base?: BaseName;
  reason: Text;
}

export interface ReviewItem {
  /** Conceito revisado (a revisão é por conceito, não por tela). */
  concept: string;
  /** Decisão de onde o conceito veio (para escolher o item da revisão). */
  decisionId: string;
  /** Etapa atual: 0 → revisão em 1 dia, 1 → 3 dias, 2 → 7 dias, 3 → concluída. */
  stage: number;
  /** Dia local (dias desde 1970 no fuso da pessoa) a partir do qual a revisão vale. */
  dueDay: number;
  /** pendente = adiada depois de 2 erros (começa sem prova); prova = veio de resolução independente. */
  origin: 'prova' | 'pendente';
}
