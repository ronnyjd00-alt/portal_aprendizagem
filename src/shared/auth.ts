// Login provisório. Vira Supabase Auth (Google e link mágico por e-mail) no sábado.
// As telas já chamam estas funções, então a troca não mexe nelas.
export interface AuthUser {
  id: string;
  email?: string;
  provider: 'google' | 'email' | 'guest';
}

let user: AuthUser | null = null;

export async function signInWithGoogle(): Promise<AuthUser> {
  console.info('[auth] login com Google (provisório)');
  user = { id: 'local-google', provider: 'google' };
  return user;
}

export async function signInWithEmail(email: string): Promise<AuthUser> {
  console.info('[auth] link mágico para', email, '(provisório)');
  user = { id: 'local-email', email, provider: 'email' };
  return user;
}

export async function signOut() {
  user = null;
}

export function getUser(): AuthUser | null {
  return user;
}
