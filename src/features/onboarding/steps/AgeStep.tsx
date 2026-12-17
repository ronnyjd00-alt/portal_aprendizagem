import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Chip } from '../../../shared/ui';
import type { AgeRange } from '../../../shared/profile';

const AGE_RANGES: AgeRange[] = ['13-17', '18-24', '25-34', '35-44', '45+'];

interface Props {
  ageRange?: AgeRange;
  under13: boolean;
  onSelectAge: (range: AgeRange) => void;
  onSelectUnder13: () => void;
}

export function AgeStep({ ageRange, under13, onSelectAge, onSelectUnder13 }: Props) {
  const { t } = useTranslation('onboarding');

  return (
    <div className="ob-step-stack">
      <motion.h1
        className="ob-title"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {t('age.title')}
      </motion.h1>

      <div className="ob-age-chips" role="group" aria-label={t('age.title')}>
        {AGE_RANGES.map((range, i) => (
          <motion.div
            key={range}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.04 * (i + 1) }}
          >
            <Chip
              selected={!under13 && ageRange === range}
              className="ob-age-chip"
              onClick={() => onSelectAge(range)}
            >
              {t(`age.ranges.${range}`)}
            </Chip>
          </motion.div>
        ))}
      </div>

      <motion.p
        className="t2 ob-helper"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.24 }}
      >
        {t('age.helper')}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.28 }}
      >
        <button
          type="button"
          className={`ob-link-subtle ${under13 ? 'active' : ''}`}
          onClick={onSelectUnder13}
        >
          {t('age.under13Link')}
        </button>
      </motion.div>

      <AnimatePresence>
        {under13 && (
          <motion.div
            className="ob-under13-card"
            role="alert"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <p>{t('age.under13Message')}</p>
            <span className="t2 ob-under13-hint">{t('age.under13Hint')}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
