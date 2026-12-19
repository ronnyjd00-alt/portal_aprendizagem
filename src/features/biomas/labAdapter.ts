import { ADAPTIVE_KEY, parseHistory } from '../../lab/adaptive/adapter';
import { dueReviews } from '../../lab/adaptive/review';
import type { BiomeId, BiomeLocale, BiomePhase, BiomeViewMode } from './types';

/** Chave oficial do laboratório (somente leitura neste módulo). */
export const LAB_PROGRESS_KEY = 'portal.laboratorio.v2';
/** Chave oficial do histórico adaptativo (somente leitura neste módulo). */
export const LAB_ADAPTIVE_KEY = ADAPTIVE_KEY;
/** Estado efêmero de navegação UI (bioma, vista, foco e rolagem) em sessionStorage. */
export const BIOMAS_NAV_SESSION_KEY = 'portal.biomas.nav.v4';

export interface LabStepRaw {
  id: string;
  fase: string;
  tipo: string;
  prompt?: { pt?: string; en?: string; es?: string };
  pergunta?: { pt?: string; en?: string; es?: string };
}

export interface LabMissionRaw {
  id: string;
  titulo: { pt?: string; en?: string; es?: string };
  decisoes: LabStepRaw[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem?(key: string, value: string): void;
}

export interface NavSnapshot {
  biome: BiomeId;
  view: BiomeViewMode;
  focusedId: string | null;
  scrollTop: number;
}

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;

export function isSafeInternalId(value: string | null | undefined): value is string {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!SAFE_ID_RE.test(trimmed)) return false;
  if (/^(https?|javascript|data|vbscript)/i.test(trimmed)) return false;
  return true;
}

export function isBiomeId(value: string | null | undefined): value is BiomeId {
  return value === 'cloud' || value === 'river' || value === 'observatory';
}

