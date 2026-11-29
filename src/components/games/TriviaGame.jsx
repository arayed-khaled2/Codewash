import { useEffect, useState } from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import { chargerQuestions as chargerDepuisApi } from '../../services/trivia';
import { creerPartie, estTerminee, questionActuelle, repondre, etoiles, NOMBRE_DE_QUESTIONS } from '../../logic/quiz';

/*
 * Écran du quiz (issue #17), affiché par-dessus le carrousel.
 * Le chargement des questions est injecté (chargerQuestions) : les tests
 * donnent de fausses questions au lieu d'appeler Internet.
 */

const BOUTON = 'rounded-lg border-b-4 px-4 py-3 text-2xl transition-transform active:translate-y-1';

// Message après une réponse : bravo, ou la bonne réponse
const Retour = ({ dernier, t }) => {
    if (!dernier) return <p className="h-8" />;
    return dernier.juste ? (
        <p className="h-8 text-2xl text-green-400">{t('trivia.correct')}</p>
    ) : (
        <p className="h-8 text-2xl text-red-400">{t('trivia.wrong', { answer: dernier.bonneReponse })}</p>
    );
};

// Écran de fin : étoiles et score
const Fin = ({ partie, t, onRejouer }) => (
    <div className="flex flex-col items-center gap-4">
        <h3 className="text-4xl text-yellow-400">{t('trivia.finished')}</h3>
        <p className="text-5xl">
            {'⭐'.repeat(etoiles(partie))}
            {'☆'.repeat(3 - etoiles(partie))}
        </p>
        <p className="text-3xl">{t('trivia.score', { score: partie.score, total: partie.questions.length })}</p>
        <button
            type="button"
            onClick={onRejouer}
            className={`${BOUTON} bg-green-600 border-green-800 hover:bg-green-500`}
        >
            {t('trivia.playAgain')}
        </button>
    </div>
);

// Une question et ses 4 réponses
const Question = ({ partie, t, onChoisir }) => {
    const question = questionActuelle(partie);
    return (
        <div className="flex flex-col gap-4">
            <p className="text-xl text-sky-300">
                {question.categorie} ·{' '}
                {t('trivia.progress', { current: partie.indice + 1, total: partie.questions.length })}
            </p>
            <h3 className="text-3xl leading-tight">{question.question}</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {question.reponses.map((reponse) => (
                    <button
                        key={reponse}
                        type="button"
                        onClick={() => onChoisir(reponse)}
                        className={`${BOUTON} bg-sky-700 border-sky-900 hover:bg-sky-600`}
                    >
                        {reponse}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default function TriviaGame({ onQuitter, difficulte = 1, chargerQuestions = chargerDepuisApi }) {
    const { t } = useTranslation();
    const [partie, setPartie] = useState(null);
    const [horsLigne, setHorsLigne] = useState(false);
    const [dernier, setDernier] = useState(null);
    const [numeroPartie, setNumeroPartie] = useState(0);

    // Charge les questions à l'ouverture, et à chaque nouvelle partie
    useEffect(() => {
        let annule = false;
        chargerQuestions({ nombre: NOMBRE_DE_QUESTIONS, difficulte }).then((resultat) => {
            if (annule) return;
            setPartie(creerPartie(resultat.questions));
            setHorsLigne(resultat.horsLigne);
            setDernier(null);
        });
        return () => {
            annule = true;
        };
    }, [chargerQuestions, difficulte, numeroPartie]);

    const choisir = (reponse) => {
        const resultat = repondre(partie, reponse);
        setDernier({ juste: resultat.juste, bonneReponse: questionActuelle(partie).bonneReponse });
        setPartie(resultat.partie);
    };

    const rejouer = () => {
        setPartie(null);
        setNumeroPartie((numero) => numero + 1);
    };

    let contenu = <p className="text-2xl">{t('trivia.loading')}</p>;
    if (partie && estTerminee(partie)) contenu = <Fin partie={partie} t={t} onRejouer={rejouer} />;
    else if (partie) contenu = <Question partie={partie} t={t} onChoisir={choisir} />;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4" role="dialog">
            <div className="w-full max-w-2xl rounded-2xl border-4 border-yellow-500 bg-stone-900 p-6 text-white shadow-[0_0_30px_rgba(255,215,0,0.4)]">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-4xl text-yellow-400">{t('trivia.title')}</h2>
                    <button
                        type="button"
                        onClick={onQuitter}
                        className={`${BOUTON} bg-stone-700 border-stone-900 hover:bg-stone-600`}
                    >
                        {t('trivia.quit')}
                    </button>
                </div>
                {horsLigne && <p className="mb-3 text-lg text-orange-300">{t('trivia.offline')}</p>}
                <Retour dernier={dernier} t={t} />
                {contenu}
            </div>
        </div>
    );
}

// N'affiche le quiz (et ne charge les questions) que lorsqu'il est ouvert
export const FenetreQuiz = ({ ouvert, ...props }) => (ouvert ? <TriviaGame {...props} /> : null);
