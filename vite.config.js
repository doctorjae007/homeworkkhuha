import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base: './' ทำให้ไฟล์ build ไปวางที่ไหนก็ได้ (GitHub Pages, Netlify, Firebase ฯลฯ)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
