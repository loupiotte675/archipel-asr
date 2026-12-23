// Île Sauvegarde · Zone 4 · Restaurer un fichier : le fichier effacé, la bonne date (fichier écrasé), un autre dossier,
// un dossier entier, le PC volé (télécharger), et le boss « la matinée catastrophe ».
import { pick, flow, exObj, bmission, bkSim, bkModel, openNj, evt, state, tk, paths, somePeople, devOf, DAYS } from './bk-common.js';

const CAT = 'Restaurer un fichier';
const v6 = () => { const people = somePeople(6); return { people, who: people[0] }; };
const docs = (v) => `C:\\Users\\${v.who.login}\\Documents`;
const done = (st, v, test) => (devOf(st.B, v.who.host).restored || []).some(test);
const FILES = [['Budget 2027.xlsx', ''], ['Rapport annuel.docx', ''], ['Liste clients.xlsx', 'Clients']];
const pathOf = (v, f) => `${docs(v)}\\${f[1] ? f[1] + '\\' : ''}${f[0]}`;

// ========== 1. Le fichier effacé ==========
const efface = bmission({
  id: 'bk-z4-efface', zone: 4, n: 1, minutes: 11,
  title: 'J’ai supprimé mon fichier !',
  words: ['restauration', 'pointrestau'],
  variant: () => ({ ...v6(), f: pick(FILES) }),
  ticket: (v) => tk(v, CAT, 'Fichier supprimé par erreur', `J’ai supprimé « ${v.f[0]} » tout à l’heure (vers 15 h) en faisant du tri, et j’ai vidé la corbeille… Vous pouvez le récupérer ? Il était dans mes Documents${v.f[1] ? `, dossier ${v.f[1]}` : ''}.`, 'Restaurer depuis la copie de midi.', 'Le fichier est revenu.', v.who),
  intro: () => '🧭 Restaurer un fichier : fiche du PC › Sauvegarde › « ↩ Restaurer des fichiers ». On choisit le point de restauration (la date de la copie) : le plus récent AVANT le problème. Ici, effacé à 15 h → la copie de 12 h 30 aujourd’hui l’a encore. On navigue dans les dossiers, on coche le fichier, on restaure à l’emplacement d’origine.',
  schema: () => flow([['↩', 'Restaurer', 'des fichiers'], ['📅', 'Point', 'avant le problème'], ['☑️', 'Cocher', 'le fichier'], ['📍', 'Origine', 'à sa place']], -1),
  kid: () => 'Pour récupérer un fichier supprimé, on choisit une copie faite avant la suppression : un point de restauration. On coche le fichier et on le remet à sa place. Si on prend un point trop récent, le fichier n’y est plus.',
  compare: () => [
    ['📅', 'Point de restauration', 'Une copie, avec sa date et son heure.'],
    ['☑️', 'Cocher', 'Choisir le fichier à récupérer.'],
    ['↩', 'Restaurer', 'Le remettre dans son dossier.'],
  ],
  paths: (v) => paths('nj', [v.who.host, 'onglet Sauvegarde', '↩ Restaurer des fichiers', `${DAYS[0]} 12:30`, `C: › Users › ${v.who.login} › Documents`, 'cocher', 'Restaurer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(), evt('Ouvre la restauration de fichiers de son PC.', 'Fiche du PC › Sauvegarde › ↩ Restaurer des fichiers.', 'bk-restore-open', (e) => e.id === 'p1'),
    evt('Choisis la copie la plus récente d’avant 15 h.', `Le point du ${DAYS[0]} 12:30.`, 'bk-restore-point', (e) => e.date === `${DAYS[0]} 12:30`),
    state((v) => `Restaure « ${v.f[0]} » à son emplacement d’origine.`, 'Coche le fichier › Restaurer vers : l’emplacement d’origine › Restaurer.', (st, v) => done(st, v, (r) => r.files.includes(pathOf(v, v.f)) && r.dest === 'orig'))],
  lesson: () => ['↩ Restaurer des fichiers.', 'Le point d’avant le problème.', 'À l’emplacement d’origine.'],
  flemme: () => 'Un point AVANT la suppression.',
});

// ========== 2. La bonne date ==========
const ecrase = bmission({
  id: 'bk-z4-ecrase', zone: 4, n: 2, minutes: 12,
  title: 'La version d’avant-hier',
  words: ['pointrestau'],
  variant: () => ({ ...v6(), f: pick(FILES.slice(0, 2)) }),
  ticket: (v) => tk(v, CAT, 'J’ai enregistré par-dessus', `Hier matin (${DAYS[1]}) vers 10 h, j’ai enregistré une mauvaise version de « ${v.f[0]} » par-dessus la bonne. Depuis, j’ai encore travaillé dessus aujourd’hui. Je voudrais retrouver la version d’avant mon erreur, SANS perdre celle d’aujourd’hui.`, 'Choisir la bonne date, garder les deux.', 'Les deux versions sont là.', v.who),
  intro: () => '🧭 Quand un fichier a été abîmé (et non effacé), la copie la plus récente contient la version abîmée ! Il faut remonter au dernier point AVANT l’erreur : erreur le 21 à 10 h → la copie du 21 à 12 h 30 a déjà la mauvaise version → on prend celle du 20. Et pour ne pas écraser le travail d’aujourd’hui : « Garder les deux » (le restauré est renommé).',
  schema: () => flow([['📅', '22/12', 'abîmé'], ['📅', '21/12 12:30', 'abîmé aussi'], ['📅', '20/12', '✔ la bonne'], ['🔀', 'Garder les deux', '']], -1),
  kid: () => 'Un fichier modifié par erreur est toujours là, mais son contenu est faux. Il faut une copie faite avant l’erreur. On demande donc à la personne quand elle a fait la modification. On restaure en gardant les deux versions, pour ne rien perdre du travail récent.',
  compare: () => [
    ['⚠️', 'Point trop récent', 'Il contient déjà l’erreur.'],
    ['✔', 'Bon point', 'Le dernier avant l’erreur.'],
    ['🔀', 'Garder les deux', 'L’ancienne version est ajoutée à côté de l’actuelle.'],
  ],
  paths: (v) => paths('nj', [v.who.host, '↩ Restaurer des fichiers', `${DAYS[2]} 12:30`, 'cocher le fichier', 'Si le fichier existe déjà : Garder les deux', 'Restaurer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(), evt('Choisis la copie d’avant l’erreur.', `Le point du ${DAYS[2]} 12:30 (le ${DAYS[1]} à 12:30, c’était déjà abîmé).`, 'bk-restore-point', (e) => e.date === `${DAYS[2]} 12:30`, 'L’erreur date d’hier 10 h : la copie d’hier 12 h 30 contient déjà la mauvaise version.'),
    state((v) => `Restaure « ${v.f[0]} » en gardant aussi la version d’aujourd’hui.`, 'Coche le fichier › Origine › Garder les deux › Restaurer.', (st, v) => done(st, v, (r) => r.date === `${DAYS[2]} 12:30` && r.files.includes(pathOf(v, v.f)) && r.dest === 'orig' && r.mode === 'keep'), 'Le choix « Remplacer » effacerait le travail d’aujourd’hui.')],
  lesson: () => ['Abîmé ≠ effacé.', 'Le dernier point AVANT l’erreur.', 'Garder les deux.'],
  flemme: () => 'Quand est arrivée l’erreur ? Un point juste avant.',
});

// ========== 3. Un autre dossier ==========
const autre = bmission({
  id: 'bk-z4-autre', zone: 4, n: 3, minutes: 10,
  title: 'Comparer avant de remplacer',
  words: ['restauration'],
  variant: () => ({ ...v6(), f: pick(FILES), dir: pick(['C:\\Restauration', 'C:\\Temp\\Restauration']) }),
  ticket: (v) => tk(v, CAT, 'Je ne sais pas quelle version est la bonne', `${v.who.full} ne sait plus si « ${v.f[0]} » d’hier (${DAYS[1]} 12:30) est meilleur que celui d’aujourd’hui. Restaure la version d’hier dans le dossier ${v.dir}, sans toucher à l’original, pour qu’elle compare.`, 'Restaurer dans un autre dossier.', 'Les deux versions sont comparables.'),
  intro: () => '🧭 « Restaurer vers : Un autre dossier » pose la copie à côté, sans toucher au fichier actuel. Parfait pour comparer, ou quand on n’est pas sûr. On indique un chemin complet (C:\\Restauration). Ensuite, la personne ouvre les deux et garde la bonne.',
  schema: () => flow([['📅', 'Copie d’hier', ''], ['📂', 'Autre dossier', 'C:\\Restauration'], ['🔍', 'Comparer', 'sans risque']], -1),
  kid: () => 'On n’est pas toujours sûr de vouloir remplacer un fichier. On peut le restaurer dans un autre dossier : l’actuel ne bouge pas. La personne compare et choisit. C’est la méthode la plus sûre quand il y a un doute.',
  compare: () => [
    ['📍', 'Origine', 'Remet le fichier à sa place et remplace l’actuel.'],
    ['📂', 'Autre dossier', 'Met l’ancienne version ailleurs.'],
    ['🔍', 'Comparer', 'La personne décide.'],
  ],
  paths: (v) => paths('nj', [v.who.host, '↩ Restaurer des fichiers', `${DAYS[1]} 12:30`, 'cocher', `Un autre dossier : ${v.dir}`, 'Restaurer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(), state((v) => `Restaure « ${v.f[0]} » d’hier dans ${v.dir}.`, (v) => `Point du ${DAYS[1]} 12:30 › cocher › Restaurer vers : Un autre dossier › ${v.dir} › Restaurer.`, (st, v) => done(st, v, (r) => r.date === `${DAYS[1]} 12:30` && r.files.includes(pathOf(v, v.f)) && r.dest === 'alt' && r.alt.toLowerCase().replace(/\\+$/, '') === v.dir.toLowerCase()))],
  lesson: () => ['Un autre dossier = sans risque.', 'Chemin complet.', 'Comparer, puis garder la bonne.'],
  flemme: () => 'Un doute : restaurer dans un autre dossier.',
});

// ========== 4. Un dossier entier ==========
const dossier = bmission({
  id: 'bk-z4-dossier', zone: 4, n: 4, minutes: 10,
  title: 'Tout le dossier a disparu',
  words: ['restauration'],
  variant: () => ({ ...v6(), dir: pick(['Contrats', 'Clients']) }),
  ticket: (v) => tk(v, CAT, 'Mon dossier a disparu', `Mon dossier « ${v.dir} » (dans Documents) a disparu ce matin, avec tout ce qu’il contenait ! Je pense l’avoir glissé par erreur quelque part. Pouvez-vous le remettre comme hier midi ?`, 'Restaurer le dossier entier.', 'Le dossier est revenu.', v.who),
  intro: () => '🧭 On peut restaurer un dossier entier d’un coup : on coche la case du DOSSIER (pas besoin d’entrer dedans et de cocher chaque fichier). Tout ce qu’il contenait revient, avec ses sous-dossiers.',
  schema: () => flow([['📁', 'Le dossier', 'case cochée'], ['📄📄📄', 'Son contenu', 'inclus'], ['↩', 'Restaurer', 'd’un coup']], -1),
  kid: () => 'Quand tout un dossier a disparu, on coche le dossier, pas chaque fichier. Ses sous-dossiers viennent avec. Avant de restaurer, on fait une recherche rapide : souvent, il a juste été déplacé dans le dossier voisin par une souris qui a glissé.',
  compare: () => [
    ['📄', 'Fichier par fichier', 'Long, avec un risque d’oubli.'],
    ['📁', 'Dossier coché', 'Tout son contenu revient.'],
    ['📂', 'Sous-dossiers', 'Inclus automatiquement.'],
  ],
  paths: (v) => paths('nj', [v.who.host, '↩ Restaurer des fichiers', `${DAYS[1]} 12:30`, `Documents › cocher 📁 ${v.dir}`, 'Restaurer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(), state((v) => `Restaure le dossier « ${v.dir} » tel qu’il était hier midi.`, (v) => `Point du ${DAYS[1]} 12:30 › Documents › cocher le dossier ${v.dir} › Restaurer.`, (st, v) => done(st, v, (r) => r.date === `${DAYS[1]} 12:30` && r.paths.includes(`${docs(v)}\\${v.dir}`) && r.dest === 'orig'), 'Coche la case à gauche du dossier, ne rentre pas dedans.')],
  lesson: () => ['Cocher le dossier.', 'Tout son contenu revient.', 'Pas fichier par fichier.'],
  flemme: () => 'Cocher le dossier entier.',
});

// ========== 5. Le PC volé ==========
const vole = bmission({
  id: 'bk-z4-vole', zone: 4, n: 5, minutes: 11,
  title: 'Le PC a été volé',
  words: ['restauration'],
  variant: () => ({ ...v6(), f: pick(FILES.slice(0, 2)) }),
  ticket: (v) => tk(v, CAT, 'PC volé dans le train', `Le portable de ${v.who.full} (${v.who.host}) a été volé hier soir. Il lui faut tout de suite « ${v.f[0]} » pour une réunion, sur un PC de prêt. Récupère le fichier depuis la sauvegarde.`, 'Télécharger depuis la sauvegarde.', 'La personne a son fichier.'),
  intro: () => '🧭 Un PC volé ou mort est hors ligne pour toujours : impossible de lui renvoyer des fichiers. Mais la sauvegarde, elle, est dans le cloud ! Dans l’assistant de restauration, on coche le fichier et on clique « ⬇ Télécharger » : un .zip arrive sur ton PC, que tu donnes à la personne. (Et on signale le vol : BitLocker protège les données sur le disque.)',
  schema: () => flow([['💻❌', 'PC volé', 'hors ligne'], ['☁️', 'Sauvegarde', 'toujours là'], ['⬇', 'Télécharger', '.zip']], -1),
  kid: () => 'Le PC est volé, mais ses fichiers ont été sauvegardés dans le cloud. On les télécharge depuis la fiche de sauvegarde de l’ancien PC et on les met sur le nouveau. On ne supprime surtout pas l’ancien appareil de NinjaOne avant : ses copies pourraient partir avec.',
  compare: () => [
    ['💻', 'PC volé', 'Hors ligne, mais ses sauvegardes existent.'],
    ['☁️', 'Cloud', 'Accessible de partout.'],
    ['⬇', 'Télécharger', 'Récupérer les fichiers dans une archive.'],
  ],
  paths: (v) => paths('nj', [v.who.host, '↩ Restaurer des fichiers', 'la copie la plus récente', 'cocher', '⬇ Télécharger']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (m) => { const d = devOf(m, v.who.host); d.online = false; d.lastSeen = 'hier 18:41'; } }) }); },
  objectives: [openNj(), evt((v) => `Télécharge « ${v.f[0]} » depuis la copie la plus récente.`, `Point du ${DAYS[0]} 12:30 › cocher › ⬇ Télécharger.`, 'bk-download', (e, v) => e.id === 'p1' && e.date === `${DAYS[0]} 12:30` && e.paths.includes(pathOf(v, v.f)), '« Restaurer » ne marche pas : le PC n’existe plus. Télécharge.')],
  lesson: () => ['PC mort = pas de restauration dessus.', 'La sauvegarde est dans le cloud.', '⬇ Télécharger.'],
  flemme: () => 'Fiche de l’ancien PC › Restaurer › Télécharger.',
});

// ========== 6. Boss ==========
const boss = bmission({
  id: 'bk-z4-boss', zone: 4, n: 6, minutes: 15, boss: true,
  title: '👑 La matinée catastrophe',
  words: ['restauration', 'pointrestau'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Rien ne va ce matin', `Catastrophe ! 1) Mon dossier « Contrats » a disparu ce matin : remettez-le comme hier midi, à sa place. 2) Hier (${DAYS[1]}) vers 9 h, j’ai abîmé « Budget 2027.xlsx » en l’enregistrant : je veux la version d’avant, mais posée dans C:\\Restauration pour comparer (ne touchez pas à l’actuel).`, 'Deux restaurations différentes.', 'Tout est revenu.', v.who),
  intro: () => '🧭 Boss ! Deux problèmes, deux réglages différents : un dossier effacé (la copie d’hier midi, à sa place) et un fichier abîmé hier matin (une copie d’AVANT hier matin, dans un autre dossier). Lis bien les heures.',
  schema: () => flow([['📁', 'Contrats', 'hier 12:30 › origine'], ['📊', 'Budget', 'avant-hier › C:\\Restauration']], -1),
  kid: () => 'Deux demandes le même matin : un dossier supprimé et un fichier mal modifié. Pour chacune, on cherche la bonne date. Le dossier revient à sa place d’origine. Le fichier va dans un autre dossier, pour comparer sans rien écraser.',
  compare: () => [
    ['📅', 'Le bon point', 'Juste avant chaque problème.'],
    ['📍', 'Origine', 'Pour ce qui a disparu.'],
    ['📂', 'Autre dossier', 'Pour ce qui existe encore.'],
  ],
  paths: (v) => paths('nj', [v.who.host, '↩ Restaurer : hier 12:30 › 📁 Contrats › origine', '↩ Restaurer : avant-hier 12:30 › Budget › C:\\Restauration']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(),
    state('Le dossier « Contrats » est revenu à sa place, comme hier midi.', `Point du ${DAYS[1]} 12:30 › cocher 📁 Contrats › Origine › Restaurer.`, (st, v) => done(st, v, (r) => r.date === `${DAYS[1]} 12:30` && r.paths.includes(`${docs(v)}\\Contrats`) && r.dest === 'orig')),
    state('La version d’avant l’erreur de « Budget 2027.xlsx » est dans C:\\Restauration.', `Point du ${DAYS[2]} 12:30 › cocher Budget › Un autre dossier : C:\\Restauration.`, (st, v) => done(st, v, (r) => r.date === `${DAYS[2]} 12:30` && r.files.includes(`${docs(v)}\\Budget 2027.xlsx`) && r.dest === 'alt' && /^c:\\restauration\\?$/i.test(r.alt)), 'Abîmé hier à 9 h : la copie d’hier 12:30 est déjà abîmée.')],
  lesson: () => ['Chaque problème, son point.', 'Effacé : la plus récente.', 'Abîmé : avant l’erreur.'],
  flemme: () => 'La bonne date, puis la bonne destination.',
});

export const BK_Z4 = [efface, ecrase, autre, dossier, vole, boss];
