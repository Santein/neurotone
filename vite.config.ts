import { defineConfig } from 'vite';

// `base` must match the GitHub Pages sub-path (https://<user>.github.io/neurotone/).
// Override with NEUROTONE_BASE=/ when deploying to a root domain.
export default defineConfig({
  base: process.env.NEUROTONE_BASE ?? '/neurotone/',
  build: {
    target: 'es2020',
    assetsInlineLimit: 4096,
    chunkSizeWarningLimit: 900,
  },
  server: { port: 5173, host: true },
});
