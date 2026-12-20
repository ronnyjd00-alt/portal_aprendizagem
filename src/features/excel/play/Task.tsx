import { useMemo, useRef, useState } from 'react';
import { evaluateCell, shiftFormula, type Sheet } from '../engine';
import { applyFormula, checkFormula, show, type Check, type Mission } from '../missions';
import { levelFor, type Level } from '../progress';
import { gridSize, type GridMarks } from './PlayGrid';
import { CopyBuilder, CriteriaBuilder, FreeBuilder, IfBuilder, RangeBuilder, type BuilderProps } from './Builders';
import { afterDecision, afterFormula, classifyRun, consequenceFor } from './compose';
import { Fox } from '../../../components/Fox';
import { PLAY, type PlayConfig } from './config';

type Decision = NonNullable<Mission['decision']>;

function Builder(p: BuilderProps & { kind: PlayConfig['kind'] }) {
  const { kind, ...rest } = p;
  return kind === 'range' ? <RangeBuilder {...rest} /> : kind === 'if' ? <IfBuilder {...rest} /> : kind === 'copy' ? <CopyBuilder {...rest} /> : kind === 'criteria' ? <CriteriaBuilder {...rest} /> : <FreeBuilder {...rest} />;
}

/** Células onde o resultado calculado difere do esperado (comparação feita com o motor, nunca com texto). */
function wrongCells(m: Mission, sheet: Sheet): Set<string> {
  const out = new Set<string>();
  const want = m.expected(m.sheet);
  const c = m.target.match(/^([A-Z]+)(\d+)$/)!;
  for (let i = 0; i <= m.fill; i++) {
    const ref = c[1] + (Number(c[2]) + i), r = evaluateCell(sheet, ref);
    if (!r.ok) { out.add(ref); continue; }
    const w = want[i], v = r.value;
    if (!(typeof v === 'number' && typeof w === 'number' ? Math.abs(v - w) < 1e-9 : v === w)) out.add(ref);
  }
  return out;
}
const targetCells = (m: Mission) => { const c = m.target.match(/^([A-Z]+)(\d+)$/)!; return new Set(Array.from({ length: m.fill + 1 }, (_, i) => c[1] + (Number(c[2]) + i))); };

