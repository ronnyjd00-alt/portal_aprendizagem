import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePortalProgress } from './usePortalProgress';
import { updateProfile, useProfile } from '../../shared/profile';
import { today } from '../../engine/progress';
import { track } from '../../shared/analytics';
import { buildCatalog } from '../learn/catalog';
import type { TrackKey } from '../learn/types';
import { loadLastChoice, recommendNextStep, saveLastChoice } from '../journey/recommend';
import { H3aHome } from '../piloto-h3a/H3aHome';
import {
  mapCatalogToStartedItems,
  type GoalMinutes,
  type StartedTrackItem,
} from '../piloto-h3a/data';

function toGoalMinutes(value?: number): GoalMinutes {
  if (value === 10 || value === 15 || value === 20) return value;
  return 15;
}

function readTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.getAttribute('data-theme') === 'day' ? 'light' : 'dark';
}

const ROUTE_BY_TAB = {
  inicio: '/inicio',
  explorar: '/aprender',
  praticar: '/praticar',
  perfil: '/perfil',
} as const;

export function Home() {
  const profile = useProfile();
  const progress = usePortalProgress(profile);
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);
  const [theme, setTheme] = useState<'light' | 'dark'>(readTheme);
  const [focusOverride, setFocusOverride] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setTick((n) => n + 1);
    setTheme(readTheme());
  }, []);

  useEffect(() => {
    track('home_view');
    const onVis = () => {
      if (!document.hidden) refresh();
    };
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('popstate', refresh);
    document.addEventListener('visibilitychange', onVis);

    const observer =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => setTheme(readTheme()))
        : null;
    observer?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('popstate', refresh);
      document.removeEventListener('visibilitychange', onVis);
      observer?.disconnect();
    };
  }, [refresh]);

  const catalog = useMemo(() => buildCatalog(), [tick]);
  const lastChoice = useMemo(() => loadLastChoice(), [tick]);
  const rec = useMemo(() => recommendNextStep(catalog, lastChoice), [catalog, lastChoice]);
  const startedItems = useMemo(() => mapCatalogToStartedItems(catalog), [catalog]);

  if (!profile) return null;

  const goalMin = toGoalMinutes(profile.dailyMinutes);
  const xpToday = progress.xpByDay[today()] ?? 0;
  const todayCounted = xpToday >= progress.dailyGoal;
  const activeTrackId = focusOverride ?? rec?.trackId ?? null;

  const handleFocusTrack = (trackId: string) => {
    const mappedId: TrackKey = (trackId === 'ingles' ? 'english' : trackId) as TrackKey;
    const isStarted = startedItems.some((item) => item.id === mappedId && item.done > 0);
    saveLastChoice({ trackId: mappedId });
    if (isStarted) {
      setFocusOverride(mappedId);
      setTick((n) => n + 1);
    } else {
      navigate(`/mundo/${mappedId}`);
    }
  };

  const handleChangeGoal = (nextGoal: GoalMinutes) => {
    updateProfile({ dailyMinutes: nextGoal });
    setTick((n) => n + 1);
  };

  const handleContinue = (item: StartedTrackItem) => {
    const mappedId: TrackKey = (item.id === 'ingles' ? 'english' : item.id) as TrackKey;
    track('continue_click', { track: mappedId });
    saveLastChoice({ trackId: mappedId });
    navigate(item.href ?? `/mundo/${mappedId}`);
  };

  return (
    <H3aHome
      variant="h3a-rubi"
      theme={theme}
      userName={profile.name || 'Explorador'}
      tracks={startedItems}
      activeTrackId={activeTrackId}
      streakDays={progress.streak}
      todayCounted={todayCounted}
      studiedMin={0}
      goalMin={goalMin}
      onFocusTrack={handleFocusTrack}
      onChangeGoal={handleChangeGoal}
      onContinue={handleContinue}
      onNavigateTab={(tab) => {
        if (tab !== 'inicio') navigate(ROUTE_BY_TAB[tab]);
      }}
    />
  );
}
