import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite' // 👈 引入这行

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // 👈 添加到这里
  ],
})