import type { Locale, TrackId } from './types';

export type TrackKind = 'tech' | 'language';

export interface TrackInfo {
  id: TrackId;
  kind: TrackKind;
  /** sigla curta usada no ícone */
  code: string;
  /** cor do ícone (token CSS) */
  color: string;
  /** língua que a trilha ensina (só trilhas de língua) */
  teaches?: Locale;
  /** já tem lições jogáveis? */
  ready: boolean;
  /** número de fases do Mundo 1 previsto no lançamento */
  world1Levels: number;
}

export const TRACKS: TrackInfo[] = [
  { id: 'sql', kind: 'tech', code: 'SQL', color: 'var(--accent)', ready: true, world1Levels: 12 },
  { id: 'python', kind: 'tech', code: 'Py', color: 'var(--primary)', ready: false, world1Levels: 10 },
  { id: 'excel', kind: 'tech', code: 'XL', color: 'var(--success)', ready: false, world1Levels: 10 },
  { id: 'powerbi', kind: 'tech', code: 'BI', color: 'var(--xp)', ready: false, world1Levels: 8 },
  { id: 'english', kind: 'language', code: 'EN', color: 'var(--streak)', teaches: 'en', ready: false, world1Levels: 10 },
  { id: 'spanish', kind: 'language', code: 'ES', color: 'var(--error)', teaches: 'es', ready: false, world1Levels: 10 },
  { id: 'portuguese', kind: 'language', code: 'PT', color: 'var(--success)', teaches: 'pt', ready: false, world1Levels: 10 },
];

export const trackById = (id: TrackId) => TRACKS.find((t) => t.id === id)!;

/** Trilhas que aparecem para quem fala `locale`: nunca a própria língua. */
export function visibleTracks(locale: Locale): TrackInfo[] {
  return TRACKS.filter((t) => t.teaches !== locale);
}

/** Categorias além de Educacional, mostradas como "em breve". */
export const SOON_CATEGORIES = ['finance', 'marketing', 'ai', 'career', 'design'] as const;
export type SoonCategory = (typeof SOON_CATEGORIES)[number];
