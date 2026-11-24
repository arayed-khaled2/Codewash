import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    calculateDamage,
    calculateMobHealth,
    calculateXPReward,
    calculateXPToLevel,
    generateMathProblem,
    getRandomMob,
} from '../gameUtils';

/*
 * Tests de caractérisation des formules du combat (issue #6, prépare DEBT-02)
 *
 * But : figer le comportement actuel du jeu avant de le refactorer.
 * On ne vérifie pas si les valeurs sont "justes" : on enregistre ce que
 * le code renvoie aujourd'hui. Si une refacto change un résultat, le test
 * échoue et on sait tout de suite qu'on a modifié le comportement.
 *
 * Comment les valeurs sont figées :
 *   1. Chaque test appelle une fonction avec toMatchInlineSnapshot() vide.
 *   2. On lance une fois : npx vitest run -u
 *      Vitest exécute la fonction et écrit le résultat directement dans
 *      les parenthèses, par exemple toMatchInlineSnapshot(`108`).
 *   3. Les fois suivantes, Vitest compare le nouveau résultat avec la
 *      valeur écrite. S'ils sont différents, le test échoue.
 *
 * Attention : ne relancer avec -u que si le changement est voulu,
 * sinon on écrase la valeur de référence sans s'en rendre compte.
 */

// Remet Math.random à la normale après chaque test
// (un test le remplace pour avoir des résultats toujours identiques)
afterEach(() => {
    vi.restoreAllMocks();
});

describe('combat : dégâts', () => {
    it('dégâts selon le niveau du joueur et la difficulté', () => {
        expect(calculateDamage(1, 1)).toMatchInlineSnapshot(`12`);
        expect(calculateDamage(20, 1)).toMatchInlineSnapshot(`12`);
        expect(calculateDamage(20, 3)).toMatchInlineSnapshot(`108`);
        expect(calculateDamage(200, 7)).toMatchInlineSnapshot(`8748`);
    });
});

describe('combat : points de vie des monstres', () => {
    it('PV selon la difficulté', () => {
        expect(calculateMobHealth(1)).toMatchInlineSnapshot(`60`);
        expect(calculateMobHealth(4)).toMatchInlineSnapshot(`1620`);
        expect(calculateMobHealth(7)).toMatchInlineSnapshot(`43740`);
    });
});

describe('combat : expérience', () => {
    it('XP gagnée pour un monstre vaincu', () => {
        expect(calculateXPReward(1, 1)).toMatchInlineSnapshot(`100`);
        expect(calculateXPReward(1, 20)).toMatchInlineSnapshot(`192`);
        expect(calculateXPReward(3, 40)).toMatchInlineSnapshot(`3442`);
    });

    it('XP nécessaire pour passer au niveau suivant', () => {
        expect(calculateXPToLevel(1, 1)).toMatchInlineSnapshot(`100`);
        expect(calculateXPToLevel(1, 20)).toMatchInlineSnapshot(`192`);
        expect(calculateXPToLevel(3, 40)).toMatchInlineSnapshot(`1147`);
    });
});

describe('combat : génération des calculs', () => {
    it('même problème quand le hasard est fixé', () => {
        // generateMathProblem utilise le hasard : on force Math.random à
        // toujours renvoyer 0.5 pour obtenir le même calcul à chaque lancement
        vi.spyOn(Math, 'random').mockReturnValue(0.5);
        expect(generateMathProblem(1)).toMatchInlineSnapshot(`
          {
            "answer": "10",
            "question": "5 + 5 = ?",
            "type": "math",
          }
        `);
        expect(generateMathProblem(7)).toMatchInlineSnapshot(`
          {
            "answer": "75",
            "isNightmare": true,
            "question": "150 - ((20 + 10) × 3 - 15) = ?",
            "type": "math",
          }
        `);
    });
});

describe('combat : choix du monstre', () => {
    it('ne redonne jamais le monstre exclu', () => {
        // Le monstre est tiré au hasard : on répète 50 fois pour être sûr
        for (let i = 0; i < 50; i++) {
            expect(getRandomMob('Zombie')).not.toBe('Zombie');
        }
    });
});
