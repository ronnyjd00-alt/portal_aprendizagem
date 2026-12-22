import type { SqlJsStatic } from 'sql.js';
import { checkQuery, runQuery } from '../../engine/sqlCore';
import { diagnoseSql, type Table as DTable } from '../../lab/adaptive/diagnose';
import { runPython } from './pyinterp';
import type { Activity, DNode, Produce, SqlData } from './types';

export interface Grade { ok: boolean; message: string; concept: string; /** o aluno chegou perto: erro de forma, não de ideia */ nearMiss?: boolean }

/** Compara respostas curtas: sem acento, caixa, espaços repetidos nem pontuação final. */
export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').trim();
const sameLines = (a: string, b: string) => a.replace(/\s+$/g, '').split('\n').map((l) => l.trimEnd()).join('\n') === b.replace(/\s+$/g, '').split('\n').map((l) => l.trimEnd()).join('\n');

const stripMarks = (t: string) => t.normalize('NFD').replace(/n\u0303/g, '\u0001').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'ñ');
/** Normaliza texto escrito em outro idioma: caixa, pontuação, apóstrofos e espaços. Mantém acentos (use `stripMarks` para ignorá-los). */
export const soft = (s: string) => s.normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'").replace(/[¿¡.,;:!?"“”()]/g, ' ').replace(/\s+/g, ' ').trim();

/** Avalia uma resposta escrita pela intenção. Acento ausente é aceito, exceto onde muda a palavra (ñ, regras `strict`). */
export function gradeProduce(p: Produce, text: string, concept = 'produce'): Grade {
  const t = soft(text);
  if (!t) return { ok: false, message: 'Escreva sua resposta antes de verificar.', concept };
  // expressões fixas com negação que, na verdade, concordam: não podem acionar a regra de negação
  const idioms = /\b(no problem|not a problem|no worries|not bad|no pasa nada|no hay problema|sin problema|no hay inconveniente)\b/g;
  const s = stripMarks(t).replace(idioms, ' fine ');
  const strictText = t.replace(idioms, ' fine ');
  for (const f of p.forbid ?? []) if (new RegExp(f.re, 'i').test(f.strict ? strictText : s)) return { ok: false, message: f.why, concept };
  for (const g of p.must) if (!g.any.some((re) => new RegExp(re, 'i').test(s))) return { ok: false, message: g.miss, concept, nearMiss: true };
  const ref = p.examples.find((e) => stripMarks(soft(e)) === s);
  return { ok: true, message: ref && soft(ref) !== t ? `Aceito. Grafia padrão: "${ref}".` : 'Boa: a mensagem passa a intenção certa.', concept };
}
/** Escolha dentro de uma conversa: devolve o resultado e o próximo nó. */
export function gradeDialogueChoice(n: DNode, i: number): { ok: boolean; message: string; next?: string; effect?: Record<string, string> } {
  const c = n.choices?.[i];
  if (!c) return { ok: false, message: 'Escolha uma opção.' };
  return { ok: c.ok, message: c.why, next: c.ok ? (c.next ?? n.next) : undefined, effect: c.ok ? c.effect : undefined };
}
/** Percorre a conversa pelo primeiro caminho certo (usado em testes e nas personas). Falha se algum nó não tem saída. */
export function solveDialogue(a: Extract<Activity, { kind: 'dialogue' }>, pick = 0): { ok: boolean; path: string[]; task: Record<string, string> } {
  const byId = new Map(a.nodes.map((n) => [n.id, n]));
  let id: string | undefined = a.start; const path: string[] = []; const task = { ...a.task };
  for (let guard = 0; id && guard < 50; guard++) {
    const n = byId.get(id); if (!n) return { ok: false, path, task };
    path.push(n.id);
    if (n.choices) { const oks = n.choices.map((c, i) => [c, i] as const).filter(([c]) => c.ok); if (!oks.length) return { ok: false, path, task }; const [c] = oks[Math.min(pick, oks.length - 1)]; Object.assign(task, c.effect); id = c.next ?? n.next; }
    else if (n.write) { const g = gradeProduce(n.write, n.write.examples[0]); if (!g.ok) return { ok: false, path, task }; Object.assign(task, n.effect); id = n.next; }
    else return { ok: false, path, task };
  }
  return { ok: !id, path, task };
}

