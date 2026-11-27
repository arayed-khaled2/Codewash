import { describe, it, expect } from 'vitest';
import { creerPartie, estTerminee, questionActuelle, repondre, etoiles } from '../quiz';

/*
 * Tests de la logique du quiz (issue #17)
 */

const question = (bonneReponse) => ({
    question: `Question ${bonneReponse} ?`,
    bonneReponse,
    reponses: [bonneReponse, 'faux 1', 'faux 2', 'faux 3'],
});

// Joue une partie en répondant juste aux questions dont le numéro est dans « justes »
const jouer = (nombre, justes) => {
    let partie = creerPartie(Array.from({ length: nombre }, (_, i) => question(`R${i}`)));
    for (let i = 0; i < nombre; i++) {
        partie = repondre(partie, justes.includes(i) ? `R${i}` : 'faux 1').partie;
    }
    return partie;
};

describe('une partie de quiz', () => {
    it('commence à la première question avec un score de 0', () => {
        const partie = creerPartie([question('A'), question('B')]);
        expect(partie.score).toBe(0);
        expect(questionActuelle(partie).bonneReponse).toBe('A');
        expect(estTerminee(partie)).toBe(false);
    });

    it('une bonne réponse augmente le score et passe à la question suivante', () => {
        const { partie, juste } = repondre(creerPartie([question('A'), question('B')]), 'A');
        expect(juste).toBe(true);
        expect(partie.score).toBe(1);
        expect(questionActuelle(partie).bonneReponse).toBe('B');
    });

    it('une mauvaise réponse passe aussi à la suite, sans point', () => {
        const { partie, juste } = repondre(creerPartie([question('A'), question('B')]), 'faux 1');
        expect(juste).toBe(false);
        expect(partie.score).toBe(0);
        expect(partie.historique).toEqual([{ reponse: 'faux 1', juste: false }]);
    });

    it('la partie est terminée après la dernière question', () => {
        const partie = jouer(2, [0, 1]);
        expect(estTerminee(partie)).toBe(true);
        expect(partie.score).toBe(2);
    });

    it('répondre après la fin ne change plus rien', () => {
        const partie = jouer(1, [0]);
        const apres = repondre(partie, 'R0');
        expect(apres.partie).toBe(partie);
        expect(apres.juste).toBe(false);
    });
});

describe('les étoiles', () => {
    it.each([
        [[0, 1, 2, 3, 4, 5, 6, 7], 3],
        [[0, 1, 2, 3, 4], 2],
        [[0], 1],
        [[], 0],
    ])('%j bonnes réponses sur 10 donnent %i étoile(s)', (justes, attendu) => {
        expect(etoiles(jouer(10, justes))).toBe(attendu);
    });
});
