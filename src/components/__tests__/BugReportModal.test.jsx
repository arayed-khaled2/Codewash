// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import BugReportModal from '../modals/BugReportModal';
import BugReportContactSettings from '../drawers/BugReportContactSettings';
import App from '../../App';
import I18nProvider from '../../i18n/I18nProvider';
import { MAX_CAPTURES } from '../../services/bugReport';
import { lireContactBug } from '../../services/storage';
import { enregistrerErreur, reinitialiserJournal } from '../../services/errorLog';
import { preparerLeJeu } from '../../__tests__/preparerLeJeu';

// Fenêtre de signalement de bugs et réglage du contact (issue #28)
preparerLeJeu();

const SANS_CONTACT = () => ({ url: '', email: '' });
const AVEC_SERVEUR = () => ({ url: 'https://bugs.example/hook', email: '' });
const capture = (nom) => new File(['image'], nom, { type: 'image/png' });

const ouvrir = (props = {}) => {
    const onClose = vi.fn();
    const envoyer = props.envoyer ?? vi.fn().mockResolvedValue({ ok: true, moyen: 'webhook' });
    render(
        <BugReportModal isOpen onClose={onClose} profil={2} envoyer={envoyer} lireContact={AVEC_SERVEUR} {...props} />,
    );
    return { onClose, envoyer };
};

const decrire = (texte = 'Le jeu de calcul se bloque après le boss') =>
    fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: texte } });

const envoyerLeFormulaire = () => fireEvent.click(screen.getByRole('button', { name: 'Send the report' }));

beforeEach(() => reinitialiserJournal());
afterEach(() => cleanup());

