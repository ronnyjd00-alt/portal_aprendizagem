import type { Sheet, Value } from '../engine';

/** Mecânica de montagem de cada missão (opcional: sem entrada = fórmula livre com grade ativa). */
export type PlayKind = 'range' | 'if' | 'copy' | 'criteria' | 'free';
export interface Variant { question: string; sheet: Sheet; target: string; expected: Value; label: string }
export interface PlayConfig {
  kind: PlayKind;
  rubi: string;
  question: string;
  ops?: ('SOMA' | 'MÉDIA')[];
  /** Células-previsão no SE: a pessoa diz o que cada uma vira antes de calcular. */
  predict?: string[];
  fn?: 'CONT.SE' | 'SOMASE';
  /** Entrada de transferência depois do acerto: outra coluna/contexto, base independente. */
  variant?: Variant;
  /** Dica visual sobre onde agir (sem entregar a resposta). */
  cue?: string;
}

const g = (rows: (string | number | null)[][]): Sheet => { const s: Sheet = {}; rows.forEach((r, i) => r.forEach((v, j) => { if (v !== null) s[String.fromCharCode(65 + j) + (i + 1)] = String(v); })); return s; };

export const PLAY: Record<string, PlayConfig> = {
  'x1-total': {
    kind: 'range', ops: ['SOMA', 'MÉDIA'],
    rubi: 'Fim de semana: hora de fechar o caixa.',
    question: 'Quanto a loja vendeu de segunda a sexta?',
    cue: 'Toque na primeira e na última venda.',
    variant: {
      label: 'Outro caixa', question: 'Agora o caixa de outra loja: some só as vendas de quarta a sábado (sábado vendeu zero).', target: 'C8',
      sheet: g([['Dia', 'Loja', 'Vendas (R$)'], ['Seg', 'Norte', 310], ['Ter', 'Norte', 275], ['Qua', 'Norte', 420], ['Qui', 'Norte', 180], ['Sex', 'Norte', 390], ['Sáb', 'Norte', 0], ['Total', null, null]]),
      expected: 420 + 180 + 390 + 0,
    },
  },
  'x2-media': {
    kind: 'range', ops: ['SOMA', 'MÉDIA'],
    rubi: 'Um dia a loja não abriu. Isso muda a conta?',
    question: 'Qual foi a venda média nos dias em que a loja abriu?',
    cue: 'Escolha a função e marque as vendas.',
    variant: {
      label: 'Outra semana', question: 'Outra semana, outra coluna: calcule a média de vendas dos dias abertos (há um dia vazio).', target: 'C8',
      sheet: g([['Dia', 'Turno', 'Vendas (R$)'], ['Seg', 'Manhã', 90], ['Ter', 'Manhã', null], ['Qua', 'Manhã', 120], ['Qui', 'Manhã', 60], ['Sex', 'Manhã', 150], ['Sáb', 'Manhã', 80], ['Média', null, null]]),
      expected: (90 + 120 + 60 + 150 + 80) / 5,
    },
  },
  'x3-se': {
    kind: 'if', rubi: 'A meta é 1.000. Quem chegou lá?', question: 'Quem bateu a meta de vendas?', predict: ['B4', 'B5'], cue: 'Toque na venda de Ana para começar.',
  },
  'x4-absoluta': { kind: 'copy', rubi: 'Copie para baixo e olhe a taxa.', question: 'O que acontece com F1 quando a fórmula desce?', cue: 'Toque em uma referência da fórmula para travar ou soltar.' },
  'w2-1-contar': { kind: 'criteria', fn: 'CONT.SE', rubi: 'Quantos cafés saíram?', question: 'Quantos pedidos são de Café?', cue: 'Marque a coluna do produto.' },
  'w2-3-somase': { kind: 'criteria', fn: 'SOMASE', rubi: 'E quanto entrou de bolo?', question: 'Quanto foi vendido de Bolo?', cue: 'Marque onde testar e depois o que somar.' },
};
