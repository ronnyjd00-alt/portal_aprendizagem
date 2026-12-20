import { useState } from 'react';
import { evaluateCell, refsOf, shiftFormula, type Sheet } from '../engine';
import { applyFormula, show, type Check, type Mission } from '../missions';
import { PlayGrid, type GridMarks } from './PlayGrid';
import { critFormula, cycleAnchor, anchorState, IF_OPS, ifFormula, matchedCells, movedTo, normRange, rangeCells, rangeFacts, rangeFormula, tokensOf, type IfOp, type RangeOp } from './compose';
import type { PlayConfig } from './config';

export interface BuilderProps {
  cfg: PlayConfig; mission: Pick<Mission, 'target' | 'fill' | 'title'>;
  /** Planilha mostrada (com o que já foi calculado). */
  shown: Sheet; base: Sheet; cols: number; rows: number;
  formula: string; setFormula: (f: string) => void;
  /** Última fórmula calculada e o resultado da conferência. */
  ran: string; res: Check | null; marks: GridMarks; disabled: boolean;
  /** Calcular e conferir / apenas mostrar o efeito (sem registrar acerto). */
  check: () => void; preview: () => void;
  /** Para a grade livre: insere texto onde está o cursor. */
  insert: (t: string) => void;
  /** Variante visual opcional (P1A) e ajuda guiada; sem eles, a montagem original. */
  layout?: 'p1a'; guide?: boolean; consequence?: string;
}
const hdr = (s: Sheet, ref: string) => { const col = ref.replace(/\d/g, ''); return s[col + '1'] ?? col; };

/** Barra de composição: cada pedaço aparece à medida que é escolhido. */
function Bar({ parts }: { parts: { text: string; slot: string; filled: boolean }[] }) {
  return <p className="xl-bar" aria-label="Fórmula em montagem"><code>=</code>{parts.map((p, i) => <span key={i} className={p.filled ? 'xl-tok' : 'xl-tok xl-empty'}>{p.filled ? p.text : p.slot}</span>)}</p>;
}

export interface RangeState { op: RangeOp | null; a: string | null; b: string | null }
/** Um único estado para operação, início, fim, faixa e fórmula: grade, blocos e digitação só o refletem. */
function useRange(p: BuilderProps) {
  const [st, setSt] = useState<RangeState>({ op: null, a: null, b: null });
  const [hist, setHist] = useState<RangeState[]>([]);
  const range = st.a ? normRange(st.a, st.b) : null;
  const apply = (n: RangeState) => p.setFormula(rangeFormula(n.op, n.a ? normRange(n.a, n.b) : null));
  function commit(n: RangeState) { setHist((h) => [...h, st]); setSt(n); apply(n); }
  const tap = (ref: string) => { if (p.disabled) return; commit(!st.a || st.b ? { ...st, a: ref, b: null } : { ...st, b: ref }); };
  const setOp = (o: RangeOp) => commit({ ...st, op: st.op === o ? null : o });
  const undo = () => { const h = hist[hist.length - 1]; if (!h) return; setHist(hist.slice(0, -1)); setSt(h); apply(h); };
  const clear = () => commit({ ...st, a: null, b: null });
  /** Tira o último bloco colocado: fim, depois início, depois operação. */
  const pop = () => commit(st.b ? { ...st, b: null } : st.a ? { ...st, a: null } : { ...st, op: null });
  return { ...st, range, hist, commit, tap, setOp, undo, clear, pop };
}
const typedNow = (p: BuilderProps, op: RangeOp | null, range: string | null) => !!p.formula && p.formula !== rangeFormula(op, range);

