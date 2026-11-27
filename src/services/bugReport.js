/*
 * Signalement de bugs (issue #28)
 *
 * Construit un rapport complet (description, environnement, sauvegarde, journal d'erreurs,
 * captures d'écran) et l'envoie au contact réglé par les parents ou l'enseignant :
 *   - une adresse de serveur (webhook) : envoi direct, en multipart/form-data ;
 *   - sinon une adresse email : le rapport est téléchargé et l'application mail s'ouvre ;
 *   - sinon : le rapport est seulement téléchargé, pour être transmis à la main.
 * Les choix sont expliqués dans docs/adr/007-signalement-de-bugs.md.
 *
 * Tout ce qui touche au navigateur (fetch, téléchargement, ouverture du mail) peut être
 * remplacé par une fausse version : c'est ce qui permet de tester l'envoi sans réseau.
 */
import pkg from '../../package.json';
import { CLES, lireContactBug } from './storage';
import { formaterErreurs, lireErreurs } from './errorLog';

export const LONGUEUR_MIN_DESCRIPTION = 10;
export const MAX_CAPTURES = 5; // un webhook Discord accepte 10 fichiers au plus

// Contact réglé au moment du build (fichier .env), utilisé si rien n'est réglé dans le jeu
export const CONTACT_DU_BUILD = {
    url: import.meta.env.VITE_BUG_REPORT_URL || '',
    email: import.meta.env.VITE_BUG_REPORT_EMAIL || '',
};

/** Contact à utiliser : celui réglé dans le jeu, sinon celui du build. */
export const contactEffectif = (regle = lireContactBug(), build = CONTACT_DU_BUILD) => ({
    url: regle.url || build.url,
    email: regle.email || build.email,
});

/** 'webhook', 'email' ou 'fichier', selon ce qui est configuré. */
export const moyenEnvoi = (contact) => {
    if (contact.url) return 'webhook';
    if (contact.email) return 'email';
    return 'fichier';
};

/** Clé de traduction de l'erreur, ou null si le contact est valide. Les deux champs peuvent être vides. */
export const validerContact = ({ url, email }) => {
    if (url.trim() && !/^https?:\/\/\S+$/.test(url.trim())) return 'bugReport.errors.url';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'bugReport.errors.email';
    return null;
};

/** Clé de traduction de l'erreur, ou null si le formulaire peut être envoyé. */
export const validerFormulaire = (formulaire) =>
    formulaire.description.trim().length >= LONGUEUR_MIN_DESCRIPTION ? null : 'bugReport.errors.description';

/**
 * Copie de toute la sauvegarde du jeu (le localStorage), sans le contact des rapports :
 * l'adresse du serveur n'a pas à voyager dans les rapports.
 */
export const lireSauvegardeComplete = (stockage = localStorage) => {
    const sauvegarde = {};
    for (let i = 0; i < stockage.length; i++) {
        const cle = stockage.key(i);
        if (cle !== CLES.contactBug) sauvegarde[cle] = stockage.getItem(cle);
    }
    return sauvegarde;
};

/** Ce que le jeu sait de la situation au moment du rapport. */
export const collecterContexte = ({ langue, profil }, env = globalThis) => ({
    date: new Date(),
    navigateur: env.navigator.userAgent,
    ecran: `${env.innerWidth}x${env.innerHeight}`,
    adresse: env.location.href,
    langue,
    profil,
    sauvegarde: lireSauvegardeComplete(env.localStorage),
    erreurs: lireErreurs(),
});

/** Le rapport lui-même, en JSON : c'est ce que reçoit la personne qui corrige. */
export const construireRapport = (formulaire, contexte) => ({
    format: 1,
    jeu: { nom: pkg.name, version: pkg.version },
    date: contexte.date.toISOString(),
    description: formulaire.description.trim(),
    etapes: formulaire.etapes.trim(),
    auteur: formulaire.auteur.trim(),
    environnement: {
        navigateur: contexte.navigateur,
        ecran: contexte.ecran,
        adresse: contexte.adresse,
        langue: contexte.langue,
        profil: contexte.profil,
    },
    sauvegarde: formulaire.inclureSauvegarde ? contexte.sauvegarde : null,
    erreurs: formulaire.inclureErreurs ? contexte.erreurs : [],
});

