import type { SqlJsStatic } from 'sql.js';
import { getDatasetSql, localizeSql } from '../content/sql/w1/schema-i18n';
import type { ContentLang } from '../content/sql/w1/i18n';
import { checkQuery, type CheckOutcome } from './sqlCore';

// An independent second execution catches literal lists without changing the learner's preview.
export const variation = `
INSERT INTO produtos VALUES (901, 'Matcha', 'Bebidas', 9, 12);
INSERT INTO clientes VALUES (902, 'Lia', 'Natal', NULL, 23);
`;
const tip = {
  pt: 'O resultado funciona aqui, mas muda ao cadastrar outro produto e uma cliente sem pedidos. Use a relação entre as tabelas em vez de valores fixos.',
  en: 'Try a new product and a new customer without orders. Use the relationship between tables instead of fixed values.',
  es: 'Prueba con otro producto y una clienta sin pedidos. Usa la relación entre tablas en lugar de valores fijos.',
};
export function checkLessonQuery(SQL: SqlJsStatic, lang: ContentLang, query: string,
  solution: string, ordered = false, lessonId?: string): CheckOutcome {
  const setup = getDatasetSql(lang);
  const visible = checkQuery(SQL, setup, query, solution, ordered);
  if (!visible.correct || lessonId !== 'sql-w1-p14') return visible;
  const second = checkQuery(SQL, setup + localizeSql(variation, lang), query, solution, ordered);
  return second.correct ? visible : { correct: false, result: visible.result, reason: tip[lang] };
}
