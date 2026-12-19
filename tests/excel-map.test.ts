import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { computeRouteCoords } from '../src/features/biomas/layout';
import { MISSIONS } from '../src/features/excel/missions';
import { EXCEL_KEY, type Level } from '../src/features/excel/progress';
import {
  buildExcelMapModel,
  buildExcelMissionUrl,
  ExcelWorldMap,
  readExcelProgressSafe,
  type ExcelMissionLike,
} from '../src/features/excel/map';

describe('Excel World Map — adaptador e progressão real', () => {
  it('conecta as 5 missões reais com apenas a primeira desbloqueada quando não há progresso', () => {
    const model = buildExcelMapModel(MISSIONS, {});
    expect(model.totalCount).toBe(5);
    expect(model.doneCount).toBe(0);
    expect(model.allDone).toBe(false);
    expect(model.currentId).toBe('x1-total');
    expect(model.phases.map((p) => [p.id, p.state, Boolean(p.boss)])).toEqual([
      ['x1-total', 'current', false],
      ['x2-media', 'locked', false],
      ['x3-se', 'locked', false],
      ['x4-absoluta', 'locked', false],
      ['x5-transferencia', 'locked', true],
    ]);
  });

  it('reflete progresso parcial, badges de nível e próxima missão atual', () => {
    const progress: Record<string, Level> = {
      'x1-total': 'independente',
      'x2-media': 'assistida',
    };
    const model = buildExcelMapModel(MISSIONS, progress);
    expect(model.doneCount).toBe(2);
    expect(model.currentId).toBe('x3-se');
    expect(model.phases[0]).toMatchObject({ id: 'x1-total', state: 'done', badge: 'Sozinho' });
    expect(model.phases[1]).toMatchObject({ id: 'x2-media', state: 'done', badge: 'Com apoio' });
    expect(model.phases[2]).toMatchObject({ id: 'x3-se', state: 'current' });
    expect(model.phases[3]).toMatchObject({ id: 'x4-absoluta', state: 'locked' });
    expect(model.phases[4]).toMatchObject({ id: 'x5-transferencia', state: 'locked', boss: true });
  });

  it('marca Mundo 1 completo quando todas as 5 missões são concluídas', () => {
    const all: Record<string, Level> = {
      'x1-total': 'independente',
      'x2-media': 'independente',
      'x3-se': 'assistida',
      'x4-absoluta': 'independente',
      'x5-transferencia': 'transferencia',
    };
    const model = buildExcelMapModel(MISSIONS, all);
    expect(model.allDone).toBe(true);
    expect(model.doneCount).toBe(5);
    expect(model.currentId).toBe('x5-transferencia');
    expect(model.phases[4].badge).toBe('Em outro assunto');
  });

  it('suporta quantidade variável de missões (0, 3, 7 e 10) e gera topologia própria para city', () => {
    expect(buildExcelMapModel([], {})).toEqual({
      phases: [],
      currentId: null,
      doneCount: 0,
      totalCount: 0,
      allDone: false,
    });

    for (const count of [3, 5, 7, 10]) {
      const custom: ExcelMissionLike[] = Array.from({ length: count }, (_, i) => ({
        id: `x-custom-${i + 1}`,
        title: `Missão ${i + 1}`,
        concept: `Conceito ${i + 1}`,
      }));
      const model = buildExcelMapModel(custom, { 'x-custom-1': 'independente' });
      expect(model.totalCount).toBe(count);
      expect(model.currentId).toBe('x-custom-2');
      expect(model.phases[count - 1].boss).toBe(true);

      const cityCoords = computeRouteCoords(count, 'city', 'desktop');
      expect(cityCoords).toHaveLength(count);
      expect(cityCoords).not.toEqual(computeRouteCoords(count, 'cloud', 'desktop'));
      expect(cityCoords).not.toEqual(computeRouteCoords(count, 'observatory', 'desktop'));
    }
  });

  it('lê progresso com segurança quando storage está vazio, corrompido ou indisponível', () => {
    const empty = { getItem: () => null, setItem: () => {} };
    expect(readExcelProgressSafe(empty)).toEqual({});

    const broken = { getItem: () => '{invalido', setItem: () => {} };
    expect(readExcelProgressSafe(broken)).toEqual({});

    const throwing = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {},
    };
    expect(readExcelProgressSafe(throwing)).toEqual({});

    const valid = {
      getItem: (k: string) => (k === EXCEL_KEY ? JSON.stringify({ 'x1-total': 'independente' }) : null),
      setItem: () => {},
    };
    expect(readExcelProgressSafe(valid)).toEqual({ 'x1-total': 'independente' });
    expect(buildExcelMissionUrl('x3-se')).toBe('/excel?missao=x3-se');
  });

  it('renderiza ExcelWorldMap em modo mapa e Lista 2D sem WebGL', () => {
    const mapHtml = renderToStaticMarkup(
      createElement(ExcelWorldMap, {
        progress: { 'x1-total': 'independente' },
        onSelectMission: () => {},
        reducedMotion: true,
      }),
    );
    expect(mapHtml).toContain('data-biome="city"');
    expect(mapHtml).toContain('Total da semana');
    expect(mapHtml).toContain('Média dos dias abertos');
    expect(mapHtml).toContain('1/5 missões concluídas');
    expect(mapHtml).not.toContain('<canvas');

    const listHtml = renderToStaticMarkup(
      createElement(ExcelWorldMap, {
        progress: { 'x1-total': 'independente' },
        initialView: 'list',
        onSelectMission: () => {},
      }),
    );
    expect(listHtml).toContain('Lista 2D');
    expect(listHtml).toContain('Bateu a meta?');
    expect(listHtml).toContain('Bloqueada');
  });
});
