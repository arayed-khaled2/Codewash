// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, act } from '@testing-library/react';
import DemarrageDuJeu from '../DemarrageDuJeu';
import LoadingScreen from '../ui/LoadingScreen';
import I18nProvider from '../../i18n/I18nProvider';

// Écran de chargement et démarrage du jeu (feature Performance)

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

// Chargement qu'on termine à la main, image par image
const chargementManuel = () => {
    const enAttente = [];
    const charger = () => new Promise((resoudre) => enAttente.push(resoudre));
    const finirUne = async () => {
        await act(async () => enAttente.shift()(true));
    };
    return { charger, finirUne };
};

describe('LoadingScreen', () => {
    it('affiche le pourcentage et le temps restant', () => {
        render(<LoadingScreen fraction={0.42} restantMs={2500} />);
        expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('42');
        expect(screen.getByText(/42%/).textContent).toContain('about 3 s left');
    });

    it('ne promet pas de durée avant de pouvoir l estimer', () => {
        render(<LoadingScreen fraction={0} restantMs={null} />);
        expect(screen.getByText(/0%/).textContent).toContain('Starting...');
    });

    it('est traduit', () => {
        render(
            <I18nProvider initialLanguage="fr">
                <LoadingScreen fraction={0.5} restantMs={1000} />
            </I18nProvider>,
        );
        expect(screen.getByText(/50 %/).textContent).toContain('encore environ 1 s');
    });
});

describe('DemarrageDuJeu', () => {
    it('montre le chargement qui avance, puis le jeu une fois tout chargé', async () => {
        vi.spyOn(console, 'info').mockImplementation(() => {});
        const { charger, finirUne } = chargementManuel();
        render(
            <DemarrageDuJeu ressources={['a.png', 'b.png']} charger={charger}>
                <p>Le jeu</p>
            </DemarrageDuJeu>,
        );

        expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
        expect(screen.queryByText('Le jeu')).toBeNull();

        await finirUne();
        expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50');

        await finirUne();
        expect(await screen.findByText('Le jeu')).toBeTruthy();
        expect(screen.queryByRole('progressbar')).toBeNull();
        expect(console.info).toHaveBeenCalledWith(expect.stringContaining('Jeu prêt en'));
    });

    it('démarre quand même le jeu si le chargement est trop long', async () => {
        vi.useFakeTimers();
        const jamais = () => new Promise(() => {});
        render(
            <DemarrageDuJeu ressources={['lent.png']} charger={jamais} delaiMax={3000}>
                <p>Le jeu</p>
            </DemarrageDuJeu>,
        );
        expect(screen.queryByText('Le jeu')).toBeNull();

        await act(async () => vi.advanceTimersByTime(3000));
        expect(screen.getByText('Le jeu')).toBeTruthy();
    });

    it("n'écrit plus rien une fois retiré de l'écran", async () => {
        vi.spyOn(console, 'info').mockImplementation(() => {});
        const { charger, finirUne } = chargementManuel();
        const { unmount } = render(
            <DemarrageDuJeu ressources={['a.png']} charger={charger}>
                <p>Le jeu</p>
            </DemarrageDuJeu>,
        );
        unmount();
        await finirUne();
        expect(screen.queryByText('Le jeu')).toBeNull();
    });
});