export function RangeBuilder(p: BuilderProps) { return p.layout === 'p1a' ? <RangeP1A {...p} /> : <RangeClassic {...p} />; }
function RangeClassic(p: BuilderProps) {
  const r = useRange(p);
  const { op, a, b, range } = r;
  const marks: GridMarks = { ...p.marks, start: a, end: b, inRange: new Set(range ? rangeCells(range) : []) };
  const facts = range && p.ran && p.ran === rangeFormula(op, range) ? rangeFacts(p.base, range, p.mission.target) : null;
  const typed = typedNow(p, op, range);
  return <div className="xl-play-body">
    {p.cfg.cue && <p className="xl-cue">{p.cfg.cue}</p>}
    <div role="group" aria-label="Função" className="xl-ops">{(p.cfg.ops ?? ['SOMA', 'MÉDIA']).map((o) =>
      <button key={o} type="button" aria-pressed={op === o} disabled={p.disabled} onClick={() => r.setOp(o)}>{o}</button>)}</div>
    <PlayGrid sheet={p.shown} cols={p.cols} rows={p.rows} marks={marks} onCell={r.tap} />
    <Bar parts={[{ text: op ? `${op}(` : '', slot: 'função(', filled: !!op }, { text: range ?? '', slot: 'intervalo', filled: !!range }, { text: ')', slot: ')', filled: true }]} />
    <p className="xl-sel" aria-live="polite">{typed ? 'Você está usando a fórmula digitada. Tocar na grade volta à montagem.' : !a ? 'Toque na primeira célula do intervalo.' : !b ? `Início em ${a}. Toque na última célula (ou na mesma, para uma só).` : `Intervalo ${range}: ${rangeCells(range!).length} células.`}</p>
    <div className="xl-actions">
      <button type="button" onClick={r.undo} disabled={!r.hist.length || p.disabled}>Desfazer</button>
      <button type="button" onClick={r.clear} disabled={!a || p.disabled}>Limpar seleção</button>
      <button type="button" className="xl-primary" disabled={!p.formula.trim() || p.disabled} onClick={p.check}>Calcular em {p.mission.target}</button>
    </div>
    {facts && <ul className="xl-facts" aria-label="O que a seleção contém">
      <li>{facts.numbers.length} número(s) e {facts.empty.length} vazia(s) no intervalo.</li>
      {facts.text.length > 0 && <li>Texto na seleção ({facts.text.map((c) => `${c}: "${p.base[c]}"`).join(', ')}): a função ignora texto.</li>}
      {facts.leftOut.length > 0 && <li>Fora do intervalo, na mesma coluna: {facts.leftOut.map((c) => `${c} (${p.base[c]})`).join(', ')}.</li>}
      {facts.covers && <li>O intervalo inclui {p.mission.target}, a própria célula do resultado.</li>}
    </ul>}
  </div>;
}

