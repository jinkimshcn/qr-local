import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { GUIDES } from './src/guides-data';

const root = dirname(fileURLToPath(import.meta.url));

const guideInputs = Object.fromEntries(
  GUIDES.map((guide) => [guide.slug, resolve(root, 'guides', `${guide.slug}.html`)])
);

export default defineConfig({
  base: '/qr-local/',
  root: '.',
  publicDir: 'public',
  appType: 'mpa',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        ...guideInputs
      }
    }
  },
  server: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true
  }
});
