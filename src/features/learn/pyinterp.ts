/** Simulador restrito de Python. NÃO é o Python real: é um interpretador próprio (sem eval, sem acesso a
 *  rede, arquivos ou DOM) para o subconjunto ensinado nas fases. Tem limite de passos e de saída. */
export class PyError extends Error { constructor(public kind: string, message: string, public line = 0) { super(message); } }
class Float { constructor(public v: number) {} }
type V = number | Float | string | boolean | null | V[] | Fn;
interface Fn { fn: true; name: string; params: string[]; body: Stmt[]; }

type Tok = { t: 'num' | 'fl' | 'str' | 'fstr' | 'name' | 'op' | 'nl' | 'ind' | 'ded' | 'eof'; v: string; line: number };
const KW = new Set(['if', 'elif', 'else', 'for', 'while', 'in', 'def', 'return', 'break', 'continue', 'pass', 'and', 'or', 'not', 'True', 'False', 'None']);
const UNSUPPORTED = new Set(['import', 'from', 'class', 'lambda', 'try', 'except', 'with', 'global', 'del', 'yield', 'async', 'await', 'raise', 'assert', 'is', 'nonlocal']);

function lex(src: string): Tok[] {
  const out: Tok[] = [], stack = [0];
  const lines = src.replace(/\r/g, '').split('\n');
  let depthParen = 0;
  for (let ln = 0; ln < lines.length; ln++) {
    const L = lines[ln], line = ln + 1;
    let i = 0;
    if (depthParen === 0) {
      let col = 0;
      while (i < L.length && (L[i] === ' ' || L[i] === '\t')) { col += L[i] === '\t' ? 4 : 1; i++; }
      if (i >= L.length || L[i] === '#') continue;
      if (col > stack[stack.length - 1]) { stack.push(col); out.push({ t: 'ind', v: '', line }); }
      else while (col < stack[stack.length - 1]) { stack.pop(); out.push({ t: 'ded', v: '', line }); if (col > stack[stack.length - 1]) throw new PyError('IndentationError', 'A indentação não combina com nenhum bloco anterior.', line); }
    }
    while (i < L.length) {
      const c = L[i];
      if (c === ' ' || c === '\t') { i++; continue; }
      if (c === '#') break;
      let m: RegExpExecArray | null;
      const rest = L.slice(i);
      if ((m = /^(f?)("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/.exec(rest))) { out.push({ t: m[1] ? 'fstr' : 'str', v: unescape(m[2].slice(1, -1)), line }); i += m[0].length; continue; }
      if (/^["']/.test(rest)) throw new PyError('SyntaxError', 'Faltou fechar as aspas do texto.', line);
      if ((m = /^\d+\.\d*|^\.\d+/.exec(rest))) { out.push({ t: 'fl', v: m[0], line }); i += m[0].length; continue; }
      if ((m = /^\d+/.exec(rest))) { out.push({ t: 'num', v: m[0], line }); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_À-ÿ][A-Za-z_À-ÿ0-9]*/.exec(rest))) { out.push({ t: 'name', v: m[0], line }); i += m[0].length; continue; }
      if ((m = /^(\*\*=|\/\/=|\*\*|\/\/|==|!=|<=|>=|\+=|-=|\*=|\/=|%=|[-+*/%<>=()[\],:.])/.exec(rest))) {
        if ('([' .includes(m[0])) depthParen++; if (')]'.includes(m[0])) depthParen = Math.max(0, depthParen - 1);
        out.push({ t: 'op', v: m[0], line }); i += m[0].length; continue;
      }
      throw new PyError('SyntaxError', `Caractere não reconhecido: ${c}`, line);
    }
    if (depthParen === 0) out.push({ t: 'nl', v: '', line });
  }
  while (stack.length > 1) { stack.pop(); out.push({ t: 'ded', v: '', line: lines.length }); }
  out.push({ t: 'eof', v: '', line: lines.length });
  return out;
}
const unescape = (s: string) => s.replace(/\\(n|t|\\|'|")/g, (_, c) => (c === 'n' ? '\n' : c === 't' ? '\t' : c));

type Expr =
  | { k: 'lit'; v: V } | { k: 'name'; n: string } | { k: 'list'; items: Expr[] } | { k: 'fstr'; src: string }
  | { k: 'un'; op: string; x: Expr } | { k: 'bin'; op: string; l: Expr; r: Expr } | { k: 'cmp'; first: Expr; rest: [string, Expr][] }
  | { k: 'bool'; op: 'and' | 'or'; l: Expr; r: Expr } | { k: 'call'; f: Expr; args: Expr[]; kw: Record<string, Expr> }
  | { k: 'idx'; x: Expr; i: Expr } | { k: 'attr'; x: Expr; n: string };
type Stmt = { line: number } & (
  | { s: 'expr'; e: Expr } | { s: 'assign'; target: Expr; e: Expr; op?: string }
  | { s: 'if'; arms: [Expr, Stmt[]][]; other: Stmt[] } | { s: 'while'; c: Expr; body: Stmt[] }
  | { s: 'for'; v: string; it: Expr; body: Stmt[] } | { s: 'def'; name: string; params: string[]; body: Stmt[] }
  | { s: 'ret'; e?: Expr } | { s: 'break' } | { s: 'continue' } | { s: 'pass' });

function parse(src: string): Stmt[] {
  const toks = lex(src); let p = 0;
  const pk = () => toks[p];
  const isOp = (v: string) => toks[p].t === 'op' && toks[p].v === v;
  const isKw = (v: string) => toks[p].t === 'name' && toks[p].v === v;
  const fail = (m: string): never => { throw new PyError('SyntaxError', m, pk().line); };
  const eatOp = (v: string) => { if (!isOp(v)) fail(`Esperava "${v}".`); p++; };
  function block(): Stmt[] {
    eatOp(':');
    if (pk().t !== 'nl') fail('Depois de ":" a linha seguinte deve ser o bloco indentado.');
    p++;
    if (pk().t !== 'ind') throw new PyError('IndentationError', 'Esperava um bloco indentado depois dos dois-pontos.', pk().line);
    p++;
    const body: Stmt[] = [];
    while (pk().t !== 'ded' && pk().t !== 'eof') body.push(stmt());
    if (pk().t === 'ded') p++;
    return body;
  }
  function stmt(): Stmt {
    const t = pk(), line = t.line;
    if (t.t === 'name' && UNSUPPORTED.has(t.v)) throw new PyError('NotSupported', `"${t.v}" não é suportado neste simulador.`, line);
    if (isKw('if')) {
      p++; const arms: [Expr, Stmt[]][] = []; const c = expr(); arms.push([c, block()]); let other: Stmt[] = [];
      while (isKw('elif')) { p++; const c2 = expr(); arms.push([c2, block()]); }
      if (isKw('else')) { p++; other = block(); }
      return { s: 'if', arms, other, line };
    }
    if (isKw('while')) { p++; const c = expr(); return { s: 'while', c, body: block(), line }; }
    if (isKw('for')) { p++; const v = pk(); if (v.t !== 'name') fail('Depois de for vem o nome da variável.'); p++; if (!isKw('in')) fail('Faltou "in" no for.'); p++; const it = expr(); return { s: 'for', v: v.v, it, body: block(), line }; }
    if (isKw('def')) {
      p++; const n = pk(); if (n.t !== 'name') fail('Depois de def vem o nome da função.'); p++; eatOp('(');
      const params: string[] = [];
      while (!isOp(')')) { const a = pk(); if (a.t !== 'name') fail('Parâmetro inválido.'); params.push(a.v); p++; if (isOp(',')) p++; else break; }
      eatOp(')'); return { s: 'def', name: n.v, params, body: block(), line };
    }
    let s: Stmt;
    if (isKw('return')) { p++; s = pk().t === 'nl' ? { s: 'ret', line } : { s: 'ret', e: expr(), line }; }
    else if (isKw('break')) { p++; s = { s: 'break', line }; } else if (isKw('continue')) { p++; s = { s: 'continue', line }; } else if (isKw('pass')) { p++; s = { s: 'pass', line }; }
    else {
      const e = expr();
      const o = pk();
      if (o.t === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '//=', '**='].includes(o.v)) {
        if (e.k !== 'name' && e.k !== 'idx') fail('Só dá para atribuir a uma variável ou a uma posição da lista.');
        p++; s = { s: 'assign', target: e, e: expr(), op: o.v === '=' ? undefined : o.v.slice(0, -1), line };
      } else s = { s: 'expr', e, line };
    }
    if (pk().t !== 'nl' && pk().t !== 'eof') fail(`Não esperava "${pk().v}" aqui. Uma instrução por linha.`);
    if (pk().t === 'nl') p++;
    return s;
  }
  function expr(): Expr { return or(); }
  function or(): Expr { let l = and(); while (isKw('or')) { p++; l = { k: 'bool', op: 'or', l, r: and() }; } return l; }
  function and(): Expr { let l = not(); while (isKw('and')) { p++; l = { k: 'bool', op: 'and', l, r: not() }; } return l; }
  function not(): Expr { if (isKw('not')) { p++; return { k: 'un', op: 'not', x: not() }; } return cmp(); }
  function cmp(): Expr {
    const first = add(); const rest: [string, Expr][] = [];
    for (;;) {
      const t = pk();
      if (t.t === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(t.v)) { p++; rest.push([t.v, add()]); }
      else if (isKw('in')) { p++; rest.push(['in', add()]); }
      else if (isKw('not') && toks[p + 1]?.v === 'in') { p += 2; rest.push(['not in', add()]); }
      else break;
    }
    return rest.length ? { k: 'cmp', first, rest } : first;
  }
  function add(): Expr { let l = mul(); while (isOp('+') || isOp('-')) { const op = pk().v; p++; l = { k: 'bin', op, l, r: mul() }; } return l; }
  function mul(): Expr { let l = unary(); while (isOp('*') || isOp('/') || isOp('//') || isOp('%')) { const op = pk().v; p++; l = { k: 'bin', op, l, r: unary() }; } return l; }
  function unary(): Expr { if (isOp('-') || isOp('+')) { const op = pk().v; p++; return { k: 'un', op, x: unary() }; } return pow(); }
  function pow(): Expr { const b = post(); if (isOp('**')) { p++; return { k: 'bin', op: '**', l: b, r: unary() }; } return b; }
  function post(): Expr {
    let x = atom();
    for (;;) {
      if (isOp('(')) {
        p++; const args: Expr[] = [], kw: Record<string, Expr> = {};
        while (!isOp(')')) {
          if (pk().t === 'name' && toks[p + 1]?.v === '=' && toks[p + 1].t === 'op') { const n = pk().v; p += 2; kw[n] = expr(); } else args.push(expr());
          if (isOp(',')) p++; else break;
        }
        eatOp(')'); x = { k: 'call', f: x, args, kw };
      } else if (isOp('[')) { p++; const i = expr(); if (isOp(':')) fail('Fatiamento (a[1:3]) não é suportado neste simulador.'); eatOp(']'); x = { k: 'idx', x, i }; }
      else if (isOp('.')) { p++; const n = pk(); if (n.t !== 'name') fail('Depois do ponto vem um nome.'); p++; x = { k: 'attr', x, n: n.v }; }
      else return x;
    }
  }
  function atom(): Expr {
    const t = pk(); p++;
    if (t.t === 'num') return { k: 'lit', v: Number(t.v) };
    if (t.t === 'fl') return { k: 'lit', v: new Float(Number(t.v)) };
    if (t.t === 'str') { let s = t.v; while (pk().t === 'str') { s += pk().v; p++; } return { k: 'lit', v: s }; }
    if (t.t === 'fstr') return { k: 'fstr', src: t.v };
    if (t.t === 'name') {
      if (t.v === 'True') return { k: 'lit', v: true }; if (t.v === 'False') return { k: 'lit', v: false }; if (t.v === 'None') return { k: 'lit', v: null };
      if (UNSUPPORTED.has(t.v)) throw new PyError('NotSupported', `"${t.v}" não é suportado neste simulador.`, t.line);
      if (KW.has(t.v)) throw new PyError('SyntaxError', `Palavra "${t.v}" fora do lugar.`, t.line);
      return { k: 'name', n: t.v };
    }
    if (t.t === 'op' && t.v === '(') { const e = expr(); if (isOp(',')) fail('Tuplas não são suportadas neste simulador.'); eatOp(')'); return e; }
    if (t.t === 'op' && t.v === '[') { const items: Expr[] = []; while (!isOp(']')) { items.push(expr()); if (isOp(',')) p++; else break; } eatOp(']'); return { k: 'list', items }; }
    throw new PyError('SyntaxError', t.t === 'eof' || t.t === 'nl' ? 'A linha terminou antes da hora (falta fechar algo ou completar a expressão).' : `Não esperava "${t.v || t.t}" aqui.`, t.line);
  }
  const prog: Stmt[] = [];
  while (pk().t !== 'eof') { if (pk().t === 'ind') throw new PyError('IndentationError', 'Indentação inesperada.', pk().line); prog.push(stmt()); }
  return prog;
}

class Break {} class Continue {} class Return { constructor(public v: V) {} }
const isF = (v: V): v is Float => v instanceof Float;
const isInt = (v: V): v is number => typeof v === 'number';
const isNum = (v: V) => isInt(v) || isF(v);
const nv = (v: V) => (isF(v) ? v.v : (v as number));
const typeName = (v: V): string => v === null ? 'NoneType' : typeof v === 'boolean' ? 'bool' : isInt(v) ? 'int' : isF(v) ? 'float' : typeof v === 'string' ? 'str' : Array.isArray(v) ? 'list' : 'function';
function fmtFloat(x: number): string {
  if (Number.isNaN(x)) return 'nan'; if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
  if (Number.isInteger(x) && Math.abs(x) < 1e16) return x.toFixed(1);
  let s = String(x);
  if (/e/.test(s)) s = s.replace(/e([+-])(\d)$/, 'e$10$2');
  return s;
}
export function pyStr(v: V): string {
  if (v === null) return 'None'; if (v === true) return 'True'; if (v === false) return 'False';
  if (isF(v)) return fmtFloat(v.v); if (typeof v === 'string') return v;
  if (Array.isArray(v)) return '[' + v.map(pyRepr).join(', ') + ']';
  if (typeof v === 'object') return `<function ${v.name}>`;
  return String(v);
}
const pyRepr = (v: V): string => typeof v === 'string' ? `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : pyStr(v);
const truthy = (v: V) => v === null ? false : typeof v === 'boolean' ? v : isNum(v) ? nv(v) !== 0 : typeof v === 'string' ? v.length > 0 : Array.isArray(v) ? v.length > 0 : true;
function eq(a: V, b: V): boolean {
  if (isNum(a) && isNum(b)) return nv(a) === nv(b);
  if (typeof a === 'boolean' && isNum(b)) return Number(a) === nv(b); if (typeof b === 'boolean' && isNum(a)) return Number(b) === nv(a);
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => eq(x, b[i]));
  return a === b;
}
function roundHalfEven(x: number, nd: number): number {
  const f = 10 ** nd, y = x * f, r = Math.round(y);
  return (Math.abs(y % 1) === 0.5 ? 2 * Math.round(y / 2) : r) / f;
}

export interface RunOptions { maxSteps?: number; maxOutput?: number; maxDepth?: number; inputs?: string[]; /** registra as variáveis ao fim de cada volta de laço (derivado da execução real) */ trace?: boolean }
/** Uma volta de laço: o número da volta e o valor de cada variável simples logo depois dela. */
export interface TraceRow { loop: number; iteration: number; vars: Record<string, string> }
export interface RunResult { ok: boolean; output: string; error?: { kind: string; message: string; line: number }; steps: number; trace?: TraceRow[] }

/** Executa `code`. Devolve o que o programa imprimiu (print) ou o erro, no estilo do Python. */
export function runPython(code: string, opts: RunOptions = {}): RunResult {
  const maxSteps = opts.maxSteps ?? 200_000, maxOut = opts.maxOutput ?? 20_000, maxDepth = opts.maxDepth ?? 60;
  let steps = 0, out = '', depth = 0, cur = 0;
  const inputs = [...(opts.inputs ?? [])];
  const err = (kind: string, m: string): never => { throw new PyError(kind, m, cur); };
  const tick = () => { if (++steps > maxSteps) err('TimeoutError', 'O programa passou do limite de passos do simulador (talvez um laço que nunca termina).'); };
  const globals = new Map<string, V>();
  const trace: TraceRow[] = []; let loops = 0;
  const snap = (env: Map<string, V>, loop: number, iteration: number) => { if (!opts.trace || trace.length >= 200) return; const vars: Record<string, string> = {}; for (const [k, v] of env) if (!(v && typeof v === 'object' && !Array.isArray(v) && 'fn' in v)) vars[k] = pyRepr(v); trace.push({ loop, iteration, vars }); };
  const write = (s: string) => { out += s; if (out.length > maxOut) err('OutputLimit', 'O programa imprimiu texto demais.'); };

  const builtins: Record<string, (args: V[], kw: Record<string, V>) => V> = {
    print: (a, kw) => { write(a.map(pyStr).join(kw.sep === undefined ? ' ' : String(kw.sep)) + (kw.end === undefined ? '\n' : String(kw.end))); return null; },
    len: ([x]) => { if (typeof x === 'string' || Array.isArray(x)) return x.length; return err('TypeError', `len() não funciona com ${typeName(x)}.`); },
    int: ([x]) => { if (isNum(x)) return Math.trunc(nv(x)); if (typeof x === 'boolean') return Number(x); if (typeof x === 'string' && /^\s*[-+]?\d+\s*$/.test(x)) return parseInt(x, 10); return err('ValueError', `int() não consegue converter ${pyRepr(x)}.`); },
    float: ([x]) => { if (isNum(x)) return new Float(nv(x)); if (typeof x === 'string' && /^\s*[-+]?(\d+\.?\d*|\.\d+)\s*$/.test(x)) return new Float(parseFloat(x)); return err('ValueError', `float() não consegue converter ${pyRepr(x)}.`); },
    str: ([x]) => pyStr(x),
    bool: ([x]) => truthy(x),
    abs: ([x]) => { if (!isNum(x)) return err('TypeError', 'abs() espera um número.'); return isF(x) ? new Float(Math.abs(x.v)) : Math.abs(x as number); },
    round: ([x, n]) => { if (!isNum(x)) return err('TypeError', 'round() espera um número.'); if (n === undefined) return Math.round(roundHalfEven(nv(x), 0)); return new Float(roundHalfEven(nv(x), nv(n))); },
    sum: ([x]) => { if (!Array.isArray(x)) return err('TypeError', 'sum() espera uma lista.'); let t = 0, fl = false; for (const v of x) { if (!isNum(v)) err('TypeError', 'sum() só soma números.'); if (isF(v)) fl = true; t += nv(v); } return fl ? new Float(t) : t; },
    min: (a) => ext(a, -1), max: (a) => ext(a, 1),
    range: (a) => { const n = a.map((x) => { if (!isInt(x)) err('TypeError', 'range() espera números inteiros.'); return x as number; }); const [s, e, st] = n.length === 1 ? [0, n[0], 1] : [n[0], n[1], n[2] ?? 1]; if (st === 0) err('ValueError', 'O passo do range() não pode ser 0.'); const r: V[] = []; for (let i = s; st > 0 ? i < e : i > e; i += st) { r.push(i); tick(); } return r; },
    type: ([x]) => `<class '${typeName(x)}'>`,
    sorted: ([x]) => { if (!Array.isArray(x)) return err('TypeError', 'sorted() espera uma lista.'); return [...x].sort(cmpV); },
    input: ([prompt]) => { if (prompt !== undefined) write(pyStr(prompt)); const v = inputs.shift(); if (v === undefined) return err('EOFError', 'O programa pediu um input(), mas não há entrada disponível neste exercício.'); return v; },
  };
  function ext(a: V[], dir: 1 | -1): V { const xs = a.length === 1 && Array.isArray(a[0]) ? a[0] : a; if (!xs.length) return err('ValueError', 'Não há valores para comparar.'); return xs.reduce((m, v) => (cmpV(v, m) * dir > 0 ? v : m)); }
  function cmpV(a: V, b: V): number {
    if (isNum(a) && isNum(b)) return nv(a) - nv(b);
    if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
    return err('TypeError', `Não dá para comparar ${typeName(a)} com ${typeName(b)}.`);
  }
  function lookup(n: string, env: Map<string, V>): V {
    if (env.has(n)) return env.get(n)!; if (globals.has(n)) return globals.get(n)!;
    if (Object.hasOwn(builtins, n)) return { fn: true, name: n, params: [], body: [] } as Fn;
    return err('NameError', `O nome "${n}" não existe: confira a grafia ou se ele foi criado antes de ser usado.`);
  }
  function arith(op: string, a: V, b: V): V {
    if (op === '+') { if (typeof a === 'string' && typeof b === 'string') return a + b; if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b]; }
    if (op === '*') { if (typeof a === 'string' && isInt(b)) return a.repeat(Math.max(0, b)); if (isInt(a) && typeof b === 'string') return b.repeat(Math.max(0, a)); }
    if (typeof a === 'boolean') a = Number(a); if (typeof b === 'boolean') b = Number(b);
    if (!isNum(a) || !isNum(b)) return err('TypeError', `Não dá para usar "${op}" entre ${typeName(a)} e ${typeName(b)}.${(typeof a === 'string' && isNum(b)) || (typeof b === 'string' && isNum(a)) ? ' Dica: converta com int() ou str().' : ''}`);
    const fl = isF(a) || isF(b), x = nv(a), y = nv(b);
    const mk = (r: number) => (fl ? new Float(r) : r);
    switch (op) {
      case '+': return mk(x + y); case '-': return mk(x - y); case '*': return mk(x * y);
      case '/': if (y === 0) return err('ZeroDivisionError', 'Divisão por zero.'); return new Float(x / y);
      case '//': if (y === 0) return err('ZeroDivisionError', 'Divisão por zero.'); return mk(Math.floor(x / y));
      case '%': if (y === 0) return err('ZeroDivisionError', 'Resto da divisão por zero.'); return mk(x - Math.floor(x / y) * y);
      case '**': return fl || y < 0 ? new Float(x ** y) : x ** y;
    }
    return err('SyntaxError', `Operador ${op} desconhecido.`);
  }
  function fstring(src: string, env: Map<string, V>): string {
    return src.replace(/\{([^{}]*)\}/g, (_, inner: string) => {
      const [e, spec] = inner.split(/:(?![^[]*\])/);
      const v = evalE(parseExprOnly(e), env);
      if (spec) { const m = /^\.(\d+)f$/.exec(spec.trim()); if (m && isNum(v)) return nv(v).toFixed(Number(m[1])); err('NotSupported', `Formato {${spec}} não é suportado (use .2f).`); }
      return pyStr(v);
    });
  }
  const exprCache = new Map<string, Expr>();
  function parseExprOnly(s: string): Expr { let e = exprCache.get(s); if (!e) { const st = parse(s.trim()); if (st.length !== 1 || st[0].s !== 'expr') err('SyntaxError', `Expressão inválida dentro do f-string: {${s}}`); e = (st[0] as Extract<Stmt, { s: 'expr' }>).e; exprCache.set(s, e); } return e; }
  function methodOf(x: V, n: string, args: V[]): V {
    if (Array.isArray(x)) { if (n === 'append') { x.push(args[0]); return null; } if (n === 'pop') { if (!x.length) err('IndexError', 'pop de lista vazia.'); return x.pop()!; } if (n === 'sort') { x.sort(cmpV); return null; } if (n === 'count') return x.filter((v) => eq(v, args[0])).length; if (n === 'index') { const i = x.findIndex((v) => eq(v, args[0])); if (i < 0) err('ValueError', `${pyRepr(args[0])} não está na lista.`); return i; } }
    if (typeof x === 'string') { if (n === 'upper') return x.toUpperCase(); if (n === 'lower') return x.toLowerCase(); if (n === 'strip') return x.trim(); if (n === 'title') return x.replace(/\b\p{L}/gu, (c) => c.toUpperCase()); if (n === 'split') return args.length ? x.split(String(args[0])) : x.trim().split(/\s+/).filter(Boolean); if (n === 'replace') return x.split(String(args[0])).join(String(args[1])); if (n === 'startswith') return x.startsWith(String(args[0])); if (n === 'join') { const l = args[0]; if (!Array.isArray(l) || l.some((v) => typeof v !== 'string')) err('TypeError', 'join() espera uma lista de textos.'); return (l as string[]).join(x); } if (n === 'count') return x.split(String(args[0])).length - 1; }
    return err('AttributeError', `${typeName(x)} não tem o método "${n}" neste simulador.`);
  }
  function evalE(e: Expr, env: Map<string, V>): V {
    tick();
    switch (e.k) {
      case 'lit': return e.v;
      case 'name': return lookup(e.n, env);
      case 'list': return e.items.map((i) => evalE(i, env));
      case 'fstr': return fstring(e.src, env);
      case 'un': { const v = evalE(e.x, env); if (e.op === 'not') return !truthy(v); if (!isNum(v) && typeof v !== 'boolean') return err('TypeError', `Sinal "${e.op}" não funciona com ${typeName(v)}.`); const n = typeof v === 'boolean' ? Number(v) : v; return e.op === '-' ? (isF(n) ? new Float(-n.v) : -(n as number)) : n; }
      case 'bin': return arith(e.op, evalE(e.l, env), evalE(e.r, env));
      case 'bool': { const l = evalE(e.l, env); return e.op === 'and' ? (truthy(l) ? evalE(e.r, env) : l) : truthy(l) ? l : evalE(e.r, env); }
      case 'cmp': {
        let l = evalE(e.first, env);
        for (const [op, re] of e.rest) {
          const r = evalE(re, env); let ok: boolean;
          if (op === '==') ok = eq(l, r); else if (op === '!=') ok = !eq(l, r);
          else if (op === 'in' || op === 'not in') { const has = typeof r === 'string' ? typeof l === 'string' && r.includes(l) : Array.isArray(r) ? r.some((v) => eq(v, l)) : err('TypeError', 'O operador in espera texto ou lista.'); ok = op === 'in' ? has : !has; }
          else { const c = cmpV(l, r); ok = op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0; }
          if (!ok) return false; l = r;
        }
        return true;
      }
      case 'idx': { const x = evalE(e.x, env), i = evalE(e.i, env); if (!isInt(i)) return err('TypeError', 'O índice precisa ser um inteiro.'); if (typeof x !== 'string' && !Array.isArray(x)) return err('TypeError', `${typeName(x)} não aceita índice.`); const j = i < 0 ? x.length + i : i; if (j < 0 || j >= x.length) return err('IndexError', `Posição ${i} fora do tamanho (${x.length}). A primeira posição é 0.`); return typeof x === 'string' ? x[j] : x[j]; }
      case 'attr': return err('AttributeError', `Use ${e.n}() com parênteses.`);
      case 'call': {
        const args = e.args.map((a) => evalE(a, env)), kw: Record<string, V> = {}; for (const [k, v] of Object.entries(e.kw)) kw[k] = evalE(v, env);
        if (e.f.k === 'attr') return methodOf(evalE(e.f.x, env), e.f.n, args);
        if (e.f.k !== 'name') return err('TypeError', 'Isso não é uma função.');
        const f = lookup(e.f.n, env);
        if (typeof f !== 'object' || f === null || Array.isArray(f) || isF(f)) return err('TypeError', `"${e.f.n}" não é uma função.`);
        if (f.body.length === 0 && Object.hasOwn(builtins, f.name) && !globals.has(f.name)) return builtins[f.name](args, kw);
        if (args.length !== f.params.length) return err('TypeError', `${f.name}() espera ${f.params.length} argumento(s) e recebeu ${args.length}.`);
        if (++depth > maxDepth) err('RecursionError', 'Funções chamando umas às outras fundo demais.');
        const local = new Map<string, V>(); f.params.forEach((p, i) => local.set(p, args[i]));
        try { exec(f.body, local, true); } catch (x) { if (x instanceof Return) { depth--; return x.v; } depth--; throw x; }
        depth--; return null;
      }
    }
  }
  function assign(t: Expr, v: V, env: Map<string, V>, inFn: boolean) {
    if (t.k === 'name') { (inFn ? env : globals).set(t.n, v); if (!inFn) env.set(t.n, v); return; }
    if (t.k === 'idx') { const x = evalE(t.x, env), i = evalE(t.i, env); if (!Array.isArray(x)) return err('TypeError', 'Só listas aceitam troca de posição.'); if (!isInt(i)) return err('TypeError', 'O índice precisa ser um inteiro.'); const j = i < 0 ? x.length + i : i; if (j < 0 || j >= x.length) return err('IndexError', `Posição ${i} fora da lista.`); x[j] = v; }
  }
  function exec(body: Stmt[], env: Map<string, V>, inFn: boolean) {
    for (const st of body) {
      cur = st.line; tick();
      switch (st.s) {
        case 'expr': evalE(st.e, env); break;
        case 'assign': { let v = evalE(st.e, env); if (st.op) v = arith(st.op, evalE(st.target, env), v); assign(st.target, v, env, inFn); break; }
        case 'if': { let done = false; for (const [c, b] of st.arms) if (truthy(evalE(c, env))) { exec(b, env, inFn); done = true; break; } if (!done) exec(st.other, env, inFn); break; }
        case 'while': { const lid = ++loops; let it2 = 0; while (truthy(evalE(st.c, env))) { it2++; try { exec(st.body, env, inFn); } catch (x) { if (x instanceof Break) break; if (x instanceof Continue) { snap(env, lid, it2); tick(); continue; } throw x; } snap(env, lid, it2); tick(); } break; }
        case 'for': { const it = evalE(st.it, env); const list = typeof it === 'string' ? [...it] : Array.isArray(it) ? [...it] : err('TypeError', 'O for precisa percorrer uma lista, um texto ou um range().'); const lid = ++loops; let it2 = 0; for (const x of list) { assign({ k: 'name', n: st.v }, x, env, inFn); it2++; try { exec(st.body, env, inFn); } catch (y) { if (y instanceof Break) break; if (y instanceof Continue) { snap(env, lid, it2); continue; } throw y; } snap(env, lid, it2); tick(); } break; }
        case 'def': { const fn: Fn = { fn: true, name: st.name, params: st.params, body: st.body }; globals.set(st.name, fn); env.set(st.name, fn); break; }
        case 'ret': if (!inFn) err('SyntaxError', '"return" só vale dentro de uma função.'); throw new Return(st.e ? evalE(st.e, env) : null);
        case 'break': throw new Break(); case 'continue': throw new Continue(); case 'pass': break;
      }
    }
  }
  try {
    const prog = parse(code);
    exec(prog, globals, false);
    return { ok: true, output: out, steps, trace: opts.trace ? trace : undefined };
  } catch (e) {
    if (e instanceof PyError) return { ok: false, output: out, error: { kind: e.kind, message: e.message, line: e.line || cur }, steps, trace: opts.trace ? trace : undefined };
    if (e instanceof Break || e instanceof Continue) return { ok: false, output: out, error: { kind: 'SyntaxError', message: '"break"/"continue" só valem dentro de um laço.', line: cur }, steps };
    throw e;
  }
}
