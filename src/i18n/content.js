/*
 * Traduction du contenu du jeu (succès, matières, bordures…) (issue #27)
 *
 * Le contenu reste décrit en anglais dans src/constants/ : c'est la référence.
 * Ces fonctions cherchent la traduction par l'identifiant (id) et retombent
 * sur le texte anglais des constantes si elle manque.
 * Chaque fonction reçoit `t`, la fonction donnée par useTranslation().
 */

export const achievementName = (t, achievement) => t(`achievements.${achievement.id}.name`, {}, achievement.name);

export const achievementDescription = (t, achievement) =>
    t(`achievements.${achievement.id}.description`, {}, achievement.description);

export const achievementTierName = (t, achievement, tierIndex) =>
    t(`achievements.${achievement.id}.tiers.${tierIndex}`, {}, achievement.tiers[tierIndex].tierName);

export const tierLabel = (t, tierIndex, englishName) => t(`tiers.${tierIndex}`, {}, englishName);

export const badgeLabel = (t, badge) => t(`badges.${badge}`, {}, badge);

/** Texte d'une matière : name, fantasyName, actionName ou taskDescription */
export const skillText = (t, skill, champ) => t(`skills.${skill.id}.${champ}`, {}, skill[champ]);

/** Nom de la matière dans un thème (ex. "Alchimie" dans le thème pokemon) */
export const themeSkillName = (t, themeId, skillId, englishName) => t(`themes.${themeId}.${skillId}`, {}, englishName);

export const borderText = (t, effect, champ) => t(`borders.${effect.id}.${champ}`, {}, effect[champ]);
