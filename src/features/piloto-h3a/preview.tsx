import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  PREVIEW_FIXTURES,
  type GoalMinutes,
  type HomeVisualVariant,
  type PreviewFixture,
  type SelectVisualVariant,
} from './data';
import { H3aHome } from './H3aHome';
import { CourseSelectPilot } from './CourseSelectPilot';

function PreviewApp() {
  const params = new URLSearchParams(window.location.search);
  const screen = params.get('screen') === 'select' ? 'select' : 'home';
  const theme = params.get('theme') === 'dark' ? 'dark' : 'light';
  const homeVariant: HomeVisualVariant = params.get('variant') === 'h3a-rubi' ? 'h3a-rubi' : 'h3a-fiel';
  const selectVariant: SelectVisualVariant = params.get('variant') === 'c2a-c5b' ? 'c2a-c5b' : 'c2a';
  const fixParam = params.get('fixture') as PreviewFixture['id'] | null;
  const fixture = (fixParam && PREVIEW_FIXTURES[fixParam]) || PREVIEW_FIXTURES.retorno;

  const [goalMin, setGoalMin] = useState<GoalMinutes>(fixture.goalMin);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(fixture.tracks[0]?.id ?? null);

  const clockParam = params.get('clock');
  const nowDate = new Date();
  if (clockParam && /^\d{1,2}:\d{2}$/.test(clockParam)) {
    const [hh, mm] = clockParam.split(':').map(Number);
    nowDate.setHours(hh, mm, 0, 0);
  }

  if (screen === 'select') {
    return <CourseSelectPilot variant={selectVariant} theme={theme} />;
  }

  return (
    <H3aHome
      variant={homeVariant}
      theme={theme}
      userName={fixture.userName}
      now={nowDate}
      tracks={fixture.tracks}
      activeTrackId={activeTrackId}
      streakDays={fixture.streakDays}
      todayCounted={fixture.todayCounted}
      studiedMin={fixture.studiedMin}
      goalMin={goalMin}
      fixtureBanner={`Prévia isolada · ${fixture.label}`}
      onFocusTrack={(id) => setActiveTrackId(id)}
      onChangeGoal={(g) => setGoalMin(g)}
      onContinue={() => {}}
    />
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PreviewApp />
  </StrictMode>,
);
