import { describe, expect, it } from 'vitest';
import {
  DECISIONS, ITEMS, conceptEvidence, dueReviews, evidenceMap, fromLabProgress, isIndependent, localDay, parseHistory,
  plan, provenConcepts, recommend, recovered, reviewSchedule, type Attempt, type BaseName,
} from '../src/lab/adaptive';

const DAY = 86_400_000;
const t0 = Date.parse('2026-12-19T12:00:00Z');
const at = (days: number, min = 0) => new Date(t0 + days * DAY + min * 60_000).toISOString();
const ALL: BaseName[] = ['main', 'hidden', 'extra'];
let n = 0;
const sqlOk = (id: string, when = at(0), extra: Partial<Attempt> = {}): Attempt =>
  ({ v: 2, id: 'e' + n++, decisionId: id, at: when, correct: true, hintsUsed: 0, basesPassed: ALL, basesEvaluated: ALL, kind: 'sql', answer: 'ok-' + id + (extra.itemId ?? ''), ...extra });
const sqlBad = (id: string, when = at(0), extra: Partial<Attempt> = {}): Attempt =>
  ({ v: 2, id: 'e' + n++, decisionId: id, at: when, correct: false, hintsUsed: 0, basesPassed: ['main'], basesEvaluated: ['main', 'hidden'], kind: 'sql', answer: 'bad-' + id + when, ...extra });
const pick = (id: string, correct: boolean, when = at(0)): Attempt =>
  ({ v: 2, id: 'e' + n++, decisionId: id, at: when, correct, hintsUsed: 0, basesPassed: [], kind: 'choice', answer: 'opt' + correct });

describe('limites da rodada 3, reproduzidos e corrigidos', () => {
  it('antes: depois de um erro ninguém provava autonomia; agora um caso novo de recuperação prova', () => {
    const h = [sqlBad('a5', at(0)), sqlOk('a5', at(0, 5), { itemId: 'v-join-oficina' })];
    expect(isIndependent(h[1], [h[0]])).toBe(true);
    expect(recovered(h, 'a5')).toBe(true);
    expect(provenConcepts(h).has('join.left_is_null')).toBe(true);
    // A própria tela do desafio, refeita, continua só assistida.
    expect(evidenceMap([sqlBad('a5'), sqlOk('a5', at(0, 2))]).get('a5')).toBe('assistida');
  });
  it('antes: revisão só para caso_novo; agora para qualquer conceito resolvido sozinho, inclusive em recuperação', () => {
    const h = [sqlOk('a2', at(0))];
    expect(reviewSchedule(h).map((r) => r.concept)).toEqual(['join.left_is_null']);
    const rec = [sqlBad('b2'), sqlOk('b2', at(0, 3), { itemId: 'v-wh-delivery' })];
    expect(reviewSchedule(rec).map((r) => r.concept).sort()).toEqual(['count.null', 'having.after_group', 'order.ties', 'where.before_group']);
  });
});

describe('quatro níveis', () => {
  it('conclusão, desempenho assistido, resolução independente e transferência são diferentes', () => {
    expect(evidenceMap([pick('a1', true)]).get('a1')).toBe('concluida');
    expect(evidenceMap([sqlOk('a2', at(0), { kind: 'build' })]).get('a2')).toBe('assistida');
    expect(evidenceMap([sqlOk('a2', at(0), { hintsUsed: 1 })]).get('a2')).toBe('assistida');
    expect(evidenceMap([sqlOk('a2', at(0), { basesPassed: ['main', 'hidden'].slice(0, 1) as BaseName[] })]).get('a2')).toBe('assistida');
    expect(evidenceMap([sqlOk('a2')]).get('a2')).toBe('independente');
    expect(evidenceMap([sqlOk('c2')]).get('c2')).toBe('transferencia');
  });
  it('acertar a primeira escolha não prova domínio de SQL', () => {
    const h = ['a1', 'a3', 'b1', 'b3', 'c4'].map((id) => pick(id, true));
    expect([...conceptEvidence(h).values()].every((e) => e === 'concluida')).toBe(true);
    expect(provenConcepts(h).size).toBe(0);
    expect(reviewSchedule(h)).toHaveLength(0);
  });
  it('a mesma consulta memorizada num item novo não prova recuperação', () => {
    const h = [sqlBad('a5', at(0), { answer: 'q1' }), sqlOk('a5', at(0, 1), { answer: 'q1', itemId: 'v-join-oficina' })];
    expect(recovered(h, 'a5')).toBe(false);
  });
});

/** Simula uma pessoa seguindo o caminho recomendado. `answer` decide o resultado de cada passo. */
function simulate(answer: (itemId: string, step: number) => 'ok' | 'bad' | 'hint', steps = 40, startDay = 0) {
  const h: Attempt[] = [];
  const opened: string[] = [];
  for (let i = 0; i < steps; i++) {
    const now = new Date(t0 + startDay * DAY + i * 60_000);
    const r = plan(h, now, { skipped: plan(h, now).skippable }).next;
    if (r.kind === 'concluido') break;
    const item = ITEMS.find((x) => x.id === r.itemId)!;
    opened.push(item.id);
    const res = answer(item.id, i);
    const kind = item.defaultKind;
    const base: Partial<Attempt> = { itemId: item.id === r.decisionId ? undefined : item.id, kind, answer: `${item.id}-${res}-${i}` };
    if (res === 'bad') h.push(kind === 'choice' ? pick(r.decisionId!, false, now.toISOString()) : sqlBad(r.decisionId!, now.toISOString(), base));
    else if (kind === 'choice') h.push(pick(r.decisionId!, true, now.toISOString()));
    else h.push(sqlOk(r.decisionId!, now.toISOString(), { ...base, hintsUsed: res === 'hint' ? 1 : 0 }));
  }
  return { h, opened };
}

