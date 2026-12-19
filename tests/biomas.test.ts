import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BIOME_META,
  BiomeList,
  BiomeMap,
  clampPhaseIndex,
  computeFrameHeight,
  computeLayoutMode,
  computeRouteCoords,
  findCurrentIndex,
  type BiomePhase,
} from '../src/features/biomas';

function makePhases(count: number, currentIdx = Math.min(1, Math.max(0, count - 1))): BiomePhase[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    title: i === count - 1 ? `Missão Final ${i + 1}` : `Etapa de Teste ${i + 1}`,
    subtitle: `Descrição da etapa ${i + 1}`,
    state: i < currentIdx ? 'done' : i === currentIdx ? 'current' : 'locked',
    boss: i === count - 1,
    badge: i < currentIdx ? 'De primeira' : undefined,
  }));
}

describe('biomas — geometria e navegação para comprimentos variáveis', () => {
  it('gera coordenadas válidas para 4, 5, 6 e 10 fases em todos os modos', () => {
    const counts = [4, 5, 6, 10] as const;
    const biomes = ['cloud', 'river'] as const;
    const modes = ['desktop', 'portrait', 'landscape-short'] as const;

    for (const count of counts) {
      for (const biome of biomes) {
        for (const mode of modes) {
          const coords = computeRouteCoords(count, biome, mode);
          expect(coords).toHaveLength(count);
          for (const [x, y] of coords) {
            expect(x).toBeGreaterThanOrEqual(5);
            expect(x).toBeLessThanOrEqual(95);
            expect(y).toBeGreaterThanOrEqual(8);
            expect(y).toBeLessThanOrEqual(94);
          }
          // Sem pontos sobrepostos idênticos
          const unique = new Set(coords.map(([x, y]) => `${x},${y}`));
          expect(unique.size).toBe(count);
        }
      }
    }
  });

  it('trata listas vazias e de 1 item com segurança', () => {
    expect(computeRouteCoords(0, 'cloud', 'desktop')).toEqual([]);
    expect(computeRouteCoords(1, 'river', 'portrait')).toHaveLength(1);
    expect(findCurrentIndex([], null)).toBe(-1);
    expect(clampPhaseIndex(2, 0)).toBe(-1);
    expect(clampPhaseIndex(-3, 5)).toBe(0);
    expect(clampPhaseIndex(99, 5)).toBe(4);
  });

  it('seleciona layoutMode e altura de portrait corretamente', () => {
    expect(computeLayoutMode(320, 568)).toBe('portrait');
    expect(computeLayoutMode(360, 800)).toBe('portrait');
    expect(computeLayoutMode(390, 844)).toBe('portrait');
    expect(computeLayoutMode(800, 360)).toBe('landscape-short');
    expect(computeLayoutMode(1440, 900)).toBe('desktop');

    expect(computeFrameHeight(4, 'portrait')).toBe(520);
    expect(computeFrameHeight(6, 'portrait')).toBe(612);
    expect(computeFrameHeight(10, 'portrait')).toBe(1020);
    expect(computeFrameHeight(10, 'landscape-short')).toBe(320);
  });

  it('encontra índice atual pelo currentId ou pelo state === "current"', () => {
    const phases = makePhases(6, 2);
    expect(findCurrentIndex(phases, 'p4')).toBe(3);
    expect(findCurrentIndex(phases, 'inexistente')).toBe(2);
    expect(findCurrentIndex(phases, null)).toBe(2);
  });
});

describe('biomas — renderização React sem XP ou progresso paralelo', () => {
  it('renderiza BiomeMap (cloud) com 6 etapas (IDs reais Missão A) e sem simular XP', () => {
    const phases: BiomePhase[] = [
      { id: 'a1', title: 'Prever resultado', state: 'done', badge: 'De primeira' },
      { id: 'a2', title: 'Montar LEFT JOIN', state: 'done', badge: 'Com apoio' },
      { id: 'a3', title: 'Depurar consulta', state: 'current' },
      { id: 'a4', title: 'Executar filtro NULL', state: 'locked' },
      { id: 'a5', title: 'Caso novo 1', state: 'locked' },
      { id: 'a6', title: 'Caso novo 2', state: 'locked', boss: true },
    ];
    const html = renderToStaticMarkup(
      createElement(BiomeMap, {
        biome: 'cloud',
        phases,
        currentId: 'a3',
        onSelect: vi.fn(),
        onExit: vi.fn(),
        onBiomeChange: vi.fn(),
        reducedMotion: true,
        theme: 'day',
      }),
    );

    expect(html).toContain(BIOME_META.cloud.title);
    expect(html).toContain('Depurar consulta');
    expect(html).toContain('Caso novo 2');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('▶ Etapa 3');
    expect(html).toContain('aria-label="Voltar"');
    expect(html).toContain('aria-label="Escolher bioma"');
    // Não deve inventar XP nem ofensiva dentro do componente
    expect(html).not.toMatch(/\b\d+\s*XP\b/i);
  });

  it('renderiza Floresta dos Rios com 4 e 5 etapas (Missões B e C) e alterna para Lista 2D', () => {
    const m4 = makePhases(4, 1);
    const mapHtml = renderToStaticMarkup(
      createElement(BiomeMap, {
        biome: 'river',
        phases: m4,
        currentId: 'p2',
        onSelect: vi.fn(),
        theme: 'night',
      }),
    );
    expect(mapHtml).toContain(BIOME_META.river.title);
    expect(mapHtml).toContain('Missão Final 4');

    const listHtml = renderToStaticMarkup(
      createElement(BiomeList, {
        biome: 'river',
        phases: makePhases(5, 2),
        currentId: 'p3',
        onSelect: vi.fn(),
      }),
    );
    expect(listHtml).toContain('Lista 2D');
    expect(listHtml).toContain('Missão Final 5');
    expect(listHtml).toContain('De primeira');
    expect(listHtml).toContain('disabled=""');
  });

  it('renderiza estado vazio com segurança sem quebrar', () => {
    const html = renderToStaticMarkup(
      createElement(BiomeMap, {
        biome: 'cloud',
        phases: [],
        currentId: null,
        onSelect: vi.fn(),
      }),
    );
    expect(html).toContain('Nenhuma etapa cadastrada');
    expect(html).toContain('Sem etapas');
  });
});
