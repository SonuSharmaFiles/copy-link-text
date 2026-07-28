import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { crx } from '@crxjs/vite-plugin';
import manifest from './manifest.config';
import pkg from './package.json';

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  plugins: [react(), crx({ manifest })],
  worker: {
    format: 'es',
  },
  build: {
    target: 'esnext',
    modulePreload: false,
    reportCompressedSize: false,
    rollupOptions: {
      // CRXJS discovers the popup and options page from the manifest. The
      // full-page "Library" dashboard (opened via chrome.tabs.create) and the
      // offscreen clipboard helper (opened via chrome.offscreen) aren't in the
      // manifest, so they're registered as extra HTML entry points here.
      input: {
        library: 'src/library/index.html',
        offscreen: 'src/background/offscreen.html',
      },
      output: {
        chunkFileNames: 'assets/chunk-[hash].js',
      },
    },
  },
  server: {
    port: 5179,
    strictPort: true,
    hmr: {
      port: 5179,
    },
  },
});
