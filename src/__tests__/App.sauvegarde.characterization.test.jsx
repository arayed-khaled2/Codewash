// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from '../App';

/*
 * Tests de caractérisation de la sauvegarde et des profils (issue #7, prépare DEBT-03, DEBT-04, DEBT-05)
 *
 * On fige ce que le jeu lit et écrit dans le localStorage aujourd'hui,
 * avant de regrouper la sauvegarde dans un seul module (#11).
 *
 * Attention : certains tests figent des BUGS connus (DEBT-03, DEBT-04).
 * C'est voulu : quand on corrigera le bug, le test échouera, et on le
 * mettra à jour en expliquant pourquoi dans la PR.
 */

// Lit la sauvegarde d'un profil
const sauvegarde = (profil) => JSON.parse(localStorage.getItem(`heroSkills_v23_p${profil}`));

beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    vi.spyOn(console, 'warn').mockImplementation(() => {}); // erreurs connues au 1er lancement (DEBT-07)
    window.HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
    window.HTMLMediaElement.prototype.pause = vi.fn();
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('sauvegarde au premier lancement', () => {
    it('crée les clés de sauvegarde du profil 1', () => {
        render(<App />);
        expect(Object.keys(localStorage).sort()).toMatchInlineSnapshot(`
          [
            "borderColor_p1",
            "borderEffect_p1",
            "currentProfile_v1",
            "heroParentStatus_v1",
            "heroProfileNames_v1",
            "heroSkills_v23_p1",
          ]
        `);
    });

    it('une nouvelle partie commence au niveau 1 partout', () => {
        render(<App />);
        const { skills, theme } = sauvegarde(1);
        const niveaux = Object.fromEntries(Object.entries(skills).map(([id, s]) => [id, s.level]));
        expect({ theme, niveaux }).toMatchInlineSnapshot(`
          {
            "niveaux": {
              "cleaning": 1,
              "math": 1,
              "memory": 1,
              "patterns": 1,
              "reading": 1,
              "writing": 1,
            },
            "theme": "minecraft",
          }
        `);
    });
});

describe('ancienne sauvegarde (clé heroSkills_v23 sans numéro de profil)', () => {
    it('est reprise pour le profil 1', () => {
        localStorage.setItem(
            'heroSkills_v23',
            JSON.stringify({
                skills: { math: { level: 7, xp: 15 } },
                theme: 'minecraft',
            }),
        );
        render(<App />);
        const math = sauvegarde(1).skills.math;
        expect({ niveau: math.level, xp: math.xp }).toMatchInlineSnapshot(`
          {
            "niveau": 7,
            "xp": 15,
          }
        `);
    });
});

