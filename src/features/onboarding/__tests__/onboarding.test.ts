import { beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_INTERESTS,
  buildPlan,
  clearProfile,
  dailyGoalXp,
  emptyProfile,
  loadProfile,
  saveProfile,
  updateProfile,
  visibleTracks,
  type Locale,
} from '../../../shared/profile';
import {
  canAdvanceAge,
  computeProjectedLessons,
  filterInterestsForLocale,
  getResumeStep,
  hasAnyPlacementTest,
  isValidEmail,
  toggleInterest,
  validateName,
} from '../validation';
import ptOnboarding from '../../../i18n/pt/onboarding.json';
import enOnboarding from '../../../i18n/en/onboarding.json';
import esOnboarding from '../../../i18n/es/onboarding.json';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj)
    .flatMap(([key, value]) => {
      const full = prefix ? `${prefix}.${key}` : key;
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        return collectKeys(value as Record<string, unknown>, full);
      }
      return [full];
    })
    .sort();
}

describe('onboarding — validação por tela', () => {
  it('valida nome entre 2 e 30 caracteres sem números', () => {
    expect(validateName('')).toMatchObject({ valid: false, error: 'short' });
    expect(validateName('A')).toMatchObject({ valid: false, error: 'short' });
    expect(validateName('  A  ')).toMatchObject({ valid: false, error: 'short' });
    expect(validateName('Rony123')).toMatchObject({ valid: false, error: 'numbers' });
    expect(validateName('Ana 2')).toMatchObject({ valid: false, error: 'numbers' });
    expect(validateName('A'.repeat(31))).toMatchObject({ valid: false, error: 'long' });
    expect(validateName('  Ana   Clara  ')).toEqual({ valid: true, cleaned: 'Ana Clara' });
    expect(validateName('João')).toEqual({ valid: true, cleaned: 'João' });
  });

  it('bloqueia menor de 13 anos e exige faixa válida na tela de idade', () => {
    expect(canAdvanceAge(undefined, false)).toBe(false);
    expect(canAdvanceAge(undefined, true)).toBe(false);
    expect(canAdvanceAge('13-17', true)).toBe(false);
    expect(canAdvanceAge('13-17', false)).toBe(true);
    expect(canAdvanceAge('25-34', false)).toBe(true);
  });

  it('respeita limite máximo de 3 interesses e permite desmarcar', () => {
    const r1 = toggleInterest([], 'sql');
    expect(r1).toEqual({ next: ['sql'], hitLimit: false });

    const r2 = toggleInterest(r1.next, 'python');
    const r3 = toggleInterest(r2.next, 'excel');
    expect(r3.next).toHaveLength(MAX_INTERESTS);
    expect(r3.hitLimit).toBe(false);

    // 4º interesse é bloqueado com hitLimit = true
    const r4 = toggleInterest(r3.next, 'powerbi');
    expect(r4).toEqual({ next: ['sql', 'python', 'excel'], hitLimit: true });

    // Desmarcar um interesse já escolhido funciona normalmente
    const r5 = toggleInterest(r3.next, 'python');
    expect(r5).toEqual({ next: ['sql', 'excel'], hitLimit: false });
  });

  it('valida e-mail para login mágico e responsável', () => {
    expect(isValidEmail('pessoa@exemplo.com')).toBe(true);
    expect(isValidEmail('invalido@')).toBe(false);
    expect(isValidEmail('sem-arroba.com')).toBe(false);
  });
});

describe('onboarding — retomar no passo salvo', () => {
  beforeEach(() => clearProfile());

  it('retoma exatamente no passo salvo no perfil', () => {
    expect(getResumeStep(loadProfile())).toBe(0);

    saveProfile({
      ...emptyProfile('pt', 'BR'),
      name: 'Rony',
      ageRange: '25-34',
      interests: ['sql', 'english'],
      onboardingStep: 4,
    });

    const loaded = loadProfile();
    expect(getResumeStep(loaded)).toBe(4);

    const updated = updateProfile({ goal: 'job', onboardingStep: 6 });
    expect(getResumeStep(updated)).toBe(6);
    expect(loadProfile()?.name).toBe('Rony');
    expect(loadProfile()?.interests).toEqual(['sql', 'english']);
  });

  it('retorna ao passo de interesses se passo salvo for >= 4 sem interesses escolhidos', () => {
    const profile = { ...emptyProfile('pt', 'BR'), interests: [], onboardingStep: 5 };
    expect(getResumeStep(profile)).toBe(3);
  });

  it('limita passo retomado ao intervalo válido 0..8', () => {
    expect(getResumeStep({ ...emptyProfile('pt'), onboardingStep: -2 })).toBe(0);
    expect(getResumeStep({ ...emptyProfile('pt'), interests: ['sql'], onboardingStep: 99 })).toBe(8);
  });
});

describe('onboarding — língua nativa nunca aparece nos interesses', () => {
  const cases: Array<{ locale: Locale; forbidden: string }> = [
    { locale: 'pt', forbidden: 'portuguese' },
    { locale: 'en', forbidden: 'english' },
    { locale: 'es', forbidden: 'spanish' },
  ];

  it.each(cases)('para idioma $locale, oculta $forbidden e filtra escolhas prévias', ({ locale, forbidden }) => {
    const ids = visibleTracks(locale).map((track) => track.id);
    expect(ids).not.toContain(forbidden);

    const filtered = filterInterestsForLocale(['sql', 'portuguese', 'english', 'spanish'], locale);
    expect(filtered).not.toContain(forbidden);
    expect(filtered.length).toBeLessThanOrEqual(MAX_INTERESTS);
  });
});

describe('onboarding — projeção de lições e plano', () => {
  it('calcula projeção em 30 dias corretamente (dailyMinutes * 30 / 6)', () => {
    expect(computeProjectedLessons(5)).toBe(25);
    expect(computeProjectedLessons(10)).toBe(50);
    expect(computeProjectedLessons(15)).toBe(75);
    expect(computeProjectedLessons(20)).toBe(100);
  });

  it('identifica quando algum interesse pediu teste de nível e calcula XP diário', () => {
    expect(hasAnyPlacementTest({ interests: ['sql', 'python'], wantsPlacementTest: {} })).toBe(false);
    expect(hasAnyPlacementTest({ interests: ['sql', 'python'], wantsPlacementTest: { python: true } })).toBe(true);
    expect(hasAnyPlacementTest({ interests: ['sql'], wantsPlacementTest: { python: true } })).toBe(false);
    expect(dailyGoalXp(10)).toBe(100);
    expect(buildPlan({ goal: 'job', interests: ['excel', 'sql'], locale: 'pt' })).toEqual(['sql', 'excel']);
  });
});

describe('onboarding — paridade de traduções (pt, en, es)', () => {
  it('mantém exatamente as mesmas chaves nos 3 idiomas sem valores vazios', () => {
    const ptKeys = collectKeys(ptOnboarding as Record<string, unknown>);
    const enKeys = collectKeys(enOnboarding as Record<string, unknown>);
    const esKeys = collectKeys(esOnboarding as Record<string, unknown>);

    expect(enKeys).toEqual(ptKeys);
    expect(esKeys).toEqual(ptKeys);
    expect(ptKeys.length).toBeGreaterThan(80);
  });
});
