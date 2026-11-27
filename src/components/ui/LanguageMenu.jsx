import React from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

/**
 * Liste des langues disponibles (issue #27).
 * La liste vient des fichiers de src/i18n/locales/ : une langue ajoutée y apparaît toute seule.
 */
const LanguageMenu = ({ isOpen, onClose }) => {
    const { t, language, languages, setLanguage } = useTranslation();

    if (!isOpen) return null;

    return (
        <div
            role="dialog"
            aria-label={t('language.title')}
            className="absolute z-50 w-72 bg-slate-900/95 backdrop-blur-xl border-4 border-slate-700 rounded-xl shadow-2xl p-4"
            style={{ top: '116px', right: 'calc(24px + 2 * (76px + 12px))' }}
        >
            <h2 className="text-2xl text-yellow-400 font-bold uppercase tracking-widest mb-3 border-b-2 border-slate-700 pb-2">
                {t('language.title')}
            </h2>
            <ul className="flex flex-col gap-2">
                {languages.map((langue) => {
                    const estChoisie = langue.code === language;
                    return (
                        <li key={langue.code}>
                            <button
                                onClick={() => {
                                    setLanguage(langue.code);
                                    onClose();
                                }}
                                aria-pressed={estChoisie}
                                lang={langue.code}
                                className={`w-full flex items-center justify-between gap-3 px-4 py-2 rounded-lg border-2 text-xl font-bold transition-all ${
                                    estChoisie
                                        ? 'border-yellow-400 bg-yellow-900/30 text-yellow-200'
                                        : 'border-slate-600 bg-slate-800/70 text-white hover:border-yellow-400/50'
                                }`}
                            >
                                <span>
                                    {langue.flag && (
                                        <span className="mr-2" aria-hidden="true">
                                            {langue.flag}
                                        </span>
                                    )}
                                    {langue.name}
                                </span>
                                {estChoisie && <Check size={20} className="text-yellow-400" />}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default LanguageMenu;