describe('migration des très anciennes sauvegardes', () => {
    // loadSkills complète les champs qui n'existaient pas dans les vieilles
    // sauvegardes (difficulté, badges, PV du monstre, monstres de chaque jeu...).
    // On fige ce comportement avant de toucher à loadSkills.
    it('complète les champs manquants pour chaque compétence', () => {
        const ancienneCompetence = { level: 3, xp: 5 };
        localStorage.setItem(
            'heroSkills_v23_p1',
            JSON.stringify({
                skills: {
                    reading: ancienneCompetence,
                    math: ancienneCompetence,
                    writing: ancienneCompetence,
                    patterns: ancienneCompetence,
                    memory: ancienneCompetence,
                    cleaning: ancienneCompetence,
                },
            }),
        );
        render(<App />);
        const skills = sauvegarde(1).skills;
        const resume = Object.fromEntries(
            Object.entries(skills).map(([id, s]) => [
                id,
                {
                    niveau: s.level,
                    difficulte: s.difficulty,
                    badges: s.earnedBadges,
                    pvMonstre: s.mobHealth,
                    mortRecente: s.lostLevel,
                    aUnMiniboss: Boolean(s.currentMiniboss),
                    aUnBoss: Boolean(s.currentBoss),
                },
            ]),
        );
        expect(resume).toMatchInlineSnapshot(`
          {
            "cleaning": {
              "aUnBoss": true,
              "aUnMiniboss": true,
              "badges": [],
              "difficulte": 1,
              "mortRecente": false,
              "niveau": 3,
              "pvMonstre": 60,
            },
            "math": {
              "aUnBoss": true,
              "aUnMiniboss": true,
              "badges": [],
              "difficulte": 1,
              "mortRecente": false,
              "niveau": 3,
              "pvMonstre": 60,
            },
            "memory": {
              "aUnBoss": true,
              "aUnMiniboss": true,
              "badges": [],
              "difficulte": 1,
              "mortRecente": false,
              "niveau": 3,
              "pvMonstre": 60,
            },
            "patterns": {
              "aUnBoss": true,
              "aUnMiniboss": true,
              "badges": [],
              "difficulte": 1,
              "mortRecente": false,
              "niveau": 3,
              "pvMonstre": 60,
            },
            "reading": {
              "aUnBoss": true,
              "aUnMiniboss": true,
              "badges": [],
              "difficulte": 1,
              "mortRecente": false,
              "niveau": 3,
              "pvMonstre": 60,
            },
            "writing": {
              "aUnBoss": true,
              "aUnMiniboss": true,
              "badges": [],
              "difficulte": 1,
              "mortRecente": false,
              "niveau": 3,
              "pvMonstre": 60,
            },
          }
        `);
        // Chaque jeu de combat a son propre monstre et son aura
        expect(Boolean(skills.reading.readingMob && skills.reading.readingMobAura)).toBe(true);
        expect(Boolean(skills.math.mathMob && skills.math.mathMobAura)).toBe(true);
        expect(Boolean(skills.writing.writingMob && skills.writing.writingMobAura)).toBe(true);
        expect(Boolean(skills.patterns.patternMob && skills.patterns.patternMobAura)).toBe(true);
        expect(Boolean(skills.memory.memoryMob)).toBe(true);
    });
});

describe('changement de profil', () => {
    it('le profil 2 démarre au niveau 1 même si le profil 1 a progressé', () => {
        localStorage.setItem(
            'heroSkills_v23_p1',
            JSON.stringify({
                skills: { math: { level: 12, xp: 0 } },
            }),
        );
        render(<App />);
        fireEvent.click(screen.getByText(/Player 2/));
        expect(localStorage.getItem('currentProfile_v1')).toBe('2');
        expect(sauvegarde(2).skills.math.level).toBe(1);
    });

    // DEBT-03 corrigé (issue #8) : avant, le profil 2 héritait de la bordure
    // et des stats du profil 1. Ces deux tests vérifient que ce n'est plus le cas.
    it('le profil 2 garde sa propre bordure (DEBT-03)', () => {
        localStorage.setItem('borderEffect_p1', 'rainbow');
        render(<App />);
        fireEvent.click(screen.getByText(/Player 2/));
        expect(localStorage.getItem('borderEffect_p2')).toBe('solid');
        expect(localStorage.getItem('borderEffect_p1')).toBe('rainbow');
    });

    it('le profil 2 garde ses propres stats (DEBT-03)', () => {
        localStorage.setItem(
            'heroSkills_v23_p1',
            JSON.stringify({
                stats: { totalMobsDefeated: 42 },
            }),
        );
        render(<App />);
        fireEvent.click(screen.getByText(/Player 2/));
        expect(sauvegarde(2).stats.totalMobsDefeated).toBe(0);
        expect(sauvegarde(1).stats.totalMobsDefeated).toBe(42);
    });
});

describe('sauvegarde abîmée', () => {
    // DEBT-04 corrigé (issue #9) : avant, une sauvegarde illisible faisait planter
    // le jeu (écran blanc). Maintenant, le jeu repart avec les valeurs par défaut.
    it('des noms de profils illisibles : le jeu se lance avec les noms par défaut', () => {
        localStorage.setItem('heroProfileNames_v1', '{pas du json');
        render(<App />);
        expect(screen.getByText(/Player 2/)).toBeTruthy();
    });

    it('un statut parental illisible : le jeu se lance quand même', () => {
        localStorage.setItem('heroParentStatus_v1', '{pas du json');
        expect(() => render(<App />)).not.toThrow();
    });

    it('un numéro de profil illisible : le jeu repart sur le profil 1', () => {
        localStorage.setItem('currentProfile_v1', 'abc');
        render(<App />);
        expect(localStorage.getItem('currentProfile_v1')).toBe('1');
    });
});
