import {
    calculateDamage,
    calculateMobHealth,
    calculateXPReward,
    calculateXPToLevel,
    getEncounterType,
    getRandomMob,
    getRandomFriendlyMob,
    getRandomMiniboss,
    getRandomBoss,
} from '../utils/gameUtils';
import { getRandomAura } from '../utils/mobDisplayUtils';
import { addUniqueToArray } from '../utils/achievementUtils';

/*
 * Logique du combat, sortie de handleSuccessHit (issue #13, DEBT-02)
 *
 * Ces fonctions sont « pures » : elles reçoivent l'état d'une compétence et renvoient
 * le nouvel état, sans jouer de son ni modifier l'écran. App.jsx lit les « événements »
 * renvoyés (monstre vaincu, montée de niveau, badge...) et s'occupe des sons et animations.
 */

// Calcule les dégâts d'un coup réussi et dit si le monstre sera vaincu
export const calculerCoup = (idCompetence, competence) => {
    const degats = calculateDamage(competence.level, competence.difficulty || 1);
    const estMiniboss = getEncounterType(competence.level) === 'miniboss' && idCompetence !== 'cleaning';
    // Rangement, mémoire et miniboss sont vaincus en un seul coup
    const vaincuEnUnCoup = idCompetence === 'cleaning' || idCompetence === 'memory' || estMiniboss;
    const degatsReels = vaincuEnUnCoup ? competence.mobHealth : degats;
    return { degats, degatsReels, vaincuEnUnCoup, monstreVaincu: competence.mobHealth - degatsReels <= 0 };
};

// Après une victoire, chaque jeu tire un nouveau monstre (et une nouvelle aura)
const changerLesMonstres = (idCompetence, ancienne, nouvelle, hasard) => {
    if (idCompetence === 'memory') {
        nouvelle.memoryMob = getRandomFriendlyMob(hasard);
    }
    if (idCompetence === 'patterns') {
        nouvelle.patternMob = getRandomMob(ancienne.currentMob, hasard);
        nouvelle.patternMobAura = getRandomAura(hasard);
    }
    const champsDuJeu = {
        reading: ['readingMob', 'readingMobAura'],
        math: ['mathMob', 'mathMobAura'],
        writing: ['writingMob', 'writingMobAura'],
    };
    if (champsDuJeu[idCompetence]) {
        const [monstre, aura] = champsDuJeu[idCompetence];
        nouvelle[monstre] = getRandomMob(ancienne[monstre], hasard);
        nouvelle[aura] = getRandomAura(hasard);
    }
    const typeRencontre = getEncounterType(ancienne.level);
    if (typeRencontre === 'miniboss') {
        nouvelle.currentMiniboss = getRandomMiniboss(hasard);
        nouvelle.currentMinibossAura = getRandomAura(hasard);
    }
    if (typeRencontre === 'boss') {
        nouvelle.currentBoss = getRandomBoss(hasard);
        nouvelle.currentBossAura = getRandomAura(hasard);
    }
};

// Quitter un niveau de boss (20, 40...) augmente la difficulté (max 7) et donne un badge
const gagnerLesBadges = (ancienNiveau, nouvelle, evenements) => {
    for (let niveau = ancienNiveau; niveau < nouvelle.level; niveau++) {
        if (niveau % 20 !== 0 || niveau <= 0) continue;
        const palier = Math.floor(niveau / 20);
        if (nouvelle.difficulty < 7) {
            nouvelle.difficulty++;
        }
        if (!nouvelle.earnedBadges.includes(palier) && palier <= 7) {
            nouvelle.earnedBadges.push(palier);
            evenements.nouveauxBadges.push(niveau);
        }
    }
};

// Monte de niveau si l'XP suffit (le rangement ne change jamais de difficulté)
const monterDeNiveau = (idCompetence, ancienne, nouvelle, evenements, hasard) => {
    const xpPourNiveau = calculateXPToLevel(nouvelle.difficulty, nouvelle.level);
    if (nouvelle.xp < xpPourNiveau) return;
    const ancienNiveau = nouvelle.level;
    nouvelle.level += Math.floor(nouvelle.xp / xpPourNiveau);
    nouvelle.xp = nouvelle.xp % xpPourNiveau;
    evenements.monteeDeNiveau = true;
    if (idCompetence !== 'cleaning') {
        gagnerLesBadges(ancienNiveau, nouvelle, evenements);
    }
    if (nouvelle.level % 20 !== 0 && (nouvelle.level - 1) % 20 !== 0) {
        nouvelle.currentMob = getRandomMob(ancienne.currentMob, hasard);
    }
};