describe('fenêtre de signalement', () => {
    it("n'affiche rien quand elle est fermée", () => {
        render(<BugReportModal isOpen={false} onClose={() => {}} />);
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('dit au joueur où partira le rapport', () => {
        ouvrir();
        expect(screen.getByText('The report will go to: the bug report server')).toBeTruthy();
        cleanup();
        ouvrir({ lireContact: () => ({ url: '', email: 'prof@ecole.fr' }) });
        expect(screen.getByText('The report will go to: prof@ecole.fr, by email')).toBeTruthy();
        cleanup();
        ouvrir({ lireContact: SANS_CONTACT });
        expect(screen.getByText(/a file on this computer/)).toBeTruthy();
    });

    it('refuse un rapport sans description', () => {
        const { envoyer } = ouvrir();
        envoyerLeFormulaire();
        expect(screen.getByRole('alert').textContent).toMatch(/at least 10 characters/);
        expect(envoyer).not.toHaveBeenCalled();
    });

    it('envoie un rapport complet : description, étapes, auteur, sauvegarde, erreurs et captures', async () => {
        localStorage.setItem('currentProfile_v1', '2');
        enregistrerErreur('Boom', 'console.error');
        const { envoyer } = ouvrir();

        decrire();
        fireEvent.change(screen.getByLabelText(/How can we make it happen again/), { target: { value: '1. Boss' } });
        fireEvent.change(screen.getByLabelText(/Your name or email/), { target: { value: 'Léa' } });
        fireEvent.change(screen.getByLabelText('Add screenshots'), { target: { files: [capture('a.png')] } });
        expect(screen.getByText('Attach the error log (1 errors recorded)')).toBeTruthy();
        envoyerLeFormulaire();

        expect(await screen.findByRole('status')).toHaveProperty('textContent', 'Report sent. Thank you!');
        const [rapport, captures, contact] = envoyer.mock.calls[0];
        expect(rapport.description).toBe('Le jeu de calcul se bloque après le boss');
        expect(rapport.etapes).toBe('1. Boss');
        expect(rapport.auteur).toBe('Léa');
        expect(rapport.environnement.profil).toBe(2);
        expect(rapport.environnement.langue).toBe('en');
        expect(rapport.sauvegarde.currentProfile_v1).toBe('2');
        expect(rapport.erreurs[0].message).toBe('Boom');
        expect(captures.map((f) => f.name)).toEqual(['a.png']);
        expect(contact.url).toBe('https://bugs.example/hook');
    });

    it('respecte les cases décochées', async () => {
        const { envoyer } = ouvrir();
        decrire();
        fireEvent.click(screen.getByLabelText('Attach my game save'));
        fireEvent.click(screen.getByLabelText(/Attach the error log/));
        envoyerLeFormulaire();
        await screen.findByRole('status');
        const [rapport] = envoyer.mock.calls[0];
        expect(rapport.sauvegarde).toBeNull();
        expect(rapport.erreurs).toEqual([]);
    });

    it(`garde au plus ${MAX_CAPTURES} captures, et permet d'en retirer`, () => {
        ouvrir();
        const fichiers = Array.from({ length: MAX_CAPTURES + 2 }, (_, i) => capture(`c${i}.png`));
        fireEvent.change(screen.getByLabelText('Add screenshots'), { target: { files: fichiers } });
        expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(MAX_CAPTURES);
        fireEvent.click(screen.getByRole('button', { name: 'Remove c0.png' }));
        expect(screen.queryByText('c0.png')).toBeNull();
        expect(screen.getByText('c1.png')).toBeTruthy();
    });

    it("affiche l'erreur du serveur et propose d'enregistrer le rapport dans un fichier", async () => {
        const envoyer = vi
            .fn()
            .mockResolvedValueOnce({ ok: false, erreur: 'bugReport.errors.network' })
            .mockResolvedValueOnce({ ok: true, moyen: 'fichier', fichier: 'bug.json' });
        ouvrir({ envoyer });
        decrire();
        envoyerLeFormulaire();

        expect((await screen.findByRole('alert')).textContent).toMatch(/Could not reach the bug report server/);
        fireEvent.click(screen.getByRole('button', { name: 'Save the report in a file instead' }));

        expect((await screen.findByRole('status')).textContent).toContain('bug.json');
        expect(envoyer.mock.calls[1][2]).toEqual({ url: '', email: '' });
    });

    it('explique quoi faire après un envoi par email', async () => {
        ouvrir({ envoyer: vi.fn().mockResolvedValue({ ok: true, moyen: 'email', fichier: 'bug.json' }) });
        decrire();
        envoyerLeFormulaire();
        expect((await screen.findByRole('status')).textContent).toMatch(/Attach the file bug.json/);
    });

    it('se vide quand on la ferme', async () => {
        const { onClose } = ouvrir();
        decrire();
        envoyerLeFormulaire();
        await screen.findByRole('status');
        fireEvent.click(screen.getAllByRole('button', { name: 'Close' })[0]);
        expect(onClose).toHaveBeenCalled();
    });

    it('est traduite', () => {
        render(
            <I18nProvider initialLanguage="fr">
                <BugReportModal isOpen onClose={() => {}} lireContact={SANS_CONTACT} />
            </I18nProvider>,
        );
        expect(screen.getByRole('heading', { name: 'Signaler un bug' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Envoyer le rapport' })).toBeTruthy();
    });
});

describe('le bouton bug du menu principal', () => {
    it('ouvre la fenêtre de signalement', () => {
        render(<App />);
        fireEvent.click(screen.getByRole('button', { name: 'Report a bug' }));
        expect(screen.getByRole('dialog', { name: 'Report a bug' })).toBeTruthy();
    });

    it('sans contact réglé, enregistre le rapport dans un fichier', async () => {
        const avant = { creer: URL.createObjectURL, revoquer: URL.revokeObjectURL };
        URL.createObjectURL = vi.fn(() => 'blob:rapport');
        URL.revokeObjectURL = vi.fn();
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

        render(<App />);
        fireEvent.click(screen.getByRole('button', { name: 'Report a bug' }));
        decrire();
        envoyerLeFormulaire();

        await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/bug-report-.*\.json/));
        URL.createObjectURL = avant.creer;
        URL.revokeObjectURL = avant.revoquer;
    });
});

describe('réglage du contact', () => {
    const remplir = (url, email) => {
        fireEvent.change(screen.getByLabelText('Server address (webhook)'), { target: { value: url } });
        fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    };

    it('enregistre une adresse valide', () => {
        render(<BugReportContactSettings />);
        remplir('https://bugs.example/hook', 'prof@ecole.fr');
        expect(screen.getByRole('status').textContent).toBe('Saved ✓');
        expect(lireContactBug()).toEqual({ url: 'https://bugs.example/hook', email: 'prof@ecole.fr' });
    });

    it('refuse une adresse invalide sans rien enregistrer', () => {
        render(<BugReportContactSettings />);
        remplir('bugs.example', '');
        expect(screen.getByRole('alert').textContent).toMatch(/http:\/\/ or https:\/\//);
        expect(lireContactBug()).toEqual({ url: '', email: '' });
    });

    it('efface le message dès qu on modifie un champ', () => {
        render(<BugReportContactSettings />);
        remplir('', 'faux');
        fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'prof@ecole.fr' } });
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('reprend le réglage déjà enregistré', () => {
        localStorage.setItem('bugReportContact_v1', JSON.stringify({ url: 'https://x.example', email: '' }));
        render(<BugReportContactSettings />);
        expect(screen.getByLabelText('Server address (webhook)').value).toBe('https://x.example');
    });
});