/** P1A (grade viva, toque início/fim) com a variante opcional "Montar com blocos" (linha de expressão do P3A). */
function RangeP1A(p: BuilderProps) {
  const r = useRange(p);
  const { op, a, b, range } = r;
  const [blocks, setBlocks] = useState(false);
  const col = p.mission.target.replace(/\d/g, '');
  const dataRows = Object.keys(p.base).filter((k) => k.startsWith(col) && /^\d+$/.test(k.slice(col.length)) && k !== p.mission.target && Number(k.slice(col.length)) > 1);
  const nums = dataRows.filter((k) => Number.isFinite(Number(p.base[k])) && p.base[k] !== '').sort((x, y) => Number(x.slice(col.length)) - Number(y.slice(col.length)));
  const cue = p.guide && !p.disabled ? (!a || (!b && a !== nums[nums.length - 1]) ? (!a ? { cell: nums[0], op: false, t: `Toque em ${nums[0]}, a primeira venda.` } : { cell: nums[nums.length - 1], op: false, t: `Agora toque em ${nums[nums.length - 1]}, a última.` }) : !op ? { cell: null, op: true, t: 'Escolha a operação que junta os valores num total.' } : { cell: null, op: false, t: `Confirme em ${p.mission.target}.` }) : null;
  const marks: GridMarks = { ...p.marks, start: a, end: b, inRange: new Set(range ? rangeCells(range) : []), pending: !p.ran ? new Set([p.mission.target]) : undefined, cue: cue?.cell ? new Set([cue.cell]) : undefined };
  const facts = range && p.ran && p.ran === rangeFormula(op, range) ? rangeFacts(p.base, range, p.mission.target) : null;
  const typed = typedNow(p, op, range);
  const cells = [...nums, p.mission.target];
  return <div className="xl-play-body xl-p1a">
    <div className="xl-sheet">
      <p className="xl-fx" aria-label="Barra de fórmula"><b>fx</b> <span>{p.mission.target}</span> <code>{p.formula || (op || range ? `=${op ?? '…'}(${range ?? '…'})` : 'selecione células')}</code></p>
      <PlayGrid sheet={p.shown} cols={p.cols} rows={p.rows} marks={marks} onCell={r.tap} />
    </div>
    <p className="xl-sel" aria-live="polite">{cue ? `Guia: ${cue.t}` : typed ? 'Fórmula digitada em uso.' : !a ? 'Toque no início e no fim da faixa.' : !b ? `Início em ${a}. Toque no fim.` : `Faixa ${range}: ${rangeCells(range!).length} células.`}</p>
    <div className="xl-toolrow">
      <div role="group" aria-label="Operação" className="xl-seg">{(p.cfg.ops ?? ['SOMA', 'MÉDIA']).map((o) => <button key={o} type="button" aria-pressed={op === o} className={cue?.op ? 'xl-cuebtn' : ''} disabled={p.disabled} onClick={() => r.setOp(o)}>{o}</button>)}</div>
      <button type="button" onClick={r.undo} disabled={!r.hist.length || p.disabled}>Desfazer</button>
      <button type="button" onClick={r.clear} disabled={!a || p.disabled}>Limpar seleção</button>
    </div>
    <button type="button" className="xl-link" aria-expanded={blocks} onClick={() => setBlocks((v) => !v)}>{blocks ? 'Esconder os blocos' : 'Montar com blocos'}</button>
    {blocks && <div className="xl-blocks" role="group" aria-label="Montar com blocos">
      <p className="xl-expr" aria-live="polite">=<span className="xl-slot">{op ?? 'operação'}</span>(<span className="xl-slot">{a ?? 'início'}</span>:<span className="xl-slot">{b ?? 'fim'}</span>)</p>
      <div className="xl-ops">{(p.cfg.ops ?? ['SOMA', 'MÉDIA']).map((o) => <button key={o} type="button" disabled={p.disabled} aria-pressed={op === o} onClick={() => r.setOp(o)}>{o}</button>)}
        {cells.map((c) => <button key={c} type="button" disabled={p.disabled} aria-pressed={c === a || c === b} onClick={() => r.tap(c)}>{c}</button>)}</div>
      <button type="button" disabled={(!op && !a && !b) || p.disabled} onClick={r.pop}>Tirar último bloco</button>
      <p className="xl-sel">Ordem: operação, início, fim. A grade acima mostra a mesma escolha.</p>
    </div>}
    <button type="button" className={`xl-primary xl-confirm${cue && !cue.cell && !cue.op ? ' xl-cuebtn' : ''}`} disabled={!p.formula.trim() || p.disabled} onClick={p.check}>Confirmar em {p.mission.target}</button>
    {facts && <ul className="xl-facts" aria-label="O que a seleção contém">
      {p.consequence && <li>{p.consequence}</li>}
      {facts.text.length > 0 && <li>Texto na seleção ({facts.text.map((c) => `${c}: "${p.base[c]}"`).join(', ')}): a função ignora texto.</li>}
    </ul>}
  </div>;
}

