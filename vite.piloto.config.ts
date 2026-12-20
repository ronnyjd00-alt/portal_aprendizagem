import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist-piloto-h3a',
    emptyOutDir: true,
    rollupOptions: {
      input: 'piloto-h3a-preview.html',
    },
  },
});
