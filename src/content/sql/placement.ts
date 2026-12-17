import type { Locale } from '../../i18n';

// Teste de nível: uma pergunta por fase do Mundo 1, em ordem de dificuldade.
// O teste para no primeiro erro; as fases anteriores ficam marcadas como dominadas.

type L<T> = Record<Locale, T>;

export interface PlacementQ {
  lessonId: string;
  question: L<string>;
  code?: string;
  options: { text: L<string>; correct?: boolean }[];
}

export const PLACEMENT: PlacementQ[] = [
  {
    lessonId: 'sql-w1-l1',
    question: {
      pt: 'Qual comando mostra todas as colunas e linhas da tabela produtos?',
      en: 'Which command shows every column and row of the produtos table?',
      es: '¿Qué comando muestra todas las columnas y filas de la tabla produtos?',
    },
    options: [
      { text: { pt: 'SELECT * FROM produtos;', en: 'SELECT * FROM produtos;', es: 'SELECT * FROM produtos;' }, correct: true },
      { text: { pt: 'GET ALL produtos;', en: 'GET ALL produtos;', es: 'GET ALL produtos;' } },
      { text: { pt: 'SELECT produtos FROM *;', en: 'SELECT produtos FROM *;', es: 'SELECT produtos FROM *;' } },
    ],
  },
  {
    lessonId: 'sql-w1-l2',
    question: {
      pt: 'Quantas colunas essa consulta devolve?',
      en: 'How many columns does this query return?',
      es: '¿Cuántas columnas devuelve esta consulta?',
    },
    code: 'SELECT nome preco FROM produtos;',
    options: [
      { text: { pt: '1 (preco vira apelido de nome)', en: '1 (preco becomes an alias of nome)', es: '1 (preco se vuelve alias de nome)' }, correct: true },
      { text: { pt: '2 (nome e preco)', en: '2 (nome and preco)', es: '2 (nome y preco)' } },
      { text: { pt: 'Nenhuma, dá erro', en: 'None, it errors', es: 'Ninguna, da error' } },
    ],
  },
  {
    lessonId: 'sql-w1-l3',
    question: {
      pt: 'Qual filtro está certo para a categoria Doce?',
      en: 'Which filter is correct for the Doce category?',
      es: '¿Qué filtro es correcto para la categoría Doce?',
    },
    options: [
      { text: { pt: "WHERE categoria = 'Doce'", en: "WHERE categoria = 'Doce'", es: "WHERE categoria = 'Doce'" }, correct: true },
      { text: { pt: 'WHERE categoria = "Doce"', en: 'WHERE categoria = "Doce"', es: 'WHERE categoria = "Doce"' } },
      { text: { pt: 'WHERE categoria == Doce', en: 'WHERE categoria == Doce', es: 'WHERE categoria == Doce' } },
    ],
  },
  {
    lessonId: 'sql-w1-l4',
    question: {
      pt: 'Um produto de preço 9 aparece em WHERE preco BETWEEN 6 AND 9?',
      en: 'Does a product priced 9 appear in WHERE preco BETWEEN 6 AND 9?',
      es: '¿Un producto de precio 9 aparece en WHERE preco BETWEEN 6 AND 9?',
    },
    options: [
      { text: { pt: 'Sim, BETWEEN inclui as pontas', en: 'Yes, BETWEEN includes both ends', es: 'Sí, BETWEEN incluye los extremos' }, correct: true },
      { text: { pt: 'Não, o 9 fica de fora', en: 'No, 9 is left out', es: 'No, el 9 queda fuera' } },
      { text: { pt: 'Depende do banco', en: 'It depends on the database', es: 'Depende de la base de datos' } },
    ],
  },
  {
    lessonId: 'sql-w1-l5',
    question: {
      pt: "Qual nome passa em nome LIKE '_na'?",
      en: "Which name matches nome LIKE '_na'?",
      es: "¿Qué nombre cumple nome LIKE '_na'?",
    },
    options: [
      { text: { pt: 'Ana', en: 'Ana', es: 'Ana' }, correct: true },
      { text: { pt: 'Joana', en: 'Joana', es: 'Joana' } },
      { text: { pt: 'Nina', en: 'Nina', es: 'Nina' } },
    ],
  },
  {
    lessonId: 'sql-w1-l6',
    question: {
      pt: 'Como achar clientes sem email?',
      en: 'How do you find customers without an email?',
      es: '¿Cómo encontrar clientes sin email?',
    },
    options: [
      { text: { pt: 'WHERE email IS NULL', en: 'WHERE email IS NULL', es: 'WHERE email IS NULL' }, correct: true },
      { text: { pt: 'WHERE email = NULL', en: 'WHERE email = NULL', es: 'WHERE email = NULL' } },
      { text: { pt: "WHERE email = ''", en: "WHERE email = ''", es: "WHERE email = ''" } },
    ],
  },
  {
    lessonId: 'sql-w1-l7',
    question: {
      pt: 'Qual consulta traz os 3 produtos mais caros?',
      en: 'Which query returns the 3 most expensive products?',
      es: '¿Qué consulta trae los 3 productos más caros?',
    },
    options: [
      { text: { pt: 'ORDER BY preco DESC LIMIT 3', en: 'ORDER BY preco DESC LIMIT 3', es: 'ORDER BY preco DESC LIMIT 3' }, correct: true },
      { text: { pt: 'LIMIT 3 ORDER BY preco DESC', en: 'LIMIT 3 ORDER BY preco DESC', es: 'LIMIT 3 ORDER BY preco DESC' } },
      { text: { pt: 'ORDER BY preco LIMIT 3', en: 'ORDER BY preco LIMIT 3', es: 'ORDER BY preco LIMIT 3' } },
    ],
  },
];

/** Resultado: lições dominadas = todas antes do primeiro erro. */
export function placementResult(answers: boolean[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < answers.length; i++) {
    if (!answers[i]) break;
    out.push(PLACEMENT[i].lessonId);
  }
  return out;
}
