import { createContext } from 'react';
import { DEFAULT_LANGUAGE, AVAILABLE_LANGUAGES, translate } from './i18n';

// Valeur par défaut : anglais, sans changement de langue possible.
// Elle sert quand un composant est affiché sans I18nProvider (par exemple dans un test).
export const I18nContext = createContext({
    language: DEFAULT_LANGUAGE,
    languages: AVAILABLE_LANGUAGES,
    setLanguage: () => {},
    t: (cle, params, secours) => translate(DEFAULT_LANGUAGE, cle, params, secours),
});
