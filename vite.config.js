import { defineConfig } from 'vite';

// base: './' sorgt für relative Pfade – nötig für GitHub Pages (Unterordner).
export default defineConfig({
  base: './',
  server: { host: true, port: 5173 },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
});
