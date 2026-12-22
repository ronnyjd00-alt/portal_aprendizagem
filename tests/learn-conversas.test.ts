import { describe, expect, it } from 'vitest';
import { gradeProduce, solveDialogue, soft } from '../src/features/learn/grade';
import { allTracks } from '../src/features/learn/catalog';
import type { Activity, Produce } from '../src/features/learn/types';

const phases = (id: string) => allTracks().find((t) => t.id === id)!.worlds.flatMap((w) => w.phases);
type Dlg = Extract<Activity, { kind: 'dialogue' }>;
const dialogs = ['english', 'spanish'].flatMap((t) => phases(t).flatMap((p) => p.activities)).filter((a): a is Dlg => a.kind === 'dialogue');
const writes = (d: Dlg): Produce[] => d.nodes.flatMap((n) => (n.write ? [n.write] : []));
const standalone = ['english', 'spanish'].flatMap((t) => phases(t).flatMap((p) => p.activities)).filter((a): a is Extract<Activity, { kind: 'write' }> => a.kind === 'write');
const ok = (p: Produce, t: string) => gradeProduce(p, t).ok;
const W = (id: string) => (dialogs.flatMap(writes).find(() => true), dialogs.find((d) => d.id === id)!);
const node = (id: string, nid: string) => W(id).nodes.find((n) => n.id === nid)!.write!;

describe('conversas ramificadas: estrutura', () => {
  it('há 2 conversas por idioma e 1 situação inédita escrita por idioma', () => {
    expect(dialogs.map((d) => d.id).sort()).toEqual(['en-10-a', 'en-9-a', 'es-10-a', 'es-9-a']);
    expect(standalone.map((a) => a.id).sort()).toEqual(['en-10-b', 'es-10-b']);
  });
  it('todo nó tem saída certa, destinos existem, tudo é alcançável e os caminhos terminam', () => {
    for (const d of dialogs) {
      const ids = new Set(d.nodes.map((n) => n.id)); expect(ids.has(d.start)).toBe(true);
      const seen = new Set<string>(); const walk = (id: string, depth = 0) => { expect(depth).toBeLessThan(20); if (seen.has(id)) return; seen.add(id); const n = d.nodes.find((x) => x.id === id)!; expect(n, id).toBeTruthy();
        if (n.choices) { expect(n.choices.some((c) => c.ok), d.id + id).toBe(true); expect(new Set(n.choices.map((c) => c.text)).size).toBe(n.choices.length); for (const c of n.choices) { expect(c.why.length, d.id + id).toBeGreaterThan(10); if (c.ok) { const nx = c.next ?? n.next; if (nx) { expect(ids.has(nx)).toBe(true); walk(nx, depth + 1); } } } }
        else { expect(n.write, d.id + id).toBeTruthy(); if (n.next) walk(n.next, depth + 1); } };
      walk(d.start);
      expect([...ids].filter((i) => !seen.has(i)), d.id + ' nós inalcançáveis').toEqual([]);
    }
  });
  it('as duas ramificações da conversa 1 existem e mudam a agenda; caminhos chegam ao fim', () => {
    for (const id of ['en-9-a', 'es-9-a']) {
      const d = W(id), a = solveDialogue(d, 0), b = solveDialogue(d, 1);
      expect(a.ok && b.ok).toBe(true); expect(a.path).not.toEqual(b.path); expect(a.task).not.toEqual(b.task);
      expect(a.task.Dia).toBe('quinta'); expect(b.task.Hora).toBe('16h');
    }
    for (const id of ['en-10-a', 'es-10-a']) { const d = W(id); expect(solveDialogue(d, 0).ok).toBe(true); expect(solveDialogue(d, 1).path).not.toEqual(solveDialogue(d, 0).path); expect(solveDialogue(d, 0).task.Situação).toMatch(/8/); }
  });
  it('respostas erradas de compreensão explicam o que o interlocutor entendeu, em português', () => {
    for (const d of dialogs) for (const n of d.nodes) for (const c of n.choices ?? []) if (!c.ok) expect(c.why.length, d.id).toBeGreaterThan(15);
  });
});

