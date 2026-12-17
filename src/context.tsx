import { createContext, useContext } from 'react';
import type { Key, Locale } from './i18n';
import { translate } from './i18n';
import type { MascotId } from './components/Mascot';

export interface AppCtx {
  locale: Locale;
  mascot: MascotId;
  voice: boolean;
  t: (key: Key, vars?: Record<string, string | number>) => string;
}

export const Ctx = createContext<AppCtx>({
  locale: 'pt',
  mascot: 'fox',
  voice: true,
  t: (k, v) => translate('pt', k, v),
});

export const useApp = () => useContext(Ctx);
