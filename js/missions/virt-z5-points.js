// Île Virtualisation · Zone 5 · Les points de contrôle : en faire un avant une mise à jour, revenir en arrière,
// production ou standard, la liste, faire le ménage, et le boss « la mise à jour du soir ».
import { h, pick, rint, flow, exObj, wrap, ex, tk, vmission, hvServer, hvHost, baseVMs, openHv, hvCoach, act, mkVM } from './virt-common.js';

const CAT = 'Points de contrôle';
const sim = (v, S, H, exs) => { S.st.H = H; return wrap(exs ? ex(S, exs) : null, hvServer({ S, H }).el); };
const fleet = (mod) => { const H = hvHost(); H.vms = baseVMs(); if (mod) mod(H); return H; };
const BROKEN = 'ERREUR : le logiciel ne démarre plus depuis la mise à jour';
const cp = (name, date, mark = 'normal', state = 'off') => ({ name, mark, state, size: 6, date });
const cpObj = (text, test) => act(text, (v) => `${v.vm || 'La VM'} › Point de contrôle.`, (v) => `Checkpoint-VM -Name ${v.vm || '…'} -SnapshotName Avant-MAJ`, (e, v, st) => e.type === 'hv-cp' && test(e, v, st), ['Sélectionne la VM › « Point de contrôle » (à droite).', 'Checkpoint-VM -Name … -SnapshotName …']);
const applyObj = (text, test) => act(text, (v) => `${v.vm} › Points de contrôle › Appliquer.`, (v) => `Restore-VMCheckpoint -VMName ${v.vm} -Name ${v.cp || '…'}`, (e, v, st) => e.type === 'hv-cp-apply' && test(e, v, st), ['Sélectionne la VM : la liste des points de contrôle est sous le détail.', 'Get-VMCheckpoint -VMName … puis Restore-VMCheckpoint -VMName … -Name …']);

