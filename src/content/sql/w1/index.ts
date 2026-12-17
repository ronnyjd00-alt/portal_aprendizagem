import type { World } from '../../types';
import type { ContentLang, LocalizedLesson } from './i18n';
import { localizeLesson } from './schema-i18n';

export { getDatasetSql, tableNames, localizeSql } from './schema-i18n';

const modules = import.meta.glob<{ lesson: LocalizedLesson }>('./l*.ts', { eager: true });

export const W1_LESSONS: LocalizedLesson[] = Object.values(modules)
  .map((m) => m.lesson)
  .sort((a, b) => a.number - b.number);

const TITLES: Record<number, Record<ContentLang, string>> = {
  1: { pt: 'Mundo 1 · Primeiros passos com dados', en: 'World 1 · First steps with data', es: 'Mundo 1 · Primeros pasos con datos' },
  2: { pt: 'Mundo 2 · Juntando tabelas', en: 'World 2 · Joining tables', es: 'Mundo 2 · Uniendo tablas' },
};

function build(world: number, from: number, to: number, lang: ContentLang): World {
  return {
    id: `sql-w${world}`,
    title: TITLES[world][lang] ?? TITLES[world].pt,
    description: '',
    levels: W1_LESSONS.filter((l) => l.number >= from && l.number <= to).map((l) => {
      const lesson = localizeLesson(l[lang] ?? l.pt, lang);
      return { id: lesson.id, number: l.number, title: lesson.title, boss: l.boss, lesson };
    }),
  };
}

/** Mundo 1 (fases 1-12) no idioma pedido. */
export const getWorld1 = (lang: ContentLang): World => build(1, 1, 12, lang);
/** Mundo 2 (fases 13-21) no idioma pedido. */
export const getWorld2 = (lang: ContentLang): World => build(2, 13, 21, lang);
