import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxy API calls to the FastAPI server during development. The backend also
// enables CORS, so a direct base URL works too. Override with VITE_PROXY_TARGET.
const target = process.env.VITE_PROXY_TARGET || 'http://localhost:8000';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/student-assignment-tracker/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target, changeOrigin: true },
      '/health': { target, changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          forms: ['react-hook-form', '@hookform/resolvers', 'zod'],
        },
      },
    },
  },
}));