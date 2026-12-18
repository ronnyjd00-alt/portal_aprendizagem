// Contrato comum entre o onboarding (Antigravity) e o resto do portal (Claude).
// Mudanças aqui precisam ser combinadas: os dois lados dependem destes nomes.

export type Locale = 'pt' | 'en' | 'es';
export type TrackId = 'sql' | 'python' | 'excel' | 'powerbi' | 'english' | 'spanish' | 'portuguese';
export type Level = 'none' | 'basic' | 'intermediate' | 'advanced';
export type AgeRange = '13-17' | '18-24' | '25-34' | '35-44' | '45+';
export type Goal = 'job' | 'promotion' | 'career-change' | 'studies' | 'travel' | 'own-business' | 'curiosity';
export type DailyMinutes = 5 | 10 | 15 | 20;
export type MascotId = 'rubi' | 'bento' | 'luna';
export type Theme = 'night' | 'day';
export type MapQualityPref = 'auto' | 'high' | 'medium' | 'low' | 'economy';

export interface UserProfile {
  id: string; // uuid local até existir login
  locale: Locale;
  country: string; // ISO-2, ex.: 'BR'
  name: string;
  ageRange?: AgeRange;
  interests: TrackId[]; // 1 a 3
  goal?: Goal;
  goalDetail?: string;
  selfLevel: Partial<Record<TrackId, Level>>;
  wantsPlacementTest: Partial<Record<TrackId, boolean>>;
  dailyMinutes: DailyMinutes;
  reminderTime?: string; // '20:00'
  mascot: MascotId;
  theme: Theme;
  mapQuality?: MapQualityPref;
  plan: TrackId[]; // ordem da trilha personalizada (buildPlan)
  waitlist: string[]; // categorias "em breve" que a pessoa quer acompanhar
  onboardingStep: number; // para retomar de onde parou
  onboardingDone: boolean;
  createdAt: string;
}

export const MAX_INTERESTS = 3;

/** Meta diária em XP = minutos × 10. */
export const dailyGoalXp = (minutes: DailyMinutes) => minutes * 10;
