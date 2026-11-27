/*
 * Traduction du jeu (issue #27, DEBT-11)
 *
 * Chaque langue est un fichier JSON dans ./locales/ (en.json, fr.json…).
 * Ils sont chargés automatiquement : ajouter une langue = ajouter un fichier,
 * sans toucher au code (voir docs/AJOUTER_UNE_LANGUE.md).
 *
 * Ce fichier ne contient que des fonctions simples, sans React, pour être testé facilement.
 */

// Vite charge tous les fichiers de ./locales/ au moment du build
const fichiers = import.meta.glob('./locales/*.json', { eager: true });

// { en: {...}, fr: {...} } : le code de la langue vient du nom du fichier
export const LOCALES = Object.fromEntries(
    Object.entries(fichiers).map(([chemin, module]) => [chemin.match(/([\w-]+)\.json$/)[1], module.default ?? module]),
);

// Langue de référence : elle doit contenir toutes les clés, et sert de secours.
export const DEFAULT_LANGUAGE = 'en';

// Liste affichée dans le menu des langues, triée par nom
export const AVAILABLE_LANGUAGES = Object.keys(LOCALES)
    .map((code) => ({ code, name: LOCALES[code]._meta?.name || code, flag: LOCALES[code]._meta?.flag || '' }))
    .sort((a, b) => a.name.localeCompare(b.name));

// Va chercher "menu.title" dans { menu: { title: '...' } }
export const lookup = (dictionnaire, cle) =>
    cle
        .split('.')
        .reduce((objet, morceau) => (objet && typeof objet === 'object' ? objet[morceau] : undefined), dictionnaire);

// Remplace {name} par params.name. Un paramètre absent est laissé tel quel.
export const interpolate = (texte, params = {}) =>
    texte.replace(/\{(\w+)\}/g, (morceau, nom) => (nom in params ? String(params[nom]) : morceau));

/**
 * Traduit une clé.
 * Ordre de recherche : la langue demandée, puis l'anglais, puis `secours`, puis la clé elle-même.
 * @param {string} langue code de la langue (ex. 'fr')
 * @param {string} cle clé du texte (ex. 'settings.title')
 * @param {Record<string, string|number>} params valeurs à insérer dans le texte
 * @param {string} [secours] texte à afficher si la clé n'existe nulle part (contenu pas encore traduit)
 */
export const translate = (langue, cle, params = {}, secours) => {
    for (const dictionnaire of [LOCALES[langue], LOCALES[DEFAULT_LANGUAGE]]) {
        const texte = lookup(dictionnaire, cle);
        if (typeof texte === 'string') return interpolate(texte, params);
    }
    return secours !== undefined ? interpolate(secours, params) : cle;
};

/**
 * Choisit la langue au démarrage : celle sauvegardée si elle existe encore,
 * sinon celle du navigateur si on l'a, sinon l'anglais.
 * @param {string|null} sauvegardee langue lue dans la sauvegarde
 * @param {readonly string[]} languesNavigateur navigator.languages (ex. ['fr-FR', 'fr'])
 */
export const detectLanguage = (sauvegardee, languesNavigateur = []) => {
    if (sauvegardee && LOCALES[sauvegardee]) return sauvegardee;
    for (const langue of languesNavigateur) {
        const base = langue.split('-')[0];
        if (LOCALES[base]) return base;
    }
    return DEFAULT_LANGUAGE;
};

/** Liste toutes les clés d'un dictionnaire, ex. ['menu.title', 'menu.total'] (sert aux tests). */
export const listKeys = (dictionnaire, prefixe = '') =>
    Object.entries(dictionnaire).flatMap(([cle, valeur]) =>
        valeur && typeof valeur === 'object' ? listKeys(valeur, `${prefixe}${cle}.`) : [`${prefixe}${cle}`],
    );
