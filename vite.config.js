import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // Use relative paths for Electron compatibility
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/**/__tests__/**', 'src/main.jsx'],
      // Seuils : la commande échoue si la couverture descend en dessous.
      // On les remonte à chaque nouvelle série de tests.
      thresholds: { statements: 50, branches: 42, functions: 46, lines: 52 },
    },
  },
})