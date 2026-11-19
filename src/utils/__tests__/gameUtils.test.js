import { describe, it, expect } from 'vitest';
import {
    getDifficultyMultiplier,
    getEncounterType,
    getExpectedDifficulty,
} from '../gameUtils';

describe('getDifficultyMultiplier', () => {
    it('returns 3^(difficulty - 1)', () => {
        expect(getDifficultyMultiplier(1)).toBe(1);
        expect(getDifficultyMultiplier(2)).toBe(3);
        expect(getDifficultyMultiplier(3)).toBe(9);
    });
});

describe('getEncounterType', () => {
    it('returns hostile for normal levels', () => {
        expect(getEncounterType(1)).toBe('hostile');
    });
    it('returns miniboss on level 10', () => {
        expect(getEncounterType(10)).toBe('miniboss');
    });
    it('returns boss on level 20', () => {
        expect(getEncounterType(20)).toBe('boss');
    });
});

describe('getExpectedDifficulty', () => {
    it('increases every 20 levels and is capped at 7', () => {
        expect(getExpectedDifficulty(1)).toBe(1);
        expect(getExpectedDifficulty(21)).toBe(2);
        expect(getExpectedDifficulty(999)).toBe(7);
    });
});