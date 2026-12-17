import type { World } from '../../types';
import type { ContentLang, LocalizedLesson } from './i18n';
import { localizeLesson } from './schema-i18n';

export { getDatasetSql, tableNames, localizeSql } from './schema-i18n';

const modules = import.meta.glob<{ lesson: LocalizedLesson }>('./l*.ts', { eager: true });

export const W1_LESSONS: LocalizedLesson[] = Object.values(modules)
  .map((m) => m.lesson)
  .sort((a, b) => a.number - b.number);

/** Mundo 1 no idioma pedido (usa pt se faltar tradução). */
export function getWorld1(lang: ContentLang): World {
  return {
    id: 'sql-w1',
    title: lang === 'en' ? 'World 1 · First steps with data' : lang === 'es' ? 'Mundo 1 · Primeros pasos con datos' : 'Mundo 1 · Primeiros passos com dados',
    description: '',
    levels: W1_LESSONS.map((l) => {
      const lesson = localizeLesson(l[lang] ?? l.pt, lang);
      return { id: lesson.id, number: l.number, title: lesson.title, boss: l.boss, lesson };
    }),
  };
}
