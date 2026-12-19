// Medição simples. Por enquanto grava no console e no aparelho; depois vai para o Supabase.
export type EventName =
  | 'onboarding_start'
  | 'onboarding_step_view'
  | 'onboarding_step_done'
  | 'onboarding_done'
  | 'signup_prompt_view'
  | 'signup_choice'
  | 'demo_answer'
  | 'demo_continue'
  | 'home_view'
  | 'continue_click'
  | 'track_open'
  | 'waitlist_join'
  | 'theme_change'
  | 'locale_change';

const KEY = 'portal.events.v1';
const MAX = 500;

export function track(name: EventName, data?: Record<string, unknown>) {
  const ev = { name, data, at: new Date().toISOString() };
  if (import.meta.env?.DEV) console.info('[evento]', name, data ?? '');
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown[];
    list.push(ev);
    localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX)));
  } catch {
    /* sem armazenamento: ignora */
  }
}
