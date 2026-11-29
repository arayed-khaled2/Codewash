/*
 * Logique d'une partie de quiz (issue #17)
 * Fonctions pures : elles reçoivent une partie et renvoient une nouvelle partie,
 * sans toucher à l'écran ni au réseau. Testées dans src/logic/__tests__/quiz.test.js.
 */

export const NOMBRE_DE_QUESTIONS = 10;

// Une nouvelle partie, à partir d'une liste de questions (voir services/trivia.js)
export const creerPartie = (questions) => ({ questions, indice: 0, score: 0, historique: [] });

export const estTerminee = (partie) => partie.indice >= partie.questions.length;

export const questionActuelle = (partie) => partie.questions[partie.indice];

// Le joueur choisit une réponse : on note si elle est juste et on passe à la question suivante
export const repondre = (partie, reponse) => {
    if (estTerminee(partie)) return { partie, juste: false };
    const juste = reponse === questionActuelle(partie).bonneReponse;
    return {
        juste,
        partie: {
            ...partie,
            indice: partie.indice + 1,
            score: juste ? partie.score + 1 : partie.score,
            historique: [...partie.historique, { reponse, juste }],
        },
    };
};

// De 0 à 3 étoiles selon le pourcentage de bonnes réponses
export const etoiles = (partie) => {
    const reussite = partie.score / partie.questions.length;
    if (reussite >= 0.8) return 3;
    if (reussite >= 0.5) return 2;
    if (reussite > 0) return 1;
    return 0;
};
