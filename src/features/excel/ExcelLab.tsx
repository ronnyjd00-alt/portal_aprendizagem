
import { useMemo, useRef, useState } from 'react';
import { colName, evaluateCell, shiftFormula, type Sheet } from './engine';
import { MISSIONS, applyFormula, checkFormula, show, type Check } from './missions';
import { MISSIONS2 } from './missions2';
import { MISSIONS3 } from './missions3';
import { levelFor, loadProgress, record, saveProgress, type Level } from './progress';
import './excel.css';

const LABEL: Record<Level, string> = { assistida: 'com apoio', independente: 'sozinho', transferencia: 'sozinho em outro assunto' };

/** Mundo 2 abre depois da missão 3 do Mundo 1 (SE). Troque aqui para mudar a regra. */
export const WORLD2_REQUIRES = 'x3-se';
export const WORLDS = [
  { id: 1, name: 'Mundo 1 · Fórmulas básicas', missions: MISSIONS },
  { id: 2, name: 'Mundo 2 · Contar, somar e buscar', missions: MISSIONS2 },
  { id: 3, name: 'Mundo 3 · Contas do dia a dia', missions: MISSIONS3 },
] as const;

/** Laboratório de Excel (Mundos 1 a 3). Independente de rota: o Codex monta <ExcelLab /> onde quiser. */
export function ExcelLab({ onComplete, target }: { target?: string | null; onComplete?: (missionId: string, level: Level) => void }) {
  const [progress, setProgress] = useState(() => loadProgress());
  const world2Open = !!progress[WORLD2_REQUIRES];
  const openIds: number[] = world2Open ? [1, 2, 3] : [1];


  const selected = WORLDS.find(w => openIds.includes(w.id) && w.missions.some((m,i) =>
    m.id === target && (!i || !!progress[w.missions[i-1].id])));
  const firstOpen = (w: (typeof WORLDS)[number]) => Math.max(0, w.missions.findIndex((x) => !progress[x.id]));
  const [worldId, setWorldId] = useState<1 | 2 | 3>(() => selected?.id ?? (WORLDS[0].missions.every((x) => progress[x.id]) && loadProgress()[WORLD2_REQUIRES] ? 2 : 1));
  const world = WORLDS[worldId - 1];
  const [idxs, setIdxs] = useState<number[]>(() => WORLDS.map(w => w === selected ? w.missions.findIndex(m => m.id === target) : firstOpen(w)));
  const idx = idxs[worldId - 1];
  const setIdx = (f: (i: number) => number) => setIdxs((p) => p.map((v, k) => (k === worldId - 1 ? f(v) : v)));
  const m = world.missions[idx];
  const doneIn = (w: (typeof WORLDS)[number]) => w.missions.filter((x) => progress[x.id]).length;
  const unlocked = (i: number) => i === 0 || !!progress[world.missions[i - 1].id];
  return <main className="xl">
    <h1>Excel</h1>
    <div className="xl-worlds" role="tablist" aria-label="Mundos">{WORLDS.map((w) => {
      const open = openIds.includes(w.id);
      return <button key={w.id} role="tab" aria-selected={w.id === worldId} disabled={!open} onClick={() => setWorldId(w.id)}>
        {w.name}<small> · {doneIn(w)}/{w.missions.length}{open ? '' : ' · conclua a missão 3 do Mundo 1 para abrir'}</small></button>;
    })}</div>
    <p className="xl-count" aria-live="polite">Progresso: {doneIn(world)} de {world.missions.length} missões do {world.name.split(' · ')[0]}.</p>
    <nav aria-label="Missões">{world.missions.map((x, i) => <button key={x.id} disabled={!unlocked(i)} aria-current={i === idx ? 'step' : undefined} onClick={() => setIdx(() => i)}>
      {i + 1}. {x.title}{progress[x.id] ? ` ✓ ${LABEL[progress[x.id]]}` : unlocked(i) ? '' : ' 🔒 termine a anterior'}</button>)}</nav>
    <Task key={m.id} m={m} done={progress[m.id]} last={idx === world.missions.length - 1} worldName={world.name.split(' · ')[0]}
      onPass={(l) => { const p = record(progress, m.id, l); setProgress(p); saveProgress(p); onComplete?.(m.id, l); }}
      next={() => setIdx((i) => Math.min(i + 1, world.missions.length - 1))} />
    <details><summary>O que este laboratório aceita</summary>
      <p>Mundo 1: SOMA (SUM), MÉDIA (AVERAGE) e SE (IF). Mundo 2: CONT.SE (COUNTIF), SOMASE (SUMIF), SOMASES (SUMIFS), PROCV (VLOOKUP) e SEERRO (IFERROR). Mundo 3: porcentagem, parênteses, divisão por zero e SE em contas. Operadores: + − × ÷ % &amp;, e comparações = &lt;&gt; &lt; &gt; &lt;= &gt;=. Referências A1, $A$1 e intervalos A1:B5; texto entre aspas. Critérios aceitam operadores (&quot;&gt;=100&quot;) e coringas ? e *.</p>
      <p>Em português o separador é “;” e a vírgula é decimal (<code>=SE(A1&gt;=1,5;"s";"n")</code>). Em inglês o separador é “,” e o decimal é “.”. Se a fórmula tiver “;”, valem as regras em português. Os nomes das funções aceitam os dois idiomas.</p>
      <p>Fora deste laboratório: outras funções, matrizes, formatação de célula e datas. O PROCV aproximado supõe a primeira coluna em ordem crescente. Isto não substitui o Excel.</p></details>
  </main>;
}

