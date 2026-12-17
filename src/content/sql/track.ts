import type { Locale } from '../../i18n';

type L = Record<Locale, string>;

export interface Module {
  id: string;
  icon: string;
  career: L;
  title: L;
  topics: L;
  levels: number;
  available: boolean;
}

// Módulos (mundos) da trilha de SQL. Detalhes em docs/curriculo-sql.md.
export const SQL_MODULES: Module[] = [
  {
    id: 'sql-w1',
    icon: '☕',
    career: { pt: 'Analista · nível 1', en: 'Analyst · level 1', es: 'Analista · nivel 1' },
    title: { pt: 'Café da Raposa', en: "The Fox's Café", es: 'El Café del Zorro' },
    topics: { pt: 'SELECT, WHERE, LIKE, NULL, ORDER BY, agregações', en: 'SELECT, WHERE, LIKE, NULL, ORDER BY, aggregates', es: 'SELECT, WHERE, LIKE, NULL, ORDER BY, agregaciones' },
    levels: 12,
    available: true,
  },
  {
    id: 'sql-w2',
    icon: '🏪',
    career: { pt: 'Analista · nível 2', en: 'Analyst · level 2', es: 'Analista · nivel 2' },
    title: { pt: 'Mercado das Tabelas', en: 'Table Market', es: 'Mercado de Tablas' },
    topics: { pt: 'INNER JOIN, LEFT JOIN, UNION', en: 'INNER JOIN, LEFT JOIN, UNION', es: 'INNER JOIN, LEFT JOIN, UNION' },
    levels: 8,
    available: false,
  },
  {
    id: 'sql-w3',
    icon: '🗼',
    career: { pt: 'Analista · nível 3', en: 'Analyst · level 3', es: 'Analista · nivel 3' },
    title: { pt: 'Torre das Perguntas', en: 'Tower of Questions', es: 'Torre de Preguntas' },
    topics: { pt: 'Subconsultas, CTE (WITH), CASE, datas', en: 'Subqueries, CTEs (WITH), CASE, dates', es: 'Subconsultas, CTE (WITH), CASE, fechas' },
    levels: 8,
    available: false,
  },
  {
    id: 'sql-w4',
    icon: '🛠️',
    career: { pt: 'Engenharia de Dados', en: 'Data Engineering', es: 'Ingeniería de Datos' },
    title: { pt: 'Oficina dos Dados', en: 'Data Workshop', es: 'Taller de Datos' },
    topics: { pt: 'CREATE TABLE, chaves, INSERT, UPDATE, DELETE, transações', en: 'CREATE TABLE, keys, INSERT, UPDATE, DELETE, transactions', es: 'CREATE TABLE, claves, INSERT, UPDATE, DELETE, transacciones' },
    levels: 9,
    available: false,
  },
  {
    id: 'sql-w5',
    icon: '🔭',
    career: { pt: 'Analista avançado · DBA', en: 'Advanced analyst · DBA', es: 'Analista avanzado · DBA' },
    title: { pt: 'Observatório', en: 'Observatory', es: 'Observatorio' },
    topics: { pt: 'Funções de janela, índices, EXPLAIN', en: 'Window functions, indexes, EXPLAIN', es: 'Funciones de ventana, índices, EXPLAIN' },
    levels: 8,
    available: false,
  },
];
