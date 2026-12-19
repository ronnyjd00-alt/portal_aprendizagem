import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { emptyProgress } from '../src/engine/progress';
import {
  buildEmptyWorldModel,
  buildExcelWorldModel,
  buildSqlWorldModel,
  computeWorldCoords,
  WORLD_IDENTITIES,
  WorldView,
  type WorldTrackId,
} from '../src/features/worlds';
import {
  FeedbackBanner,
  HintDrawer,
  MissionHeader,
  ObjectiveCard,
  PhaseCompleteCard,
  ResultPanel,
} from '../src/features/activity';

describe('Mundos visuais unificados (6 trilhas) e contratos', () => {
  const sixTracks: WorldTrackId[] = ['sql', 'excel', 'python', 'powerbi', 'english', 'spanish'];

  it('define identidades distintas e coordenadas válidas para todas as 6 trilhas', () => {
    const names = new Set(sixTracks.map((id) => WORLD_IDENTITIES[id].worldName));
    expect(names.size).toBe(6);

    for (const trackId of sixTracks) {
      const desktop = computeWorldCoords(trackId, 6, 'desktop');
      const portrait = computeWorldCoords(trackId, 6, 'portrait');
      const landscape = computeWorldCoords(trackId, 6, 'landscape-short');
      expect(desktop).toHaveLength(6);
      expect(portrait).toHaveLength(6);
      expect(landscape).toHaveLength(6);
    }
    expect(computeWorldCoords('powerbi', 6, 'desktop')).not.toEqual(
      computeWorldCoords('python', 6, 'desktop'),
    );
    expect(computeWorldCoords('excel', 6, 'desktop')).not.toEqual(
      computeWorldCoords('sql', 6, 'desktop'),
    );
  });

  it('conecta SQL (Mundos 1 e 2) com fases reais e sem inventar progresso', () => {
    const p = emptyProgress();
    const w1 = buildSqlWorldModel(1, p, 'pt');
    const w2 = buildSqlWorldModel(2, p, 'pt');
    expect(w1.phases.length).toBeGreaterThan(0);
    expect(w2.phases.length).toBeGreaterThan(0);
    expect(w1.phases.filter((x) => x.state === 'done')).toHaveLength(0);
    expect(w1.currentPhaseId).toBeTruthy();
  });

  it('conecta as 5 missões reais de Excel com desbloqueio fiel e suporta tamanho variável', () => {
    const base = buildExcelWorldModel({});
    expect(base.phases).toHaveLength(5);
    expect(base.currentPhaseId).toBe('x1-total');
    expect(base.phases.map((x) => x.state)).toEqual([
      'current',
      'locked',
      'locked',
      'locked',
      'locked',
    ]);

    const partial = buildExcelWorldModel({ 'x1-total': 'independente' });
    expect(partial.currentPhaseId).toBe('x2-media');
    expect(partial.phases[0]).toMatchObject({ state: 'done', badge: 'Sozinho' });
    expect(partial.phases[1]).toMatchObject({ state: 'current' });

    const expanded = buildExcelWorldModel({}, [
      { id: 'x1', title: 'M1', concept: 'C1' },
      { id: 'x2', title: 'M2', concept: 'C2' },
      { id: 'x3', title: 'M3', concept: 'C3' },
      { id: 'x4', title: 'M4', concept: 'C4' },
      { id: 'x5', title: 'M5', concept: 'C5' },
      { id: 'x6', title: 'M6', concept: 'C6' },
      { id: 'x7', title: 'M7', concept: 'C7' },
    ]);
    expect(expanded.phases).toHaveLength(7);
    expect(expanded.phases[6].boss).toBe(true);
  });

  it('retorna mundos vazios honestos (zero fases falsas) para Python, Power BI, Inglês e Espanhol', () => {
    for (const id of ['python', 'powerbi', 'english', 'spanish'] as const) {
      const m = buildEmptyWorldModel(id);
      expect(m.phases).toEqual([]);
      expect(m.currentPhaseId).toBeNull();

      const html = renderToStaticMarkup(
        createElement(
          MemoryRouter,
          null,
          createElement(WorldView, {
            trackId: id,
            worldId: m.worldId,
            title: m.title,
            subtitle: m.subtitle,
            phases: m.phases,
            currentPhaseId: null,
            onOpenPhase: () => {},
            onExit: () => {},
          }),
        ),
      );
      expect(html).toContain('Em desenvolvimento');
      expect(html).not.toContain('<canvas');
    }
  });

  it('renderiza WorldView em modo mapa e Lista 2D sem WebGL', () => {
    const excel = buildExcelWorldModel({ 'x1-total': 'assistida' });
    const htmlMap = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(WorldView, {
          trackId: 'excel',
          worldId: excel.worldId,
          title: excel.title,
          subtitle: excel.subtitle,
          phases: excel.phases,
          currentPhaseId: excel.currentPhaseId,
          onOpenPhase: () => {},
          onExit: () => {},
        }),
      ),
    );
    expect(htmlMap).toContain('data-world-track="excel"');
    expect(htmlMap).toContain('1/5 fases concluídas');
    expect(htmlMap).not.toContain('<canvas');

    const htmlList = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(WorldView, {
          trackId: 'excel',
          worldId: excel.worldId,
          title: excel.title,
          subtitle: excel.subtitle,
          phases: excel.phases,
          currentPhaseId: excel.currentPhaseId,
          initialView: 'list',
          onOpenPhase: () => {},
          onExit: () => {},
        }),
      ),
    );
    expect(htmlList).toContain('Média dos dias abertos');
    expect(htmlList).toContain('Com apoio');
  });

  it('renderiza componentes reutilizáveis de atividade e resultado via props', () => {
    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        createElement(MissionHeader, { badge: 'Excel', title: 'Total da semana', onBack: () => {} }),
        createElement(ObjectiveCard, { text: 'Calcule o total em B7.' }),
        createElement(HintDrawer, { hints: ['Use intervalo com :'] }),
        createElement(FeedbackBanner, { kind: 'success', title: 'Certo', message: 'Resultado válido.' }),
        createElement(ResultPanel, { columns: ['Nome', 'Total'], rows: [['Ana', 120], ['Bia', null]] }),
        createElement(PhaseCompleteCard, { title: 'Concluída', summary: 'Pronto para avançar.', nextLabel: 'Próxima', onNext: () => {}, onReturn: () => {} }),
      ),
    );
    expect(html).toContain('Total da semana');
    expect(html).toContain('Ver dicas (1)');
    expect(html).toContain('NULL');
    expect(html).toContain('Próxima');
  });
});