// ========== 1. Avant la mise à jour ==========
const avant = vmission({
  id: 'virt-z5-avant', zone: 5, n: 1, minutes: 10,
  title: 'La photo avant la mise à jour',
  words: ['pointcontrole'],
  variant: () => ({ vm: pick(['SRV-APP01', 'SRV-FIC01']) }),
  ticket: (v) => tk(v, CAT, `Mise à jour de ${v.vm}`, `Ce soir, l’éditeur installe une grosse mise à jour sur ${v.vm}. Fais un point de contrôle juste avant, pour pouvoir revenir en arrière si ça casse.`, 'Faire un point de contrôle.', 'On peut revenir en arrière en cas de problème.'),
  intro: () => '🧭 Un POINT DE CONTRÔLE (on dit aussi « snapshot »), c’est l’état ENREGISTRÉ de la VM à un instant. Si la mise à jour casse tout, on « applique » le point de contrôle et la VM revient exactement à cet état. On en fait un juste AVANT une opération risquée.',
  schema: () => flow([['📸', 'Point de contrôle', 'état gardé'], ['🔧', 'Mise à jour', 'risquée'], ['↩️', 'Si ça casse', 'on revient']], -1),
  kid: () => 'Un point de contrôle garde l’état d’une VM à un instant. On en crée un juste avant une mise à jour risquée. Si elle se passe mal, on revient en arrière en quelques minutes. Ce n’est pas une sauvegarde : il est sur le même disque que la VM.',
  compare: () => [
    ['⏪', 'Le point de contrôle', 'Clic droit sur la VM › Point de contrôle. Aussi appelé snapshot.'],
  ],
  paths: (v) => [{ goal: 'Faire un point de contrôle', clic: ['Gestionnaire Hyper-V', v.vm, 'Point de contrôle'], raccourci: ['PowerShell', `Checkpoint-VM -Name ${v.vm} -SnapshotName Avant-MAJ`] }],
  notes: () => ['Dans le Gestionnaire, le nom est automatique (nom de la VM + date). En PowerShell, on choisit un nom parlant.'],
  sim(v, S) { return sim(v, S, fleet()); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-cp' && e.name !== v.vm) S.coach(`C’est sur ${v.vm} qu’on fait la mise à jour.`); },
  objectives: [openHv, cpObj((v) => `Fais un point de contrôle de ${v.vm}.`, (e, v) => e.name === v.vm)],
  lesson: () => ['Point de contrôle = état de la VM à un instant.', 'Juste avant une opération risquée.'],
  flemme: () => 'Avant une opération risquée, pas à la place d’une sauvegarde.',
});

// ========== 2. Revenir en arrière ==========
const revenir = vmission({
  id: 'virt-z5-revenir', zone: 5, n: 2, minutes: 11,
  title: 'Annuler la mise à jour',
  words: ['pointcontrole'],
  variant: () => ({ vm: 'SRV-APP01', cp: pick(['Avant-MAJ', 'Avant-MAJ-v8', 'Avant-Correctif']) }),
  ticket: (v) => tk(v, CAT, `${v.vm} cassé depuis la mise à jour`, `Depuis la mise à jour d’hier soir, le logiciel de ${v.vm} ne démarre plus. Heureusement, un point de contrôle « ${v.cp} » a été fait juste avant. Remets la VM comme avant, et vérifie qu’elle fonctionne.`, 'Appliquer le point de contrôle, redémarrer.', `${v.vm} fonctionne comme avant la mise à jour.`),
  intro: () => '🧭 APPLIQUER un point de contrôle remet la VM dans l’état enregistré. Tout ce qui s’est passé depuis est PERDU (sauf si on choisit « Créer un point de contrôle et appliquer », qui garde l’état actuel de côté). Un point de contrôle de production remet la VM éteinte : on la redémarre ensuite.',
  schema: () => flow([['💥', 'VM cassée', ''], ['↩️', 'Appliquer', 'le point de contrôle'], ['▶️', 'Démarrer', ''], ['✅', 'Comme avant', '']], -1),
  kid: () => 'Appliquer un point de contrôle remet la VM comme elle était à ce moment. Tout ce qui a été fait depuis est perdu : fichiers, mails, réglages. On le fait donc vite après le problème, et en prévenant les personnes qui utilisent ce serveur.',
  compare: () => [
    ['🔄', 'Appliquer', 'Retour à l’état enregistré. La VM peut être éteinte ensuite : la redémarrer.'],
  ],
  paths: (v) => [{ goal: 'Revenir en arrière', clic: ['Gestionnaire Hyper-V', v.vm, `${v.cp} › Appliquer`, 'Démarrer', 'Se connecter…'], raccourci: ['PowerShell', `Restore-VMCheckpoint -VMName ${v.vm} -Name ${v.cp}`, `Start-VM -Name ${v.vm}`] }],
  notes: () => ['Les données créées depuis le point de contrôle (fichiers, commandes…) sont perdues : on prévient les utilisateurs.'],
  sim(v, S) { return sim(v, S, fleet((H) => { const x = H.find(v.vm); x.mark = BROKEN; x.cps = [cp(v.cp, '21/12/2026 20:58:12')]; })); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, applyObj((v) => `Applique « ${v.cp} » sur ${v.vm}.`, (e, v) => e.name === v.vm && e.cp === v.cp),
    act((v) => `Redémarre ${v.vm}.`, 'Démarrer.', (v) => `Start-VM -Name ${v.vm}`, (e, v, st) => e.type === 'hv-start' && e.name === v.vm && e.ok && st.H.find(v.vm).mark === 'normal')],
  lesson: () => ['Appliquer = revenir à l’état enregistré.', 'Ce qui a été fait depuis est perdu.', 'Puis redémarrer.'],
  flemme: () => 'Appliquer = tout ce qui suit est perdu.',
});

// ========== 3. Production ou standard ==========
const types = vmission({
  id: 'virt-z5-types', zone: 5, n: 3, minutes: 10,
  title: 'Production ou standard ?',
  words: ['pointcontrole'],
  ticket: (v) => tk(v, CAT, 'Points de contrôle du labo', 'Sur SRV-TEST01, on teste des logiciels et on veut revenir EXACTEMENT à l’instant du point de contrôle, programmes ouverts compris. Change son type de points de contrôle en « standard ».', 'Mettre les points de contrôle en standard.', 'SRV-TEST01 fait des points de contrôle standard.'),
  intro: () => '🧭 Deux types de points de contrôle. PRODUCTION (par défaut) : comme un arrêt propre de Windows, sans la mémoire : sûr pour les serveurs (bases de données, Active Directory). STANDARD : capture aussi la MÉMOIRE (l’état exact, programmes ouverts) : pratique pour les tests, dangereux pour les serveurs qui se synchronisent.',
  schema: () => flow([['🏭', 'Production', 'propre, sans la mémoire'], ['🧪', 'Standard', 'tout, mémoire comprise']], -1),
  kid: () => 'Un point de contrôle de production enregistre un état propre des disques, sans la mémoire. Il convient aux serveurs. Un point standard enregistre aussi la mémoire et les programmes ouverts. Pratique pour des tests, il peut abîmer une base de données ou un contrôleur de domaine quand on revient en arrière.',
  compare: () => [
    ['✅', 'Production', 'Le réglage par défaut, pour les serveurs.'],
    ['🧪', 'Standard', 'Avec la mémoire, pour les machines de test.'],
  ],
  paths: () => [{ goal: 'Changer le type', clic: ['Gestionnaire Hyper-V', 'SRV-TEST01', 'Paramètres…', 'Points de contrôle', 'standard'], raccourci: ['PowerShell', 'Set-VM -Name SRV-TEST01 -CheckpointType Standard'] }],
  notes: () => ['Ne jamais appliquer un point de contrôle standard sur un contrôleur de domaine : risque de désynchronisation.'],
  sim(v, S) { return sim(v, S, fleet(), [{ id: 'sort', kind: 'sort', title: '📸 Quel type ?', cats: [{ id: 'prod', label: '🏭 Production' }, { id: 'std', label: '🧪 Standard' }], items: [{ t: 'Le contrôleur de domaine SRV-DC01', cat: 'prod', why: 'Jamais de standard sur un DC.' }, { t: 'Le serveur de base de données', cat: 'prod', why: 'Cohérence des données.' }, { t: 'La VM de test d’un logiciel', cat: 'std', why: 'On veut l’état exact.' }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [exObj('sort', 'Range les VM.', 'DC et base : production ; test : standard.'), openHv, act('Mets SRV-TEST01 en points de contrôle standard.', 'SRV-TEST01 › Paramètres… › Points de contrôle › standard › OK.', 'Set-VM -Name SRV-TEST01 -CheckpointType Standard', (e) => e.type === 'hv-set' && e.name === 'SRV-TEST01' && e.what === 'cptype' && e.value === 'Standard', ['Paramètres… › page « Points de contrôle ».', 'Set-VM … -CheckpointType Standard'])],
  lesson: () => ['Production = serveurs.', 'Standard = tests (avec la mémoire).'],
  flemme: () => 'Production pour les serveurs, standard pour les tests.',
});

// ========== 4. La liste ==========
const liste = vmission({
  id: 'virt-z5-liste', zone: 5, n: 4, minutes: 10,
  title: 'Le vieux point de contrôle',
  words: ['pointcontrole'],
  variant: () => ({ n: rint(2, 4) }),
  ticket: (v) => tk(v, CAT, 'Points de contrôle de SRV-FIC01', 'Le serveur de fichiers SRV-FIC01 ralentit. On soupçonne de vieux points de contrôle oubliés. Combien en a-t-il, et quel est le nom du plus ancien ?', 'Lister les points de contrôle.', 'On sait ce qui traîne sur SRV-FIC01.'),
  intro: () => '🧭 Un point de contrôle n’est PAS une sauvegarde : il est stocké sur le même disque, et la VM écrit ensuite dans un fichier de différences (.avhdx) qui grossit tous les jours et ralentit tout. On les garde quelques jours au maximum. Première étape : les lister.',
  schema: () => flow([['📋', 'La liste', ''], ['🕰️', 'Le plus ancien', ''], ['🐌', 'Ralentit', 'plus il est vieux']], -1),
  kid: () => 'Chaque point de contrôle crée un fichier .avhdx qui grossit tout le temps. Oublié pendant des mois, il ralentit la VM et peut remplir le disque de l’hôte. On les garde quelques jours au plus. On vérifie régulièrement la liste.',
  compare: () => [
    ['📅', 'Un vieux point de contrôle', 'À repérer par sa date, puis à supprimer.'],
  ],
  paths: () => [{ goal: 'Lister', clic: ['Gestionnaire Hyper-V', 'SRV-FIC01', 'Points de contrôle'], raccourci: ['PowerShell', 'Get-VMCheckpoint -VMName SRV-FIC01'] }],
  notes: () => ['Le plus ancien est en haut de la liste.'],
  sim(v, S) { const names = ['Avant-migration', 'Avant-MAJ-mars', 'Test-quotas', 'Avant-MAJ-juin'].slice(0, v.n); const dates = ['03/02/2026 19:02:41', '14/03/2026 20:11:05', '22/05/2026 17:40:12', '18/06/2026 21:30:00']; return sim(v, S, fleet((H) => { H.find('SRV-FIC01').cps = names.map((n, i) => cp(n, dates[i])); }), [{ id: 'q', kind: 'ask', title: '📋 La liste', questions: [{ q: 'Combien de points de contrôle a SRV-FIC01 ?', a: [String(v.n)], ph: 'nombre', why: String(v.n) }, { q: 'Nom du plus ancien :', a: ['Avant-migration', 'avant-migration'], ph: 'nom', why: 'Avant-migration (février).' }] }, { id: 'save', kind: 'choose', title: '🧠 Sauvegarde ?', questions: [{ q: 'Si le disque D: de l’hôte tombe en panne, les points de contrôle :', options: [{ t: 'Sont perdus avec la VM', ok: true, f: 'Oui : ils sont sur le même disque. Ce n’est pas une sauvegarde.' }, { t: 'Permettent de tout récupérer', f: 'Non : ils sont au même endroit que la VM.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, { text: (v) => (v.route === 'clic' ? 'Sélectionne SRV-FIC01 et regarde ses points de contrôle.' : 'Get-VMCheckpoint -VMName SRV-FIC01'), solution: (v) => (v.route === 'clic' ? 'Clique sur SRV-FIC01.' : 'Get-VMCheckpoint -VMName SRV-FIC01'), hints: ['La boîte « Points de contrôle ».'], done: (e, v) => (v.route === 'clic' ? e.type === 'hv-vm' && e.name === 'SRV-FIC01' : e.type === 'hv-cplist' && e.name === 'SRV-FIC01') }, exObj('q', 'Réponds.', 'Compte, et le premier de la liste.'), exObj('save', 'Réponds à la question.', 'Perdus avec la VM.')],
  lesson: () => ['Pas une sauvegarde.', 'Les vieux ralentissent.', 'Get-VMCheckpoint.'],
  flemme: () => 'Quelques jours maximum.',
});

// ========== 5. Faire le ménage ==========
const menage = vmission({
  id: 'virt-z5-menage', zone: 5, n: 5, minutes: 11,
  title: 'Faire le ménage',
  words: ['pointcontrole'],
  ticket: (v) => tk(v, CAT, 'Nettoyer SRV-FIC01', 'Les vieux points de contrôle de SRV-FIC01 ne servent plus (les mises à jour se sont bien passées). Supprime-les tous pour récupérer la place et les performances. La VM reste allumée.', 'Supprimer tous les points de contrôle.', 'SRV-FIC01 n’a plus de vieux points de contrôle.'),
  intro: () => '🧭 SUPPRIMER un point de contrôle ne casse rien : Hyper-V FUSIONNE les changements dans le disque principal (la VM garde son état actuel). C’est sans danger, même VM allumée. En PowerShell : Remove-VMCheckpoint -VMName … -Name * pour tous.',
  schema: () => flow([['📸📸📸', 'Vieux points', ''], ['🔀', 'Fusion', 'dans le disque'], ['🚀', 'Plus rapide', '']], -1),
  kid: () => 'Supprimer un point de contrôle ne fait pas perdre le travail récent. Hyper-V fusionne les changements dans le disque principal, puis efface le fichier .avhdx. On passe toujours par la console. Supprimer ce fichier à la main casse la VM.',
  compare: () => [
    ['🗑️', 'Supprimer un point de contrôle', 'Dans la console, jamais dans l’Explorateur.'],
  ],
  paths: () => [{ goal: 'Tout supprimer', clic: ['Gestionnaire Hyper-V', 'SRV-FIC01', 'chaque point › Supprimer'], raccourci: ['PowerShell', 'Remove-VMCheckpoint -VMName SRV-FIC01 -Name *'] }],
  notes: () => ['Ne jamais supprimer les fichiers .avhdx à la main dans l’Explorateur : la VM serait cassée. Toujours passer par Hyper-V.'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.find('SRV-FIC01').cps = [cp('Avant-migration', '03/02/2026 19:02:41'), cp('Avant-MAJ-mars', '14/03/2026 20:11:05'), cp('Test-quotas', '22/05/2026 17:40:12')]; }), [{ id: 'q', kind: 'choose', title: '🧠 Sans danger ?', questions: [{ q: 'Supprimer un point de contrôle de la VM :', options: [{ t: 'Fusionne les changements : la VM garde son état actuel', ok: true, f: 'Oui : rien n’est perdu.' }, { t: 'Remet la VM comme à l’instant enregistré', f: 'Non : ça, c’est « Appliquer ».' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-cp-apply') S.coach('Attention : « Appliquer » remet la VM dans le passé ! Pour faire le ménage, c’est « Supprimer ».'); },
  objectives: [exObj('q', 'Réponds à la question.', 'Fusion, rien de perdu.'), openHv, act('Supprime tous les points de contrôle de SRV-FIC01.', 'SRV-FIC01 › chaque point de contrôle › Supprimer.', 'Remove-VMCheckpoint -VMName SRV-FIC01 -Name *', (e, v, st) => e.type === 'hv-cp-del' && e.name === 'SRV-FIC01' && st.H.find('SRV-FIC01').cps.length === 0, ['Sélectionne SRV-FIC01 : chaque ligne a un bouton « Supprimer ».', 'Remove-VMCheckpoint -VMName SRV-FIC01 -Name *'])],
  lesson: () => ['Supprimer = fusionner, sans danger.', 'Appliquer ≠ supprimer.'],
  flemme: () => 'Supprimer dans la console : les données restent.',
});

// ========== 6. Boss : la mise à jour du soir ==========
const boss = vmission({
  id: 'virt-z5-boss', zone: 5, n: 6, minutes: 15, boss: true,
  title: 'La mise à jour du soir',
  words: ['pointcontrole'],
  variant: () => ({ vm: 'SRV-APP01' }),
  ticket: (v) => tk(v, CAT, 'Mise à jour risquée sur SRV-APP01', 'Ce soir, mise à jour du logiciel métier sur SRV-APP01. Fais un point de contrôle avant. Si ça casse, remets la VM comme avant et redémarre-la. À la fin, ne laisse traîner aucun point de contrôle.', 'Point de contrôle, retour arrière, ménage.', 'SRV-APP01 fonctionne et aucun point de contrôle ne traîne.'),
  intro: () => '👑 Le cycle complet : 1) POINT DE CONTRÔLE juste avant. 2) La mise à jour. 3) Si ça casse : APPLIQUER, puis redémarrer. 4) Quand tout va bien : SUPPRIMER le point de contrôle (pour ne pas ralentir la VM).',
  schema: (v, st) => flow([['📸', 'Point de contrôle', st.c ? '✓' : ''], ['↩️', 'Retour', st.a ? '✓' : ''], ['▶️', 'Redémarrer', st.s ? '✓' : ''], ['🧹', 'Ménage', st.d ? '✓' : '']], [st.c, st.a, st.s, st.d].filter(Boolean).length - 1),
  kid: () => 'Une mise à jour se fait en quatre temps : créer un point de contrôle, mettre à jour, revenir en arrière si ça casse, puis supprimer le point quand tout va bien. La dernière étape est celle qu’on oublie le plus.',
  compare: () => [
    ['🔁', 'Le cycle', 'Créer, tester, appliquer si besoin, supprimer.'],
  ],
  paths: (v) => [{ goal: 'Le cycle complet', clic: [v.vm, 'Point de contrôle', '… Appliquer', 'Démarrer', 'Supprimer'], raccourci: [`Checkpoint-VM -Name ${v.vm} -SnapshotName Avant-MAJ`, `Restore-VMCheckpoint -VMName ${v.vm} -Name Avant-MAJ`, `Start-VM -Name ${v.vm}`, `Remove-VMCheckpoint -VMName ${v.vm} -Name *`] }],
  notes: () => ['Après la mise à jour qui a raté, l’éditeur corrigera et on recommencera… avec un nouveau point de contrôle.'],
  sim(v, S) { return sim(v, S, fleet()); },
  react(e, v, st, S) {
    hvCoach(e, v, st, S);
    if (e.type === 'hv-cp' && e.name === v.vm && !st.c) { st.c = true; setTimeout(() => { const x = st.H.find(v.vm); x.mark = BROKEN; st.H.refresh(); S.coach('🔧 L’éditeur installe la mise à jour… 💥 Le logiciel ne démarre plus ! Reviens au point de contrôle.'); }, 400); }
    if (e.type === 'hv-cp-apply' && e.name === v.vm && e.mark === 'normal') st.a = true;
    if (e.type === 'hv-start' && e.name === v.vm && e.ok && st.a) st.s = true;
    if (e.type === 'hv-cp-del' && st.H.find(v.vm).cps.length === 0) st.d = true;
  },
  objectives: [openHv, cpObj((v) => `Fais un point de contrôle de ${v.vm}.`, (e, v) => e.name === v.vm),
    applyObj((v) => `La mise à jour a cassé ${v.vm} : applique le point de contrôle.`, (e, v) => e.name === v.vm && e.mark === 'normal'),
    act((v) => `Redémarre ${v.vm}.`, 'Démarrer.', (v) => `Start-VM -Name ${v.vm}`, (e, v, st) => e.type === 'hv-start' && e.name === v.vm && e.ok && st.H.find(v.vm).mark === 'normal'),
    act((v) => `Supprime les points de contrôle de ${v.vm}.`, 'Chaque point de contrôle › Supprimer.', (v) => `Remove-VMCheckpoint -VMName ${v.vm} -Name *`, (e, v, st) => e.type === 'hv-cp-del' && e.name === v.vm && st.H.find(v.vm).cps.length === 0)],
  lesson: () => ['Point de contrôle avant.', 'Appliquer si ça casse.', 'Supprimer à la fin.'],
  flemme: () => 'Créer, tester, revenir si besoin, supprimer.',
});

export const VIRT_Z5 = [avant, revenir, types, liste, menage, boss];
