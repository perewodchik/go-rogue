import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  root: import.meta.dirname,
  publicDir: '../web/public',
  base: './',
  plugins: [react()],
  server: { port: 5190 },
  build: { outDir: 'dist', emptyOutDir: true },
})
