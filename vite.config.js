import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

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
            // Lignes passées de 57 à 55 (#5) : Prettier a découpé les longues lignes, donc le même
            // code compte plus de lignes. Mêmes tests, même code testé (55,76 % après formatage).
            // Remontés après #16 (micro testé à 100 %) : 57,51 % de lignes.
            thresholds: { statements: 56, branches: 53, functions: 50, lines: 57 },
        },
    },
});