/** Títulos curtos e pedagógicos para os 15 IDs reais de missoes.json (sem "a2" nem "fase 2"). */
const STEP_LABELS: Record<string, Record<BiomeLocale, { title: string; subtitle: string }>> = {
  a1: {
    pt: { title: 'Prever linhas do JOIN', subtitle: 'Compare INNER e LEFT JOIN sem executar.' },
    en: { title: 'Predict JOIN rows', subtitle: 'Compare INNER and LEFT JOIN without running.' },
    es: { title: 'Predecir filas del JOIN', subtitle: 'Compara INNER y LEFT JOIN sin ejecutar.' },
  },
  a2: {
    pt: { title: 'Montar LEFT JOIN', subtitle: 'Ache clientes que nunca fizeram pedido.' },
    en: { title: 'Build LEFT JOIN', subtitle: 'Find customers who never placed an order.' },
    es: { title: 'Armar LEFT JOIN', subtitle: 'Encuentra clientes sin ningún pedido.' },
  },
  a3: {
    pt: { title: 'Corrigir contagem zerada', subtitle: 'COUNT(*) vs coluna da tabela direita.' },
    en: { title: 'Fix zero counting', subtitle: 'COUNT(*) vs right-table column.' },
    es: { title: 'Corregir conteo en cero', subtitle: 'COUNT(*) vs columna de la derecha.' },
  },
  a4: {
    pt: { title: 'Contar pedidos entregues', subtitle: 'Use ON para manter quem tem zero.' },
    en: { title: 'Count delivered orders', subtitle: 'Keep zero-order customers using ON.' },
    es: { title: 'Contar pedidos entregados', subtitle: 'Usa ON para mantener los ceros.' },
  },
  a5: {
    pt: { title: 'Clientes sem compra', subtitle: 'Campanha de reativação com LEFT JOIN.' },
    en: { title: 'Customers with no sale', subtitle: 'Reactivation query using LEFT JOIN.' },
    es: { title: 'Clientes sin compra', subtitle: 'Campaña de reactivación con LEFT JOIN.' },
  },
  a6: {
    pt: { title: 'Classificar dois públicos', subtitle: 'Separe quem comprou e quem nunca pediu.' },
    en: { title: 'Classify two groups', subtitle: 'Separate buyers from non-buyers.' },
    es: { title: 'Clasificar dos públicos', subtitle: 'Separa compradores de nuevos.' },
  },
  b1: {
    pt: { title: 'Prever resultado do filtro', subtitle: 'Conte linhas antes de executar.' },
    en: { title: 'Predict filter output', subtitle: 'Count resulting rows before running.' },
    es: { title: 'Predecir resultado', subtitle: 'Cuenta las filas antes de ejecutar.' },
  },
  b2: {
    pt: { title: 'Regiões acima de 150', subtitle: 'Combine WHERE, GROUP BY e HAVING.' },
    en: { title: 'Regions over 150', subtitle: 'Combine WHERE, GROUP BY, and HAVING.' },
    es: { title: 'Regiones sobre 150', subtitle: 'Combina WHERE, GROUP BY y HAVING.' },
  },
  b3: {
    pt: { title: 'Erro no PostgreSQL', subtitle: 'Colunas válidas junto com GROUP BY.' },
    en: { title: 'PostgreSQL error', subtitle: 'Valid columns paired with GROUP BY.' },
    es: { title: 'Error en PostgreSQL', subtitle: 'Columnas válidas junto a GROUP BY.' },
  },
  b4: {
    pt: { title: 'Vendas pagas por vendedor', subtitle: 'Conte apenas valores preenchidos.' },
    en: { title: 'Paid sales by seller', subtitle: 'Count only non-null paid values.' },
    es: { title: 'Ventas pagas por vendedor', subtitle: 'Cuenta solo valores registrados.' },
  },
  b5: {
    pt: { title: 'Ranking por região', subtitle: 'Total pago e quantidade de vendas.' },
    en: { title: 'Regional ranking', subtitle: 'Paid total and order count.' },
    es: { title: 'Ranking por región', subtitle: 'Total pagado y número de ventas.' },
  },
  c1: {
    pt: { title: 'Prever leitores únicos', subtitle: 'Evite contar a mesma pessoa duas vezes.' },
    en: { title: 'Predict unique readers', subtitle: 'Avoid counting the same reader twice.' },
    es: { title: 'Predecir lectores únicos', subtitle: 'Evita contar dos veces a la misma persona.' },
  },
  c2: {
    pt: { title: 'Leitores sem empréstimo', subtitle: 'Quem não pegou livro em novembro.' },
    en: { title: 'Readers with no loans', subtitle: 'Who borrowed zero books in November.' },
    es: { title: 'Lectores sin préstamo', subtitle: 'Quién no sacó libros en noviembre.' },
  },
  c3: {
    pt: { title: 'Bairros com livros distintos', subtitle: 'COUNT(DISTINCT livro_id) com HAVING.' },
    en: { title: 'Neighborhoods & books', subtitle: 'COUNT(DISTINCT book_id) with HAVING.' },
    es: { title: 'Barrios y libros distintos', subtitle: 'COUNT(DISTINCT libro_id) con HAVING.' },
  },
  c4: {
    pt: { title: 'Justificar ON vs WHERE', subtitle: 'Explique por que o filtro muda o resultado.' },
    en: { title: 'Justify ON vs WHERE', subtitle: 'Explain why placement changes the output.' },
    es: { title: 'Justificar ON vs WHERE', subtitle: 'Explica por qué cambia el resultado.' },
  },
};

const MISSION_TITLES: Record<string, Record<BiomeLocale, string>> = {
  'missao-a-clientes-sem-pedido': {
    pt: 'Quem nunca comprou?',
    en: 'Who never bought?',
    es: '¿Quién nunca compró?',
  },
  'missao-b-where-group-having': {
    pt: 'Filtrar antes ou depois de agrupar?',
    en: 'Filter before or after grouping?',
    es: '¿Filtrar antes o después de agrupar?',
  },
  'missao-c-transferencia-biblioteca': {
    pt: 'A biblioteca do bairro',
    en: 'The neighborhood library',
    es: 'La biblioteca del barrio',
  },
};

