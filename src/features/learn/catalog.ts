import type { Level, PhaseDef, PhaseView, Status, TrackDef, TrackKey, TrackView, WorldDef, WorldView } from './types';
import { dueReview, loadState, type LearnState } from './store';
import { python } from './content/python';
import { powerbi } from './content/powerbi';
import { english } from './content/english';
import { spanish } from './content/spanish';
import { sqlPath } from './content/sql';
import { sqlLegacyWorlds } from './content/sqlLegacy';
import { excelTrack } from './content/excel';
import { loadProgress as loadExcel } from '../excel/progress';
import { loadProgress as loadSqlProgress } from '../../engine/progress';

/** Progresso que vive fora do `portal.learn.v1`: laboratório de Excel e mapa antigo de SQL. Só leitura. */
export interface External { sqlStars: Record<string, number>; excel: Record<string, string> }
export const emptyExternal = (): External => ({ sqlStars: {}, excel: {} });
export function loadExternal(): External {
  try { return { sqlStars: loadSqlProgress().stars ?? {}, excel: loadExcel() }; } catch { return emptyExternal(); }
}

/** Ordem de exibição das trilhas. */
export function allTracks(): TrackDef[] {
  return [{ ...sqlPath, worlds: [...sqlLegacyWorlds(), ...sqlPath.worlds] }, excelTrack, python, powerbi, english, spanish];
}
export const trackOf = (id: TrackKey) => allTracks().find((t) => t.id === id);
export function findPhase(phaseId: string): { track: TrackDef; world: WorldDef; phase: PhaseDef } | undefined {
  for (const track of allTracks()) for (const world of track.worlds) { const phase = world.phases.find((p) => p.id === phaseId); if (phase) return { track, world, phase }; }
}

const FROM_EXCEL: Record<string, Level> = { assistida: 'assisted', independente: 'independent', transferencia: 'transfer' };
function levelOf(p: PhaseDef, st: LearnState, ext: External): Level | undefined {
  if (p.source === 'excel') return FROM_EXCEL[ext.excel[p.id]];
  if (p.source === 'sql-legacy') { const s = ext.sqlStars[p.id] ?? 0; return s >= 3 ? 'independent' : s > 0 ? 'assisted' : undefined; }
  return st.phases[p.id]?.level;
}
export const openPath = (track: TrackDef, p: PhaseDef) => (p.source === 'excel' || p.source === 'sql-legacy' ? track.route ?? '/trilhas' : `/aprender/${p.id}`);

/** Catálogo para o mapa: trilhas → mundos → fases, com estado real. Puro: recebe o progresso, não lê o navegador. */
export function buildCatalog(st: LearnState = loadState(), ext: External = loadExternal(), tracks: TrackDef[] = allTracks()): TrackView[] {
  return tracks.map((t) => {
    const lv = new Map<string, Level | undefined>();
    for (const w of t.worlds) for (const p of w.phases) lv.set(p.id, levelOf(p, st, ext));
    // variante real: concluir sozinho uma fase-variante recupera o nível "com apoio"
    const recovered = new Map<string, string>();
    for (const w of t.worlds) for (const p of w.phases) if (lv.get(p.id) === 'assisted') { const v = (p.recovery ?? []).find((r) => { const l = lv.get(r); return l === 'independent' || l === 'transfer'; }); if (v) { lv.set(p.id, 'independent'); recovered.set(p.id, v); } }
    const done = (id: string) => !!lv.get(id);
    let current: string | undefined;
    const worlds: WorldView[] = t.worlds.map((w) => {
      const worldLocked = (w.requires ?? []).some((r) => !done(r));
      const phases: PhaseView[] = w.phases.map((p, index) => {
        const level = lv.get(p.id);
        const lockedBy = worldLocked ? w.requires!.filter((r) => !done(r)) : (p.requires ?? []).filter((r) => lv.has(r) && !done(r));
        let status: Status = level ? 'completed' : p.inDevelopment ? 'in_development' : lockedBy.length ? 'locked' : 'available';
        if (status === 'available' && !current) { current = p.id; status = 'current'; }
        const stat = p.activities.map((a) => st.concepts[a.concept]).filter(Boolean);
        const review = !!level && !recovered.has(p.id) && (level === 'assisted' || stat.some((c) => c.bad > c.ok));
        return { id: p.id, trackId: t.id, worldId: w.id, index, title: p.title, goal: p.goal, status, level, minutes: p.minutes, assessment: !!p.assessment, activityCount: p.activities.length, lockedBy: lockedBy.length ? lockedBy : undefined, recoveredBy: recovered.get(p.id), open: p.source === 'excel' ? '/excel?missao=' + encodeURIComponent(p.id)
          : p.source === 'sql-legacy' ? '/trilha/sql/mapa?mundo=' + (t.worlds.indexOf(w)+1) + '&fase=' + encodeURIComponent(p.id)
          : openPath(t, p), review };
      });
      const n = phases.filter((p) => p.status === 'completed').length;
      const status: Status = n === phases.length && n > 0 ? 'completed' : phases.every((p) => p.status === 'in_development') ? 'in_development' : phases.every((p) => p.status === 'locked') ? 'locked' : phases.some((p) => p.status === 'current') ? 'current' : 'available';
      return { id: w.id, title: w.title, status, done: n, total: phases.length, phases };
    });
    return { id: t.id, title: t.title, description: t.description, objectives: t.objectives, estimateNote: t.estimateNote, engine: t.engine, sources: t.sources, done: worlds.reduce((a, w) => a + w.done, 0), total: worlds.reduce((a, w) => a + w.total, 0), worlds, current };
  });
}

/** Revisão opcional ao terminar: conceitos fracos ou antigos, com a fase que os ensina. Nunca bloqueia nada. */
export function reviewSuggestions(st: LearnState, now: Date = new Date(), limit = 2, exclude: string[] = []): { concept: string; phaseId: string; title: string; open: string }[] {
  const out: { concept: string; phaseId: string; title: string; open: string }[] = [];
  const tracks = allTracks();
  for (const concept of dueReview(st, now)) {
    if (exclude.includes(concept)) continue;
    for (const t of tracks) { const p = t.worlds.flatMap((w) => w.phases).find((ph) => (!ph.source || ph.source === 'learn') && ph.activities.some((a) => a.concept === concept)); if (p) { out.push({ concept, phaseId: p.id, title: p.title, open: `/aprender/${p.id}` }); break; } }
    if (out.length >= limit) break;
  }
  return out;
}
