/*
 * Reconnaissance vocale du jeu de lecture (issue #16, DEBT-07, DEBT-12, DEBT-13)
 *
 * Avant, tout ce code était mélangé dans App.jsx et les erreurs du micro
 * finissaient seulement dans la console : le joueur ne voyait rien.
 * Ici on garde uniquement des fonctions simples, sans état React, pour pouvoir
 * les tester avec un faux navigateur (on leur passe `win` au lieu de lire `window`).
 */

// Langue écoutée par le micro. À brancher sur la langue du jeu avec la feature Traduction (DEBT-11).
export const SPEECH_LANG = 'en-US';

// Textes affichés sous le mot à lire. Regroupés ici pour être traduits plus tard (DEBT-11).
export const MIC_MESSAGES = {
    unavailable: 'Mic not available here. Try Chrome or Edge.',
    network: 'Voice service unreachable. Check your internet connection.',
    notAllowed: 'Mic permission denied.',
    noMicrophone: 'No microphone found.',
    startFailed: 'Could not start the mic. Tap to retry.',
    unknown: 'Mic error. Tap to retry.',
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
 * Donne le message à afficher pour une erreur du micro.
 * @param {string} errorCode valeur de `event.error` (ex. 'network')
 * @returns {string|null} le message, ou null si l'erreur est sans gravité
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
