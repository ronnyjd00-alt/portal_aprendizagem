import { describe, expect, it } from 'vitest';
import { runPython } from '../src/features/learn/pyinterp';
import { gradeActivity } from '../src/features/learn/grade';
import { pythonDebug } from '../src/features/learn/content/pythonCases';
import { VENDAS, decisionActivities, totals, type Venda } from '../src/features/learn/content/powerbiCases';
import type { Activity } from '../src/features/learn/types';

const pa = (id: string) => pythonDebug.activities.find((a) => a.id === id) as Extract<Activity, { kind: 'py' }>;

describe('Python: depuração de alertas', () => {
  it('passo a passo vem da execução real (valores por volta)', () => {
    const r = runPython('t = 0\nfor v in [3, 0, 5]:\n    t = t + v\nprint(t)', { trace: true });
    expect(r.ok).toBe(true);
    expect(r.trace!.map((x) => x.vars.t)).toEqual(['3', '3', '8']);
    expect(r.trace!.map((x) => x.vars.v)).toEqual(['3', '0', '5']);
    expect(runPython('print(1)').trace).toBeUndefined();
    expect(runPython('x = 1/0', { trace: true }).ok).toBe(false);
    // while com continue também registra, sem travar
    expect(runPython('i = 0\nwhile i < 3:\n    i = i + 1\n    continue', { trace: true }).trace).toHaveLength(3);
  });
  it('previsão: a fronteira exata não conta com >', () => {
    const a = pythonDebug.activities[0];
    expect(gradeActivity(a, '1').ok).toBe(true);
    expect(gradeActivity(a, '4').ok).toBe(false);
    expect(gradeActivity(a, '1').message).toContain('1');
  });
  it('soluções equivalentes passam (while, set manual, outra ordem)', () => {
    const a = pa('py-13-b');
    const eq = [
      a.solution,
      'def contar_alertas(leituras, limite):\n    vistos = []\n    for v in leituras:\n        if v >= limite:\n            if v not in vistos:\n                vistos.append(v)\n    return len(vistos)',
      'def contar_alertas(leituras, limite):\n    i = 0\n    achados = []\n    while i < len(leituras):\n        if leituras[i] >= limite and not (leituras[i] in achados):\n            achados.append(leituras[i])\n        i = i + 1\n    return len(achados)',
    ];
    for (const c of eq) { const g = gradeActivity(a, c); expect(g.ok, g.message).toBe(true); }
  });
  it('erros plausíveis falham com a causa; valor fixo e saída direta não passam', () => {
    const a = pa('py-13-b');
    for (const w of a.wrong!) { const g = gradeActivity(a, w.code); expect(g.ok).toBe(false); expect(g.message).toContain(w.why); }
    expect(gradeActivity(a, 'def contar_alertas(leituras, limite):\n    return 2').ok).toBe(false);
    expect(gradeActivity(a, 'def contar_alertas(leituras, limite):\n    return len(leituras)').ok).toBe(false);
    expect(gradeActivity(a, 'def contar_alertas(leituras, limite)\n    return 0').message).toMatch(/SyntaxError|sintaxe|dois-pontos|:/i);
  });
  it('acumulador: o código inicial falha e explica; correção passa; lista vazia é testada', () => {
    const a = pa('py-13-c');
    const g0 = gradeActivity(a, a.starter!);
    expect(g0.ok).toBe(false); expect(g0.message).toMatch(/volta a 0/);
    expect(a.cases.some((c) => c.setup.includes('leituras = []'))).toBe(true);
    expect(gradeActivity(a, a.solution).ok).toBe(true);
    expect(gradeActivity(a, a.solution.replace('total = 0\n', 'total = 0\n    achou = 0\n')).ok).toBe(true);
    expect(gradeActivity(a, a.solution.replace('>=', '>')).ok).toBe(false);
  });
  it('limites de execução: laço sem fim, entrada grande, eval e import', () => {
    expect(runPython('while True:\n    continue').error?.kind).toBe('TimeoutError');
    expect(runPython('while True:\n    pass').error?.kind).toBe('TimeoutError');
    expect(runPython('x = []\nfor i in range(10**7):\n    x.append(i)', { maxSteps: 5000 }).error?.kind).toBe('TimeoutError');
    for (const bad of ['eval("1+1")', 'exec("x=1")', '__import__("os")', 'import os', 'open("a")']) expect(runPython(bad).ok, bad).toBe(false);
    expect(runPython('print(2 +').error?.kind).toBe('SyntaxError');
    expect(gradeActivity(pa('py-13-b'), 'def contar_alertas(leituras, limite):\n    while True:\n        pass').ok).toBe(false);
  });
});