export type Answer = number | string | string[] | Record<string, string>;

/** Corrige atividades que não dependem de SQL ou Excel. Erro nunca vale como acerto. */
export function gradeActivity(a: Activity, answer: Answer): Grade {
  const concept = a.concept;
  switch (a.kind) {
    case 'choice': case 'dashboard': {
      const o = typeof answer === 'number' ? a.options[answer] : undefined;
      if (!o) return { ok: false, message: 'Escolha uma alternativa.', concept };
      return { ok: !!o.correct, message: o.why, concept };
    }
    case 'order': {
      const got = Array.isArray(answer) ? answer : [];
      const valid = [a.pieces, ...(a.orders ?? [])];
      if (valid.some((v) => v.length === got.length && v.every((p, i) => p === got[i]))) return { ok: true, message: a.why ?? 'Ordem correta.', concept };
      if (got.length !== a.pieces.length) return { ok: false, message: 'Use todas as peças antes de verificar.', concept };
      const i = got.findIndex((p, k) => p !== a.pieces[k]);
      return { ok: false, message: `A peça na posição ${i + 1} não encaixa ainda. ${a.why ?? ''}`.trim(), concept, nearMiss: got.filter((p, k) => p === a.pieces[k]).length >= got.length - 2 };
    }
    case 'match': {
      const got = (typeof answer === 'object' && !Array.isArray(answer) ? answer : {}) as Record<string, string>;
      const wrong = a.pairs.filter(([l, r]) => got[l] !== r).map(([l]) => l);
      return wrong.length ? { ok: false, message: `Revise: ${wrong.join(', ')}.${a.why ? ' ' + a.why : ''}`, concept, nearMiss: wrong.length === 1 } : { ok: true, message: a.why ?? 'Todos os pares estão certos.', concept };
    }
    case 'fill': {
      const g = norm(String(answer));
      if (!g) return { ok: false, message: 'Preencha a lacuna.', concept };
      return a.answers.some((x) => norm(x) === g) ? { ok: true, message: a.why ?? 'Certo.', concept } : { ok: false, message: `Essa resposta não completa a frase.${a.why ? ' ' + a.why : ''}`, concept };
    }
    case 'predict': {
      const g = String(answer).replace(/\r/g, '').trim();
      const real = runPython(a.code);
      if (a.answers.some((x) => sameLines(x, g))) return { ok: true, message: a.why ?? `Saída real: ${real.output.trim() || '(nada)'}`, concept };
      return { ok: false, message: `A saída não é essa. Siga o código linha a linha, anotando o valor de cada variável.${a.why ? ' ' + a.why : ''}`, concept };
    }
    case 'py': {
      const code = String(answer);
      if (!code.trim()) return { ok: false, message: 'Escreva o código antes de verificar.', concept };
      let passed = 0;
      for (const [i, c] of a.cases.entries()) {
        const r = runPython(c.setup + '\n' + code + '\n' + (c.tail ?? ''));
        if (!r.ok) return { ok: false, message: `${r.error!.kind} na linha ${Math.max(1, r.error!.line - c.setup.split('\n').length)}: ${r.error!.message}`, concept };
        if (!sameLines(r.output, c.expected)) {
          const lead = i === 0 ? `Seu código imprimiu ${JSON.stringify(r.output.trimEnd())} e o esperado era ${JSON.stringify(c.expected.trimEnd())}.`
            : passed > 0 ? `Funcionou no primeiro teste, mas com outros valores (${c.setup.replace(/\n/g, '; ')}) imprimiu ${JSON.stringify(r.output.trimEnd())} em vez de ${JSON.stringify(c.expected.trimEnd())}. Use as variáveis em vez de valores digitados.`
              : `Com ${c.setup.replace(/\n/g, '; ')} o resultado errou.`;
          const known = a.wrong?.find((w) => norm(w.code) === norm(code));
          return { ok: false, message: known ? `${lead} ${known.why}` : lead, concept };
        }
        passed++;
      }
      return { ok: true, message: a.why ?? `Passou em ${passed} teste(s) com valores diferentes.`, concept };
    }
    case 'write': return gradeProduce(a.produce, String(answer), concept);
    default: return { ok: false, message: 'Esta atividade usa outro corretor.', concept };
  }
}

