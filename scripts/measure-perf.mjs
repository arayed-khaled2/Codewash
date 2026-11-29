/*
 * Mesures de la feature Performance : ce que le joueur doit télécharger.
 *
 * Usage : npm run measure:perf   (après npm run build pour avoir aussi le poids du build)
 * Résultat affiché et écrit dans docs/metrics/perf.txt. Les chiffres avant/après sont dans docs/PERFORMANCE.md.
 * Aucune dépendance : seulement Node.
 */
import fs from 'node:fs';
import path from 'node:path';

const MO = 1024 * 1024;

// Liste récursive des fichiers d'un dossier (vide si le dossier n'existe pas)
const fichiers = (dossier) =>
    fs.existsSync(dossier)
        ? fs
              .readdirSync(dossier, { recursive: true })
              .map((nom) => path.join(dossier, nom))
              .filter((chemin) => fs.statSync(chemin).isFile())
        : [];

const poids = (liste) => liste.reduce((total, chemin) => total + fs.statSync(chemin).size, 0);
const enMo = (octets) => `${(octets / MO).toFixed(2)} Mo`;

// Images visibles au démarrage (même liste que src/services/preload.js, thème Minecraft)
const DEMARRAGE = [
    'assets/themes/minecraft.webp',
    'assets/themes/minecraft_logo.png',
    'assets/themes/memorycard.jpg',
    'assets/skills/reading_icon.webp',
    'assets/skills/math_icon.png',
    'assets/skills/writing_icon.png',
    'assets/skills/cleaning_icon.webp',
    'assets/skills/farm_icon.png',
    'assets/skills/pattern_icon.png',
].map((chemin) => path.join('public', chemin));

const tousLesFichiers = fichiers('public/assets');
const mesures = [
    ['Images du démarrage', poids(DEMARRAGE.filter((f) => fs.existsSync(f)))],
    ['Musique (public/assets/sounds/bgm)', poids(fichiers('public/assets/sounds/bgm'))],
    ['Images animées (GIF + WebP)', poids(tousLesFichiers.filter((f) => /\.(gif|webp)$/.test(f)))],
    ['Tout public/assets', poids(tousLesFichiers)],
    ['Build : JavaScript (dist)', poids(fichiers('dist/assets').filter((f) => f.endsWith('.js')))],
    ['Build : CSS (dist)', poids(fichiers('dist/assets').filter((f) => f.endsWith('.css')))],
];

const lignes = [
    `Mesures de performance, ${new Date().toISOString().slice(0, 10)}`,
    ...mesures.map(([nom, octets]) => `${nom.padEnd(40)} ${enMo(octets)}`),
];
fs.mkdirSync('docs/metrics', { recursive: true });
fs.writeFileSync('docs/metrics/perf.txt', `${lignes.join('\n')}\n`);
console.log(lignes.join('\n'));
