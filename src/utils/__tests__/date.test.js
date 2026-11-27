import { describe, it, expect } from 'vitest';
import { dateDuJour, recordLoginDate } from '../achievementUtils';

/*
 * Tests de l'horloge injectée (issue #12, DEBT-08)
 * On donne une fausse date au lieu de dépendre du jour où le test tourne.
 */

const LE_27_NOVEMBRE = new Date('2026-11-27T10:00:00Z');

describe('dateDuJour', () => {
    it('donne la date au format AAAA-MM-JJ', () => {
        expect(dateDuJour(LE_27_NOVEMBRE)).toBe('2026-11-27');
    });
});

describe('recordLoginDate', () => {
    it("ajoute le jour s'il n'est pas encore noté", () => {
        expect(recordLoginDate([], LE_27_NOVEMBRE)).toEqual(['2026-11-27']);
    });

    it('ne note pas deux fois le même jour', () => {
        const dates = ['2026-11-27'];
        expect(recordLoginDate(dates, LE_27_NOVEMBRE)).toBe(dates);
    });
});
