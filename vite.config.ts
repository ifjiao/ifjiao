import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages 網址是 /ifjiao/ 子路徑；換成自己的網域或 Vercel 時把 VITE_BASE 設成 /
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
})
