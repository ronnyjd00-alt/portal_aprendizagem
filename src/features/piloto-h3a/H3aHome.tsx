import { useMemo, useState } from 'react';
import {
  GOAL_OPTIONS,
  calcGoalState,
  computeStartedProgress,
  formatLocalHeader,
  type GoalMinutes,
  type HomeVisualVariant,
  type StartedTrackItem,
} from './data';
import { FlameIcon, GoalRing, HomeSceneSvg, PeriodIcon, RubiFace } from './H3aArt';
import './piloto-h3a.css';

export interface H3aHomeProps {
  variant: HomeVisualVariant;
  theme: 'light' | 'dark';
  userName: string;
  /** Data local ou relógio fixado somente na prévia isolada. */
  now?: Date;
  tracks: readonly StartedTrackItem[];
  activeTrackId?: string | null;
  streakDays: number;
  todayCounted: boolean;
  studiedMin: number;
  goalMin: GoalMinutes;
  /** Exibe selo discreto quando a prévia usa fixture fictícia. */
  fixtureBanner?: string;
  onFocusTrack: (trackId: string) => void;
  onChangeGoal: (goal: GoalMinutes) => void;
  onContinue: (track: StartedTrackItem) => void;
  onNavigateTab?: (tab: 'inicio' | 'explorar' | 'praticar' | 'perfil') => void;
}

