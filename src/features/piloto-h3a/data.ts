import type { TrackView } from '../learn/types';

export type DayPhase = 'manha' | 'tarde' | 'noite';
export type GoalMinutes = 10 | 15 | 20;
export type HomeVisualVariant = 'h3a-fiel' | 'h3a-rubi';
export type SelectVisualVariant = 'c2a' | 'c2a-c5b';
export type CourseKey = 'sql' | 'excel' | 'python' | 'ingles';

export const GOAL_OPTIONS: readonly GoalMinutes[] = [10, 15, 20];

const WEEKDAYS_PT = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export interface LocalHeaderInfo {
  timeText: string;
  weekday: string;
  phase: DayPhase;
  greeting: string;
}

export function getDayPhase(hour: number): DayPhase {
  if (hour >= 5 && hour < 12) return 'manha';
  if (hour >= 12 && hour < 18) return 'tarde';
  return 'noite';
}

export function formatLocalHeader(date: Date, name?: string | null): LocalHeaderInfo {
  const h = date.getHours();
  const m = date.getMinutes();
  const phase = getDayPhase(h);
  const timeText = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const weekday = WEEKDAYS_PT[date.getDay()] ?? '';
  const baseGreeting = phase === 'manha' ? 'Bom dia' : phase === 'tarde' ? 'Boa tarde' : 'Boa noite';
  const cleanName = (name ?? '').trim();
  return {
    timeText,
    weekday,
    phase,
    greeting: cleanName ? `${baseGreeting}, ${cleanName}` : baseGreeting,
  };
}

export interface StartedTrackItem {
  id: string;
  title: string;
  color: string;
  done: number;
  total: number;
  pct: number;
  scene: 'loja' | 'cafe';
  lessonTitle: string;
  lessonTip: string;
  /** Somente preenchido quando houver dado real ou fixture de prévia explicitamente identificada. */
  lessonMin?: number;
  href?: string;
}

export interface StartedProgressSummary {
  phasesDone: number;
  phasesTotal: number;
  pct: number;
  startedCount: number;
  tracks: StartedTrackItem[];
}

const TRACK_COLORS: Record<string, string> = {
  excel: '#217346',
  sql: '#2F5D9E',
  python: '#7A5A12',
  powerbi: '#8A5A00',
  english: '#8A3B78',
  ingles: '#8A3B78',
  spanish: '#A1462E',
};

/**
 * Calcula avanço SOMENTE sobre trilhas realmente iniciadas (done > 0).
 * Trilhas apenas selecionadas (done === 0) NÃO entram no denominador.
 */
export function computeStartedProgress(tracks: readonly StartedTrackItem[]): StartedProgressSummary {
  const started = tracks.filter((t) => t.done > 0 && t.total > 0);
  const phasesDone = started.reduce((sum, t) => sum + t.done, 0);
  const phasesTotal = started.reduce((sum, t) => sum + t.total, 0);
  const pct = phasesTotal > 0 ? Math.round((phasesDone / phasesTotal) * 100) : 0;
  return {
    phasesDone,
    phasesTotal,
    pct,
    startedCount: started.length,
    tracks: started.map((t) => ({
      ...t,
      pct: Math.round((t.done / t.total) * 100),
    })),
  };
}

/**
 * Adapta o catálogo real do portal (`buildCatalog()`) sem inventar minutos,
 * ofensiva ou tempo estimado.
 */
export function mapCatalogToStartedItems(catalog: readonly TrackView[]): StartedTrackItem[] {
  return catalog.map((track) => {
    const phases = track.worlds.flatMap((w) => w.phases);
    const done = phases.filter((p) => p.status === 'completed').length;
    const total = phases.length;
    const next = phases.find((p) => p.status === 'current') ?? phases.find((p) => p.status === 'available') ?? phases[0];
    return {
      id: track.id,
      title: track.title,
      color: TRACK_COLORS[track.id] ?? '#2F5D9E',
      done,
      total,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
      scene: track.id === 'excel' ? 'loja' : 'cafe',
      lessonTitle: next?.title ?? `Explorar ${track.title}`,
      lessonTip: next?.goal ?? '',
      lessonMin: undefined, // portal ainda não registra duração real de aula
      href: next?.open ?? `/mundo/${track.id}`,
    };
  });
}

export interface GoalState {
  studiedMin: number;
  goalMin: GoalMinutes;
  remMin: number;
  pct: number;
  met: boolean;
  statusText: string;
  rubiComment: string;
  habitNote: string;
}

export function calcGoalState(
  studiedMin: number,
  goalMin: GoalMinutes,
  opts?: { lessonMin?: number; hasFocus: boolean },
): GoalState {
  const safeStudied = Math.max(0, Math.round(studiedMin));
  const remMin = Math.max(0, goalMin - safeStudied);
  const met = safeStudied >= goalMin;
  const pct = Math.min(1, safeStudied / goalMin);
  const statusText = met ? `Meta cumprida · ${safeStudied} min hoje` : `Faltam ${remMin} min`;

  let rubiComment: string;
  if (!opts?.hasFocus) {
    rubiComment = 'Escolha um tema para começar. Eu preparo o primeiro passo com você.';
  } else if (met) {
    rubiComment = 'Meta cumprida. Se quiser, a revisão de 2 min fecha bem o dia.';
  } else if (typeof opts.lessonMin !== 'number') {
    rubiComment = 'A próxima aula já está pronta para avançar no seu ritmo.';
  } else if (opts.lessonMin <= remMin) {
    rubiComment = 'A próxima aula cabe na sua meta de hoje.';
  } else {
    rubiComment = `Faltam ${remMin} min: a revisão rápida de 2 min cabe agora; a aula leva ${opts.lessonMin}.`;
  }

  return {
    studiedMin: safeStudied,
    goalMin,
    remMin,
    pct,
    met,
    statusText,
    rubiComment,
    habitNote: 'A meta cria hábito de estudo, não mede domínio.',
  };
}

