import { useMemo, useRef, useState } from 'react';
import { colName, evaluateCell, type Sheet } from './engine';
import { MISSIONS, applyFormula, checkFormula, show, type Check } from './missions';
import { levelFor, loadProgress, record, saveProgress, type Level } from './progress';
import './excel.css';

const LABEL: Record<Level, string> = { assistida: 'com apoio', independente: 'sozinho', transferencia: 'sozinho em outro assunto' };

/** Laboratório de Excel (Mundo 1). Independente de rota: o Codex monta <ExcelLab /> onde quiser. */
export function ExcelLab({ onComplete }: { onComplete?: (missionId: string, level: Level) => void }) {
  const [progress, setProgress] = useState(() => loadProgress());
  const first = MISSIONS.findIndex((m) => !progress[m.id]);
  const [idx, setIdx] = useState(first < 0 ? 0 : first);
  const m = MISSIONS[idx];
  const unlocked = (i: number) => i === 0 || !!progress[MISSIONS[i - 1].id];
  return <main className="xl">
    <h1>Excel · Mundo 1</h1>
    <nav aria-label="Missões">{MISSIONS.map((x, i) => <button key={x.id} disabled={!unlocked(i)} aria-current={i === idx ? 'step' : undefined} onClick={() => setIdx(i)}>
      {i + 1}. {x.title}{progress[x.id] ? ` ✓ ${LABEL[progress[x.id]]}` : ''}</button>)}</nav>
    <Task key={m.id} m={m} done={progress[m.id]} last={idx === MISSIONS.length - 1}
      onPass={(l) => { const p = record(progress, m.id, l); setProgress(p); saveProgress(p); onComplete?.(m.id, l); }}
      next={() => setIdx((i) => Math.min(i + 1, MISSIONS.length - 1))} />
    <details><summary>O que este laboratório aceita</summary>
      <p>Funções: SOMA (SUM), MÉDIA (AVERAGE) e SE (IF). Operadores: + − × ÷ %, e comparações = &lt;&gt; &lt; &gt; &lt;= &gt;=. Referências A1, $A$1 e intervalos A1:B5; texto entre aspas.</p>
      <p>Em português o separador é “;” e a vírgula é decimal (<code>=SE(A1&gt;=1,5;"s";"n")</code>). Em inglês o separador é “,” e o decimal é “.”. Se a fórmula tiver “;”, valem as regras em português. Os nomes das funções aceitam os dois idiomas.</p>
      <p>Fora deste laboratório: outras funções, matrizes, formatação de célula e datas. Isto não substitui o Excel.</p></details>
  </main>;
}

function Task({ m, done, last, onPass, next }: { m: (typeof MISSIONS)[number]; done?: Level; last: boolean; onPass: (l: Level) => void; next: () => void }) {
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
    <div className="xl-scroll"><table className="xl-grid" aria-label="Planilha"><thead><tr><th />{Array.from({ length: cols }, (_, c) => <th key={c}>{colName(c + 1)}</th>)}</tr></thead>
      <tbody>{Array.from({ length: rows }, (_, r) => <tr key={r}><th>{r + 1}</th>{Array.from({ length: cols }, (_, c) => {
        const ref = colName(c + 1) + (r + 1), isT = target.includes(ref) || ref === m.target;
        const out = evaluateCell(preview.sheet as Sheet, ref);
        return <td key={ref} className={isT ? 'xl-target' : ''}>{out.ok ? show(out.value) : out.code}</td>;
      })}</tr>)}</tbody></table></div>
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
    {passed && <button className="xl-primary" onClick={next}>{last ? 'Fim do Mundo 1 ✓' : 'Próxima missão →'}</button>}
  </section>;
}
