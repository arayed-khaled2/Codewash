import { describe, it, expect, vi } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { jouerSansPlanter } from '../soundManager';

/*
 * Chaque son demandé par le code doit exister dans public/ (issue #48, DEBT-26)
 * Avant, les fichiers étaient rangés dans ui/ui/ et mob/mob/ : aucun bruitage
 * ne se jouait, et rien ne le signalait.
 */

// Tous les chemins de sons écrits en dur dans le code du jeu
const fichiersDuJeu = readdirSync('src', { recursive: true }).filter(
    (f) => /\.(js|jsx)$/.test(f) && !f.includes('__tests__'),
);
const chemins = new Set();
for (const fichier of fichiersDuJeu) {
    const code = readFileSync(`src/${fichier}`, 'utf-8');
    for (const trouve of code.matchAll(/['"`](assets\/sounds\/[^'"`$]+\.(?:wav|mp3))['"`]/g)) {
        chemins.add(trouve[1]);
    }
}

describe('fichiers de son (DEBT-26)', () => {
    it('trouve bien les sons dans le code', () => {
        expect(chemins.size).toBeGreaterThan(10);
    });

    it.each([...chemins])('%s existe dans public/', (chemin) => {
        expect(existsSync(`public/${chemin}`)).toBe(true);
    });

    it('les sons des monstres sont dans public/assets/sounds/mob/<monstre>/', () => {
        expect(existsSync('public/assets/sounds/mob/zombie/hurt.wav')).toBe(true);
        expect(existsSync('public/assets/sounds/mob/zombie/death.wav')).toBe(true);
    });
});

describe('jouerSansPlanter', () => {
    const fauxSon = (resultat) => ({ src: 'assets/sounds/ui/fail.wav', play: () => resultat });

    it('signale un son impossible à lire', async () => {
        const avertir = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const erreur = Object.assign(new Error('format inconnu'), { name: 'NotSupportedError' });
        await jouerSansPlanter(fauxSon(Promise.reject(erreur)));
        expect(avertir).toHaveBeenCalledTimes(1);
        avertir.mockRestore();
    });

    it('ne dit rien quand le navigateur bloque le son avant le premier clic', async () => {
        const avertir = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const erreur = Object.assign(new Error('bloqué'), { name: 'NotAllowedError' });
        await jouerSansPlanter(fauxSon(Promise.reject(erreur)));
        expect(avertir).not.toHaveBeenCalled();
        avertir.mockRestore();
    });
});
