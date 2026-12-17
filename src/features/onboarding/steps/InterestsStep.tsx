import { useState } from 'react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Button, SelectCard, Sheet } from '../../../shared/ui';
import {
  MAX_INTERESTS,
  SOON_CATEGORIES,
  visibleTracks,
  type Locale,
  type SoonCategory,
  type TrackId,
} from '../../../shared/profile';
import { LockIcon, OnboardingTrackBadge } from '../icons';

interface Props {
  locale: Locale;
  selected: TrackId[];
  waitlist: string[];
  onToggleTrack: (id: TrackId) => boolean;
  onJoinWaitlist: (category: SoonCategory) => void;
}

export function InterestsStep({
  locale,
  selected,
  waitlist,
  onToggleTrack,
  onJoinWaitlist,
}: Props) {
  const { t } = useTranslation('onboarding');
  const [shakingId, setShakingId] = useState<TrackId | null>(null);
  const [activeSoon, setActiveSoon] = useState<SoonCategory | null>(null);

  const tracks = visibleTracks(locale);

  const handleToggle = (id: TrackId) => {
    const hitLimit = onToggleTrack(id);
    if (hitLimit) {
      setShakingId(null);
      window.requestAnimationFrame(() => setShakingId(id));
      window.setTimeout(() => setShakingId((cur) => (cur === id ? null : cur)), 380);
    }
  };

  const activeSoonLabel = activeSoon ? t(`interests.soonCategories.${activeSoon}`) : '';
  const alreadyJoined = activeSoon ? waitlist.includes(activeSoon) : false;

  return (
    <div className="ob-step-stack">
      <div className="ob-header-group">
        <motion.h1
          className="ob-title"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {t('interests.title')}
        </motion.h1>
        <motion.div
          className="ob-sub-row"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.04 }}
        >
          <p className="t2 ob-sub">{t('interests.subtitle')}</p>
          <span className="ob-counter" aria-live="polite">
            {t('interests.selectedCount', { count: selected.length, max: MAX_INTERESTS })}
          </span>
        </motion.div>
      </div>

      <div className="ob-tracks-grid">
        {tracks.map((trackInfo, i) => {
          const isSelected = selected.includes(trackInfo.id);
          const isShaking = shakingId === trackInfo.id;
          return (
            <motion.div
              key={trackInfo.id}
              initial={{ opacity: 0, y: 8 }}
              animate={
                isShaking
                  ? { opacity: 1, y: 0, x: [0, -7, 7, -5, 5, 0] }
                  : { opacity: 1, y: 0, x: 0 }
              }
              transition={
                isShaking
                  ? { duration: 0.34 }
                  : { duration: 0.2, delay: Math.min(i * 0.04, 0.24) }
              }
            >
              <SelectCard
                selected={isSelected}
                onToggle={() => handleToggle(trackInfo.id)}
                className="ob-track-card"
              >
                <OnboardingTrackBadge id={trackInfo.id} size={38} />
                <strong className="ob-track-name">
                  {t(`interests.tracks.${trackInfo.id}.name`)}
                </strong>
                <span className="t2 ob-track-pitch">
                  {t(`interests.tracks.${trackInfo.id}.pitch`)}
                </span>
              </SelectCard>
            </motion.div>
          );
        })}
      </div>

      <motion.section
        className="ob-soon-section"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.24 }}
      >
        <h2 className="ob-soon-heading t2">{t('interests.soonHeading')}</h2>
        <div className="ob-soon-row">
          {SOON_CATEGORIES.map((category) => {
            const joined = waitlist.includes(category);
            const label = t(`interests.soonCategories.${category}`);
            return (
              <button
                key={category}
                type="button"
                className={`ob-soon-chip ${joined ? 'joined' : ''}`}
                aria-label={t('interests.soonLockAria', { category: label })}
                onClick={() => setActiveSoon(category)}
              >
                <LockIcon />
                <span>{label}</span>
                {joined && <span className="ob-soon-badge">{t('interests.soonJoined')}</span>}
              </button>
            );
          })}
        </div>
      </motion.section>

      <Sheet
        open={Boolean(activeSoon)}
        onClose={() => setActiveSoon(null)}
        title={t('interests.waitlistTitle')}
      >
        <p className="t2 ob-sheet-sub">
          {alreadyJoined
            ? t('interests.waitlistAlready', { category: activeSoonLabel })
            : t('interests.waitlistBody', { category: activeSoonLabel })}
        </p>
        <div className="ob-sheet-actions">
          {!alreadyJoined && activeSoon && (
            <Button
              block
              onClick={() => {
                onJoinWaitlist(activeSoon);
                setActiveSoon(null);
              }}
            >
              {t('interests.waitlistCta')}
            </Button>
          )}
          <Button block variant="secondary" onClick={() => setActiveSoon(null)}>
            {t('meta.close')}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
