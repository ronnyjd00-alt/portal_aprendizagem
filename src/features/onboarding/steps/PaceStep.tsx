import { useState } from 'react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Button, Card, CountUp, SelectCard } from '../../../shared/ui';
import type { DailyMinutes, TrackId } from '../../../shared/profile';
import { BellIcon } from '../icons';
import { computeProjectedLessons } from '../validation';

const PACE_OPTIONS: DailyMinutes[] = [5, 10, 15, 20];

interface Props {
  dailyMinutes: DailyMinutes;
  primaryTrack: TrackId;
  reminderTime?: string;
  onSelectMinutes: (minutes: DailyMinutes) => void;
  onSaveReminder: (time?: string) => void;
}

export function PaceStep({
  dailyMinutes,
  primaryTrack,
  reminderTime,
  onSelectMinutes,
  onSaveReminder,
}: Props) {
  const { t } = useTranslation('onboarding');
  const [time, setTime] = useState(reminderTime || '20:00');
  const [reminderStatus, setReminderStatus] = useState<'idle' | 'saved' | 'denied' | 'skipped'>(
    reminderTime ? 'saved' : 'idle',
  );

  const projectedLessons = computeProjectedLessons(dailyMinutes);
  const trackName = t(`interests.tracks.${primaryTrack}.name`);

  const handleEnableReminder = async () => {
    onSaveReminder(time);
    if (typeof Notification === 'undefined') {
      setReminderStatus('saved');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setReminderStatus(perm === 'denied' ? 'denied' : 'saved');
    } catch {
      setReminderStatus('saved');
    }
  };

  const handleSkipReminder = () => {
    onSaveReminder(undefined);
    setReminderStatus('skipped');
  };

  return (
    <div className="ob-step-stack">
      <motion.h1
        className="ob-title"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {t('pace.title')}
      </motion.h1>

      <div className="ob-pace-grid">
        {PACE_OPTIONS.map((mins, i) => (
          <motion.div
            key={mins}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.04 * (i + 1) }}
          >
            <SelectCard
              selected={dailyMinutes === mins}
              onToggle={() => onSelectMinutes(mins)}
              className="ob-pace-card"
            >
              {mins === 10 && <span className="ob-popular-badge">{t('pace.badgePopular')}</span>}
              <strong className="ob-pace-mins">{t(`pace.options.${mins}.minutes`)}</strong>
              <span className="t2 ob-pace-label">{t(`pace.options.${mins}.label`)}</span>
            </SelectCard>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.2 }}
      >
        <Card className="ob-projection-card">
          <p className="ob-projection-text">
            {t('pace.projectionPrefix')}
            <strong className="ob-projection-num">
              <CountUp value={projectedLessons} ms={450} />
            </strong>
            {t('pace.projectionSuffix', { track: trackName })}
          </p>
        </Card>
      </motion.div>

      <motion.section
        className="ob-reminder-box"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.24 }}
      >
        <div className="ob-reminder-head">
          <BellIcon />
          <h2>{t('pace.reminderHeading')}</h2>
        </div>

        <div className="ob-reminder-controls">
          <label htmlFor="ob-reminder-time" className="sr-only">
            {t('pace.reminderTimeLabel')}
          </label>
          <input
            id="ob-reminder-time"
            type="time"
            className="ob-input ob-time-input"
            value={time}
            onChange={(e) => {
              setTime(e.target.value);
              if (reminderStatus === 'saved') onSaveReminder(e.target.value);
            }}
          />
          <Button variant="secondary" onClick={handleEnableReminder}>
            {t('pace.reminderEnable')}
          </Button>
          <Button variant="ghost" onClick={handleSkipReminder}>
            {t('pace.reminderLater')}
          </Button>
        </div>

        {reminderStatus !== 'idle' && (
          <p className="t2 ob-reminder-status" role="status" aria-live="polite">
            {reminderStatus === 'saved'
              ? t('pace.reminderSaved', { time })
              : reminderStatus === 'denied'
                ? t('pace.reminderDenied', { time })
                : t('pace.reminderSkipped')}
          </p>
        )}
      </motion.section>
    </div>
  );
}
