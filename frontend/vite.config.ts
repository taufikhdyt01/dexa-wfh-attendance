import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const gateway = process.env.VITE_GATEWAY_URL ?? 'http://localhost:3000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': gateway,
      '/uploads': gateway,
    },
  },
})