export function IfBuilder(p: BuilderProps) {
  const [ref, setRef] = useState<string | null>(null);
  const [op, setOp] = useState<IfOp | null>(null);
  const [limit, setLimit] = useState('');
  const [yes, setYes] = useState('Bateu');
  const [no, setNo] = useState('Abaixo');
  const [pred, setPred] = useState<Record<string, string>>({});
  const set = (r = ref, o = op, l = limit, y = yes, n = no) => p.setFormula(ifFormula(r, o, l, y, n));
  const f = p.formula;
  const live = f.startsWith('=') ? applyFormula(p.mission as Mission, p.base, f) : null;
  const names = Array.from({ length: p.mission.fill + 1 }, (_, i) => { const row = Number(p.mission.target.replace(/\D/g, '')) + i; return row; });
  const marks: GridMarks = { ...p.marks, start: ref, end: null, inRange: new Set(ref ? [ref] : []) };
  const ranCells = p.ran && live ? applyFormula(p.mission as Mission, p.base, p.ran) : null;
  return <div className="xl-play-body">
    {p.cfg.cue && <p className="xl-cue">{p.cfg.cue}</p>}
    <PlayGrid sheet={p.shown} cols={p.cols} rows={p.rows} marks={marks} onCell={(r) => { if (p.disabled) return; setRef(r); set(r); }} />
    <div role="group" aria-label="Comparação" className="xl-ops">{IF_OPS.map((o) => <button key={o} type="button" aria-pressed={op === o} disabled={p.disabled} onClick={() => { setOp(o); set(ref, o); }}>{o}</button>)}</div>
    <label className="xl-mini">Limite<input inputMode="decimal" value={limit} disabled={p.disabled} onChange={(e) => { setLimit(e.target.value); set(ref, op, e.target.value); }} /></label>
    <label className="xl-mini">Se for verdade, mostrar<input value={yes} disabled={p.disabled} onChange={(e) => { setYes(e.target.value); set(ref, op, limit, e.target.value); }} /></label>
    <label className="xl-mini">Se não, mostrar<input value={no} disabled={p.disabled} onChange={(e) => { setNo(e.target.value); set(ref, op, limit, yes, e.target.value); }} /></label>
    <Bar parts={[{ text: `SE(${ref ?? ''}${op ?? ''}${limit};`, slot: 'SE(célula ? limite;', filled: !!(ref && op && limit.trim()) }, { text: `"${yes}";"${no}")`, slot: 'textos)', filled: !!(yes && no) }]} />
    {p.cfg.predict && ref && op && limit.trim() && <fieldset className="xl-predict"><legend>Antes de calcular: o que cada um recebe com a sua regra? (opcional)</legend>
      {p.cfg.predict.map((c) => <div key={c} role="radiogroup" aria-label={`${p.base['A' + c.replace(/\D/g, '')]} tem ${p.base[c]}`}>
        <span>{p.base['A' + c.replace(/\D/g, '')]} ({show(Number(p.base[c]))}):</span>{[yes, no].map((v) => <button key={v} type="button" aria-pressed={pred[c] === v} onClick={() => setPred({ ...pred, [c]: v })}>{v}</button>)}</div>)}</fieldset>}
    {live && <ul className="xl-facts" aria-label="Efeito da regra em cada linha">{names.map((row) => { const cell = p.mission.target.replace(/\d/g, '') + row, out = evaluateCell(live.sheet, cell);
      return <li key={cell}>{p.base['A' + row]} ({show(Number(p.base[(ref ?? 'B').replace(/\d/g, '') + row]))}) → {out.ok ? show(out.value) : out.code}</li>; })}</ul>}
    {ranCells && p.cfg.predict && Object.keys(pred).length > 0 && <ul className="xl-facts" aria-label="Previsões">{p.cfg.predict.filter((c) => pred[c]).map((c) => { const i = Number(c.replace(/\D/g, '')) - Number(p.mission.target.replace(/\D/g, '')); const out = evaluateCell(ranCells.sheet, p.mission.target.replace(/\d/g, '') + (Number(p.mission.target.replace(/\D/g, '')) + i));
      return <li key={c}>{p.base['A' + c.replace(/\D/g, '')]}: você previu {pred[c]}; a planilha mostra {out.ok ? show(out.value) : out.code}. {out.ok && String(out.value) === pred[c] ? 'Bateu com a previsão.' : 'Diferente da previsão: veja o limite.'}</li>; })}</ul>}
    <div className="xl-actions"><button type="button" className="xl-primary" disabled={!f.trim() || p.disabled} onClick={p.check}>Calcular</button></div>
  </div>;
}

