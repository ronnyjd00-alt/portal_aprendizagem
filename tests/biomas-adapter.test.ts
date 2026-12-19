import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  BIOMAS_NAV_SESSION_KEY,
  LAB_ADAPTIVE_KEY,
  LAB_PROGRESS_KEY,
  buildLabStepUrl,
  buildMapUrl,
  buildMissionPhases,
  isSafeInternalId,
  parseLabMapParams,
  parseLabMissions,
  readAdaptiveReviewIds,
  readLabProgress,
  readNavSnapshot,
  writeNavSnapshot,
  type StorageLike,
} from '../src/features/biomas';

const REAL_RAW = readFileSync('handoffs/2026-12-19-claude-missoes-v2/missoes.json', 'utf8');

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string>; setItem: ReturnType<typeof vi.fn> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: vi.fn((k: string, v: string) => {
      data[k] = v;
    }),
  };
}

describe('biomas labAdapter — missões reais (6, 5 e 4 etapas)', () => {
  it('lê as 3 missões reais com títulos pedagógicos sem mostrar apenas IDs crus', () => {
    const missions = parseLabMissions(REAL_RAW);
    expect(missions.map((m) => [m.id, m.decisoes.length])).toEqual([
      ['missao-a-clientes-sem-pedido', 6],
      ['missao-b-where-group-having', 5],
      ['missao-c-transferencia-biblioteca', 4],
    ]);

    for (const m of missions) {
      const phases = buildMissionPhases(m, {}, new Set(), 'pt');
      expect(phases).toHaveLength(m.decisoes.length);
      expect(phases[0].state).toBe('current');
      expect(phases.slice(1).every((p) => p.state === 'available')).toBe(true);
      expect(phases.every((p) => p.reviewSuggested === false)).toBe(true);
      // Nunca deve exibir apenas "a2" ou "fase 2"
      for (const p of phases) {
        expect(p.title.length).toBeGreaterThan(8);
        expect(p.title).not.toMatch(/^[abc]\d$/i);
        expect(p.title).not.toMatch(/^fase\s+\d+$/i);
      }
      expect(phases.at(-1)?.boss).toBe(true);
    }
  });

  it('reflete progresso parcial e conclusão integral sem modificar storage', () => {
    const missions = parseLabMissions(REAL_RAW);
    const missionA = missions[0];
    const storage = memoryStorage({
      [LAB_PROGRESS_KEY]: JSON.stringify({ a1: 'De primeira', a2: 'Com apoio', lixo: 'ignorar' }),
    });

    const progress = readLabProgress(storage);
    expect(progress).toEqual({ a1: 'De primeira', a2: 'Com apoio' });
    expect(storage.setItem).not.toHaveBeenCalled();

    const partial = buildMissionPhases(missionA, progress, new Set(), 'pt');
    expect(partial.map((p) => p.state)).toEqual(['done', 'done', 'current', 'available', 'available', 'available']);
    expect(partial[0].badge).toBe('De primeira');
    expect(partial[1].badge).toBe('Com apoio');

    const fullProgress = Object.fromEntries(missionA.decisoes.map((d) => [d.id, 'De primeira']));
    const complete = buildMissionPhases(missionA, fullProgress, new Set(), 'en');
    expect(complete.every((p) => p.state === 'done')).toBe(true);
    expect(complete[0].badge).toBe('First try');
  });

  it('só marca revisão sugerida quando há evidência vencida real em ADAPTIVE_KEY', () => {
    const empty = readAdaptiveReviewIds(memoryStorage({}), new Date('2026-12-19T12:00:00Z'));
    expect(empty.size).toBe(0);

    // Tentativa independente em caso_novo (a5) com mais de 1 dia (vencida!)
    const history = [
      {
        decisionId: 'a5',
        at: '2026-12-10T10:00:00.000Z',
        correct: true,
        hintsUsed: 0,
        basesPassed: ['main', 'hidden', 'extra'],
        variant: false,
      },
    ];
    const withDue = memoryStorage({ [LAB_ADAPTIVE_KEY]: JSON.stringify(history) });
    const dueIds = readAdaptiveReviewIds(withDue, new Date('2026-12-19T12:00:00Z'));
    expect(dueIds.has('a5')).toBe(true);

    // Antes do vencimento (mesmo dia): não marca revisão sugerida
    const notYet = readAdaptiveReviewIds(withDue, new Date('2026-12-10T12:00:00Z'));
    expect(notYet.size).toBe(0);
  });

  it('tolera JSON quebrado, ausência de storage e SecurityError sem lançar exceção', () => {
    expect(parseLabMissions('{quebrado')).toEqual([]);
    expect(parseLabMissions(null)).toEqual([]);
    expect(readLabProgress(null)).toEqual({});
    expect(readLabProgress(memoryStorage({ [LAB_PROGRESS_KEY]: '[1,2,3]' }))).toEqual({});
    expect(readLabProgress(memoryStorage({ [LAB_PROGRESS_KEY]: '{invalido' }))).toEqual({});
    expect(readAdaptiveReviewIds(memoryStorage({ [LAB_ADAPTIVE_KEY]: '{invalido' }))).toEqual(new Set());

    const brokenStorage: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(readLabProgress(brokenStorage)).toEqual({});
    expect(readAdaptiveReviewIds(brokenStorage)).toEqual(new Set());
  });

  it('valida parâmetros de URL e rejeita URLs externas/perigosas', () => {
    const missions = parseLabMissions(REAL_RAW);

    expect(isSafeInternalId('https://evil.com')).toBe(false);
    expect(isSafeInternalId('javascript:alert(1)')).toBe(false);
    expect(isSafeInternalId('//evil.com/x')).toBe(false);
    expect(isSafeInternalId('../segredo')).toBe(false);
    expect(isSafeInternalId('missao-b-where-group-having')).toBe(true);

    const safeDefault = parseLabMapParams('?missao=https://evil.com&bioma=javascript:x', missions);
    expect(safeDefault.mission?.id).toBe('missao-a-clientes-sem-pedido');
    expect(safeDefault.biome).toBe('cloud');

    const valid = parseLabMapParams('?missao=missao-c-transferencia-biblioteca&bioma=observatory', missions);
    expect(valid.mission?.id).toBe('missao-c-transferencia-biblioteca');
    expect(valid.biome).toBe('observatory');

    expect(buildLabStepUrl('missao-a-clientes-sem-pedido', 'a4')).toBe(
      '/laboratorio?missao=missao-a-clientes-sem-pedido&etapa=a4',
    );
    expect(buildLabStepUrl('https://evil.com', 'a1')).toBe('/laboratorio');
    expect(buildMapUrl('missao-b-where-group-having', 'river')).toBe(
      '/laboratorio/mapa?missao=missao-b-where-group-having&bioma=river',
    );
  });

  it('persiste somente estado efêmero de UI em sessionStorage', () => {
    const session = memoryStorage();
    writeNavSnapshot('missao-a-clientes-sem-pedido', {
      biome: 'observatory',
      view: 'list',
      focusedId: 'a3',
      scrollTop: 240,
    }, session);
    expect(session.setItem).toHaveBeenCalledWith(BIOMAS_NAV_SESSION_KEY, expect.any(String));
    expect(readNavSnapshot('missao-a-clientes-sem-pedido', session)).toEqual({
      biome: 'observatory',
      view: 'list',
      focusedId: 'a3',
      scrollTop: 240,
    });
  });
});
