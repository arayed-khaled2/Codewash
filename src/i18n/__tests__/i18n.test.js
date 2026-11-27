import { describe, it, expect } from 'vitest';
import {
    AVAILABLE_LANGUAGES,
    DEFAULT_LANGUAGE,
    LOCALES,
    detectLanguage,
    interpolate,
    listKeys,
    lookup,
    translate,
} from '../i18n';

/*
 * Tests du système de traduction (issue #27)
 * Les derniers tests vérifient les fichiers de langue eux-mêmes : si quelqu'un ajoute
 * un texte en anglais et oublie de le traduire, la CI devient rouge.
 */

describe('lookup', () => {
    it('trouve une clé imbriquée', () => {
        expect(lookup({ a: { b: 'ok' } }, 'a.b')).toBe('ok');
    });

    it("renvoie undefined si la clé n'existe pas", () => {
        expect(lookup({ a: { b: 'ok' } }, 'a.c')).toBeUndefined();
        expect(lookup({ a: 'texte' }, 'a.b')).toBeUndefined();
        expect(lookup(undefined, 'a')).toBeUndefined();
    });
});

describe('interpolate', () => {
    it('remplace les paramètres', () => {
        expect(interpolate('Niveau {level} ({name})', { level: 5, name: 'Lecture' })).toBe('Niveau 5 (Lecture)');
    });

    it('laisse un paramètre absent tel quel', () => {
        expect(interpolate('Niveau {level}')).toBe('Niveau {level}');
    });
});

describe('translate', () => {
    it('traduit dans la langue demandée', () => {
        expect(translate('fr', 'settings.title')).toBe('Réglages');
        expect(translate('en', 'settings.title')).toBe('Settings');
    });

    it('insère les paramètres', () => {
        expect(translate('fr', 'lootbox.levelReached', { level: 12 })).toBe('NIVEAU 12 ATTEINT !');
    });

    it("retombe sur l'anglais pour une langue inconnue", () => {
        expect(translate('xx', 'settings.title')).toBe('Settings');
    });

    it("utilise le texte de secours si la clé n'existe nulle part", () => {
        expect(translate('fr', 'achievements.inconnu.name', {}, 'Unknown {n}')).toBe('Unknown {n}');
        expect(translate('fr', 'achievements.inconnu.name', { n: 2 }, 'Unknown {n}')).toBe('Unknown 2');
    });

    it("affiche la clé en dernier recours, pour repérer l'oubli", () => {
        expect(translate('fr', 'cle.qui.manque')).toBe('cle.qui.manque');
    });

    it("n'accepte pas un groupe de textes à la place d'un texte", () => {
        expect(translate('fr', 'settings')).toBe('settings');
    });
});

describe('detectLanguage', () => {
    it('garde la langue sauvegardée si elle existe', () => {
        expect(detectLanguage('fr', ['en-US'])).toBe('fr');
    });

    it("ignore une langue sauvegardée qui n'existe plus", () => {
        expect(detectLanguage('xx', [])).toBe(DEFAULT_LANGUAGE);
    });

    it('prend la langue du navigateur sinon', () => {
        expect(detectLanguage(null, ['de-DE', 'fr-FR'])).toBe('fr');
    });

    it("prend l'anglais si rien ne correspond", () => {
        expect(detectLanguage(null, ['de-DE'])).toBe('en');
        expect(detectLanguage(null)).toBe('en');
    });
});

describe('listKeys', () => {
    it('liste toutes les clés imbriquées', () => {
        expect(listKeys({ a: 'x', b: { c: 'y', d: { e: 'z' } } })).toEqual(['a', 'b.c', 'b.d.e']);
    });
});

describe('les fichiers de langue', () => {
    const cles = (code) => listKeys(LOCALES[code]).filter((cle) => !cle.startsWith('_meta.'));
    const parametres = (texte) => [...texte.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    const autresLangues = Object.keys(LOCALES).filter((code) => code !== DEFAULT_LANGUAGE);

    it('il y a au moins une autre langue que l anglais', () => {
        expect(autresLangues.length).toBeGreaterThan(0);
    });

    it('chaque langue a un nom à afficher dans le menu', () => {
        for (const langue of AVAILABLE_LANGUAGES) {
            expect(LOCALES[langue.code]._meta?.name, langue.code).toBeTruthy();
        }
    });

    it.each(autresLangues)('%s a exactement les mêmes clés que l anglais', (code) => {
        expect(cles(code).sort()).toEqual(cles(DEFAULT_LANGUAGE).sort());
    });

    it.each(Object.keys(LOCALES))('%s : aucun texte vide', (code) => {
        for (const cle of cles(code)) {
            const texte = lookup(LOCALES[code], cle);
            expect(typeof texte === 'string' && texte.trim().length > 0, `${code} ${cle}`).toBe(true);
        }
    });

    it.each(autresLangues)('%s garde les mêmes paramètres {…} que l anglais', (code) => {
        for (const cle of cles(DEFAULT_LANGUAGE)) {
            const anglais = lookup(LOCALES[DEFAULT_LANGUAGE], cle);
            expect(parametres(lookup(LOCALES[code], cle)), `${code} ${cle}`).toEqual(parametres(anglais));
        }
    });
});
