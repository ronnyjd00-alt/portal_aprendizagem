import { lazy, Suspense, type ComponentType, type ReactElement } from 'react';
import { Link, Navigate, Route, Routes, useSearchParams, useNavigate } from 'react-router-dom';
import { useProfile } from './shared/profile';
import { OnboardingPlaceholder } from './features/home/OnboardingPlaceholder';

const ExcelLab = lazy(() => import('./features/excel/ExcelLab').then(m => ({ default: m.ExcelLab })));
const LearnHub = lazy(() => import('./features/learn/LearnHub').then((m) => ({ default: m.LearnHub })));
const LearnPlayerRoute = lazy(() => import('./features/learn/LearnPlayerRoute').then((m) => ({ default: m.LearnPlayerRoute })));
const Launch = lazy(() => import('./Launch'));
const Lab = lazy(() => import('./lab/Lab'));
const LabBiomeRoute = lazy(() => import('./features/biomas/LabBiomeRoute').then((m) => ({ default: m.LabBiomeRoute })));
const TrackWorldPage = lazy(() => import('./features/worlds/TrackWorldPage').then((m) => ({ default: m.TrackWorldPage })));
const Demo = lazy(() => import('./Demo'));
const Home = lazy(() => import('./features/home/Home').then((m) => ({ default: m.Home })));
const TracksPage = lazy(() => import('./features/home/TracksPage').then((m) => ({ default: m.TracksPage })));
const PracticePage = lazy(() => import('./features/home/PracticePage').then((m) => ({ default: m.PracticePage })));
const TrackPage = lazy(() => import('./features/track/TrackPage').then((m) => ({ default: m.TrackPage })));
const ProfilePage = lazy(() => import('./features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const LegalPage = lazy(() => import('./features/legal/LegalPage').then((m) => ({ default: m.LegalPage })));

// O onboarding é do Antigravity (src/features/onboarding/index.tsx).
// Enquanto ele não existe no main, a rota mostra um substituto. Assim ninguém edita o arquivo do outro.
type OnboardingProps = { onDone: () => void };
const onboardingModules = import.meta.glob<{ Onboarding: ComponentType<OnboardingProps> }>('./features/onboarding/index.tsx');
const loadOnboarding = Object.values(onboardingModules)[0];
const Onboarding: ComponentType<OnboardingProps> = loadOnboarding
  ? lazy(() => loadOnboarding().then((m) => ({ default: m.Onboarding })))
  : OnboardingPlaceholder;

const SqlMap3DPage = lazy(() => import('./features/map3d/SqlMap3DPage').then((m) => ({ default: m.SqlMap3DPage })));
const DevUi = lazy(() => import('./features/dev/DevUi').then((m) => ({ default: m.DevUi })));

export default function App() {
  const [query] = useSearchParams();
  const profile = useProfile();
  const navigate = useNavigate();
  const done = !!profile?.onboardingDone;
  const needsOnboarding = (el: ReactElement) => (done ? el : <Navigate to="/bem-vindo" replace />);

  return (
    <Suspense fallback={<div className="ui-root" />}>
      <Routes>
        <Route path="/experimentar" element={<Launch />} />
        <Route path="/excel" element={<div><nav style={{maxWidth:720,margin:"0 auto",padding:"12px 16px"}}><Link to="/inicio">← Portal</Link> · <Link to="/experimentar">Página gratuita</Link></nav><ExcelLab key={query.get('missao')} target={query.get('missao')} onSelectMission={(id) => navigate(`/excel?missao=${encodeURIComponent(id)}`, { replace: true })} /></div>} />
        <Route path="/trilha/excel" element={<Navigate to="/excel" replace />} />
        <Route path="/aprender" element={<LearnHub />} />
        <Route path="/aprender/:phaseId" element={<LearnPlayerRoute />} />
        <Route path="/trilha/excel/mapa" element={<TrackWorldPage forcedTrack="excel" />} />
        <Route path="/mundo/:trackId" element={<TrackWorldPage />} />
        <Route path="/laboratorio" element={<Lab />} />
        <Route path="/laboratorio/mapa" element={<LabBiomeRoute />} />
        <Route path="/desafio" element={<Demo />} />
        <Route path="/" element={<Navigate to={done ? '/inicio' : '/bem-vindo'} replace />} />
        <Route path="/bem-vindo" element={<Onboarding onDone={() => navigate('/inicio')} />} />
        <Route path="/inicio" element={needsOnboarding(<Home />)} />
        <Route path="/trilhas" element={needsOnboarding(<TracksPage />)} />
        <Route path="/trilha/:id" element={needsOnboarding(<TrackPage />)} />
        <Route path="/trilha/sql/mapa" element={<SqlMap3DPage onHome={() => navigate('/inicio')} />} />
        <Route path="/licao/:id" element={<Navigate to="/trilha/sql/mapa" replace />} />
        <Route path="/praticar" element={needsOnboarding(<PracticePage />)} />
        <Route path="/perfil" element={needsOnboarding(<ProfilePage />)} />
        <Route path="/termos" element={<LegalPage kind="terms" />} />
        <Route path="/privacidade" element={<LegalPage kind="privacy" />} />
        <Route path="/dev/ui" element={<DevUi />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
