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
import { getWorld1, getWorld2 } from '../../content/sql/w1';
import type { ContentLang } from '../../content/sql/w1/i18n';
import { MISSIONS as EXCEL_MISSIONS } from '../excel/missions';
import { WORLD_IDENTITIES, readExcelProgressSafe, type WorldTrackId } from '../worlds/contract';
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
  const world2 = info.id === 'sql' ? getWorld2(lang) : null;
  const excelProgress = info.id === 'excel' ? readExcelProgressSafe() : {};
  const worldMeta = WORLD_IDENTITIES[info.id as WorldTrackId];
  const tp = trackProgress(info.id as TrackId, progress, lang);
  const outcomes = t(`track.outcomes.${info.id}`, { returnObjects: true }) as string[];
  const levels = info.id === 'sql'
    ? world1.levels.map((l) => ({ n: l.number, title: l.title, has: !!l.lesson, stars: l.lesson ? progress.stars[l.lesson.id] ?? 0 : 0 }))
    : info.id === 'excel'
      ? EXCEL_MISSIONS.map((m, i) => ({ n: i + 1, title: m.title, has: i === 0 || Boolean(excelProgress[EXCEL_MISSIONS[i - 1].id]), stars: excelProgress[m.id] ? 1 : 0 }))
      : Array.from({ length: info.world1Levels }, (_, i) => ({ n: i + 1, title: '', has: false, stars: 0 }));
  const levelsW2 = world2
    ? world2.levels.map((l) => ({ n: l.number, title: l.title, has: !!l.lesson, stars: l.lesson ? progress.stars[l.lesson.id] ?? 0 : 0 }))
    : [];
  const nextN = [...levels, ...levelsW2].find((l) => l.has && !l.stars)?.n;
  const w1Done = levels.filter((l) => l.stars > 0).length;
  const w2Done = levelsW2.filter((l) => l.stars > 0).length;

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
            {info.id === 'sql' && <Link className="back-link" to="/laboratorio">Laboratório SQL</Link>}
            {info.id === 'sql' && <Link className="back-link" to="/mundo/sql">Modo leve</Link>}
            {info.id === 'excel' && <Link className="back-link" to="/excel">Abrir exercícios</Link>}
            {info.ready ? (
              <Button onClick={() => navigate(`/trilha/${info.id}/mapa`)}>{(info.id === 'excel' ? w1Done : tp.done) > 0 ? t('track.resume') : t('track.start')}</Button>
            ) : (
              <Button variant="secondary" onClick={() => navigate(`/mundo/${info.id}`)}>Prévia do mundo · {worldMeta.worldName}</Button>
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
                <h3>{t('track.world1')}{info.id === 'sql' ? ` · ${world1.title.split('·')[1]?.trim() ?? ''}` : ` · ${worldMeta.worldName}`}</h3>
                <span className="t2 small">{t('continue.count', { done: info.id === 'sql' || info.id === 'excel' ? w1Done : tp.done, total: levels.length })}</span>
              </div>
              <ProgressBar value={levels.length ? (info.id === 'sql' || info.id === 'excel' ? w1Done : tp.done) / levels.length : 0} />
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
            {world2 && (
              <Card style={{ marginTop: 14 }}>
                <div className="world-head">
                  <h3>{world2.title}</h3>
                  <span className="t2 small">{t('continue.count', { done: w2Done, total: levelsW2.length })}</span>
                </div>
                <ProgressBar value={levelsW2.length ? w2Done / levelsW2.length : 0} />
                <ol className="levels">
                  {levelsW2.map((l, i) => {
                    const status = l.stars ? 'done' : l.n === nextN ? 'next' : l.has ? 'locked' : 'planned';
                    return (
                      <motion.li key={l.n} className={`lv ${status}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                        <span className="lv-n">{l.stars ? '★'.repeat(l.stars) : l.n}</span>
                        <span className="lv-title">{l.title}</span>
                        <span className="lv-status t2 small">{t(`track.status${status[0].toUpperCase()}${status.slice(1)}`)}</span>
                      </motion.li>
                    );
                  })}
                </ol>
                <div style={{ marginTop: 12 }}>
                  <Button variant="secondary" onClick={() => navigate('/trilha/sql/mapa?mundo=2')}>
                    {w2Done > 0 ? t('track.resume') : t('track.start')} · {world2.title.split('·')[0]?.trim()}
                  </Button>
                </div>
              </Card>
            )}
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
