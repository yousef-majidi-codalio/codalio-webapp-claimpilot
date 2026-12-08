/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The browser talks to one public Vite origin. Every API call goes through the
// same-origin `/api` proxy below, whose target is the Rails port the host
// assigns via API_PORT (API_PORT_START is the base of the assigned range).
// No port is hardcoded.
// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const apiPort = env.API_PORT ?? env.API_PORT_START ?? ''
  const apiTarget = apiPort ? `http://127.0.0.1:${apiPort}` : 'http://127.0.0.1'

  return {
    plugins: [react(), tailwindcss()],
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      globals: true,
    },
    server: {
      allowedHosts: ['.prod-runtime.all-hands.dev'],
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          // Rails' host authorization reads X-Forwarded-Host when the request
          // arrives through a proxy, and the preview hostname is not in Rails'
          // allowlist. Strip it so the request reaches Rails as a local one.
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.removeHeader('x-forwarded-host')
              proxyReq.removeHeader('x-forwarded-proto')
            })
          },
        },
      },
    },
  }
})
