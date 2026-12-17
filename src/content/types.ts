// Modelo fixo de lição. Toda trilha (SQL, Python, Excel, idiomas) usa os mesmos tipos de passo,
// então o motor do jogo é um só e o conteúdo é só dado.

export type Step =
  | IntroStep
  | ConceptStep
  | ChoiceStep
  | BuildStep
  | MistakeStep
  | SqlStep
  | RecapStep;

/** Abertura: a raposa apresenta o desafio da fase com uma história curta. */
export interface IntroStep {
  kind: 'intro';
  id: string;
  fox: string;
}

/** Conceito: explicação curta + sintaxe + exemplo executável. */
export interface ConceptStep {
  kind: 'concept';
  id: string;
  title: string;
  body: string[]; // parágrafos curtos; `código` entre crases vira <code>
  syntax?: string;
  example?: string; // consulta que o aluno pode executar
  tip?: string;
}

/** Pergunta de múltipla escolha. Cada alternativa errada explica POR QUE está errada. */
export interface ChoiceStep {
  kind: 'choice';
  id: string;
  question: string;
  code?: string;
  options: { text: string; correct?: boolean; why: string }[];
}

/** Montar a consulta com blocos (bom no celular, antes de digitar). */
export interface BuildStep {
  kind: 'build';
  id: string;
  prompt: string;
  answer: string[]; // blocos na ordem certa
  distractors?: string[];
  /** Opcional: por que cada bloco que sobra está errado, para o diagnóstico (chave = o bloco). */
  distractorWhy?: Record<string, string>;
  explain: string;
}

/** Erro comum: mostra uma consulta errada e pede o diagnóstico. */
export interface MistakeStep {
  kind: 'mistake';
  id: string;
  prompt: string;
  wrongCode: string;
  options: { text: string; correct?: boolean; why: string }[];
}

/** Exercício real: o aluno escreve SQL e o resultado é comparado ao da resposta oficial. */
export interface SqlStep {
  kind: 'sql';
  id: string;
  prompt: string;
  starter?: string;
  solution: string;
  ordered?: boolean; // a ordem das linhas importa (quando o enunciado pede ORDER BY)
  hints: string[];
}

/** Revisão: resumo do que foi aprendido. */
export interface RecapStep {
  kind: 'recap';
  id: string;
  points: string[];
}

export interface Lesson {
  id: string;
  title: string;
  subtitle: string;
  objectives: string[];
  sources: { label: string; url: string }[]; // documentação oficial que embasa a lição
  steps: Step[];
}

export interface WorldLevel {
  id: string;
  number: number;
  title: string;
  boss?: boolean;
  lesson?: Lesson; // sem lição = "em construção"
}

export interface World {
  id: string;
  title: string;
  description: string;
  levels: WorldLevel[];
}

/** Passos que valem pontos e podem voltar na revisão espaçada. */
export type GradedStep = ChoiceStep | BuildStep | MistakeStep | SqlStep;

export function isGraded(step: Step): step is GradedStep {
  return step.kind === 'choice' || step.kind === 'build' || step.kind === 'mistake' || step.kind === 'sql';
}