const WEEK_INITIALS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export function H3aHome({
  variant,
  theme,
  userName,
  now,
  tracks,
  activeTrackId,
  streakDays,
  todayCounted,
  studiedMin,
  goalMin,
  fixtureBanner,
  onFocusTrack,
  onChangeGoal,
  onContinue,
  onNavigateTab,
}: H3aHomeProps) {
  const [sheet, setSheet] = useState<'streak' | 'goal' | null>(null);
  const [reviewDismissed, setReviewDismissed] = useState(false);
  const [reviewAns, setReviewAns] = useState<'a' | 'b' | null>(null);
  const [tab, setTab] = useState<'inicio' | 'explorar' | 'praticar' | 'perfil'>('inicio');

  const date = now ?? new Date();
  const headerInfo = useMemo(() => formatLocalHeader(date, userName), [date, userName]);
  const summary = useMemo(() => computeStartedProgress(tracks), [tracks]);

  const activeTrack =
    summary.tracks.find((t) => t.id === activeTrackId) ??
    summary.tracks[0] ??
    null;

  const isNewLearner = summary.startedCount === 0;
  const goalState = useMemo(
    () =>
      calcGoalState(studiedMin, goalMin, {
        lessonMin: activeTrack?.lessonMin,
        hasFocus: !!activeTrack,
      }),
    [studiedMin, goalMin, activeTrack],
  );

  const weekDays = useMemo(() => {
    const out: { label: string; day: number; active: boolean; today: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(date);
      d.setDate(date.getDate() - i);
      const isToday = i === 0;
      const active = isToday ? todayCounted : streakDays > i;
      out.push({
        label: WEEK_INITIALS[d.getDay()] ?? '',
        day: d.getDate(),
        active,
        today: isToday,
      });
    }
    return out;
  }, [date, streakDays, todayCounted]);

  const initial = (userName.trim()[0] ?? 'R').toUpperCase();
  const handleTab = (next: typeof tab) => {
    setTab(next);
    onNavigateTab?.(next);
  };

  return (
    <div className="ph-root" data-variant={variant} data-theme={theme} data-screen="home">
      <div className="ph-scr">
        {fixtureBanner && <span className="ph-fixture-tag">{fixtureBanner}</span>}

        <div className="ph-cols">
          {/* Coluna principal (primeira dobra em 390x844) */}
          <div className="ph-col">
            <header className="ph-row" style={{ alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <div className="ph-t-s ph-row" style={{ gap: 6 }}>
                  <PeriodIcon phase={headerInfo.phase} />
                  <span>
                    <strong style={{ color: 'var(--ph-ink)' }}>{headerInfo.timeText}</strong> · {headerInfo.weekday}
                  </span>
                </div>
                <h1 className="ph-h1">{headerInfo.greeting}</h1>
              </div>
              <button
                type="button"
                className="ph-av"
                aria-label={`Abrir perfil de ${userName || 'aluno'}`}
                onClick={() => handleTab('perfil')}
              >
                {initial}
              </button>
            </header>

            {/* Card de evolução: barras das trilhas iniciadas + arco da meta + ofensiva */}
            <section className="ph-card" aria-label="Evolução e meta diária">
              <div className="ph-row" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  {isNewLearner ? (
                    <>
                      <div className="ph-t-s">Trilhas iniciadas</div>
                      <div className="ph-t-b" style={{ marginTop: 4 }}>Nenhuma trilha iniciada ainda</div>
                      <p className="ph-t-s" style={{ margin: '6px 0 0' }}>
                        O avanço começa quando você conclui sua primeira fase.
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="ph-t-s">Avanço nas trilhas iniciadas</div>
                      <div className="ph-row" style={{ alignItems: 'baseline', gap: 8 }}>
                        <span style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>{summary.pct}%</span>
                        <span className="ph-t-s">
                          {summary.phasesDone} de {summary.phasesTotal} fases
                        </span>
                      </div>
                      {summary.tracks.map((tr) => (
                        <div key={tr.id} style={{ marginTop: 7 }}>
                          <div className="ph-row ph-t-s">
                            <span>
                              {tr.title}
                              {activeTrack?.id === tr.id ? ' · em foco' : ''}
                            </span>
                            <span className="ph-sp" />
                            <span>
                              {tr.done}/{tr.total}
                            </span>
                          </div>
                          <div className="ph-bartrack" aria-hidden="true">
                            <i style={{ width: `${tr.pct}%`, background: tr.color }} />
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>

                <div className="ph-ev-ring">
                  <button
                    type="button"
                    className="ph-tap"
                    style={{ textAlign: 'center', width: '100%' }}
                    aria-label={`Meta de hoje: ${Math.min(goalState.studiedMin, goalMin)} de ${goalMin} minutos. ${goalState.statusText}. Tocar para mudar a meta`}
                    onClick={() => setSheet('goal')}
                  >
                    <span className="ph-ring-wrap">
                      <GoalRing pct={goalState.pct} size={52} stroke={6} met={goalState.met} />
                      <span className="ph-ring-val">
                        {Math.min(goalState.studiedMin, goalMin)}/{goalMin}
                      </span>
                    </span>
                    <div className="ph-t-s" style={{ lineHeight: 1.2, marginTop: 2, color: goalState.met ? 'var(--ph-good)' : undefined }}>
                      {goalState.met ? 'cumprida' : `faltam ${goalState.remMin} min`}
                    </div>
                  </button>
                </div>
              </div>

              <div className="ph-row" style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="ph-chip"
                  aria-label={
                    streakDays > 0
                      ? `Ofensiva: ${streakDays} dias seguidos. Abrir semana de estudo`
                      : 'Ofensiva: ainda sem dias. Abrir semana'
                  }
                  onClick={() => setSheet('streak')}
                >
                  <FlameIcon active={streakDays > 0} size={18} />
                  <span>{streakDays > 0 ? `${streakDays} dias seguidos` : 'Comece sua ofensiva hoje'}</span>
                </button>
              </div>
            </section>

            {/* Ação dominante única para a próxima aula real */}
            {activeTrack ? (
              <section
                className="ph-card"
                aria-label="Próxima aula"
                style={{ borderLeft: `5px solid ${activeTrack.color}` }}
              >
                <div className="ph-t-s">
                  {activeTrack.title} · {activeTrack.done} de {activeTrack.total} fases
                  {typeof activeTrack.lessonMin === 'number' ? ` · cerca de ${activeTrack.lessonMin} min` : ''}
                </div>
                <h2 className="ph-h2">{activeTrack.lessonTitle}</h2>
                {activeTrack.lessonTip && <p style={{ margin: '0 0 12px' }}>{activeTrack.lessonTip}</p>}
                <button type="button" className="ph-primary" onClick={() => onContinue(activeTrack)}>
                  Continuar {activeTrack.title}
                </button>
              </section>
            ) : (
              <section className="ph-card" aria-label="Escolher foco inicial">
                <h2 className="ph-h3">Por onde você quer começar?</h2>
                <p className="ph-t-s" style={{ margin: '4px 0 10px' }}>
                  Escolha um foco. Você pode trocar quando quiser.
                </p>
                <div className="ph-focus-grid">
                  {[
                    { id: 'excel', label: 'Excel', color: '#217346' },
                    { id: 'sql', label: 'SQL', color: '#2F5D9E' },
                    { id: 'python', label: 'Python', color: '#7A5A12' },
                    { id: 'ingles', label: 'Inglês', color: '#8A3B78' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="ph-trail"
                      onClick={() => onFocusTrack(item.id)}
                    >
                      <span className="ph-ico" style={{ background: item.color }}>
                        {item.label.slice(0, 2)}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Comentário da Rubi */}
            <div className="ph-rubi" role="status" aria-live="polite">
              <RubiFace variant={variant} size={36} phase={headerInfo.phase} />
              <p>{goalState.rubiComment}</p>
            </div>
          </div>

          {/* Coluna secundária (abaixo da dobra no celular, direita no desktop) */}
          <div className="ph-col">
            {activeTrack && (
              <div className="ph-card" style={{ padding: 8 }}>
                <HomeSceneSvg kind={activeTrack.scene} phase={headerInfo.phase} variant={variant} height={152} />
              </div>
            )}

            {/* Revisão rápida opcional */}
            {!isNewLearner &&
              (reviewDismissed ? (
                <div className="ph-t-s ph-row">
                  <span>Revisão dispensada por hoje.</span>
                  <button type="button" className="ph-link" onClick={() => setReviewDismissed(false)}>
                    Mostrar de novo
                  </button>
                </div>
              ) : (
                <section className="ph-card" aria-label="Revisão rápida">
                  <div className="ph-row">
                    <span className="ph-pill">Revisão rápida · 2 min</span>
                    <span className="ph-sp" />
                    <button
                      type="button"
                      className="ph-link"
                      aria-label="Dispensar revisão"
                      onClick={() => setReviewDismissed(true)}
                    >
                      Dispensar
                    </button>
                  </div>
                  <h3 className="ph-h3" style={{ marginTop: 6 }}>
                    Quando usar o $ numa fórmula?
                  </h3>
                  <button
                    type="button"
                    className={`ph-opt ${reviewAns ? 'is-ok' : ''}`}
                    aria-disabled={!!reviewAns}
                    onClick={() => !reviewAns && setReviewAns('a')}
                  >
                    Para travar a referência quando a fórmula é copiada
                  </button>
                  <button
                    type="button"
                    className={`ph-opt ${reviewAns === 'b' ? 'is-no' : ''}`}
                    aria-disabled={!!reviewAns}
                    onClick={() => !reviewAns && setReviewAns('b')}
                  >
                    Para mostrar o resultado em reais
                  </button>
                  {reviewAns && (
                    <p style={{ margin: '10px 0 0', fontSize: 14 }} role="status">
                      <strong>{reviewAns === 'a' ? 'Isso.' : 'Quase.'}</strong> Em <strong>=B2*$E$1</strong>, ao
                      copiar para baixo, B2 vira B3, B4…, mas $E$1 continua fixo.
                    </p>
                  )}
                  <p className="ph-t-s" style={{ margin: '8px 0 0' }}>
                    Opcional. A aula continua disponível.
                  </p>
                </section>
              ))}

            {/* Minhas trilhas */}
            <section aria-label="Minhas trilhas">
              <h2 className="ph-h3" style={{ marginBottom: 8 }}>
                {isNewLearner ? 'Explorar' : 'Minhas trilhas'}
              </h2>
              {isNewLearner ? (
                <p className="ph-t-s" style={{ margin: 0 }}>
                  Excel, SQL, Python e Inglês estão abertos para você começar.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {summary.tracks.map((tr) => (
                    <button
                      key={tr.id}
                      type="button"
                      className="ph-trail"
                      aria-pressed={activeTrack?.id === tr.id}
                      onClick={() => onFocusTrack(tr.id)}
                    >
                      <span className="ph-ico" style={{ background: tr.color }}>
                        {tr.title.slice(0, 2)}
                      </span>
                      <span style={{ flex: 1 }}>
                        <strong>{tr.title}</strong>
                        <br />
                        <span className="ph-t-s">
                          {tr.done} de {tr.total} fases
                        </span>
                      </span>
                      <span className="ph-t-s">{activeTrack?.id === tr.id ? 'Em foco' : 'Focar'}</span>
                    </button>
                  ))}
                  <p className="ph-t-s" style={{ margin: '4px 0 0' }}>
                    Meta (minutos), ofensiva (dias seguidos) e trilhas (fases) medem coisas diferentes.
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Navegação inferior discreta */}
      <nav className="ph-nav" aria-label="Navegação principal">
        {([
          ['inicio', 'Início'],
          ['explorar', 'Explorar'],
          ['praticar', 'Praticar'],
          ['perfil', 'Perfil'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-current={tab === key ? 'page' : undefined}
            onClick={() => handleTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Sheet de Ofensiva */}
      {sheet === 'streak' && (
        <div className="ph-ov" role="dialog" aria-modal="true" aria-labelledby="ph-sh-streak" onClick={() => setSheet(null)}>
          <div className="ph-sheet" onClick={(e) => e.stopPropagation()}>
            <h2 className="ph-h2" id="ph-sh-streak">
              {streakDays > 0 ? `${streakDays} dias seguidos` : 'Sua ofensiva'}
            </h2>
            <p className="ph-t-s" style={{ margin: '2px 0 0' }}>
              Semana de estudo
            </p>
            <div className="ph-week" role="list" aria-label="Últimos 7 dias">
              {weekDays.map((d, i) => (
                <div
                  key={i}
                  className="ph-day"
                  role="listitem"
                  aria-label={`${d.today ? 'Hoje ' : ''}dia ${d.day}${d.active ? ', estudou' : ''}`}
                >
                  <span>{d.label}</span>
                  <span className={`ph-dot ${d.active ? 'is-on' : ''} ${d.today ? 'is-today' : ''}`}>
                    {d.active ? '✓' : d.day}
                  </span>
                </div>
              ))}
            </div>
            <p style={{ margin: '14px 0 0', fontSize: 14 }}>
              {streakDays > 0
                ? 'Hoje já contou. Estudar de novo hoje soma minutos à meta, não outro dia à ofensiva.'
                : 'Estude qualquer tempo hoje para marcar o primeiro dia.'}
            </p>
            <p className="ph-t-s" style={{ margin: '6px 0 14px' }}>
              Um dia sem estudo apenas recomeça a contagem. Nada é perdido nas trilhas.
            </p>
            <button type="button" className="ph-ghost" style={{ width: '100%' }} onClick={() => setSheet(null)}>
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* Sheet de Meta Diária (10 / 15 / 20 min) */}
      {sheet === 'goal' && (
        <div className="ph-ov" role="dialog" aria-modal="true" aria-labelledby="ph-sh-goal" onClick={() => setSheet(null)}>
          <div className="ph-sheet" onClick={(e) => e.stopPropagation()}>
            <h2 className="ph-h2" id="ph-sh-goal">
              Meta de hoje
            </h2>
            <p className="ph-t-s" style={{ margin: '4px 0 0' }}>
              Quanto tempo por dia cabe na sua rotina?
            </p>
            <div className="ph-seg3" role="group" aria-label="Meta diária em minutos">
              {GOAL_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={goalMin === m}
                  onClick={() => onChangeGoal(m)}
                >
                  {m} min
                </button>
              ))}
            </div>
            <p className="ph-t-s" style={{ margin: '12px 0 14px' }}>
              {goalState.habitNote}
            </p>
            <button type="button" className="ph-primary" onClick={() => setSheet(null)}>
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
