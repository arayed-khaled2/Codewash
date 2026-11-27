// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    CONTACT_DU_BUILD,
    collecterContexte,
    construireFormData,
    construireRapport,
    contactEffectif,
    envoyerParWebhook,
    envoyerRapport,
    lienEmail,
    lireEnDataUrl,
    lireSauvegardeComplete,
    moyenEnvoi,
    nomFichierRapport,
    resumeRapport,
    telechargerRapport,
    validerContact,
    validerFormulaire,
} from '../bugReport';
import { CLES, ecrireContactBug } from '../storage';
import { enregistrerErreur, reinitialiserJournal } from '../errorLog';

// Signalement de bugs : construction et envoi du rapport (issue #28)

const FORMULAIRE = {
    description: '  Le jeu de calcul se bloque  ',
    etapes: '1. Battre le boss',
    auteur: 'Léa',
    inclureSauvegarde: true,
    inclureErreurs: true,
};

const CONTEXTE = {
    date: new Date('2026-11-27T10:00:00Z'),
    navigateur: 'Navigateur de test',
    ecran: '1280x720',
    adresse: 'http://localhost/',
    langue: 'fr',
    profil: 2,
    sauvegarde: { currentProfile_v1: '2' },
    erreurs: [{ date: '2026-11-27T09:59:00.000Z', source: 'console.error', message: 'Boom' }],
};

const rapport = () => construireRapport(FORMULAIRE, CONTEXTE);
const capture = (nom = 'ecran.png') => new File(['image'], nom, { type: 'image/png' });

beforeEach(() => {
    localStorage.clear();
    reinitialiserJournal();
});

afterEach(() => vi.restoreAllMocks());

describe('contact', () => {
    it('le contact du build a toujours une adresse et un email (vides si pas de .env)', () => {
        expect(typeof CONTACT_DU_BUILD.url).toBe('string');
        expect(typeof CONTACT_DU_BUILD.email).toBe('string');
    });

    it('prend le réglage du jeu en priorité, puis celui du build', () => {
        const build = { url: 'https://build.example/hook', email: 'build@example.com' };
        expect(contactEffectif({ url: '', email: '' }, build)).toEqual(build);
        expect(contactEffectif({ url: 'https://jeu.example', email: '' }, build).url).toBe('https://jeu.example');
    });

    it('lit le réglage sauvegardé dans le jeu', () => {
        ecrireContactBug({ url: ' https://jeu.example ', email: '' });
        expect(contactEffectif().url).toBe('https://jeu.example');
    });

    it("choisit le moyen d'envoi selon ce qui est réglé", () => {
        expect(moyenEnvoi({ url: 'https://x.example', email: 'a@b.fr' })).toBe('webhook');
        expect(moyenEnvoi({ url: '', email: 'a@b.fr' })).toBe('email');
        expect(moyenEnvoi({ url: '', email: '' })).toBe('fichier');
    });

    it('valide le contact', () => {
        expect(validerContact({ url: '', email: '' })).toBeNull();
        expect(validerContact({ url: 'https://x.example/hook', email: 'prof@ecole.fr' })).toBeNull();
        expect(validerContact({ url: 'ftp://x', email: '' })).toBe('bugReport.errors.url');
        expect(validerContact({ url: '', email: 'pas-un-email' })).toBe('bugReport.errors.email');
    });
});

describe('rapport', () => {
    it('refuse une description trop courte', () => {
        expect(validerFormulaire({ description: '  bug  ' })).toBe('bugReport.errors.description');
        expect(validerFormulaire({ description: 'Le jeu se bloque' })).toBeNull();
    });

    it('contient la description, l environnement, la sauvegarde et les erreurs', () => {
        const r = rapport();
        expect(r.description).toBe('Le jeu de calcul se bloque');
        expect(r.date).toBe('2026-11-27T10:00:00.000Z');
        expect(r.jeu.nom).toBeTruthy();
        expect(r.environnement).toEqual({
            navigateur: 'Navigateur de test',
            ecran: '1280x720',
            adresse: 'http://localhost/',
            langue: 'fr',
            profil: 2,
        });
        expect(r.sauvegarde).toEqual({ currentProfile_v1: '2' });
        expect(r.erreurs).toHaveLength(1);
    });

    it('n envoie ni la sauvegarde ni les erreurs si le joueur décoche', () => {
        const r = construireRapport({ ...FORMULAIRE, inclureSauvegarde: false, inclureErreurs: false }, CONTEXTE);
        expect(r.sauvegarde).toBeNull();
        expect(r.erreurs).toEqual([]);
    });

    it('copie la sauvegarde du jeu, sans l adresse du serveur des rapports', () => {
        localStorage.setItem('currentProfile_v1', '1');
        ecrireContactBug({ url: 'https://secret.example', email: '' });
        expect(lireSauvegardeComplete()).toEqual({ currentProfile_v1: '1' });
        expect(Object.keys(lireSauvegardeComplete())).not.toContain(CLES.contactBug);
    });

    it('collecte le contexte du navigateur et le journal d erreurs', () => {
        enregistrerErreur('Boom', 'test');
        const contexte = collecterContexte({ langue: 'en', profil: 1 });
        expect(contexte.langue).toBe('en');
        expect(contexte.navigateur).toBe(navigator.userAgent);
        expect(contexte.ecran).toMatch(/^\d+x\d+$/);
        expect(contexte.erreurs[0].message).toBe('Boom');
        expect(contexte.date).toBeInstanceOf(Date);
    });

    it('résume le rapport en un message court', () => {
        const long = construireRapport({ ...FORMULAIRE, description: 'x'.repeat(5000) }, CONTEXTE);
        expect(resumeRapport(rapport())).toContain('Le jeu de calcul se bloque');
        expect(resumeRapport(long).length).toBe(1900);
    });

    it('donne un nom de fichier sans caractères interdits', () => {
        expect(nomFichierRapport(rapport())).toBe('bug-report-2026-11-27T10-00-00-000Z.json');
    });
});