/** Message court qui accompagne les fichiers (limité à 1 900 caractères, comme un message Discord). */
export const resumeRapport = (rapport) =>
    `Bug report - ${rapport.jeu.nom} ${rapport.jeu.version} - ${rapport.date}\n\n${rapport.description}`.slice(0, 1900);

export const nomFichierRapport = (rapport) => `bug-report-${rapport.date.replace(/[:.]/g, '-')}.json`;

/**
 * Corps de la requête : un message (payload_json) et des fichiers (files[0], files[1]…).
 * Ce format est celui des webhooks Discord, et c'est aussi celui que lit scripts/bug-report-receiver.mjs.
 */
export const construireFormData = (rapport, captures = []) => {
    const donnees = new FormData();
    donnees.append('payload_json', JSON.stringify({ content: resumeRapport(rapport) }));
    const json = new Blob([JSON.stringify(rapport, null, 2)], { type: 'application/json' });
    donnees.append('files[0]', json, 'rapport.json');
    const journal = new Blob([formaterErreurs(rapport.erreurs)], { type: 'text/plain' });
    donnees.append('files[1]', journal, 'erreurs.txt');
    captures.forEach((fichier, i) => donnees.append(`files[${i + 2}]`, fichier, fichier.name));
    return donnees;
};

/** Envoi au serveur. Ne lève jamais d'erreur : renvoie { ok, erreur? }. */
export const envoyerParWebhook = async (url, rapport, captures, fetchFn = globalThis.fetch) => {
    let reponse;
    try {
        reponse = await fetchFn(url, { method: 'POST', body: construireFormData(rapport, captures) });
    } catch {
        return { ok: false, erreur: 'bugReport.errors.network' };
    }
    if (!reponse.ok) return { ok: false, erreur: 'bugReport.errors.server', statut: reponse.status };
    return { ok: true, moyen: 'webhook' };
};

/** Lit une image en texte (data URL) pour la ranger dans le fichier téléchargé. */
export const lireEnDataUrl = (fichier) =>
    new Promise((resoudre, rejeter) => {
        const lecteur = new FileReader();
        lecteur.onload = () => resoudre(lecteur.result);
        lecteur.onerror = () => rejeter(lecteur.error);
        lecteur.readAsDataURL(fichier);
    });

/** Télécharge le rapport complet (captures comprises) dans un seul fichier JSON. Renvoie son nom. */
export const telechargerRapport = async (rapport, captures, lire = lireEnDataUrl, doc = document) => {
    const images = await Promise.all(captures.map(async (f) => ({ nom: f.name, contenu: await lire(f) })));
    const contenu = JSON.stringify({ ...rapport, captures: images }, null, 2);
    const adresse = URL.createObjectURL(new Blob([contenu], { type: 'application/json' }));
    const lien = doc.createElement('a');
    lien.href = adresse;
    lien.download = nomFichierRapport(rapport);
    doc.body.appendChild(lien);
    lien.click();
    lien.remove();
    URL.revokeObjectURL(adresse);
    return lien.download;
};

/** Lien qui ouvre l'application mail avec un message déjà rempli. */
export const lienEmail = (email, rapport, nomFichier) => {
    const sujet = `[${rapport.jeu.nom}] Bug report ${rapport.date}`;
    const corps = `${rapport.description}\n\n${rapport.etapes}\n\n=> ${nomFichier}`;
    return `mailto:${email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
};

const OUTILS_DU_NAVIGATEUR = {
    fetch: (...args) => globalThis.fetch(...args),
    telecharger: telechargerRapport,
    ouvrir: (adresse) => globalThis.location.assign(adresse),
};

/**
 * Envoie le rapport avec le bon moyen.
 * @returns {Promise<{ ok: boolean, moyen?: string, fichier?: string, erreur?: string }>}
 */
export const envoyerRapport = async (rapport, captures, contact, outils = OUTILS_DU_NAVIGATEUR) => {
    const moyen = moyenEnvoi(contact);
    if (moyen === 'webhook') return envoyerParWebhook(contact.url, rapport, captures, outils.fetch);
    const fichier = await outils.telecharger(rapport, captures);
    if (moyen === 'email') outils.ouvrir(lienEmail(contact.email, rapport, fichier));
    return { ok: true, moyen, fichier };
};
