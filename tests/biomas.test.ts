import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ALL_BIOMES,
  BIOMAS_COPY,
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

describe('biomas — geometria e navegação (3 biomas × comprimentos variáveis)', () => {
  it('gera coordenadas válidas e distintas para cloud, river e observatory em 4, 5, 6 e 10 fases', () => {
    const counts = [4, 5, 6, 10] as const;
    const modes = ['desktop', 'portrait', 'landscape-short'] as const;

    for (const count of counts) {
      for (const biome of ALL_BIOMES) {
        for (const mode of modes) {
          const coords = computeRouteCoords(count, biome, mode);
          expect(coords).toHaveLength(count);
          for (const [x, y] of coords) {
            expect(x).toBeGreaterThanOrEqual(5);
            expect(x).toBeLessThanOrEqual(95);
            expect(y).toBeGreaterThanOrEqual(8);
            expect(y).toBeLessThanOrEqual(94);
          }
          expect(new Set(coords.map(([x, y]) => `${x},${y}`)).size).toBe(count);
        }
      }
      // Topologia do observatório deve diferir da nuvem e do rio (não apenas troca de cor)
      expect(computeRouteCoords(count, 'observatory', 'desktop')).not.toEqual(
        computeRouteCoords(count, 'cloud', 'desktop'),
      );
      expect(computeRouteCoords(count, 'observatory', 'desktop')).not.toEqual(
        computeRouteCoords(count, 'river', 'desktop'),
      );
    }
  });

  it('trata listas vazias e de 1 item com segurança', () => {
    expect(computeRouteCoords(0, 'observatory', 'desktop')).toEqual([]);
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

    expect(computeFrameHeight(4, 'portrait')).toBe(540);
    expect(computeFrameHeight(6, 'portrait')).toBe(696);
    expect(computeFrameHeight(10, 'portrait')).toBe(1160);
    expect(computeFrameHeight(6, 'landscape-short')).toBe(244);
    expect(computeFrameHeight(10, 'landscape-short')).toBe(244);
  });

  it('encontra índice atual pelo currentId, current ou primeiro available', () => {
    const phases: BiomePhase[] = [
      { id: 's1', title: 'Um', state: 'done' },
      { id: 's2', title: 'Dois', state: 'available' },
      { id: 's3', title: 'Três', state: 'available' },
    ];
    expect(findCurrentIndex(phases, 's3')).toBe(2);
    expect(findCurrentIndex(phases, null)).toBe(1);
    expect(findCurrentIndex(makePhases(6, 2), 'inexistente')).toBe(2);
  });
});

describe('biomas — estados available/reviewSuggested, 3º bioma e PT/EN/ES', () => {
  it('renderiza estados done, current, available e reviewSuggested sem simular XP', () => {
    const phases: BiomePhase[] = [
      { id: 'a1', title: 'Prever linhas do JOIN', state: 'done', badge: 'De primeira', reviewSuggested: true },
      { id: 'a2', title: 'Montar LEFT JOIN', state: 'current' },
      { id: 'a3', title: 'Corrigir contagem zerada', state: 'available' },
      { id: 'a4', title: 'Contar pedidos entregues', state: 'available', boss: true },
    ];
    const html = renderToStaticMarkup(
      createElement(BiomeMap, {
        biome: 'observatory',
        phases,
        currentId: 'a2',
        onSelect: vi.fn(),
        onExit: vi.fn(),
        onBiomeChange: vi.fn(),
        reducedMotion: true,
        theme: 'night',
        locale: 'pt',
      }),
    );

    expect(html).toContain(BIOMAS_COPY.pt.biomes.observatory.title);
    expect(html).toContain('Concluída');
    expect(html).toContain('Atual');
    expect(html).toContain('Disponível');
    expect(html).toContain('Revisão sugerida');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('▶ Etapa 2');
    expect(html).not.toMatch(/\b\d+\s*XP\b/i);
  });

  it('renderiza labels completos em EN e ES e mantém compatibilidade com locked na Lista 2D', () => {
    const enHtml = renderToStaticMarkup(
      createElement(BiomeMap, {
        biome: 'cloud',
        phases: makePhases(4, 1),
        currentId: 'p2',
        onSelect: vi.fn(),
        locale: 'en',
      }),
    );
    expect(enHtml).toContain('Cloud Archipelago');
    expect(enHtml).toContain('Completed');
    expect(enHtml).toContain('Current');
    expect(enHtml).toContain('Locked');

    const esList = renderToStaticMarkup(
      createElement(BiomeList, {
        biome: 'river',
        phases: makePhases(5, 2),
        currentId: 'p3',
        locale: 'es',
        onSelect: vi.fn(),
      }),
    );
    expect(esList).toContain('Lista 2D');
    expect(esList).toContain('Bosque de los Ríos');
    expect(esList).toContain('Bloqueada');
    expect(esList).toContain('disabled=""');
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
