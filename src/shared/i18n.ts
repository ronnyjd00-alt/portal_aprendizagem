import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { LOCALE_KEY } from './locale/detect';
import type { Locale } from './profile/types';

// Cada arquivo src/i18n/<língua>/<nome>.json vira o namespace <nome>.
// Quem cria um arquivo novo (ex.: onboarding.json) não precisa mexer aqui.
const files = import.meta.glob('../i18n/*/*.json', { eager: true, import: 'default' }) as Record<string, Record<string, unknown>>;
const resources: Record<string, Record<string, Record<string, unknown>>> = {};
for (const [path, json] of Object.entries(files)) {
  const m = /i18n\/(\w+)\/([\w-]+)\.json$/.exec(path);
  if (!m) continue;
  (resources[m[1]] ??= {})[m[2]] = json;
}

i18n.use(initReactI18next).init({
  resources,
  lng: 'pt',
  fallbackLng: 'pt',
  defaultNS: 'common',
  ns: Object.keys(resources.pt ?? { common: {} }),
  interpolation: { escapeValue: false },
});

export function setLocale(locale: Locale, remember = true) {
  i18n.changeLanguage(locale);
  document.documentElement.lang = locale === 'pt' ? 'pt-BR' : locale;
  if (remember) localStorage.setItem(LOCALE_KEY, locale);
}

export default i18n;
