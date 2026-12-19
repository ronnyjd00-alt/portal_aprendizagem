/** Modelo comum de conteúdo das trilhas (SQL, Excel, Python, Power BI, inglês, espanhol).
 *  Só dados e funções puras: o mapa (Antigravity/Codex) lê `buildCatalog()` e abre fases por id. */
export type TrackKey = 'sql' | 'excel' | 'python' | 'powerbi' | 'english' | 'spanish';
export type Status = 'available' | 'current' | 'completed' | 'locked' | 'in_development';
export type Level = 'completed' | 'assisted' | 'independent' | 'transfer';

export interface Source { title: string; url: string }

/** Tabela mostrada ao aluno (dados visíveis). */
export interface Table { name?: string; columns: string[]; rows: (string | number | null)[][] }

interface Base { /** o que o aluno demonstrou ao acertar sozinho (resumo específico, ex.: "Você manteve as equipes sem jogos no resultado") */ skill?: string; /** o que rever quando errou nesta atividade */ review?: string; id: string; /** conceito exercitado: base da revisão e do relatório da avaliação */ concept: string; prompt: string; table?: Table[]; hints?: string[]; why?: string }

export type Activity =
  | (Base & { kind: 'choice'; code?: string; options: { text: string; correct?: boolean; why: string }[] })
  /** Ordenar peças. `orders` lista ordens aceitas além da principal (variações corretas). */
  | (Base & { kind: 'order'; pieces: string[]; orders?: string[][] })
  | (Base & { kind: 'match'; pairs: [string, string][] })
  /** Lacuna. `answers` aceita variações; comparação sem acento/caixa/pontuação final. */
  | (Base & { kind: 'fill'; answers: string[] })
  /** Prever a saída de um código Python. */
  | (Base & { kind: 'predict'; code: string; answers: string[] })
  /** Escrever Python. Cada caso roda com um `setup` diferente (valores alternativos) e a saída é comparada. */
  | (Base & { kind: 'py'; starter?: string; /** gabarito de referência: usado nos testes e como exemplo depois de erros */ solution: string; cases: { setup: string; /** código chamado depois do seu (ex.: print(dobro(4))) */ tail?: string; expected: string }[]; wrong?: { code: string; why: string }[] })
  /** Escrever SQL. Três bases de dados; `wrong` explica erros comuns. */
  | (Base & { kind: 'sql'; schema: string; bases: { main: SqlData; hidden: SqlData; extra: SqlData }; solution: string; ordered?: boolean; equivalents?: string[]; wrong?: { sql: string; why: string }[] })
  /** Conversa ramificada: cada escolha certa leva a uma próxima fala ou muda um dado da tarefa. */
  | (Base & { kind: 'dialogue'; lang: 'en' | 'es'; task: Record<string, string>; start: string; nodes: DNode[] })
  /** Escrita curta avaliada por intenção. */
  | (Base & { kind: 'write'; lang: 'en' | 'es'; produce: Produce })
  /** Missão do simulador de Excel já existente (src/features/excel). */
  | { kind: 'excel'; id: string; concept: string; missionId: string; prompt: string; hints?: string[]; why?: string; skill?: string; review?: string }
  /** Ler um painel (Power BI): pergunta sobre dados mostrados. É um `choice` com tabelas e gráfico textual. */
  | (Base & { kind: 'dashboard'; chart?: { type: 'bar' | 'line' | 'card' | 'table'; title: string; data: [string, number][] }; options: { text: string; correct?: boolean; why: string }[] });
/** Resposta escrita avaliada por intenção (sem exigir uma frase pronta). Os testes provam `examples` e as recusas. */
export interface Produce {
  /** Cada grupo exige pelo menos uma das expressões (regex, sem acento e minúsculas); `miss` explica, em português, o que faltou. */
  must: { any: string[]; miss: string }[];
  /** Erros que mudam a intenção (negação, horário, registro). Regex sobre o texto sem acento, exceto `strict` (mantém acentos e ñ). */
  forbid?: { re: string; why: string; strict?: boolean }[];
  /** Respostas de referência aceitas (provadas nos testes). */
  examples: string[];
}
export interface DChoice { text: string; ok: boolean; /** em português: o que o interlocutor entendeu ou por que serve */ why: string; next?: string; /** muda um dado da tarefa */ effect?: Record<string, string> }
export interface DNode { id: string; /** fala do interlocutor (idioma estudado) */ say?: string; ask: string; choices?: DChoice[]; write?: Produce; next?: string; effect?: Record<string, string> }
export type SqlData = Record<string, (string | number | null)[][]>;

export interface PhaseDef {
  id: string;
  title: string;
  /** 1 frase: o que a pessoa passa a conseguir fazer. */
  goal: string;
  /** Fase final do mundo: situação diferente da ensinada. */
  assessment?: boolean;
  /** Explicação curta (parágrafos) mostrada antes ou depois da tentativa. */
  lesson: string[];
  activities: Activity[];
  /** Estimativa, não promessa. */
  minutes: number;
  requires?: string[];
  /** Sem conteúdo ainda: aparece no mapa como "em desenvolvimento". */
  inDevelopment?: boolean;
  /** Fases posteriores (variante real, outro enunciado) cuja conclusão sozinho recupera o nível "com apoio" desta. Refazer o MESMO enunciado não promove. */
  recovery?: string[];
  /** Onde a fase é jogada e onde o progresso é guardado. Padrão: 'learn' (LearnPlayer, portal.learn.v1). */
  source?: 'learn' | 'excel' | 'sql-legacy';
}
export interface WorldDef { id: string; title: string; description: string; phases: PhaseDef[]; requires?: string[] }
export interface TrackDef {
  id: TrackKey;
  title: string;
  description: string;
  objectives: string[];
  /** Quem está aprendendo: informa o idioma das instruções. */
  instructionLang: 'pt';
  estimateNote: string;
  engine: { kind: 'sql.js' | 'excel-sim' | 'python-sim' | 'static'; simulated: boolean; note: string };
  worlds: WorldDef[];
  sources: Source[];
  /** Rota existente que abre a trilha (quando já há uma tela própria). */
  route?: string;
}

/** Visão para o mapa. */
export interface PhaseView { id: string; trackId: TrackKey; worldId: string; index: number; title: string; goal: string; status: Status; level?: Level; minutes: number; assessment: boolean; activityCount: number; lockedBy?: string[]; /** caminho para abrir a fase */ open: string; /** revisão sugerida (nunca bloqueia) */ review: boolean; /** fase-variante que recuperou o nível (aditivo) */ recoveredBy?: string }
export interface WorldView { id: string; title: string; status: Status; done: number; total: number; phases: PhaseView[] }
export interface TrackView { id: TrackKey; title: string; description: string; objectives: string[]; estimateNote: string; engine: TrackDef['engine']; sources: Source[]; done: number; total: number; worlds: WorldView[]; current?: string }
