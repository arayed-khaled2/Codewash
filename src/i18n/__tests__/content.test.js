import { describe, it, expect } from 'vitest';
import { translate } from '../i18n';
import {
    achievementDescription,
    achievementName,
    achievementTierName,
    badgeLabel,
    borderText,
    skillText,
    themeSkillName,
    tierLabel,
} from '../content';
import { ACHIEVEMENTS, TIER_NAMES } from '../../constants/achievements';
import { SKILL_DATA } from '../../constants/gameData';

// Traduction du contenu du jeu (issue #27)

const fr = (cle, params, secours) => translate('fr', cle, params, secours);
const en = (cle, params, secours) => translate('en', cle, params, secours);
const lecture = SKILL_DATA.find((s) => s.id === 'reading');

describe('contenu traduit', () => {
    it('succès : nom, description et rang', () => {
        expect(achievementName(fr, ACHIEVEMENTS.ouch)).toBe('Aïe !');
        expect(achievementDescription(fr, ACHIEVEMENTS.ouch)).toBe('Mourir pour la première fois');
        expect(achievementTierName(fr, ACHIEVEMENTS.phantom_hunter, 1)).toBe("Chasseur de fantômes d'argent");
    });

    it('rangs et badges', () => {
        expect(tierLabel(fr, 1, TIER_NAMES[1])).toBe('Argent');
        expect(badgeLabel(fr, 'Wood')).toBe('Bois');
    });

    it('matières et thèmes', () => {
        expect(skillText(fr, lecture, 'actionName')).toBe('Enchanter !');
        expect(themeSkillName(fr, 'pokemon', 'math', 'Alchemy')).toBe('Alchimie');
    });

    it('bordures', () => {
        expect(borderText(fr, { id: 'frost', name: 'Frost' }, 'name')).toBe('Givre');
    });

    it('en anglais, le texte est le même que dans les constantes', () => {
        expect(skillText(en, lecture, 'taskDescription')).toBe(lecture.taskDescription);
        for (const achievement of Object.values(ACHIEVEMENTS)) {
            expect(achievementName(en, achievement)).toBe(achievement.name);
            expect(achievementDescription(en, achievement)).toBe(achievement.description);
        }
    });

    it("retombe sur le texte des constantes s'il n'y a pas de traduction", () => {
        const nouveau = { id: 'pas_encore_traduit', name: 'Brand New', description: 'Not translated yet' };
        expect(achievementName(fr, nouveau)).toBe('Brand New');
        expect(achievementDescription(fr, nouveau)).toBe('Not translated yet');
        expect(badgeLabel(fr, 'Ruby')).toBe('Ruby');
        expect(themeSkillName(fr, 'nouveau_theme', 'math', 'Sums')).toBe('Sums');
    });
});
