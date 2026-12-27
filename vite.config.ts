import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  // In production the Worker (same origin) serves /api/* — the proxy only
  // applies to local full-stack dev: `npm run dev` (5173) + `npm run dev:cf` (8787).
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: { '/api': 'http://localhost:8787' },
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: { '/api': 'http://localhost:8787' },
  },
});
