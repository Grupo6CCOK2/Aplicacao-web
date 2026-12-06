import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const proxy = { '/api': { target: 'http://localhost:8080', changeOrigin: true, headers: { Origin: 'http://localhost:5173' }, rewrite: path => path.replace(/^\/api/, '') } }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
})
