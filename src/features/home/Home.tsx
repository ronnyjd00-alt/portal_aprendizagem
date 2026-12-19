import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { Shell } from './Shell';
import { TrackIcon } from './TrackIcon';
import { usePortalProgress } from './usePortalProgress';
import { TrackGrid, SoonCategories } from './TrackGrid';
import { LivingScene } from '../../shared/scene/LivingScene';
import { Mascot } from '../../shared/mascot/Mascot';
import { Button, Card, CountUp, ProgressBar, SpeechBubble } from '../../shared/ui';
import { useProfile } from '../../shared/profile';
import { achievements, lastWeek, reviewCount, weekXp } from '../../shared/progressSummary';
import { today } from '../../engine/progress';
import { track } from '../../shared/analytics';
import { buildCatalog } from '../learn/catalog';
import { WorldArtwork } from '../worlds/WorldArtwork';
import { WORLD_IDENTITIES, type WorldTrackId } from '../worlds/contract';
import { loadLastChoice, recommendNextStep, saveLastChoice } from '../journey/recommend';

const rise = (i: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, delay: 0.04 + i * 0.04, ease: [0.22, 1, 0.36, 1] as const },
});

const GOAL_CHOICES = [
  { id: 'data', label: 'Analisar dados', sub: 'SQL e Power BI', trackId: 'sql' as const, to: '/mundo/sql' },
  { id: 'sheets', label: 'Planilhas no trabalho', sub: 'Excel na prática', trackId: 'excel' as const, to: '/mundo/excel' },
  { id: 'code', label: 'Começar a programar', sub: 'Python (simulação)', trackId: 'python' as const, to: '/mundo/python' },
  { id: 'lang', label: 'Praticar idiomas', sub: 'Inglês e Espanhol', trackId: 'english' as const, to: '/aprender' },
] as const;

