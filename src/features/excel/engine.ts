/** Motor de fórmulas do subconjunto anunciado (sem eval): + - * / % &, comparações, SOMA/SUM, MÉDIA/AVERAGE, SE/IF,
 *  CONT.SE/COUNTIF, SOMASE/SUMIF, SOMASES/SUMIFS, PROCV/VLOOKUP, SEERRO/IFERROR,
 *  referências A1, $A$1, intervalos A1:B3, números, textos entre aspas, VERDADEIRO/FALSO.
 *  Separadores: com ';' na fórmula vale o padrão PT (vírgula decimal); sem ';' vale o padrão EN (',' separa argumentos). */
export type Value = number | string | boolean | null;
export type XlCode = '#ERRO!' | '#NOME?' | '#VALOR!' | '#DIV/0!' | '#REF!' | '#N/D';
export class XlError extends Error { constructor(public code: XlCode, message: string) { super(message); } }
export type Result = { ok: true; value: Value } | { ok: false; code: XlCode; message: string };

type Tok = { t: 'num' | 'str' | 'ref' | 'id' | 'op' | 'sep' | 'lp' | 'rp'; v: string; s: number; e: number };
const REF = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,5})/;
const err = (code: XlCode, m: string): never => { throw new XlError(code, m); };

export function tokenize(f: string, ptLocale: boolean): Tok[] {
  const out: Tok[] = [];
  for (let i = 0; i < f.length;) {
    const c = f[i], rest = f.slice(i);
    if (/\s/.test(c)) { i++; continue; }
    let m: RegExpExecArray | null;
    if (c === '"') {
      let j = i + 1, s = '';
      for (; j < f.length; j++) { if (f[j] === '"') { if (f[j + 1] === '"') { s += '"'; j++; } else break; } else s += f[j]; }
      if (j >= f.length) err('#ERRO!', 'Faltou fechar as aspas do texto.');
      out.push({ t: 'str', v: s, s: i, e: j + 1 }); i = j + 1; continue;
    }
    if ((m = (ptLocale ? /^\d+(?:[.,]\d+)?|^[.,]\d+/ : /^\d+(?:\.\d+)?|^\.\d+/).exec(rest))) { out.push({ t: 'num', v: m[0].replace(',', '.'), s: i, e: i + m[0].length }); i += m[0].length; continue; }
    if ((m = REF.exec(rest)) && !/^[A-Za-zÀ-ÿ_.\d]/.test(rest.slice(m[0].length)) && !/^\s*\(/.test(rest.slice(m[0].length))) { out.push({ t: 'ref', v: m[0], s: i, e: i + m[0].length }); i += m[0].length; continue; }
    if ((m = /^[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_.\d]*/.exec(rest))) { out.push({ t: 'id', v: m[0], s: i, e: i + m[0].length }); i += m[0].length; continue; }
    if ((m = /^(<>|<=|>=|[-+*/^=<>:%&])/.exec(rest))) { out.push({ t: 'op', v: m[0], s: i, e: i + m[0].length }); i += m[0].length; continue; }
    if (c === '(') { out.push({ t: 'lp', v: c, s: i, e: i + 1 }); i++; continue; }
    if (c === ')') { out.push({ t: 'rp', v: c, s: i, e: i + 1 }); i++; continue; }
    if (c === ';' || (c === ',' && !ptLocale)) { out.push({ t: 'sep', v: c, s: i, e: i + 1 }); i++; continue; }
    return err('#ERRO!', `Caractere inesperado: ${c}`);
  }
  return out;
}

type Node =
  | { k: 'num'; v: number } | { k: 'str'; v: string } | { k: 'bool'; v: boolean }
  | { k: 'ref'; r: string } | { k: 'range'; a: string; b: string }
  | { k: 'un'; op: string; x: Node } | { k: 'bin'; op: string; l: Node; r: Node }
  | { k: 'fn'; name: FnName; args: Node[] };
type FnName = 'SUM' | 'AVERAGE' | 'IF' | 'COUNTIF' | 'SUMIF' | 'SUMIFS' | 'VLOOKUP' | 'IFERROR';

const FN: Record<string, FnName> = { SUM: 'SUM', SOMA: 'SUM', AVERAGE: 'AVERAGE', MEDIA: 'AVERAGE', 'MÉDIA': 'AVERAGE', IF: 'IF', SE: 'IF',
  COUNTIF: 'COUNTIF', 'CONT.SE': 'COUNTIF', SUMIF: 'SUMIF', SOMASE: 'SUMIF', SUMIFS: 'SUMIFS', SOMASES: 'SUMIFS',
  VLOOKUP: 'VLOOKUP', PROCV: 'VLOOKUP', IFERROR: 'IFERROR', SEERRO: 'IFERROR' };
const ARITY: Record<FnName, [number, number, string]> = { SUM: [1, 255, 'SOMA'], AVERAGE: [1, 255, 'MÉDIA'], IF: [2, 3, 'SE'], COUNTIF: [2, 2, 'CONT.SE'], SUMIF: [2, 3, 'SOMASE'],
  SUMIFS: [3, 255, 'SOMASES'], VLOOKUP: [3, 4, 'PROCV'], IFERROR: [2, 2, 'SEERRO'] };
const isPt = (f: string) => f.includes(';');

export function parse(formula: string): Node {
  const body = formula.trim().replace(/^=/, '');
  if (!body.trim()) err('#ERRO!', 'A fórmula está vazia depois do =.');
  const toks = tokenize(body, isPt(body));
  let p = 0;
  const peek = () => toks[p];
  const eat = (t?: Tok['t'], v?: string) => { const k = toks[p]; if (!k || (t && k.t !== t) || (v && k.v !== v)) return undefined; p++; return k; };
  const need = (t: Tok['t'], what: string) => eat(t) ?? err('#ERRO!', `Esperava ${what}.`);
  function cmp(): Node {
    let l = cat();
    for (let k = peek(); k && k.t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(k.v); k = peek()) { p++; l = { k: 'bin', op: k.v, l, r: cat() }; }
    return l;
  }
  function cat(): Node { let l = add(); for (let k = peek(); k && k.t === 'op' && k.v === '&'; k = peek()) { p++; l = { k: 'bin', op: '&', l, r: add() }; } return l; }
  function add(): Node { let l = mul(); for (let k = peek(); k && k.t === 'op' && (k.v === '+' || k.v === '-'); k = peek()) { p++; l = { k: 'bin', op: k.v, l, r: mul() }; } return l; }
  function mul(): Node { let l = un(); for (let k = peek(); k && k.t === 'op' && (k.v === '*' || k.v === '/'); k = peek()) { p++; l = { k: 'bin', op: k.v, l, r: un() }; } return l; }
  function un(): Node { const k = eat('op', '-') ?? eat('op', '+'); if (k) return { k: 'un', op: k.v, x: un() }; return post(); }
  function post(): Node { let x = prim(); while (eat('op', '%')) x = { k: 'bin', op: '/', l: x, r: { k: 'num', v: 100 } }; return x; }
  function prim(): Node {
    const k = toks[p++];
    if (!k) return err('#ERRO!', 'A fórmula terminou antes da hora.');
    if (k.t === 'num') return { k: 'num', v: Number(k.v) };
    if (k.t === 'str') return { k: 'str', v: k.v };
    if (k.t === 'ref') { if (eat('op', ':')) return { k: 'range', a: k.v, b: need('ref', 'a outra ponta do intervalo').v }; return { k: 'ref', r: k.v }; }
    if (k.t === 'lp') { const x = cmp(); need('rp', 'um )'); return x; }
    if (k.t === 'id') {
      const up = k.v.toUpperCase();
      if (!eat('lp')) { if (up === 'TRUE' || up === 'VERDADEIRO') return { k: 'bool', v: true }; if (up === 'FALSE' || up === 'FALSO') return { k: 'bool', v: false }; return err('#NOME?', `"${k.v}" não é função nem referência conhecida. Texto precisa de aspas.`); }
      const name = FN[up] ?? err('#NOME?', `A função ${k.v} não faz parte deste laboratório (aceitamos SOMA, MÉDIA, SE, CONT.SE, SOMASE, SOMASES, PROCV e SEERRO).`);
      const args: Node[] = [];
      if (!eat('rp')) { do args.push(cmp()); while (eat('sep')); need('rp', 'um ) para fechar a função'); }
      const [lo, hi, label] = ARITY[name];
      if (args.length < lo || args.length > hi) err('#ERRO!', name === 'IF' ? 'SE precisa de 2 ou 3 argumentos: condição, valor se verdadeiro, valor se falso.' : `${label} precisa de ${lo === hi ? lo : hi === 255 ? `pelo menos ${lo}` : `${lo} a ${hi}`} argumento(s); você passou ${args.length}.`);
      return { k: 'fn', name, args };
    }
    return err('#ERRO!', `Não esperava "${k.v}" aqui.`);
  }
  const n = cmp();
  if (p < toks.length) err('#ERRO!', `Sobrou "${toks[p].v}" no fim da fórmula.`);
  return n;
}

export type Sheet = Record<string, string>;
export const colNum = (c: string) => [...c.toUpperCase()].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
export const colName = (n: number) => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
export function splitRef(r: string) { const m = REF.exec(r)!; return { cAbs: !!m[1], col: colNum(m[2]), rAbs: !!m[3], row: Number(m[4]) }; }
export const refName = (col: number, row: number) => colName(col) + row;
const MAXC = 26 * 26 * 26;

/** Valor bruto de uma célula: vazia = null, número, ou texto. */
export function rawValue(raw: string | undefined): Value {
  const t = (raw ?? '').trim();
  if (t === '') return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) && /^[-+]?(\d+([.,]\d*)?|[.,]\d+)$/.test(t) ? n : raw!;
}

