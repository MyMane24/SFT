import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backendTarget = process.env.VITE_BACKEND_PROXY_TARGET || 'http://localhost:5080'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      // Proxy /api requests to backend to avoid CORS and SSL issues in development
      '/api': {
        target: backendTarget,
        changeOrigin: true,
        secure: false
      },
      '/hubs': {
        target: backendTarget,
        changeOrigin: true,
        secure: false,
        ws: true
      },
      '/uploads': {
        target: backendTarget,
        changeOrigin: true,
        secure: false
      }
    }
  }
})
