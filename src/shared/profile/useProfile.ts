import { useEffect, useState } from 'react';
import { loadProfile, subscribeProfile } from './store';
import type { UserProfile } from './types';

/** Perfil atual, atualizado sozinho quando qualquer tela chama updateProfile. */
export function useProfile(): UserProfile | null {
  const [p, setP] = useState<UserProfile | null>(() => loadProfile());
  useEffect(() => subscribeProfile(setP), []);
  return p;
}
