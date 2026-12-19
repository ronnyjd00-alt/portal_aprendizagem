import type { Locale } from '../profile/types';

const PT = new Set(['BR', 'PT', 'AO', 'MZ', 'CV', 'GW', 'ST', 'TL']);
const ES = new Set([
  'ES', 'MX', 'AR', 'CO', 'CL', 'PE', 'VE', 'EC', 'GT', 'CU', 'BO', 'DO', 'HN', 'PY', 'SV', 'NI', 'CR', 'PA', 'UY', 'PR', 'GQ',
]);

// Fuso horário → país, só para os fusos mais comuns (fallback quando não há IP).
const TZ_COUNTRY: Record<string, string> = {
  'America/Sao_Paulo': 'BR', 'America/Bahia': 'BR', 'America/Fortaleza': 'BR', 'America/Recife': 'BR',
  'America/Manaus': 'BR', 'America/Belem': 'BR', 'America/Cuiaba': 'BR', 'America/Porto_Velho': 'BR',
  'Europe/Lisbon': 'PT', 'Africa/Luanda': 'AO', 'Africa/Maputo': 'MZ',
  'Europe/Madrid': 'ES', 'Atlantic/Canary': 'ES', 'America/Mexico_City': 'MX', 'America/Argentina/Buenos_Aires': 'AR',
  'America/Bogota': 'CO', 'America/Santiago': 'CL', 'America/Lima': 'PE', 'America/Caracas': 'VE',
  'America/Guayaquil': 'EC', 'America/Montevideo': 'UY', 'America/Asuncion': 'PY', 'America/La_Paz': 'BO',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
  'Europe/London': 'GB', 'America/Toronto': 'CA',
};

export const LOCALES: Locale[] = ['pt', 'en', 'es'];
export const LOCALE_KEY = 'portal.locale';

export function localeForCountry(country: string): Locale | null {
  const c = country.toUpperCase();
  if (PT.has(c)) return 'pt';
  if (ES.has(c)) return 'es';
  return c ? 'en' : null;
}

export function localeFromLanguages(langs: readonly string[]): Locale | null {
  for (const l of langs) {
    const base = l.toLowerCase().split('-')[0];
    if (base === 'pt' || base === 'es' || base === 'en') return base;
  }
  return null;
}

export function countryFromTimeZone(tz?: string): string {
  return (tz && TZ_COUNTRY[tz]) || '';
}

/** Lê o país do Cloudflare (/cdn-cgi/trace → loc=BR). Fora do Cloudflare devolve ''. */
export async function countryFromTrace(fetchFn: typeof fetch = fetch): Promise<string> {
  try {
    if (import.meta.env.BASE_URL !== '/') return '';
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1500);
    const r = await fetchFn('/cdn-cgi/trace', { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) return '';
    const m = /^loc=([A-Z]{2})$/m.exec(await r.text());
    return m && m[1] !== 'XX' ? m[1] : '';
  } catch {
    return '';
  }
}

export interface Detected {
  locale: Locale;
  country: string;
  /** de onde veio o idioma: escolha salva, país ou navegador */
  source: 'saved' | 'country' | 'browser' | 'default';
}

/**
 * Ordem: 1) escolha salva; 2) país (IP do Cloudflare, senão fuso horário); 3) idiomas do navegador.
 */
export async function detectLocale(opts: {
  saved?: string | null;
  languages?: readonly string[];
  timeZone?: string;
  traceCountry?: () => Promise<string>;
} = {}): Promise<Detected> {
  const saved = opts.saved !== undefined ? opts.saved : safeGet(LOCALE_KEY);
  const tz = opts.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const country = (await (opts.traceCountry ?? countryFromTrace)()) || countryFromTimeZone(tz);
  if (saved && (LOCALES as string[]).includes(saved)) return { locale: saved as Locale, country, source: 'saved' };
  const byCountry = localeForCountry(country);
  if (byCountry) return { locale: byCountry, country, source: 'country' };
  const langs = opts.languages ?? (typeof navigator !== 'undefined' ? navigator.languages : []);
  const byLang = localeFromLanguages(langs);
  if (byLang) return { locale: byLang, country, source: 'browser' };
  return { locale: 'en', country, source: 'default' };
}

function safeGet(k: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null;
  } catch {
    return null;
  }
}
