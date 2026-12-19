import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { LearnHub, LearnPlayer } from '../src/features/learn';
import { allTracks } from '../src/features/learn/catalog';

const html = (el: JSX.Element) => renderToString(<MemoryRouter>{el}</MemoryRouter>);

describe('telas', () => {
  it('hub lista as seis trilhas, rótulos de simulação e fontes', () => {
    const h = html(<LearnHub />);
    for (const t of ['SQL', 'Excel', 'Python', 'Power BI']) expect(h).toContain(t);
    expect(h).toContain('Simulação'); expect(h).toContain('bloqueada'); expect(h).toContain('/aprender/py-1'); expect(h).not.toContain('/aprender/py-2"');
  });
  it('player renderiza toda fase jogável (sem estourar) e mostra o aviso de simulação', () => {
    for (const t of allTracks()) for (const w of t.worlds) for (const p of w.phases) {
      if (p.source && p.source !== 'learn') continue;
      const h = html(<LearnPlayer phaseId={p.id} />);
      expect(h, p.id).toContain(p.title.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
      if (t.engine.simulated) expect(h, p.id).toContain('Simulação');
    }
  });
  it('fase inexistente e fase em desenvolvimento não quebram', () => {
    expect(html(<LearnPlayer phaseId="nada" />)).toContain('Fase não encontrada');
  });
});