export function ExcelMissionTask(props: Parameters<typeof Task>[0]) { return <Task {...props} />; }

function Task({ m, done, last, worldName, onPass, next }: { m: (typeof MISSIONS)[number]; done?: Level; last: boolean; worldName: string; onPass: (l: Level) => void; next: () => void }) {
  const [formula, setFormula] = useState('');
  const [res, setRes] = useState<Check | null>(null);
  const [fails, setFails] = useState(0);
  const [hints, setHints] = useState(0);
  const [passed, setPassed] = useState(!!done);
  const busy = useRef(false);
  const feedback = useRef<HTMLParagraphElement>(null);
  const preview = useMemo(() => {
    const t = formula.trim();
    return t.startsWith('=') ? applyFormula(m, m.sheet, t) : { sheet: m.sheet, cells: [] as string[] };
  }, [formula, m]);
  function verify() {
    if (busy.current || passed || !formula.trim()) return;
    busy.current = true;
    const r = checkFormula(m, formula);
    setRes(r);
    if (r.ok) { setPassed(true); onPass(levelFor(fails, hints, m.transfer)); } else setFails((n) => n + 1);
    busy.current = false;
    queueMicrotask(() => feedback.current?.focus());
  }
  const rows = Math.max(...Object.keys(m.sheet).map((k) => Number(k.replace(/\D/g, ''))));
  const cols = Math.max(...Object.keys(m.sheet).map((k) => k.replace(/\d/g, '').split('').reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0)));
  const target = preview.cells.length ? preview.cells : [m.target];
  return <section>
    <h2>{m.title}</h2><p>{m.goal}</p>
    {m.sources && <p className="xl-src">Documentação oficial: {m.sources.map((u, i) => <span key={u}>{i ? ' · ' : ''}<a href={u} target="_blank" rel="noreferrer noopener">Microsoft</a></span>)}</p>}
    <div className="xl-scroll"><table className="xl-grid" aria-label="Planilha"><thead><tr><th />{Array.from({ length: cols }, (_, c) => <th key={c}>{colName(c + 1)}</th>)}</tr></thead>
      <tbody>{Array.from({ length: rows }, (_, r) => <tr key={r}><th>{r + 1}</th>{Array.from({ length: cols }, (_, c) => {
        const ref = colName(c + 1) + (r + 1), isT = target.includes(ref) || ref === m.target;
        const out = evaluateCell(preview.sheet as Sheet, ref);
        return <td key={ref} className={isT ? 'xl-target' : ''}>{out.ok ? show(out.value) : out.code}</td>;
      })}</tr>)}</tbody></table></div>
    {m.broken && !passed && <BrokenPanel m={m} />}
    <label>Fórmula em {m.target}{m.fill ? ` (copiada até ${m.target[0]}${Number(m.target.slice(1)) + m.fill})` : ''}
      <input value={formula} disabled={passed} spellCheck={false} autoCapitalize="off" autoCorrect="off" inputMode="text" placeholder="=…" onChange={(e) => setFormula(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && verify()} /></label>
    <div className="xl-actions">
      {!passed && <button className="xl-primary" disabled={!formula.trim()} onClick={verify}>Verificar</button>}
      {!passed && hints < m.hints.length && <button onClick={() => setHints((h) => h + 1)}>Pedir dica</button>}
    </div>
    {m.hints.slice(0, hints).map((h) => <p key={h} className="xl-hint">{h}</p>)}
    {!passed && fails >= 2 && m.example && <p className="xl-hint">Exemplo resolvido, em outros dados: {m.example}</p>}
    {!passed && fails >= 2 && !m.example && <p className="xl-hint">Revise as missões anteriores: a resposta usa o que você já praticou. Dá para voltar a elas pelo menu.</p>}
    <p role="status" aria-live="polite" tabIndex={-1} ref={feedback} className={res ? (res.ok ? 'xl-ok' : 'xl-bad') : ''}>{res?.message ?? ''}</p>
    {passed && m.decision && <Decision d={m.decision} />}
    {passed && <button className="xl-primary" onClick={next}>{last ? `Fim do ${worldName} ✓` : 'Próxima missão →'}</button>}
  </section>;
}

/** Mostra o efeito da fórmula com defeito, já copiada nas linhas alvo (valores calculados pelo motor). */
function BrokenPanel({ m }: { m: (typeof MISSIONS)[number] }) {
  const r = useMemo(() => applyFormula(m, m.sheet, m.broken!), [m]);
  return <div className="xl-broken" role="group" aria-label="Fórmula atual">
    <p><strong>Fórmula atual</strong> em {m.target}, copiada para baixo: <code>{m.broken}</code></p>
    <ul>{r.cells.map((c, i) => { const out = evaluateCell(r.sheet as Sheet, c); return <li key={c}>{c}: <code>{shiftFormula(m.broken!, i, 0)}</code> → {out.ok ? show(out.value) : out.code}</li>; })}</ul>
  </div>;
}

function Decision({ d }: { d: NonNullable<(typeof MISSIONS)[number]['decision']> }) {
  const [pick, setPick] = useState<number | null>(null);
  return <fieldset className="xl-decision"><legend>{d.question}</legend>
    {d.options.map((o, i) => <label key={i}><input type="radio" name="xl-decision" checked={pick === i} onChange={() => setPick(i)} /> {o.text}</label>)}
    <p role="status" aria-live="polite" className={pick === null ? '' : d.options[pick].correct ? 'xl-ok' : 'xl-bad'}>{pick === null ? '' : d.options[pick].why}</p>
  </fieldset>;
}