const PHASE_FALLBACK: Record<string, Record<BiomeLocale, string>> = {
  prever: { pt: 'Prever resultado', en: 'Predict output', es: 'Predecir resultado' },
  montar: { pt: 'Montar consulta', en: 'Build query', es: 'Armar consulta' },
  depurar: { pt: 'Corrigir erro', en: 'Fix mistake', es: 'Corregir error' },
  executar: { pt: 'Executar consulta', en: 'Run query', es: 'Ejecutar consulta' },
  caso_novo: { pt: 'Desafio prático', en: 'New challenge', es: 'Desafío práctico' },
  justificar: { pt: 'Justificar escolha', en: 'Justify choice', es: 'Justificar elección' },
};

export function getMissionTitle(mission: LabMissionRaw, locale: BiomeLocale): string {
  return (
    MISSION_TITLES[mission.id]?.[locale] ??
    mission.titulo[locale] ??
    mission.titulo.pt ??
    'Missão SQL'
  );
}

export function getStepDisplay(step: LabStepRaw, locale: BiomeLocale): { title: string; subtitle: string } {
  const mapped = STEP_LABELS[step.id]?.[locale];
  if (mapped) return mapped;
  const phaseLabel = PHASE_FALLBACK[step.fase]?.[locale] ?? PHASE_FALLBACK.executar[locale];
  const rawPrompt = (step.prompt?.[locale] ?? step.prompt?.pt ?? step.pergunta?.[locale] ?? step.pergunta?.pt ?? '').trim();
  const subtitle = rawPrompt.length > 72 ? `${rawPrompt.slice(0, 69).trimEnd()}…` : rawPrompt;
  return { title: phaseLabel, subtitle };
}

/** Parser tolerante de missoes.json — nunca lança erro em JSON quebrado ou inválido. */
export function parseLabMissions(rawJson: string | null | undefined): LabMissionRaw[] {
  if (!rawJson || typeof rawJson !== 'string') return [];
  try {
    const parsed = JSON.parse(rawJson) as { missoes?: unknown };
    if (!parsed || !Array.isArray(parsed.missoes)) return [];
    const valid: LabMissionRaw[] = [];
    for (const item of parsed.missoes) {
      if (!item || typeof item !== 'object') continue;
      const m = item as Partial<LabMissionRaw>;
      if (!isSafeInternalId(m.id)) continue;
      if (!m.titulo || typeof m.titulo !== 'object') continue;
      if (!Array.isArray(m.decisoes)) continue;
      const decisoes: LabStepRaw[] = [];
      for (const d of m.decisoes) {
        if (!d || typeof d !== 'object') continue;
        const step = d as Partial<LabStepRaw>;
        if (!isSafeInternalId(step.id) || typeof step.fase !== 'string') continue;
        decisoes.push({
          id: step.id,
          fase: step.fase,
          tipo: typeof step.tipo === 'string' ? step.tipo : 'sql',
          prompt: step.prompt,
          pergunta: step.pergunta,
        });
      }
      if (decisoes.length > 0) {
        valid.push({ id: m.id, titulo: m.titulo, decisoes });
      }
    }
    return valid;
  } catch {
    return [];
  }
}

