import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Относительные пути: сборка работает из любой подпапки (GitHub Pages)
  base: './',
  plugins: [react(), tailwindcss()],
})