export function CopyBuilder(p: BuilderProps) {
  const f = p.formula;
  const toks = tokensOf(f).filter((t) => refsOf('=' + t).length > 0);
  const t0 = Number(p.mission.target.replace(/\D/g, ''));
  const col = p.mission.target.replace(/\d/g, '');
  const rowsShow = [0, 1];
  const live = f.startsWith('=') ? applyFormula(p.mission as Mission, p.base, f) : null;
  const marks: GridMarks = { ...p.marks, anchored: new Set(toks.filter((t) => anchorState(t) > 0).map((t) => t.replace(/\$/g, ''))) };
  return <div className="xl-play-body">
    {p.cfg.cue && <p className="xl-cue">{p.cfg.cue}</p>}
    <PlayGrid sheet={p.shown} cols={p.cols} rows={p.rows} marks={marks} onCell={(r) => { if (!p.disabled) p.insert(r); }} />
    <p className="xl-sel">Toque numa célula para inseri-la na fórmula, ou digite abaixo.</p>
    {toks.length > 0 && <div role="group" aria-label="Referências da fórmula"><p>Referências na fórmula (toque para travar ou soltar):</p>
      <div className="xl-ops">{toks.map((t) => <button key={t} type="button" disabled={p.disabled} aria-pressed={anchorState(t) > 0} onClick={() => p.setFormula(cycleAnchor(f, t))}>
        {t}<small> {anchorState(t) === 0 ? 'solta' : anchorState(t) === 1 ? 'travada ($)' : anchorState(t) === 2 ? 'linha travada' : 'coluna travada'}</small></button>)}</div></div>}
    {live && <table className="xl-copy" aria-label="O que a cópia faz"><thead><tr><th>Célula</th><th>Fórmula nessa linha</th><th>Valor</th></tr></thead><tbody>{rowsShow.filter((i) => i <= p.mission.fill).map((i) => { const ref = col + (t0 + i), out = evaluateCell(live.sheet, ref);
      return <tr key={ref}><th scope="row">{ref}</th><td><code>{i ? shiftFormula(f, i, 0) : f}</code></td><td>{out.ok ? show(out.value) : out.code}</td></tr>; })}</tbody></table>}
    {toks.length > 0 && p.mission.fill > 0 && <p className="xl-sel">{toks.map((t) => `${t} → ${movedTo(t, 1)}`).join(' · ')} <small>(na linha seguinte)</small></p>}
    <div className="xl-actions">
      <button type="button" disabled={!f.trim() || p.disabled} onClick={p.preview}>Copiar para baixo</button>
      <button type="button" className="xl-primary" disabled={!f.trim() || p.disabled} onClick={p.check}>Conferir</button></div>
  </div>;
}

