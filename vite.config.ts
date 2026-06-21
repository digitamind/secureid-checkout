import { defineConfig } from 'vitest/config'
import { loadEnv, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function parseAllowedHosts(raw: string | undefined): string[] | true {
  const trimmed = raw?.trim()
  if (!trimmed) return ['.ngrok-free.dev', '.ngrok.io']
  if (trimmed === 'all' || trimmed === 'true') return true
  return trimmed.split(',').map((h) => h.trim()).filter(Boolean)
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')

  return {
    plugins: [react(), tailwindcss()] as PluginOption[],
    server: {
      allowedHosts: parseAllowedHosts(env.DEV_ALLOWED_HOSTS),
      proxy: {
        '/api': {
          target: env.DEV_API_PROXY_TARGET ?? 'http://localhost:16767',
          changeOrigin: true,
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
    },
  }
})
