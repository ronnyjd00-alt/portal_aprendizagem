import { useEffect, useState, type ReactNode } from 'react';
import { detectLocale } from './locale/detect';
import { setLocale } from './i18n';
import { applyTheme, systemTheme } from './theme/theme';
import { loadProfile, updateProfile } from './profile/store';

/**
 * Prepara idioma, país e tema antes da primeira tela.
 * Ordem do idioma: escolha salva → país → navegador (ver detect.ts).
 */
export function Boot({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const p = loadProfile();
    applyTheme(p?.theme ?? systemTheme());
    if (p?.locale) setLocale(p.locale, false);
    detectLocale().then((d) => {
      const current = loadProfile();
      if (!current?.locale || d.source === 'saved') setLocale(d.locale, false);
      if (current && !current.country && d.country) updateProfile({ country: d.country });
      sessionStorage.setItem('portal.detected', JSON.stringify(d));
      setReady(true);
    });
  }, []);
  if (!ready) return <div className="ui-root" style={{ background: 'var(--bg-0)' }} />;
  return <>{children}</>;
}

/** O que detectLocale encontrou nesta visita (para o aviso "Detectamos Brasil"). */
export function detectedThisVisit(): { locale: string; country: string; source: string } | null {
  try {
    return JSON.parse(sessionStorage.getItem('portal.detected') ?? 'null');
  } catch {
    return null;
  }
}
