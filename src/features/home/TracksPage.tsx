import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Shell } from './Shell';
import { TrackGrid, SoonCategories } from './TrackGrid';
import { usePortalProgress } from './usePortalProgress';
import { useProfile } from '../../shared/profile';

export function TracksPage() {
  const { t } = useTranslation('home');
  const profile = useProfile();
  const progress = usePortalProgress(profile);
  if (!profile) return null;
  return (
    <Shell>
      <div className="page">
        <h1 className="page-title">{t('tracksPage.title')}</h1><Link className="btn primary" to="/aprender">Abrir catálogo de fases e mapas</Link>
        <h2 className="sec-title">{t('education.title')}</h2>
        <p className="t2 sec-sub">{t('education.sub')}</p>
        <TrackGrid locale={profile.locale} progress={progress} />
        <h2 className="sec-title" style={{ marginTop: 32 }}>{t('soon.title')}</h2>
        <SoonCategories />
      </div>
    </Shell>
  );
}
