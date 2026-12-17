import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { LivingScene } from '../../../shared/scene/LivingScene';
import { LangSwitch } from '../../../shared/LangThemeSwitch';
import { Button, Sheet, SpeechBubble, Toast } from '../../../shared/ui';
import { LOCALES } from '../../../shared/locale/detect';
import { setLocale } from '../../../shared/i18n';
import { loadProfile, updateProfile, type Locale } from '../../../shared/profile';
import { track } from '../../../shared/analytics';
import { CompanionMascot } from '../mascots';
import { formatCountryName, readDetectedLocale } from '../validation';

interface Props {
  onStart: () => void;
  onHaveAccount: () => void;
}

const enter = (delay: number) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.2, delay, ease: [0.22, 1, 0.36, 1] as const },
});

export function WelcomeStep({ onStart, onHaveAccount }: Props) {
  const { t, i18n } = useTranslation('onboarding');
  const tc = useTranslation('common').t;
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [langSheetOpen, setLangSheetOpen] = useState(false);

  useEffect(() => {
    const detected = readDetectedLocale();
    if (!detected || !detected.country) return;
    const activeLocale = (i18n.language as Locale) || 'pt';
    const countryName = formatCountryName(detected.country, activeLocale);
    const languageName = tc(`locale.${detected.locale}`);
    setToastMsg(t('toast.detected', { country: countryName, language: languageName }));
    setToastOpen(true);
  }, [i18n.language, t, tc]);

  const chooseLocale = (loc: Locale) => {
    setLocale(loc);
    if (loadProfile()) updateProfile({ locale: loc });
    track('locale_change', { locale: loc });
    setLangSheetOpen(false);
  };

  return (
    <div className="ob-welcome">
      <LivingScene intensity={1} />

      <header className="ob-welcome-top">
        <span className="ob-brand">{tc('brand')}</span>
        <LangSwitch />
      </header>

      <main className="ob-welcome-main">
        <div className="ob-welcome-mascot">
          <div className="ob-welcome-bubble">
            <SpeechBubble text={t('welcome.mascotLine')} />
          </div>
          <CompanionMascot id="rubi" mood="happy" size={164} introHop />
        </div>

        <motion.div className="ob-welcome-card" {...enter(0.04)}>
          <motion.h1 className="ob-welcome-title" {...enter(0.08)}>
            {t('welcome.title')}
          </motion.h1>
          <motion.p className="ob-welcome-sub t2" {...enter(0.12)}>
            {t('welcome.subtitle')}
          </motion.p>
          <motion.div className="ob-welcome-actions" {...enter(0.16)}>
            <Button block onClick={onStart}>
              {t('welcome.start')}
            </Button>
            <Button
              block
              variant="secondary"
              className="ob-btn-solid"
              onClick={onHaveAccount}
            >
              {t('welcome.haveAccount')}
            </Button>
          </motion.div>
        </motion.div>
      </main>

      <Toast
        open={toastOpen}
        message={toastMsg}
        action={t('toast.changeAction')}
        onAction={() => setLangSheetOpen(true)}
        onClose={() => setToastOpen(false)}
        ms={5000}
      />

      <Sheet
        open={langSheetOpen}
        onClose={() => setLangSheetOpen(false)}
        title={t('toast.langSheetTitle')}
      >
        <p className="t2 ob-sheet-sub">{t('toast.langSheetSub')}</p>
        <div className="ob-lang-list">
          {LOCALES.map((loc) => (
            <Button
              key={loc}
              block
              variant={i18n.language === loc ? 'primary' : 'secondary'}
              onClick={() => chooseLocale(loc)}
            >
              {loc.toUpperCase()} · {tc(`locale.${loc}`)}
            </Button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
