import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Card } from '../../shared/ui';

// Texto jurídico definitivo entra antes do lançamento (terça). Por enquanto, só o esqueleto.
export function LegalPage({ kind }: { kind: 'terms' | 'privacy' }) {
  const { t } = useTranslation();
  return (
    <div className="ui-root" style={{ padding: 24, maxWidth: 760, margin: '0 auto' }}>
      <Link to="/" className="t2">← {t('actions.back')}</Link>
      <Card style={{ marginTop: 16 }}>
        <h1 style={{ fontSize: 28 }}>{t(`legal.${kind}`)}</h1>
        <p className="t2">{t('legal.draft')}</p>
      </Card>
    </div>
  );
}
