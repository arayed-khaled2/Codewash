import { melanger, choisirAuHasard } from '../utils/hasard';
import QUESTIONS_DE_SECOURS from './questionsDeSecours.json';

/*
 * Questions du quiz, chargées depuis l'API Open Trivia DB (issue #17)
 * Documentation de l'API : https://opentdb.com/api_config.php
 *
 * Le réseau (envoyer) et le hasard sont injectés : dans les tests, on donne
 * une fausse réponse d'API au lieu d'appeler Internet.
 * Sans réseau, ou si l'API refuse, on joue avec des questions de secours.
 */

export const ADRESSE_API = 'https://opentdb.com/api.php';

// Catégories de l'API adaptées à des enfants : culture générale, sciences et nature, géographie, animaux.
// Sans filtre, l'API pose aussi des questions sur des jeux vidéo et des films pour adultes.
export const CATEGORIES_POUR_ENFANTS = [9, 17, 22, 27];

// Difficulté du jeu (1 à 7) → difficulté de l'API (easy, medium, hard)
export const difficulteApi = (difficulte) => {
    if (difficulte <= 2) return 'easy';
    if (difficulte <= 4) return 'medium';
    return 'hard';
};

export const construireAdresse = (nombre, difficulte, categorie) =>
    `${ADRESSE_API}?amount=${nombre}&category=${categorie}&type=multiple&difficulty=${difficulteApi(difficulte)}&encode=url3986`;

// Transforme une question de l'API en question du jeu, avec les réponses mélangées
export const versQuestion = (brute, hasard = Math.random) => {
    const bonneReponse = decodeURIComponent(brute.correct_answer);
    const mauvaises = brute.incorrect_answers.map((reponse) => decodeURIComponent(reponse));
    return {
        question: decodeURIComponent(brute.question),
        categorie: decodeURIComponent(brute.category),
        bonneReponse,
        reponses: melanger([bonneReponse, ...mauvaises], hasard),
    };
};

// Questions de secours, mélangées, au même format que celles de l'API
export const questionsDeSecours = (nombre, hasard = Math.random) =>
    melanger(QUESTIONS_DE_SECOURS, hasard)
        .slice(0, nombre)
        .map((brute) => versQuestion(brute, hasard));

// L'API n'accepte qu'une demande toutes les 5 secondes par ordinateur
export const ATTENTE_ENTRE_DEMANDES = 5100;
const attendreVraiment = (ms) => new Promise((resoudre) => setTimeout(resoudre, ms));

// Une demande à l'API : renvoie les questions brutes, ou null si l'API demande d'attendre
const demander = async (envoyer, adresse) => {
    const reponse = await envoyer(adresse);
    if (reponse.status === 429) return null;
    if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
    const donnees = await reponse.json();
    if (donnees.response_code === 5) return null;
    if (donnees.response_code !== 0) throw new Error(`code de l'API ${donnees.response_code}`);
    return donnees.results;
};

// Charge des questions depuis l'API. Si l'API demande d'attendre, on réessaie une fois 5 secondes plus tard.
// En cas de problème, on renvoie les questions de secours.
export const chargerQuestions = async ({
    nombre = 10,
    difficulte = 1,
    envoyer = fetch,
    hasard = Math.random,
    attendre = attendreVraiment,
} = {}) => {
    try {
        const adresse = construireAdresse(nombre, difficulte, choisirAuHasard(CATEGORIES_POUR_ENFANTS, hasard));
        let brutes = await demander(envoyer, adresse);
        if (brutes === null) {
            await attendre(ATTENTE_ENTRE_DEMANDES);
            brutes = await demander(envoyer, adresse);
        }
        if (brutes === null) throw new Error("l'API demande encore d'attendre (HTTP 429)");
        return { questions: brutes.map((brute) => versQuestion(brute, hasard)), horsLigne: false };
    } catch (erreur) {
        console.warn('Quiz : API indisponible, questions de secours utilisées.', erreur.message);
        return { questions: questionsDeSecours(nombre, hasard), horsLigne: true };
    }
};
