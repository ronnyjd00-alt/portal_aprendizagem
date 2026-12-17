import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { SelectCard } from '../../../shared/ui';
import type { Goal } from '../../../shared/profile';
import { GoalIcon } from '../icons';

const GOALS: Goal[] = [
  'job',
  'promotion',
  'career-change',
  'studies',
  'travel',
  'own-business',
  'curiosity',
];

interface Props {
  goal?: Goal;
  goalDetail: string;
  onSelectGoal: (goal: Goal) => void;
  onChangeDetail: (detail: string) => void;
}

export function GoalStep({ goal, goalDetail, onSelectGoal, onChangeDetail }: Props) {
  const { t } = useTranslation('onboarding');

  return (
    <div className="ob-step-stack">
      <motion.h1
        className="ob-title"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {t('goal.title')}
      </motion.h1>

      <div className="ob-goal-list">
        {GOALS.map((item, i) => (
          <motion.div
            key={item}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: Math.min(i * 0.04, 0.24) }}
          >
            <SelectCard
              selected={goal === item}
              onToggle={() => onSelectGoal(item)}
              className="ob-goal-card"
            >
              <span className="ob-goal-icon">
                <GoalIcon goal={item} />
              </span>
              <span className="ob-goal-label">{t(`goal.options.${item}`)}</span>
            </SelectCard>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="ob-field ob-goal-detail"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.28 }}
      >
        <label htmlFor="ob-goal-detail" className="ob-label">
          {t('goal.detailLabel')}
        </label>
        <input
          id="ob-goal-detail"
          type="text"
          className="ob-input"
          value={goalDetail}
          onChange={(e) => onChangeDetail(e.target.value)}
          placeholder={t('goal.detailPlaceholder')}
          maxLength={140}
        />
      </motion.div>
    </div>
  );
}
