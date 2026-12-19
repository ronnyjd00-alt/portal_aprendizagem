import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, BrowserRouter } from 'react-router-dom';
import './shared/theme/tokens.css';
import './shared/i18n';
import App from './App';
import { captureCampaign } from './shared/analytics';
const Router = import.meta.env.BASE_URL === '/' ? BrowserRouter : HashRouter;
captureCampaign();
import { Boot } from './shared/Boot';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <Boot>
        <App />
      </Boot>
    </Router>
  </StrictMode>,
);