// Applique un coup réussi : renvoie la nouvelle compétence et ce qui s'est passé
export const appliquerCoupReussi = (idCompetence, competence, hasard = Math.random) => {
    const coup = calculerCoup(idCompetence, competence);
    const nouvelle = {
        ...competence,
        difficulty: competence.difficulty || 1,
        earnedBadges: [...(competence.earnedBadges || [])],
        mobHealth: competence.mobHealth - coup.degatsReels,
    };
    const evenements = {
        monstreVaincu: false,
        typeRencontre: getEncounterType(competence.level),
        niveauRestaure: false,
        monteeDeNiveau: false,
        nouveauxBadges: [],
    };

    // L'XP du monstre est partagée entre tous les coups nécessaires pour le vaincre
    const xpTotale = calculateXPReward(nouvelle.difficulty, competence.level);
    const degatsEffectifs = coup.vaincuEnUnCoup ? competence.mobMaxHealth : coup.degats;
    const xpParCoup = Math.floor(xpTotale / Math.ceil(competence.mobMaxHealth / degatsEffectifs));

    if (nouvelle.mobHealth > 0) {
        nouvelle.xp = competence.xp + xpParCoup;
        return { competence: nouvelle, evenements };
    }

    // Monstre vaincu : on donne l'XP restante (à cause des arrondis)
    const coupsDejaDonnes = Math.ceil((competence.mobMaxHealth - competence.mobHealth) / degatsEffectifs);
    nouvelle.xp = competence.xp + xpTotale - coupsDejaDonnes * xpParCoup;
    evenements.monstreVaincu = true;
    changerLesMonstres(idCompetence, competence, nouvelle, hasard);

    // Après une mort, la victoire suivante rend le niveau perdu
    if (competence.lostLevel) {
        nouvelle.level += 1;
        nouvelle.lostLevel = false;
        nouvelle.recoveryDifficulty = null;
        evenements.niveauRestaure = true;
    }
    monterDeNiveau(idCompetence, competence, nouvelle, evenements, hasard);

    // Un nouveau monstre arrive avec toute sa vie
    nouvelle.mobMaxHealth = calculateMobHealth(nouvelle.difficulty);
    nouvelle.mobHealth = nouvelle.mobMaxHealth;
    if (nouvelle.level % 20 !== 0) {
        nouvelle.currentMob = getRandomMob(competence.currentMob, hasard);
    }
    return { competence: nouvelle, evenements };
};

// Les stats à mettre à jour selon le type de monstre vaincu
const COMPTEURS = {
    boss: ['totalBossesDefeated', 'uniqueBossesDefeated', 'currentBoss'],
    miniboss: ['totalMinibossesDefeated', 'uniqueMinibossesDefeated', 'currentMiniboss'],
    hostile: ['totalMobsDefeated', 'uniqueMobsDefeated', 'currentMob'],
};

// Nouvelles stats après une victoire (avant : 3 blocs presque identiques, DEBT-06)
export const statsApresVictoire = (stats, typeRencontre, competence) => {
    const [total, uniques, champMonstre] = COMPTEURS[typeRencontre] || COMPTEURS.hostile;
    return {
        ...stats,
        battlesThisSession: (stats.battlesThisSession || 0) + 1,
        [total]: (stats[total] || 0) + 1,
        [uniques]: addUniqueToArray(stats[uniques] || [], competence[champMonstre]),
    };
};

// Mort du joueur : il perd un niveau (jamais sous le niveau 1)
export const perdreUnNiveau = (competence) => ({
    ...competence,
    level: Math.max(1, competence.level - 1),
    lostLevel: competence.level > 1,
    recoveryDifficulty: Math.max(1, (competence.difficulty || 1) - 1),
});

// Mauvaise réponse contre un boss : il récupère toute sa vie
export const soignerLeBoss = (competence) => ({ ...competence, mobHealth: competence.mobMaxHealth });
