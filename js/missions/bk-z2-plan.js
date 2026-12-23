// Île Sauvegarde · Zone 2 · Créer un plan : un plan « fichiers » pour un service, les exclusions, la fréquence,
// la conservation, la destination hybride, et le boss « le nouveau service ».
import { pick, flow, exObj, bmission, bkSim, bkModel, openNj, evt, state, tk, paths, somePeople, devOf, NAS, P_POSTES } from './bk-common.js';

const CAT = 'Créer un plan';
const v6 = () => { const people = somePeople(6); return { people, who: people[0], who2: people[1], who3: people[2] }; };
const planOf = (st, name) => st.B.backup.plans.find((p) => p.name.toLowerCase() === name.toLowerCase());
const lc = (a) => a.map((x) => x.toLowerCase().replace(/\\+$/, ''));
const has = (arr, x) => lc(arr).includes(x.toLowerCase());
const PROFILE = ['C:\\Users\\*\\Documents', 'C:\\Users\\*\\Desktop'];
const onPlan = (st, p, hosts) => p && hosts.every((hst) => p.devices.includes(devOf(st.B, hst).id));

// ========== 1. Un plan pour un service ==========
const fichiers = bmission({
  id: 'bk-z2-fichiers', zone: 2, n: 1, minutes: 12,
  title: 'Le plan de la direction',
  words: ['planbk'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Un plan à part pour la direction', `La direction veut son propre plan de sauvegarde : nom « Direction - Documents », dossiers Documents et Bureau de tous les profils (C:\\Users\\*\\Documents et C:\\Users\\*\\Desktop), dans le cloud, tous les jours à 12:30, gardé 30 jours. Il s’applique aux PC de ${v.who.full} et ${v.who2.full} (trouve leurs PC dans NinjaOne).`, 'Créer le plan et l’attribuer.', 'Les PC de la direction ont leur plan.'),
  intro: () => '🧭 Un plan de sauvegarde répond à cinq questions : QUOI (type « Fichiers et dossiers » + les dossiers, un par ligne ; * = tous les profils), OÙ (destination), QUAND (fréquence et heure), COMBIEN DE TEMPS (conservation en jours), et SUR QUOI (les appareils cochés). Un appareil n’a qu’un plan : en le cochant ici, il quitte son ancien plan.',
  schema: () => flow([['📁', 'Quoi', 'les dossiers'], ['☁️', 'Où', 'la destination'], ['⏰', 'Quand', '12:30'], ['🗓️', 'Combien', '30 jours'], ['🖥', 'Sur quoi', 'les PC']], -1),
  kid: () => 'Un plan de sauvegarde répond à cinq questions : quoi, où, quand, combien de temps, pour quels appareils. On le crée une fois et il s’applique à tous les appareils cochés. L’oubli classique est un dossier de travail absent de la liste : il ne sera jamais copié.',
  compare: () => [
    ['📝', 'Plan', 'L’ensemble des réglages.'],
    ['📁', 'Dossiers inclus', 'Un par ligne. Ce qui n’y est pas n’est pas sauvegardé.'],
    ['⏰', 'Planification', 'Jour, heure, fréquence.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', '＋ Nouveau plan', 'remplir', 'cocher les PC', 'Enregistrer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(), evt('Ouvre le formulaire d’un nouveau plan.', 'Sauvegarde › Plans › ＋ Nouveau plan.', 'bk-plan-new', () => true),
    state('Plan « Direction - Documents » : Documents et Bureau, cloud, 12:30 chaque jour, 30 jours.', 'Remplis chaque champ, puis Enregistrer.', (st) => { const p = planOf(st, 'Direction - Documents'); return p && p.type === 'files' && PROFILE.every((x) => has(p.include, x)) && p.dest === 'cloud' && p.sched.freq === 'daily' && p.sched.time === '12:30' && p.keep === 30; }, 'Les deux dossiers, un par ligne : C:\\Users\\*\\Documents puis C:\\Users\\*\\Desktop.'),
    state((v) => `Il s’applique aux PC de ${v.who.full} et ${v.who2.full}.`, 'Dans le plan, coche leurs deux PC (le nom du PC est dans Appareils, colonne Dernier utilisateur).', (st, v) => onPlan(st, planOf(st, 'Direction - Documents'), [v.who.host, v.who2.host]) && planOf(st, 'Direction - Documents').devices.length === 2)],
  lesson: () => ['Quoi, où, quand, combien, sur quoi.', '* = tous les profils.', 'Un appareil = un plan.'],
  flemme: () => 'Quoi, où, quand, combien de temps, qui.',
});

// ========== 2. Les exclusions ==========
const exclure = bmission({
  id: 'bk-z2-exclure', zone: 2, n: 2, minutes: 10,
  title: 'Trop de vidéos dans le cloud',
  words: ['planbk'],
  variant: () => ({ ...v6(), ext: pick([['*.mp4', '*.mov'], ['*.mp4', '*.iso'], ['*.mov', '*.iso']]) }),
  ticket: (v) => tk(v, CAT, 'L’espace cloud explose', `L’espace de sauvegarde cloud a doublé : des vidéos perso et des images disque traînent dans les Documents. Dans le plan « Postes - Documents », exclus les fichiers ${v.ext[0]} et ${v.ext[1]}, sans toucher aux exclusions déjà là.`, 'Ajouter deux exclusions.', 'Le cloud ne grossit plus pour rien.'),
  intro: () => '🧭 Les exclusions disent ce qu’on NE sauvegarde PAS : fichiers temporaires (*.tmp), Téléchargements, vidéos perso, images disque (*.iso)… Un motif par ligne : *.mp4 = tous les fichiers qui finissent par .mp4. On ajoute sans effacer les exclusions existantes. Moins de fichiers inutiles = sauvegarde plus rapide et moins chère.',
  schema: () => flow([['📁', 'Documents', 'sauvegardés'], ['🚫', '*.mp4', 'exclu'], ['💸', 'Cloud', 'moins cher']], -1),
  kid: () => 'Certains fichiers prennent beaucoup de place sans être utiles : vidéos, fichiers temporaires. On les exclut du plan avec un motif, comme *.mp4. Avant, on vérifie avec le service concerné : pour l’équipe communication, les vidéos sont peut-être le travail principal.',
  compare: () => [
    ['💾', 'Sauvegarde', 'Copie tout ce qui est inclus.'],
    ['🚫', 'Exclusion', 'Ce qu’on ne copie pas.'],
    ['✱', '*.mp4', 'Tous les fichiers qui finissent par .mp4.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Postes - Documents', 'Exclusions : une par ligne', 'Enregistrer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(), evt('Ouvre le plan « Postes - Documents ».', 'Sauvegarde › Plans › Postes - Documents.', 'bk-plan-open', (e) => e.name === 'Postes - Documents'),
    state((v) => `Exclus ${v.ext[0]} et ${v.ext[1]}.`, (v) => `Exclusions : ajoute ${v.ext[0]} et ${v.ext[1]} (une par ligne) › Enregistrer.`, (st, v) => { const p = planOf(st, 'Postes - Documents'); return v.ext.every((x) => has(p.exclude, x)); }),
    state('Les anciennes exclusions sont toujours là.', 'Garde *.tmp et C:\\Users\\*\\Downloads.', (st, v) => { const p = planOf(st, 'Postes - Documents'); return v.ext.every((x) => has(p.exclude, x)) && has(p.exclude, '*.tmp') && has(p.exclude, 'C:\\Users\\*\\Downloads'); })],
  lesson: () => ['Exclusion = ce qu’on ne garde pas.', '*.ext = tous ces fichiers.', 'Ajouter sans effacer.'],
  flemme: () => 'Demander, puis exclure *.mp4.',
});

// ========== 3. La fréquence ==========
const frequence = bmission({
  id: 'bk-z2-frequence', zone: 2, n: 3, minutes: 10,
  title: 'Perdre au maximum une heure',
  words: ['rpo'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'La compta ne veut pas perdre une demi-journée', 'La comptabilité a perdu une matinée de saisie la semaine dernière. La direction exige : « jamais plus d’une heure de travail perdue ». Adapte le plan « Compta - Documents ».', 'Choisir la bonne fréquence.', 'Le RPO de la compta est d’une heure.'),
  intro: () => '🧭 Le RPO décide la fréquence. « Au plus 1 jour perdu » → tous les jours ; « au plus 1 heure » → toutes les heures. Sauvegarder plus souvent coûte un peu plus de place, mais les incrémentales sont petites : seulement ce qui a changé dans l’heure.',
  schema: () => flow([['🎯', 'RPO', '1 heure'], ['⏰', 'Fréquence', 'toutes les heures'], ['➕', 'Incrémentales', 'petites']], -1),
  kid: () => 'La fréquence fixe ce qu’on peut perdre. Une sauvegarde par jour : jusqu’à 24 heures de travail. Une par heure : au plus une heure. On choisit la fréquence élevée pour les données qui changent beaucoup, car elle utilise plus de place et de réseau.',
  compare: () => [
    ['🕐', 'Toutes les heures', 'RPO d’une heure.'],
    ['🗓️', 'Tous les jours', 'RPO de 24 heures.'],
    ['⏪', 'RPO', 'Le travail qu’on accepte de perdre.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Compta - Documents', 'Fréquence', 'Enregistrer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (m) => { const p = { ...P_POSTES(), name: 'Compta - Documents', devices: ['p3'] }; m.backup.plans[0].devices = m.backup.plans[0].devices.filter((x) => x !== 'p3'); devOf(m, v.who3.host).backup.plan = p.name; m.backup.plans.push(p); } }) }); },
  objectives: [openNj(), evt('Ouvre le plan « Compta - Documents ».', 'Sauvegarde › Plans › Compta - Documents.', 'bk-plan-open', (e) => e.name === 'Compta - Documents'),
    state('Règle la fréquence pour ne jamais perdre plus d’une heure.', 'Fréquence : Toutes les heures › Enregistrer.', (st) => planOf(st, 'Compta - Documents').sched.freq === 'hourly')],
  lesson: () => ['RPO → fréquence.', '1 heure = toutes les heures.', 'Les incrémentales restent petites.'],
  flemme: () => 'Perdre 1 h au maximum = sauvegarder chaque heure.',
});

// ========== 4. La conservation ==========
const garder = bmission({
  id: 'bk-z2-garder', zone: 2, n: 4, minutes: 10,
  title: 'Trop tard pour revenir en arrière',
  words: ['retention'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Fichier disparu il y a 3 semaines', `${v.who.full} s’aperçoit qu’un dossier a disparu il y a trois semaines. Mais le plan « Postes - Documents » ne garde les copies que 14 jours : impossible de revenir aussi loin. Pour l’avenir, règle la conservation pour pouvoir revenir au moins 2 mois en arrière.`, 'Augmenter la conservation.', 'On pourra revenir 2 mois en arrière.'),
  intro: () => '🧭 La conservation (rétention) dit combien de temps on garde les anciennes copies. 14 jours : un fichier effacé il y a 3 semaines est perdu pour toujours. On choisit selon le besoin : souvent 30 à 90 jours pour les postes, plus pour les serveurs (et des années pour certaines obligations légales, comme la compta).',
  schema: () => flow([['🗓️', '14 jours', 'trop court'], ['⏪', '3 semaines', 'perdu !'], ['🗓️', '60 jours', 'on retrouve']], -1),
  kid: () => 'La rétention est la durée pendant laquelle on garde les anciennes copies. Avec 14 jours, un fichier effacé il y a trois semaines est perdu. Une durée plus longue demande plus de place. Certaines données, comme la comptabilité, ont une durée fixée par la loi.',
  compare: () => [
    ['📅', 'Rétention', 'Le nombre de jours gardés.'],
    ['🗑️', 'Après', 'Les copies plus anciennes sont supprimées.'],
    ['📦', 'Plus long', 'Plus de sécurité, plus de place utilisée.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Postes - Documents', 'Conserver les versions (jours)', 'Enregistrer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (m) => { m.backup.plans[0].keep = 14; } }), exs: [{ id: 'q', kind: 'ask', title: '🗓️ La conservation actuelle', questions: [{ q: 'Combien de jours le plan garde-t-il aujourd’hui ?', a: ['14'], ph: 'jours', why: '14 jours' }] }] }); },
  objectives: [openNj(), exObj('q', 'Lis la conservation actuelle.', '14'), state('Règle la conservation à au moins 2 mois.', 'Conserver les versions : 60 (ou plus) › Enregistrer.', (st) => planOf(st, 'Postes - Documents').keep >= 60, '2 mois ≈ 60 jours.')],
  lesson: () => ['Rétention = jusqu’où on remonte.', 'Trop court = perdu pour toujours.', '30 à 90 jours pour les postes.'],
  flemme: () => 'Rétention = jusqu’où on peut revenir.',
});

// ========== 5. La destination hybride ==========
const hybride = bmission({
  id: 'bk-z2-hybride', zone: 2, n: 5, minutes: 11,
  title: 'Une copie au bureau, une dans le cloud',
  words: ['regle321', 'nas'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Respecter 3-2-1 sur les postes', `Les postes ne sont sauvegardés que dans le cloud. Pour respecter 3-2-1 et restaurer plus vite, ajoute une copie sur le NAS du bureau (partage ${NAS}) en plus du cloud, dans le plan « Postes - Documents ».`, 'Passer la destination en hybride.', 'Les postes respectent 3-2-1.'),
  intro: () => '🧭 Destination « Hybride : local + cloud » : chaque sauvegarde va sur le NAS du bureau (restauration rapide, même sans Internet) ET dans le cloud (hors du bureau, en cas d’incendie ou de vol). Le chemin local est un partage réseau complet qui commence par deux barres : \\\\NAS01\\Sauvegardes.',
  schema: () => flow([['🖥', 'PC', 'l’original'], ['📦', 'NAS', '\\\\NAS01\\…'], ['☁️', 'Cloud', 'hors du bureau']], -1),
  kid: () => 'Un plan hybride envoie deux copies : une sur le NAS du bureau, une dans le cloud. La copie locale se restaure vite. Celle du cloud reste disponible si le bureau est détruit ou si le NAS est chiffré par un pirate. Avec une seule des deux, on perd soit la vitesse, soit la sécurité.',
  compare: () => [
    ['📦', 'Local (NAS)', 'Restauration rapide, même sans Internet.'],
    ['☁️', 'Cloud', 'Hors du bureau, mais dépend de la vitesse d’Internet.'],
    ['🔀', 'Hybride', 'Les deux copies.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Postes - Documents', 'Destination : Hybride', `Chemin local : ${NAS}`, 'Enregistrer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(), state('Destination : hybride (local + cloud).', 'Plan Postes - Documents › Destination : Hybride › Enregistrer.', (st) => planOf(st, 'Postes - Documents').dest === 'hybrid'),
    state('Le chemin local est le partage du NAS.', `Chemin local : ${NAS}.`, (st) => planOf(st, 'Postes - Documents').dest === 'hybrid' && planOf(st, 'Postes - Documents').nas.toLowerCase().replace(/\\+$/, '') === NAS.toLowerCase())],
  lesson: () => ['Hybride = NAS + cloud.', 'NAS : rapide ; cloud : sûr.', '\\\\serveur\\partage.'],
  flemme: () => 'NAS pour la vitesse, cloud pour la sécurité.',
});

// ========== 6. Boss ==========
const boss = bmission({
  id: 'bk-z2-boss', zone: 2, n: 6, minutes: 16, boss: true,
  title: '👑 Le nouveau service',
  words: ['planbk', 'retention', 'regle321'],
  variant: () => ({ ...v6(), ext: pick(['*.mp4', '*.iso', '*.mov']) }),
  ticket: (v) => tk(v, CAT, 'Plan de sauvegarde du service Études', `Nouveau service « Études » : ${v.who.full}, ${v.who2.full} et ${v.who3.full}. Crée le plan « Etudes - Documents » : Documents et Bureau de tous les profils ; pas de Téléchargements (C:\\Users\\*\\Downloads) ni de fichiers ${v.ext} ; respecte 3-2-1 avec le NAS ${NAS} ; on doit pouvoir perdre au maximum une heure de travail et remonter 90 jours en arrière. Applique-le à leurs trois PC.`, 'Un plan complet, sans aide.', 'Le service Études est protégé.'),
  intro: () => '🧭 Boss ! Tout ce que tu as appris : les dossiers (un par ligne, * pour tous les profils), les exclusions, la destination qui respecte 3-2-1, la fréquence qui découle du RPO, la conservation, et les bons appareils.',
  schema: () => flow([['📁', 'Dossiers', '+ exclusions'], ['🔀', 'Hybride', '3-2-1'], ['⏰', 'Toutes les heures', 'RPO 1 h'], ['🗓️', '90 jours', ''], ['🖥', '3 PC', '']], -1),
  kid: () => 'Un nouveau service a besoin d’un plan complet. On part de ses contraintes : quels dossiers, combien de travail perdu acceptable, combien de temps garder. On traduit chaque réponse en réglage, puis on lance une première sauvegarde pour vérifier.',
  compare: () => [
    ['📝', 'Le plan', 'Quoi, où, quand, combien de temps, qui.'],
    ['✅', 'Les contraintes', 'Ce que demande le service.'],
    ['💾', 'Résultat', 'La première sauvegarde réussit.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', '＋ Nouveau plan', 'tout remplir', 'cocher les 3 PC', 'Enregistrer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(),
    state('Le plan « Etudes - Documents » sauvegarde Documents et Bureau.', 'Nouveau plan › Fichiers et dossiers › les 2 dossiers.', (st) => { const p = planOf(st, 'Etudes - Documents'); return p && p.type === 'files' && PROFILE.every((x) => has(p.include, x)); }),
    state((v) => `Il exclut les Téléchargements et les ${v.ext}.`, (v) => `Exclusions : C:\\Users\\*\\Downloads et ${v.ext}.`, (st, v) => { const p = planOf(st, 'Etudes - Documents'); return p && has(p.exclude, 'C:\\Users\\*\\Downloads') && has(p.exclude, v.ext); }),
    state('Il respecte 3-2-1, une heure de perte au maximum, 90 jours.', `Hybride + ${NAS} · Toutes les heures · 90 jours.`, (st) => { const p = planOf(st, 'Etudes - Documents'); return p && p.dest === 'hybrid' && p.nas.toLowerCase().replace(/\\+$/, '') === NAS.toLowerCase() && p.sched.freq === 'hourly' && p.keep >= 90; }),
    state('Il s’applique aux trois PC du service (et à eux seuls).', 'Coche leurs trois PC.', (st, v) => { const p = planOf(st, 'Etudes - Documents'); return onPlan(st, p, [v.who.host, v.who2.host, v.who3.host]) && p.devices.length === 3; })],
  lesson: () => ['Quoi, où, quand, combien, sur quoi.', 'Les contraintes donnent les réglages.', 'Vérifier avant d’enregistrer.'],
  flemme: () => 'Chaque contrainte = un réglage du plan.',
});

export const BK_Z2 = [fichiers, exclure, frequence, garder, hybride, boss];
