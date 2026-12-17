import { useEffect, useState } from 'react';
import { loadProgress, saveProgress, type Progress } from '../../engine/progress';
import { dailyGoalXp, type UserProfile } from '../../shared/profile';

/** Progresso do jogo (XP, ofensiva, estrelas), com a meta diária vinda do perfil. */
export function usePortalProgress(profile: UserProfile | null): Progress {
  const [p, setP] = useState<Progress>(() => loadProgress());
  useEffect(() => {
    if (!profile) return;
    const goal = dailyGoalXp(profile.dailyMinutes);
    if (p.dailyGoal !== goal) {
      const next = { ...p, dailyGoal: goal };
      saveProgress(next);
      setP(next);
    }
  }, [profile, p]);
  return p;
}
