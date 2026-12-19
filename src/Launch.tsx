import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { captureCampaign, track, analyticsConfigured, analyticsConsent, setAnalyticsConsent } from './shared/analytics';
import './launch.css';

type PreviewJoin = 'INNER JOIN' | 'LEFT JOIN';

const PREVIEW_TRACKS = [
  { id: 'sql', title: 'SQL', world: 'Cidade dos Dados', tag: 'Banco real no navegador', desc: 'Consultas SELECT, filtros, junções e agregações em desafios progressivos.', to: '/mundo/sql' },
  { id: 'excel', title: 'Excel', world: 'Distrito das Planilhas', tag: 'Fórmulas reais', desc: 'SOMA, MÉDIA, SE e referências absolutas em uma planilha interativa.', to: '/mundo/excel' },
  { id: 'python', title: 'Python', world: 'Laboratório Verde-Água', tag: 'Simulação no navegador', desc: 'Previsão de saída e lógica de programação sem instalar nada.', to: '/mundo/python' },
  { id: 'powerbi', title: 'Power BI', world: 'Centro de Análise', tag: 'Simulação no navegador', desc: 'Leitura de painéis, indicadores e tomada de decisão com dados.', to: '/mundo/powerbi' },
  { id: 'english', title: 'Inglês', world: 'Praça da Conversa', tag: 'Diálogos práticos', desc: 'Situações de trabalho e cotidiano com contexto real.', to: '/mundo/english' },
  { id: 'spanish', title: 'Espanhol', world: 'Paseo del Café', tag: 'Diálogos práticos', desc: 'Vocabulário e conversas em espanhol neutro para viagem e escritório.', to: '/mundo/spanish' },
] as const;

const CAFE_ROWS: { name: string; order: string | null }[] = [
  { name: 'Ana', order: '#101' },
  { name: 'Ana', order: '#102' },
  { name: 'Bia', order: null },
  { name: 'Caio', order: '#103' },
];

export default function Launch() {
  const [consent, setConsent] = useState(analyticsConsent);
  const [previewJoin, setPreviewJoin] = useState<PreviewJoin>('LEFT JOIN');
  const recorded = useRef(false);

  useEffect(() => {
    if (!recorded.current) {
      recorded.current = true;
      captureCampaign();
      track('landing_view');
    }
  }, []);

  const visibleRows = previewJoin === 'INNER JOIN'
    ? CAFE_ROWS.filter((r) => r.order !== null)
    : CAFE_ROWS;

  return (
    <main className="launch-page">
      <header className="launch-header">
        <Link className="launch-brand" to="/experimentar">
          <img src="/mascot/rubi/avatar-512.webp" alt="" width={40} height={40} decoding="async" />
          <span>Trilha do Saber</span>
        </Link>
        <div className="launch-header-links">
          <Link to="/aprender">Ver trilhas</Link>
          <Link to="/inicio" className="launch-subtle">Já estudo</Link>
        </div>
      </header>

      <section className="launch-hero">
        <div className="launch-copy">
          <span className="launch-tag">Acesso antecipado · 6 trilhas em mundos próprios</span>
          <h1>Aprenda dados e idiomas jogando desafios reais.</h1>
          <p>
            Resolva missões curtas no navegador, veja o resultado na hora e entenda o porquê de cada resposta com a Rubi.
          </p>
          <div className="launch-cta-row">
            <Link
              className="launch-primary"
              to="/desafio"
              onClick={() => track('landing_start', { destination: 'demo' })}
            >
              Jogar missão gratuita <span aria-hidden="true">→</span>
            </Link>
            <Link
              className="launch-secondary"
              to="/aprender"
              onClick={() => track('landing_start', { destination: 'catalog' })}
            >
              Explorar catálogo
            </Link>
          </div>
          <small>Sem cadastro para experimentar. Progresso salvo localmente neste aparelho.</small>
        </div>

        <div className="launch-visual" aria-label="Prévia interativa de junção SQL">
          <div className="launch-rubi-row">
            <img
              src="/mascot/rubi/avatar-512.webp"
              alt="Rubi, guia das missões"
              width={48}
              height={48}
              decoding="async"
            />
            <p>
              <strong>Prévia rápida (sem contar ponto):</strong> troque o JOIN e veja o que acontece com <b>Bia</b>.
            </p>
          </div>

          <div className="launch-case">
            <div className="launch-toggle" role="group" aria-label="Testar tipo de junção na prévia">
              {(['INNER JOIN', 'LEFT JOIN'] as const).map((join) => (
                <button
                  key={join}
                  type="button"
                  aria-pressed={previewJoin === join}
                  onClick={() => setPreviewJoin(join)}
                >
                  {join}
                </button>
              ))}
            </div>

            <div className="launch-preview-status" role="status" aria-live="polite">
              {previewJoin === 'LEFT JOIN'
                ? 'LEFT JOIN mantém Bia com NULL (sem pedido).'
                : 'INNER JOIN exclui Bia porque ela não tem pedido.'}
            </div>

            <table className="launch-preview-table">
              <thead>
                <tr>
                  <th scope="col">Cliente</th>
                  <th scope="col">Pedido</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((r, i) => (
                  <tr key={`${r.name}-${i}`} className={r.order === null ? 'is-null' : ''}>
                    <td>{r.name}</td>
                    <td>{r.order ?? 'NULL'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="launch-section" aria-labelledby="tracks-heading">
        <div className="launch-section-head">
          <h2 id="tracks-heading">Seis trilhas, cada uma em seu próprio mundo</h2>
          <p>Python e Power BI rodam como simulações no navegador. Os totais exatos e o progresso aparecem no catálogo.</p>
        </div>

        <div className="launch-grid">
          {PREVIEW_TRACKS.map((t) => (
            <article key={t.id} className={`launch-track-card is-${t.id}`}>
              <div className="launch-card-top">
                <span className="launch-card-tag">{t.tag}</span>
              </div>
              <h3>{t.title}</h3>
              <p className="launch-world-name">{t.world}</p>
              <p>{t.desc}</p>
              <Link to={t.to} onClick={() => track('landing_start', { destination: t.id })}>
                Abrir mundo →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="launch-footer">
        <p>
          Quer começar sem pressão? Experimente o desafio gratuito ou navegue pelas trilhas no modo leve (sem 3D).
        </p>
        {analyticsConfigured() && (
          <div className="launch-consent">
            <p>Você pode autorizar métricas de uso para ajudar a melhorar os desafios. A escolha é opcional.</p>
            <button
              type="button"
              onClick={() => {
                setAnalyticsConsent(!consent);
                setConsent(!consent);
              }}
            >
              {consent ? 'Desativar métricas' : 'Autorizar métricas'}
            </button>
          </div>
        )}
        <div className="launch-footer-links">
          <Link to="/privacidade">Privacidade</Link>
          <span aria-hidden="true">·</span>
          <Link to="/trilha/sql/mapa">Mapa SQL 3D</Link>
          <span aria-hidden="true">·</span>
          <Link to="/inicio">Entrar no portal</Link>
        </div>
      </section>
    </main>
  );
}
