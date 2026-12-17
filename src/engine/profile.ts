import type { Locale } from '../i18n';
import type { MascotId } from '../components/Mascot';

export type SqlLevel = 'none' | 'some' | 'pro';

export interface Profile {
  version: 1;
  name: string;
  mascot: MascotId;
  locale: Locale | null; // null = seguir o navegador
  sqlLevel: SqlLevel;
  voice: boolean;
  createdAt: string;
}

const KEY = 'trilha-do-saber:profile:v1';

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export function saveProfile(p: Profile | null) {
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch {
    /* modo privado */
  }
}