export function Task({ m, done, last, worldName, onPass, next, variant }: { m: Mission; done?: Level; last: boolean; worldName: string; onPass: (l: Level) => void; next: () => void; variant?: string | null }) {
  const cfg = PLAY[m.id];
  /** Prévia P1A: opt-in por ?variante=p1a, só na x1-total. Sem ela, a tela de sempre. */
  const p1a = variant === 'p1a' && m.id === 'x1-total';
  const [guide, setGuide] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [lvl, setLvl] = useState<Level | undefined>(done);
  const kind = cfg?.kind ?? 'free';
  const [formula, setFormula] = useState('');
  const [ran, setRan] = useState('');
  const [res, setRes] = useState<Check | null>(null);
  const [fails, setFails] = useState(0);
  const [hints, setHints] = useState(0);
  const [exampleOpen, setExampleOpen] = useState(false);
  const [passed, setPassed] = useState(!!done);
  /** Fórmula certa, mas a decisão obrigatória ainda não foi tomada: nada foi registrado. */
  const [accepted, setAccepted] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [badPicks, setBadPicks] = useState(0);
  const sent = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const mustDecide = !!m.decision?.required && !done;

  const complete = (extraFails: number) => {
    if (sent.current) return;
    sent.current = true; setPassed(true); setAccepted(false);
    const l = levelFor(fails + extraFails, hints, m.transfer); setLvl(l);
    onPass(l);
  };
  function edit(f: string) {
    setFormula(f);
    if (f !== formula) { setRan(''); if (!accepted) setRes(null); }
    if (accepted) { setAccepted(false); setPick(null); setRes(null); }
  }
  function run(record: boolean) {
    if (passed || !formula.trim()) return;
    setRan(formula);
    if (!record) { setRes(null); return; }
    const r = checkFormula(m, formula);
    setRes(r);
    const step = afterFormula(mustDecide, r.ok);
    if (step === 'aguardar-decisao') { setAccepted(true); setPick(null); } else if (step === 'registrar') complete(0); else setFails((n) => n + 1);
    queueMicrotask(() => feedback.current?.focus());
  }
  function choose(i: number) {
    if (pick !== null && m.decision!.options[pick].correct) return;
    setPick(i);
    if (afterDecision(!!m.decision!.options[i].correct) === 'registrar') complete(badPicks); else setBadPicks((n) => n + 1);
  }
  function insert(t: string) {
    const el = input.current, at = el?.selectionStart ?? formula.length, f = formula.startsWith('=') ? formula : '=' + formula.replace(/^=?/, '');
    const cut = formula.startsWith('=') ? at : Math.min(f.length, at + 1);
    edit(f.slice(0, cut) + t + f.slice(cut));
  }

  const { rows, cols } = useMemo(() => gridSize(m.sheet), [m.sheet]);
  const live = useMemo(() => {
    const t = formula.trim();
    return t.startsWith('=') ? applyFormula(m, m.sheet, t) : null;
  }, [formula, m]);
  const shownRun = ran ? applyFormula(m, m.sheet, ran).sheet : null;
  const broken = m.broken && !passed && !ran ? applyFormula(m, m.sheet, m.broken).sheet : null;
  const shown: Sheet = (kind === 'free' ? live?.sheet : shownRun) ?? broken ?? m.sheet;
  const wrong = (kind === 'free' ? (live || broken) : shownRun || broken) && !passed ? wrongCells(m, shown) : new Set<string>();
  const marks: GridMarks = { target: targetCells(m), wrong: passed ? undefined : wrong };
  const clsRun = ran && shownRun ? classifyRun(shownRun, [...targetCells(m)], !!res?.ok) : null;
  const decisionOpen = (accepted && mustDecide) || (passed && m.decision && !mustDecide);

  const conseq = res && !res.ok && ran && shownRun ? consequenceFor(ran, m.sheet, m.target, evaluateCell(shownRun, m.target)) : undefined;
  /** Ajuda pedida e acerto: nunca vira domínio. A prova vem de um caso novo sem ajuda. */
  const prove = () => { if (lvl === 'assistida') { setLvl('independente'); onPass('independente'); } };
  const bp: BuilderProps = { layout: p1a ? 'p1a' : undefined, guide, consequence: conseq, cfg: cfg ?? { kind: 'free', rubi: '', question: '' }, mission: m, shown, base: m.sheet, cols, rows, formula, setFormula: edit, ran, res, marks, disabled: passed, check: () => run(true), preview: () => run(false), insert };

  return <section className={p1a ? 'xl-task xl-p1a-task' : 'xl-task'}>
    {p1a ? <><p className="xl-tagline"><span className="xl-tag2">{m.title}</span></p>
      <h2 className="xl-q">{cfg!.question} <span className="xl-goalshort">Feche em {m.target}.</span></h2>
      <div className="xl-rubi2"><Fox mood={guide ? 'point' : 'happy'} size={44} /><p>{cfg!.rubi}</p></div></>
    : <><h2>{m.title}</h2>
    {cfg && <p className="xl-rubi"><strong>Rubi:</strong> {cfg.rubi}</p>}
    <p className="xl-q">{cfg ? cfg.question : m.goal}</p></>}
    {cfg && !p1a && <details className="xl-goal"><summary>Enunciado completo</summary><p>{m.goal}</p></details>}
    <Builder kind={kind} {...bp} />
    {m.broken && !passed && <BrokenPanel m={m} />}
    {p1a ? <details className="xl-typed" open={!!formula && !passed ? undefined : undefined}><summary>Prefiro digitar a fórmula</summary><label>Fórmula em {m.target}{m.fill ? ` (copiada até ${m.target[0]}${Number(m.target.slice(1)) + m.fill})` : ''}
      <input ref={input} value={formula} disabled={passed} spellCheck={false} autoCapitalize="off" autoCorrect="off" inputMode="text" placeholder="=…" onChange={(e) => edit(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run(true)} /></label>
</details> : <>    <label>Fórmula em {m.target}{m.fill ? ` (copiada até ${m.target[0]}${Number(m.target.slice(1)) + m.fill})` : ''}
      <input ref={input} value={formula} disabled={passed} spellCheck={false} autoCapitalize="off" autoCorrect="off" inputMode="text" placeholder="=…" onChange={(e) => edit(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run(true)} /></label>
</>}
    {kind === 'free' && <div className="xl-actions">{!passed && <button className="xl-primary" disabled={!formula.trim()} onClick={() => run(true)}>Verificar</button>}</div>}
    {p1a ? !passed && <div className="xl-helpbox"><button type="button" className="xl-link" aria-expanded={helpOpen} onClick={() => setHelpOpen((v) => !v)}>{helpOpen ? 'Fechar ajuda' : 'Preciso de ajuda'}</button>
      {helpOpen && <p className="xl-hint"><strong>Enunciado:</strong> {m.goal}</p>}
      {helpOpen && <div className="xl-actions" role="group" aria-label="Ajuda">
        <button type="button" disabled={hints >= 1} onClick={() => setHints((h) => Math.max(h, 1))}>Pista</button>
        <button type="button" disabled={exampleOpen} onClick={() => { setExampleOpen(true); setHints((h) => Math.max(h, 1) + 0); }}>Rever explicação</button>
        <button type="button" aria-pressed={guide} onClick={() => { setGuide((g) => !g); setHints((h) => Math.max(h, 2)); }}>{guide ? 'Desligar guia' : 'Resolução guiada'}</button></div>}</div>
    : <div className="xl-actions">
      {!passed && hints < m.hints.length && <button type="button" onClick={() => setHints((h) => h + 1)}>Pedir dica</button>}
      {!passed && fails >= 2 && m.example && !exampleOpen && <button type="button" onClick={() => { setExampleOpen(true); setHints((h) => h + 1); }}>Ver exemplo resolvido (com ajuda)</button>}
    </div>}
    {m.hints.slice(0, hints).map((h) => <p key={h} className="xl-hint">{h}</p>)}
    {!passed && exampleOpen && m.example && <p className="xl-hint"><strong>Com ajuda:</strong> exemplo em outros dados. {m.example}</p>}
    {!passed && fails >= 2 && !m.example && <p className="xl-hint">Revise as missões anteriores: a resposta usa o que você já praticou. Dá para voltar a elas pelo menu.</p>}
    <p role="status" aria-live="polite" tabIndex={-1} ref={feedback} className={res ? (res.ok ? 'xl-ok' : 'xl-bad') : ''}>
      {res ? (res.ok ? (accepted ? 'A fórmula está certa. Falta uma decisão (abaixo).' : guide ? `Fechado com a resolução guiada: ${m.target} calculado. Isto não conta como domínio. Tente o caso novo sozinho.` : res.message) : `${clsRun === 'invalida' ? 'Fórmula inválida. ' : clsRun === 'outra-pergunta' ? 'A fórmula calcula, mas responde outra pergunta. ' : ''}${res.message}`) : ''}</p>
    {m.broken && !passed && !res?.ok && <p className="xl-sel">O quadro mostra a fórmula atual copiada para baixo; as células marcadas com ✗ estão diferentes do esperado. Edite a fórmula acima para corrigir.</p>}
    {decisionOpen && <DecisionBox d={m.decision!} required={mustDecide} pick={pick} onPick={choose} />}
    {passed && <div className="xl-done"><p className="xl-ok">Habilidade: {m.concept}.</p>
      {cfg?.variant && <Variant m={m} cfg={cfg} layout={p1a ? 'p1a' : undefined} onProve={prove} />}
      <button className="xl-primary" onClick={next}>{last ? `Fim do ${worldName} ✓` : 'Próxima missão →'}</button></div>}
  </section>;
}

function DecisionBox({ d, required, pick, onPick }: { d: Decision; required: boolean; pick: number | null; onPick: (i: number) => void }) {
  const right = pick !== null && !!d.options[pick].correct;
  return <fieldset className="xl-decision"><legend>{required ? 'Decisão (necessária para concluir): ' : 'Reflexão opcional: '}{d.question}</legend>
    {d.options.map((o, i) => <label key={i}><input type="radio" name="xl-decision" checked={pick === i} disabled={right && pick !== i} onChange={() => onPick(i)} /> {o.text}</label>)}
    <p role="status" aria-live="polite" className={pick === null ? '' : right ? 'xl-ok' : 'xl-bad'}>{pick === null ? '' : d.options[pick].why}{pick !== null && !right && required ? ' Escolha de novo: a fórmula continua válida.' : ''}</p>
  </fieldset>;
}

/** Aplicação em outro contexto (outra coluna, base independente). Opcional e sem efeito no progresso. */
function Variant({ m, cfg, layout, onProve }: { m: Mission; cfg: PlayConfig; layout?: 'p1a'; onProve: () => void }) {
  const [vFails, setVFails] = useState(0);
  const v = cfg.variant!;
  const [open, setOpen] = useState(false);
  const [formula, setFormula] = useState('');
  const [ran, setRan] = useState('');
  const [res, setRes] = useState<Check | null>(null);
  const vm: Mission = useMemo(() => ({ ...m, sheet: v.sheet, hidden: [], target: v.target, fill: 0, expected: () => [v.expected], diagnose: undefined, broken: undefined, decision: undefined }), [m, v]);
  const { rows, cols } = gridSize(v.sheet);
  const shown = ran ? applyFormula(vm, v.sheet, ran).sheet : v.sheet;
  if (!open) return <p><button type="button" onClick={() => setOpen(true)}>{v.label}: testar em outro caso (opcional)</button></p>;
  const check = () => { if (!formula.trim() || res?.ok) return; setRan(formula); const r = checkFormula(vm, formula); setRes(r); if (r.ok) { if (vFails === 0) onProve(); } else setVFails((n) => n + 1); };
  const bp: BuilderProps = { layout, cfg: { ...cfg, predict: undefined }, mission: vm, shown, base: v.sheet, cols, rows, formula, setFormula, ran, res, marks: { target: new Set([v.target]) }, disabled: !!res?.ok, check, preview: check, insert: (t) => setFormula((f) => (f.startsWith('=') ? f : '=') + t) };
  return <div className="xl-variant"><p className="xl-q">{v.question}</p>
    <Builder kind={cfg.kind === 'if' || cfg.kind === 'copy' || cfg.kind === 'criteria' ? 'free' : cfg.kind} {...bp} />
    <label>Fórmula em {v.target}<input value={formula} disabled={!!res?.ok} spellCheck={false} onChange={(e) => setFormula(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check()} /></label>
    <p role="status" aria-live="polite" className={res ? (res.ok ? 'xl-ok' : 'xl-bad') : ''}>{res ? (res.ok ? `Certo: ${show(v.expected)} em ${v.target}. Você resolveu sem ajuda em outro contexto.` : res.message.replace(/Nos seus dados.*$/, '')) : ''}</p>
    {!res?.ok && <button type="button" className="xl-primary" disabled={!formula.trim()} onClick={check}>Verificar</button>}
  </div>;
}

/** Mostra o efeito da fórmula com defeito, já copiada nas linhas alvo (valores calculados pelo motor), ao lado do que a linha deveria dar. */
function BrokenPanel({ m }: { m: Mission }) {
  const r = useMemo(() => applyFormula(m, m.sheet, m.broken!), [m]);
  const want = m.expected(m.sheet);
  return <div className="xl-broken" role="group" aria-label="Fórmula atual">
    <p><strong>Fórmula atual</strong> em {m.target}, copiada para baixo: <code>{m.broken}</code></p>
    <ul>{r.cells.map((c, i) => { const out = evaluateCell(r.sheet as Sheet, c); return <li key={c}>{c}: <code>{shiftFormula(m.broken!, i, 0)}</code> → {out.ok ? show(out.value) : out.code}; deveria dar {show(want[i])}</li>; })}</ul>
  </div>;
}
