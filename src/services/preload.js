/*
 * Préchargement du démarrage (feature Performance)
 *
 * Avant, le jeu s'affichait tout de suite mais vide : le fond, le logo et les images des cartes
 * arrivaient un par un, et on ne savait pas si le jeu avait bien démarré.
 * Maintenant, un écran de chargement montre le pourcentage et le temps restant pendant qu'on
 * charge ce qui est visible au démarrage. Le jeu s'affiche ensuite d'un coup, complet.
 */
import { THEME_CONFIG, SKILL_DATA } from '../constants/gameData';
import { lireProfilActif, lireSauvegardeProfil } from './storage';

export const THEME_PAR_DEFAUT = 'minecraft';

/** Délai maximum du chargement : passé ce délai, le jeu démarre quand même. */
export const DELAI_MAX_CHARGEMENT_MS = 10000;

// url('assets/themes/minecraft.webp') -> assets/themes/minecraft.webp
const imageDuFond = (style) => style?.backgroundImage?.match(/url\(['"]?([^'")]+)['"]?\)/)?.[1];

/**
 * Images visibles dès l'écran principal, pour un thème donné : fond, logo, dos des cartes
 * de mémoire et icônes des matières. Les chemins inconnus ou en double sont retirés.
 */
export const ressourcesDuDemarrage = (theme = THEME_PAR_DEFAUT) => {
    const config = THEME_CONFIG[theme] || THEME_CONFIG[THEME_PAR_DEFAUT];
    const chemins = [
        imageDuFond(config.style),
        config.assets.logo,
        config.assets.cardBack,
        ...SKILL_DATA.map((matiere) => matiere.img),
    ];
    return [...new Set(chemins.filter(Boolean))];
};

/** Thème du profil actif, lu dans la sauvegarde (sinon le thème par défaut). */
export const themeDuProfilActif = () => lireSauvegardeProfil(lireProfilActif())?.theme || THEME_PAR_DEFAUT;

/**
 * Temps restant estimé, en millisecondes, d'après la vitesse observée jusque-là.
 * null tant qu'on ne peut pas estimer (rien n'est encore chargé).
 */
export const estimerTempsRestant = (ecouleMs, fraction) => {
    if (fraction >= 1) return 0;
    if (fraction <= 0) return null;
    return Math.round((ecouleMs * (1 - fraction)) / fraction);
};

/** Charge une image. Ne rejette jamais : renvoie true si elle est chargée, false sinon. */
export const chargerImage = (src, ImageCls = globalThis.Image) =>
    new Promise((resoudre) => {
        const image = new ImageCls();
        image.onload = () => resoudre(true);
        image.onerror = () => resoudre(false);
        image.src = src;
    });

/**
 * Charge toutes les ressources en parallèle et signale l'avancement après chacune.
 * @param {string[]} ressources chemins à charger
 * @param {{ charger?: Function, onProgres?: Function, maintenant?: Function }} outils remplaçables dans les tests
 * @returns {Promise<{ echecs: string[], dureeMs: number }>}
 */
export const precharger = async (ressources, outils = {}) => {
    const charger = outils.charger || chargerImage;
    const onProgres = outils.onProgres || (() => {});
    const maintenant = outils.maintenant || (() => performance.now());

    const debut = maintenant();
    const total = ressources.length;
    let faites = 0;
    onProgres({ faites, total, fraction: total ? 0 : 1, restantMs: total ? null : 0 });

    const resultats = await Promise.all(
        ressources.map(async (src) => {
            const ok = await charger(src);
            faites += 1;
            const fraction = faites / total;
            onProgres({ faites, total, fraction, restantMs: estimerTempsRestant(maintenant() - debut, fraction) });
            return ok;
        }),
    );
    return { echecs: ressources.filter((_, i) => !resultats[i]), dureeMs: maintenant() - debut };
};
