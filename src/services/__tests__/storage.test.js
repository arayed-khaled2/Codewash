// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    CLES,
    lireJSON,
    ecrireJSON,
    lireProfilActif,
    lireSauvegardeProfil,
    lireBordure,
    lireCouleurBordure,
    lireLangue,
    ecrireLangue,
    lireContactBug,
    ecrireContactBug,
} from '../storage';

// Tests unitaires du module de sauvegarde (issue #11)

beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('lireJSON', () => {
    it('renvoie la valeur sauvegardée', () => {
        ecrireJSON('test', { a: 1 });
        expect(lireJSON('test', null)).toEqual({ a: 1 });
    });

    it('renvoie la valeur par défaut si la clé est absente, sans avertissement', () => {
        expect(lireJSON('absente', 'défaut')).toBe('défaut');
        expect(console.warn).not.toHaveBeenCalled();
    });

    it('renvoie la valeur par défaut si le contenu est illisible, avec un avertissement', () => {
        localStorage.setItem('cassée', '{pas du json');
        expect(lireJSON('cassée', 'défaut')).toBe('défaut');
        expect(console.warn).toHaveBeenCalledOnce();
    });
});

describe('lireProfilActif', () => {
    it('renvoie le profil sauvegardé', () => {
        localStorage.setItem(CLES.profilActif, '3');
        expect(lireProfilActif()).toBe(3);
    });

    it.each([null, 'abc', '0', '4'])('revient au profil 1 si la valeur est %s', (valeur) => {
        if (valeur !== null) localStorage.setItem(CLES.profilActif, valeur);
        expect(lireProfilActif()).toBe(1);
    });
});

describe('lireSauvegardeProfil', () => {
    it("renvoie null s'il n'y a pas encore de sauvegarde", () => {
        expect(lireSauvegardeProfil(2)).toBeNull();
    });

    it('renvoie la sauvegarde du profil', () => {
        ecrireJSON(CLES.sauvegardeProfil(2), { theme: 'kpop' });
        expect(lireSauvegardeProfil(2)).toEqual({ theme: 'kpop' });
    });

    it("le profil 1 reprend l'ancienne sauvegarde si besoin", () => {
        ecrireJSON(CLES.ancienneSauvegarde, { theme: 'pokemon' });
        expect(lireSauvegardeProfil(1)).toEqual({ theme: 'pokemon' });
    });

    it("les autres profils ne reprennent pas l'ancienne sauvegarde", () => {
        ecrireJSON(CLES.ancienneSauvegarde, { theme: 'pokemon' });
        expect(lireSauvegardeProfil(2)).toBeNull();
    });
});

describe('cosmétiques', () => {
    it('valeurs par défaut', () => {
        expect(lireBordure(1)).toBe('solid');
        expect(lireCouleurBordure(1)).toBe('#FFD700');
    });

    it('valeurs sauvegardées', () => {
        localStorage.setItem(CLES.bordure(2), 'rainbow');
        localStorage.setItem(CLES.couleurBordure(2), '#00FF00');
        expect(lireBordure(2)).toBe('rainbow');
        expect(lireCouleurBordure(2)).toBe('#00FF00');
    });
});

describe('langue (issue #27)', () => {
    it("renvoie null si aucune langue n'a été choisie", () => {
        expect(lireLangue()).toBeNull();
    });

    it('sauvegarde la langue choisie', () => {
        ecrireLangue('fr');
        expect(lireLangue()).toBe('fr');
        expect(localStorage.getItem(CLES.langue)).toBe('fr');
    });
});

describe('contact des rapports de bug (issue #28)', () => {
    it('est vide par défaut', () => {
        expect(lireContactBug()).toEqual({ url: '', email: '' });
    });

    it('est sauvegardé sans espaces autour', () => {
        ecrireContactBug({ url: ' https://x.example/hook ', email: ' prof@ecole.fr ' });
        expect(lireContactBug()).toEqual({ url: 'https://x.example/hook', email: 'prof@ecole.fr' });
    });
});
