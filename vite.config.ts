import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base '/' porque o site usa rotas de verdade (/inicio, /trilha/sql). O Cloudflare Pages serve index.html em todas (public/_redirects).
export default defineConfig({
  base: '/',
  plugins: [react()],
});