export function evaluateCell(sheet: Sheet, ref: string): Result {
  const cache = new Map<string, Result>(), busy = new Set<string>();
  return evalRef(sheet, ref.replace(/\$/g, '').toUpperCase(), cache, busy);
}
function evalRef(sheet: Sheet, ref: string, cache: Map<string, Result>, busy: Set<string>): Result {
  const hit = cache.get(ref); if (hit) return hit;
  const raw = sheet[ref];
  let res: Result;
  if (raw === undefined || !raw.trim().startsWith('=')) res = { ok: true, value: rawValue(raw) };
  else if (busy.has(ref)) res = { ok: false, code: '#REF!', message: `Referência circular em ${ref}.` };
  else {
    busy.add(ref);
    try { res = { ok: true, value: scalar(run(parse(raw), sheet, cache, busy)) }; }
    catch (e) { if (e instanceof XlError) res = { ok: false, code: e.code, message: e.message }; else throw e; }
    busy.delete(ref);
  }
  cache.set(ref, res); return res;
}
/** Avalia texto de fórmula digitado (com ou sem uma planilha de contexto). */
export function evaluateFormula(formula: string, sheet: Sheet = {}): Result {
  try { return { ok: true, value: scalar(run(parse(formula), sheet, new Map(), new Set())) }; }
  catch (e) { if (e instanceof XlError) return { ok: false, code: e.code, message: e.message }; throw e; }
}

