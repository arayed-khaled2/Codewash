// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { preparerLeJeu } from './preparerLeJeu';
import App from '../App';

/*
 * Le quiz dans le vrai jeu (issue #17)
 * Le sujet demande que le reste du jeu marche toujours avec ce nouveau mini-jeu,
 * même s'il n'est pas relié aux niveaux et aux succès.
 */

preparerLeJeu();

describe('le quiz dans le jeu', () => {
    it('la carte du quiz est dans le carrousel et ouvre le quiz, même sans Internet', async () => {
        vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Failed to fetch'));
        render(<App />);
        fireEvent.click(screen.getByText('Trivia'));
        fireEvent.click(screen.getByText('Play!'));
        expect(await screen.findByText('No internet: playing with built-in questions.')).toBeTruthy();
        fireEvent.click(screen.getByText('Quit'));
        expect(screen.queryByText('No internet: playing with built-in questions.')).toBeNull();
    });

    it("le quiz n'est pas compté dans les compétences (niveaux, succès)", () => {
        render(<App />);
        const { skills } = JSON.parse(localStorage.getItem('heroSkills_v23_p1'));
        expect(Object.keys(skills)).not.toContain('trivia');
    });
});
