import { useContext } from 'react';
import { I18nContext } from './context';

/**
 * Donne accès à la traduction dans un composant :
 *   const { t, language, setLanguage, languages } = useTranslation();
 *   t('settings.title')                    -> "Réglages"
 *   t('lootbox.levelReached', { level: 5 }) -> "NIVEAU 5 ATTEINT !"
 */
export const useTranslation = () => useContext(I18nContext);
