import { defineConfig, loadEnv } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// Dev: /api is proxied so the browser never calls another origin.
//   API_PROXY=https://data-api.fall3n.workers.dev  (default — live data)
//   API_PROXY=http://localhost:8787                (local `npm run dev:api`)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.API_PROXY || 'https://data-api.fall3n.workers.dev'
  return {
    plugins: [svelte()],
    server: {
      host: true,
      port: 5173,
      allowedHosts: true,
      proxy: { '/api': { target, changeOrigin: true, secure: true } },
    },
    preview: { host: true, port: 4173 },
    build: {
      target: 'es2022',
      cssCodeSplit: true,
      // clerk-js (~1.5 MB, 570 KB gzip) is import()-ed after first paint and
      // never preloaded; it is the only chunk above the default 500 KB.
      chunkSizeWarningLimit: 1600,
      rollupOptions: {
        output: {
          // Long-lived vendor chunks: app deploys don't bust map/auth caches.
          manualChunks(id: string) {
            if (id.includes('node_modules/leaflet')) return 'leaflet'
            if (id.includes('node_modules/@clerk')) return 'clerk'
          },
        },
      },
    },
    test: { include: ['test/**/*.test.ts'], environment: 'node' },
  }
})
