import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { captureCampaign, track, analyticsConfigured, analyticsConsent, setAnalyticsConsent } from './shared/analytics';
import './launch.css';

export default function Launch() {
  const [consent,setConsent] = useState(analyticsConsent);
  const recorded = useRef(false);
  useEffect(() => {if(!recorded.current){recorded.current=true;captureCampaign();track('landing_view');}}, []);
  return <main className="launch-page">
    <header className="launch-header">
      <Link className="launch-brand" to="/experimentar"><img src="/mascot/rubi/avatar-512.webp" alt="" />Trilha do Saber</Link>
      <Link to="/aprender">Ver todas as trilhas</Link>
    </header>
    <section className="launch-hero">
      <div className="launch-copy">
        <span className="launch-tag">6 trilhas • Acesso antecipado</span>
        <h1>Aprenda SQL resolvendo desafios.</h1>
        <p>Explore mundos, consulte dados reais no navegador e descubra por que uma resposta funciona. Comece com uma missão de poucos minutos.</p>
        <Link className="launch-primary" to="/desafio" onClick={() => track('landing_start',{destination:'demo'})}>Jogar missão gratuita <span aria-hidden="true">→</span></Link>
        <small>Sem cadastro para experimentar. Nesta etapa, o progresso fica neste aparelho.</small>
      </div>
      <div className="launch-visual">
        <img src="/mascot/rubi/happy-512.webp" alt="Rubi, a raposa que guia as missões" />
        <div className="launch-case">
          <strong>Quem desapareceu do relatório?</strong>
          <div className="launch-rows"><span>Ana</span><span>2 pedidos</span><span>Bia</span><span>Sem pedido</span><span>Caio</span><span>1 pedido</span></div>
          <code>INNER JOIN ou LEFT JOIN?</code>
        </div>
      </div>
    </section>
    <section className="launch-section">
      <h2>O que você já pode explorar</h2>
      <div className="launch-grid">
        <article><h3>Trilha de SQL</h3><p>21 fases em dois mundos, do SELECT a junções, agregações e consultas mais avançadas.</p><Link to="/trilha/sql/mapa" onClick={()=>track('landing_start',{destination:'sql'})}>Explorar trilha 3D →</Link></article>
        <article><h3>Excel na prática</h3><p>16 missões em três mundos com fórmulas, referências e o novo mapa Distrito das Planilhas.</p><Link to="/trilha/excel/mapa" onClick={()=>track('landing_start',{destination:'excel'})}>Explorar mundo Excel →</Link></article>
        <article><h3>Laboratório prático</h3><p>15 desafios em três cenários. Escreva consultas e confira o resultado em bases diferentes.</p><Link to="/laboratorio" onClick={()=>track('landing_start',{destination:'lab'})}>Abrir laboratório →</Link></article>
        <article><h3>Mapas interativos</h3><p>Visite ilhas nas nuvens, florestas, observatório e o distrito de Excel — com Lista 2D sem 3D.</p><Link to="/laboratorio/mapa" onClick={()=>track('landing_start',{destination:'map'})}>Conhecer os mapas →</Link></article>
      </div>
    </section>
    <section className="launch-footer">
      <p>Explore também Python e Power BI em simuladores, inglês e espanhol. <Link to="/aprender">Escolher uma trilha →</Link></p>
      {analyticsConfigured() && <div className="launch-consent">
        <p>Você pode autorizar métricas de uso para ajudar a melhorar os desafios. A escolha é opcional.</p>
        <button onClick={()=>{setAnalyticsConsent(!consent);setConsent(!consent)}}>{consent?'Desativar métricas':'Autorizar métricas'}</button>
      </div>}
      <Link to="/privacidade">Privacidade</Link> · <Link to="/inicio">Entrar no portal</Link>
    </section>
  </main>;
}
