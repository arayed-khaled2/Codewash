/*
 * Journal des erreurs du jeu (issue #28, signalement de bugs)
 *
 * Garde en mémoire les dernières erreurs (console.error, console.warn, erreurs JavaScript
 * non attrapées, promesses rejetées) pour pouvoir les joindre à un rapport de bug.
 * Rien n'est envoyé tout seul : le journal ne part que si le joueur envoie un rapport.
 */

export const TAILLE_MAX_JOURNAL = 50;

let entrees = [];
let installe = false;

/** Ajoute une erreur au journal. Au-delà de TAILLE_MAX_JOURNAL, les plus anciennes sont oubliées. */
export const enregistrerErreur = (message, source, date = new Date()) => {
    entrees.push({ date: date.toISOString(), source, message: String(message) });
    if (entrees.length > TAILLE_MAX_JOURNAL) entrees = entrees.slice(-TAILLE_MAX_JOURNAL);
};

/** Copie du journal (on ne rend jamais le tableau interne). */
export const lireErreurs = () => [...entrees];

/** Vide le journal et permet de réinstaller la capture (utile pour les tests). */
export const reinitialiserJournal = () => {
    entrees = [];
    installe = false;
};

/** Une ligne par erreur, pour un fichier texte lisible. */
export const formaterErreurs = (liste) => liste.map((e) => `[${e.date}] (${e.source}) ${e.message}`).join('\n');

const enTexte = (valeurs) => valeurs.map((v) => (v instanceof Error ? v.stack || v.message : String(v))).join(' ');

/**
 * Branche le journal sur la fenêtre et la console. Ne fait rien la deuxième fois.
 * @param {Window} win la fenêtre (remplaçable dans les tests)
 * @param {Console} cons la console (remplaçable dans les tests)
 * @returns {boolean} true si la capture vient d'être installée
 */
export const installerCaptureErreurs = (win, cons) => {
    if (installe) return false;
    installe = true;
    win.addEventListener('error', (e) => enregistrerErreur(e.message, 'erreur'));
    win.addEventListener('unhandledrejection', (e) => enregistrerErreur(enTexte([e.reason]), 'promesse'));
    for (const niveau of ['error', 'warn']) {
        const original = cons[niveau].bind(cons);
        cons[niveau] = (...valeurs) => {
            enregistrerErreur(enTexte(valeurs), `console.${niveau}`);
            original(...valeurs);
        };
    }
    return true;
};
