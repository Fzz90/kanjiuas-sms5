import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';

export default defineConfig({
  base: process.env.PAGES_BASE_PATH || '/',
  plugins: [
    react(),
    legacy({
      targets: ['chrome >= 58', 'safari >= 11', 'ios_saf >= 11', 'firefox >= 60', 'edge >= 79'],
      modernPolyfills: true,
    }),
  ],
  server: { watch: { ignored: ['**/.gstack/**'] } },
  build: {
    cssTarget: ['chrome64', 'safari12'],
  },
});
