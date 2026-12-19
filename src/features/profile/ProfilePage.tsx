import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Shell } from '../home/Shell';
import { usePortalProgress } from '../home/usePortalProgress';
import { Button, Card, Chip, Toast } from '../../shared/ui';
import { Mascot } from '../../shared/mascot/Mascot';
import { LangSwitch, ThemeSwitch } from '../../shared/LangThemeSwitch';
import { clearProfile, updateProfile, useProfile, type DailyMinutes, type MapQualityPref } from '../../shared/profile';
import { PROGRESS_KEY } from '../../engine/progress';
import { MISSIONS as EXCEL_MISSIONS } from '../excel/missions';
import { readExcelProgressSafe } from '../worlds/contract';
import '../home/home.css';

export function ProfilePage() {
  const { t } = useTranslation('home');
  const tc = useTranslation('common').t;
  const profile = useProfile();
  const progress = usePortalProgress(profile);
  const [saved, setSaved] = useState(false);
  if (!profile) return null;
  const save = (patch: Parameters<typeof updateProfile>[0]) => { updateProfile(patch); setSaved(true); };
  const lessons = Object.values(progress.stars).filter((s) => s > 0).length;
  const excelProgress = readExcelProgressSafe();
  const excelDone = EXCEL_MISSIONS.filter((m) => Boolean(excelProgress[m.id])).length;
  const active = Object.values(progress.xpByDay).filter((x) => x > 0).length;
  return (
    <Shell>
      <div className="page">
        <div className="profile-head">
          <Mascot size={96} />
          <h1 className="page-title">{t('profile.title')}</h1>
        </div>
        <div className="profile-grid">
          <Card className="form">
            <label>
              <span>{t('profile.name')}</span>
              <input defaultValue={profile.name} maxLength={30} onBlur={(e) => e.target.value.trim() && save({ name: e.target.value.trim() })} />
            </label>
            <div className="field"><span>{tc('locale.label')}</span><LangSwitch /></div>
            <div className="field"><span>{tc('theme.label')}</span><ThemeSwitch /></div>
            <div className="field">
              <span>{t('profile.minutes')}</span>
              <div className="chips">
                {([5, 10, 15, 20] as DailyMinutes[]).map((m) => (
                  <Chip key={m} selected={profile.dailyMinutes === m} onClick={() => save({ dailyMinutes: m })}>{m} min</Chip>
                ))}
              </div>
            </div>
            <div className="field">
              <span>{t('profile.mapQuality')}</span>
              <div className="chips">
                {(['auto', 'high', 'medium', 'low', 'economy'] as MapQualityPref[]).map((q) => (
                  <Chip
                    key={q}
                    selected={(profile.mapQuality ?? 'auto') === q}
                    onClick={() => save({ mapQuality: q })}
                  >
                    {t(`profile.qualities.${q}`)}
                  </Chip>
                ))}
              </div>
              <p className="t2 small" style={{ marginTop: 4 }}>{t('profile.mapQualityHelp')}</p>
            </div>
            <label>
              <span>{t('profile.reminder')}</span>
              <input type="time" defaultValue={profile.reminderTime ?? '20:00'} onBlur={(e) => save({ reminderTime: e.target.value })} />
            </label>
          </Card>
          <Card>
            <h3>{t('profile.stats')}</h3>
            <dl className="stats">
              <div><dt>{tc('stats.xp')}</dt><dd>{progress.xpTotal}</dd></div>
              <div><dt>{tc('stats.streak')}</dt><dd>{progress.streak}</dd></div>
              <div><dt>{t('profile.bestStreak')}</dt><dd>{progress.bestStreak}</dd></div>
              <div><dt>{t('profile.lessons')}</dt><dd>{lessons}</dd></div>
              <div><dt>Missões Excel</dt><dd>{excelDone}/{EXCEL_MISSIONS.length}</dd></div>
              <div><dt>{t('profile.activeDays')}</dt><dd>{active}</dd></div>
            </dl>
            <Button variant="ghost" onClick={() => { if (confirm(t('profile.resetConfirm'))) { clearProfile(); localStorage.removeItem(PROGRESS_KEY); location.href = '/'; } }}>
              {t('profile.reset')}
            </Button>
          </Card>
        </div>
      </div>
      <Toast open={saved} message={t('profile.saved')} onClose={() => setSaved(false)} ms={1600} />
    </Shell>
  );
}