describe('envoi au serveur', () => {
    it('envoie un message et les fichiers, au format des webhooks Discord', async () => {
        const donnees = construireFormData(rapport(), [capture('a.png'), capture('b.png')]);
        expect(JSON.parse(donnees.get('payload_json')).content).toContain('Le jeu de calcul se bloque');
        expect(donnees.get('files[0]').name).toBe('rapport.json');
        expect(JSON.parse(await donnees.get('files[0]').text()).auteur).toBe('Léa');
        expect(donnees.get('files[1]').name).toBe('erreurs.txt');
        expect(await donnees.get('files[1]').text()).toContain('Boom');
        expect(donnees.get('files[2]').name).toBe('a.png');
        expect(donnees.get('files[3]').name).toBe('b.png');
    });

    it('fonctionne sans capture', () => {
        expect(construireFormData(rapport()).get('files[2]')).toBeNull();
    });

    it('renvoie ok quand le serveur accepte', async () => {
        const fetchFn = vi.fn().mockResolvedValue({ ok: true, status: 200 });
        const resultat = await envoyerParWebhook('https://x.example/hook', rapport(), [], fetchFn);
        expect(resultat).toEqual({ ok: true, moyen: 'webhook' });
        expect(fetchFn).toHaveBeenCalledWith('https://x.example/hook', expect.objectContaining({ method: 'POST' }));
    });

    it('signale un refus du serveur', async () => {
        const fetchFn = vi.fn().mockResolvedValue({ ok: false, status: 500 });
        expect(await envoyerParWebhook('https://x.example', rapport(), [], fetchFn)).toEqual({
            ok: false,
            erreur: 'bugReport.errors.server',
            statut: 500,
        });
    });

    it('signale une coupure réseau sans planter', async () => {
        const fetchFn = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
        expect(await envoyerParWebhook('https://x.example', rapport(), [], fetchFn)).toEqual({
            ok: false,
            erreur: 'bugReport.errors.network',
        });
    });
});

describe('téléchargement et email', () => {
    it('télécharge un fichier JSON qui contient aussi les captures', async () => {
        // jsdom ne connaît pas URL.createObjectURL : on le remplace le temps du test
        let contenu;
        const avant = { creer: URL.createObjectURL, revoquer: URL.revokeObjectURL };
        URL.createObjectURL = vi.fn((blob) => {
            contenu = blob;
            return 'blob:rapport';
        });
        URL.revokeObjectURL = vi.fn();
        const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        const lire = vi.fn().mockResolvedValue('data:image/png;base64,AAA');

        const nom = await telechargerRapport(rapport(), [capture()], lire);

        expect(nom).toBe('bug-report-2026-11-27T10-00-00-000Z.json');
        expect(clic).toHaveBeenCalled();
        const json = JSON.parse(await contenu.text());
        expect(json.captures).toEqual([{ nom: 'ecran.png', contenu: 'data:image/png;base64,AAA' }]);
        expect(document.querySelector('a[download]')).toBeNull(); // le lien temporaire est retiré
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:rapport');
        URL.createObjectURL = avant.creer;
        URL.revokeObjectURL = avant.revoquer;
    });

    it('lit une image en data URL', async () => {
        expect(await lireEnDataUrl(capture())).toMatch(/^data:image\/png;base64,/);
    });

    it("signale une image qu'on ne peut pas lire", async () => {
        vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(function () {
            this.onerror();
        });
        await expect(lireEnDataUrl(capture())).rejects.toBeDefined();
    });

    it('prépare un email avec le sujet et le nom du fichier à joindre', () => {
        const lien = lienEmail('prof@ecole.fr', rapport(), 'bug.json');
        expect(lien.startsWith('mailto:prof@ecole.fr?subject=')).toBe(true);
        expect(decodeURIComponent(lien)).toContain('Le jeu de calcul se bloque');
        expect(decodeURIComponent(lien)).toContain('bug.json');
    });
});

describe('envoyerRapport', () => {
    const outils = () => ({
        fetch: vi.fn().mockResolvedValue({ ok: true, status: 200 }),
        telecharger: vi.fn().mockResolvedValue('bug.json'),
        ouvrir: vi.fn(),
    });

    it('envoie au serveur si une adresse est réglée', async () => {
        const o = outils();
        const resultat = await envoyerRapport(rapport(), [], { url: 'https://x.example', email: 'a@b.fr' }, o);
        expect(resultat.moyen).toBe('webhook');
        expect(o.fetch).toHaveBeenCalled();
        expect(o.telecharger).not.toHaveBeenCalled();
    });

    it('télécharge le rapport et ouvre le mail si seul un email est réglé', async () => {
        const o = outils();
        const resultat = await envoyerRapport(rapport(), [], { url: '', email: 'prof@ecole.fr' }, o);
        expect(resultat).toEqual({ ok: true, moyen: 'email', fichier: 'bug.json' });
        expect(o.ouvrir).toHaveBeenCalledWith(expect.stringContaining('mailto:prof@ecole.fr'));
    });

    it('télécharge seulement le rapport si rien n est réglé', async () => {
        const o = outils();
        const resultat = await envoyerRapport(rapport(), [], { url: '', email: '' }, o);
        expect(resultat).toEqual({ ok: true, moyen: 'fichier', fichier: 'bug.json' });
        expect(o.ouvrir).not.toHaveBeenCalled();
    });
});