describe('simulações de pessoas', () => {
  it('rápida: termina sem repetir telas e prova transferência', () => {
    const { h, opened } = simulate(() => 'ok');
    expect(new Set(opened).size).toBe(opened.length);
    expect(opened.length).toBeLessThan(DECISIONS.length);
    expect(evidenceMap(h).get('c2')).toBe('transferencia');
  });
  it('precisa de ajuda: erra JOIN e agregação, recupera em casos novos e não fica presa', () => {
    const { h, opened } = simulate((id, i) => (['a2', 'b2'].includes(id) ? 'bad' : i % 2 ? 'hint' : 'ok'));
    expect(opened).toContain('v-join-oficina');
    expect(opened).toContain('v-wh-delivery');
    expect(recovered(h, 'a2') || recovered(h, 'b2')).toBe(true);
    expect(opened.at(-1)).not.toBe('a2');
    expect(plan(h, new Date(t0)).next.kind).not.toBe('variante');
  });
  it('erra duas vezes: segue com revisão pendente marcada para amanhã', () => {
    const { h } = simulate((id) => (id === 'a2' || id === 'v-join-oficina' ? 'bad' : 'ok'), 6);
    const p = plan(h, new Date(t0));
    expect(p.pending).toContain('a2');
    expect(p.next.decisionId).not.toBe('a2');
    const tomorrow = dueReviews(h, new Date(t0 + DAY));
    expect(tomorrow.some((r) => r.origin === 'pendente' && r.concept === 'join.left_is_null')).toBe(true);
  });
  it('abandona e volta dias depois: nada se perde, revisão espera sem punir', () => {
    const first = simulate(() => 'ok', 6).h;
    const p = plan(first, new Date(t0 + 30 * DAY));
    expect(p.review).toBeDefined();
    expect(p.review!.optional).toBe(true);
    expect(p.next.decisionId).toBe(plan(first, new Date(t0)).next.decisionId);
    expect(reviewSchedule(first).every((r) => r.stage === 0)).toBe(true);
  });
  it('repete respostas (reload, duplo clique, mesmo evento): não infla evidência', () => {
    const a = sqlOk('a2');
    expect(reviewSchedule([a, a, { ...a }])).toHaveLength(1);
    const twice = [sqlBad('a2', at(0), { answer: 'x' }), sqlBad('a2', at(0, 1), { answer: 'x' })];
    expect(plan(twice, new Date(t0)).pending).not.toContain('a2');
  });
});

describe('recuperação e revisão', () => {
  it('nunca usa a base escondida do desafio como gabarito de prática', () => {
    for (const id of ['a2', 'a4', 'a5', 'b2', 'b4', 'b5']) {
      const r = recommend([sqlBad(id)], new Date(t0));
      expect(r.base).toBe('main');
      expect(r.itemId).not.toBe(id);
    }
  });
  it('dia local: 23h em Brasília ainda é o mesmo dia; revisão vale no dia seguinte local', () => {
    const late = '2026-12-20T01:30:00Z'; // 22h30 de 19/12 em Brasília
    expect(localDay(late, -180)).toBe(localDay('2026-12-19T15:00:00Z', -180));
    const h = [sqlOk('a2', late)];
    expect(dueReviews(h, new Date('2026-12-20T02:59:00Z'), -180)).toHaveLength(0);
    expect(dueReviews(h, new Date('2026-12-20T03:00:00Z'), -180)).toHaveLength(1);
  });
  it('ordem dos eventos no armazenamento não muda o resultado', () => {
    const h = [sqlOk('a2', at(0)), sqlOk('a5', at(1)), sqlBad('a5', at(4))];
    expect(reviewSchedule([...h].reverse())).toEqual(reviewSchedule(h));
  });
  it('revisão antes da data não conta; acerto na data avança', () => {
    const h = [sqlOk('a2', at(0)), sqlOk('a5', at(0, 30))];
    expect(reviewSchedule(h).find((r) => r.concept === 'join.left_is_null')!.stage).toBe(0);
    const later = [...h, sqlOk('a6', at(1))];
    expect(reviewSchedule(later).find((r) => r.concept === 'join.left_is_null')!.stage).toBe(1);
  });
  it('dados antigos e históricos inválidos não quebram nem viram domínio', () => {
    const legacy = fromLabProgress({ a2: 'De primeira', a5: 'De primeira' }, at(0));
    expect(provenConcepts(legacy).size).toBe(0);
    expect(reviewSchedule(legacy)).toHaveLength(0);
    const junk = parseHistory(JSON.stringify([{ decisionId: 'zz', at: 'x', correct: true }, { decisionId: 'a2', at: 'nada', correct: true, hintsUsed: 0, basesPassed: [] }, 42]));
    expect(() => plan(junk, new Date(t0))).not.toThrow();
    expect(plan(junk, new Date(t0)).next.decisionId).toBe('a1');
  });
});
