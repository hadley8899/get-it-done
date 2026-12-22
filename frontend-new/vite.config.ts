import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Host ports are shared with docker-compose via the repo-root .env.
  const rootEnv = loadEnv(mode, path.resolve(import.meta.dirname, '..'), '')
  const frontendEnv = loadEnv(mode, import.meta.dirname, 'VITE_')

  if (!frontendEnv.VITE_API_URL && rootEnv.BACKEND_PORT) {
    process.env.VITE_API_URL = `http://localhost:${rootEnv.BACKEND_PORT}`
  }

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: Number(rootEnv.FRONTEND_PORT || 5173),
      // Fail loudly instead of drifting to another port that FRONTEND_URL doesn't know about.
      strictPort: true,
    },
  }
})
