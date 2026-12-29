import { defineConfig } from 'vite';
import { fill } from './src/render.js';

export default defineConfig({
  plugins: [{ name: 'fill-content', transformIndexHtml: { order: 'pre', handler: (html) => fill(html) } }],
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
});
