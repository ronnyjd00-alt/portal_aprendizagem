import { useState } from 'react';
import { useApp } from '../context';
import { LOCALES, type Locale } from '../i18n';
import { ACHIEVEMENTS, levelOf, unlockedAchievements, type Progress } from '../engine/progress';
import type { Profile } from '../engine/profile';
import { isMuted, setMuted } from '../engine/sfx';
import { MASCOTS, Mascot, type MascotId } from './Mascot';
import { rankKey } from './Panels';

export function ProfileScreen({
  profile,
  progress,
  bossIds,
  lessonCount,
  onBack,
  onChange,
  onGoal,
  onReset,
}: {
  profile: Profile;
  progress: Progress;
  bossIds: string[];
  lessonCount: number;
  onBack: () => void;
  onChange: (p: Partial<Profile>) => void;
  onGoal: (xp: number) => void;
  onReset: () => void;
}) {
  const { t, locale } = useApp();
  const [muted, setMute] = useState(isMuted());
  const lv = levelOf(progress.xpTotal);
  const ach = unlockedAchievements(progress, bossIds);
  const done = Object.values(progress.stars).filter((s) => s > 0).length + progress.placedOut.length;
  const stars = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  const since = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(profile.createdAt));
  const mc = MASCOTS.find((m) => m.id === profile.mascot)!;

  return (
    <div className="app profile">
      <header className="top">
        <button className="icon-btn" onClick={onBack} aria-label={t('common.back')}>←</button>
        <strong>{t('profile.title')}</strong>
        <span />
      </header>

      <section className="profile-hero" style={{ ['--mc' as string]: mc.color }}>
        <div className="profile-stage">
          <div className="halo" />
          <Mascot id={profile.mascot} size={130} mood="celebrate" />
        </div>
        <h1>{profile.name}</h1>
        <p className="muted">{t('profile.since', { date: since })}</p>
        <div className="lv-row">
          <span className="lv-pill">{t('xp.level', { n: lv.level })}</span>
          <span className="rank">{t(rankKey(lv.level))}</span>
        </div>
        <div className="bar xp-bar"><div className="bar-fill xp" style={{ width: `${(lv.into / lv.span) * 100}%` }} /></div>
      </section>

      <section className="pcard">
        <h3>{t('profile.stats')}</h3>
        <div className="stat-grid">
          <div><span>🔥</span><strong>{progress.streak}</strong><small>{t('streak.title')}</small></div>
          <div><span>🏆</span><strong>{progress.bestStreak}</strong><small>{t('profile.bestStreak')}</small></div>
          <div><span>⚡</span><strong>{progress.xpTotal}</strong><small>{t('xp.total')}</small></div>
          <div><span>🗺️</span><strong>{done}/{lessonCount}</strong><small>{t('profile.lessons')}</small></div>
          <div><span>⭐</span><strong>{stars}</strong><small>{t('profile.stars')}</small></div>
          <div><span>🧊</span><strong>{progress.freezes}</strong><small>{t('hud.freeze')}</small></div>
        </div>
      </section>

      <section className="pcard">
        <h3>{t('profile.achievements')} · {ach.size}/{ACHIEVEMENTS.length}</h3>
        <div className="ach-grid">
          {ACHIEVEMENTS.map((a) => (
            <div key={a.id} className={`ach ${ach.has(a.id) ? 'on' : ''}`} title={t(`ach.${a.id}Desc` as 'ach.firstDesc')}>
              <span className="ach-icon">{a.icon}</span>
              <strong>{t(`ach.${a.id}` as 'ach.first')}</strong>
              <small>{t(`ach.${a.id}Desc` as 'ach.firstDesc')}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="pcard">
        <h3>{t('profile.mascot')}</h3>
        <div className="mascot-pick small">
          {MASCOTS.map((m) => (
            <button
              key={m.id}
              className={`mascot-card ${m.id === profile.mascot ? 'on' : ''}`}
              style={{ ['--mc' as string]: m.color }}
              onClick={() => onChange({ mascot: m.id as MascotId })}
            >
              <div className="mascot-stage"><Mascot id={m.id} size={64} /></div>
              <strong>{m.name}</strong>
            </button>
          ))}
        </div>
      </section>

      <section className="pcard">
        <h3>{t('profile.settings')}</h3>
        <div className="setting">
          <span>{t('profile.language')}</span>
          <div className="chips">
            {LOCALES.map((l) => (
              <button key={l.id} className={`chip ${l.id === locale ? 'on' : ''}`} onClick={() => onChange({ locale: l.id as Locale })}>
                {l.flag} {l.label}
              </button>
            ))}
          </div>
        </div>
        <div className="setting">
          <span>{t('profile.goal')}</span>
          <div className="chips">
            {[30, 50, 100].map((g) => (
              <button key={g} className={`chip ${progress.dailyGoal === g ? 'on' : ''}`} onClick={() => onGoal(g)}>{g} XP</button>
            ))}
          </div>
        </div>
        <label className="setting toggle">
          <span>{t('profile.sound')}</span>
          <input type="checkbox" checked={!muted} onChange={(e) => { setMuted(!e.target.checked); setMute(!e.target.checked); }} />
        </label>
        <label className="setting toggle">
          <span>{t('profile.voice')}</span>
          <input type="checkbox" checked={profile.voice} onChange={(e) => onChange({ voice: e.target.checked })} />
        </label>
        <button
          className="link-btn danger-link"
          onClick={() => { if (window.confirm(t('profile.resetConfirm'))) onReset(); }}
        >
          {t('profile.reset')}
        </button>
      </section>
    </div>
  );
}
