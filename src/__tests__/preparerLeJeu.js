import { beforeEach, afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

/*
 * Préparation commune aux tests de caractérisation d'App (issue #12)
 * Avant, ce bloc était copié dans chaque fichier de test (jscpd le comptait comme un clone).
 *
 * Avant chaque test :
 *   - le localStorage est vidé : on part d'une partie neuve
 *   - Math.random est forcé à 0.5 : même monstre et même calcul à chaque fois
 *     (App ne passe pas encore de hasard à gameUtils, ce sera fait avec la #13)
 *   - console.warn est coupé : certains tests abîment la sauvegarde exprès
 *   - le son est désactivé : jsdom ne sait pas jouer de l'audio
 */
export const preparerLeJeu = () => {
    beforeEach(() => {
        localStorage.clear();
        vi.spyOn(Math, 'random').mockReturnValue(0.5);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
        window.HTMLMediaElement.prototype.pause = vi.fn();
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });
};
