import {
  MAX_INTERESTS,
  visibleTracks,
  type AgeRange,
  type DailyMinutes,
  type Locale,
  type TrackId,
  type UserProfile,
} from '../../shared/profile';

export type NameError = 'short' | 'long' | 'numbers';

export interface NameValidation {
  valid: boolean;
  cleaned: string;
  error?: NameError;
}

export const NAME_MIN_LEN = 2;
export const NAME_MAX_LEN = 30;
export const TOTAL_PROGRESS_SEGMENTS = 9;
export const GUARDIAN_EMAIL_KEY = 'portal.onboarding.guardianEmail.v1';

/** Valida nome: 2 a 30 caracteres (sem números). */
export function validateName(raw: string): NameValidation {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (/\d/.test(cleaned)) {
    return { valid: false, cleaned, error: 'numbers' };
  }
  if (cleaned.length < NAME_MIN_LEN) {
    return { valid: false, cleaned, error: 'short' };
  }
  if (cleaned.length > NAME_MAX_LEN) {
    return { valid: false, cleaned, error: 'long' };
  }
  return { valid: true, cleaned };
}

/** Verifica se a faixa de idade permite avançar (bloqueia menor de 13 anos). */
export function canAdvanceAge(ageRange?: AgeRange, under13 = false): boolean {
  return !under13 && Boolean(ageRange);
}

/** Alterna um interesse respeitando o limite MAX_INTERESTS (3). */
export function toggleInterest(
  current: TrackId[],
  id: TrackId,
): { next: TrackId[]; hitLimit: boolean } {
  if (current.includes(id)) {
    return { next: current.filter((item) => item !== id), hitLimit: false };
  }
  if (current.length >= MAX_INTERESTS) {
    return { next: current, hitLimit: true };
  }
  return { next: [...current, id], hitLimit: false };
}

/** Remove qualquer trilha de idioma que coincida com a língua nativa do usuário. */
export function filterInterestsForLocale(interests: TrackId[], locale: Locale): TrackId[] {
  const allowed = new Set(visibleTracks(locale).map((t) => t.id));
  return interests.filter((id) => allowed.has(id)).slice(0, MAX_INTERESTS);
}

/** Projeção em 30 dias: n = round(dailyMinutes * 30 / 6). */
export function computeProjectedLessons(dailyMinutes: DailyMinutes): number {
  return Math.round((dailyMinutes * 30) / 6);
}

/** Checa se alguma trilha escolhida pediu teste de nível. */
export function hasAnyPlacementTest(
  profile: Pick<UserProfile, 'interests' | 'wantsPlacementTest'>,
): boolean {
  return profile.interests.some((id) => Boolean(profile.wantsPlacementTest[id]));
}

/** Retorna passo inicial seguro ao retomar o onboarding. */
export function getResumeStep(profile: UserProfile | null): number {
  if (!profile) return 0;
  const raw = Number.isFinite(profile.onboardingStep) ? Math.floor(profile.onboardingStep) : 0;
  const clamped = Math.max(0, Math.min(8, raw));
  if (clamped >= 4 && profile.interests.length === 0) return 3;
  return clamped;
}

/** Validação simples de e-mail. */
export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim());
}

export interface DetectedLocaleInfo {
  locale: Locale;
  country: string;
  source: string;
}

/** Lê a detecção de país/idioma salva no sessionStorage pelo Boot. */
export function readDetectedLocale(): DetectedLocaleInfo | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem('portal.detected');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DetectedLocaleInfo>;
    if (!parsed.country || !parsed.locale) return null;
    return {
      locale: parsed.locale,
      country: parsed.country,
      source: parsed.source ?? 'country',
    };
  } catch {
    return null;
  }
}

/** Formata código ISO-2 (ex.: 'BR') para nome do país na língua ativa. */
export function formatCountryName(countryCode: string, locale: Locale): string {
  const code = countryCode.trim().toUpperCase();
  if (!code) return '';
  try {
    if (typeof Intl !== 'undefined' && 'DisplayNames' in Intl) {
      const dn = new Intl.DisplayNames([locale], { type: 'region' });
      return dn.of(code) ?? code;
    }
  } catch {
    /* fallback */
  }
  return code;
}

export function loadGuardianEmail(): string {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(GUARDIAN_EMAIL_KEY) ?? '' : '';
  } catch {
    return '';
  }
}

export function saveGuardianEmail(email: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const trimmed = email.trim();
    if (trimmed) localStorage.setItem(GUARDIAN_EMAIL_KEY, trimmed);
    else localStorage.removeItem(GUARDIAN_EMAIL_KEY);
  } catch {
    /* ignora sem armazenamento */
  }
}