/** Lê `portal.laboratorio.v2` (somente leitura) com tolerância a JSON quebrado ou ausência de storage. */
export function readLabProgress(storage?: StorageLike | null): Record<string, string> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(LAB_PROGRESS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (isSafeInternalId(k) && (v === 'De primeira' || v === 'Com apoio')) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * Lê evidências de revisão vencida SOMENTE de `ADAPTIVE_KEY`.
 * Nunca inventa revisões quando o histórico está ausente ou vazio.
 */
export function readAdaptiveReviewIds(storage?: StorageLike | null, now = new Date()): Set<string> {
  if (!storage) return new Set();
  try {
    const raw = storage.getItem(LAB_ADAPTIVE_KEY);
    if (!raw) return new Set();
    const history = parseHistory(raw);
    if (history.length === 0) return new Set();
    return new Set(dueReviews(history, now).map((r) => r.decisionId));
  } catch {
    return new Set();
  }
}

/**
 * Converte uma missão real do laboratório em `BiomePhase[]` sem forçar bloqueios.
 * Etapas não concluídas ficam `available` (prática livre), exceto a primeira pendente (`current`).
 */
export function buildMissionPhases(
  mission: LabMissionRaw,
  progress: Record<string, string>,
  reviewIds: ReadonlySet<string>,
  locale: BiomeLocale,
): BiomePhase[] {
  const firstPending = mission.decisoes.findIndex((d) => !progress[d.id]);
  const lastIndex = mission.decisoes.length - 1;

  return mission.decisoes.map((step, idx) => {
    const completion = progress[step.id];
    const display = getStepDisplay(step, locale);
    const isDone = Boolean(completion);
    const isCurrent = firstPending === idx;
    const state = isDone ? 'done' : isCurrent ? 'current' : 'available';
    const localizedBadge =
      completion === 'De primeira'
        ? locale === 'en'
          ? 'First try'
          : locale === 'es'
            ? 'A la primera'
            : 'De primeira'
        : completion === 'Com apoio'
          ? locale === 'en'
            ? 'With hint'
            : locale === 'es'
              ? 'Con apoyo'
              : 'Com apoio'
          : undefined;

    return {
      id: step.id,
      title: display.title,
      subtitle: display.subtitle,
      state,
      boss: idx === lastIndex,
      badge: localizedBadge,
      reviewSuggested: reviewIds.has(step.id),
      missionId: mission.id,
    };
  });
}

export function defaultBiomeForMission(missionId: string): BiomeId {
  if (missionId === 'missao-b-where-group-having') return 'river';
  if (missionId === 'missao-c-transferencia-biblioteca') return 'observatory';
  return 'cloud';
}

export function parseLabMapParams(
  search: string,
  missions: readonly LabMissionRaw[],
): { mission: LabMissionRaw | null; biome: BiomeId } {
  const params = new URLSearchParams(search);
  const rawMission = params.get('missao');
  const rawBiome = params.get('bioma');

  const safeMission = isSafeInternalId(rawMission)
    ? missions.find((m) => m.id === rawMission) ?? null
    : null;
  const mission = safeMission ?? missions[0] ?? null;

  const fallbackBiome = mission ? defaultBiomeForMission(mission.id) : 'cloud';
  const biome: BiomeId = isBiomeId(rawBiome) ? rawBiome : fallbackBiome;

  return { mission, biome };
}

export function buildLabStepUrl(missionId: string, stepId: string): string {
  if (!isSafeInternalId(missionId) || !isSafeInternalId(stepId)) return '/laboratorio';
  return `/laboratorio?missao=${encodeURIComponent(missionId)}&etapa=${encodeURIComponent(stepId)}`;
}

export function buildMapUrl(missionId: string, biome: BiomeId): string {
  if (!isSafeInternalId(missionId)) return '/laboratorio/mapa';
  const safeBiome: BiomeId = isBiomeId(biome) ? biome : 'cloud';
  return `/laboratorio/mapa?missao=${encodeURIComponent(missionId)}&bioma=${safeBiome}`;
}

export function readNavSnapshot(missionId: string, storage?: StorageLike | null): NavSnapshot | null {
  if (!storage || !isSafeInternalId(missionId)) return null;
  try {
    const raw = storage.getItem(BIOMAS_NAV_SESSION_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, Partial<NavSnapshot>>;
    const snap = all?.[missionId];
    if (!snap || typeof snap !== 'object') return null;
    const biome: BiomeId = isBiomeId(snap.biome) ? snap.biome : defaultBiomeForMission(missionId);
    const view: BiomeViewMode = snap.view === 'list' ? 'list' : 'map';
    const focusedId = isSafeInternalId(snap.focusedId) ? snap.focusedId : null;
    const scrollTop = typeof snap.scrollTop === 'number' && Number.isFinite(snap.scrollTop) ? Math.max(0, snap.scrollTop) : 0;
    return { biome, view, focusedId, scrollTop };
  } catch {
    return null;
  }
}

export function writeNavSnapshot(missionId: string, snap: NavSnapshot, storage?: StorageLike | null): void {
  if (!storage?.setItem || !isSafeInternalId(missionId)) return;
  try {
    const raw = storage.getItem(BIOMAS_NAV_SESSION_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, NavSnapshot>) : {};
    const next = all && typeof all === 'object' && !Array.isArray(all) ? { ...all } : {};
    next[missionId] = snap;
    storage.setItem(BIOMAS_NAV_SESSION_KEY, JSON.stringify(next));
  } catch {
    // sessionStorage indisponível — segue sem persistir UI efêmera
  }
}
