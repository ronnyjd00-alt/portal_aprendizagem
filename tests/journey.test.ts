import { describe, expect, it } from 'vitest';
import type { PhaseView, TrackKey, TrackView } from '../src/features/learn/types';
import {
  getReviewRecommendations,
  JOURNEY_CHOICE_KEY,
  loadLastChoice,
  pickDemoSqlDestination,
  recommendNextStep,
  saveLastChoice,
} from '../src/features/journey/recommend';

function phase(overrides: Partial<PhaseView> & { id: string; trackId: TrackKey; worldId: string }): PhaseView {
  return {
    index: 0,
    title: overrides.id,
    goal: `Praticar ${overrides.id}`,
    status: 'available',
    minutes: 5,
    assessment: false,
    activityCount: 1,
    open: `/aprender/${overrides.id}`,
    review: false,
    ...overrides,
  };
}

function makeTrack(id: TrackKey, phases: PhaseView[]): TrackView {
  const done = phases.filter((p) => p.status === 'completed').length;
  return {
    id,
    title: id.toUpperCase(),
    description: `Trilha ${id}`,
    objectives: [`Aprender ${id}`],
    estimateNote: 'Estimativa',
    engine: { kind: id === 'python' ? 'python-sim' : 'sql.js', simulated: id === 'python', note: '' },
    sources: [],
    done,
    total: phases.length,
    worlds: phases.length ? [{ id: `${id}-w1`, title: `${id} Mundo 1`, status: 'current', done, total: phases.length, phases }] : [],
  };
}

describe('journey/recommend — retomada confiável e recomendações reais', () => {
  const sqlTrack = makeTrack('sql', [
    phase({ id: 'sql-1', trackId: 'sql', worldId: 'sql-w1', status: 'current', title: 'SELECT básico' }),
    phase({ id: 'sql-2', trackId: 'sql', worldId: 'sql-w1', status: 'locked', title: 'WHERE' }),
  ]);
  const excelTrack = makeTrack('excel', [
    phase({ id: 'xl-1', trackId: 'excel', worldId: 'excel-w1', status: 'completed', level: 'assisted', review: true, title: 'SOMA' }),
    phase({ id: 'xl-2', trackId: 'excel', worldId: 'excel-w1', status: 'current', title: 'MÉDIA' }),
    phase({ id: 'xl-3', trackId: 'excel', worldId: 'excel-w1', status: 'locked', title: 'SE' }),
  ]);
  const pythonTrack = makeTrack('python', [
    phase({ id: 'py-1', trackId: 'python', worldId: 'python-w1', status: 'current', title: 'print()' }),
  ]);

  it('retorna goal-pick ("Sugestão para você") para aluno novo sem progresso nem escolha', () => {
    const rec = recommendNextStep([sqlTrack, pythonTrack], null);
    expect(rec?.kind).toBe('goal-pick');
    expect(rec?.label).toBe('Sugestão para você');
    expect(rec?.fromChoice).toBe(false);
  });

  it('prioriza a escolha recente em Excel ou Python sem deixar SQL roubar foco', () => {
    const rec = recommendNextStep(
      [sqlTrack, excelTrack, pythonTrack],
      { version: 1, trackId: 'excel', phaseId: 'xl-2', ts: 123 },
    );
    expect(rec?.kind).toBe('resume-choice');
    expect(rec?.trackId).toBe('excel');
    expect(rec?.phaseId).toBe('xl-2');
    expect(rec?.label).toBe('Última trilha escolhida');
  });

  it('avança para a próxima fase liberada quando a fase escolhida foi concluída', () => {
    const rec = recommendNextStep(
      [sqlTrack, excelTrack],
      { version: 1, trackId: 'excel', phaseId: 'xl-1', ts: 123 },
    );
    expect(rec?.kind).toBe('next-in-track');
    expect(rec?.phaseId).toBe('xl-2');
    expect(rec?.trackId).toBe('excel');
  });

  it('oferece revisão quando a trilha escolhida está 100% concluída', () => {
    const doneTrack = makeTrack('excel', [
      phase({ id: 'xl-1', trackId: 'excel', worldId: 'excel-w1', status: 'completed', level: 'independent', title: 'SOMA' }),
    ]);
    const rec = recommendNextStep(
      [sqlTrack, doneTrack],
      { version: 1, trackId: 'excel', phaseId: 'xl-1', ts: 123 },
    );
    expect(rec?.kind).toBe('review-track');
    expect(rec?.trackId).toBe('excel');
  });

  it('trata fase removida, curso vazio, JSON corrompido e falha de storage com segurança', () => {
    const empty = makeTrack('powerbi', []);
    expect(recommendNextStep([empty, pythonTrack], { version: 1, trackId: 'powerbi', ts: 1 })?.trackId).toBe('python');
    expect(recommendNextStep([], null)).toBeNull();

    const broken = { getItem: () => '{invalido' };
    expect(loadLastChoice(broken)).toBeNull();

    const throwing = {
      getItem: () => { throw new Error('SecurityError'); },
      setItem: () => { throw new Error('QuotaExceeded'); },
    };
    expect(loadLastChoice(throwing)).toBeNull();
    expect(saveLastChoice({ trackId: 'excel', phaseId: 'xl-2' }, throwing)).toBe(false);

    // Rejeita URL externa / id inseguro
    const badUrl = { getItem: () => JSON.stringify({ version: 1, trackId: 'excel', phaseId: 'https://evil.com', ts: 1 }) };
    expect(loadLastChoice(badUrl)?.phaseId).toBeUndefined();

    const mem = new Map<string, string>();
    const okStore = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };
    expect(saveLastChoice({ trackId: 'python', phaseId: 'py-1' }, okStore)).toBe(true);
    expect(loadLastChoice(okStore)?.trackId).toBe('python');
    expect(mem.get(JOURNEY_CHOICE_KEY)).not.toContain('SELECT');
  });

  it('diferencia revisão com apoio vs já dominada e escolhe destino seguro após /desafio', () => {
    const tracks = [
      sqlTrack,
      makeTrack('excel', [
        phase({ id: 'xl-1', trackId: 'excel', worldId: 'excel-w1', status: 'completed', level: 'assisted', review: true }),
        phase({ id: 'xl-2', trackId: 'excel', worldId: 'excel-w1', status: 'completed', level: 'independent', review: true }),
        phase({ id: 'xl-3', trackId: 'excel', worldId: 'excel-w1', status: 'locked', review: true }),
      ]),
    ];
    const reviews = getReviewRecommendations(tracks);
    expect(reviews).toHaveLength(2);
    expect(reviews[0].reasonLabel).toBe('Praticar com mais autonomia');
    expect(reviews[1].reasonLabel).toBe('Revisar algo já dominado');

    const dest = pickDemoSqlDestination(tracks);
    expect(dest.href).toBe('/aprender/sql-1');
    expect(dest.isReview).toBe(false);
  });
});
