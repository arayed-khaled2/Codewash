import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

/*
 * Chaque image et chaque son écrit en dur dans le code doit exister dans public/ (feature Performance)
 * Les images et la musique ont été converties (GIF -> WebP, WAV -> MP3) : ce test vérifie
 * qu'aucun chemin n'a été oublié, et que les anciens fichiers lourds ne sont plus utilisés.
 */

const fichiersDuJeu = readdirSync('src', { recursive: true }).filter(
    (f) => /\.(js|jsx)$/.test(f) && !f.includes('__tests__'),
);
const chemins = new Set();
for (const fichier of fichiersDuJeu) {
    const code = readFileSync(`src/${fichier}`, 'utf-8');
    const trouves = code.matchAll(/['"`(](assets\/[^'"`$)]+\.(?:png|jpe?g|gif|webp|svg|wav|mp3))['"`)]/g);
    for (const trouve of trouves) chemins.add(trouve[1]);
}

// Images des thèmes qui n'ont jamais existé dans le projet reçu (DEBT-31, à régler avec la feature Thèmes)
const MANQUANTES_CONNUES = [
    'assets/themes/kpop_memorycard.jpg',
    'assets/themes/pokemon_memorycard.jpg',
    'assets/themes/spy_logo.png',
    'assets/themes/spy_memorycard.jpg',
];

describe('ressources du jeu', () => {
    it('trouve bien les images et les sons dans le code', () => {
        expect(chemins.size).toBeGreaterThan(100);
    });

    it.each([...chemins].filter((c) => !MANQUANTES_CONNUES.includes(c)))('%s existe dans public/', (chemin) => {
        expect(existsSync(`public/${chemin}`)).toBe(true);
    });

    it("la liste des images manquantes connues est à jour (si l'une existe, la retirer de la liste)", () => {
        for (const chemin of MANQUANTES_CONNUES) expect(existsSync(`public/${chemin}`)).toBe(false);
    });

    it("la musique est en MP3 : plus aucun WAV de musique n'est utilisé", () => {
        expect([...chemins].filter((c) => c.startsWith('assets/sounds/bgm/') && c.endsWith('.wav'))).toEqual([]);
        expect([...chemins].filter((c) => c.startsWith('assets/sounds/bgm/')).length).toBeGreaterThan(0);
    });
});
