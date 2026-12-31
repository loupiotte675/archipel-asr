# Les îles réalistes : où on en est

Branche `iles-realistes`. Mise en ligne à la demande de l'utilisateur (version 67). Pour voir une île tout de suite : ajouter `#i=<nom>` à l'adresse (ex. `index.html#i=telephonie`), et `?amb=soir` ou `?amb=nuit` avant le `#`.

## Avancement
Les 27 îles et le Port sont faits. Planches d'images : `tools/iles/planche-jour.jpg` et `tools/iles/planche-nuit.jpg`.
Poids = ce que l'île télécharge dans `nature/`. Les fichiers communs (environ 7 Mo) ne sont téléchargés qu'une fois, à la première île ouverte. « Contrôlée » = PC, téléphone 360 px, jour, soir, nuit, mission ouverte, retour, sauvegardes.

| Ordre | Île | État | Triangles PC / téléphone | En plus des fichiers communs |
|---|---|---|---|---|
| 1 | Imprimantes | ✅ contrôlée | 2,07 M / 0,94 M | commun |
| 2 | Téléphonie | ✅ contrôlée | 1,89 M / 0,82 M | 0,27 Mo |
| 3 | Réseau | ✅ contrôlée | 1,87 M / 0,79 M | 0,23 Mo |
| 4 | Windows & GPO | ✅ contrôlée | 1,87 M / 0,80 M | 0,19 Mo |
| 5 | Poste de travail | ✅ contrôlée | 1,89 M / 0,83 M | 0,29 Mo |
| 6 | Microsoft 365 | ✅ contrôlée | 1,80 M / 0,81 M | 0,00 Mo |
| 7 | Virtualisation | ✅ contrôlée | 1,85 M / 0,79 M | 0,36 Mo |
| 8 | PowerShell | ✅ contrôlée | 1,80 M / 0,80 M | 0,36 Mo |
| 9 | Windows Server | ✅ contrôlée | 1,89 M / 0,83 M | 0,35 Mo |
| 10 | Linux | ✅ contrôlée | 0,60 M / 0,38 M | 0,00 Mo |
| 11 | Sécurité | ✅ contrôlée | 1,75 M / 0,77 M | 0,46 Mo |
| 12 | Support | ✅ contrôlée | 1,86 M / 0,80 M | 0,00 Mo |
| 13 | Sauvegarde | ✅ contrôlée | 1,78 M / 0,80 M | 0,55 Mo |
| 14 | Supervision | ✅ contrôlée | 1,79 M / 0,80 M | 0,17 Mo |
| 15 | Hack | ✅ contrôlée | 1,63 M / 0,72 M | 0,88 Mo |
| 16 | Cloud Azure | ✅ contrôlée | 1,78 M / 0,80 M | 0,40 Mo |
| 17 | Docker et web | ✅ contrôlée | 1,92 M / 0,95 M | 0,57 Mo |
| 18 | Automatisation | ✅ contrôlée | 1,80 M / 0,81 M | 0,39 Mo |
| 19 | Bases de données | ✅ contrôlée | 1,86 M / 0,89 M | 0,54 Mo |
| 20 | Réseau avancé | ✅ contrôlée | 1,81 M / 0,84 M | 0,47 Mo |
| 21 | Stockage et haute dispo | ✅ contrôlée | 1,68 M / 0,70 M | 0,17 Mo |
| 22 | SOC et réponse à incident | ✅ contrôlée | 1,76 M / 0,79 M | 0,50 Mo |
| 23 | Parc et ITIL | ✅ contrôlée | 1,75 M / 0,76 M | 0,51 Mo |
| 24 | Intelligence artificielle | ✅ contrôlée | 1,74 M / 0,73 M | 0,32 Mo |
| 25 | Projet final | ✅ contrôlée | 1,63 M / 0,73 M | 0,22 Mo |
| 26 | API | ✅ contrôlée | 1,66 M / 0,72 M | 0,27 Mo |
| 27 | Logiciels métier | ✅ contrôlée | 1,80 M / 0,82 M | 0,75 Mo |
| Fin | Le Port (accueil) | ✅ contrôlée | 1,72 M / 0,82 M | 0,90 Mo |

