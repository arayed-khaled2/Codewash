// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { I18nContext } from '../../../i18n/context';
import TriviaGame, { FenetreQuiz } from '../TriviaGame';
import TriviaCard from '../TriviaCard';

/*
 * Tests de l'écran et de la carte du quiz (issue #17)
 * Fausse traduction : t('cle', valeurs) renvoie la clé (et les valeurs), pour tester
 * l'écran sans dépendre des textes anglais ou français.
 */

const fauxT = (cle, valeurs) => (valeurs ? `${cle} ${JSON.stringify(valeurs)}` : cle);
const avecTraduction = (composant) => <I18nContext.Provider value={{ t: fauxT }}>{composant}</I18nContext.Provider>;
const afficher = (composant) => render(avecTraduction(composant));

const QUESTIONS = [
    { question: 'Q1 ?', categorie: 'Animals', bonneReponse: 'A1', reponses: ['A1', 'B1', 'C1', 'D1'] },
    { question: 'Q2 ?', categorie: 'Science', bonneReponse: 'A2', reponses: ['B2', 'A2', 'C2', 'D2'] },
];
const fauxChargement = (horsLigne = false) => vi.fn(async () => ({ questions: QUESTIONS, horsLigne }));

afterEach(cleanup);

describe('TriviaGame', () => {
    it('affiche le chargement, puis la première question', async () => {
        const chargerQuestions = fauxChargement();
        afficher(<TriviaGame onQuitter={() => {}} chargerQuestions={chargerQuestions} />);
        expect(screen.getByText('trivia.loading')).toBeTruthy();
        expect(await screen.findByText('Q1 ?')).toBeTruthy();
        expect(chargerQuestions).toHaveBeenCalledWith({ nombre: 10, difficulte: 1 });
    });

    it('une bonne réponse est félicitée, et on passe à la question suivante', async () => {
        afficher(<TriviaGame onQuitter={() => {}} chargerQuestions={fauxChargement()} />);
        fireEvent.click(await screen.findByText('A1'));
        expect(screen.getByText('trivia.correct')).toBeTruthy();
        expect(screen.getByText('Q2 ?')).toBeTruthy();
    });

    it('une mauvaise réponse montre la bonne réponse', async () => {
        afficher(<TriviaGame onQuitter={() => {}} chargerQuestions={fauxChargement()} />);
        fireEvent.click(await screen.findByText('B1'));
        expect(screen.getByText('trivia.wrong {"answer":"A1"}')).toBeTruthy();
    });

    it('prévient le joueur quand il joue sans Internet', async () => {
        afficher(<TriviaGame onQuitter={() => {}} chargerQuestions={fauxChargement(true)} />);
        expect(await screen.findByText('trivia.offline')).toBeTruthy();
    });

    it('affiche le score à la fin, puis permet de rejouer ou de quitter', async () => {
        const chargerQuestions = fauxChargement();
        const onQuitter = vi.fn();
        afficher(<TriviaGame onQuitter={onQuitter} chargerQuestions={chargerQuestions} />);
        fireEvent.click(await screen.findByText('A1'));
        fireEvent.click(screen.getByText('C2'));
        expect(screen.getByText('trivia.finished')).toBeTruthy();
        expect(screen.getByText('trivia.score {"score":1,"total":2}')).toBeTruthy();

        fireEvent.click(screen.getByText('trivia.playAgain'));
        expect(await screen.findByText('Q1 ?')).toBeTruthy();
        expect(chargerQuestions).toHaveBeenCalledTimes(2);

        fireEvent.click(screen.getByText('trivia.quit'));
        expect(onQuitter).toHaveBeenCalledTimes(1);
    });

    it("fermé, le quiz n'est pas affiché et ne charge rien", () => {
        const chargerQuestions = fauxChargement();
        afficher(<FenetreQuiz ouvert={false} onQuitter={() => {}} chargerQuestions={chargerQuestions} />);
        expect(screen.queryByText('trivia.title')).toBeNull();
        expect(chargerQuestions).not.toHaveBeenCalled();
    });
});

describe('TriviaCard', () => {
    it('le bouton Jouer ne marche que sur la carte du centre', () => {
        const onJouer = vi.fn();
        const { rerender } = afficher(<TriviaCard isCenter={false} onJouer={onJouer} />);
        fireEvent.click(screen.getByText('trivia.play'));
        expect(onJouer).not.toHaveBeenCalled();

        rerender(avecTraduction(<TriviaCard isCenter onJouer={onJouer} />));
        fireEvent.click(screen.getByText('trivia.play'));
        expect(onJouer).toHaveBeenCalledTimes(1);
    });
});
