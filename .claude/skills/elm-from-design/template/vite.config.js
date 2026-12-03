import { defineConfig } from 'vite';
import elmPlugin from 'vite-plugin-elm';

// Elm is compiled by vite-plugin-elm (optimized in `vite build`). The Elm debugger is off: the table model holds 10,000 rows.
export default defineConfig({
  plugins: [elmPlugin({ debug: false })],
  build: { chunkSizeWarningLimit: 900 },
});
