import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ThemeSwitch } from '../../shared/LangThemeSwitch';
import './home.css';

const NAV = [
  { to: '/inicio', key: 'home', icon: HomeIcon },
  { to: '/trilhas', key: 'tracks', icon: MapIcon },
  { to: '/praticar', key: 'practice', icon: BoltIcon },
  { to: '/perfil', key: 'profile', icon: UserIcon },
] as const;

/** Moldura do portal: barra lateral no desktop, barra inferior no celular. */
export function Shell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="ui-root shell">
      <aside className="side" aria-label="Menu">
        <div className="brand">
          <span className="brand-mark" aria-hidden>◆</span>
          {t('brand')}
        </div>
        <nav>
          {NAV.map(({ to, key, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `side-link ${isActive ? 'on' : ''}`}>
              <Icon />
              {t(`nav.${key}`)}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot"><ThemeSwitch /></div>
      </aside>
      <main className="shell-main">{children}</main>
      <nav className="bottom" aria-label="Menu">
        {NAV.map(({ to, key, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `bottom-link ${isActive ? 'on' : ''}`}>
            <Icon />
            <span>{t(`nav.${key}`)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function HomeIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>;
}
function MapIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14" /></svg>;
}
function BoltIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>;
}
function UserIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>;
}
