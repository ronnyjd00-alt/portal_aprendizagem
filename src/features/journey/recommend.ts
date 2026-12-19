import type { Level, PhaseView, Status, TrackKey, TrackView } from '../learn/types';

/** Marcador mínimo versionado da última escolha de navegação (nunca respostas, nomes ou SQL). */
export const JOURNEY_CHOICE_KEY = 'portal.journey.choice.v1';

export interface JourneyChoice {
  version: 1;
  trackId: TrackKey;
  worldId?: string;
  phaseId?: string;
  ts: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem?(key: string, value: string): void;
  removeItem?(key: string): void;
}

export type RecommendationKind =
  | 'resume-choice'
  | 'next-in-track'
  | 'review-track'
  | 'suggestion'
  | 'goal-pick';

export interface JourneyRecommendation {
  kind: RecommendationKind;
  label: string;
  reason: string;
  trackId: TrackKey;
  worldId?: string;
  phaseId?: string;
  title: string;
  goal: string;
  href: string;
  done: number;
  total: number;
  isSimulated: boolean;
  /** true somente quando veio de escolha real salva pelo aluno. */
  fromChoice: boolean;
}

export interface ReviewCardItem {
  phaseId: string;
  trackId: TrackKey;
  trackTitle: string;
  worldTitle: string;
  title: string;
  goal: string;
  href: string;
  /** Diferencia "praticar com mais autonomia" de "revisar algo já dominado". */
  reasonLabel: string;
  level?: Level;
}

const VALID_TRACKS = new Set<TrackKey>(['sql', 'excel', 'python', 'powerbi', 'english', 'spanish']);
const SAFE_ID_RE = /^[a-zA-Z0-9._:-]{1,120}$/;

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function isOpenStatus(s: Status): boolean {
  return s === 'available' || s === 'current';
}

function isSafeId(v: unknown): v is string {
  return typeof v === 'string' && SAFE_ID_RE.test(v) && !/^(https?|javascript|data):/i.test(v);
}

/** Lê e valida o marcador de última escolha. Nunca lança exceção. */
export function loadLastChoice(storage?: StorageLike | null): JourneyChoice | null {
  const s = storage === undefined ? defaultStorage() : storage;
  if (!s) return null;
  try {
    const raw = s.getItem(JOURNEY_CHOICE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<JourneyChoice> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.version !== 1) return null;
    if (!parsed.trackId || !VALID_TRACKS.has(parsed.trackId)) return null;
    return {
      version: 1,
      trackId: parsed.trackId,
      worldId: isSafeId(parsed.worldId) ? parsed.worldId : undefined,
      phaseId: isSafeId(parsed.phaseId) ? parsed.phaseId : undefined,
      ts: typeof parsed.ts === 'number' && Number.isFinite(parsed.ts) ? parsed.ts : 0,
    };
  } catch {
    return null;
  }
}

