import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Card, celebrate } from '../../../shared/ui';
import { dailyGoalXp, type DailyMinutes, type TrackId } from '../../../shared/profile';
import { CheckCircleIcon, OnboardingTrackBadge } from '../icons';

interface Props {
  name: string;
  plan: TrackId[];
  dailyMinutes: DailyMinutes;
  onReady: () => void;
}

const CHECK_KEYS = ['interests', 'level', 'map'] as const;

function prefersReduced(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function PlanRevealStep({ name, plan, dailyMinutes, onReady }: Props) {
  const { t } = useTranslation('onboarding');
  const instant = prefersReduced();
  const [checkedCount, setCheckedCount] = useState(instant ? 3 : 0);
  const [revealed, setRevealed] = useState(instant);

  useEffect(() => {
    if (instant) {
      onReady();
      return;
    }
    const timers = [
      window.setTimeout(() => setCheckedCount(1), 650),
      window.setTimeout(() => setCheckedCount(2), 1450),
      window.setTimeout(() => setCheckedCount(3), 2200),
      window.setTimeout(() => {
        setRevealed(true);
        celebrate();
        onReady();
      }, 2500),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [instant, onReady]);

  const firstTrack = plan[0] ?? 'sql';
  const xp = dailyGoalXp(dailyMinutes);

  if (!revealed) {
    return (
      <div className="ob-step-stack ob-building">
        <motion.h1
          className="ob-title"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {t('plan.buildingTitle')}
        </motion.h1>

        <ul className="ob-build-list" aria-live="polite">
          {CHECK_KEYS.map((key, idx) => {
            const done = checkedCount > idx;
            return (
              <motion.li
                key={key}
                className={`ob-build-item ${done ? 'done' : ''}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.06 }}
              >
                <CheckCircleIcon done={done} />
                <span>{t(`plan.checklist.${key}`)}</span>
              </motion.li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <div className="ob-step-stack">
      <motion.h1
        className="ob-title"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        {t('plan.readyTitle', { name })}
      </motion.h1>

      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <Card tilt className="ob-plan-card">
          <div className="ob-plan-block">
            <span className="t2 ob-plan-label">{t('plan.orderLabel')}</span>
            <div className="ob-plan-tracks">
              {plan.map((trackId, index) => (
                <div key={trackId} className="ob-plan-track-item">
                  <div className={`ob-plan-pill ${index === 0 ? 'primary' : ''}`}>
                    <OnboardingTrackBadge id={trackId} size={32} />
                    <strong>{t(`interests.tracks.${trackId}.name`)}</strong>
                  </div>
                  {index < plan.length - 1 && (
                    <span className="ob-plan-arrow t2" aria-hidden="true">
                      →
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="ob-plan-divider" />

          <div className="ob-plan-stats">
            <div className="ob-plan-stat">
              <span className="ob-plan-xp-badge">
                {t('plan.dailyGoal', { minutes: dailyMinutes, xp })}
              </span>
            </div>

            <div className="ob-plan-first-phase">
              <span className="t2">{t('plan.firstPhaseLabel')}</span>{' '}
              <strong>{t(`plan.firstPhases.${firstTrack}`)}</strong>
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
