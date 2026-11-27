// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from '../../App';
import {
    MIC_MESSAGES,
    SPEECH_LANG,
    createSpeechRecognition,
    getMicErrorMessage,
    isCorrectReading,
    isSpeechRecognitionAvailable,
    normalizeTranscript,
} from '../speechRecognition';

/*
 * Tests du micro (issue #16, DEBT-07, DEBT-13)
 * On ne touche jamais au vrai micro : on passe un faux objet `win` aux fonctions.
 */

class FausseReconnaissance {}

describe('getMicErrorMessage', () => {
    it("affiche un message clair pour l'erreur réseau (DEBT-13)", () => {
        expect(getMicErrorMessage('network')).toBe(MIC_MESSAGES.network);
    });

    it('affiche un message quand la permission est refusée', () => {
        expect(getMicErrorMessage('not-allowed')).toBe(MIC_MESSAGES.notAllowed);
        expect(getMicErrorMessage('service-not-allowed')).toBe(MIC_MESSAGES.notAllowed);
    });

    it("affiche un message quand il n'y a pas de micro", () => {
        expect(getMicErrorMessage('audio-capture')).toBe(MIC_MESSAGES.noMicrophone);
    });

    it("ne dérange pas le joueur quand il n'a juste rien dit", () => {
        expect(getMicErrorMessage('no-speech')).toBeNull();
        expect(getMicErrorMessage('aborted')).toBeNull();
    });

    it('affiche un message générique pour une erreur inconnue', () => {
        expect(getMicErrorMessage('erreur-bizarre')).toBe(MIC_MESSAGES.unknown);
    });
});

describe('isSpeechRecognitionAvailable', () => {
    it('reconnaît la version Chrome (webkit) et la version standard', () => {
        expect(isSpeechRecognitionAvailable({ webkitSpeechRecognition: FausseReconnaissance })).toBe(true);
        expect(isSpeechRecognitionAvailable({ SpeechRecognition: FausseReconnaissance })).toBe(true);
    });

    it("répond non si le navigateur ne sait pas faire ou s'il n'y a pas de fenêtre", () => {
        expect(isSpeechRecognitionAvailable({})).toBe(false);
        expect(isSpeechRecognitionAvailable(undefined)).toBe(false);
    });

    it('répond non dans jsdom (lit window par défaut)', () => {
        expect(isSpeechRecognitionAvailable()).toBe(false);
    });
});

describe('createSpeechRecognition', () => {
    it('crée un micro en écoute continue dans la bonne langue', () => {
        const micro = createSpeechRecognition({ webkitSpeechRecognition: FausseReconnaissance });
        expect(micro).toBeInstanceOf(FausseReconnaissance);
        expect(micro.lang).toBe(SPEECH_LANG);
        expect(micro.continuous).toBe(true);
    });

    it('préfère la version standard et accepte une autre langue', () => {
        class Standard {}
        const micro = createSpeechRecognition(
            { SpeechRecognition: Standard, webkitSpeechRecognition: FausseReconnaissance },
            'fr-FR',
        );
        expect(micro).toBeInstanceOf(Standard);
        expect(micro.lang).toBe('fr-FR');
    });

    it('renvoie null si le navigateur ne sait pas faire', () => {
        expect(createSpeechRecognition({})).toBeNull();
    });
});

describe('normalizeTranscript', () => {
    it('met en majuscules et enlève la ponctuation', () => {
        expect(normalizeTranscript('hello!')).toBe('HELLO');
        expect(normalizeTranscript('c.a,t')).toBe('CAT');
    });

    it('supporte un texte vide', () => {
        expect(normalizeTranscript(undefined)).toBe('');
    });
});

describe('isCorrectReading', () => {
    const homophones = { SEE: ['SEA', 'C'] };

    it('accepte le bon mot et ses homophones', () => {
        expect(isCorrectReading('SEE', 'SEE', homophones)).toBe(true);
        expect(isCorrectReading('SEA', 'SEE', homophones)).toBe(true);
    });

    it('refuse un autre mot, même sans table des homophones', () => {
        expect(isCorrectReading('TREE', 'SEE', homophones)).toBe(false);
        expect(isCorrectReading('TREE', 'SEE')).toBe(false);
    });
});

describe('le joueur est prévenu dans le jeu (DEBT-13)', () => {
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("affiche un message si le micro n'existe pas, au lieu de ne rien faire", () => {
        localStorage.clear();
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
        window.HTMLMediaElement.prototype.pause = vi.fn();

        render(<App />);
        fireEvent.click(screen.getByText('Enchant!'));

        // Le message est traduit (issue #27) : en anglais par défaut
        expect(screen.getByRole('alert').textContent).toBe('Mic not available here. Try Chrome or Edge.');
    });
});
