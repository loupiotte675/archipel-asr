// Île Sauvegarde · Zone 5 · Les versions précédentes (clichés instantanés du serveur de fichiers, vus dans
// l'Explorateur) : les trouver, restaurer, copier à côté, le fichier effacé, quand ça ne suffit plus, et le boss.
import { pick, flow, exObj, bmission, bkSim, bkModel, shareFs, openShare, openNj, evt, state, tk, paths, somePeople, devOf, SHARE } from './bk-common.js';

const CAT = 'Les versions précédentes';
const v6 = () => { const people = somePeople(6); return { people, who: people[0] }; };
const BROKEN = [['Commercial', 'Tarifs 2027.xlsx'], ['RH', 'Planning congés.xlsx'], ['Compta', 'Factures 2026.xlsx']];
const P = (f) => `${f[0]}\\${f[1]}`;
const fxEv = (st, type) => st.__fx || [];

// ========== 1. Trouver ==========
const trouver = bmission({
  id: 'bk-z5-trouver', zone: 5, n: 1, minutes: 9,
  title: 'Les photos du serveur',
  words: ['versionsprec', 'vss'],
  variant: () => ({ ...v6(), f: pick(BROKEN) }),
  ticket: (v) => tk(v, CAT, 'Il existe des versions plus anciennes ?', `${v.who.full} demande s’il existe des versions plus anciennes de « ${v.f[1]} » (partage Commun, dossier ${v.f[0]}). Trouve-les et note l’heure de la plus récente.`, 'Afficher les versions précédentes.', 'On sait quelles versions existent.'),
  intro: () => '🧭 Le serveur de fichiers prend des « clichés instantanés » (VSS) du partage plusieurs fois par jour (ici à 7 h et 12 h). Dans l’Explorateur : clic droit sur le fichier (ou ⋮) › « Restaurer les versions précédentes » (ou Propriétés › onglet Versions précédentes). On voit la liste des versions avec leur date. Pas besoin de console : c’est sur le serveur même.',
  schema: () => flow([['📁', 'Explorateur', SHARE], ['🖱️', 'Clic droit', 'Versions précédentes'], ['📸', 'La liste', '7 h, 12 h…']], -1),
  kid: () => 'Windows Server peut garder des clichés instantanés d’un disque : son état à certaines heures. Chacun peut les ouvrir depuis l’Explorateur, avec un clic droit, sans appeler le support. Si l’onglet est vide, les clichés ne sont pas activés sur ce disque.',
  compare: () => [
    ['🕐', 'Cliché instantané', 'L’état du disque à 7 h, puis à midi.'],
    ['📁', 'Explorateur', 'Sur le partage du serveur.'],
    ['🖱️', 'Clic droit', 'Propriétés › Versions précédentes.'],
  ],
  paths: (v) => paths('fx', [v.f[0], `⋮ (clic droit) sur ${v.f[1]}`, 'Restaurer les versions précédentes']),
  sim(v, S) { return bkSim(S, { fs: shareFs(), exs: [{ id: 'q', kind: 'ask', title: '📸 La plus récente', questions: [{ q: 'Date et heure de la version précédente la plus récente (jj/mm/aaaa hh:mm) :', a: ['22/12/2026 07:00'], ph: 'jj/mm/aaaa hh:mm', why: '22/12/2026 07:00' }] }] }); },
  objectives: [openShare(), evt((v) => `Ouvre le dossier ${v.f[0]}.`, 'Clic sur le dossier.', 'fx-nav', (e, v) => e.path === v.f[0]), evt((v) => `Affiche les versions précédentes de « ${v.f[1]} ».`, '⋮ (ou clic droit) › Restaurer les versions précédentes.', 'fx-prev', (e, v) => e.path === P(v.f)), exObj('q', 'Note la plus récente.', '22/12/2026 07:00')],
  lesson: () => ['Clichés = photos du partage.', 'Clic droit › Versions précédentes.', 'Sur le serveur, sans console.'],
  flemme: () => 'Clic droit › Versions précédentes.',
});

