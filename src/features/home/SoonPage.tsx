import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LivingScene } from '../../shared/scene/LivingScene';
import { Mascot } from '../../shared/mascot/Mascot';
import { Button, Card } from '../../shared/ui';
import { clearProfile } from '../../shared/profile';

// Página provisória das rotas que chegam na entrega da página inicial.
export function SoonPage({ page }: { page: string }) {
  const { t } = useTranslation();
  return (
    <div className="ui-root" style={{ position: 'relative', minHeight: '100dvh' }}>
      <LivingScene />
      <div style={{ position: 'relative', zIndex: 2, minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <Card style={{ maxWidth: 440, textAlign: 'center', display: 'grid', gap: 14, justifyItems: 'center', padding: 28 }} data-page={page}>
          <Mascot size={110} />
          <p style={{ margin: 0 }}>{t('placeholder.soonPage')}</p>
          <Link to="/trilha/sql/mapa" style={{ width: '100%' }}>
            <Button block>SQL · {t('actions.start')}</Button>
          </Link>
          <Button variant="ghost" onClick={() => { clearProfile(); location.href = '/'; }}>Reset</Button>
        </Card>
      </div>
    </div>
  );
}
