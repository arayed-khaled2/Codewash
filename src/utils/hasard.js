// Fonctions de hasard (issue #12, DEBT-08)
// Le paramètre « hasard » vaut Math.random par défaut : le jeu utilise le vrai hasard,
// et un test peut donner un faux hasard qui renvoie toujours la même valeur.

// Prend un élément au hasard dans une liste
export const choisirAuHasard = (liste, hasard = Math.random) => liste[Math.floor(hasard() * liste.length)];

// Donne un nombre entier entre min et max (les deux inclus)
export const entierEntre = (min, max, hasard = Math.random) => Math.floor(hasard() * (max - min + 1)) + min;

// Mélange une liste (algorithme de Fisher-Yates), sans modifier l'originale
export const melanger = (liste, hasard = Math.random) => {
    const copie = [...liste];
    for (let i = copie.length - 1; i > 0; i--) {
        const j = Math.floor(hasard() * (i + 1));
        [copie[i], copie[j]] = [copie[j], copie[i]];
    }
    return copie;
};
