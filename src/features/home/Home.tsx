import { useEffect } from 'react';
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
import { achievements, lastWeek, reviewCount, trackProgress, weekXp } from '../../shared/progressSummary';
import { today } from '../../engine/progress';
import { track } from '../../shared/analytics';

const rise = (i: number) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, delay: 0.05 + i * 0.05, ease: [0.22, 1, 0.36, 1] as const } });

export function Home() {
  const { t, i18n } = useTranslation('home');
  const tc = useTranslation('common').t;
  const profile = useProfile();
  const progress = usePortalProgress(profile);
  const navigate = useNavigate();
  useEffect(() => track('home_view'), []);

  if (!profile) return null;
  const plan = profile.plan.length ? profile.plan : ['sql' as const];
  const current = trackProgress(plan[0], progress);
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
  const trackName = tc(`tracks.${current.id}.name`);

  const goContinue = () => {
    track('continue_click', { track: current.id });
    navigate(current.ready ? `/trilha/${current.id}/mapa` : `/trilha/${current.id}`);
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
            <Mascot size={128} mood={goalPct >= 1 ? 'celebrate' : 'happy'} />
          </div>
        </div>
      </header>

      <div className="home-grid">
        <div className="col-main">
          <motion.div {...rise(0)}>
            <Card tilt className="continue">
              <div className="continue-art" aria-hidden>
                <LivingScene intensity={1.4} />
                <div className="continue-fox"><Mascot size={84} /></div>
              </div>
              <div className="continue-body">
                <div className="eyebrow">{t('continue.world', { track: trackName })}</div>
                <h2>{current.next ? t('continue.level', { number: current.next.number, title: current.next.title }) : t('continue.firstTime')}</h2>
                <ProgressBar value={current.done / current.total} label={t('continue.count', { done: current.done, total: current.total })} />
                <div className="t2 small">{t('continue.count', { done: current.done, total: current.total })}</div>
                <div className="continue-actions">
                  <Button onClick={goContinue}>{current.done > 0 ? tc('actions.continue') : t('continue.start', { track: trackName })}</Button>
                  {profile.wantsPlacementTest[current.id] && <Button variant="secondary" disabled>{t('continue.placement')}</Button>}
                </div>
              </div>
            </Card>
          </motion.div>

          <Card className="portal-lab-entry">
            <h2 className="sec-title">{i18n.language.startsWith('en')?'Practice & Worlds':i18n.language.startsWith('es')?'Práctica y Mundos':'Prática e Mundos'}</h2>
            <p className="t2">{i18n.language.startsWith('en')?'Practice real SQL & Excel formulas, try the free mission, or explore the worlds.':i18n.language.startsWith('es')?'Practica SQL y Excel reales, prueba la misión gratis o explora los mundos.':'Pratique SQL e Excel de verdade, faça a missão grátis ou explore cada mundo.'}</p>
            <div className="continue-actions">
              <Link to="/aprender" className="btn primary">Todas as trilhas e mapas</Link><Link to="/laboratorio" className="btn primary">{i18n.language.startsWith('en')?'SQL Lab':i18n.language.startsWith('es')?'Lab SQL':'Laboratório SQL'}</Link>
              <Link to="/trilha/excel/mapa" className="btn secondary">{i18n.language.startsWith('en')?'Excel World':i18n.language.startsWith('es')?'Mundo Excel':'Mundo Excel'}</Link>
              <Link to="/desafio" className="btn secondary">{i18n.language.startsWith('en')?'Free mission':i18n.language.startsWith('es')?'Misión gratis':'Missão grátis'}</Link>
              <Link to="/laboratorio/mapa" className="btn secondary">{i18n.language.startsWith('en')?'Explore worlds':i18n.language.startsWith('es')?'Explorar mundos':'Explorar mundos'}</Link>
            </div>
          </Card>
          <motion.section {...rise(1)}>
            <h2 className="sec-title">{t('plan.title')}</h2>
            <div className="plan-row">
              {plan.map((id, i) => {
                const tp = trackProgress(id, progress);
                return (
                  <Link key={id} to={`/trilha/${id}`} className={`plan-item ${i === 0 ? 'now' : ''}`} onClick={() => track('track_open', { track: id, from: 'plan' })}>
                    <TrackIcon id={id} size={38} />
                    <div>
                      <strong>{tc(`tracks.${id}.name`)}</strong>
                      <div className="t2 small">{tp.ready ? t('continue.count', { done: tp.done, total: tp.total }) : t('plan.soon')}</div>
                    </div>
                    {i < plan.length - 1 && <span className="plan-arrow" aria-hidden>→</span>}
                  </Link>
                );
              })}
            </div>
          </motion.section>

          <motion.section {...rise(2)}>
            <h2 className="sec-title">{t('education.title')}</h2>
            <p className="t2 sec-sub">{t('education.sub')}</p>
            <TrackGrid locale={profile.locale} progress={progress} />
          </motion.section>

          <motion.section {...rise(3)}>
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
                <Button variant="secondary" onClick={() => navigate('/trilha/sql/mapa')}>{t('review.cta')}</Button>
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
