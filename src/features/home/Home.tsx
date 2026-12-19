import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Shell } from './Shell';
import { TrackIcon } from './TrackIcon';
import { usePortalProgress } from './usePortalProgress';
import { LivingScene } from '../../shared/scene/LivingScene';
import { Mascot } from '../../shared/mascot/Mascot';
import { Button, Card, CountUp, ProgressBar } from '../../shared/ui';
import { useProfile } from '../../shared/profile';
import { achievements, lastWeek, reviewCount, weekXp } from '../../shared/progressSummary';
import { today } from '../../engine/progress';
import { track } from '../../shared/analytics';
import { buildCatalog } from '../learn/catalog';
import { WorldArtwork } from '../worlds/WorldArtwork';
import { WORLD_IDENTITIES, type WorldTrackId } from '../worlds/contract';
import { loadLastChoice, recommendNextStep, saveLastChoice } from '../journey/recommend';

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
      <header className="home-hero home-hero-calm">
        <LivingScene intensity={0.45} />
        <div className="home-hero-inner">
          <div className="hero-hello">
            <span className="t2">{greet},</span>
            <h1>{profile.name || '—'}</h1>
          </div>
          <div className="hero-right-cluster">
            <div className="hero-stats">
              <span className="stat streak" title={tc('stats.streak')}>
                <Flame /> <CountUp value={progress.streak} />
              </span>
              <span className="stat xp" title={tc('stats.xp')}>
                <Spark /> <CountUp value={progress.xpTotal} /> XP
              </span>
            </div>
            <div className="hero-fox-compact" aria-hidden>
              <Mascot size={82} mood={goalPct >= 1 ? 'celebrate' : 'happy'} />
            </div>
          </div>
        </div>
      </header>

      <div className="home-grid home-grid-calm">
        <div className="col-main home-col-main-calm">
          {isFirstVisit ? (
            <Card className="home-welcome-card">
              <div className="eyebrow">Sugestão para você</div>
              <h2>Por onde quer começar?</h2>
              <p className="t2">Escolha um objetivo para entrar direto no primeiro mundo.</p>
              <div className="home-goals">
                {GOAL_CHOICES.map((g) => (
                  <Link
                    key={g.id}
                    to={g.to}
                    className="home-goal-btn"
                    onClick={() => saveLastChoice({ trackId: g.trackId })}
                  >
                    <TrackIcon id={g.trackId} size={38} />
                    <span>
                      <strong>{g.label}</strong>
                      <small className="t2">{g.sub}</small>
                    </span>
                  </Link>
                ))}
              </div>
              <div className="home-quiet-row">
                <Link to="/desafio" className="home-quiet-link">Ou jogue a missão grátis →</Link>
              </div>
            </Card>
          ) : (
            <Card className="continue continue-calm">
              <div className="continue-art continue-art-calm" aria-hidden style={{ pointerEvents: 'none' }}>
                <WorldArtwork
                  trackId={rec.trackId as WorldTrackId}
                  coords={[[16, 76], [52, 54], [84, 28]]}
                  width={460}
                  height={260}
                  isNight={isNightDoc}
                  currentIndex={rec.done > 0 ? 1 : 0}
                />
                <div className="continue-fox"><Mascot size={76} /></div>
              </div>
              <div className="continue-body continue-body-calm">
                <div className="eyebrow">{rec.label} · {recIdentity.worldName}</div>
                <h2>{rec.title}</h2>
                <p className="t2">{rec.goal}</p>
                <ProgressBar value={rec.total > 0 ? rec.done / rec.total : 0} label={rec.title} />
                <div className="t2 small">{rec.done} de {rec.total} fases concluídas</div>
                <div className="continue-actions continue-actions-calm">
                  <Button onClick={openRec}>
                    {rec.kind === 'review-track' ? 'Revisar trilha' : rec.done > 0 ? tc('actions.continue') : 'Começar'} →
                  </Button>
                  <Link to={`/mundo/${rec.trackId}`} className="home-quiet-link">
                    Ver mapa
                  </Link>
                </div>
              </div>
            </Card>
          )}

          <section className="home-tracks-section" aria-labelledby="home-tracks-title">
            <div className="home-section-head">
              <h2 id="home-tracks-title" className="sec-title">Suas trilhas</h2>
              <Link to="/aprender" className="home-quiet-link">Ver catálogo</Link>
            </div>
            <div className="home-tracks-clean">
              {catalog.map((tr) => {
                const id = tr.id as WorldTrackId;
                const world = WORLD_IDENTITIES[id];
                const isCurrent = !isFirstVisit && rec?.trackId === tr.id;
                return (
                  <Link
                    key={tr.id}
                    to={`/mundo/${tr.id}`}
                    className={`home-track-tile ${isCurrent ? 'is-current' : ''}`}
                    onClick={() => saveLastChoice({ trackId: tr.id })}
                  >
                    <div className="home-tile-accent" style={{ background: world.accent }} aria-hidden />
                    <div className="home-tile-top">
                      <strong>{tr.title}</strong>
                      <span className="t2 small">{tr.done}/{tr.total}</span>
                    </div>
                    <span className="t2 small home-tile-world">{world.worldName}</span>
                    <div className="home-tile-bar" aria-hidden>
                      <span style={{ width: `${tr.total > 0 ? Math.round((tr.done / tr.total) * 100) : 0}%`, background: world.accent }} />
                    </div>
                    {tr.engine.simulated && <span className="home-tile-sim">Simulação</span>}
                  </Link>
                );
              })}
            </div>
          </section>

          <nav className="home-shortcuts" aria-label="Atalhos úteis">
            <Link to="/laboratorio">Laboratório SQL</Link>
            <Link to="/trilha/sql/mapa">Mapa SQL 3D</Link>
            <Link to="/desafio">Missão grátis</Link>
          </nav>
        </div>

        <aside className="col-side home-col-side-calm">
          <Card className="goal-card">
            <div className="ring" style={{ ['--p' as string]: goalPct }}>
              <b><CountUp value={xpToday} /></b>
              <small>/ {goal}</small>
            </div>
            <div>
              <h3>{t('goal.title')}</h3>
              <p className="t2 small">{goalPct >= 1 ? t('goal.done') : t('goal.left', { xp: goal - xpToday })}</p>
            </div>
            <div className="week" aria-label={t('week.title')}>
              {week.map((d) => (
                <span key={d.day} className={`${d.met ? 'met' : ''} ${d.isToday ? 'today' : ''}`} title={d.day}>
                  {dayFmt.format(new Date(`${d.day}T12:00:00`))}
                </span>
              ))}
            </div>
          </Card>

          {reviews > 0 && (
            <Card className="review-card">
              <div>
                <h3>{t('review.title', { count: reviews })}</h3>
                <p className="t2 small">{t('review.sub')}</p>
              </div>
              <Button variant="secondary" onClick={() => navigate('/praticar')}>{t('review.cta')}</Button>
            </Card>
          )}

          <Card>
            <h3>{t('challenge.title')}</h3>
            <p className="t2 small">{t('challenge.text')}</p>
            <ProgressBar value={weekXp(progress) / 500} label={t('challenge.title')} />
            <p className="t2 small">{t('challenge.progress', { xp: weekXp(progress) })}</p>
          </Card>

          <Card>
            <h3>{t('achievements.title')}</h3>
            <ul className="badges">
              {ach.slice(0, 4).map((a) => (
                <li key={a.id} className={a.unlocked ? 'on' : ''}>
                  <span className="badge-medal" aria-hidden>{a.unlocked ? '★' : '☆'}</span>
                  <span>{t(`achievements.${a.id}`)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </Shell>
  );
}

function Flame() {
  return <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden className="flame"><path fill="currentColor" d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 .2 2 1 3 2 3.5C11 9 11 5.5 12 2z" /></svg>;
}
function Spark() {
  return <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>;
}
