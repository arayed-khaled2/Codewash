import React, { useEffect, useState } from 'react';
import LoadingScreen from './ui/LoadingScreen';
import { DELAI_MAX_CHARGEMENT_MS, precharger } from '../services/preload';

/*
 * Affiche l'écran de chargement pendant le préchargement, puis le jeu (feature Performance).
 * Le jeu démarre toujours : même si une image manque, et au plus tard après `delaiMax`.
 * La durée du démarrage est écrite dans la console et dans l'onglet Performance des outils
 * de développement (marque « jeu-pret ») : c'est la mesure de docs/PERFORMANCE.md.
 */
const DemarrageDuJeu = ({ ressources, children, charger, delaiMax = DELAI_MAX_CHARGEMENT_MS }) => {
    const [etat, setEtat] = useState({ fraction: 0, restantMs: null, pret: false });

    useEffect(() => {
        let actif = true;
        const terminer = () => {
            if (actif) setEtat({ fraction: 1, restantMs: 0, pret: true });
        };
        const minuteur = setTimeout(terminer, delaiMax);
        const onProgres = ({ fraction, restantMs }) => {
            if (actif) setEtat((actuel) => (actuel.pret ? actuel : { fraction, restantMs, pret: false }));
        };
        precharger(ressources, { charger, onProgres }).then(({ dureeMs }) => {
            globalThis.performance?.mark?.('jeu-pret');
            console.info(`[performance] Jeu prêt en ${Math.round(dureeMs)} ms (${ressources.length} images)`);
            terminer();
        });
        return () => {
            actif = false;
            clearTimeout(minuteur);
        };
    }, [ressources, charger, delaiMax]);

    if (!etat.pret) return <LoadingScreen fraction={etat.fraction} restantMs={etat.restantMs} />;
    return children;
};

export default DemarrageDuJeu;