type Out = Value | Value[];
const scalar = (o: Out): Value => { if (Array.isArray(o)) return err('#VALOR!', 'Um intervalo inteiro não cabe numa célula só. Use SOMA ou MÉDIA sobre ele.'); return o; };
function num(v: Value): number {
  if (v === null) return 0; if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0;
  return err('#VALOR!', `O texto "${v}" não pode entrar numa conta.`);
}
function cells(a: string, b: string, sheet: Sheet, cache: Map<string, Result>, busy: Set<string>): Rng {
  const x = splitRef(a), y = splitRef(b), out: Value[] = [];
  for (let r = Math.min(x.row, y.row); r <= Math.max(x.row, y.row); r++) for (let c = Math.min(x.col, y.col); c <= Math.max(x.col, y.col); c++) {
    const res = evalRef(sheet, refName(c, r), cache, busy);
    if (!res.ok) throw new XlError(res.code, res.message);
    out.push(res.value);
  }
  return Object.assign(out, { rows: Math.abs(y.row - x.row) + 1, cols: Math.abs(y.col - x.col) + 1 });
}
type Rng = Value[] & { rows?: number; cols?: number };
const text = (v: Value) => v === null ? '' : typeof v === 'boolean' ? (v ? 'VERDADEIRO' : 'FALSO') : String(v);
function compare(a: Value, b: Value): number {
  const norm = (v: Value, other: Value): number | string | boolean => v === null ? (typeof other === 'string' ? '' : typeof other === 'boolean' ? false : 0) : v;
  const x = norm(a, b), y = norm(b, a);
  const rank = (v: number | string | boolean) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);
  if (rank(x) !== rank(y)) return rank(x) - rank(y);
  if (typeof x === 'string') return x.toLowerCase() < (y as string).toLowerCase() ? -1 : x.toLowerCase() > (y as string).toLowerCase() ? 1 : 0;
  return Number(x) - Number(y as number);
}
function run(n: Node, sheet: Sheet, cache: Map<string, Result>, busy: Set<string>): Out {
  const go = (x: Node) => run(x, sheet, cache, busy);
  switch (n.k) {
    case 'num': case 'str': case 'bool': return n.v;
    case 'ref': { const r = evalRef(sheet, n.r.replace(/\$/g, '').toUpperCase(), cache, busy); if (!r.ok) throw new XlError(r.code, r.message); return r.value; }
    case 'range': return cells(n.a, n.b, sheet, cache, busy);
    case 'un': return n.op === '-' ? -num(scalar(go(n.x))) : num(scalar(go(n.x)));
    case 'bin': {
      const l = scalar(go(n.l)), r = scalar(go(n.r));
      if (['=', '<>', '<', '>', '<=', '>='].includes(n.op)) { const c = compare(l, r); return n.op === '=' ? c === 0 : n.op === '<>' ? c !== 0 : n.op === '<' ? c < 0 : n.op === '>' ? c > 0 : n.op === '<=' ? c <= 0 : c >= 0; }
      if (n.op === '&') return text(l) + text(r);
      const a = num(l), b = num(r);
      if (n.op === '/') { if (b === 0) return err('#DIV/0!', 'Divisão por zero.'); return a / b; }
      return n.op === '+' ? a + b : n.op === '-' ? a - b : a * b;
    }
    case 'fn': {
      if (n.name === 'IF') {
        const c = scalar(go(n.args[0]));
        if (typeof c === 'string') return err('#VALOR!', 'A condição do SE precisa ser uma comparação (verdadeira ou falsa), não um texto.');
        const yes = c === null ? false : typeof c === 'number' ? c !== 0 : c;
        return yes ? scalar(go(n.args[1])) : n.args[2] ? scalar(go(n.args[2])) : false;
      }
      if (n.name === 'IFERROR') { try { return scalar(go(n.args[0])); } catch (e) { if (e instanceof XlError) return scalar(go(n.args[1])); throw e; } }
      if (n.name === 'COUNTIF' || n.name === 'SUMIF' || n.name === 'SUMIFS') return conditional(n, go, scalar);
      if (n.name === 'VLOOKUP') return lookup(n, go, scalar);
      const nums: number[] = [];
      for (const a of n.args) {
        const o = go(a);
        if (Array.isArray(o)) { for (const v of o) if (typeof v === 'number') nums.push(v); } // texto, vazio e lógico em intervalo são ignorados
        else nums.push(num(o));
      }
      if (n.name === 'SUM') return nums.reduce((s, v) => s + v, 0);
      if (!nums.length) return err('#DIV/0!', 'Não há nenhum número para tirar a média.');
      return nums.reduce((s, v) => s + v, 0) / nums.length;
    }
  }
}

