import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Shell } from './Shell';
import { SoonCategories } from './TrackGrid';
import { useProfile } from '../../shared/profile';
import { saveLastChoice } from '../journey/recommend';
import { CourseSelectPilot } from '../piloto-h3a/CourseSelectPilot';
import type { CourseKey } from '../piloto-h3a/data';

function readTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.getAttribute('data-theme') === 'day' ? 'light' : 'dark';
}

const COURSE_TO_TRACK = {
  sql: 'sql',
  excel: 'excel',
  python: 'python',
  ingles: 'english',
} as const;

export function TracksPage() {
  const { t } = useTranslation('home');
  const profile = useProfile();
  const navigate = useNavigate();
  const [theme, setTheme] = useState<'light' | 'dark'>(readTheme);

  useEffect(() => {
    const observer =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => setTheme(readTheme()))
        : null;
    observer?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer?.disconnect();
  }, []);

  if (!profile) return null;

  const handleConfirm = (course: CourseKey) => {
    const trackId = COURSE_TO_TRACK[course];
    saveLastChoice({ trackId });
    navigate(`/mundo/${trackId}`);
  };

  return (
    <Shell>
      <div className="page">
        <CourseSelectPilot variant="c2a-c5b" theme={theme} onConfirm={handleConfirm} />
        <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link className="btn secondary" to="/aprender">
            Abrir catálogo completo de fases e mapas
          </Link>
        </div>
        <h2 className="sec-title" style={{ marginTop: 32 }}>{t('soon.title')}</h2>
        <SoonCategories />
      </div>
    </Shell>
  );
}
