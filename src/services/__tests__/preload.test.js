// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
    THEME_PAR_DEFAUT,
    chargerImage,
    estimerTempsRestant,
    precharger,
    ressourcesDuDemarrage,
    themeDuProfilActif,
} from '../preload';
import { SKILL_DATA } from '../../constants/gameData';

// Préchargement du démarrage (feature Performance)

beforeEach(() => localStorage.clear());

describe('ressourcesDuDemarrage', () => {
    it("contient le fond, le logo, le dos des cartes et l'icône de chaque matière", () => {
        const ressources = ressourcesDuDemarrage('minecraft');
        expect(ressources).toContain('assets/themes/minecraft.webp');
        expect(ressources).toContain('assets/themes/minecraft_logo.png');
        expect(ressources).toContain('assets/themes/memorycard.jpg');
        for (const matiere of SKILL_DATA) expect(ressources).toContain(matiere.img);
    });

    it('ne contient pas de doublon ni de chemin vide', () => {
        const ressources = ressourcesDuDemarrage('minecraft');
        expect(new Set(ressources).size).toBe(ressources.length);
        expect(ressources.every(Boolean)).toBe(true);
    });

    it('suit le thème choisi, et retombe sur le thème par défaut si le thème est inconnu', () => {
        expect(ressourcesDuDemarrage('kpop')).toContain('assets/themes/kpop.jpg');
        expect(ressourcesDuDemarrage('inconnu')).toEqual(ressourcesDuDemarrage(THEME_PAR_DEFAUT));
        expect(ressourcesDuDemarrage()).toEqual(ressourcesDuDemarrage(THEME_PAR_DEFAUT));
    });
});

describe('themeDuProfilActif', () => {
    it('prend le thème par défaut pour une nouvelle partie', () => {
        expect(themeDuProfilActif()).toBe(THEME_PAR_DEFAUT);
    });

    it('lit le thème sauvegardé du profil actif', () => {
        localStorage.setItem('currentProfile_v1', '2');
        localStorage.setItem('heroSkills_v23_p2', JSON.stringify({ theme: 'pokemon' }));
        expect(themeDuProfilActif()).toBe('pokemon');
    });
});

describe('estimerTempsRestant', () => {
    it('ne sait pas estimer avant la première image', () => {
        expect(estimerTempsRestant(500, 0)).toBeNull();
    });

    it('estime le temps restant à la vitesse observée', () => {
        // un quart en 1 s : il reste trois quarts, donc 3 s
        expect(estimerTempsRestant(1000, 0.25)).toBe(3000);
        expect(estimerTempsRestant(1000, 0.5)).toBe(1000);
    });

    it('vaut 0 une fois tout chargé', () => {
        expect(estimerTempsRestant(1000, 1)).toBe(0);
    });
});

describe('chargerImage', () => {
    // Fausse image : réussit ou échoue dès qu'on lui donne une adresse
    const fausseImage = (reussit) =>
        class {
            set src(valeur) {
                this.valeur = valeur;
                queueMicrotask(() => (reussit ? this.onload() : this.onerror()));
            }
        };

    it('renvoie true quand l image se charge', async () => {
        expect(await chargerImage('a.png', fausseImage(true))).toBe(true);
    });

    it('renvoie false sans planter quand l image manque', async () => {
        expect(await chargerImage('manque.png', fausseImage(false))).toBe(false);
    });
});

describe('precharger', () => {
    it('signale l avancement après chaque image, avec le temps restant', async () => {
        let horloge = 0;
        const maintenant = () => horloge;
        const charger = vi.fn(async () => {
            horloge += 100;
            return true;
        });
        const etapes = [];

        const resultat = await precharger(['a', 'b', 'c', 'd'], {
            charger,
            maintenant,
            onProgres: (p) => etapes.push(p),
        });

        expect(etapes[0]).toEqual({ faites: 0, total: 4, fraction: 0, restantMs: null });
        expect(etapes.map((e) => e.fraction)).toEqual([0, 0.25, 0.5, 0.75, 1]);
        expect(etapes.at(-1).restantMs).toBe(0);
        expect(etapes[1].restantMs).toBeGreaterThan(0);
        expect(resultat).toEqual({ echecs: [], dureeMs: 400 });
    });

    it('liste les images qui ne se sont pas chargées, sans bloquer les autres', async () => {
        const charger = async (src) => src !== 'manque.png';
        const resultat = await precharger(['a.png', 'manque.png'], { charger });
        expect(resultat.echecs).toEqual(['manque.png']);
    });

    it('termine tout de suite quand il n y a rien à charger', async () => {
        const etapes = [];
        await precharger([], { onProgres: (p) => etapes.push(p) });
        expect(etapes).toEqual([{ faites: 0, total: 0, fraction: 1, restantMs: 0 }]);
    });

    it('utilise le vrai chargement d image par défaut', async () => {
        const original = globalThis.Image;
        globalThis.Image = class {
            set src(valeur) {
                this.valeur = valeur;
                queueMicrotask(() => this.onload());
            }
        };
        expect((await precharger(['a.png'])).echecs).toEqual([]);
        globalThis.Image = original;
    });
});
