import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { Shell } from '../home/Shell';
import { TrackIcon } from '../home/TrackIcon';
import { usePortalProgress } from '../home/usePortalProgress';
import { LivingScene } from '../../shared/scene/LivingScene';
import { Mascot } from '../../shared/mascot/Mascot';
import { Button, Card, ProgressBar } from '../../shared/ui';
import { TRACKS, useProfile, type TrackId } from '../../shared/profile';
import { trackProgress } from '../../shared/progressSummary';
import { getWorld1 } from '../../content/sql/w1';
import type { ContentLang } from '../../content/sql/w1/i18n';
import '../home/home.css';

/** Apresentação de uma trilha: o que se aprende, vídeo da Rubi, mundos e fases. */
export function TrackPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation('home');
  const tc = useTranslation('common').t;
  const lang = ((i18n.language?.slice(0, 2) ?? 'pt') === 'en' ? 'en' : (i18n.language?.slice(0, 2) ?? 'pt') === 'es' ? 'es' : 'pt') as ContentLang;
  const world1 = getWorld1(lang);
  const profile = useProfile();
  const progress = usePortalProgress(profile);
  const navigate = useNavigate();
  const info = TRACKS.find((x) => x.id === id);
  if (!info) return <Navigate to="/trilhas" replace />;
  const tp = trackProgress(info.id as TrackId, progress, lang);
  const outcomes = t(`track.outcomes.${info.id}`, { returnObjects: true }) as string[];
  const levels = info.id === 'sql'
    ? world1.levels.map((l) => ({ n: l.number, title: l.title, has: !!l.lesson, stars: l.lesson ? progress.stars[l.lesson.id] ?? 0 : 0 }))
    : Array.from({ length: info.world1Levels }, (_, i) => ({ n: i + 1, title: '', has: false, stars: 0 }));
  const nextN = levels.find((l) => l.has && !l.stars)?.n;

  return (
    <Shell>
      <header className="track-hero">
        <LivingScene intensity={0.8} />
        <div className="track-hero-inner">
          <Link to="/inicio" className="back-link">← {t('track.back')}</Link>
          <div className="track-hero-title">
            <TrackIcon id={info.id} size={64} />
            <div>
              <h1>{tc(`tracks.${info.id}.name`)}</h1>
              <p className="t2">{tc(`tracks.${info.id}.pitch`)}</p>
            </div>
          </div>
          <div className="track-hero-actions">
            {info.ready ? (
              <Button onClick={() => navigate(`/trilha/${info.id}/mapa`)}>{tp.done > 0 ? t('track.resume') : t('track.start')}</Button>
            ) : (
              <Button disabled>{t('education.soonBadge')}</Button>
            )}
            <Button variant="secondary" disabled>{t('track.placementSoon')}</Button>
          </div>
        </div>
      </header>

      <div className="home-grid">
        <div className="col-main">
          <Card className="video-card">
            <div className="video-frame">
              <LivingScene intensity={1.2} />
              <div className="video-fox"><Mascot size={110} mood="thinking" /></div>
              <span className="play" aria-hidden>▶</span>
            </div>
            <h3>{t('track.videoTitle')}</h3>
            <p className="t2 small">{t('track.videoSoon')}</p>
          </Card>

          <section>
            <h2 className="sec-title">{t('track.worlds')}</h2>
            <Card>
              <div className="world-head">
                <h3>{t('track.world1')}{info.id === 'sql' ? ` · ${world1.title.split('·')[1]?.trim() ?? ''}` : ''}</h3>
                <span className="t2 small">{t('continue.count', { done: tp.done, total: tp.total })}</span>
              </div>
              <ProgressBar value={tp.done / tp.total} />
              <ol className="levels">
                {levels.map((l, i) => {
                  const status = l.stars ? 'done' : l.n === nextN ? 'next' : l.has ? 'locked' : 'planned';
                  return (
                    <motion.li key={l.n} className={`lv ${status}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                      <span className="lv-n">{l.stars ? '★'.repeat(l.stars) : l.n}</span>
                      <span className="lv-title">{l.title || `${t('track.world1')} · ${l.n}`}</span>
                      <span className="lv-status t2 small">{t(`track.status${status[0].toUpperCase()}${status.slice(1)}`)}</span>
                    </motion.li>
                  );
                })}
              </ol>
            </Card>
            <Card style={{ marginTop: 14 }}>
              <h3>{t('track.worldNext')}</h3>
              <p className="t2 small">{t('track.worldNextText')}</p>
            </Card>
          </section>
        </div>
        <aside className="col-side">
          <Card>
            <h3>{t('track.outcomesTitle')}</h3>
            <ul className="outcomes">{outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
          </Card>
        </aside>
      </div>
    </Shell>
  );
}
