import { useTranslation } from 'react-i18next';
import { LivingScene } from '../../shared/scene/LivingScene';
import { Mascot } from '../../shared/mascot/Mascot';
import { Button, Card } from '../../shared/ui';
import { LangSwitch, ThemeSwitch } from '../../shared/LangThemeSwitch';
import { buildPlan, emptyProfile, saveProfile, type Locale } from '../../shared/profile';

// Substituto até o onboarding do Antigravity entrar no main. Cria um perfil de teste para navegar.
export function OnboardingPlaceholder({ onDone }: { onDone: () => void }) {
  const { t, i18n } = useTranslation();
  const createTest = () => {
    const locale = i18n.language as Locale;
    const p = { ...emptyProfile(locale), name: 'Rony', goal: 'job' as const, interests: ['sql', 'excel', 'powerbi'] as const };
    saveProfile({ ...p, interests: [...p.interests], plan: buildPlan({ ...p, interests: [...p.interests] }), onboardingDone: true, theme: (document.documentElement.dataset.theme as 'night' | 'day') ?? 'night' });
    onDone();
  };
  return (
    <div className="ui-root" style={{ position: 'relative', minHeight: '100dvh' }}>
      <LivingScene />
      <div style={{ position: 'relative', zIndex: 2, minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <Card style={{ maxWidth: 440, textAlign: 'center', display: 'grid', gap: 16, justifyItems: 'center', padding: 28 }}>
          <Mascot size={120} />
          <p style={{ margin: 0 }}>{t('placeholder.onboarding')}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <LangSwitch />
            <ThemeSwitch />
          </div>
          <Button block onClick={createTest}>{t('placeholder.createTest')}</Button>
        </Card>
      </div>
    </div>
  );
}
