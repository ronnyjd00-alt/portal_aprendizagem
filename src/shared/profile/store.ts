import type { Locale, Theme, UserProfile } from './types';

export const PROFILE_KEY = 'portal.profile.v1';

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;
const memory = new Map<string, string>();
const fallback: Storage = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => void memory.set(k, v),
  removeItem: (k) => void memory.delete(k),
};
const storage = (): Storage => (typeof localStorage !== 'undefined' ? localStorage : fallback);

const uuid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function emptyProfile(locale: Locale = 'pt', country = '', theme: Theme = 'night'): UserProfile {
  return {
    id: uuid(),
    locale,
    country,
    name: '',
    interests: [],
    selfLevel: {},
    wantsPlacementTest: {},
    dailyMinutes: 10,
    mascot: 'rubi',
    theme,
    plan: [],
    waitlist: [],
    onboardingStep: 0,
    onboardingDone: false,
    createdAt: new Date().toISOString(),
  };
}

type Listener = (p: UserProfile | null) => void;
const listeners = new Set<Listener>();

/** Avisa quem está ouvindo (ex.: o hook useProfile) quando o perfil muda. */
export function subscribeProfile(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function loadProfile(): UserProfile | null {
  try {
    const raw = storage().getItem(PROFILE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<UserProfile>;
    // completa campos que versões antigas não tinham
    return { ...emptyProfile(), ...p } as UserProfile;
  } catch {
    return null;
  }
}

export function saveProfile(p: UserProfile): UserProfile {
  storage().setItem(PROFILE_KEY, JSON.stringify(p));
  listeners.forEach((fn) => fn(p));
  return p;
}

/** Junta as mudanças ao perfil salvo (cria um perfil novo se ainda não existir). */
export function updateProfile(patch: Partial<UserProfile>): UserProfile {
  const current = loadProfile() ?? emptyProfile(patch.locale, patch.country, patch.theme);
  return saveProfile({ ...current, ...patch });
}

export function clearProfile() {
  storage().removeItem(PROFILE_KEY);
  listeners.forEach((fn) => fn(null));
}
