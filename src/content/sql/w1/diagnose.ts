import type { ContentLang } from './i18n';

/**
 * Diagnóstico do exercício de montar a consulta: aponta EXATAMENTE o que a pessoa errou
 * (bloco que não pertence, bloco faltando, ordem, e erros clássicos como `LIKE =` ou `= NULL`),
 * em vez de repetir a explicação geral. Funciona para qualquer lição, sem texto extra por passo;
 * um passo pode acrescentar `distractorWhy` para explicar um bloco sobrando de forma específica.
 */
const T = {
  pt: {
    likeEq: (a: string, b: string) => `Você usou **${a} ${b}** juntos. O **LIKE** já faz a comparação sozinho, então não leva **=**. Use só LIKE, seguido do padrão.`,
    eqNull: (op: string) => `**${op} NULL** nunca dá verdadeiro, porque NULL significa "sem valor" e não é igual a nada. Para testar vazio, use **IS NULL** (ou **IS NOT NULL**).`,
    doubleEq: 'No SQL a comparação usa um **=** só, não dois.',
    extra: (t: string) => `O bloco **${t}** não faz parte desta consulta.`,
    extraDup: (t: string) => `O bloco **${t}** aparece mais vezes do que a consulta precisa.`,
    missing: (t: string[]) => `Faltou ${t.length > 1 ? 'colocar os blocos' : 'colocar o bloco'} ${t.map((x) => `**${x}**`).join(', ')}.`,
    clause: (a: string, b: string) => `**${a}** não pode vir antes de **${b}**: a ordem das partes é SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY e LIMIT.`,
    order: (pos: number, got: string, want: string) => `Os blocos certos estão aí, mas a ordem está trocada a partir da posição ${pos}: você colocou **${got}** onde ia **${want}**.`,
    answer: 'Resposta',
    generic: 'Algo no encaixe está diferente da consulta esperada.',
  },
  en: {
    likeEq: (a: string, b: string) => `You used **${a} ${b}** together. **LIKE** already does the comparison by itself, so it takes no **=**. Use just LIKE followed by the pattern.`,
    eqNull: (op: string) => `**${op} NULL** is never true, because NULL means "no value" and is not equal to anything. To test for empty, use **IS NULL** (or **IS NOT NULL**).`,
    doubleEq: 'In SQL a comparison uses a single **=**, not two.',
    extra: (t: string) => `The block **${t}** is not part of this query.`,
    extraDup: (t: string) => `The block **${t}** appears more times than the query needs.`,
    missing: (t: string[]) => `You forgot ${t.length > 1 ? 'the blocks' : 'the block'} ${t.map((x) => `**${x}**`).join(', ')}.`,
    clause: (a: string, b: string) => `**${a}** cannot come before **${b}**: the order of the parts is SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY and LIMIT.`,
    order: (pos: number, got: string, want: string) => `The right blocks are there, but the order is mixed up from position ${pos}: you put **${got}** where **${want}** goes.`,
    answer: 'Answer',
    generic: 'Something in the arrangement differs from the expected query.',
  },
  es: {
    likeEq: (a: string, b: string) => `Usaste **${a} ${b}** juntos. **LIKE** ya hace la comparación por sí solo, así que no lleva **=**. Usa solo LIKE seguido del patrón.`,
    eqNull: (op: string) => `**${op} NULL** nunca es verdadero, porque NULL significa "sin valor" y no es igual a nada. Para probar si está vacío, usa **IS NULL** (o **IS NOT NULL**).`,
    doubleEq: 'En SQL la comparación usa un solo **=**, no dos.',
    extra: (t: string) => `El bloque **${t}** no forma parte de esta consulta.`,
    extraDup: (t: string) => `El bloque **${t}** aparece más veces de las que la consulta necesita.`,
    missing: (t: string[]) => `Faltó ${t.length > 1 ? 'colocar los bloques' : 'colocar el bloque'} ${t.map((x) => `**${x}**`).join(', ')}.`,
    clause: (a: string, b: string) => `**${a}** no puede ir antes que **${b}**: el orden de las partes es SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY y LIMIT.`,
    order: (pos: number, got: string, want: string) => `Los bloques correctos están, pero el orden está cambiado desde la posición ${pos}: pusiste **${got}** donde iba **${want}**.`,
    answer: 'Respuesta',
    generic: 'Algo en el armado es distinto de la consulta esperada.',
  },
} as const;

const CLAUSE_ORDER = ['SELECT', 'FROM', 'WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'OFFSET'];
const up = (t: string) => t.trim().toUpperCase();

function counts(tokens: string[]) {
  const m = new Map<string, { n: number; label: string }>();
  for (const t of tokens) {
    const k = up(t);
    m.set(k, { n: (m.get(k)?.n ?? 0) + 1, label: t });
  }
  return m;
}

/** Mensagem de erro para uma montagem errada. Devolve só o diagnóstico (sem a resposta). */
export function diagnoseBuild(answer: string[], built: string[], lang: ContentLang, distractorWhy?: Record<string, string>): string {
  const t = T[lang];
  const B = built.map(up);
  const notes: string[] = [];

  // 1) erros clássicos, lidos direto da sequência montada
  for (let i = 0; i < B.length - 1; i++) {
    const a = B[i];
    const b = B[i + 1];
    if ((a === 'LIKE' && b === '=') || (a === '=' && b === 'LIKE')) notes.push(t.likeEq(built[i], built[i + 1]));
    if (['=', '<>', '!='].includes(a) && b === 'NULL') notes.push(t.eqNull(built[i]));
    if (a === '=' && b === '=') notes.push(t.doubleEq);
  }

  // 2) blocos que sobram ou faltam
  const ans = counts(answer);
  const got = counts(built);
  const extras: string[] = [];
  const missing: string[] = [];
  for (const [k, g] of got) {
    const need = ans.get(k)?.n ?? 0;
    if (g.n > need) extras.push(g.label + (need > 0 ? '\u0000dup' : ''));
  }
  for (const [k, a] of ans) {
    const have = got.get(k)?.n ?? 0;
    if (have < a.n) missing.push(a.label);
  }
  const alreadyExplained = new Set(notes.length ? B : []);
  for (const e of extras) {
    const dup = e.endsWith('\u0000dup');
    const label = dup ? e.slice(0, -4) : e;
    const own = distractorWhy?.[label] ?? distractorWhy?.[up(label)];
    if (own) notes.push(own);
    else if (!(notes.length && alreadyExplained.has(up(label)) && (label === '=' || up(label) === 'LIKE'))) notes.push(dup ? t.extraDup(label) : t.extra(label));
  }
  if (missing.length && !(notes.length && extras.length && missing.length === 0)) notes.push(t.missing(missing));

  // 3) mesmos blocos, ordem errada
  if (!extras.length && !missing.length && !notes.length) {
    const A = answer.map(up);
    const pos = B.findIndex((x, i) => x !== A[i]);
    if (pos >= 0) {
      const ia = CLAUSE_ORDER.indexOf(B[pos]);
      const ib = CLAUSE_ORDER.indexOf(A[pos]);
      if (ia >= 0 && ib >= 0 && ia > ib) notes.push(t.clause(built[pos], answer[pos]));
      else notes.push(t.order(pos + 1, built[pos], answer[pos]));
    }
  }
  return notes.length ? notes.join(' ') : t.generic;
}

export function answerLabel(lang: ContentLang): string {
  return T[lang].answer;
}
