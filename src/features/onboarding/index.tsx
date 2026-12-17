import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { LivingScene } from '../../shared/scene/LivingScene';
import { LangSwitch } from '../../shared/LangThemeSwitch';
import { Button, SegmentedProgress, SpeechBubble, Toast } from '../../shared/ui';
import {
  buildPlan,
  loadProfile,
  updateProfile,
  useProfile,
  type AgeRange,
  type DailyMinutes,
  type Goal,
  type Level,
  type Locale,
  type MascotId,
  type SoonCategory,
  type Theme,
  type TrackId,
} from '../../shared/profile';
import { track } from '../../shared/analytics';
import { CompanionMascot, type CompanionMood } from './mascots';
import { SceneExtras } from './SceneExtras';
import { BackArrowIcon } from './icons';
import {
  TOTAL_PROGRESS_SEGMENTS,
  canAdvanceAge,
  filterInterestsForLocale,
  getResumeStep,
  hasAnyPlacementTest,
  toggleInterest,
  validateName,
} from './validation';
import { WelcomeStep } from './steps/WelcomeStep';
import { NameStep } from './steps/NameStep';
import { AgeStep } from './steps/AgeStep';
import { InterestsStep } from './steps/InterestsStep';
import { GoalStep } from './steps/GoalStep';
import { LevelStep } from './steps/LevelStep';
import { PaceStep } from './steps/PaceStep';
import { CompanionThemeStep } from './steps/CompanionThemeStep';
import { PlanRevealStep } from './steps/PlanRevealStep';
import { AuthSheet, type AuthProviderChoice } from './steps/AuthSheet';
import './onboarding.css';

function isReducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Onboarding({ onDone }: { onDone: () => void }) {
  const { t, i18n } = useTranslation('onboarding');
  const storedProfile = useProfile();

  // Estado inicial retomado do perfil salvo (ou padrão limpo).
  const initialProfile = useMemo(() => loadProfile(), []);
  const alreadyDone = Boolean(storedProfile?.onboardingDone ?? initialProfile?.onboardingDone);

  const [step, setStep] = useState<number>(() => getResumeStep(initialProfile));
  const [direction, setDirection] = useState<1 | -1>(1);
  const [levelIndex, setLevelIndex] = useState(0);

  // Campos locais sincronizados com o perfil.
  const [name, setName] = useState<string>(() => initialProfile?.name ?? '');
  const [ageRange, setAgeRange] = useState<AgeRange | undefined>(() => initialProfile?.ageRange);
  const [under13, setUnder13] = useState(false);
  const [interests, setInterests] = useState<TrackId[]>(() => initialProfile?.interests ?? []);
  const [waitlist, setWaitlist] = useState<string[]>(() => initialProfile?.waitlist ?? []);
  const [goal, setGoal] = useState<Goal | undefined>(() => initialProfile?.goal);
  const [goalDetail, setGoalDetail] = useState<string>(() => initialProfile?.goalDetail ?? '');
  const [selfLevel, setSelfLevel] = useState<Partial<Record<TrackId, Level>>>(
    () => initialProfile?.selfLevel ?? {},
  );
  const [wantsPlacementTest, setWantsPlacementTest] = useState<Partial<Record<TrackId, boolean>>>(
    () => initialProfile?.wantsPlacementTest ?? {},
  );
  const [dailyMinutes, setDailyMinutes] = useState<DailyMinutes>(
    () => initialProfile?.dailyMinutes ?? 10,
  );
  const [reminderTime, setReminderTime] = useState<string | undefined>(
    () => initialProfile?.reminderTime,
  );
  const [mascot, setMascot] = useState<MascotId>(() => initialProfile?.mascot ?? 'rubi');
  const [theme, setLocalTheme] = useState<Theme>(() => {
    const docTheme =
      typeof document !== 'undefined' ? (document.documentElement.dataset.theme as Theme | undefined) : undefined;
    return initialProfile?.theme ?? docTheme ?? 'night';
  });

  // Estado de interface (reações da mascote, animações, sheet da tela 9, toast de waitlist).
  const [mascotJumpKey, setMascotJumpKey] = useState(0);
  const [interestLimitHit, setInterestLimitHit] = useState(false);
  const [lastInteractedTrack, setLastInteractedTrack] = useState<TrackId | null>(null);
  const [themeJustChanged, setThemeJustChanged] = useState<Theme | null>(null);
  const [planReady, setPlanReady] = useState(false);
  const [authSheetMode, setAuthSheetMode] = useState<'finish' | 'login' | null>(null);
  const [waitlistToast, setWaitlistToast] = useState<string>('');

  const locale = ((i18n.language || 'pt').split('-')[0] as Locale) || 'pt';
  const startedTracked = useRef(false);
  const lastViewedStep = useRef<number | null>(null);
  const panelBodyRef = useRef<HTMLElement>(null);

  // Interesses visíveis no idioma atual (nunca inclui a língua nativa, sem perder seleções ao alternar idioma).
  const activeInterests = useMemo(
    () => filterInterestsForLocale(interests, locale),
    [interests, locale],
  );

  // Quem já terminou o onboarding e abre /bem-vindo vai direto para o portal.
  useEffect(() => {
    if (alreadyDone) onDone();
  }, [alreadyDone, onDone]);

  // Reseta a rolagem ao trocar de passo (desktop no painel e celular na janela).
  useEffect(() => {
    panelBodyRef.current?.scrollTo({ top: 0 });
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  }, [step, levelIndex]);

  // Medição de início e visualização de cada passo.
  useEffect(() => {
    if (alreadyDone) return;
    if (!startedTracked.current) {
      startedTracked.current = true;
      track('onboarding_start');
    }
    if (lastViewedStep.current !== step) {
      lastViewedStep.current = step;
      track('onboarding_step_view', { step });
    }
  }, [alreadyDone, step]);

  // Ao chegar na tela 8, calcula e salva o plano personalizado.
  const computedPlan = useMemo(
    () => buildPlan({ goal, interests: activeInterests, locale }),
    [goal, activeInterests, locale],
  );

  useEffect(() => {
    if (step !== 8 || alreadyDone) return;
    setPlanReady(false);
    updateProfile({
      locale,
      plan: computedPlan,
      onboardingStep: 8,
    });
  }, [step, alreadyDone, locale, computedPlan]);

  // Mantém levelIndex dentro dos interesses selecionados.
  const safeLevelIndex = Math.min(levelIndex, Math.max(0, activeInterests.length - 1));
  const currentLevelTrack: TrackId = activeInterests[safeLevelIndex] ?? computedPlan[0] ?? 'sql';

  // Validação do passo atual para habilitar/desabilitar o botão principal.
  const canContinue = useMemo(() => {
    switch (step) {
      case 1:
        return validateName(name).valid;
      case 2:
        return canAdvanceAge(ageRange, under13);
      case 3:
        return activeInterests.length >= 1;
      case 4:
        return Boolean(goal);
      case 5:
        return Boolean(selfLevel[currentLevelTrack] || wantsPlacementTest[currentLevelTrack]);
      case 6:
        return Boolean(dailyMinutes);
      case 7:
        return Boolean(mascot && theme);
      case 8:
        return planReady;
      default:
        return true;
    }
  }, [
    step,
    name,
    ageRange,
    under13,
    activeInterests.length,
    goal,
    selfLevel,
    wantsPlacementTest,
    currentLevelTrack,
    dailyMinutes,
    mascot,
    theme,
    planReady,
  ]);

  // Avança salvando o passo atual no perfil.
  const handleNext = useCallback(() => {
    if (!canContinue) return;

    if (step === 0) {
      track('onboarding_step_done', { step: 0 });
      updateProfile({ locale, onboardingStep: 1 });
      setDirection(1);
      setStep(1);
      return;
    }

    if (step === 1) {
      const cleaned = validateName(name).cleaned;
      setName(cleaned);
      track('onboarding_step_done', { step: 1 });
      updateProfile({ locale, name: cleaned, onboardingStep: 2 });
      setDirection(1);
      setStep(2);
      return;
    }

    if (step === 2) {
      track('onboarding_step_done', { step: 2 });
      updateProfile({ locale, ageRange, onboardingStep: 3 });
      setDirection(1);
      setStep(3);
      return;
    }

    if (step === 3) {
      track('onboarding_step_done', { step: 3 });
      updateProfile({ locale, interests: activeInterests, waitlist, onboardingStep: 4 });
      setDirection(1);
      setStep(4);
      return;
    }

    if (step === 4) {
      const detail = goalDetail.trim() || undefined;
      track('onboarding_step_done', { step: 4 });
      updateProfile({ locale, goal, goalDetail: detail, onboardingStep: 5 });
      setLevelIndex(0);
      setDirection(1);
      setStep(5);
      return;
    }

    if (step === 5) {
      updateProfile({ locale, selfLevel, wantsPlacementTest, onboardingStep: 5 });
      if (safeLevelIndex < activeInterests.length - 1) {
        setDirection(1);
        setLevelIndex(safeLevelIndex + 1);
        return;
      }
      track('onboarding_step_done', { step: 5 });
      updateProfile({ locale, selfLevel, wantsPlacementTest, onboardingStep: 6 });
      setDirection(1);
      setStep(6);
      return;
    }

    if (step === 6) {
      track('onboarding_step_done', { step: 6 });
      updateProfile({ locale, dailyMinutes, reminderTime, onboardingStep: 7 });
      setDirection(1);
      setStep(7);
      return;
    }

    if (step === 7) {
      track('onboarding_step_done', { step: 7 });
      updateProfile({ locale, mascot, theme, onboardingStep: 8 });
      setDirection(1);
      setStep(8);
      return;
    }

    if (step === 8) {
      track('onboarding_step_done', { step: 8 });
      track('signup_prompt_view');
      track('onboarding_step_view', { step: 9 });
      setAuthSheetMode('finish');
    }
  }, [
    canContinue,
    step,
    locale,
    name,
    ageRange,
    activeInterests,
    waitlist,
    goal,
    goalDetail,
    selfLevel,
    wantsPlacementTest,
    safeLevelIndex,
    dailyMinutes,
    reminderTime,
    mascot,
    theme,
  ]);

  // Volta um passo (respeitando subtelas da tela 5).
  const handleBack = useCallback(() => {
    if (step <= 0) return;
    setDirection(-1);
    if (step === 5 && safeLevelIndex > 0) {
      setLevelIndex(safeLevelIndex - 1);
      return;
    }
    const prevStep = step - 1;
    if (prevStep === 5) {
      setLevelIndex(Math.max(0, activeInterests.length - 1));
    }
    updateProfile({ onboardingStep: prevStep });
    setStep(prevStep);
  }, [step, safeLevelIndex, activeInterests.length]);

  // Atalhos de teclado: Enter avança, Esc volta.
  useEffect(() => {
    if (alreadyDone || authSheetMode !== null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape' && step > 0) {
        e.preventDefault();
        handleBack();
        return;
      }
      if (e.key === 'Enter' && step > 0 && canContinue) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [alreadyDone, authSheetMode, step, canContinue, handleBack, handleNext]);

  // Handlers de interação específicos de cada tela.
  const handleToggleTrack = (id: TrackId): boolean => {
    const { next, hitLimit } = toggleInterest(activeInterests, id);
    if (hitLimit) {
      setInterestLimitHit(true);
      return true;
    }
    setInterestLimitHit(false);
    setInterests(next);
    if (next.includes(id)) {
      setLastInteractedTrack(id);
      setMascotJumpKey((k) => k + 1);
    } else {
      setLastInteractedTrack(next[next.length - 1] ?? null);
    }
    updateProfile({ locale, interests: next });
    return false;
  };

  const handleJoinWaitlist = (category: SoonCategory) => {
    const nextWaitlist = waitlist.includes(category) ? waitlist : [...waitlist, category];
    setWaitlist(nextWaitlist);
    updateProfile({ waitlist: nextWaitlist });
    track('waitlist_join', { category });
    const catName = t(`interests.soonCategories.${category}`);
    setWaitlistToast(t('interests.waitlistDone', { category: catName }));
  };

  const handleSelectLevel = (lvl: Level) => {
    const nextLevels = { ...selfLevel, [currentLevelTrack]: lvl };
    const nextPlacement = { ...wantsPlacementTest, [currentLevelTrack]: false };
    setSelfLevel(nextLevels);
    setWantsPlacementTest(nextPlacement);
    updateProfile({ selfLevel: nextLevels, wantsPlacementTest: nextPlacement });
  };

  const handleChoosePlacement = () => {
    const nextPlacement = { ...wantsPlacementTest, [currentLevelTrack]: true };
    const nextLevels = { ...selfLevel };
    delete nextLevels[currentLevelTrack];
    setWantsPlacementTest(nextPlacement);
    setSelfLevel(nextLevels);
    setMascotJumpKey((k) => k + 1);

    if (safeLevelIndex < activeInterests.length - 1) {
      updateProfile({ selfLevel: nextLevels, wantsPlacementTest: nextPlacement, onboardingStep: 5 });
      setDirection(1);
      setLevelIndex(safeLevelIndex + 1);
      return;
    }
    track('onboarding_step_done', { step: 5 });
    updateProfile({ selfLevel: nextLevels, wantsPlacementTest: nextPlacement, onboardingStep: 6 });
    setDirection(1);
    setStep(6);
  };

  const handlePlanReady = useCallback(() => {
    setPlanReady(true);
    setMascotJumpKey((k) => k + 1);
  }, []);

  const handleAuthComplete = (provider: AuthProviderChoice) => {
    const finalPlan = buildPlan({ goal, interests: activeInterests, locale });
    updateProfile({
      locale,
      name: name.trim() || storedProfile?.name || '',
      ageRange,
      interests: activeInterests.length ? activeInterests : finalPlan,
      goal,
      goalDetail: goalDetail.trim() || undefined,
      selfLevel,
      wantsPlacementTest,
      dailyMinutes,
      reminderTime,
      mascot,
      theme,
      plan: finalPlan,
      waitlist,
      onboardingStep: 9,
      onboardingDone: true,
    });
    track('onboarding_step_done', { step: 9 });
    track('signup_choice', { provider });
    track('onboarding_done', {
      interests: activeInterests.length ? activeInterests : finalPlan,
      goal: goal ?? 'curiosity',
      dailyMinutes,
    });
    setAuthSheetMode(null);
    onDone();
  };

  // Fala e humor reativos da mascote para cada passo.
  const { speech, mood } = useMemo<{ speech: string; mood: CompanionMood }>(() => {
    if (step === 1) {
      const check = validateName(name);
      if (name.trim().length > 0 && !check.valid) {
        return { speech: t('name.mascotError'), mood: 'thinking' };
      }
      if (check.valid) {
        return { speech: t('name.mascotGreet', { name: check.cleaned }), mood: 'celebrate' };
      }
      return { speech: t('name.mascotIdle'), mood: 'happy' };
    }
    if (step === 2) {
      if (under13) return { speech: t('age.mascotUnder13'), mood: 'sad' };
      if (ageRange === '13-17') return { speech: t('age.mascotTeen'), mood: 'happy' };
      if (ageRange) return { speech: t('age.mascotSelected'), mood: 'happy' };
      return { speech: t('age.mascotIdle'), mood: 'happy' };
    }
    if (step === 3) {
      if (interestLimitHit) return { speech: t('interests.mascotLimit'), mood: 'thinking' };
      if (lastInteractedTrack && activeInterests.includes(lastInteractedTrack)) {
        return { speech: t(`interests.mascotReactions.${lastInteractedTrack}`), mood: 'celebrate' };
      }
      if (activeInterests.length > 0) {
        return {
          speech: t(`interests.mascotReactions.${activeInterests[activeInterests.length - 1]}`),
          mood: 'happy',
        };
      }
      return { speech: t('interests.mascotIdle'), mood: 'happy' };
    }
    if (step === 4) {
      if (goal) return { speech: t(`goal.mascotReactions.${goal}`), mood: 'happy' };
      return { speech: t('goal.mascotIdle'), mood: 'thinking' };
    }
    if (step === 5) {
      const trackName = t(`interests.tracks.${currentLevelTrack}.name`);
      if (wantsPlacementTest[currentLevelTrack]) {
        return { speech: t('level.mascotReactions.placement', { track: trackName }), mood: 'happy' };
      }
      const chosenLevel = selfLevel[currentLevelTrack];
      if (chosenLevel) {
        return { speech: t(`level.mascotReactions.${chosenLevel}`), mood: 'happy' };
      }
      return { speech: t('level.mascotIdle'), mood: 'thinking' };
    }
    if (step === 6) {
      return { speech: t(`pace.mascotReactions.${dailyMinutes}`), mood: 'happy' };
    }
    if (step === 7) {
      if (themeJustChanged === 'night') return { speech: t('companion.themeChangedNight'), mood: 'happy' };
      if (themeJustChanged === 'day') return { speech: t('companion.themeChangedDay'), mood: 'happy' };
      return { speech: t(`companion.mascots.${mascot}.quote`), mood: 'celebrate' };
    }
    if (step === 8) {
      if (!planReady) return { speech: t('plan.buildingMascot'), mood: 'thinking' };
      return { speech: t('plan.readyMascot', { name: name.trim() || '—' }), mood: 'celebrate' };
    }
    return { speech: t('welcome.mascotLine'), mood: 'happy' };
  }, [
    step,
    name,
    under13,
    ageRange,
    interestLimitHit,
    lastInteractedTrack,
    activeInterests,
    goal,
    currentLevelTrack,
    wantsPlacementTest,
    selfLevel,
    dailyMinutes,
    themeJustChanged,
    mascot,
    planReady,
    t,
  ]);

  if (alreadyDone) return null;

  const progressSegment = authSheetMode === 'finish' ? 9 : Math.max(1, Math.min(8, step));
  const stepMotionKey = step === 5 ? `5-${safeLevelIndex}` : String(step);
  const reduced = isReducedMotion();
  const primaryTrack: TrackId = computedPlan[0] ?? activeInterests[0] ?? 'sql';
  const showPlacementCta = hasAnyPlacementTest({ interests: activeInterests, wantsPlacementTest });

  return (
    <div className="ui-root ob-root">
      {step === 0 ? (
        <WelcomeStep
          onStart={handleNext}
          onHaveAccount={() => {
            track('signup_prompt_view');
            setAuthSheetMode('login');
          }}
        />
      ) : (
        <div className="ob-split">
          {/* Esquerda (desktop 60%) / Topo (celular 35%): cena viva + extras + mascote */}
          <aside className="ob-stage" aria-label={t('meta.stepCount', { current: progressSegment, total: TOTAL_PROGRESS_SEGMENTS })}>
            <LivingScene intensity={0.9} />
            <SceneExtras
              interests={activeInterests}
              goal={goal}
              dailyMinutes={dailyMinutes}
              step={step}
            />
            <div className="ob-stage-actor">
              <div className="ob-stage-bubble">
                <SpeechBubble text={speech} />
              </div>
              <div className="ob-stage-mascot">
                <CompanionMascot
                  id={mascot}
                  mood={mood}
                  size={156}
                  celebrateKey={mascotJumpKey || undefined}
                />
              </div>
            </div>
          </aside>

          {/* Direita (desktop 40%) / Embaixo (celular): painel em vidro fosco */}
          <div className="ob-panel">
            <header className="ob-topbar">
              <button
                type="button"
                className="ob-back-btn"
                onClick={handleBack}
                aria-label={t('meta.back')}
              >
                <BackArrowIcon />
              </button>

              <div className="ob-progress-wrap">
                <SegmentedProgress
                  total={TOTAL_PROGRESS_SEGMENTS}
                  current={progressSegment}
                  label={t('meta.progressLabel', {
                    current: progressSegment,
                    total: TOTAL_PROGRESS_SEGMENTS,
                  })}
                />
              </div>

              <LangSwitch />
            </header>

            <main ref={panelBodyRef} className="ob-panel-body">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={stepMotionKey}
                  className="ob-step-frame"
                  initial={reduced ? { opacity: 1, x: 0 } : { opacity: 0, x: direction * 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduced ? { opacity: 1, x: 0 } : { opacity: 0, x: direction * -24 }}
                  transition={{ duration: reduced ? 0.01 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  {step === 1 && (
                    <NameStep value={name} onChange={setName} onSubmit={handleNext} />
                  )}

                  {step === 2 && (
                    <AgeStep
                      ageRange={ageRange}
                      under13={under13}
                      onSelectAge={(range) => {
                        setUnder13(false);
                        setAgeRange(range);
                        updateProfile({ ageRange: range });
                      }}
                      onSelectUnder13={() => {
                        setUnder13(true);
                        setAgeRange(undefined);
                      }}
                    />
                  )}

                  {step === 3 && (
                    <InterestsStep
                      locale={locale}
                      selected={activeInterests}
                      waitlist={waitlist}
                      onToggleTrack={handleToggleTrack}
                      onJoinWaitlist={handleJoinWaitlist}
                    />
                  )}

                  {step === 4 && (
                    <GoalStep
                      goal={goal}
                      goalDetail={goalDetail}
                      onSelectGoal={(g) => {
                        setGoal(g);
                        setMascotJumpKey((k) => k + 1);
                        updateProfile({ goal: g });
                      }}
                      onChangeDetail={setGoalDetail}
                    />
                  )}

                  {step === 5 && (
                    <LevelStep
                      trackId={currentLevelTrack}
                      subIndex={safeLevelIndex}
                      subTotal={activeInterests.length}
                      selectedLevel={selfLevel[currentLevelTrack]}
                      wantsPlacement={Boolean(wantsPlacementTest[currentLevelTrack])}
                      onSelectLevel={handleSelectLevel}
                      onChoosePlacement={handleChoosePlacement}
                    />
                  )}

                  {step === 6 && (
                    <PaceStep
                      dailyMinutes={dailyMinutes}
                      primaryTrack={primaryTrack}
                      reminderTime={reminderTime}
                      onSelectMinutes={(mins) => {
                        setDailyMinutes(mins);
                        updateProfile({ dailyMinutes: mins });
                      }}
                      onSaveReminder={(time) => {
                        setReminderTime(time);
                        updateProfile({ reminderTime: time });
                      }}
                    />
                  )}

                  {step === 7 && (
                    <CompanionThemeStep
                      mascot={mascot}
                      theme={theme}
                      mascotJumpKey={mascotJumpKey}
                      onSelectMascot={(id) => {
                        setMascot(id);
                        setThemeJustChanged(null);
                        setMascotJumpKey((k) => k + 1);
                        updateProfile({ mascot: id });
                      }}
                      onSelectTheme={(th) => {
                        setLocalTheme(th);
                        setThemeJustChanged(th);
                        updateProfile({ theme: th });
                      }}
                    />
                  )}

                  {step === 8 && (
                    <PlanRevealStep
                      name={name.trim() || '—'}
                      plan={computedPlan}
                      dailyMinutes={dailyMinutes}
                      onReady={handlePlanReady}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>

            <footer className="ob-footer">
              <Button
                block
                disabled={!canContinue}
                loading={step === 8 && !planReady}
                onClick={handleNext}
              >
                {step === 8
                  ? !planReady
                    ? t('plan.buildingTitle')
                    : showPlacementCta
                      ? t('plan.ctaPlacement')
                      : t('plan.ctaStart')
                  : t('meta.continue')}
              </Button>
            </footer>
          </div>
        </div>
      )}

      <AuthSheet
        open={authSheetMode !== null}
        mode={authSheetMode ?? 'finish'}
        ageRange={ageRange}
        onClose={() => setAuthSheetMode(null)}
        onComplete={handleAuthComplete}
      />

      <Toast
        open={Boolean(waitlistToast)}
        message={waitlistToast}
        onClose={() => setWaitlistToast('')}
        ms={3500}
      />
    </div>
  );
}
