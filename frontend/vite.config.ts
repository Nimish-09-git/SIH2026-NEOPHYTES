import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

/**
 * Server-side Vite plugin to handle /api/assistant/chat securely.
 * The Anthropic API key is kept strictly server-side in Node.js and never exposed to the browser bundle.
 */
// The frontend talks to the FastAPI backend through Vite during local development.
// Keeping /api on the same origin avoids CORS issues in the browser.
// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
