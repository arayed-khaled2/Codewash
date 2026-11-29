import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { difficulteApi, construireAdresse, versQuestion, chargerQuestions } from '../trivia';
import { melanger } from '../../utils/hasard';

/*
 * Tests du service du quiz (issue #17)
 * On n'appelle jamais Internet : on donne une fausse fonction « envoyer ».
 */

const toujours = (valeur) => () => valeur;

// Une question telle que l'API l'envoie (textes encodés comme dans une URL)
const QUESTION_API = {
    category: 'Science%3A%20Nature',
    question: 'What%20is%202%20%2B%202%3F',
    correct_answer: '4',
    incorrect_answers: ['3', '5', '22'],
};

// Fausse réponse du réseau
const fausseApi =
    (donnees, ok = true) =>
    async () => ({ ok, status: ok ? 200 : 500, json: async () => donnees });

beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('melanger', () => {
    it('garde les mêmes éléments sans modifier la liste de départ', () => {
        const liste = [1, 2, 3, 4];
        const melangee = melanger(liste, toujours(0));
        expect([...melangee].sort()).toEqual([1, 2, 3, 4]);
        expect(liste).toEqual([1, 2, 3, 4]);
    });
});

describe("adresse de l'API", () => {
    it("traduit la difficulté du jeu en difficulté de l'API", () => {
        expect([1, 2, 3, 4, 5, 7].map(difficulteApi)).toEqual(['easy', 'easy', 'medium', 'medium', 'hard', 'hard']);
    });

    it('demande des questions à choix multiples, encodées comme dans une URL', () => {
        expect(construireAdresse(10, 3, 22)).toBe(
            'https://opentdb.com/api.php?amount=10&category=22&type=multiple&difficulty=medium&encode=url3986',
        );
    });
});

describe('versQuestion', () => {
    it('décode les textes et mélange la bonne réponse avec les mauvaises', () => {
        const question = versQuestion(QUESTION_API, toujours(0));
        expect(question.question).toBe('What is 2 + 2?');
        expect(question.categorie).toBe('Science: Nature');
        expect(question.bonneReponse).toBe('4');
        expect([...question.reponses].sort()).toEqual(['22', '3', '4', '5']);
    });
});

describe('chargerQuestions', () => {
    it("renvoie les questions de l'API quand tout va bien", async () => {
        const envoyer = vi.fn(fausseApi({ response_code: 0, results: [QUESTION_API] }));
        const resultat = await chargerQuestions({ nombre: 1, difficulte: 1, envoyer, hasard: toujours(0) });
        // Avec un hasard à 0, la première catégorie pour enfants est choisie (9 : culture générale)
        expect(envoyer).toHaveBeenCalledWith(construireAdresse(1, 1, 9));
        expect(resultat.horsLigne).toBe(false);
        expect(resultat.questions[0].question).toBe('What is 2 + 2?');
    });

    it('sans réseau, le jeu continue avec les questions de secours', async () => {
        const envoyer = async () => {
            throw new Error('Failed to fetch');
        };
        const resultat = await chargerQuestions({ nombre: 5, envoyer, hasard: toujours(0) });
        expect(resultat.horsLigne).toBe(true);
        expect(resultat.questions).toHaveLength(5);
        expect(console.warn).toHaveBeenCalled();
    });

    it("si l'API refuse (trop de demandes, code 5), on utilise aussi les questions de secours", async () => {
        const resultat = await chargerQuestions({
            envoyer: fausseApi({ response_code: 5, results: [] }),
            attendre: async () => {},
        });
        expect(resultat.horsLigne).toBe(true);
        expect(resultat.questions).toHaveLength(10);
    });

    it('si le serveur répond une erreur HTTP, on utilise aussi les questions de secours', async () => {
        const resultat = await chargerQuestions({ envoyer: fausseApi({}, false) });
        expect(resultat.horsLigne).toBe(true);
    });

    it('chaque question de secours contient sa bonne réponse parmi 4 choix', async () => {
        const { questions } = await chargerQuestions({ envoyer: fausseApi({}, false) });
        for (const question of questions) {
            expect(question.reponses).toHaveLength(4);
            expect(question.reponses).toContain(question.bonneReponse);
        }
    });
});

describe("limite de l'API (une demande toutes les 5 secondes)", () => {
    const refus = { ok: false, status: 429 };
    const succes = { ok: true, status: 200, json: async () => ({ response_code: 0, results: [QUESTION_API] }) };

    it("attend 5 secondes puis réessaie une fois quand l'API répond 429", async () => {
        const envoyer = vi.fn().mockResolvedValueOnce(refus).mockResolvedValueOnce(succes);
        const attendre = vi.fn(async () => {});
        const resultat = await chargerQuestions({ nombre: 1, envoyer, attendre, hasard: toujours(0) });
        expect(attendre).toHaveBeenCalledWith(5100);
        expect(envoyer).toHaveBeenCalledTimes(2);
        expect(resultat.horsLigne).toBe(false);
    });

    it("si l'API refuse encore, on joue avec les questions de secours", async () => {
        const envoyer = vi.fn().mockResolvedValue(refus);
        const resultat = await chargerQuestions({ envoyer, attendre: async () => {} });
        expect(envoyer).toHaveBeenCalledTimes(2);
        expect(resultat.horsLigne).toBe(true);
    });
});