/** Monta o SQL de uma base (schema + inserts). `reversed` testa independência da ordem de inserção. */
export function sqlSetup(schema: string, data: SqlData, reversed = false): string {
  const lit = (x: string | number | null) => (x === null ? 'NULL' : typeof x === 'number' ? String(x) : `'${x.replace(/'/g, "''")}'`);
  let s = schema + '\n';
  for (const [t, rows] of Object.entries(data)) for (const r of reversed ? [...rows].reverse() : rows) s += `INSERT INTO ${t} VALUES (${r.map(lit).join(', ')});\n`;
  return s;
}

/** Limite de execução: o motor roda no navegador e não pode ser interrompido, então recusamos o que explode memória ou tempo. */
const UNSAFE = /\b(recursive|zeroblob|randomblob|load_extension|pragma|attach)\b/i;
export function guardSql(query: string): string | undefined {
  if (UNSAFE.test(query.replace(/'(?:[^']|'')*'/g, "''"))) return 'Esta consulta usa um recurso que não é aceito aqui (WITH RECURSIVE, PRAGMA, ATTACH, ZEROBLOB, RANDOMBLOB) porque poderia travar o navegador. Escreva a consulta sem ele.';
}

/** Corrige SQL nas 3 bases (main visível, hidden e extra de teste). Para na primeira base que reprova. */
export function gradeSql(SQL: SqlJsStatic, a: Extract<Activity, { kind: 'sql' }>, query: string): Grade & { basesPassed: string[]; rows?: DTable } {
  const concept = a.concept, passed: string[] = [];
  const unsafe = guardSql(query);
  if (unsafe) return { ok: false, message: unsafe, concept, basesPassed: passed };
  if (!/^\s*(select|with)\b/i.test(query) || query.trim().replace(/;\s*$/, '').includes(';')) return { ok: false, message: 'Escreva uma única consulta SELECT ou WITH.', concept, basesPassed: passed };
  for (const name of ['main', 'hidden', 'extra'] as const) {
    const setup = sqlSetup(a.schema, a.bases[name]);
    const mine = runQuery(SQL, setup, query);
    if (!mine.ok) { const known = a.wrong?.find((w) => norm(w.sql) === norm(query)); return { ok: false, message: known ? `${mine.error} ${known.why}` : mine.error, concept, basesPassed: passed }; }
    const res = checkQuery(SQL, setup, query, a.solution, !!a.ordered);
    if (!res.correct) {
      const ref = runQuery(SQL, setup, a.solution);
      const diag = ref.ok ? diagnoseSql(query, mine.result, ref.result, !!a.ordered) : undefined;
      const known = a.wrong?.find((w) => norm(w.sql) === norm(query));
      const why = known?.why ?? diag?.text.pt;
      const base = name === 'main' ? res.reason : 'Nos dados que você vê deu certo, mas com outros dados o resultado muda.';
      const row = name === 'main' && diag?.row ? ` Linha ${diag.row.side === 'sobrando' ? 'a mais' : 'que falta'}: ${diag.row.values.map((v) => v ?? 'NULL').join(' | ')}.` : '';
      return { ok: false, message: `${base} ${why ?? 'Confira duplicatas, filtros, NULL e empates.'}${row}`.trim(), concept, basesPassed: passed, rows: mine.result };
    }
    passed.push(name);
  }
  return { ok: true, message: a.why ?? 'Passou nas três bases, inclusive com dados diferentes dos que você vê.', concept, basesPassed: passed };
}