/** Refs (sem $) usadas por uma fórmula, na ordem; intervalos entram como "B2:B6". Vazio se não parseia. */
export function refsOf(formula: string): string[] {
  try {
    const t = tokenize(formula.trim().replace(/^=/, ''), isPt(formula)), out: string[] = [];
    for (let i = 0; i < t.length; i++) if (t[i].t === 'ref') {
      const r = t[i].v.replace(/\$/g, '').toUpperCase();
      if (t[i + 1]?.v === ':' && t[i + 2]?.t === 'ref') { out.push(r + ':' + t[i + 2].v.replace(/\$/g, '').toUpperCase()); i += 2; } else out.push(r);
    }
    return out;
  } catch { return []; }
}

/** Copia uma fórmula dr linhas e dc colunas: relativas andam, $ ficam. Sai do quadro = #REF!. */
export function shiftFormula(formula: string, dr: number, dc: number): string {
  const lead = formula.match(/^\s*=?/)![0], body = formula.slice(lead.length);
  const toks = tokenize(body, isPt(body));
  let out = '', at = 0;
  for (const k of toks) {
    if (k.t !== 'ref') continue;
    const r = splitRef(k.v), col = r.cAbs ? r.col : r.col + dc, row = r.rAbs ? r.row : r.row + dr;
    out += body.slice(at, k.s) + (col < 1 || col > MAXC || row < 1 ? '#REF!' : `${r.cAbs ? '$' : ''}${colName(col)}${r.rAbs ? '$' : ''}${row}`);
    at = k.e;
  }
  return lead + out + body.slice(at);
}

