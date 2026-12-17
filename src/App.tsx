import { lazy, Suspense, type ComponentType, type ReactElement } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useProfile } from './shared/profile';
import { OnboardingPlaceholder } from './features/home/OnboardingPlaceholder';
import { SoonPage } from './features/home/SoonPage';
import { LegalPage } from './features/legal/LegalPage';

// O onboarding é do Antigravity (src/features/onboarding/index.tsx).
// Enquanto ele não existe no main, a rota mostra um substituto. Assim ninguém edita o arquivo do outro.
type OnboardingProps = { onDone: () => void };
const onboardingModules = import.meta.glob<{ Onboarding: ComponentType<OnboardingProps> }>('./features/onboarding/index.tsx');
const loadOnboarding = Object.values(onboardingModules)[0];
const Onboarding: ComponentType<OnboardingProps> = loadOnboarding
  ? lazy(() => loadOnboarding().then((m) => ({ default: m.Onboarding })))
  : OnboardingPlaceholder;

const SqlGame = lazy(() => import('./features/sql-legacy/SqlGame').then((m) => ({ default: m.SqlGame })));
const DevUi = lazy(() => import('./features/dev/DevUi').then((m) => ({ default: m.DevUi })));

export default function App() {
  const profile = useProfile();
  const navigate = useNavigate();
  const done = !!profile?.onboardingDone;
  const needsOnboarding = (el: ReactElement) => (done ? el : <Navigate to="/bem-vindo" replace />);

  return (
    <Suspense fallback={<div className="ui-root" />}>
      <Routes>
        <Route path="/" element={<Navigate to={done ? '/inicio' : '/bem-vindo'} replace />} />
        <Route path="/bem-vindo" element={<Onboarding onDone={() => navigate('/inicio')} />} />
        <Route path="/inicio" element={needsOnboarding(<SoonPage page="home" />)} />
        <Route path="/trilhas" element={needsOnboarding(<SoonPage page="tracks" />)} />
        <Route path="/trilha/:id" element={needsOnboarding(<SoonPage page="track" />)} />
        <Route path="/trilha/sql/mapa" element={<div className="legacy"><SqlGame onHome={() => navigate('/inicio')} /></div>} />
        <Route path="/licao/:id" element={<Navigate to="/trilha/sql/mapa" replace />} />
        <Route path="/praticar" element={needsOnboarding(<SoonPage page="practice" />)} />
        <Route path="/perfil" element={needsOnboarding(<SoonPage page="profile" />)} />
        <Route path="/termos" element={<LegalPage kind="terms" />} />
        <Route path="/privacidade" element={<LegalPage kind="privacy" />} />
        <Route path="/dev/ui" element={<DevUi />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
