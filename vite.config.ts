import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves this project at https://<user>.github.io/pl-b1/
// so the base path must match the repo name.
export default defineConfig({
  base: '/pl-b1/',
  plugins: [react()],
})
