import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' para funcionar em qualquer hospedagem estática (GitHub Pages, Netlify, Vercel)
export default defineConfig({
  base: './',
  plugins: [react()],
});
