import type { Theme } from '../profile/types';

export function systemTheme(): Theme {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: light)').matches ? 'day' : 'night';
}

export function applyTheme(theme: Theme) {
  const el = document.documentElement;
  el.classList.add('theme-anim');
  el.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'day' ? '#F6F1E7' : '#0E1424');
  window.setTimeout(() => el.classList.remove('theme-anim'), 350);
}

export const prefersReducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