export interface CourseSpec {
  key: CourseKey;
  name: string;
  verb: string;
  example: string;
  practice: string;
  universe: string;
  color: string;
  envNote: string;
}

/**
 * Fonte única dos cursos de C2A e C5B (nota de ambiente exibida uma vez só).
 */
export const COURSE_OPTIONS: readonly CourseSpec[] = [
  {
    key: 'sql',
    name: 'SQL',
    verb: 'Consultar e cruzar dados',
    example: 'Descobrir quais clientes cadastrados nunca fizeram um pedido.',
    practice: 'Você escreve consultas curtas e vê o resultado na hora, numa base fictícia do app',
    universe: 'Café',
    color: '#2F5D9E',
    envNote: '',
  },
  {
    key: 'excel',
    name: 'Excel',
    verb: 'Organizar vendas e usar fórmulas',
    example: 'Somar as vendas de cada loja sem fazer conta à mão.',
    practice: 'Você pratica com as fórmulas da aula dentro do app',
    universe: 'Loja',
    color: '#217346',
    envNote: 'A prática usa uma planilha simplificada do app, não o Excel completo. Você aprende as fórmulas mais usadas no começo.',
  },
  {
    key: 'python',
    name: 'Python',
    verb: 'Automatizar tarefas repetidas',
    example: 'Renomear dezenas de arquivos de uma vez, em vez de um por um.',
    practice: 'Você escreve trechos curtos e roda direto no app, sem instalar nada',
    universe: 'Centro de pedidos',
    color: '#7A5A12',
    envNote: 'A prática roda num editor simplificado do app, com poucos recursos. Não é preciso instalar nada.',
  },
  {
    key: 'ingles',
    name: 'Inglês',
    verb: 'Se comunicar em inglês',
    example: 'Responder a um cliente que pergunta onde fica a plataforma.',
    practice: 'Você escolhe e monta respostas para conversas curtas',
    universe: 'Estação',
    color: '#8A3B78',
    envNote: '',
  },
];

export const COURSE_MAP: Record<CourseKey, CourseSpec> = Object.fromEntries(
  COURSE_OPTIONS.map((c) => [c.key, c]),
) as Record<CourseKey, CourseSpec>;

/**
 * Lacuna documentada: o portal real ainda não registra minutos estudados ativos
 * nem duração real de cada aula. As fixtures abaixo servem EXCLUSIVAMENTE para a
 * prévia isolada de avaliação visual — nunca devem entrar como valor de produção.
 */
export const PORTAL_DATA_GAPS = [
  'O portal atual (trilha-do-saber:progress:v1) registra XP, dias com meta batida, ofensiva, estrelas e revisões, mas não registra minutos ativos estudados.',
  'O catálogo (buildCatalog) não traz duração estimada real por aula.',
  'O perfil salvo pode conter interesses selecionados (done === 0), que não entram no cálculo de avanço das trilhas iniciadas.',
] as const;

export interface PreviewFixture {
  id: 'retorno' | 'zero' | 'metaCumprida' | 'semProgresso';
  label: string;
  isFixture: true;
  userName: string;
  streakDays: number;
  todayCounted: boolean;
  studiedMin: number;
  goalMin: GoalMinutes;
  tracks: StartedTrackItem[];
}

const FIXTURE_TRACKS_STARTED: StartedTrackItem[] = [
  {
    id: 'excel',
    title: 'Excel',
    color: '#217346',
    done: 4,
    total: 10,
    pct: 40,
    scene: 'loja',
    lessonTitle: 'Quando usar SOMASE?',
    lessonTip: 'Some as vendas de uma única loja',
    lessonMin: 7,
  },
  {
    id: 'sql',
    title: 'SQL',
    color: '#2F5D9E',
    done: 2,
    total: 10,
    pct: 20,
    scene: 'cafe',
    lessonTitle: 'Quem ficou sem pedido?',
    lessonTip: 'Encontre clientes que nunca fizeram um pedido',
    lessonMin: 7,
  },
];

export const PREVIEW_FIXTURES: Record<PreviewFixture['id'], PreviewFixture> = {
  retorno: {
    id: 'retorno',
    label: 'Retorno (fixture)',
    isFixture: true,
    userName: 'Roni',
    streakDays: 7,
    todayCounted: true,
    studiedMin: 8,
    goalMin: 15,
    tracks: FIXTURE_TRACKS_STARTED,
  },
  zero: {
    id: 'zero',
    label: '0 min hoje (fixture)',
    isFixture: true,
    userName: 'Roni',
    streakDays: 7,
    todayCounted: false,
    studiedMin: 0,
    goalMin: 15,
    tracks: FIXTURE_TRACKS_STARTED,
  },
  metaCumprida: {
    id: 'metaCumprida',
    label: 'Meta cumprida (fixture)',
    isFixture: true,
    userName: 'Roni',
    streakDays: 7,
    todayCounted: true,
    studiedMin: 20,
    goalMin: 15,
    tracks: FIXTURE_TRACKS_STARTED,
  },
  semProgresso: {
    id: 'semProgresso',
    label: 'Sem progresso (fixture)',
    isFixture: true,
    userName: 'Roni',
    streakDays: 0,
    todayCounted: false,
    studiedMin: 0,
    goalMin: 10,
    tracks: [],
  },
};
