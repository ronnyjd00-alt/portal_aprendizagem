import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Shell } from './Shell';
import { usePortalProgress } from './usePortalProgress';
import { useProfile } from '../../shared/profile';
import { reviewCount } from '../../shared/progressSummary';
import { Button, Card } from '../../shared/ui';
import { Mascot } from '../../shared/mascot/Mascot';

export function PracticePage() {
  const { t } = useTranslation('home');
  const profile = useProfile();
  const progress = usePortalProgress(profile);
  const navigate = useNavigate();
  const n = reviewCount(progress);
  return (
    <Shell>
      <div className="page">
        <h1 className="page-title">{t('practice.title')}</h1>
        <p className="t2 sec-sub">{t('practice.sub')}</p>
        <Card className="practice-card">
          <Mascot size={96} mood={n > 0 ? 'happy' : 'thinking'} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <h3>{n > 0 ? t('review.title', { count: n }) : t('practice.empty')}</h3>
            <p className="t2 small">{t('practice.free')}</p>
          </div>
          <div className="continue-actions">
            <Button onClick={() => navigate('/trilha/sql/mapa')}>{n > 0 ? t('review.cta') : 'SQL 3D'}</Button>
            <Button variant="secondary" onClick={() => navigate('/laboratorio')}>Laboratório SQL</Button>
            <Button variant="secondary" onClick={() => navigate('/trilha/excel/mapa')}>Mundo Excel</Button>
            <Button variant="secondary" onClick={() => navigate('/desafio')}>Missão grátis</Button>
          </div>
        </Card>
      </div>
    </Shell>
  );
}
