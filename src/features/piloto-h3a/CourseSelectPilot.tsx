import { useState } from 'react';
import {
  COURSE_MAP,
  COURSE_OPTIONS,
  type CourseKey,
  type SelectVisualVariant,
} from './data';
import { CourseIcon, CourseThumb, RubiFace } from './H3aArt';
import './piloto-h3a.css';

export interface CourseSelectPilotProps {
  variant: SelectVisualVariant;
  theme: 'light' | 'dark';
  onConfirm?: (course: CourseKey) => void;
}

type DemoState = Partial<Record<CourseKey, string | boolean>>;

function CourseSample({
  course,
  demoState,
  onRun,
  onReset,
}: {
  course: CourseKey;
  demoState: DemoState;
  onRun: (val: string | boolean) => void;
  onReset: () => void;
}) {
  const val = demoState[course];
  const reset = val ? (
    <button type="button" className="ph-link" onClick={onReset}>
      Fazer de novo
    </button>
  ) : null;

  if (course === 'excel') {
    const rows: [string, number][] = [
      ['Centro', 1200],
      ['Norte', 860],
      ['Sul', 1540],
    ];
    return (
      <div className="ph-demo">
        <p style={{ margin: '0 0 6px', fontSize: 14 }}>
          <strong>Experimente:</strong> toque na coluna Vendas para ver o total.
        </p>
        <table className="ph-tb">
          <thead>
            <tr>
              <th>Loja</th>
              <th>
                <button type="button" aria-pressed={!!val} onClick={() => onRun(true)}>
                  Vendas (R$)
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([loja, v]) => (
              <tr key={loja}>
                <td>{loja}</td>
                <td className={val ? 'ph-hi' : ''}>{v.toLocaleString('pt-BR')}</td>
              </tr>
            ))}
            {val && (
              <tr>
                <td>
                  <strong>Total</strong>
                </td>
                <td className="ph-hi">
                  <strong>3.600</strong>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {val && <div className="ph-code">=SOMA(B2:B4)</div>}
        {reset}
      </div>
    );
  }

  if (course === 'sql') {
    const people = ['Ana', 'Bruno', 'Carla', 'Davi'];
    const missing = new Set(['Bruno', 'Davi']);
    return (
      <div className="ph-demo">
        <p style={{ margin: '0 0 6px', fontSize: 14 }}>
          <strong>Experimente:</strong> pergunte à base quem nunca fez pedido.
        </p>
        <div className="ph-row" style={{ flexWrap: 'wrap', gap: 6 }}>
          {people.map((name) => (
            <span
              key={name}
              className="ph-pill"
              style={
                val && missing.has(name)
                  ? { background: 'var(--ph-soft)', color: 'var(--ph-acc)', fontWeight: 700 }
                  : undefined
              }
            >
              {name}
              {val ? (missing.has(name) ? ' · sem pedido' : ' · comprou') : ''}
            </span>
          ))}
        </div>
        {val ? (
          <div className="ph-code">
            {'SELECT nome FROM clientes\nWHERE id NOT IN (SELECT cliente_id FROM pedidos);'}
          </div>
        ) : (
          <button type="button" className="ph-ghost" style={{ marginTop: 10 }} onClick={() => onRun(true)}>
            Quem ficou sem pedido?
          </button>
        )}
        {reset}
      </div>
    );
  }

  if (course === 'python') {
    const files = ['foto 1.jpg', 'IMG_2231.jpg', 'nota final.jpg'];
    return (
      <div className="ph-demo">
        <p style={{ margin: '0 0 6px', fontSize: 14 }}>
          <strong>Experimente:</strong> rode o trecho e veja os arquivos.
        </p>
        <div className="ph-code">
          {'for i, arquivo in enumerate(arquivos, 1):\n    renomear(arquivo, f"pedido_{i:03}.jpg")'}
        </div>
        <ul style={{ margin: '8px 0', paddingLeft: 18, fontSize: 14 }}>
          {files.map((f, i) => (
            <li key={f}>
              {val ? (
                <>
                  <s className="ph-t-s">{f}</s> → <strong>pedido_00{i + 1}.jpg</strong>
                </>
              ) : (
                f
              )}
            </li>
          ))}
        </ul>
        {!val && (
          <button type="button" className="ph-ghost" onClick={() => onRun(true)}>
            ▶ Rodar
          </button>
        )}
        {reset}
      </div>
    );
  }

  const options: [string, string, boolean][] = [
    ['a', 'It’s on your left, next to the café.', true],
    ['b', 'I am the platform two.', false],
  ];
  return (
    <div className="ph-demo">
      <p style={{ margin: '0 0 6px', fontSize: 14 }}>
        <strong>Experimente:</strong> um turista pergunta <em>“Excuse me, where is platform 2?”</em> Escolha a resposta.
      </p>
      {options.map(([key, text, ok]) => (
        <button
          key={key}
          type="button"
          className={`ph-opt ${val ? (ok ? 'is-ok' : val === key ? 'is-no' : '') : ''}`}
          onClick={() => onRun(key)}
        >
          {text}
        </button>
      ))}
      {val && (
        <p style={{ margin: '8px 0 0', fontSize: 14 }} role="status">
          {val === 'a' ? (
            <>
              <strong>Isso.</strong> “On your left” significa “à sua esquerda”.
            </>
          ) : (
            <>
              <strong>Quase.</strong> A segunda frase diz “eu sou a plataforma”. Tente a outra.
            </>
          )}
        </p>
      )}
      {reset}
    </div>
  );
}

