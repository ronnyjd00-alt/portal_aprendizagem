import { describe, expect, it } from 'vitest';
import { runPython } from '../src/features/learn/pyinterp';

const out = (c: string, o = {}) => { const r = runPython(c, o); return r.ok ? r.output : `${r.error!.kind}: ${r.error!.message}`; };

describe('simulador de Python: saída, tipos e operações', () => {
  it('print, tipos e formatação como no Python', () => {
    expect(out('print("Olá", 42, 3.5, True, None)')).toBe('Olá 42 3.5 True None\n');
    expect(out('print(10/2, 7//2, -7//2, 7%3, -7%3, 2**10, 2**-1)')).toBe('5.0 3 -4 1 2 1024 0.5\n');
    expect(out('print(0.1+0.2)')).toBe('0.30000000000000004\n');
    expect(out('print(type(1), type(1.0), type("a"), type(True), type([]))')).toBe("<class 'int'> <class 'float'> <class 'str'> <class 'bool'> <class 'list'>\n");
    expect(out('print("a", "b", sep="-", end="!")')).toBe('a-b!');
    expect(out('print(round(2.5), round(3.5), round(3.14159, 2), int(7.9), float(3), str(5)+"x")')).toBe('2 4 3.14 7 3.0 5x\n');
  });
  it('variáveis, texto e f-strings', () => {
    expect(out('n = "Ana"\nidade = 30\nprint(f"{n} tem {idade} anos, {idade/4:.1f}")')).toBe('Ana tem 30 anos, 7.5\n');
    expect(out('s = "python"\nprint(s.upper(), s[0], s[-1], len(s), "th" in s, s * 2)')).toBe('PYTHON p n 6 True pythonpython\n');
    expect(out('x = 5\nx += 2\nx *= 3\nprint(x)')).toBe('21\n');
  });
  it('condições, comparações e lógica', () => {
    expect(out('n = 7\nif n > 10:\n    print("alto")\nelif n >= 5:\n    print("médio")\nelse:\n    print("baixo")')).toBe('médio\n');
    expect(out('print(1 < 2 < 3, 3 == 3.0, "a" != "b", not False, 1 and 0, 0 or "x")')).toBe('True True True True 0 x\n');
  });
  it('listas, laços e funções', () => {
    expect(out('l = [3, 1, 2]\nl.append(9)\nl[0] = 5\nprint(l, len(l), sum(l), max(l), min(l), sorted(l))')).toBe('[5, 1, 2, 9] 4 17 9 1 [1, 2, 5, 9]\n');
    expect(out('t = 0\nfor i in range(1, 5):\n    t += i\nprint(t)')).toBe('10\n');
    expect(out('i = 0\nwhile True:\n    i += 1\n    if i == 3:\n        break\nprint(i)')).toBe('3\n');
    expect(out('def dobro(x):\n    return x * 2\nprint(dobro(4), dobro("a"))')).toBe('8 aa\n');
    expect(out('def fat(n):\n    if n <= 1:\n        return 1\n    return n * fat(n - 1)\nprint(fat(5))')).toBe('120\n');
    expect(out('for c in "ab":\n    print(c)')).toBe('a\nb\n');
    expect(out('x = 1\ndef f():\n    return x + 1\nprint(f())')).toBe('2\n');
  });
});

describe('erros claros no estilo do Python', () => {
  it.each([
    ['print(x)', /NameError.*"x"/], ['print(1/0)', /ZeroDivisionError/], ['print("a"+1)', /TypeError.*int\(\) ou str\(\)/], ['l=[1]\nprint(l[3])', /IndexError.*0/],
    ['print("oi"', /SyntaxError/], ['if True:\nprint(1)', /IndentationError/], ['x = int("abc")', /ValueError/], ['import os', /NotSupported/],
    ['print(f(1))\ndef f(a):\n    return a', /NameError/], ['def f(a):\n    return a\nprint(f())', /TypeError.*1 argumento/], ['for i in 5:\n    pass', /TypeError/],
    ['x = "abc', /SyntaxError.*aspas/], ['print(l)', /NameError/], ['a = [1,2]\nprint(a[1:2])', /fatiamento|Fatiamento/i],
  ])('%s', (code, re) => { expect(out(code)).toMatch(re); });
  it('informa a linha do erro', () => { const r = runPython('a = 1\nb = 2\nprint(a/0)'); expect(r.error?.line).toBe(3); });
  it('saída parcial é preservada antes do erro', () => { const r = runPython('print(1)\nprint(x)'); expect(r.output).toBe('1\n'); expect(r.ok).toBe(false); });
});

describe('limites e segurança', () => {
  it('laço infinito para por limite de passos, sem travar', () => {
    const r = runPython('while True:\n    pass', { maxSteps: 5000 });
    expect(r.ok).toBe(false); expect(r.error?.kind).toBe('TimeoutError');
    expect(runPython('x = range(100000000)', { maxSteps: 5000 }).error?.kind).toBe('TimeoutError');
  });
  it('recursão infinita e saída enorme são contidas', () => {
    expect(runPython('def f(n):\n    return f(n+1)\nf(0)').error?.kind).toBe('RecursionError');
    expect(runPython('while True:\n    print("x"*100)', { maxOutput: 1000 }).error?.kind).toBe('OutputLimit');
  });
  it('não acessa JavaScript: nomes perigosos não existem e nada é avaliado com eval', () => {
    for (const c of ['print(globalThis)', 'print(process)', 'print(document)', 'print(constructor)', '__import__("os")', 'open("x")', 'eval("1")', 'exec("1")'])
      expect(runPython(c).ok, c).toBe(false);
    expect(runPython('x = "".constructor').ok).toBe(false);
    expect(runPython('print({}.__class__)').ok).toBe(false);
  });
  it('input só com entradas fornecidas', () => {
    expect(out('n = input("nome? ")\nprint("oi", n)', { inputs: ['Ana'] })).toBe('nome? oi Ana\n');
    expect(out('input()')).toMatch(/EOFError/);
  });
});
