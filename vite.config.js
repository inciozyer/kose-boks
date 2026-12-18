import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// "npm run build"        -> normal PWA çıktısı (dist/)
// "npm run build:single" -> tek dosyalık HTML (dist-single/), önizleme için
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [react(), viteSingleFile()] : [react()],
}))