/**
 * Piloto isolado comparando C2A puro e a composição candidata C2A (galeria ilustrada) + C5B (barra inferior compacta).
 * Sem curso pré-selecionado. A limitação de ambiente é exibida uma única vez.
 */
export function CourseSelectPilot({ variant, theme, onConfirm }: CourseSelectPilotProps) {
  const [selected, setSelected] = useState<CourseKey | null>(null);
  const [confirmed, setConfirmed] = useState<CourseKey | null>(null);
  const [errorAlert, setErrorAlert] = useState(false);
  const [demoState, setDemoState] = useState<DemoState>({});
  const [lessonPreview, setLessonPreview] = useState(false);

  const pickCourse = (key: CourseKey) => {
    setSelected(key);
    setErrorAlert(false);
  };

  const clearSelection = () => {
    setSelected(null);
    setErrorAlert(false);
  };

  const tryConfirm = () => {
    if (!selected) {
      setErrorAlert(true);
      return;
    }
    setConfirmed(selected);
    setLessonPreview(false);
    onConfirm?.(selected);
  };

  const spec = selected ? COURSE_MAP[selected] : null;

  // Tela de confirmação (comum às duas variantes)
  if (confirmed) {
    const chosen = COURSE_MAP[confirmed];
    if (lessonPreview) {
      return (
        <div className="ph-root" data-theme={theme} data-screen="select">
          <div className="ph-scr">
            <button type="button" className="ph-ghost" onClick={() => setLessonPreview(false)}>
              ← Voltar
            </button>
            <div style={{ marginTop: 12 }}>
              <span className="ph-pill">Prévia local</span>
              <h1 className="ph-h1" style={{ marginTop: 8 }}>
                {chosen.name} · Aula 1
              </h1>
              <p>{chosen.example}</p>
              <CourseSample
                course={confirmed}
                demoState={demoState}
                onRun={(v) => setDemoState((d) => ({ ...d, [confirmed]: v }))}
                onReset={() => setDemoState((d) => ({ ...d, [confirmed]: undefined }))}
              />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="ph-root" data-theme={theme} data-screen="select">
        <div className="ph-scr" style={{ maxWidth: 560 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <RubiFace variant="h3a-rubi" size={56} phase="manha" />
            <span className="ph-pill" style={{ alignSelf: 'flex-start' }}>
              Foco escolhido
            </span>
            <h1 className="ph-h1">Pronto, você começa com {chosen.name}.</h1>
            <p className="ph-t-s" style={{ margin: 0, fontSize: 15 }}>
              {chosen.verb}. {chosen.practice}.
            </p>
            {chosen.envNote && <p className="ph-note">{chosen.envNote}</p>}
            <div className="ph-rubi">
              <RubiFace variant="h3a-rubi" size={34} phase="manha" />
              <p>Nos vemos na primeira aula. Leva poucos minutos.</p>
            </div>
            <button type="button" className="ph-primary" onClick={() => setLessonPreview(true)}>
              Ir para a primeira aula
            </button>
            <button type="button" className="ph-ghost" onClick={() => setConfirmed(null)}>
              Trocar foco
            </button>
            <div className="ph-card">
              <div className="ph-t-s" style={{ marginBottom: 6 }}>
                Também disponíveis em Explorar
              </div>
              <div className="ph-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                {COURSE_OPTIONS.filter((c) => c.key !== confirmed).map((c) => (
                  <span key={c.key} className="ph-pill">
                    {c.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ph-root" data-theme={theme} data-screen="select">
      <div className="ph-scr">
        <header style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
          <div className="ph-rubi">
            <RubiFace variant="h3a-rubi" size={36} phase="manha" />
            <p>Cada curso acontece num lugar diferente. Nenhum vem pré-marcado.</p>
          </div>
          <h1 className="ph-h1">Escolha seu primeiro lugar</h1>
        </header>

        <div className="ph-sel-cols">
          {/* Galeria ilustrada 2x2 (C2A) */}
          <div className="ph-g2" role="group" aria-label="Cursos disponíveis">
            {COURSE_OPTIONS.map((c) => (
              <button
                key={c.key}
                type="button"
                className="ph-thumb"
                aria-pressed={selected === c.key}
                onClick={() => pickCourse(c.key)}
              >
                <CourseThumb course={c.key} />
                <strong>
                  {c.universe} · {c.name}
                </strong>
                <span className="ph-t-s">{c.verb}</span>
              </button>
            ))}
          </div>

          {/* Detalhe + amostra interativa */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {spec ? (
              <div className="ph-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="ph-row">
                  <CourseIcon course={spec.key} />
                  <div>
                    <div className="ph-h3">{spec.name}</div>
                    <div className="ph-t-s">{spec.verb}</div>
                  </div>
                </div>
                <p style={{ margin: 0 }}>{spec.example}</p>
                <CourseSample
                  course={spec.key}
                  demoState={demoState}
                  onRun={(v) => setDemoState((d) => ({ ...d, [spec.key]: v }))}
                  onReset={() => setDemoState((d) => ({ ...d, [spec.key]: undefined }))}
                />
                {/* Na variante C2A pura, a nota de ambiente fica aqui (uma única vez) */}
                {variant === 'c2a' && spec.envNote && <p className="ph-note">{spec.envNote}</p>}
              </div>
            ) : (
              <p className="ph-t-s" style={{ margin: 0 }}>
                Toque num lugar para ver o que se faz lá e testar uma amostra real.
              </p>
            )}

            {/* Na variante C2A pura, a confirmação fica no fluxo normal da coluna */}
            {variant === 'c2a' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {errorAlert && !selected && (
                  <p className="ph-err" role="alert">
                    Escolha uma das opções para continuar.
                  </p>
                )}
                <button
                  type="button"
                  className="ph-primary"
                  aria-disabled={!selected}
                  onClick={tryConfirm}
                >
                  {spec ? `Começar com ${spec.name}` : 'Escolha um curso'}
                </button>
                <p className="ph-t-s" style={{ margin: 0, textAlign: 'center' }}>
                  Os outros cursos continuam abertos em Explorar. Você pode trocar depois.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Espaçador para a barra inferior fixa nunca encobrir a amostra no celular */}
        {variant === 'c2a-c5b' && <div className="ph-dock-spacer" aria-hidden="true" />}
      </div>

      {/* Barra inferior compacta (C5B) — apenas na composição candidata C2A+C5B */}
      {variant === 'c2a-c5b' && (
        <section className="ph-dock" aria-label="Resumo da escolha">
          {spec ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 }}>
              <div className="ph-row">
                <CourseIcon course={spec.key} />
                <div style={{ flex: 1 }}>
                  <strong>{spec.name}</strong>
                  <div className="ph-t-s">{spec.practice}.</div>
                </div>
                <button type="button" className="ph-link" onClick={clearSelection}>
                  Limpar
                </button>
              </div>
              {/* Nota de ambiente exibida uma única vez, na barra inferior */}
              {spec.envNote && <p className="ph-note">{spec.envNote}</p>}
            </div>
          ) : (
            <p className="ph-t-s" style={{ margin: '0 0 8px' }}>
              Nenhum curso escolhido ainda.
            </p>
          )}
          {errorAlert && !selected && (
            <p className="ph-err" role="alert" style={{ marginBottom: 6 }}>
              Escolha uma das opções para continuar.
            </p>
          )}
          <button
            type="button"
            className="ph-primary"
            aria-disabled={!selected}
            onClick={tryConfirm}
          >
            {spec ? `Começar com ${spec.name}` : 'Escolha um curso'}
          </button>
        </section>
      )}
    </div>
  );
}
