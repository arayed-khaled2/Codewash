/*
 * Petit serveur qui reçoit les rapports de bug du jeu (issue #28)
 *
 * Usage : npm run bug-server
 * Puis, dans le jeu : Réglages > Rapports de bug > adresse http://localhost:8787
 *
 * Chaque rapport reçu est rangé dans son propre dossier (bug-reports/<date>/) :
 * rapport.json, erreurs.txt, les captures d'écran et le message (payload_json.txt).
 * C'est ce qui permet de vérifier qu'un rapport est bien arrivé, à la main ou dans les tests.
 * Aucune dépendance : seulement Node (22 ou plus).
 */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ENTETES_CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
};

const repondre = (res, statut, corps) => {
    res.writeHead(statut, { ...ENTETES_CORS, 'Content-Type': 'application/json' });
    res.end(JSON.stringify(corps));
};

const lireCorps = async (req) => {
    const morceaux = [];
    for await (const morceau of req) morceaux.push(morceau);
    return Buffer.concat(morceaux);
};

// Enregistre chaque champ du formulaire dans le dossier du rapport. Renvoie les noms des fichiers.
const enregistrerChamps = async (formulaire, dossier) => {
    const noms = [];
    let numero = 0;
    for (const [champ, valeur] of formulaire) {
        numero += 1;
        if (typeof valeur === 'string') {
            const nom = `${path.basename(champ).replace(/[^\w.-]/g, '_')}.txt`;
            await fs.writeFile(path.join(dossier, nom), valeur);
            noms.push(nom);
        } else {
            // le numéro évite d'écraser deux captures qui ont le même nom
            const nom = `${numero}-${path.basename(valeur.name || champ).replace(/[^\w.-]/g, '_')}`;
            await fs.writeFile(path.join(dossier, nom), Buffer.from(await valeur.arrayBuffer()));
            noms.push(nom);
        }
    }
    return noms;
};

/**
 * Crée le serveur (sans le démarrer).
 * @param {string} dossierRacine dossier où ranger les rapports reçus
 */
export const creerRecepteur = (dossierRacine) =>
    http.createServer(async (req, res) => {
        if (req.method === 'OPTIONS') return repondre(res, 204, {});
        if (req.method !== 'POST') return repondre(res, 405, { recu: false, erreur: 'POST seulement' });
        try {
            const corps = await lireCorps(req);
            const requete = new Request('http://localhost/', {
                method: 'POST',
                headers: { 'content-type': req.headers['content-type'] || '' },
                body: corps,
            });
            const formulaire = await requete.formData();
            const id = `${new Date().toISOString().replace(/[:.]/g, '-')}-${Math.random().toString(36).slice(2, 6)}`;
            const dossier = path.join(dossierRacine, id);
            await fs.mkdir(dossier, { recursive: true });
            const fichiers = await enregistrerChamps(formulaire, dossier);
            console.log(`Rapport reçu : ${dossier} (${fichiers.join(', ')})`);
            return repondre(res, 200, { recu: true, id, fichiers });
        } catch (erreur) {
            return repondre(res, 400, { recu: false, erreur: String(erreur.message || erreur) });
        }
    });

// Lancé directement (npm run bug-server) : on démarre le serveur
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const port = Number(process.env.PORT) || 8787;
    const dossier = process.env.BUG_REPORTS_DIR || 'bug-reports';
    creerRecepteur(dossier).listen(port, () => {
        console.log(`Récepteur de rapports de bug : http://localhost:${port}`);
        console.log(`Les rapports reçus sont rangés dans ${path.resolve(dossier)}`);
    });
}
