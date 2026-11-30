import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run dev` / `npm run preview` pass /api to the Guardian backend (`guardian serve`),
// so the dashboard can use it without CORS settings. Point elsewhere with GUARDIAN_URL.
const backend = process.env.GUARDIAN_URL || 'http://127.0.0.1:8000';
const proxy = { '/api': { target: backend, changeOrigin: true } };

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { proxy },
  preview: { proxy },
});
