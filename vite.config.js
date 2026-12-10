import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  root: 'client',
  plugins: [react(), tailwindcss()],
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 900 },
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } },
  test: {
    root: '.',
    include: ['server/tests/**/*.test.js', 'client/src/**/*.test.jsx'],
    environment: 'node',
    setupFiles: ['client/src/test-setup.js'],
    coverage: { include: ['server/**/*.js', 'client/src/**/*.{js,jsx}'], exclude: ['**/*.test.*', 'server/seed-cli.js'] },
  },
});
