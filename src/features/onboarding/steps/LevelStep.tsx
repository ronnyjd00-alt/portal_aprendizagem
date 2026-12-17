import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Button, SelectCard } from '../../../shared/ui';
import type { Level, TrackId } from '../../../shared/profile';
import { OnboardingTrackBadge } from '../icons';

const LEVELS: Level[] = ['none', 'basic', 'intermediate', 'advanced'];

interface Props {
  trackId: TrackId;
  subIndex: number;
  subTotal: number;
  selectedLevel?: Level;
  wantsPlacement: boolean;
  onSelectLevel: (level: Level) => void;
  onChoosePlacement: () => void;
}

export function LevelStep({
  trackId,
  subIndex,
  subTotal,
  selectedLevel,
  wantsPlacement,
  onSelectLevel,
  onChoosePlacement,
}: Props) {
  const { t } = useTranslation('onboarding');
  const trackName = t(`interests.tracks.${trackId}.name`);

  return (
    <div className="ob-step-stack">
      <motion.div
        className="ob-level-head"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <OnboardingTrackBadge id={trackId} size={44} />
        <div className="ob-level-meta">
          <span className="ob-track-pill">{trackName}</span>
          {subTotal > 1 && (
            <span className="t2 ob-substep-tag">
              {t('meta.substepCount', { current: subIndex + 1, total: subTotal })}
            </span>
          )}
        </div>
      </motion.div>

      <motion.h1
        className="ob-title"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.04 }}
      >
        {t('level.title', { track: trackName })}
      </motion.h1>

      <div className="ob-level-list">
        {LEVELS.map((lvl, i) => (
          <motion.div
            key={lvl}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.04 * (i + 2) }}
          >
            <SelectCard
              selected={!wantsPlacement && selectedLevel === lvl}
              onToggle={() => onSelectLevel(lvl)}
              className="ob-level-card"
            >
              <strong>{t(`level.options.${lvl}.label`)}</strong>
              <span className="t2 ob-level-desc">{t(`level.options.${lvl}.desc`)}</span>
            </SelectCard>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="ob-placement-box"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.24 }}
      >
        <Button block variant="secondary" onClick={onChoosePlacement}>
          {t('level.placementCta')}
        </Button>
        <p className="t2 ob-helper">{t('level.placementHelper')}</p>
      </motion.div>
    </div>
  );
}