// ========== 2. Restaurer ==========
const restaurer = bmission({
  id: 'bk-z5-restaurer', zone: 5, n: 2, minutes: 10,
  title: 'Revenir à ce matin 7 h',
  words: ['versionsprec'],
  variant: () => ({ ...v6(), f: pick(BROKEN) }),
  ticket: (v) => tk(v, CAT, `« ${v.f[1]} » est tout cassé`, `Ce matin à 9 h, quelqu’un a effacé la moitié des lignes de « ${v.f[1]} » (Commun › ${v.f[0]}) et a enregistré. Personne n’a travaillé dessus depuis. Remets-le comme à 7 h ce matin.`, 'Restaurer la version de 7 h.', 'Le fichier est réparé.'),
  intro: () => '🧭 Dans « Versions précédentes », on sélectionne la bonne version puis « Restaurer » : le fichier actuel est REMPLACÉ par la version choisie. À utiliser quand la version actuelle est mauvaise et que personne n’a fait de bon travail dessus depuis. Sinon, on préfère « Copier… » (mission suivante).',
  schema: () => flow([['📸', '07:00', 'sélectionner'], ['↩', 'Restaurer', 'remplace l’actuel'], ['✔', 'Réparé', '']], -1),
  kid: () => 'Restaurer une version précédente remplace le fichier actuel. Tout ce qui a été fait depuis est perdu. On vérifie donc que personne n’a travaillé dessus entre-temps. En cas de doute, on copie la version au lieu de la restaurer.',
  compare: () => [
    ['↩', 'Restaurer', 'Remplace le fichier actuel.'],
    ['📋', 'Copier', 'Crée une copie ailleurs, sans rien remplacer.'],
    ['🕐', 'La version', 'Choisie selon l’heure.'],
  ],
  paths: (v) => paths('fx', [v.f[0], `⋮ sur ${v.f[1]}`, 'Versions précédentes', '22/12/2026 07:00', 'Restaurer']),
  sim(v, S) { return bkSim(S, { fs: shareFs() }); },
  objectives: [openShare(), evt((v) => `Restaure « ${v.f[1]} » dans sa version de 7 h ce matin.`, 'Versions précédentes › 22/12/2026 07:00 › Restaurer.', 'fx-restore', (e, v) => e.path === P(v.f) && e.date === '22/12/2026 07:00')],
  lesson: () => ['Sélectionner la version.', 'Restaurer = remplacer l’actuel.', 'Seulement si l’actuel ne vaut rien.'],
  flemme: () => 'Restaurer remplace. Copier garde les deux.',
});

// ========== 3. Copier à côté ==========
const copier = bmission({
  id: 'bk-z5-copier', zone: 5, n: 3, minutes: 10,
  title: 'Garder les deux',
  words: ['versionsprec'],
  variant: () => ({ ...v6(), f: pick(BROKEN) }),
  ticket: (v) => tk(v, CAT, 'J’ai besoin d’un vieux chiffre', `${v.who.full} a besoin d’un chiffre qui était dans « ${v.f[1]} » hier midi, mais le fichier a été très modifié depuis (et ces modifications sont bonnes). Récupère la version d’hier 12:00 SANS toucher au fichier actuel.`, 'Copier l’ancienne version.', 'Les deux versions existent.'),
  intro: () => '🧭 « Copier… » pose une copie de l’ancienne version ailleurs (ici, sur ton Bureau), et laisse le fichier actuel tranquille. C’est le choix prudent dès que quelqu’un a fait du bon travail depuis : on ne perd rien, on va juste chercher l’info dans l’ancienne version.',
  schema: () => flow([['📸', 'Hier 12:00', 'sélectionner'], ['📋', 'Copier…', 'vers le Bureau'], ['📄', 'L’actuel', 'intact']], -1),
  kid: () => 'Quand le fichier actuel contient du travail récent, on ne le remplace pas. On copie l’ancienne version dans un autre dossier et la personne reprend ce qu’il lui faut. On garde ainsi l’ancien et le nouveau.',
  compare: () => [
    ['📋', 'Copier', 'L’ancienne version, dans un autre dossier.'],
    ['⚠️', 'Restaurer', 'Ferait perdre le travail récent.'],
    ['✅', 'Prudence', 'En cas de doute : copier.'],
  ],
  paths: (v) => paths('fx', [v.f[0], `⋮ sur ${v.f[1]}`, 'Versions précédentes', '21/12/2026 12:00', 'Copier…']),
  sim(v, S) { return bkSim(S, { fs: shareFs() }); },
  objectives: [openShare(), evt((v) => `Copie la version d’hier 12:00 de « ${v.f[1]} », sans remplacer l’actuelle.`, 'Versions précédentes › 21/12/2026 12:00 › Copier….', ['fx-copy', 'fx-restore'], (e, v) => e.type === 'fx-copy' && e.path === P(v.f) && e.date === '21/12/2026 12:00', '« Restaurer » écraserait le bon travail fait depuis : choisis « Copier… ».')],
  lesson: () => ['Copier = l’actuel reste.', 'Le choix prudent.', 'Restaurer seulement si l’actuel ne vaut rien.'],
  flemme: () => 'Travail récent : copier, pas restaurer.',
});

