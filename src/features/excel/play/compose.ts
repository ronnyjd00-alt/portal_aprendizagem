import { colName, evaluateCell, matcher, shiftFormula, splitRef, type Sheet, type Value } from '../engine';

/** Transformações puras da montagem por toque. Tudo termina em texto de fórmula e passa pelo mesmo motor da digitação. */
export const REF_RE = /^[A-Z]{1,3}[1-9]\d{0,3}$/;

/** Intervalo normalizado: a ordem dos toques não importa (B6 depois de B2 = B2:B6). Uma célula só devolve a própria referência. */
export function normRange(a: string, b: string | null): string {
  if (!b || a === b) return a;
  const p = splitRef(a), q = splitRef(b);
  const c1 = Math.min(p.col, q.col), c2 = Math.max(p.col, q.col), r1 = Math.min(p.row, q.row), r2 = Math.max(p.row, q.row);
  return `${colName(c1)}${r1}:${colName(c2)}${r2}`;
}
export function rangeCells(range: string): string[] {
  const [a, b = a] = range.split(':');
  const p = splitRef(a), q = splitRef(b), out: string[] = [];
  for (let r = Math.min(p.row, q.row); r <= Math.max(p.row, q.row); r++)
    for (let c = Math.min(p.col, q.col); c <= Math.max(p.col, q.col); c++) out.push(colName(c) + r);
  return out;
}
export const FN = { SOMA: 'SOMA', MÉDIA: 'MÉDIA' } as const;
export type RangeOp = keyof typeof FN;
/** Separador ";" liga as regras em português (vírgula decimal), as mesmas da digitação. */
export const rangeFormula = (op: RangeOp | null, range: string | null) => (op && range ? `=${op}(${range})` : '');

export interface RangeFacts { cells: string[]; numbers: string[]; text: string[]; empty: string[]; leftOut: string[]; covers: boolean }
/** Fatos sobre uma seleção, lidos da planilha: nada é inferido. `leftOut` = números da mesma coluna fora do intervalo (sem a célula-alvo). */
export function rangeFacts(sheet: Sheet, range: string, target: string): RangeFacts {
  const cells = rangeCells(range), set = new Set(cells);
  const numbers: string[] = [], text: string[] = [], empty: string[] = [];
  for (const c of cells) {
    const raw = (sheet[c] ?? '').trim();
    if (!raw) empty.push(c); else if (!raw.startsWith('=') && Number.isFinite(Number(raw.replace(',', '.')))) numbers.push(c); else if (!raw.startsWith('=')) text.push(c);
  }
  const cols = new Set(cells.map((c) => splitRef(c).col));
  const leftOut = Object.keys(sheet).filter((k) => {
    const s = splitRef(k);
    return cols.has(s.col) && k !== target && !set.has(k) && sheet[k].trim() !== '' && Number.isFinite(Number(sheet[k].replace(',', '.')));
  }).sort((x, y) => splitRef(x).row - splitRef(y).row);
  return { cells, numbers, text, empty, leftOut, covers: set.has(target) };
}

/** Separa "fórmula inválida" (o motor devolveu código de erro) de "cálculo válido que responde outra pergunta". */
export function classifyRun(sheetWithFormula: Sheet, cells: string[], ok: boolean): 'certo' | 'invalida' | 'outra-pergunta' {
  if (ok) return 'certo';
  for (const c of cells) if (!evaluateCell(sheetWithFormula, c).ok) return 'invalida';
  return 'outra-pergunta';
}