describe('Power BI simulado: decisão com filtro', () => {
  const ALT: Venda[] = [['Café', 'Sul', 50], ['Café', 'Norte', 300], ['Café', 'Leste', 10], ['Chá', 'Sul', 900], ['Chá', 'Norte', 100], ['Chá', 'Leste', 5]];
  const correct = (a: Activity) => (a.kind === 'dashboard' ? a.options.find((o) => o.correct)!.text : '');
  it('os números vêm dos dados: soma por região, filtro e denominador', () => {
    const all = totals(VENDAS), f = totals(VENDAS, 'Café');
    expect(all.by).toEqual({ Sul: 600, Norte: 800, Leste: 600 }); expect(all.total).toBe(2000); expect(all.leader).toBe('Norte');
    expect(f.by).toEqual({ Sul: 400, Norte: 100, Leste: 100 }); expect(f.total).toBe(600); expect(f.leader).toBe('Sul');
    expect(f.share('Sul')).toBeCloseTo(2 / 3);
    expect(totals([], 'Café').total).toBe(0); expect(totals([], 'Café').share('Sul')).toBe(0); // sem dados: sem divisão por zero
  });
  it('as respostas certas acompanham a mudança dos filtros e dos dados', () => {
    const a1 = decisionActivities(VENDAS, 'Café'), a2 = decisionActivities(VENDAS, 'Chá'), a3 = decisionActivities(ALT, 'Café');
    expect(correct(a1[1])).toContain('Sul, com 66,7%'); expect(correct(a1[1])).toContain('R$ 600');
    expect(correct(a2[1])).toContain('Norte'); expect(correct(a2[1])).toContain('R$ 800'.replace('800', '800'));
    expect(correct(a3[0])).toContain('Sul'); expect(correct(a3[1])).toContain('Norte'); // com ALT, o líder total é Sul e o do Café é Norte
    for (const set of [a1, a2, a3]) for (const a of set) if (a.kind === 'dashboard' || a.kind === 'choice') { expect(a.options.filter((o) => o.correct)).toHaveLength(1); expect(new Set(a.options.map((o) => o.text)).size).toBe(a.options.length); }
  });
  it('a alternativa tentadora (denominador sem filtro) é explicada, e a conclusão generalizada é recusada', () => {
    const [, b, , d] = decisionActivities(VENDAS, 'Café');
    const stale = (b as Extract<Activity, { kind: 'dashboard' }>).options.findIndex((o) => /de R\$ 2\.000/.test(o.text));
    const g = gradeActivity(b, stale); expect(g.ok).toBe(false); expect(g.message).toMatch(/SEM filtro|sem filtro/);
    const gen = (d as Extract<Activity, { kind: 'dashboard' }>).options.findIndex((o) => /mais forte da empresa/.test(o.text));
    expect(gradeActivity(d, gen).ok).toBe(false);
  });
  it('mostra tabela antes e depois e rotula a simulação', () => {
    const [a, b] = decisionActivities(VENDAS) as Extract<Activity, { kind: 'dashboard' }>[];
    expect(a.table![0].rows).toHaveLength(9); expect(b.table![0].rows).toHaveLength(3); expect(b.table![0].name).toMatch(/filtro/i);
    expect(a.chart!.data.reduce((s, x) => s + x[1], 0)).toBe(2000);
  });
});
