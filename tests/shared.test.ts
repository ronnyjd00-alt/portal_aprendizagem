import { describe, it, expect, beforeEach } from 'vitest';
import { buildPlan, visibleTracks, emptyProfile, loadProfile, saveProfile, updateProfile, clearProfile, dailyGoalXp } from '../src/shared/profile';
import { detectLocale, localeForCountry, localeFromLanguages, countryFromTimeZone } from '../src/shared/locale/detect';

describe('perfil', () => {
  beforeEach(() => clearProfile());
  it('salva, carrega e atualiza', () => {
    expect(loadProfile()).toBeNull();
    saveProfile({ ...emptyProfile('es', 'ES'), name: 'Ana' });
    expect(loadProfile()?.name).toBe('Ana');
    const p = updateProfile({ dailyMinutes: 20, onboardingStep: 4 });
    expect(p.name).toBe('Ana');
    expect(p.dailyMinutes).toBe(20);
    expect(loadProfile()?.onboardingStep).toBe(4);
  });
  it('updateProfile cria perfil se não existir', () => {
    const p = updateProfile({ name: 'Rony', locale: 'pt' });
    expect(p.id).toBeTruthy();
    expect(p.theme).toBe('night');
  });
  it('meta diária = minutos × 10', () => {
    expect(dailyGoalXp(5)).toBe(50);
    expect(dailyGoalXp(20)).toBe(200);
  });
});

describe('trilhas visíveis', () => {
  const ids = (l: 'pt' | 'en' | 'es') => visibleTracks(l).map((t) => t.id);
  it('nunca mostra a língua nativa', () => {
    expect(ids('pt')).not.toContain('portuguese');
    expect(ids('pt')).toEqual(expect.arrayContaining(['english', 'spanish']));
    expect(ids('es')).not.toContain('spanish');
    expect(ids('es')).toEqual(expect.arrayContaining(['english', 'portuguese']));
    expect(ids('en')).not.toContain('english');
  });
  it('sempre mostra as 4 trilhas técnicas', () => {
    for (const l of ['pt', 'en', 'es'] as const) expect(ids(l)).toEqual(expect.arrayContaining(['sql', 'python', 'excel', 'powerbi']));
  });
});

describe('buildPlan', () => {
  it('meta de emprego coloca SQL antes de Excel e Power BI', () => {
    expect(buildPlan({ goal: 'job', interests: ['powerbi', 'excel', 'sql'], locale: 'pt' })).toEqual(['sql', 'excel', 'powerbi']);
  });
  it('viagem coloca a língua primeiro', () => {
    expect(buildPlan({ goal: 'travel', interests: ['sql', 'english'], locale: 'pt' })).toEqual(['english', 'sql']);
  });
  it('remove a língua nativa mesmo se escolhida', () => {
    expect(buildPlan({ goal: 'travel', interests: ['portuguese', 'english'], locale: 'pt' })).toEqual(['english']);
  });
  it('sem interesses, sugere a primeira trilha da meta', () => {
    expect(buildPlan({ goal: 'own-business', interests: [], locale: 'pt' })).toEqual(['excel']);
  });
});

describe('idioma e país', () => {
  it('país define o idioma', () => {
    expect(localeForCountry('BR')).toBe('pt');
    expect(localeForCountry('es')).toBe('es');
    expect(localeForCountry('MX')).toBe('es');
    expect(localeForCountry('US')).toBe('en');
    expect(localeForCountry('')).toBeNull();
  });
  it('idiomas do navegador', () => {
    expect(localeFromLanguages(['fr-FR', 'es-AR'])).toBe('es');
    expect(localeFromLanguages(['de'])).toBeNull();
  });
  it('fuso horário vira país', () => {
    expect(countryFromTimeZone('America/Sao_Paulo')).toBe('BR');
    expect(countryFromTimeZone('Europe/Madrid')).toBe('ES');
  });
  it('ordem: escolha salva > país > navegador', async () => {
    const none = async () => '';
    expect((await detectLocale({ saved: 'en', traceCountry: async () => 'BR', timeZone: 'UTC', languages: [] })).locale).toBe('en');
    expect((await detectLocale({ saved: null, traceCountry: async () => 'ES', timeZone: 'UTC', languages: ['pt-BR'] })).locale).toBe('es');
    expect((await detectLocale({ saved: null, traceCountry: none, timeZone: 'America/Sao_Paulo', languages: ['en'] })).locale).toBe('pt');
    const d = await detectLocale({ saved: null, traceCountry: none, timeZone: 'UTC', languages: ['es-419'] });
    expect(d).toMatchObject({ locale: 'es', source: 'browser' });
    expect((await detectLocale({ saved: null, traceCountry: none, timeZone: 'UTC', languages: ['de'] })).locale).toBe('en');
  });
});
