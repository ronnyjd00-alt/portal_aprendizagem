import type { ReactNode } from 'react';
import { useApp } from '../context';
import { addDays, lastDays, levelOf, today, type Progress } from '../engine/progress';
import { Mascot } from './Mascot';

export function Sheet({ onClose, children, tone }: { onClose: () => void; children: ReactNode; tone?: string }) {
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className={`modal panel ${tone ?? ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {children}
      </div>
    </div>
  );
}

const MILESTONES = [3, 7, 14, 30, 50, 100, 365];

export function StreakPanel({ p, onClose }: { p: Progress; onClose: () => void }) {
  const { t, mascot } = useApp();
  const d0 = today();
  const xpToday = p.xpByDay[d0] ?? 0;
  const doneToday = p.lastGoalDay === d0;
  const next = MILESTONES.find((m) => m > p.streak) ?? p.streak + 100;
  // calendário: 4 semanas terminando no sábado desta semana
  const now = new Date();
  const end = addDays(d0, 6 - now.getDay());
  const days = Array.from({ length: 28 }, (_, i) => addDays(end, i - 27));
  const goalDays = new Set(Object.entries(p.xpByDay).filter(([, xp]) => xp >= p.dailyGoal).map(([d]) => d));
  const week = t('streak.weekdays').split(',');
  return (
    <Sheet onClose={onClose} tone="fire">
      <div className="panel-hero">
        <div className={`big-flame ${p.streak > 0 ? 'on' : ''}`}>🔥<span>{p.streak}</span></div>
        <div>
          <h2>{t('streak.title')}</h2>
          <p className="muted">{t('streak.days', { n: p.streak })} · {t('streak.best', { n: p.bestStreak })}</p>
        </div>
      </div>
      <div className={`streak-today ${doneToday ? 'done' : ''}`}>
        <Mascot id={mascot} size={54} mood={doneToday ? 'celebrate' : 'thinking'} />
        <span>{doneToday ? t('streak.todayDone', { n: p.streak + 1 }) : t('streak.todayTodo', { xp: Math.max(0, p.dailyGoal - xpToday) })}</span>
      </div>
      <div className="cal">
        {week.map((w, i) => <b key={i}>{w}</b>)}
        {days.map((d) => (
          <span key={d} className={`${goalDays.has(d) ? 'hit' : ''} ${d === d0 ? 'today' : ''} ${d > d0 ? 'future' : ''}`}>
            {goalDays.has(d) ? '🔥' : Number(d.slice(8))}
          </span>
        ))}
      </div>
      <div className="milestone">
        <span>{t('streak.next', { n: next })}</span>
        <div className="bar"><div className="bar-fill fire" style={{ width: `${(p.streak / next) * 100}%` }} /></div>
      </div>
      <div className="freeze-box">
        <span className="freeze-icons">{'🧊'.repeat(p.freezes) || '—'}</span>
        <div>
          <strong>{t('streak.freezes', { n: p.freezes })}</strong>
          <p className="muted small">{t('streak.freezeInfo')}</p>
        </div>
      </div>
    </Sheet>
  );
}

export function rankKey(level: number) {
  return `rank.${Math.min(5, Math.ceil(level / 2))}` as 'rank.1';
}

export function XpPanel({ p, onClose }: { p: Progress; onClose: () => void }) {
  const { t, locale } = useApp();
  const lv = levelOf(p.xpTotal);
  const week = lastDays(p, 7);
  const max = Math.max(p.dailyGoal, ...week.map((d) => d.xp));
  const xpToday = p.xpByDay[today()] ?? 0;
  const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  return (
    <Sheet onClose={onClose} tone="xp">
      <div className="panel-hero">
        <div className="lv-badge"><small>{t('xp.level', { n: '' }).trim()}</small>{lv.level}</div>
        <div>
          <h2>{t(rankKey(lv.level))}</h2>
          <p className="muted">{t('xp.toNext', { xp: lv.span - lv.into, n: lv.level + 1 })}</p>
        </div>
      </div>
      <div className="bar xp-bar"><div className="bar-fill xp" style={{ width: `${(lv.into / lv.span) * 100}%` }} /></div>
      <div className="xp-cards">
        <div className="rcard"><span>☀️</span><strong>{xpToday}</strong><small>{t('xp.today')}</small></div>
        <div className="rcard"><span>⚡</span><strong>{p.xpTotal}</strong><small>{t('xp.total')}</small></div>
      </div>
      <h3>{t('xp.week')}</h3>
      <div className="bars">
        <div className="goal-line" style={{ bottom: `${(p.dailyGoal / max) * 100}%` }} />
        {week.map((d) => {
          const [y, m, dd] = d.day.split('-').map(Number);
          return (
            <div key={d.day} className="bar-col">
              <div className={`col ${d.xp >= p.dailyGoal ? 'hit' : ''}`} style={{ height: `${(d.xp / max) * 100}%` }} title={`${d.xp} XP`}>
                {d.xp > 0 && <em>{d.xp}</em>}
              </div>
              <small>{fmt.format(new Date(y, m - 1, dd)).replace('.', '')}</small>
            </div>
          );
        })}
      </div>
      <h3>{t('xp.how')}</h3>
      <ul className="how">
        <li>✅ {t('xp.how1')}</li>
        <li>🔥 {t('xp.how2')}</li>
        <li>🏁 {t('xp.how3')}</li>
        <li>🔁 {t('xp.how4')}</li>
      </ul>
    </Sheet>
  );
}
