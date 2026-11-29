/*
 * Module de sauvegarde (issue #11, DEBT-05 et DEBT-07)
 *
 * Avant, App.jsx lisait le localStorage à plusieurs endroits, avec le même
 * code copié 4 fois (DEBT-05), et traitait "pas encore de sauvegarde" comme
 * une erreur (DEBT-07). Toute la lecture et l'écriture passent maintenant ici.
 *
 * Règle : aucune fonction de ce module ne plante. Si une valeur est absente
 * ou illisible, on renvoie la valeur par défaut.
 */

// Noms des clés utilisées dans le localStorage (inchangés, pour garder les anciennes sauvegardes)
export const CLES = {
    profilActif: 'currentProfile_v1',
    nomsProfils: 'heroProfileNames_v1',
    statutParental: 'heroParentStatus_v1',
    ancienneSauvegarde: 'heroSkills_v23', // ancienne version, sans numéro de profil
    sauvegardeProfil: (profil) => `heroSkills_v23_p${profil}`,
    bordure: (profil) => `borderEffect_p${profil}`,
    couleurBordure: (profil) => `borderColor_p${profil}`,
    langue: 'language_v1', // issue #27 : langue choisie, commune à tous les profils
    contactBug: 'bugReportContact_v1', // issue #28 : où envoyer les rapports de bug
};

export const NOMS_PAR_DEFAUT = { 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' };
export const STATUT_PARENTAL_PAR_DEFAUT = { 1: false, 2: false, 3: false };
export const BORDURE_PAR_DEFAUT = 'solid';
export const COULEUR_BORDURE_PAR_DEFAUT = '#FFD700';

// Lit une valeur JSON. Absente ou illisible : renvoie la valeur par défaut.
export const lireJSON = (cle, valeurParDefaut) => {
    const texte = localStorage.getItem(cle);
    if (!texte) return valeurParDefaut;
    try {
        return JSON.parse(texte);
    } catch {
        console.warn(`Sauvegarde illisible pour "${cle}", valeurs par défaut utilisées`);
        return valeurParDefaut;
    }
};

// Écrit une valeur en JSON
export const ecrireJSON = (cle, valeur) => {
    localStorage.setItem(cle, JSON.stringify(valeur));
};

// Numéro du profil actif (1, 2 ou 3). Sinon, profil 1.
export const lireProfilActif = () => {
    const profil = parseInt(localStorage.getItem(CLES.profilActif), 10);
    return [1, 2, 3].includes(profil) ? profil : 1;
};

// Sauvegarde complète d'un profil ({ skills, theme, stats }), ou null s'il n'y en a pas.
// Pour le profil 1, on reprend l'ancienne sauvegarde si la nouvelle n'existe pas encore.
export const lireSauvegardeProfil = (profil) => {
    const sauvegarde = lireJSON(CLES.sauvegardeProfil(profil), null);
    if (sauvegarde) return sauvegarde;
    if (profil === 1) return lireJSON(CLES.ancienneSauvegarde, null);
    return null;
};

export const lireBordure = (profil) => localStorage.getItem(CLES.bordure(profil)) || BORDURE_PAR_DEFAUT;

export const lireCouleurBordure = (profil) =>
    localStorage.getItem(CLES.couleurBordure(profil)) || COULEUR_BORDURE_PAR_DEFAUT;

// Langue choisie (issue #27), ou null si le joueur n'en a jamais choisi
export const lireLangue = () => localStorage.getItem(CLES.langue);

export const ecrireLangue = (code) => {
    localStorage.setItem(CLES.langue, code);
};

// Destinataire des rapports de bug (issue #28) : { url, email }, chaînes vides si rien n'est réglé
export const lireContactBug = () => ({ url: '', email: '', ...lireJSON(CLES.contactBug, {}) });

export const ecrireContactBug = ({ url, email }) => {
    ecrireJSON(CLES.contactBug, { url: url.trim(), email: email.trim() });
};