export function Home() {
  const { t, i18n } = useTranslation('home');
  const tc = useTranslation('common').t;
  const profile = useProfile();
  const progress = usePortalProgress(profile);
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => {
    track('home_view');
    const onVis = () => { if (!document.hidden) refresh(); };
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('popstate', refresh);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('popstate', refresh);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [refresh]);

  const catalog = useMemo(() => buildCatalog(), [tick]);
  const lastChoice = useMemo(() => loadLastChoice(), [tick]);
  const rec = useMemo(() => recommendNextStep(catalog, lastChoice), [catalog, lastChoice]);

  if (!profile) return null;

  const xpToday = progress.xpByDay[today()] ?? 0;
  const goal = progress.dailyGoal;
  const goalPct = Math.min(1, xpToday / goal);
  const reviews = reviewCount(progress);
  const hour = new Date().getHours();
  const greet = tc(`greeting.${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}`);
  const week = lastWeek(progress, goal);
  const dayFmt = new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' });
  const ach = achievements(progress);
  const foxLine = goalPct >= 1 ? t('fox.goalDone') : reviews > 0 ? t('fox.review') : t('fox.welcome');
  const isFirstVisit = !rec || rec.kind === 'goal-pick';
  const recIdentity = rec ? WORLD_IDENTITIES[rec.trackId as WorldTrackId] : WORLD_IDENTITIES.sql;
  const isNightDoc = typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'night';

  const openRec = () => {
    if (!rec) {
      navigate('/aprender');
      return;
    }
    track('continue_click', { track: rec.trackId });
    saveLastChoice({ trackId: rec.trackId, worldId: rec.worldId, phaseId: rec.phaseId });
    navigate(rec.href);
  };

  return (
    <Shell>
      <header className="home-hero">
        <LivingScene intensity={0.7} />
        <div className="home-hero-inner">
          <div className="hero-hello">
            <span className="t2">{greet},</span>
            <h1>{profile.name || '—'}</h1>
            <div className="hero-stats">
              <span className="stat streak" title={tc('stats.streak')}>
                <Flame /> <CountUp value={progress.streak} />
                <span className="sr-only">{tc('stats.streakDays', { count: progress.streak })}</span>
              </span>
              <span className="stat xp" title={tc('stats.xp')}>
                <Spark /> <CountUp value={progress.xpTotal} /> XP
              </span>
            </div>
          </div>
          <div className="hero-fox">
            <SpeechBubble text={foxLine} />
            <Mascot size={120} mood={goalPct >= 1 ? 'celebrate' : 'happy'} />
          </div>
        </div>
      </header>

      <div className="home-grid">
        <div className="col-main">
          {isFirstVisit ? (
            <motion.div {...rise(0)}>
              <Card className="home-welcome-card">
                <div className="eyebrow">Sugestão para você</div>
                <h2>Qual objetivo você quer começar hoje?</h2>
                <p className="t2 small">Escolha um caminho direto para o mundo real — sem questionário extra.</p>
                <div className="home-goals">
                  {GOAL_CHOICES.map((g) => (
                    <Link
                      key={g.id}
                      to={g.to}
                      className="home-goal-btn"
                      onClick={() => saveLastChoice({ trackId: g.trackId })}
                    >
                      <TrackIcon id={g.trackId} size={36} />
                      <span>
                        <strong>{g.label}</strong>
                        <small className="t2">{g.sub}</small>
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="continue-actions">
                  <Button onClick={() => navigate('/desafio')}>Jogar missão grátis</Button>
                  <Button variant="secondary" onClick={() => navigate('/aprender')}>Ver catálogo completo</Button>
                </div>
              </Card>
            </motion.div>
          ) : (
            <motion.div {...rise(0)}>
              <Card tilt className="continue">
                <div className="continue-art" aria-hidden style={{ pointerEvents: 'none' }}>
                  <WorldArtwork
                    trackId={rec.trackId as WorldTrackId}
                    coords={[[18, 76], [52, 54], [82, 28]]}
                    width={460}
                    height={240}
                    isNight={isNightDoc}
                    currentIndex={rec.done > 0 ? 1 : 0}
                  />
                  <div className="continue-fox"><Mascot size={82} /></div>
                </div>
                <div className="continue-body">
                  <div className="eyebrow">
                    {rec.label} · {recIdentity.worldName}
                    {rec.isSimulated ? ' · Simulação' : ''}
                  </div>
                  <h2>{rec.title}</h2>
                  <p className="t2 small">{rec.goal}</p>
                  <ProgressBar value={rec.total > 0 ? rec.done / rec.total : 0} label={rec.title} />
                  <div className="t2 small">
                    {rec.done}/{rec.total} fases concluídas · {rec.reason}
                  </div>
                  <div className="continue-actions">
                    <Button onClick={openRec}>
                      {rec.kind === 'review-track' ? 'Revisar trilha' : rec.done > 0 ? tc('actions.continue') : 'Começar agora'} →
                    </Button>
                    <Button variant="secondary" onClick={() => navigate(`/mundo/${rec.trackId}`)}>
                      Abrir mapa
                    </Button>
                  </div>
                </div>
              </Card>

              <nav className="home-quick-tracks" aria-label="Outras trilhas">
                {catalog.map((tr) => (
                  <Link
                    key={tr.id}
                    to={`/mundo/${tr.id}`}
                    className={`home-quick-chip ${tr.id === rec.trackId ? 'is-active' : ''}`}
                    onClick={() => saveLastChoice({ trackId: tr.id })}
                  >
                    <strong>{tr.title}</strong>
                    <span>{tr.done}/{tr.total}</span>
                  </Link>
                ))}
              </nav>
            </motion.div>
          )}

          <Card className="portal-lab-entry">
            <h2 className="sec-title">Prática e Mundos</h2>
            <p className="t2">Pratique SQL e Excel de verdade, teste a missão grátis ou abra o mapa 3D.</p>
            <div className="continue-actions">
              <Link to="/laboratorio" className="btn primary">Laboratório SQL</Link>
              <Link to="/trilha/sql/mapa" className="btn secondary">Mapa SQL 3D</Link>
              <Link to="/trilha/excel/mapa" className="btn secondary">Mundo Excel</Link>
              <Link to="/desafio" className="btn secondary">Missão grátis</Link>
            </div>
          </Card>

          <motion.section {...rise(1)}>
            <h2 className="sec-title">{t('education.title')}</h2>
            <p className="t2 sec-sub">{t('education.sub')}</p>
            <TrackGrid locale={profile.locale} progress={progress} />
          </motion.section>

          <motion.section {...rise(2)}>
            <h2 className="sec-title">{t('soon.title')}</h2>
            <p className="t2 sec-sub">{t('soon.sub')}</p>
            <SoonCategories />
          </motion.section>
        </div>

        <aside className="col-side">
          <motion.div {...rise(1)}>
            <Card className="goal-card">
              <div className="ring" style={{ ['--p' as string]: goalPct }}>
                <b><CountUp value={xpToday} /></b>
                <small>/ {goal}</small>
              </div>
              <div>
                <h3>{t('goal.title')}</h3>
                <p className="t2 small">{goalPct >= 1 ? t('goal.done') : t('goal.left', { xp: goal - xpToday })}</p>
                <p className="t2 small">{t('goal.minutes', { minutes: profile.dailyMinutes })}</p>
              </div>
              <div className="week" aria-label={t('week.title')}>
                {week.map((d) => (
                  <span key={d.day} className={`${d.met ? 'met' : ''} ${d.isToday ? 'today' : ''}`} title={d.day}>
                    {dayFmt.format(new Date(`${d.day}T12:00:00`))}
                  </span>
                ))}
              </div>
            </Card>
          </motion.div>

          {reviews > 0 && (
            <motion.div {...rise(2)}>
              <Card className="review-card">
                <div>
                  <h3>{t('review.title', { count: reviews })}</h3>
                  <p className="t2 small">{t('review.sub')}</p>
                </div>
                <Button variant="secondary" onClick={() => navigate('/praticar')}>{t('review.cta')}</Button>
              </Card>
            </motion.div>
          )}

          <motion.div {...rise(3)}>
            <Card>
              <h3>{t('challenge.title')}</h3>
              <p className="t2 small">{t('challenge.text')}</p>
              <ProgressBar value={weekXp(progress) / 500} label={t('challenge.title')} />
              <p className="t2 small">{t('challenge.progress', { xp: weekXp(progress) })}</p>
            </Card>
          </motion.div>

          <motion.div {...rise(4)}>
            <Card>
              <h3>{t('achievements.title')}</h3>
              <ul className="badges">
                {ach.map((a) => (
                  <li key={a.id} className={a.unlocked ? 'on' : ''} title={a.unlocked ? undefined : t('achievements.locked')}>
                    <span className="badge-medal" aria-hidden>{a.unlocked ? '★' : '☆'}</span>
                    <span>{t(`achievements.${a.id}`)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </motion.div>
        </aside>
      </div>
    </Shell>
  );
}

function Flame() {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="flame"><path fill="currentColor" d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 .2 2 1 3 2 3.5C11 9 11 5.5 12 2z" /></svg>;
}
function Spark() {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>;
}
