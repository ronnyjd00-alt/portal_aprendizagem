import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { SelectCard } from '../../../shared/ui';
import { setTheme } from '../../../shared/LangThemeSwitch';
import type { MascotId, Theme } from '../../../shared/profile';
import { CompanionMascot } from '../mascots';

const MASCOTS: MascotId[] = ['rubi', 'bento', 'luna'];
const THEMES: Theme[] = ['night', 'day'];

interface Props {
  mascot: MascotId;
  theme: Theme;
  mascotJumpKey: number;
  onSelectMascot: (id: MascotId) => void;
  onSelectTheme: (theme: Theme) => void;
}

export function CompanionThemeStep({
  mascot,
  theme,
  mascotJumpKey,
  onSelectMascot,
  onSelectTheme,
}: Props) {
  const { t } = useTranslation('onboarding');

  return (
    <div className="ob-step-stack">
      <motion.h1
        className="ob-title"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {t('companion.title')}
      </motion.h1>

      <div className="ob-mascot-carousel" role="group" aria-label={t('companion.title')}>
        {MASCOTS.map((id, i) => {
          const isSelected = mascot === id;
          return (
            <motion.div
              key={id}
              className="ob-mascot-slide"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: 0.04 * (i + 1) }}
            >
              <SelectCard
                selected={isSelected}
                onToggle={() => onSelectMascot(id)}
                className="ob-mascot-card"
              >
                <div className="ob-mascot-art">
                  <CompanionMascot
                    id={id}
                    mood={isSelected ? 'celebrate' : 'happy'}
                    size={76}
                    celebrateKey={isSelected ? mascotJumpKey : undefined}
                  />
                </div>
                <strong className="ob-mascot-name">{t(`companion.mascots.${id}.name`)}</strong>
                <span className="t2 ob-mascot-trait">{t(`companion.mascots.${id}.trait`)}</span>
              </SelectCard>
            </motion.div>
          );
        })}
      </div>

      <motion.section
        className="ob-theme-section"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.16 }}
      >
        <h2 className="ob-section-title">{t('companion.themeTitle')}</h2>
        <div className="ob-theme-grid">
          {THEMES.map((th) => (
            <SelectCard
              key={th}
              selected={theme === th}
              onToggle={() => {
                setTheme(th);
                onSelectTheme(th);
              }}
              className="ob-theme-card"
            >
              <div className={`ob-theme-mini preview-${th}`} aria-hidden="true">
                <span className="ob-mini-orb" />
                <span className="ob-mini-hill-back" />
                <span className="ob-mini-hill-front" />
                <span className="ob-mini-window" />
                <span className="ob-mini-pill" />
              </div>
              <strong>{t(`companion.themes.${th}.name`)}</strong>
              <span className="t2 ob-theme-desc">{t(`companion.themes.${th}.desc`)}</span>
            </SelectCard>
          ))}
        </div>
      </motion.section>
    </div>
  );
}