/** Critério do CONT.SE/SOMASE: número ou texto com operador (>, >=, <, <=, <>, =) e coringas ? e *. Maiúsculas não importam. */
export function matcher(crit: Value): (v: Value) => boolean {
  if (typeof crit === 'number' || typeof crit === 'boolean') return (v) => v === crit;
  const t = crit === null ? '' : crit;
  const m = /^(<>|<=|>=|=|<|>)?([\s\S]*)$/.exec(t)!;
  const op = m[1] ?? '=', rest = m[2];
  const asNum = rest.trim() !== '' && /^[-+]?(\d+([.,]\d*)?|[.,]\d+)$/.test(rest.trim()) ? Number(rest.trim().replace(',', '.')) : null;
  if (asNum !== null) {
    return (v) => { if (typeof v !== 'number') return op === '<>'; const d = v - asNum; return op === '=' ? d === 0 : op === '<>' ? d !== 0 : op === '<' ? d < 0 : op === '>' ? d > 0 : op === '<=' ? d <= 0 : d >= 0; };
  }
  const re = new RegExp('^' + rest.toLowerCase().replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/~?[*?]/g, (x) => x[0] === '~' ? '\\' + x[1] : x === '*' ? '[\\s\\S]*' : '[\\s\\S]') + '$');
  if (op === '=' || op === '<>') return (v) => { const hit = rest === '' ? v === null || v === '' : typeof v === 'string' && re.test(v.toLowerCase()); return op === '=' ? hit : !hit; };
  return (v) => { if (typeof v !== 'string') return false; const c = v.toLowerCase().localeCompare(rest.toLowerCase()); return op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0; };
}
function asRange(o: Out, name: string): Rng {
  if (!Array.isArray(o)) return err('#VALOR!', `${name} espera um intervalo de células (como B2:B9) neste argumento.`);
  return o as Rng;
}
function conditional(n: Extract<Node, { k: 'fn' }>, go: (x: Node) => Out, sc: (o: Out) => Value): Out {
  const label = ARITY[n.name][2];
  if (n.name === 'COUNTIF') { const r = asRange(go(n.args[0]), label), f = matcher(sc(go(n.args[1]))); return r.filter(f).length; }
  const sumFirst = n.name === 'SUMIFS';
  const pairs: [Rng, (v: Value) => boolean][] = [];
  let sums: Rng;
  if (sumFirst) {
    sums = asRange(go(n.args[0]), label);
    if ((n.args.length - 1) % 2) err('#ERRO!', 'SOMASES precisa de pares: intervalo de critério e critério.');
    for (let i = 1; i < n.args.length; i += 2) { const r = asRange(go(n.args[i]), label); if (r.length !== sums.length) err('#VALOR!', 'No SOMASES, todos os intervalos precisam ter o mesmo tamanho do intervalo de soma.'); pairs.push([r, matcher(sc(go(n.args[i + 1])))]); }
  } else {
    const r = asRange(go(n.args[0]), label); pairs.push([r, matcher(sc(go(n.args[1])))]);
    sums = n.args[2] ? asRange(go(n.args[2]), label) : r;
  }
  let total = 0;
  for (let i = 0; i < pairs[0][0].length; i++) if (pairs.every(([r, f]) => f(r[i])) && typeof sums[i] === 'number') total += sums[i] as number;
  return total;
}
function lookup(n: Extract<Node, { k: 'fn' }>, go: (x: Node) => Out, sc: (o: Out) => Value): Out {
  const key = sc(go(n.args[0])), t = asRange(go(n.args[1]), 'PROCV'), col = num(sc(go(n.args[2])));
  const cols = t.cols ?? 1, rows = t.rows ?? t.length;
  if (col < 1 || !Number.isInteger(col)) return err('#VALOR!', 'O número da coluna do PROCV precisa ser 1 ou maior.');
  if (col > cols) return err('#REF!', `O PROCV pediu a coluna ${col}, mas a tabela só tem ${cols}.`);
  const exact = n.args[3] !== undefined && (() => { const v = sc(go(n.args[3])); return v === false || v === 0; })();
  let hit = -1;
  for (let r = 0; r < rows; r++) {
    const v = t[r * cols];
    if (exact) { if (v !== null && key !== null && compare(v, key) === 0 && typeof v === typeof key) { hit = r; break; } }
    else if (v !== null && typeof v === typeof key && compare(v, key) <= 0) hit = r; else if (v !== null && typeof v === typeof key) break;
  }
  if (hit < 0) return err('#N/D', `"${text(key)}" não foi encontrado na primeira coluna da tabela${exact ? '' : ' (sem o 4º argumento, o PROCV faz busca aproximada e espera a coluna em ordem)'}.`);
  return t[hit * cols + col - 1];
}
