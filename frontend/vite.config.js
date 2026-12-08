import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode }) => {
  // Vite only exposes `VITE_`-prefixed variables to client code. Accept the
  // plain `API_BASE_URL` name too (a common deployment variable), then expose
  // it under the canonical `VITE_API_BASE_URL` key the app reads.
  const env = loadEnv(mode, process.cwd(), '');
  const apiBaseUrl =
    process.env.VITE_API_BASE_URL ||
    process.env.API_BASE_URL ||
    env.VITE_API_BASE_URL ||
    env.API_BASE_URL ||
    '';

  // Proxy API calls to the FastAPI server during development. The backend also
  // enables CORS, so a direct base URL works too. Override with VITE_PROXY_TARGET.
  const target = process.env.VITE_PROXY_TARGET || env.VITE_PROXY_TARGET || 'http://localhost:8000';

  return {
    base: command === 'build' ? '/student-assignment-tracker/' : '/',
    plugins: [react()],
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBaseUrl),
    },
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
  };
});
