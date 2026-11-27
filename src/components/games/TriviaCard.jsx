import { useTranslation } from '../../i18n/useTranslation';

/*
 * Carte du quiz dans le carrousel (issue #17), à côté des cartes des autres jeux.
 * Comme pour les autres jeux, le bouton ne marche que sur la carte du centre.
 */
export default function TriviaCard({ isCenter, onJouer }) {
    const { t } = useTranslation();
    return (
        <div
            className="flex h-[480px] w-[300px] flex-col items-center justify-between rounded-2xl border-4 border-sky-300 p-6 text-white shadow-2xl"
            style={{ background: 'linear-gradient(to bottom, #0369a1, #1e3a8a)' }}
        >
            <div className="text-center">
                <p className="text-sm uppercase tracking-widest text-sky-200">{t('trivia.cardClass')}</p>
                <h2 className="text-4xl">{t('trivia.title')}</h2>
            </div>
            <div className="text-8xl" aria-hidden="true">
                ❓
            </div>
            <p className="text-center text-xl text-sky-100">{t('trivia.cardDescription')}</p>
            <button
                type="button"
                disabled={!isCenter}
                onClick={(evenement) => {
                    evenement.stopPropagation();
                    onJouer();
                }}
                className="w-full rounded-lg border-b-4 border-green-800 bg-green-600 py-3 text-3xl hover:bg-green-500 disabled:opacity-50"
            >
                {t('trivia.play')}
            </button>
        </div>
    );
}
