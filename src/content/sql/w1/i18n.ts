import type { Lesson } from '../../types';

export type ContentLang = 'pt' | 'en' | 'es';
export const CONTENT_LANGS: ContentLang[] = ['pt', 'en', 'es'];

/** Cada arquivo lNN.ts exporta `lesson`: a mesma lição nos 3 idiomas.
 *  Regras: mesmos ids de passo, mesma ordem e tipos, e o MESMO SQL (solution, example, answer, wrongCode)
 *  nos três idiomas. Só textos para a pessoa mudam. O banco de dados (tabelas e colunas) é o mesmo para todos. */
export type LocalizedLesson = Record<ContentLang, Lesson> & { number: number; boss?: boolean };
