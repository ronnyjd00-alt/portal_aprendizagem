import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadSql } from '../../engine/sql';
import { runQuery } from '../../engine/sqlCore';
import { gradeActivity, gradeDialogueChoice, gradeProduce, gradeSql, guardSql, sqlSetup, type Answer, type Grade } from './grade';
import { runPython, type TraceRow } from './pyinterp';
import { findPhase, buildCatalog, reviewSuggestions } from './catalog';
import { completePhase, loadState, masteryOf, recordAnswer, saveState, type LearnState } from './store';
import type { Activity, DNode, Table } from './types';
import './learn.css';

const LEVEL_TEXT = { completed: 'concluída', assisted: 'concluída com apoio', independent: 'concluída sozinho', transfer: 'concluída sozinho em outro assunto' } as const;

function Tables({ tables }: { tables?: Table[] }) {
  if (!tables?.length) return null;
  return <div className="ln-tables">{tables.map((t, i) => <div className="ln-scroll" key={i}><table><caption>{t.name}</caption><thead><tr>{t.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
    <tbody>{t.rows.map((r, k) => <tr key={k}>{r.map((v, j) => <td key={j}>{v === null ? <i>NULL</i> : String(v)}</td>)}</tr>)}</tbody></table></div>)}</div>;
}
const sqlTables = (a: Extract<Activity, { kind: 'sql' }>): Table[] => {
  const cols: Record<string, string[]> = {};
  for (const m of a.schema.matchAll(/CREATE TABLE (\w+)\s*\(([^)]*)\)/gi)) cols[m[1]] = m[2].split(',').map((c) => c.trim().split(/\s+/)[0]);
  return Object.entries(a.bases.main).map(([name, rows]) => ({ name, columns: cols[name] ?? [], rows }));
};

/** Passo a passo de uma execução real do simulador: variáveis ao fim de cada volta do laço. */
function TraceTable({ rows }: { rows: TraceRow[] }) {
  const shown = rows.slice(0, 12);
  const names = [...new Set(shown.flatMap((r) => Object.keys(r.vars)))].slice(0, 6);
  return <div className="ln-scroll"><table><caption>Passo a passo (execução real no simulador, caso de teste 1){rows.length > shown.length ? `: primeiras ${shown.length} de ${rows.length} voltas` : ''}</caption>
    <thead><tr><th scope="col">Volta</th>{names.map((n) => <th key={n} scope="col">{n}</th>)}</tr></thead>
    <tbody>{shown.map((r, i) => <tr key={i}><td>{r.iteration}</td>{names.map((n) => <td key={n}>{r.vars[n] ?? ''}</td>)}</tr>)}</tbody></table></div>;
}

