import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { creerRecepteur } from '../bug-report-receiver.mjs';
import { construireRapport, envoyerParWebhook } from '../../src/services/bugReport';

/*
 * Test de bout en bout du signalement de bugs (issue #28)
 * On démarre le vrai serveur de réception, le jeu lui envoie un rapport avec le vrai fetch,
 * puis on vérifie sur le disque que tout est bien arrivé.
 * C'est la réponse à « comment tester que le rapport a été reçu ? ».
 */

let serveur;
let adresse;
let dossier;

const RAPPORT = construireRapport(
    {
        description: 'Le jeu de calcul se bloque',
        etapes: '1. Battre le boss',
        auteur: 'Léa',
        inclureSauvegarde: true,
        inclureErreurs: true,
    },
    {
        date: new Date('2026-11-27T10:00:00Z'),
        navigateur: 'test',
        ecran: '1280x720',
        adresse: 'http://localhost/',
        langue: 'fr',
        profil: 1,
        sauvegarde: { currentProfile_v1: '1' },
        erreurs: [{ date: '2026-11-27T09:59:00.000Z', source: 'console.error', message: 'Boom' }],
    },
);

beforeAll(async () => {
    dossier = await fs.mkdtemp(path.join(os.tmpdir(), 'bug-reports-'));
    serveur = creerRecepteur(dossier);
    await new Promise((pret) => serveur.listen(0, '127.0.0.1', pret));
    adresse = `http://127.0.0.1:${serveur.address().port}/`;
});

afterAll(async () => {
    await new Promise((fini) => serveur.close(fini));
    await fs.rm(dossier, { recursive: true, force: true });
});

describe('serveur de réception des rapports', () => {
    it('reçoit un rapport complet envoyé par le jeu et le range sur le disque', async () => {
        const capture = new File([new Uint8Array([137, 80, 78, 71])], 'ecran.png', { type: 'image/png' });

        const resultat = await envoyerParWebhook(adresse, RAPPORT, [capture]);
        expect(resultat).toEqual({ ok: true, moyen: 'webhook' });

        const [id] = await fs.readdir(dossier);
        const fichiers = await fs.readdir(path.join(dossier, id));
        expect(fichiers.sort()).toEqual(['2-rapport.json', '3-erreurs.txt', '4-ecran.png', 'payload_json.txt']);

        const rapportRecu = JSON.parse(await fs.readFile(path.join(dossier, id, '2-rapport.json'), 'utf8'));
        expect(rapportRecu.description).toBe('Le jeu de calcul se bloque');
        expect(rapportRecu.sauvegarde).toEqual({ currentProfile_v1: '1' });
        expect(await fs.readFile(path.join(dossier, id, '3-erreurs.txt'), 'utf8')).toContain('Boom');
        expect([...(await fs.readFile(path.join(dossier, id, '4-ecran.png')))]).toEqual([137, 80, 78, 71]);
    });

    it('autorise les appels depuis le navigateur (CORS)', async () => {
        const reponse = await fetch(adresse, { method: 'OPTIONS' });
        expect(reponse.status).toBe(204);
        expect(reponse.headers.get('access-control-allow-origin')).toBe('*');
    });

    it('refuse autre chose qu un envoi', async () => {
        const reponse = await fetch(adresse);
        expect(reponse.status).toBe(405);
    });

    it('répond une erreur claire si le corps est illisible', async () => {
        const reponse = await fetch(adresse, { method: 'POST', body: 'pas un formulaire' });
        expect(reponse.status).toBe(400);
        expect((await reponse.json()).recu).toBe(false);
    });
});
