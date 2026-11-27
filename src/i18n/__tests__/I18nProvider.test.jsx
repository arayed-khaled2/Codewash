// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from '../../App';
import I18nProvider from '../I18nProvider';
import { useTranslation } from '../useTranslation';
import { preparerLeJeu } from '../../__tests__/preparerLeJeu';

// Changement de langue dans le vrai jeu (issue #27)
preparerLeJeu();

const titre = () => screen.getAllByRole('heading', { level: 1 })[0].textContent;

const ouvrirLeMenuDesLangues = () => fireEvent.click(screen.getByRole('button', { name: /^(Language|Langue)$/ }));

describe('choisir la langue', () => {
    it('le jeu démarre en anglais par défaut', () => {
        render(
            <I18nProvider>
                <App />
            </I18nProvider>,
        );
        expect(titre()).toBe('Level Up!');
        expect(screen.getByRole('button', { name: 'Calculate!' })).toBeTruthy();
    });

    it('le bouton du menu principal affiche toutes les langues', () => {
        render(
            <I18nProvider initialLanguage="en">
                <App />
            </I18nProvider>,
        );
        ouvrirLeMenuDesLangues();
        expect(screen.getByRole('dialog', { name: 'Language' })).toBeTruthy();
        expect(screen.getByRole('button', { name: /English/ })).toBeTruthy();
        expect(screen.getByRole('button', { name: /Français/ })).toBeTruthy();
    });

    it('choisir Français traduit le jeu, ferme le menu et sauvegarde le choix', () => {
        render(
            <I18nProvider initialLanguage="en">
                <App />
            </I18nProvider>,
        );
        ouvrirLeMenuDesLangues();
        fireEvent.click(screen.getByRole('button', { name: /Français/ }));

        expect(titre()).toBe('Level Up !');
        expect(screen.getByRole('button', { name: 'Calculer !' })).toBeTruthy();
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(localStorage.getItem('language_v1')).toBe('fr');
        expect(document.documentElement.lang).toBe('fr');
    });

    it('la langue choisie est gardée au prochain lancement', () => {
        localStorage.setItem('language_v1', 'fr');
        render(
            <I18nProvider>
                <App />
            </I18nProvider>,
        );
        expect(titre()).toBe('Level Up !');
    });

    it('recliquer sur le bouton ferme le menu sans changer la langue', () => {
        render(
            <I18nProvider initialLanguage="en">
                <App />
            </I18nProvider>,
        );
        ouvrirLeMenuDesLangues();
        ouvrirLeMenuDesLangues();
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(titre()).toBe('Level Up!');
    });

    it('le message du micro est traduit', () => {
        render(
            <I18nProvider initialLanguage="fr">
                <App />
            </I18nProvider>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Enchanter !' }));
        expect(screen.getByRole('alert').textContent).toBe('Micro indisponible ici. Essaie Chrome ou Edge.');
    });
});

describe('setLanguage', () => {
    const Bouton = ({ code }) => {
        const { language, setLanguage } = useTranslation();
        return <button onClick={() => setLanguage(code)}>{language}</button>;
    };

    it('ignore une langue qui n existe pas', () => {
        render(
            <I18nProvider initialLanguage="fr">
                <Bouton code="xx" />
            </I18nProvider>,
        );
        fireEvent.click(screen.getByRole('button'));
        expect(screen.getByRole('button').textContent).toBe('fr');
        expect(localStorage.getItem('language_v1')).toBeNull();
        cleanup();
    });

    it('sans I18nProvider, un composant reste en anglais sans planter', () => {
        render(<Bouton code="fr" />);
        fireEvent.click(screen.getByRole('button'));
        expect(screen.getByRole('button').textContent).toBe('en');
    });
});