/** Conversa ramificada: cada escolha certa leva à próxima fala e muda a "ficha" da tarefa. Erros explicam o que o interlocutor entendeu. */
function DialogueView({ a, onStep, onDone }: { a: Extract<Activity, { kind: 'dialogue' }>; onStep: (ok: boolean) => void; onDone: () => void }) {
  const byId = useMemo(() => new Map(a.nodes.map((n) => [n.id, n])), [a]);
  const [id, setId] = useState(a.start);
  const [task, setTask] = useState(a.task);
  const [log, setLog] = useState<{ say?: string; me: string }[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [text, setText] = useState('');
  const [end, setEnd] = useState(false);
  const n: DNode | undefined = byId.get(id);
  if (!n) return <p role="alert">Conversa inválida.</p>;
  const advance = (next: string | undefined, effect: Record<string, string> | undefined, me: string) => {
    setLog((l) => [...l, { say: n.say, me }]); if (effect) setTask((t) => ({ ...t, ...effect })); setText('');
    if (next) setId(next); else { setEnd(true); onDone(); }
  };
  return <div className="ln-dialog">
    <dl className="ln-task" aria-label="Dados da tarefa">{Object.entries(task).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <ol className="ln-log" aria-label="Conversa até agora">{log.map((l, i) => <li key={i}>{l.say && <p lang={a.lang}>{l.say}</p>}<p lang={a.lang}><b>Você:</b> {l.me}</p></li>)}</ol>
    {end ? <p role="status" className="ln-ok">Conversa concluída.</p> : <>
      {n.say && <blockquote lang={a.lang}>{n.say}</blockquote>}
      <p className="ln-prompt">{n.ask}</p>
      {n.choices && <ul className="ln-choices">{n.choices.map((c, i) => <li key={i}><button lang={a.lang} onClick={() => { const g = gradeDialogueChoice(n, i); onStep(g.ok); setMsg({ ok: g.ok, text: g.message }); if (g.ok) advance(g.next, g.effect, c.text); }}>{c.text}</button></li>)}</ul>}
      {n.write && <div><textarea lang={a.lang} aria-label="Sua resposta" rows={2} value={text} spellCheck={false} onChange={(e) => setText(e.target.value)} />
        <button className="ln-primary" onClick={() => { const g = gradeProduce(n.write!, text, a.concept); onStep(g.ok); setMsg({ ok: g.ok, text: g.message }); if (g.ok) advance(n.next, n.effect, text); }}>Enviar</button></div>}
    </>}
    <p role="status" aria-live="polite" className={msg ? (msg.ok ? 'ln-ok' : 'ln-bad') : ''}>{msg?.text ?? ''}</p>
  </div>;
}

/** Reproduz a ordem das peças embaralhada de forma estável (sem aleatoriedade, para o teste e a leitura de tela). */
export const shuffled = (p: string[]) => p.length < 2 ? p : [...p.slice(1), p[0]].reverse();

const initAns = (a?: Activity): Answer => (a?.kind === 'order' ? [] : a?.kind === 'match' ? {} : a?.kind === 'choice' || a?.kind === 'dashboard' ? -1 : '');

export function LearnPlayer({ phaseId, onExit, onDone }: { phaseId: string; onExit?: () => void; onDone?: (level: string) => void }) {
  const found = useMemo(() => findPhase(phaseId), [phaseId]);
  const [st, setSt] = useState<LearnState>(() => loadState());
  const [i, setI] = useState(0);
  const [fails, setFails] = useState(0), [hintsUsed, setHintsUsed] = useState(0), [shown, setShown] = useState(0);
  const [stumbles, setStumbles] = useState(0);
  const hintsTotal = useRef(0), revealsTotal = useRef(0);
  const [ans, setAns] = useState<Answer>(() => initAns(found?.phase.activities[0])), [fb, setFb] = useState<Grade | null>(null), [passed, setPassed] = useState(false), [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false), [out, setOut] = useState<string>(''), [trace, setTrace] = useState<TraceRow[]>([]);
  const [run, setRun] = useState<{ concept: string; ok: boolean }[]>([]);
  const [finished, setFinished] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const lastWrong = useRef<string>('');
  const fbRef = useRef<HTMLParagraphElement>(null);
  const stRef = useRef(st); stRef.current = st;
  const lock = useRef(false);
  const runId = useRef(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
  const firstTry = useRef<Record<string, boolean>>({});
  const dlgFails = useRef(0);
  if (!found) return <main className="ln"><p role="alert">Fase não encontrada: {phaseId}.</p><Link to="/trilhas">Voltar às trilhas</Link></main>;
  const { track, phase } = found;
  if (phase.inDevelopment || !phase.activities.length) return <main className="ln"><h1>{phase.title}</h1><p>Esta fase está em desenvolvimento e ainda não pode ser jogada.</p><Link to="/trilhas">Voltar às trilhas</Link></main>;
  const a = phase.activities[i];
  const weak = [...new Set(phase.activities.map((x) => x.concept))].filter((c) => (st.concepts[c]?.bad ?? 0) > (st.concepts[c]?.ok ?? 0));
  const key = JSON.stringify(ans);

  function persist(next: LearnState) { setSt(next); if (!saveState(next)) setSaveFailed(true); }
  async function verify() {
    if (busy || passed || lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      let g: Grade;
      if (a.kind === 'sql') {
        try { g = gradeSql(await loadSql(), a, String(ans)); } catch { setFb({ ok: false, concept: a.concept, message: 'Não consegui carregar o motor de SQL agora. Isso não conta como erro seu: tente de novo.' }); return; }
      } else if (a.kind === 'excel') { return; } else g = gradeActivity(a, ans);
      const empty = (typeof ans === 'string' && !ans.trim()) || (Array.isArray(ans) && !ans.length) || ans === -1;
      if (empty) { setFb(g); return; }
      if (!g.ok && lastWrong.current === key) { setFb({ ...g, message: 'Essa mesma resposta já foi tentada. ' + g.message }); return; }
      const hinted = hintsUsed > 0 || revealed || fails > 0;
      persist(recordAnswer(st, a.concept, g.ok, hinted, new Date()));
      setRun((r) => [...r, { concept: a.concept, ok: g.ok }]);
      setFb(g);
      if (g.ok) { firstTry.current[a.id] = fails === 0 && hintsUsed === 0 && !revealed; setPassed(true); }
      else { lastWrong.current = key; setFails((f) => f + 1); setStumbles((s) => s + 1); }
    } finally { lock.current = false; setBusy(false); queueMicrotask(() => fbRef.current?.focus()); }
  }
  function next() {
    if (i + 1 < phase.activities.length) { setI(i + 1); setAns(initAns(phase.activities[i + 1])); setFb(null); setPassed(false); setRevealed(false); setFails(0); setHintsUsed(0); setShown(0); setOut(''); setTrace([]); lastWrong.current = ''; return; }
    const total = hintsTotal.current + revealsTotal.current;
    const nextSt = completePhase(st, phase.id, { stumbles, hints: total, assessment: phase.assessment, runId: runId.current, recoverable: !!phase.recovery?.length }, new Date());
    persist(nextSt);
    const lvl = nextSt.phases[phase.id].level; setFinished(lvl); onDone?.(lvl);
  }
  const askHint = () => { if (shown < (a.hints?.length ?? 0)) { setShown(shown + 1); setHintsUsed((h) => h + 1); hintsTotal.current += 1; } };
  const reveal = () => { setRevealed(true); revealsTotal.current += 1; };

  if (finished) {
    const ft = firstTry.current;
    const summary = phase.activities.filter((x) => ft[x.id] && x.skill).map((x) => x.skill!);
    const toReview = phase.activities.filter((x) => ft[x.id] === false && x.review).map((x) => x.review!);
    const optionalReview = reviewSuggestions(st, new Date(), 2, phase.activities.map((x) => x.concept));
    const wrongConcepts = [...new Set(run.filter((r) => !r.ok).map((r) => r.concept))];
    const nextPhase = buildCatalog(st).find((t) => t.id === track.id)?.worlds.flatMap((w) => w.phases).find((p) => p.status === 'current');
    return <main className="ln"><h1>{phase.title}</h1>
      <p role="status" className="ln-ok">Fase {LEVEL_TEXT[finished as keyof typeof LEVEL_TEXT]}.</p>
      {phase.assessment && <section aria-label="Relatório da avaliação"><h2>Relatório</h2>
        {wrongConcepts.length ? <><p>Vale revisar:</p><ul>{wrongConcepts.map((c) => <li key={c}>{c.split('.').pop()}</li>)}</ul></> : <p>Nenhum ponto de revisão: você acertou tudo de primeira, sem dicas.</p>}
        <p className="ln-note">Chutes não promovem: erros e dicas mantêm o nível "com apoio" até você repetir sozinho.</p></section>}
      {summary.length > 0 && <section aria-label="O que você demonstrou"><h2>O que você demonstrou</h2><ul>{summary.map((t) => <li key={t}>{t}</li>)}</ul></section>}
      {toReview.length > 0 && <section aria-label="Ainda vale revisar"><h2>Ainda vale revisar</h2><ul>{toReview.map((t) => <li key={t}>{t}</li>)}</ul></section>}
      {finished === 'assisted' && phase.recovery?.length ? <p className="ln-note">Para subir de "com apoio" para "sozinho", faça a fase de variante: {phase.recovery.map((r) => <Link key={r} to={`/aprender/${r}`}>{findPhase(r)?.phase.title ?? r}</Link>)}. Refazer o mesmo enunciado não muda o nível.</p> : null}
      {optionalReview.length > 0 && <section aria-label="Revisão opcional"><h2>Revisão opcional</h2><ul>{optionalReview.map((r) => <li key={r.concept}><Link to={r.open}>{r.title}</Link> <small>({r.concept.split('.').pop()})</small></li>)}</ul><p className="ln-note">Nada fica bloqueado: você pode seguir sem revisar.</p></section>}
      {!phase.assessment && wrongConcepts.length > 0 && <p>Pontos para revisar depois (sem bloquear): {wrongConcepts.map((c) => c.split('.').pop()).join(', ')}.</p>}
      {saveFailed && <p role="alert" className="ln-bad">Não consegui salvar o progresso neste navegador (armazenamento indisponível). Ele vale só até fechar a página.</p>}
      <div className="ln-actions">{nextPhase && nextPhase.open.startsWith('/aprender') && <Link className="ln-primary" to={nextPhase.open}>Próxima fase: {nextPhase.title}</Link>}<Link to="/trilhas">Voltar às trilhas</Link></div></main>;
  }

  return <main className="ln">
    <p><button onClick={onExit}>← Sair da fase</button></p>
    <h1>{phase.title}</h1><p className="ln-goal">{phase.goal} <small>(≈ {phase.minutes} min, estimativa)</small></p>
    {track.engine.simulated && <p className="ln-sim" role="note"><strong>Simulação.</strong> {track.engine.note}</p>}
    {weak.length > 0 && <p className="ln-note" role="note">Você errou {weak.map((c) => c.split('.').pop()).join(', ')} antes. Vale reler a explicação, mas nada fica bloqueado.</p>}
    {i === 0 && fails === 0 && masteryOf(st, [...new Set(phase.activities.map((x) => x.concept))]) === 'mastered' && phase.activities.length > 1 && <p className="ln-note" role="note">Você já acertou isto sozinho mais de uma vez. <button onClick={() => { setI(phase.activities.length - 1); setAns(initAns(phase.activities[phase.activities.length - 1])); }}>Ir direto à última atividade</button> (a fase só conclui ao acertá-la; nada é promovido sem resposta).</p>}
    <details open={i === 0}><summary>Explicação</summary>{phase.lesson.map((p, k) => <p key={k}>{p}</p>)}</details>
    <p className="ln-count" aria-live="polite">Atividade {i + 1} de {phase.activities.length}</p>
    <section aria-label="Atividade">
      <p className="ln-prompt">{a.prompt}</p>
      <Tables tables={a.kind === 'sql' ? sqlTables(a) : 'table' in a ? a.table : undefined} />
      {a.kind === 'dashboard' && a.chart && <figure className="ln-chart"><figcaption>{a.chart.title}</figcaption><ul>{a.chart.data.map(([k, v]) => <li key={k}><span>{k}</span> <meter min={0} max={Math.max(...a.chart!.data.map((d) => d[1]))} value={v} /> <b>{v}</b></li>)}</ul></figure>}
      {(a.kind === 'choice') && a.code && <pre>{a.code}</pre>}
      {(a.kind === 'choice' || a.kind === 'dashboard') && <fieldset disabled={passed}><legend className="ln-sr">Alternativas</legend>{a.options.map((o, k) => <label key={k} className="ln-opt"><input type="radio" name={a.id} checked={ans === k} onChange={() => setAns(k)} /> {o.text}</label>)}</fieldset>}
      {a.kind === 'order' && <div><p>Toque nas peças na ordem certa:</p><div className="ln-pieces">{shuffled(a.pieces).map((p) => { const used = (ans as string[]).includes?.(p) && Array.isArray(ans); return <button key={p} disabled={passed || used} onClick={() => setAns([...(Array.isArray(ans) ? ans : []), p])}>{p}</button>; })}</div>
        <p aria-live="polite">Sua ordem: {Array.isArray(ans) && ans.length ? ans.join(' ') : '(vazia)'}</p><button disabled={passed} onClick={() => setAns([])}>Limpar</button></div>}
      {a.kind === 'match' && <div>{a.pairs.map(([l]) => <label key={l} className="ln-row">{l}<select disabled={passed} value={(typeof ans === 'object' && !Array.isArray(ans) ? (ans as Record<string, string>)[l] : '') ?? ''} onChange={(e) => setAns({ ...(typeof ans === 'object' && !Array.isArray(ans) ? ans : {}), [l]: e.target.value })}><option value="">escolha…</option>{[...a.pairs.map((p) => p[1])].sort().map((r) => <option key={r} value={r}>{r}</option>)}</select></label>)}</div>}
      {a.kind === 'fill' && <input aria-label="Sua resposta" disabled={passed} value={String(ans)} autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={(e) => setAns(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && verify()} />}
      {a.kind === 'predict' && <><pre>{a.code}</pre><textarea aria-label="Saída prevista" rows={3} disabled={passed} value={String(ans)} spellCheck={false} onChange={(e) => setAns(e.target.value)} /></>}
      {a.kind === 'py' && <><textarea aria-label="Seu código Python" rows={8} disabled={passed} value={String(ans) || a.starter || ''} spellCheck={false} onChange={(e) => setAns(e.target.value)} />
        <button disabled={passed} onClick={() => { const code = String(ans) || a.starter || ''; const r = runPython(a.cases[0].setup + '\n' + code + '\n' + (a.cases[0].tail ?? ''), { trace: true }); setTrace(r.trace ?? []); setOut(r.ok ? r.output || '(sem saída)' : `${r.error!.kind}${r.error!.line ? ` na linha ${r.error!.line}` : ''}: ${r.error!.message}`); }}>Rodar no simulador</button>{out && <pre aria-label="Saída">{out}</pre>}{trace.length > 0 && <TraceTable rows={trace} />}</>}
      {a.kind === 'sql' && <><textarea aria-label="Sua consulta SQL" rows={6} disabled={passed} value={String(ans)} spellCheck={false} autoCapitalize="off" onChange={(e) => setAns(e.target.value)} />
        <button disabled={passed || busy} onClick={async () => { try { const unsafe = guardSql(String(ans)); if (unsafe) { setOut(unsafe); return; } const r = runQuery(await loadSql(), sqlSetup(a.schema, a.bases.main), String(ans)); setOut(r.ok ? [r.result.columns.join(' | '), ...r.result.rows.map((x) => x.map((v) => v ?? 'NULL').join(' | '))].join('\n') : r.error); } catch { setOut('Não consegui carregar o motor de SQL. Tente de novo.'); } }}>Executar</button>{out && <pre aria-label="Resultado">{out}</pre>}</>}
      {a.kind === 'dialogue' && <DialogueView key={a.id} a={a} onStep={(ok) => { if (!ok) dlgFails.current += 1; persist(recordAnswer(stRef.current, a.concept, ok, hintsUsed > 0, new Date())); setRun((r) => [...r, { concept: a.concept, ok }]); if (!ok) setStumbles((x) => x + 1); }} onDone={() => { firstTry.current[a.id] = dlgFails.current === 0; dlgFails.current = 0; setPassed(true); setFb({ ok: true, concept: a.concept, message: 'Conversa concluída.' }); }} />}
      {a.kind === 'write' && <textarea lang={a.lang} aria-label="Sua resposta" rows={3} disabled={passed} value={String(ans)} spellCheck={false} onChange={(e) => setAns(e.target.value)} />}
      {a.kind === 'excel' && <p>Esta atividade é jogada no <Link to="/excel">laboratório de Excel</Link>.</p>}
      <div className="ln-actions">
        {!passed && a.kind !== 'excel' && a.kind !== 'dialogue' && <button className="ln-primary" disabled={busy} onClick={verify}>Verificar</button>}
        {!passed && a.kind !== 'excel' && a.kind !== 'dialogue' && (a.hints?.length ?? 0) > shown && <button onClick={askHint}>Pedir dica</button>}
        {!passed && fails >= 3 && !revealed && (a.kind === 'py' || a.kind === 'sql') && <button onClick={reveal}>Ver solução de referência</button>}
        {passed && <button className="ln-primary" onClick={next}>{i + 1 < phase.activities.length ? 'Continuar' : 'Concluir fase'}</button>}
        {!passed && revealed && <button onClick={() => { firstTry.current[a.id] = false; setPassed(true); setFb({ ok: true, concept: a.concept, message: 'Seguindo com apoio: esta atividade não conta como feita sozinho.' }); }}>Entendi, continuar</button>}
      </div>
      {a.hints?.slice(0, shown).map((h) => <p key={h} className="ln-hint">{h}</p>)}
      {revealed && <pre aria-label="Solução de referência">{a.kind === 'py' || a.kind === 'sql' ? a.solution : ''}</pre>}
      <p role="status" aria-live="polite" tabIndex={-1} ref={fbRef} className={fb ? (fb.ok ? 'ln-ok' : 'ln-bad') : ''}>{fb?.message ?? ''}</p>
      {fb && !fb.ok && fails >= 2 && a.why && <p className="ln-hint">{a.why}</p>}
    </section>
    {saveFailed && <p role="alert" className="ln-bad">Armazenamento indisponível: o progresso não será guardado.</p>}
  </main>;
}