// ========== 4. Le fichier effacé ==========
const DEL = [['Commercial\\Devis', 'Devis 1042.pdf'], ['Compta', 'Bilan 2025.pdf'], ['Direction', 'Plan stratégique.docx']];
const efface = bmission({
  id: 'bk-z5-efface', zone: 5, n: 4, minutes: 12,
  title: 'Le fichier qui n’est plus là',
  words: ['versionsprec'],
  variant: () => ({ ...v6(), f: pick(DEL) }),
  ticket: (v) => tk(v, CAT, 'Un fichier a disparu du partage', `« ${v.f[1]} » a disparu du dossier Commun › ${v.f[0]} ce matin. Le fichier n’existe plus : impossible de faire clic droit dessus ! Récupère-le quand même (pose-le sur ton Bureau, je le remettrai).`, 'Ouvrir l’ancienne version du DOSSIER.', 'Le fichier est récupéré.'),
  intro: () => '🧭 Un fichier effacé n’est plus là pour faire un clic droit… Astuce : on ouvre les versions précédentes du DOSSIER qui le contenait (⋮ Propriétés de ce dossier › Versions précédentes), on choisit une version d’avant l’effacement et on clique « Ouvrir » : on se promène dans le dossier tel qu’il était, et on copie le fichier.',
  schema: () => flow([['📂', 'Le dossier', 'Versions précédentes'], ['📸', 'Ouvrir', 'le dossier d’avant'], ['📋', 'Copier', 'le fichier']], -1),
  kid: () => 'On ne peut pas faire un clic droit sur un fichier qui n’existe plus. On le fait sur son dossier. On ouvre une version précédente du dossier, on y trouve le fichier et on le copie. Restaurer tout le dossier remettrait aussi les autres fichiers en arrière.',
  compare: () => [
    ['📂', 'Versions du dossier', 'Le contenu du dossier à cette heure-là.'],
    ['🔎', 'Ouvrir', 'Pour chercher dedans.'],
    ['📋', 'Copier', 'Seulement le fichier perdu.'],
  ],
  paths: (v) => paths('fx', [v.f[0].replace('\\', ' › '), '⋮ Propriétés de ce dossier', 'Versions précédentes', '22/12/2026 07:00', 'Ouvrir', `⋮ sur ${v.f[1]} › Copier`]),
  sim(v, S) { return bkSim(S, { fs: shareFs({ setup: (fs) => { fs.files = fs.files.filter((f) => f.path !== P(v.f)); } }) }); },
  objectives: [openShare(), evt((v) => `Va dans le dossier ${v.f[0]}.`, 'Clic sur les dossiers.', 'fx-nav', (e, v) => e.path === v.f[0]),
    evt('Ouvre une version d’avant ce matin de CE DOSSIER.', '⋮ Propriétés de ce dossier › Versions précédentes › 22/12/2026 07:00 › Ouvrir.', 'fx-prev-open', (e, v) => e.path === v.f[0]),
    evt((v) => `Copie « ${v.f[1]} » depuis cette version.`, '⋮ sur le fichier › Copier (vers le Bureau).', 'fx-copy', (e, v) => e.path === P(v.f))],
  lesson: () => ['Fichier effacé : versions du dossier.', 'Ouvrir le dossier d’avant.', 'Copier le fichier.'],
  flemme: () => 'Clic droit sur le DOSSIER › Ouvrir › copier le fichier.',
});

