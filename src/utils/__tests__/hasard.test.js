import { describe, it, expect } from 'vitest';
import { choisirAuHasard, entierEntre } from '../hasard';
import { getRandomMob, getMobForSkill, generateMathProblem, getReadingWord } from '../gameUtils';
import { HOSTILE_MOBS } from '../../constants/gameData';

/*
 * Tests du hasard injecté (issue #12, DEBT-08)
 * On donne un faux hasard aux fonctions au lieu de remplacer Math.random pour tout le monde.
 */

// Faux hasard : renvoie toujours la même valeur
const toujours = (valeur) => () => valeur;

describe('choisirAuHasard', () => {
    it('prend le premier élément quand le hasard vaut 0', () => {
        expect(choisirAuHasard(['a', 'b', 'c'], toujours(0))).toBe('a');
    });

    it('prend le dernier élément quand le hasard vaut presque 1', () => {
        expect(choisirAuHasard(['a', 'b', 'c'], toujours(0.99))).toBe('c');
    });
});

describe('entierEntre', () => {
    it('donne le minimum quand le hasard vaut 0', () => {
        expect(entierEntre(3, 8, toujours(0))).toBe(3);
    });

    it('donne le maximum quand le hasard vaut presque 1', () => {
        expect(entierEntre(3, 8, toujours(0.99))).toBe(8);
    });

    it('reste entre min et max avec le vrai hasard', () => {
        for (let i = 0; i < 100; i++) {
            const nombre = entierEntre(1, 6);
            expect(nombre).toBeGreaterThanOrEqual(1);
            expect(nombre).toBeLessThanOrEqual(6);
        }
    });
});

describe('gameUtils avec un faux hasard', () => {
    it('getRandomMob ne renvoie jamais le monstre exclu', () => {
        const premier = Object.keys(HOSTILE_MOBS)[0];
        expect(getRandomMob(premier, toujours(0))).not.toBe(premier);
    });

    it("getMobForSkill tire un monstre quand aucun n'est sauvegardé", () => {
        expect(getMobForSkill({ id: 'math' }, { level: 1 }, toujours(0))).toBe(Object.keys(HOSTILE_MOBS)[0]);
    });

    it('le même hasard donne toujours le même calcul', () => {
        expect(generateMathProblem(1, toujours(0))).toEqual(generateMathProblem(1, toujours(0)));
        expect(generateMathProblem(1, toujours(0))).toMatchInlineSnapshot(`
          {
            "answer": "0",
            "question": "0 + 0 = ?",
            "type": "math",
          }
        `);
    });

    it('le calcul le plus difficile est figé lui aussi', () => {
        expect(generateMathProblem(7, toujours(0))).toMatchInlineSnapshot(`
          {
            "answer": "32",
            "isNightmare": true,
            "question": "((25 - 10) × 4 + 18) ÷ 2 - 7 = ?",
            "type": "math",
          }
        `);
    });

    it('le même hasard donne toujours le même mot à lire', () => {
        expect(getReadingWord(1, toujours(0))).toBe(getReadingWord(1, toujours(0)));
    });
});
