import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { I18nContext } from './context';
import { AVAILABLE_LANGUAGES, LOCALES, detectLanguage, translate } from './i18n';
import { ecrireLangue, lireLangue } from '../services/storage';

/**
 * Fournit la langue à tout le jeu. La langue choisie est sauvegardée (clé `language_v1`).
 * @param {{ initialLanguage?: string, children: React.ReactNode }} props
 */
const I18nProvider = ({ initialLanguage, children }) => {
    const [language, setLanguageState] = useState(
        () => initialLanguage ?? detectLanguage(lireLangue(), globalThis.navigator?.languages ?? []),
    );

    // Pour les lecteurs d'écran et la césure des mots
    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    const setLanguage = useCallback((code) => {
        if (!LOCALES[code]) return; // langue inconnue : on ne change rien
        setLanguageState(code);
        ecrireLangue(code);
    }, []);

    const t = useCallback((cle, params, secours) => translate(language, cle, params, secours), [language]);

    const value = useMemo(
        () => ({ language, languages: AVAILABLE_LANGUAGES, setLanguage, t }),
        [language, setLanguage, t],
    );

    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export default I18nProvider;