// ========== 5. Trop vieux pour les clichés ==========
const tropvieux = bmission({
  id: 'bk-z5-tropvieux', zone: 5, n: 5, minutes: 13,
  title: 'Quand les clichés ne suffisent plus',
  words: ['vss', 'restauration'],
  variant: v6,
  ticket: () => tk({}, CAT, 'Fichier abîmé depuis plusieurs jours', '« Bilan 2025.pdf » (Commun › Compta) est illisible depuis le 18/12 vers 16 h. Les versions précédentes ne remontent pas si loin. Restaure-le depuis la sauvegarde de SRV-FIC01 (la copie de la nuit d’avant le problème), à son emplacement.', 'Voir que les clichés ne suffisent pas, utiliser NinjaOne.', 'Le bilan est réparé.'),
  intro: () => '🧭 Les clichés instantanés sont pratiques mais limités : quelques jours, sur le MÊME disque (si le serveur meurt, ils meurent avec). Ce n’est pas une sauvegarde ! Quand ils ne suffisent pas, on passe à la vraie sauvegarde (NinjaOne) : le serveur SRV-FIC01, la copie de la nuit d’avant le problème, le fichier dans D:\\Partages\\Commun.',
  schema: () => flow([['📸', 'Clichés', 'quelques jours'], ['❌', 'Trop vieux', 'rien'], ['💾', 'Sauvegarde', 'NinjaOne, 30 jours']], -1),
  kid: () => 'Les clichés sont gardés quelques jours seulement, et sur le même serveur. Pour un fichier plus ancien, on utilise la vraie sauvegarde. Si le disque meurt, les clichés disparaissent avec lui. Ils aident au quotidien, ils ne remplacent pas une sauvegarde.',
  compare: () => [
    ['🕐', 'Clichés', 'Rapides, mais limités dans le temps.'],
    ['💾', 'Sauvegarde', 'Plus longue durée, sur un autre support.'],
    ['⚠️', 'Même disque', 'Une panne du disque emporte aussi les clichés.'],
  ],
  paths: () => [{ goal: 'Vérifier les versions précédentes', clic: ['Explorateur de fichiers', 'Compta', '⋮ Bilan 2025.pdf › Versions précédentes'], raccourci: ['⊞ Windows + R', SHARE, 'Compta › ⋮ Bilan 2025.pdf'] }, { goal: 'Restaurer depuis la sauvegarde', clic: ['Edge › ★ NinjaOne', 'SRV-FIC01 › ↩ Restaurer des fichiers', '17/12/2026 22:00', 'D:\\Partages › Commun › Compta › Bilan 2025.pdf', 'Restaurer'], raccourci: ['⊞ Windows + R › https://rmm.entreprise.local', 'SRV-FIC01 › ↩ Restaurer', '17/12/2026 22:00 › Bilan 2025.pdf › Restaurer'] }],
  sim(v, S) {
    const fs = shareFs({ setup: (x) => { x.files.find((f) => f.path === 'Compta\\Bilan 2025.pdf').mod = '18/12/2026 16:02'; x.snaps.forEach((s) => { s.files.find((f) => f.path === 'Compta\\Bilan 2025.pdf').mod = '18/12/2026 16:02'; }); } });
    return bkSim(S, { fs, model: bkModel(v), exs: [{ id: 'q', kind: 'choose', title: '📸 Pourquoi ce n’est pas une sauvegarde', questions: [{ q: 'Les clichés instantanés…', options: [{ t: 'sont sur le même disque et ne durent que quelques jours.', ok: true }, { t: 'sont dans le cloud, comme une sauvegarde.', f: 'Ils sont sur le serveur lui-même.' }] }] }] });
  },
  objectives: [openShare(), evt('Regarde les versions précédentes de « Bilan 2025.pdf ».', 'Compta › ⋮ › Restaurer les versions précédentes.', 'fx-prev', (e) => e.path === 'Compta\\Bilan 2025.pdf'), exObj('q', 'Pourquoi ça ne suffit pas ?', 'Même disque, quelques jours'), openNj('Puis : '),
    state('Restaure « Bilan 2025.pdf » depuis la sauvegarde de la nuit d’avant le problème.', 'SRV-FIC01 › ↩ Restaurer des fichiers › 17/12/2026 22:00 › … › Compta › Bilan 2025.pdf › Restaurer.', (st) => (devOf(st.B, 'SRV-FIC01').restored || []).some((r) => r.date === '17/12/2026 22:00' && r.files.includes('D:\\Partages\\Commun\\Compta\\Bilan 2025.pdf') && r.dest === 'orig'), 'Abîmé le 18 à 16 h : la copie du 18 à 22 h est déjà abîmée, prends celle du 17.')],
  lesson: () => ['Clichés ≠ sauvegarde.', 'Quelques jours, même disque.', 'Au-delà : NinjaOne.'],
  flemme: () => 'Trop ancien pour les clichés : la sauvegarde.',
});

