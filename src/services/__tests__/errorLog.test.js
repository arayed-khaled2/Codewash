import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
    TAILLE_MAX_JOURNAL,
    enregistrerErreur,
    formaterErreurs,
    installerCaptureErreurs,
    lireErreurs,
    reinitialiserJournal,
} from '../errorLog';

// Journal des erreurs joint aux rapports de bug (issue #28)

const DATE = new Date('2026-11-27T10:00:00Z');

// Fausse fenêtre : garde les écouteurs pour pouvoir déclencher les événements à la main
const fausseFenetre = () => {
    const ecouteurs = {};
    return {
        addEventListener: (type, fn) => {
            ecouteurs[type] = fn;
        },
        declencher: (type, evenement) => ecouteurs[type](evenement),
    };
};

beforeEach(() => reinitialiserJournal());

describe('journal des erreurs', () => {
    it('enregistre une erreur avec sa date et sa source', () => {
        enregistrerErreur('Boom', 'test', DATE);
        expect(lireErreurs()).toEqual([{ date: '2026-11-27T10:00:00.000Z', source: 'test', message: 'Boom' }]);
    });

    it('ne garde que les dernières erreurs', () => {
        for (let i = 0; i < TAILLE_MAX_JOURNAL + 5; i++) enregistrerErreur(`erreur ${i}`, 'test');
        const journal = lireErreurs();
        expect(journal).toHaveLength(TAILLE_MAX_JOURNAL);
        expect(journal[0].message).toBe('erreur 5');
    });

    it('donne une copie : modifier le résultat ne change pas le journal', () => {
        enregistrerErreur('Boom', 'test');
        lireErreurs().pop();
        expect(lireErreurs()).toHaveLength(1);
    });

    it('formate une ligne par erreur', () => {
        enregistrerErreur('Boom', 'test', DATE);
        enregistrerErreur('Paf', 'test', DATE);
        expect(formaterErreurs(lireErreurs())).toBe(
            '[2026-11-27T10:00:00.000Z] (test) Boom\n[2026-11-27T10:00:00.000Z] (test) Paf',
        );
    });
});

describe('capture automatique', () => {
    it('capture les erreurs de la page, des promesses et de la console, sans les cacher', () => {
        const fenetre = fausseFenetre();
        const fausseConsole = { error: vi.fn(), warn: vi.fn() };
        const errorOriginal = fausseConsole.error;

        expect(installerCaptureErreurs(fenetre, fausseConsole)).toBe(true);
        fenetre.declencher('error', { message: 'x is not defined' });
        fenetre.declencher('unhandledrejection', { reason: new Error('promesse cassée') });
        fenetre.declencher('unhandledrejection', { reason: 'refus' });
        fausseConsole.error('Sauvegarde illisible', 42);
        fausseConsole.warn('Attention');

        const journal = lireErreurs();
        expect(journal.map((e) => e.source)).toEqual([
            'erreur',
            'promesse',
            'promesse',
            'console.error',
            'console.warn',
        ]);
        expect(journal[0].message).toBe('x is not defined');
        expect(journal[1].message).toContain('promesse cassée');
        expect(journal[2].message).toBe('refus');
        expect(journal[3].message).toBe('Sauvegarde illisible 42');
        // le message s'affiche toujours dans la vraie console
        expect(errorOriginal).toHaveBeenCalledWith('Sauvegarde illisible', 42);
    });

    it("ne s'installe qu'une fois", () => {
        const fausseConsole = { error: vi.fn(), warn: vi.fn() };
        installerCaptureErreurs(fausseFenetre(), fausseConsole);
        expect(installerCaptureErreurs(fausseFenetre(), fausseConsole)).toBe(false);
    });

    it('utilise le message si une erreur n a pas de pile', () => {
        const fenetre = fausseFenetre();
        installerCaptureErreurs(fenetre, { error: vi.fn(), warn: vi.fn() });
        const erreur = new Error('sans pile');
        erreur.stack = '';
        fenetre.declencher('unhandledrejection', { reason: erreur });
        expect(lireErreurs()[0].message).toBe('sans pile');
    });
});