## Choix pris (sans demander)
- **Un socle, un petit fichier par île** : `js/iles/socle.js` (mer, ciel, sol, plantes, ponton, effets), `js/iles/kit.js` (écrans, baies, cabanes…), `js/iles/decors/<île>.js` (la forme et les objets), `js/iles/vue.js` (l'écran avec le bouton retour).
- **three et n8ao dans un seul fichier** : `js/vendor/three-iles.js` (1 Mo), fabriqué par `tools/iles/bibliotheque.mjs`. La carte n'utilise pas three : il n'y a donc qu'une version.
- **Toucher une île sur la carte ouvre maintenant sa vue 3D.** La liste des missions s'ouvre avec « Missions », ou en touchant l'île en 3D. Si l'appareil ne sait pas faire la 3D, l'ancienne fiche s'ouvre comme avant.
- **Hors ligne** : le code est gardé à l'installation, `nature/` à la première ouverture d'une île, dans un cache à part (`archipel-nature-v2`) qui survit aux mises à jour. Une île ouverte pour la première fois sans internet s'affiche avec des couleurs unies et sans arbres.
- **L'ambiance** (jour, soir, nuit) est gardée tant que le jeu est ouvert. Elle n'est pas écrite dans la sauvegarde.
- **`beau.css`** : j'ai retiré ce qui cachait les noms des îles et changeait la disposition de l'accueil et de la fiche (le jeu a évolué depuis), et corrigé un titre blanc sur blanc dans les tickets.
- Les drapeaux se répartissent sur la plage, quel que soit le nombre de zones.
- Les objets fixes de même matière sont fusionnés : moins de travail pour la carte graphique.
- **Bras de mer** : une île peut avoir des `canaux` creusés dans le sol. Ils servent au ruisseau du barrage (Stockage), à la roue à eau (Automatisation) et aux îlots d'API.
- **Hack** : le drapeau noir porte un cadenas, pas une tête de mort (pas de personnage). Le bateau est allégé pour rester sous 1 Mo.
- **Cloud, Docker, Réseau avancé** : aucun logo ni nom de marque sur les objets. Les conteneurs s'appellent web, api, base, cache, proxy, test.
- **Le Port** n'a pas de zones : pas de drapeaux, et le bouton continue la prochaine mission de tout le jeu.
- **La carte générale** garde ses petites îles légères. Seules la mer (bleu plus profond, lagon plus clair, petites rides) et la lumière (plus chaude) changent. Ses objets ne sont donc pas les mêmes que ceux des îles en 3D.
- **Crédits** : une ligne en bas des Réglages.

- **Arbres et rochers allégés** une deuxième fois (`tools/iles/alleger-arbres.mjs`) : photos en 512, moitié moins de feuilles, un peu plus grandes.
- **Téléphone tenu droit** : vue plus proche et de plus haut. Deux doigts pour zoomer.

## La carte et l'icône
- Chaque île de la carte est une photo transparente de la vraie île 3D (`carte/`, 2,6 Mo pour les 28, gardées dès l'installation).
- **Après un changement sur une île, refaire sa photo** : `node tools/iles/photos.mjs <dossier> <île>…` puis `node tools/iles/photos-divers.mjs <dossier 2> icone` et `… bateau`, puis `node tools/iles/photos-assembler.mjs <dossier> <dossier 2>` (il faut les 28 photos dans le dossier), puis `node tools/iles/fichiers.mjs`.
- L'icône est une île fabriquée exprès dans la même 3D : un phare, une maison, des palmiers.
## Réglage « Îles en 3D »
`js/reglage3d.js` (clé `archipel-3d`, hors sauvegarde) : Automatique, Belle, Légère, Coupée. En automatique, l'île s'allège sous 30 images par seconde et l'appareil retient son niveau.

## Ouvrir une île
Toucher une île sur la carte ouvre tout de suite la liste de ses missions (demande de l'utilisateur : la 3D est trop longue à charger). La visite en 3D est le bouton « Voir en 3D » de la fiche. Quitter une mission lancée depuis la liste ramène à la liste. Toucher Le Port y ramène seulement le bateau, comme avant ; sa vue 3D n'est plus visible qu'avec `#i=port`.

## Ce qui reste imparfait
- **Fluidité jamais mesurée sur un vrai téléphone.** Ici il n'y a pas de carte graphique. Si l'image est lente, le jeu baisse seul la finesse et les effets.
- **Première ouverture d'une île : environ 7,5 Mo à télécharger** (une seule fois, puis gardés hors ligne).
- Sur téléphone, le bord de la plage et une partie du ponton sortent de l'écran : c'est le prix d'une île plus grande. On tourne avec un doigt, on s'éloigne avec deux.
- Sur la carte, les îles sont des photos des vraies îles 3D : leurs palmiers ne bougent pas (la mer, le bateau et les mouettes, si).
- Les petits textes des écrans en 3D ne se lisent pas sur téléphone. Ils sont décoratifs : rien d'utile à la mission n'y est écrit.
- Le contrôle a été fait avec Chromium. Pas d'essai sur iPhone (Safari) ni sur un vrai Android.