describe('avaliação por intenção (escrita curta)', () => {
  it('toda resposta de referência é aceita', () => {
    for (const p of [...dialogs.flatMap(writes), ...standalone.map((a) => a.produce)]) for (const e of p.examples) expect(gradeProduce(p, e).ok, e).toBe(true);
  });
  it('variações corretas: caixa, pontuação, contrações, outra ordem, sem acento', () => {
    const en = node('en-9-a', 'n3a');
    for (const t of ['THURSDAY AT 10 IS FINE!!!', 'thursday at ten, perfect.', "Yes - Thursday 10:00 works for me", 'Sure, 10 a.m. Thursday is great', 'Thursday at 10 is no problem', 'Thursday at 10 is not a problem, see you!']) expect(ok(en, t), t).toBe(true);
    const es = node('es-9-a', 'n3a');
    for (const t of ['Perfecto, el jueves a las diez me viene bien.', 'perfecto el jueves a las 10', 'Vale, jueves a las diez!', 'De acuerdo: el jueves a las diez de la mañana', 'Perfecto, no hay problema, el jueves a las diez', 'si, el jueves a las diez']) expect(ok(es, t), t).toBe(true);
    const tom = node('es-10-a', 'p4');
    for (const t of ['Lo reviso y le respondo mañana.', 'LO REVISO Y LE RESPONDO MAÑANA!', 'Verifico el pedido y le escribo mañana', 'Voy a comprobarlo y le contesto mañana']) expect(ok(tom, t), t).toBe(true);
  });
  it('erros que mudam a intenção são recusados com o motivo (negação, horário, dia, registro)', () => {
    const en = node('en-9-a', 'n3a');
    const cases: [string, RegExp][] = [["I can't do Thursday at 10", /negação/], ['Thursday at 10 is not fine', /negação/], ["Thursday at 10 doesn't work", /negação/], ['No, Thursday at 10 is fine', /negação/], ['Friday at 10 is fine', /outro dia/], ['Thursday is fine', /horário/], ['Thursday at 10', /concordar/], ['Hello', /dia/]];
    for (const [t, why] of cases) { const g = gradeProduce(en, t); expect(g.ok, t).toBe(false); expect(g.message, t).toMatch(why); }
    const es = node('es-9-a', 'n3a');
    for (const t of ['No puedo el jueves a las diez', 'El jueves a las diez no me viene bien', 'Perfecto, el viernes a las diez', 'Perfecto, el jueves']) expect(ok(es, t), t).toBe(false);
    const tom = node('es-10-a', 'p4');
    const g = gradeProduce(tom, 'Lo reviso y le respondo manana'); expect(g.ok).toBe(false); expect(g.message).toMatch(/ñ/);
    expect(ok(tom, 'No lo reviso y le respondo mañana')).toBe(false);
    expect(ok(tom, 'Lo reviso y le respondo ayer')).toBe(false);
    const en2 = node('en-10-a', 'p4');
    expect(ok(en2, "I won't check it tomorrow")).toBe(false); expect(ok(en2, 'I will check it yesterday')).toBe(false); expect(ok(en2, 'Thank you')).toBe(false);
  });
  it('situação inédita: sem frase pronta, aceita fraseados diferentes e recusa intenção trocada', () => {
    const en = standalone.find((a) => a.id === 'en-10-b')!.produce, es = standalone.find((a) => a.id === 'es-10-b')!.produce;
    for (const t of ['Friday is impossible, but Saturday morning is fine for me.', "I can't on Friday. Saturday morning works!", 'Saturday morning, yes I can', 'Sorry, no Friday. Saturday in the morning is good.']) expect(ok(en, t), t).toBe(true);
    for (const t of ["I can't do Saturday morning", 'Saturday afternoon works', 'Friday works for me', "I can't work Saturday morning", 'Saturday is fine']) expect(ok(en, t), t).toBe(false);
    for (const t of ['El viernes no puedo, pero el sábado por la mañana sí.', 'Me viene bien el sábado por la mañana', 'Sábado por la mañana, perfecto']) expect(ok(es, t), t).toBe(true);
    for (const t of ['No puedo el sábado por la mañana', 'El sábado por la tarde me viene bien', 'El viernes me viene bien']) expect(ok(es, t), t).toBe(false);
  });
  it('regressão: "good/great" também concorda na situação inédita', () => { const en = standalone.find((a) => a.id === 'en-10-b')!.produce; for (const t of ['Saturday morning is good', 'Saturday morning, great!', 'Saturday morning is perfect for me']) expect(ok(en, t), t).toBe(true); });
  it('regressões de falso positivo: negação idiomática não derruba, "n\'t" genérico derruba', () => {
    const en = node('en-9-a', 'n3a');
    expect(ok(en, 'No worries, Thursday at 10 is perfect')).toBe(true);
    expect(ok(en, "Thursday at 10 isn't ok")).toBe(false);
    expect(ok(en, "Thursday at ten, I wouldn't miss it")).toBe(false); // n't genérico: preferimos recusar e pedir reescrita
    expect(soft('  ¿Qué tal?  ')).toBe('qué tal');
  });
  it('entrada vazia ou só pontuação não passa', () => { const en = node('en-9-a', 'n3a'); for (const t of ['', '   ', '!!!', '¿?']) expect(ok(en, t)).toBe(false); });
});

describe('promessas e avisos', () => {
  it('não promete fluência, certificação nem classifica pronúncia', () => {
    const txt = ['english', 'spanish'].flatMap((t) => phases(t).filter((p) => /-(9|10)$/.test(p.id)).flatMap((p) => [p.goal, ...p.lesson])).join(' ');
    expect(txt).not.toMatch(/fluen|garant|certificad[oa]s? em|nota de pron/i);
    expect(txt).toMatch(/pronúncia/); expect(txt).toMatch(/não há avaliação de pronúncia/i); expect(txt).toMatch(/certificação/);
  });
  it('trilhas citam a escala global do CEFR (A1) entre as fontes', () => {
    for (const t of ['english', 'spanish']) expect(allTracks().find((x) => x.id === t)!.sources.some((s) => /coe\.int/.test(s.url))).toBe(true);
  });
});
