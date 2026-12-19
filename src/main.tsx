import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './shared/theme/tokens.css';
import './shared/i18n';
import App from './App';
import { captureCampaign } from './shared/analytics';
captureCampaign();
import { Boot } from './shared/Boot';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Boot>
        <App />
      </Boot>
    </BrowserRouter>
  </StrictMode>,
);