// ========== 6. Boss ==========
const boss = bmission({
  id: 'bk-z5-boss', zone: 5, n: 6, minutes: 13, boss: true,
  title: '👑 Le partage en désordre',
  words: ['versionsprec', 'vss'],
  variant: () => ({ ...v6(), f: pick(BROKEN), g: pick(DEL.slice(0, 1).concat([['RH\\Modèles', 'Contrat type.docx']])) }),
  ticket: (v) => tk(v, CAT, 'Deux soucis sur le partage', `1) « ${v.f[1]} » (${v.f[0]}) a été abîmé à 9 h ce matin et personne n’y a retouché : remets la version de 7 h à sa place. 2) « ${v.g[1]} » a disparu de ${v.g[0].replace('\\', ' › ')} : récupère-le sur ton Bureau depuis une version d’avant ce matin.`, 'Restaurer un fichier, en récupérer un autre.', 'Le partage est remis en ordre.'),
  intro: () => '🧭 Boss ! Un fichier abîmé (Restaurer, puisque personne n’y a retravaillé) et un fichier effacé (versions précédentes du dossier › Ouvrir › Copier).',
  schema: () => flow([['↩', 'Abîmé', 'Restaurer 07:00'], ['📂', 'Effacé', 'dossier › Ouvrir › Copier']], -1),
  kid: () => 'Deux problèmes sur le partage. Un fichier abîmé que personne n’a touché depuis : on le restaure. Un fichier disparu : on ouvre une version du dossier et on copie le fichier. On vérifie ensuite que les deux s’ouvrent bien.',
  compare: () => [
    ['↩', 'Restaurer', 'Le fichier abîmé.'],
    ['📂', 'Ouvrir le dossier', 'Retrouver le fichier disparu.'],
    ['📋', 'Copier', 'Le remettre dans le dossier actuel.'],
  ],
  paths: (v) => paths('fx', [`${v.f[0]} › ⋮ ${v.f[1]} › Versions précédentes › 07:00 › Restaurer`, `${v.g[0].replace('\\', ' › ')} › ⋮ Propriétés de ce dossier › 07:00 › Ouvrir › ⋮ ${v.g[1]} › Copier`]),
  sim(v, S) { return bkSim(S, { fs: shareFs({ setup: (fs) => { fs.files = fs.files.filter((f) => f.path !== P(v.g)); } }) }); },
  objectives: [openShare(),
    evt((v) => `« ${v.f[1]} » remis dans sa version de 7 h.`, '⋮ › Versions précédentes › 22/12/2026 07:00 › Restaurer.', 'fx-restore', (e, v) => e.path === P(v.f) && e.date === '22/12/2026 07:00'),
    evt((v) => `« ${v.g[1]} » récupéré sur le Bureau.`, 'Versions précédentes du dossier › Ouvrir › ⋮ sur le fichier › Copier.', 'fx-copy', (e, v) => e.path === P(v.g))],
  lesson: () => ['Abîmé : Restaurer (ou Copier).', 'Effacé : versions du dossier.', 'Clichés = dépannage rapide.'],
  flemme: () => 'Abîmé : restaurer. Disparu : ouvrir le dossier, copier.',
});

export const BK_Z5 = [trouver, restaurer, copier, efface, tropvieux, boss];
