import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Shell } from './Shell';
import { usePortalProgress } from './usePortalProgress';
import { useProfile } from '../../shared/profile';
import { reviewCount } from '../../shared/progressSummary';
import { Button, Card } from '../../shared/ui';
import { Mascot } from '../../shared/mascot/Mascot';
import { buildCatalog } from '../learn/catalog';
import { getReviewRecommendations, loadLastChoice, recommendNextStep, saveLastChoice } from '../journey/recommend';

export function PracticePage() {
  const { t } = useTranslation('home');
  const profile = useProfile();
  const progress = usePortalProgress(profile);
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => {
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
  const reviews = useMemo(() => getReviewRecommendations(catalog, 3), [catalog]);
  const rec = useMemo(() => recommendNextStep(catalog, loadLastChoice()), [catalog, tick]);
  const legacyReviewCount = reviewCount(progress);

  return (
    <Shell>
      <div className="page">
        <h1 className="page-title">{t('practice.title')}</h1>
        <p className="t2 sec-sub">{t('practice.sub')}</p>

        {reviews.length > 0 ? (
          <section aria-label="Revisões recomendadas" style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
            {reviews.map((item) => (
              <Card key={item.phaseId} className="practice-card">
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div className="eyebrow">{item.trackTitle} · {item.reasonLabel}</div>
                  <h3>{item.title}</h3>
                  <p className="t2 small">{item.goal}</p>
                </div>
                <Button
                  onClick={() => {
                    saveLastChoice({ trackId: item.trackId, phaseId: item.phaseId });
                    navigate(item.href);
                  }}
                >
                  {item.level === 'assisted' ? 'Praticar novamente' : 'Revisar'} →
                </Button>
              </Card>
            ))}
          </section>
        ) : (
          <Card className="practice-card" style={{ marginBottom: 20 }}>
            <Mascot size={92} mood={legacyReviewCount > 0 ? 'happy' : 'thinking'} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <div className="eyebrow">{rec?.label ?? 'Sugestão para você'}</div>
              <h3>{legacyReviewCount > 0 ? t('review.title', { count: legacyReviewCount }) : (rec ? rec.title : t('practice.empty'))}</h3>
              <p className="t2 small">{rec ? rec.reason : t('practice.free')}</p>
            </div>
            {rec && (
              <Button
                onClick={() => {
                  saveLastChoice({ trackId: rec.trackId, worldId: rec.worldId, phaseId: rec.phaseId });
                  navigate(rec.href);
                }}
              >
                {rec.kind === 'goal-pick' ? 'Escolher no catálogo' : 'Abrir atividade'} →
              </Button>
            )}
          </Card>
        )}

        <Card className="practice-card">
          <div style={{ flex: 1, minWidth: 200 }}>
            <h3>Outras opções de prática</h3>
            <p className="t2 small">Escolha livremente sem bloquear o restante da trilha.</p>
          </div>
          <div className="continue-actions">
            <Button variant="secondary" onClick={() => navigate('/trilha/sql/mapa')}>SQL 3D</Button>
            <Button variant="secondary" onClick={() => navigate('/laboratorio')}>Laboratório SQL</Button>
            <Button variant="secondary" onClick={() => navigate('/trilha/excel/mapa')}>Mundo Excel</Button>
            <Button variant="secondary" onClick={() => navigate('/desafio')}>Missão grátis</Button>
          </div>
        </Card>
      </div>
    </Shell>
  );
}