/** Alterna a trava de uma referência no texto: A1 → $A$1 → A$1 → $A1 → A1. Só mexe nesta referência. */
export const ANCHOR_CYCLE = ['', '$$', '_$', '$_'] as const;
export function anchorState(token: string): 0 | 1 | 2 | 3 {
  const m = /^(\$?)[A-Za-z]+(\$?)\d+$/.exec(token); if (!m) return 0;
  return (m[1] && m[2] ? 1 : !m[1] && m[2] ? 2 : m[1] ? 3 : 0) as 0 | 1 | 2 | 3;
}
export function setAnchor(token: string, state: 0 | 1 | 2 | 3): string {
  const m = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(token); if (!m) return token;
  return `${state === 1 || state === 3 ? '$' : ''}${m[1].toUpperCase()}${state === 1 || state === 2 ? '$' : ''}${m[2]}`;
}
/** Referências soltas da fórmula, em ordem, fora de texto entre aspas, sem repetir. */
export function tokensOf(formula: string): string[] {
  const out: string[] = [];
  for (const m of formula.replace(/"[^"]*"/g, (s) => ' '.repeat(s.length)).matchAll(/(?<![A-Za-z0-9_$.])\$?[A-Za-z]{1,3}\$?\d+(?![A-Za-z0-9_(])/g)) if (!out.includes(m[0])) out.push(m[0]);
  return out;
}
export function cycleAnchor(formula: string, token: string): string {
  const next = ((anchorState(token) + 1) % 4) as 0 | 1 | 2 | 3, repl = setAnchor(token, next);
  let inQ = false, out = '';
  for (let i = 0; i < formula.length;) {
    const ch = formula[i];
    if (ch === '"') { inQ = !inQ; out += ch; i++; continue; }
    if (!inQ && formula.startsWith(token, i) && !/[A-Za-z0-9_$.]/.test(formula[i - 1] ?? '') && !/[A-Za-z0-9_(]/.test(formula[i + token.length] ?? '')) { out += repl; i += token.length; continue; }
    out += ch; i++;
  }
  return out;
}
/** O que uma referência vira ao copiar `rows` linhas para baixo. */
export const movedTo = (token: string, rows: number) => shiftFormula('=' + token, rows, 0).slice(1);

export const IF_OPS = ['>', '>=', '<', '<=', '=', '<>'] as const;
export type IfOp = (typeof IF_OPS)[number];
const numText = (v: string) => v.trim().replace('.', ',');
const quote = (t: string) => (t.trim() === '' ? '' : `"${t.replace(/"/g, '""')}"`);
export function ifFormula(ref: string | null, op: IfOp | null, limit: string, yes: string, no: string): string {
  if (!ref || !op || !limit.trim() || !yes.trim() || !no.trim()) return '';
  const l = Number.isFinite(Number(limit.replace(',', '.'))) ? numText(limit) : quote(limit);
  return `=SE(${ref}${op}${l};${quote(yes)};${quote(no)})`;
}

export type CritFn = 'CONT.SE' | 'SOMASE';
export function critFormula(fn: CritFn, range: string | null, crit: string, sumRange: string | null): string {
  if (!range || !crit.trim()) return '';
  const abs = (r: string) => r.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2');
  const c = /^[<>=]/.test(crit.trim()) || Number.isFinite(Number(crit.replace(',', '.'))) ? `"${crit.trim()}"` : quote(crit);
  if (fn === 'CONT.SE') return `=CONT.SE(${abs(range)};${c})`;
  return sumRange ? `=SOMASE(${abs(range)};${c};${abs(sumRange)})` : '';
}
/** Linhas do intervalo que o critério alcança, calculadas pelo mesmo comparador do motor. */
export function matchedCells(sheet: Sheet, range: string, crit: string): string[] {
  const t = crit.trim(); if (!t) return [];
  const num = Number(t.replace(',', '.')), m = matcher(t !== '' && Number.isFinite(num) && !/^[<>=]/.test(t) ? num : t);
  return rangeCells(range).filter((c) => { const raw = sheet[c]; if (raw === undefined || raw.trim() === '') return false; const n = Number(raw.replace(',', '.')); return m((Number.isFinite(n) && raw.trim() !== '' ? n : raw) as Value); });
}

/** Regra de conclusão: decisão obrigatória só conclui com a opção certa; fórmula sozinha não registra. */
export type Step = 'registrar' | 'aguardar-decisao' | 'tentar-de-novo';
export const afterFormula = (mustDecide: boolean, ok: boolean): Step => (!ok ? 'tentar-de-novo' : mustDecide ? 'aguardar-decisao' : 'registrar');
export const afterDecision = (correct: boolean): Step => (correct ? 'registrar' : 'tentar-de-novo');
/** Garante um único aviso de conclusão por missão (StrictMode, gesto repetido, volta à tela). */
export function once<T extends unknown[]>(fn: (...a: T) => void) { let fired = false; return (...a: T) => { if (fired) return false; fired = true; fn(...a); return true; }; }

/** Consequência observada de uma faixa errada, só com fatos da planilha e do motor (nada de causa inventada). */
export function consequenceFor(ranFormula: string, base: Sheet, target: string, got: { ok: true; value: Value } | { ok: false; code: string }): string | undefined {
  const m = /^=(SOMA|SUM|MÉDIA|MEDIA|AVERAGE)\(\s*\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?\s*\)$/i.exec(ranFormula.trim());
  if (!m) return undefined;
  const avg = /^(M[ÉE]DIA|AVERAGE)$/i.test(m[1]);
  const range = normRange(m[2].toUpperCase() + m[3], m[4] ? m[4].toUpperCase() + m[5] : null);
  const f = rangeFacts(base, range, target);
  const label = (c: string) => { const l = base['A' + c.replace(/\D/g, '')]; return l ? `${c}, ${l}` : c; };
  if (f.covers) return `A faixa inclui ${target}, a própria célula do resultado. ${got.ok ? '' : `A planilha mostra ${got.code}.`}`.trim();
  if (avg) return `MÉDIA divide a soma pela quantidade de números (${f.numbers.length}): dá o valor típico de uma linha, não o total.${f.leftOut.length ? ` Também ficou fora ${f.leftOut.map(label).join(' e ')}.` : ''}`;
  if (f.leftOut.length) return `Ficou fora ${f.leftOut.map((c) => `${label(c)}, ${base[c]}`).join(' e ')}. Sem ${f.leftOut.length > 1 ? 'esses valores' : 'esse valor'}, o total fica menor do que o real.`;
  return undefined;
}
