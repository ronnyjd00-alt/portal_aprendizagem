// i18n leve, sem dependências: o idioma vem do navegador (localização do usuário) e pode ser trocado no perfil.
import { pt } from './pt';
import { en } from './en';
import { es } from './es';

export type Locale = 'pt' | 'en' | 'es';
export type Dict = typeof pt;
export type Key = keyof Dict;

export const LOCALES: { id: Locale; label: string; flag: string; speech: string }[] = [
  { id: 'pt', label: 'Português', flag: '🇧🇷', speech: 'pt-BR' },
  { id: 'en', label: 'English', flag: '🇺🇸', speech: 'en-US' },
  { id: 'es', label: 'Español', flag: '🇪🇸', speech: 'es-ES' },
];

const DICTS: Record<Locale, Dict> = { pt, en, es };

/** Escolhe o primeiro idioma suportado da lista de preferências do navegador. */
export function detectLocale(langs: readonly string[] = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : []): Locale {
  for (const l of langs) {
    const base = l.toLowerCase().split('-')[0];
    if (base === 'pt' || base === 'en' || base === 'es') return base;
  }
  return 'en';
}

export function translate(locale: Locale, key: Key, vars?: Record<string, string | number>): string {
  let s: string = DICTS[locale][key] ?? pt[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

export function speechLang(locale: Locale) {
  return LOCALES.find((l) => l.id === locale)!.speech;
}
