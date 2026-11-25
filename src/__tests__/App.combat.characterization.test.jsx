// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from '../App';

/*
 * Tests de caractérisation du combat dans le vrai jeu (issue #6, partie 2, prépare DEBT-02)
 *
 * On affiche le composant App dans un faux navigateur (jsdom), on lance un
 * combat de calcul et on répond comme le ferait un joueur. On fige ensuite ce
 * que le jeu sauvegarde dans le localStorage, pour vérifier que la refacto de
 * handleSuccessHit ne change pas le comportement.
 *
 * Pour que le test soit fiable :
 *   - Math.random est forcé à 0.5 : même monstre et même calcul à chaque fois
 *   - le son est désactivé : jsdom ne sait pas jouer de l'audio
 *   - le localStorage est vidé avant chaque test : on part d'une partie neuve
 */

// Lit la sauvegarde du profil 1, celle que le jeu écrit à chaque changement
const sauvegarde = () => JSON.parse(localStorage.getItem('heroSkills_v23_p1'));

// Compte les morceaux rouges des cœurs du joueur (un cœur plein = plusieurs carrés rouges)
const morceauxDeCoeursPleins = () => document.querySelectorAll('[fill="#F22830"]').length;

// Lance un combat de calcul et renvoie le calcul affiché, par exemple [5, 5]
const lancerCombatDeCalcul = () => {
    render(<App />);
    fireEvent.click(screen.getByText('Calculate!'));
    const calcul = document.body.textContent.match(/(\d+)\s*\+\s*(\d+)\s*=\s*\?/);
    return [Number(calcul[1]), Number(calcul[2])];
};

// Tape une réponse dans la case cachée du jeu de calcul
const repondre = (reponse) => {
    const caseReponse = document.querySelector('input[inputmode="numeric"]');
    fireEvent.change(caseReponse, { target: { value: String(reponse) } });
};

beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    vi.spyOn(console, 'warn').mockImplementation(() => {}); // erreurs connues au 1er lancement (DEBT-07)
    window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
    window.HTMLMediaElement.prototype.pause = vi.fn();
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('combat de calcul dans le jeu', () => {
    it('le calcul proposé au début est toujours le même', () => {
        expect(lancerCombatDeCalcul()).toMatchInlineSnapshot(`
          [
            5,
            5,
          ]
        `);
    });

    it('une bonne réponse blesse le monstre et donne de l\'XP', () => {
        const [a, b] = lancerCombatDeCalcul();
        const avant = sauvegarde().skills.math;

        repondre(a + b);

        const apres = sauvegarde().skills.math;
        expect({ xp: avant.xp, pvMonstre: avant.mobHealth }).toMatchInlineSnapshot(`
          {
            "pvMonstre": 60,
            "xp": 0,
          }
        `);
        expect({ xp: apres.xp, pvMonstre: apres.mobHealth, niveau: apres.level }).toMatchInlineSnapshot(`
          {
            "niveau": 1,
            "pvMonstre": 48,
            "xp": 20,
          }
        `);
    });

    it('une mauvaise réponse fait perdre un cœur sans toucher le monstre', () => {
        const [a, b] = lancerCombatDeCalcul();
        const coeursAvant = morceauxDeCoeursPleins();
        const monstreAvant = sauvegarde().skills.math.mobHealth;

        // Une réponse fausse avec le même nombre de chiffres que la bonne
        // (le jeu ne vérifie la réponse que quand toutes les cases sont remplies)
        repondre(a + b + 1);

        expect(morceauxDeCoeursPleins()).toBeLessThan(coeursAvant);
        expect(sauvegarde().skills.math.mobHealth).toBe(monstreAvant);
    });
});