import type { WorldDef } from '../types';
import { getWorld1, getWorld2 } from '../../../content/sql/w1';

/** As 21 fases já existentes do SQL, vistas como fases do catálogo (somente leitura; jogadas em /trilha/sql/mapa). */
export function sqlLegacyWorlds(): WorldDef[] {
  const conv = (w: ReturnType<typeof getWorld1>, id: string): WorldDef => ({
    id, title: w.title, description: 'Fases guiadas do mapa de SQL.',
    phases: w.levels.map((l) => ({ id: l.id, title: l.title, goal: l.title, minutes: 10, source: 'sql-legacy' as const, assessment: !!l.boss, lesson: [], activities: [] })),
  });
  return [conv(getWorld1('pt'), 'sql-w1'), conv(getWorld2('pt'), 'sql-w2')];
}
