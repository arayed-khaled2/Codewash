import React from 'react';
import { useTranslation } from '../../i18n/useTranslation';

/*
 * Écran de chargement (feature Performance)
 * Même apparence que l'écran écrit en dur dans index.html, qui s'affiche avant même le JavaScript :
 * on passe de l'un à l'autre sans saut visible.
 */
const LoadingScreen = ({ fraction, restantMs }) => {
    const { t } = useTranslation();
    const pourcentage = Math.round(fraction * 100);
    const secondes = restantMs === null ? null : Math.max(1, Math.ceil(restantMs / 1000));

    return (
        <div className="chargement" role="status" aria-live="polite">
            <div className="chargement-titre">{t('home.title')}</div>
            <div
                className="chargement-barre"
                role="progressbar"
                aria-label={t('loading.title')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pourcentage}
            >
                <div className="chargement-remplissage" style={{ width: `${pourcentage}%` }}></div>
            </div>
            <div className="chargement-texte">
                {t('loading.progress', { percent: pourcentage })}
                {' · '}
                {secondes === null ? t('loading.starting') : t('loading.timeLeft', { seconds: secondes })}
            </div>
        </div>
    );
};

export default LoadingScreen;
