import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base '/' porque o site usa rotas de verdade (/inicio, /trilha/sql). O Cloudflare Pages serve index.html em todas (public/_redirects).
export default defineConfig({
  base: process.env.GITHUB_WORKFLOW === 'Publicar no GitHub Pages' ? '/portal_aprendizagem/' : '/',
  plugins: [react(), {
    name: 'portal-public-assets',
    enforce: 'pre',
    transform(code, id) {
      if (!id.includes('/src/') || !/\.tsx?$/.test(id) || this.environment.config.base === '/') return;
      return code.replace(/(["'`])\/(models|mascot)\//g, '$1' + this.environment.config.base + '$2/');
    },
  }],
});
