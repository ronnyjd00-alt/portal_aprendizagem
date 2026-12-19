import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, Card, ProgressBar, Sheet } from '../../shared/ui';
import { SOON_CATEGORIES, loadProfile, updateProfile, visibleTracks, type Locale, type SoonCategory } from '../../shared/profile';
import { trackProgress } from '../../shared/progressSummary';
import { track } from '../../shared/analytics';
import type { Progress } from '../../engine/progress';
import { WORLD_IDENTITIES, readExcelProgressSafe, type WorldTrackId } from '../worlds/contract';
import { MISSIONS as EXCEL_MISSIONS } from '../excel/missions';
import { TrackIcon } from './TrackIcon';

/** Cards das trilhas da categoria Educacional, com progresso real (SQL + Excel) e acesso aos mundos. */
export function TrackGrid({ locale, progress }: { locale: Locale; progress: Progress }) {
  const { t } = useTranslation('home');
  const tc = useTranslation('common').t;
  const excelProgress = useMemo(() => readExcelProgressSafe(), []);
  const excelDone = EXCEL_MISSIONS.filter((m) => Boolean(excelProgress[m.id])).length;

  return (
    <div className="track-grid">
      {visibleTracks(locale).map((info) => {
        const tp = trackProgress(info.id, progress);
        const world = WORLD_IDENTITIES[info.id as WorldTrackId];
        const isExcel = info.id === 'excel';
        const done = isExcel ? excelDone : tp.done;
        const total = isExcel ? EXCEL_MISSIONS.length : tp.total;
        const statusLabel = info.id === 'sql'
          ? 'Disponível · 3D + Lab'
          : isExcel
            ? `Disponível · ${total} missões`
            : t('education.soonBadge');

        return (
          <Link key={info.id} to={`/trilha/${info.id}`} className="track-link" onClick={() => track('track_open', { track: info.id, from: 'grid' })}>
            <Card tilt className="track-card" data-world-preview={info.id}>
              <div
                style={{
                  height: 6,
                  borderRadius: 999,
                  background: world.accent,
                  marginBottom: 4,
                  opacity: info.ready ? 0.95 : 0.45,
                }}
                aria-hidden="true"
              />
              <div className="track-card-top">
                <TrackIcon id={info.id} />
                <span className="soon-badge" style={info.ready ? { color: world.accent, background: world.accentSoft } : undefined}>
                  {statusLabel}
                </span>
              </div>
              <h3>{tc(`tracks.${info.id}.name`)}</h3>
              <p className="t2 small">{world.worldName} · {tc(`tracks.${info.id}.pitch`)}</p>
              <ProgressBar value={total > 0 ? done / total : 0} label={tc(`tracks.${info.id}.name`)} />
              <div className="t2 small track-meta">
                {info.ready
                  ? t('continue.count', { done, total })
                  : t('education.levels', { count: info.world1Levels })}
              </div>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}

/** Categorias "em breve", com lista de espera. */
export function SoonCategories() {
  const { t } = useTranslation('home');
  const tc = useTranslation('common').t;
  const [joined, setJoined] = useState<string[]>(() => loadProfile()?.waitlist ?? []);
  const [open, setOpen] = useState<SoonCategory | null>(null);
  const join = (c: SoonCategory) => {
    const next = Array.from(new Set([...joined, c]));
    setJoined(next);
    updateProfile({ waitlist: next });
    track('waitlist_join', { category: c });
    setOpen(null);
  };
  return (
    <>
      <div className="soon-row">
        {SOON_CATEGORIES.map((c) => (
          <button key={c} type="button" className={`soon-card ${joined.includes(c) ? 'joined' : ''}`} onClick={() => setOpen(c)}>
            <span className="lock" aria-hidden>{joined.includes(c) ? '✓' : '🔒'}</span>
            <strong>{tc(`categories.${c}`)}</strong>
            <span className="t2 small">{joined.includes(c) ? t('soon.joined') : tc('categories.soon')}</span>
          </button>
        ))}
      </div>
      <Sheet open={!!open} onClose={() => setOpen(null)} title={t('soon.sheetTitle')}>
        <p className="t2">{open && t('soon.sheetText', { category: tc(`categories.${open}`) })}</p>
        <div style={{ display: 'grid', gap: 10 }}>
          <Button block onClick={() => open && join(open)}>{tc('actions.notifyMe')}</Button>
          <Button block variant="ghost" onClick={() => setOpen(null)}>{tc('actions.later')}</Button>
        </div>
      </Sheet>
    </>
  );
}
