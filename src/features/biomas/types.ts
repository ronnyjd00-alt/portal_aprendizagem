export type BiomeId = 'cloud' | 'river';

export type BiomePhaseState = 'done' | 'current' | 'locked';

export type BiomeViewMode = 'map' | 'list';

export type BiomeLayoutMode = 'desktop' | 'portrait' | 'landscape-short';

export interface BiomePhase {
  /** Identificador único da etapa vindo da fonte de verdade do consumidor (ex.: `a1`, `b3`, `c2`). */
  id: string;
  /** Título completo exibido sem truncamento no mapa e na lista 2D. */
  title: string;
  /** Descrição curta opcional (usada na lista 2D e em leitores de tela). */
  subtitle?: string;
  /** Estado fornecido pelo consumidor; o componente nunca mantém cópia própria de progresso. */
  state: BiomePhaseState;
  /** Marca visualmente a missão final / marco principal no topo do trajeto. */
  boss?: boolean;
  /** Rótulo opcional do consumidor (ex.: `"De primeira"`, `"Com apoio"`). */
  badge?: string;
}

export interface BiomeMapProps {
  biome: BiomeId;
  phases: readonly BiomePhase[];
  currentId: string | null;
  onSelect: (id: string) => void;
  onExit?: () => void;
  reducedMotion?: boolean;
  /** Título opcional exibido no cabeçalho (padrão: nome do bioma). */
  title?: string;
  /** Quando fornecido, mostra o seletor entre os dois biomas sem perder o modo/estado. */
  onBiomeChange?: (next: BiomeId) => void;
  /** Força tema visual; omitido, acompanha `data-theme` do documento. */
  theme?: 'day' | 'night';
  /** Modo inicial (`map` ou `list`). */
  initialView?: BiomeViewMode;
  className?: string;
}
