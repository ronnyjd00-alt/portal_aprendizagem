export type BiomeId = 'cloud' | 'river' | 'observatory' | 'city';

export type BiomePhaseState = 'done' | 'current' | 'available' | 'locked';

export type BiomeViewMode = 'map' | 'list';

export type BiomeLayoutMode = 'desktop' | 'portrait' | 'landscape-short';

export type BiomeLocale = 'pt' | 'en' | 'es';

export interface BiomePhase {
  /** Identificador único da etapa vindo da fonte de verdade do consumidor (ex.: `a1`, `b3`, `c2`). */
  id: string;
  /** Título curto e pedagógico exibido sem truncamento no mapa e na lista 2D. */
  title: string;
  /** Descrição curta opcional (usada na lista 2D e em leitores de tela). */
  subtitle?: string;
  /** Estado fornecido pelo consumidor; o componente nunca mantém cópia própria de progresso. */
  state: BiomePhaseState;
  /** Marca visualmente a missão final / marco principal no topo do trajeto. */
  boss?: boolean;
  /** Rótulo opcional do consumidor (ex.: `"De primeira"`, `"Com apoio"`). */
  badge?: string;
  /** Só verdadeiro quando há evidência real de revisão vencida em `ADAPTIVE_KEY`. */
  reviewSuggested?: boolean;
  /** ID da missão pai quando útil para navegação. */
  missionId?: string;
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
  /** Quando fornecido, mostra o seletor entre os biomas sem perder o modo/estado. */
  onBiomeChange?: (next: BiomeId) => void;
  /** Biomas visíveis no seletor (padrão: todos os 3 biomas disponíveis). */
  availableBiomes?: readonly BiomeId[];
  /** Força tema visual; omitido, acompanha `data-theme` do documento. */
  theme?: 'day' | 'night';
  /** Idioma explícito (`pt` | `en` | `es`); omitido, usa `<html lang>` / padrão `pt`. */
  locale?: BiomeLocale;
  /** Modo inicial não controlado (`map` ou `list`). */
  initialView?: BiomeViewMode;
  /** Modo controlado opcional (preserva vista no Voltar do navegador). */
  view?: BiomeViewMode;
  onViewChange?: (next: BiomeViewMode) => void;
  /** Foco controlado opcional para restaurar estado ao voltar do laboratório. */
  initialFocusId?: string | null;
  onFocusChange?: (id: string) => void;
  /** Rolagem inicial restaurada (somente em memória/sessionStorage de UI). */
  initialScrollTop?: number;
  onScrollChange?: (scrollTop: number) => void;
  /** Dispara microinteração breve e pulável de chegada quando muda. */
  arrivalKey?: string | number;
  /** Dispara microinteração breve e pulável de conquista quando uma etapa é concluída. */
  celebrateKey?: string | number;
  /** Rótulo opcional para o botão voltar (ex.: "Voltar ao laboratório"). */
  exitLabel?: string;
  /** Conteúdo opcional no topo da barra (ex.: seletor de missões). */
  topSlot?: React.ReactNode;
  className?: string;
}