export function CriteriaBuilder(p: BuilderProps) {
  const fn = p.cfg.fn ?? 'CONT.SE';
  const [slot, setSlot] = useState<'range' | 'sum'>('range');
  const [r1, setR1] = useState<{ a: string | null; b: string | null }>({ a: null, b: null });
  const [r2, setR2] = useState<{ a: string | null; b: string | null }>({ a: null, b: null });
  const [crit, setCrit] = useState('');
  const rng = (r: { a: string | null; b: string | null }) => (r.a ? normRange(r.a, r.b) : null);
  const build = (x = r1, y = r2, c = crit) => p.setFormula(critFormula(fn, rng(x), c, rng(y)));
  function tap(ref: string) {
    if (p.disabled) return;
    const cur = slot === 'range' ? r1 : r2, nx = !cur.a || cur.b ? { a: ref, b: null } : { a: cur.a, b: ref };
    if (slot === 'range') { setR1(nx); build(nx, r2); } else { setR2(nx); build(r1, nx); }
  }
  const range = rng(r1), sum = rng(r2);
  const hit = range && crit.trim() ? matchedCells(p.base, range, crit) : [];
  const marks: GridMarks = { ...p.marks, inRange: new Set([...(range ? rangeCells(range) : []), ...(sum ? rangeCells(sum) : [])]), match: new Set(hit), start: slot === 'range' ? r1.a : r2.a, end: slot === 'range' ? r1.b : r2.b };
  return <div className="xl-play-body">
    {p.cfg.cue && <p className="xl-cue">{p.cfg.cue}</p>}
    <div role="group" aria-label="O que você está marcando" className="xl-ops">
      <button type="button" aria-pressed={slot === 'range'} onClick={() => setSlot('range')}>Onde procurar{range ? `: ${range}` : ''}</button>
      {fn === 'SOMASE' && <button type="button" aria-pressed={slot === 'sum'} onClick={() => setSlot('sum')}>O que somar{sum ? `: ${sum}` : ''}</button>}</div>
    <PlayGrid sheet={p.shown} cols={p.cols} rows={p.rows} marks={marks} onCell={tap} />
    <label className="xl-mini">Critério (texto ou comparação, como {'">=100"'})<input value={crit} disabled={p.disabled} spellCheck={false} onChange={(e) => { setCrit(e.target.value); build(r1, r2, e.target.value); }} /></label>
    <Bar parts={[{ text: `${fn}(${range ? range.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2') : ''};`, slot: `${fn}(onde;`, filled: !!range }, { text: `"${crit}"${fn === 'SOMASE' ? ';' + (sum ? sum.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2') : 'soma') : ''})`, slot: 'critério)', filled: !!crit.trim() && (fn === 'CONT.SE' || !!sum) }]} />
    {range && crit.trim() && <p className="xl-sel" aria-live="polite">{hit.length ? `${hit.length} linha(s) de ${range} atendem a "${crit}" (marcadas com ✓).` : `Nenhuma linha de ${range} atende a "${crit}": o resultado será 0, e isso não é erro.`}</p>}
    {p.ran && range && p.ran === p.formula && <p className="xl-sel">Você procurou em “{hdr(p.base, range.split(':')[0])}” ({range}).</p>}
    <div className="xl-actions"><button type="button" className="xl-primary" disabled={!p.formula.trim() || p.disabled} onClick={p.check}>Calcular em {p.mission.target}</button></div>
  </div>;
}

export function FreeBuilder(p: BuilderProps) {
  const [a, setA] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);
  const range = a ? normRange(a, b) : null;
  const marks: GridMarks = { ...p.marks, start: a, end: b, inRange: new Set(range ? rangeCells(range) : []) };
  return <div className="xl-play-body">
    <PlayGrid sheet={p.shown} cols={p.cols} rows={p.rows} marks={marks} onCell={(r) => { if (p.disabled) return; if (!a || b) { setA(r); setB(null); } else setB(r); }} />
    <p className="xl-sel" aria-live="polite">{range ? `Selecionado: ${range}.` : 'Toque numa célula (ou em duas, para um intervalo) para inserir na fórmula.'}</p>
    {range && <div className="xl-actions"><button type="button" disabled={p.disabled} onClick={() => { p.insert(range); setA(null); setB(null); }}>Inserir {range}</button><button type="button" onClick={() => { setA(null); setB(null); }}>Limpar seleção</button></div>}
  </div>;
}
