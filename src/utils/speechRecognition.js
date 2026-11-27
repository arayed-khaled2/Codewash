/*
 * Reconnaissance vocale du jeu de lecture (issue #16, DEBT-07, DEBT-12, DEBT-13)
 *
 * Avant, tout ce code était mélangé dans App.jsx et les erreurs du micro
 * finissaient seulement dans la console : le joueur ne voyait rien.
 * Ici on garde uniquement des fonctions simples, sans état React, pour pouvoir
 * les tester avec un faux navigateur (on leur passe `win` au lieu de lire `window`).
 */

// Langue écoutée par le micro. Elle reste en anglais même quand l'interface est traduite :
// les mots à lire sont des mots anglais (voir docs/adr/006-traduction.md).
export const SPEECH_LANG = 'en-US';

// Clés de traduction des messages affichés sous le mot à lire (textes dans src/i18n/locales/, issue #27)
export const MIC_MESSAGES = {
    unavailable: 'mic.unavailable',
    network: 'mic.network',
    notAllowed: 'mic.notAllowed',
    noMicrophone: 'mic.noMicrophone',
    startFailed: 'mic.startFailed',
    unknown: 'mic.unknown',
};

// Code d'erreur du navigateur -> message pour le joueur.
// `null` veut dire « pas grave, on continue d'écouter ».
const ERROR_TO_MESSAGE = {
    'no-speech': null,
    aborted: null,
    network: MIC_MESSAGES.network,
    'not-allowed': MIC_MESSAGES.notAllowed,
    'service-not-allowed': MIC_MESSAGES.notAllowed,
    'audio-capture': MIC_MESSAGES.noMicrophone,
};

/**
 * Donne la clé du message à afficher pour une erreur du micro.
 * @param {string} errorCode valeur de `event.error` (ex. 'network')
 * @returns {string|null} la clé de traduction, ou null si l'erreur est sans gravité
 */
export const getMicErrorMessage = (errorCode) =>
    errorCode in ERROR_TO_MESSAGE ? ERROR_TO_MESSAGE[errorCode] : MIC_MESSAGES.unknown;

/** Vrai si le navigateur sait faire de la reconnaissance vocale. */
export const isSpeechRecognitionAvailable = (win = globalThis.window) =>
    Boolean(win && (win.SpeechRecognition || win.webkitSpeechRecognition));

/**
 * Crée un objet de reconnaissance vocale prêt à l'emploi, ou null si le navigateur ne sait pas faire.
 * @param {Window} win la fenêtre (remplaçable par un faux objet dans les tests)
 * @param {string} lang la langue à écouter
 */
export const createSpeechRecognition = (win = globalThis.window, lang = SPEECH_LANG) => {
    if (!isSpeechRecognitionAvailable(win)) return null;
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.continuous = true;
    return recognition;
};

/** Met le texte entendu en majuscules et enlève la ponctuation (même règle qu'avant). */
export const normalizeTranscript = (raw) => (raw || '').toUpperCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');

/**
 * Vrai si le texte entendu correspond au mot attendu, homophones compris (SEA pour SEE…).
 * @param {string} spoken texte déjà normalisé
 * @param {string} answer mot attendu
 * @param {Record<string, string[]>} homophones table des homophones
 */
export const isCorrectReading = (spoken, answer, homophones = {}) =>
    spoken === answer || Boolean(homophones[answer]?.includes(spoken));