/** Salva apenas IDs internos estáveis; falha silenciosamente se storage estiver indisponível. */
export function saveLastChoice(
  choice: { trackId: TrackKey; worldId?: string; phaseId?: string },
  storage?: StorageLike | null,
): boolean {
  if (!VALID_TRACKS.has(choice.trackId)) return false;
  const s = storage === undefined ? defaultStorage() : storage;
  if (!s || !s.setItem) return false;
  const payload: JourneyChoice = {
    version: 1,
    trackId: choice.trackId,
    worldId: isSafeId(choice.worldId) ? choice.worldId : undefined,
    phaseId: isSafeId(choice.phaseId) ? choice.phaseId : undefined,
    ts: Date.now(),
  };
  try {
    s.setItem(JOURNEY_CHOICE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearLastChoice(storage?: StorageLike | null): void {
  const s = storage === undefined ? defaultStorage() : storage;
  try {
    s?.removeItem?.(JOURNEY_CHOICE_KEY);
  } catch {
    // ignore
  }
}

function allPhases(track: TrackView): PhaseView[] {
  return track.worlds.flatMap((w) => w.phases);
}

function firstOpenPhase(track: TrackView): PhaseView | undefined {
  const list = allPhases(track);
  return list.find((p) => p.status === 'current') ?? list.find((p) => p.status === 'available');
}

function firstCompletedPhase(track: TrackView): PhaseView | undefined {
  return allPhases(track).find((p) => p.status === 'completed');
}

/**
 * Calcula a recomendação principal para `/inicio` sem nunca inventar progresso,
 * sem sobrepor escolha recente pela primeira trilha do array e sem aceitar URLs do storage.
 */
export function recommendNextStep(
  tracks: readonly TrackView[],
  lastChoice: JourneyChoice | null,
): JourneyRecommendation | null {
  if (tracks.length === 0) return null;

  const totalDoneAll = tracks.reduce((sum, t) => sum + t.done, 0);

  // 1. Prioriza escolha recente válida do aluno (mesmo que não seja SQL!)
  if (lastChoice) {
    const chosenTrack = tracks.find((t) => t.id === lastChoice.trackId);
    if (chosenTrack) {
      const phases = allPhases(chosenTrack);
      const exact = lastChoice.phaseId ? phases.find((p) => p.id === lastChoice.phaseId) : undefined;

      // Caso A: a fase escolhida ainda está aberta/disponível
      if (exact && isOpenStatus(exact.status)) {
        return {
          kind: 'resume-choice',
          label: 'Última trilha escolhida',
          reason: `Você abriu "${exact.title}" em ${chosenTrack.title}.`,
          trackId: chosenTrack.id,
          worldId: exact.worldId,
          phaseId: exact.id,
          title: exact.title,
          goal: exact.goal,
          href: exact.open,
          done: chosenTrack.done,
          total: chosenTrack.total,
          isSimulated: chosenTrack.engine.simulated,
          fromChoice: true,
        };
      }

      // Caso B: a fase escolhida foi concluída (ou removida/bloqueada) → próxima liberada da mesma trilha
      const nextInSame = firstOpenPhase(chosenTrack);
      if (nextInSame) {
        return {
          kind: 'next-in-track',
          label: 'Próxima fase da sua trilha',
          reason: exact?.status === 'completed'
            ? `Você concluiu "${exact.title}". Siga para a próxima fase liberada em ${chosenTrack.title}.`
            : `Continue na próxima fase liberada de ${chosenTrack.title}.`,
          trackId: chosenTrack.id,
          worldId: nextInSame.worldId,
          phaseId: nextInSame.id,
          title: nextInSame.title,
          goal: nextInSame.goal,
          href: nextInSame.open,
          done: chosenTrack.done,
          total: chosenTrack.total,
          isSimulated: chosenTrack.engine.simulated,
          fromChoice: true,
        };
      }

      // Caso C: trilha inteiramente concluída → revisão + outra trilha opcional
      if (chosenTrack.total > 0 && chosenTrack.done >= chosenTrack.total) {
        const rev = firstCompletedPhase(chosenTrack);
        return {
          kind: 'review-track',
          label: 'Trilha concluída · revisão',
          reason: `Você concluiu todas as fases de ${chosenTrack.title}. Revise ou explore outro mundo.`,
          trackId: chosenTrack.id,
          worldId: rev?.worldId,
          phaseId: rev?.id,
          title: rev?.title ?? chosenTrack.title,
          goal: rev?.goal ?? chosenTrack.description,
          href: rev?.open ?? `/mundo/${chosenTrack.id}`,
          done: chosenTrack.done,
          total: chosenTrack.total,
          isSimulated: chosenTrack.engine.simulated,
          fromChoice: true,
        };
      }
    }
  }

  // 2. Sem escolha válida: se já há progresso real em alguma trilha, sugere a com progresso em aberto
  if (totalDoneAll > 0) {
    const active = tracks.find((t) => t.done > 0 && t.done < t.total && firstOpenPhase(t));
    if (active) {
      const next = firstOpenPhase(active)!;
      return {
        kind: 'suggestion',
        label: 'Sugestão para você',
        reason: `Há progresso em ${active.title}. Esta é a próxima fase liberada.`,
        trackId: active.id,
        worldId: next.worldId,
        phaseId: next.id,
        title: next.title,
        goal: next.goal,
        href: next.open,
        done: active.done,
        total: active.total,
        isSimulated: active.engine.simulated,
        fromChoice: false,
      };
    }
    const completed = tracks.find((t) => t.total > 0 && t.done >= t.total);
    if (completed) {
      const rev = firstCompletedPhase(completed);
      return {
        kind: 'review-track',
        label: 'Sugestão para você',
        reason: `Você concluiu ${completed.title}. Que tal revisar ou escolher outra trilha?`,
        trackId: completed.id,
        worldId: rev?.worldId,
        phaseId: rev?.id,
        title: rev?.title ?? completed.title,
        goal: rev?.goal ?? completed.description,
        href: rev?.open ?? `/mundo/${completed.id}`,
        done: completed.done,
        total: completed.total,
        isSimulated: completed.engine.simulated,
        fromChoice: false,
      };
    }
  }

  // 3. Aluno novo sem progresso e sem escolha → escolha por objetivo (sem fingir "Continue")
  const fallback = tracks.find((t) => firstOpenPhase(t)) ?? tracks[0];
  const open = firstOpenPhase(fallback);
  return {
    kind: 'goal-pick',
    label: 'Sugestão para você',
    reason: 'Escolha um objetivo para começar no seu ritmo.',
    trackId: fallback.id,
    worldId: open?.worldId,
    phaseId: open?.id,
    title: open?.title ?? fallback.title,
    goal: open?.goal ?? fallback.description,
    href: open?.open ?? `/mundo/${fallback.id}`,
    done: fallback.done,
    total: fallback.total,
    isSimulated: fallback.engine.simulated,
    fromChoice: false,
  };
}

/**
 * Escolhe o destino seguro ao concluir o `/desafio`: preserva o ponto de retomada
 * em SQL se já houver progresso; caso contrário, abre a primeira fase liberada.
 */
export function pickDemoSqlDestination(tracks: readonly TrackView[]): {
  href: string;
  title: string;
  reason: string;
  isReview: boolean;
} {
  const sql = tracks.find((t) => t.id === 'sql');
  if (!sql) {
    return {
      href: '/aprender',
      title: 'Explorar catálogo',
      reason: 'Escolha uma trilha disponível para continuar.',
      isReview: false,
    };
  }
  const open = firstOpenPhase(sql);
  if (open) {
    return {
      href: open.open,
      title: open.title,
      reason: sql.done > 0
        ? `Você já avançou em SQL (${sql.done}/${sql.total}). Continue da sua próxima fase liberada.`
        : 'Comece pela primeira fase real liberada de SQL.',
      isReview: false,
    };
  }
  const done = firstCompletedPhase(sql);
  if (done) {
    return {
      href: done.open,
      title: done.title,
      reason: 'Você já concluiu as fases disponíveis de SQL. Revise quando quiser.',
      isReview: true,
    };
  }
  return {
    href: '/mundo/sql',
    title: 'Abrir mundo de SQL',
    reason: 'Veja o mapa completo de SQL para escolher sua próxima atividade.',
    isReview: false,
  };
}

/** Retorna até 3 cartões de revisão reais marcados por `p.review` e abertos para jogar. */
export function getReviewRecommendations(tracks: readonly TrackView[], limit = 3): ReviewCardItem[] {
  const items: ReviewCardItem[] = [];
  for (const track of tracks) {
    for (const world of track.worlds) {
      for (const p of world.phases) {
        if (!p.review || p.status === 'locked' || p.status === 'in_development') continue;
        items.push({
          phaseId: p.id,
          trackId: track.id,
          trackTitle: track.title,
          worldTitle: world.title,
          title: p.title,
          goal: p.goal,
          href: p.open,
          level: p.level,
          reasonLabel: p.level === 'assisted'
            ? 'Praticar com mais autonomia'
            : 'Revisar algo já dominado',
        });
        if (items.length >= limit) return items;
      }
    }
  }
  return items;
}
