import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LOCALES } from './locale/detect';
import { setLocale } from './i18n';
import { applyTheme } from './theme/theme';
import { loadProfile, updateProfile } from './profile/store';
import { track } from './analytics';
import type { Locale, Theme } from './profile/types';

/** Seletor de idioma compacto (topo do onboarding, perfil). */
export function LangSwitch() {
  const { t, i18n } = useTranslation();
  return (
    <label className="ui-chip" style={{ paddingRight: 8 }}>
      <span className="sr-only">{t('locale.label')}</span>
      <select
        value={i18n.language}
        onChange={(e) => {
          const l = e.target.value as Locale;
          setLocale(l);
          if (loadProfile()) updateProfile({ locale: l });
          track('locale_change', { locale: l });
        }}
        style={{ background: 'transparent', border: 0, color: 'inherit', font: 'inherit', cursor: 'pointer' }}
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} style={{ color: '#111' }}>
            {l.toUpperCase()} · {t(`locale.${l}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function setTheme(theme: Theme) {
  applyTheme(theme);
  if (loadProfile()) updateProfile({ theme });
  track('theme_change', { theme });
}

/** Alternância Noite / Dia. */
export function ThemeSwitch() {
  const { t } = useTranslation();
  const [current, setCurrent] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) ?? 'night');
  return (
    <div role="radiogroup" aria-label={t('theme.label')} style={{ display: 'inline-flex', gap: 6 }}>
      {(['night', 'day'] as Theme[]).map((th) => (
        <button key={th} type="button" role="radio" aria-checked={current === th} className={`ui-chip ${current === th ? 'on' : ''}`} onClick={() => { setTheme(th); setCurrent(th); }}>
          {th === 'night' ? '☾' : '☀'} {t(`theme.${th}`)}
        </button>
      ))}
    </div>
  );
}
