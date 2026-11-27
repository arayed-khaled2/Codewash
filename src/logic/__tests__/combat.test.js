import { describe, it, expect } from 'vitest';
import { calculerCoup, appliquerCoupReussi, statsApresVictoire, perdreUnNiveau, soignerLeBoss } from '../combat';

/*
 * Tests de la logique du combat (issue #13, DEBT-02)
 * Ces cas (boss, badges, niveau restauré...) sont trop longs à atteindre en jouant
 * dans un test du jeu entier : on les teste directement sur les fonctions pures.
 */

const toujours = (valeur) => () => valeur;

// Une compétence de calcul au niveau 1, avec un monstre de 60 PV
const competenceDeCalcul = (changements = {}) => ({
    level: 1,
    xp: 0,
    difficulty: 1,
    mobHealth: 60,
    mobMaxHealth: 60,
    earnedBadges: [],
    currentMob: 'Zombie',
    mathMob: 'Zombie',
    ...changements,
});

describe('calculerCoup', () => {
    it('un coup normal fait 12 dégâts au niveau 1', () => {
        expect(calculerCoup('math', competenceDeCalcul())).toEqual({
            degats: 12,
            degatsReels: 12,
            vaincuEnUnCoup: false,
            monstreVaincu: false,
        });
    });

    it('le rangement est vaincu en un seul coup', () => {
        const coup = calculerCoup('cleaning', competenceDeCalcul());
        expect(coup.vaincuEnUnCoup).toBe(true);
        expect(coup.monstreVaincu).toBe(true);
    });

    it('un miniboss (niveau 10) est vaincu en un seul coup', () => {
        expect(calculerCoup('math', competenceDeCalcul({ level: 10 })).vaincuEnUnCoup).toBe(true);
    });
});

describe('appliquerCoupReussi', () => {
    it('un coup qui ne tue pas blesse le monstre et donne une part de l’XP', () => {
        const { competence, evenements } = appliquerCoupReussi('math', competenceDeCalcul(), toujours(0));
        expect(competence.mobHealth).toBe(48);
        expect(competence.xp).toBe(20);
        expect(evenements.monstreVaincu).toBe(false);
    });

    it('le dernier coup bat le monstre et fait monter de niveau', () => {
        const avant = competenceDeCalcul({ mobHealth: 12, xp: 80 });
        const { competence, evenements } = appliquerCoupReussi('math', avant, toujours(0));
        expect(competence.level).toBe(2);
        expect(competence.xp).toBe(0);
        expect(competence.mobHealth).toBe(60);
        expect(evenements.monstreVaincu).toBe(true);
        expect(evenements.monteeDeNiveau).toBe(true);
    });

    it('après une mort, la victoire suivante rend le niveau perdu', () => {
        const avant = competenceDeCalcul({ level: 4, mobHealth: 12, lostLevel: true, recoveryDifficulty: 1 });
        const { competence, evenements } = appliquerCoupReussi('math', avant, toujours(0));
        expect(competence.level).toBe(5);
        expect(competence.lostLevel).toBe(false);
        expect(competence.recoveryDifficulty).toBe(null);
        expect(evenements.niveauRestaure).toBe(true);
    });

    it('battre le boss du niveau 20 augmente la difficulté et donne un badge', () => {
        const avant = competenceDeCalcul({ level: 20, mobHealth: 12, xp: 160 });
        const { competence, evenements } = appliquerCoupReussi('math', avant, toujours(0));
        expect(competence.level).toBe(21);
        expect(competence.difficulty).toBe(2);
        expect(competence.earnedBadges).toEqual([1]);
        expect(evenements.nouveauxBadges).toEqual([20]);
        expect(competence.mobMaxHealth).toBe(180);
        expect(competence.currentBoss).toBeDefined();
    });

    it("un badge déjà gagné n'est pas donné deux fois", () => {
        const avant = competenceDeCalcul({ level: 20, mobHealth: 12, xp: 160, earnedBadges: [1] });
        const { competence, evenements } = appliquerCoupReussi('math', avant, toujours(0));
        expect(competence.earnedBadges).toEqual([1]);
        expect(evenements.nouveauxBadges).toEqual([]);
    });

    it('le rangement monte de niveau sans changer de difficulté', () => {
        const avant = competenceDeCalcul({ level: 20 });
        const { competence } = appliquerCoupReussi('cleaning', avant, toujours(0));
        expect(competence.level).toBe(21);
        expect(competence.difficulty).toBe(1);
    });

    it('en arrivant au niveau 20 (boss), le monstre ne change pas', () => {
        const avant = competenceDeCalcul({ level: 19, mobHealth: 12, xp: 150 });
        const { competence } = appliquerCoupReussi('math', avant, toujours(0));
        expect(competence.level).toBe(20);
        expect(competence.currentMob).toBe('Zombie');
    });

    it('chaque jeu tire un nouveau monstre après une victoire', () => {
        const memoire = appliquerCoupReussi('memory', competenceDeCalcul(), toujours(0)).competence;
        const suites = appliquerCoupReussi('patterns', competenceDeCalcul({ mobHealth: 12 }), toujours(0)).competence;
        const miniboss = appliquerCoupReussi('math', competenceDeCalcul({ level: 10 }), toujours(0)).competence;
        expect(memoire.memoryMob).toBeDefined();
        expect(suites.patternMob).toBeDefined();
        expect(suites.patternMobAura).toBeDefined();
        expect(miniboss.currentMiniboss).toBeDefined();
    });
});

describe('statsApresVictoire', () => {
    it('compte un monstre normal et le note comme rencontré', () => {
        const stats = statsApresVictoire({}, 'hostile', { currentMob: 'Zombie' });
        expect(stats).toEqual({ battlesThisSession: 1, totalMobsDefeated: 1, uniqueMobsDefeated: ['Zombie'] });
    });

    it('compte un boss et un miniboss dans leurs propres compteurs', () => {
        expect(statsApresVictoire({}, 'boss', { currentBoss: 'Wither' }).totalBossesDefeated).toBe(1);
        expect(statsApresVictoire({}, 'miniboss', { currentMiniboss: 'Evoker' }).totalMinibossesDefeated).toBe(1);
    });

    it("un monstre déjà battu n'est pas ajouté deux fois à la liste", () => {
        const stats = statsApresVictoire({ uniqueMobsDefeated: ['Zombie'] }, 'hostile', { currentMob: 'Zombie' });
        expect(stats.uniqueMobsDefeated).toEqual(['Zombie']);
    });
});

describe('mort et boss', () => {
    it('mourir fait perdre un niveau et baisse la difficulté de reprise', () => {
        expect(perdreUnNiveau({ level: 3, difficulty: 2 })).toEqual({
            level: 2,
            difficulty: 2,
            lostLevel: true,
            recoveryDifficulty: 1,
        });
    });

    it('au niveau 1, mourir ne fait pas descendre plus bas', () => {
        const apres = perdreUnNiveau({ level: 1 });
        expect(apres.level).toBe(1);
        expect(apres.lostLevel).toBe(false);
    });

    it('une erreur contre un boss lui rend toute sa vie', () => {
        expect(soignerLeBoss({ mobHealth: 10, mobMaxHealth: 180 }).mobHealth).toBe(180);
    });
});
