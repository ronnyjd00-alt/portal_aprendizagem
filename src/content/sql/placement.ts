import type { ContentLang } from './w1/i18n';

/** Teste de nível do SQL: uma pergunta por fase de entrada. O SQL é canônico (português) e as opções
 *  são números, iguais nos 3 idiomas; só o enunciado muda. Quem acerta uma pergunta pula as fases anteriores. */
export interface PlacementQuestion {
  phase: number;
  sql: string;
  /** Resultado esperado: número de linhas ou valor da primeira célula. */
  expect: { rows: number } | { cell: string };
  options: string[];
  correct: number;
  ask: Record<ContentLang, string>;
}

export const PLACEMENT: PlacementQuestion[] = [
  { phase: 4, sql: 'SELECT idade + 1 AS proxima FROM clientes WHERE id = 1', expect: { cell: '29' },
    options: ['28', '29', '1', '30'], correct: 1,
    ask: { pt: 'Que valor essa consulta mostra?', en: 'What value does this query show?', es: '¿Qué valor muestra esta consulta?' } },
  { phase: 5, sql: "SELECT nome FROM clientes WHERE cidade = 'Recife' AND idade > 25", expect: { rows: 2 },
    options: ['1', '2', '3', '4'], correct: 1,
    ask: { pt: 'Quantas linhas essa consulta devolve?', en: 'How many rows does this query return?', es: '¿Cuántas filas devuelve esta consulta?' } },
  { phase: 6, sql: 'SELECT idade FROM clientes ORDER BY idade DESC LIMIT 1', expect: { cell: '45' },
    options: ['19', '22', '41', '45'], correct: 3,
    ask: { pt: 'Que valor essa consulta mostra?', en: 'What value does this query show?', es: '¿Qué valor muestra esta consulta?' } },
  { phase: 9, sql: 'SELECT COUNT(email) FROM clientes', expect: { cell: '7' },
    options: ['10', '7', '3', '0'], correct: 1,
    ask: { pt: 'Que valor essa consulta mostra? (atenção aos valores vazios)', en: 'What value does this query show? (mind the empty values)', es: '¿Qué valor muestra esta consulta? (atención a los valores vacíos)' } },
  { phase: 10, sql: 'SELECT cidade, COUNT(*) FROM clientes GROUP BY cidade HAVING COUNT(*) > 2', expect: { rows: 2 },
    options: ['1', '2', '3', '4'], correct: 1,
    ask: { pt: 'Quantas linhas essa consulta devolve?', en: 'How many rows does this query return?', es: '¿Cuántas filas devuelve esta consulta?' } },
  { phase: 13, sql: "SELECT c.nome FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id WHERE p.status = 'cancelado'", expect: { rows: 2 },
    options: ['1', '2', '3', '10'], correct: 1,
    ask: { pt: 'Quantas linhas essa consulta devolve?', en: 'How many rows does this query return?', es: '¿Cuántas filas devuelve esta consulta?' } },
  { phase: 14, sql: 'SELECT p.nome FROM produtos p LEFT JOIN pedidos o ON o.produto_id = p.id WHERE o.id IS NULL', expect: { rows: 2 },
    options: ['0', '1', '2', '3'], correct: 2,
    ask: { pt: 'Quantas linhas essa consulta devolve?', en: 'How many rows does this query return?', es: '¿Cuántas filas devuelve esta consulta?' } },
  { phase: 19, sql: 'SELECT nome FROM produtos WHERE preco > (SELECT AVG(preco) FROM produtos)', expect: { rows: 6 },
    options: ['3', '4', '6', '8'], correct: 2,
    ask: { pt: 'Quantas linhas essa consulta devolve?', en: 'How many rows does this query return?', es: '¿Cuántas filas devuelve esta consulta?' } },
];

/** Fase onde a pessoa começa: a da primeira pergunta errada (ou a da última, se acertou tudo). */
export function placementStart(answers: (number | undefined)[]): number {
  for (let i = 0; i < PLACEMENT.length; i++) {
    if (answers[i] !== PLACEMENT[i].correct) return PLACEMENT[i].phase === 4 ? 1 : PLACEMENT[i].phase;
  }
  return PLACEMENT[PLACEMENT.length - 1].phase;
}
