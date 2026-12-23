// Île Poste de travail · Zone 5 · Les mises à jour Windows : Windows Update et son historique, les correctifs
// dans NinjaOne, approuver avec un groupe test, le correctif en échec, la fenêtre de maintenance, et le boss
// « le correctif qui casse l'impression ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { SAM, devObj, devCoach } from './support-common.js';
import { h, flow, exObj, de2, ptVariant, ptModel, ptDesk, newPC, openNj, njCoach, setObj, PATH_NJ, PATH_WU } from './poste-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => (list ? exercises(S, list).el : null);
const tk = (v, subject, message, short, solved, from) => ({ from: from || SAM, service: from ? v.u.service : 'Équipe technique', host: v.u.host, category: 'Poste › Mises à jour', subject, message, short, solved });
const tech = (v) => newPC(v, { host: 'PC-TECH-01' });
const PATH_POL = { goal: 'Régler les correctifs d’une policy', clic: ['NinjaOne', '⚙ Administration', 'Stratégies', 'la policy', 'Correctifs du système'], raccourci: ['⊞ Windows + R', `https://rmm.entreprise.local`, '⚙ Administration › Stratégies › la policy › Correctifs du système'] };
const KB_BAD = 'KB5050111';
// Les policies avec un groupe test.
function patchModel(v, mod) {
  return ptModel(v, (m) => {
    m.policies = [...(m.policies || []), { name: 'Postes - Test', role: 'Windows Desktop', parent: 'Postes - Standard', conditions: ['Comme Postes - Standard (groupe pilote pour les mises à jour)'] }];
    m.patchCatalog = [{ kb: KB_BAD, title: 'Mise à jour cumulative pour Windows 11 (2027-01)' }, { kb: 'KB5050222', title: 'Mise à jour de sécurité critique (2027-01)' }, { kb: 'KB5050333', title: 'Windows 11 25H2 (mise à jour de fonctionnalités)' }];
    mod?.(m, v);
  });
}
const polObj = (policy, text, check, solution) => ({ text, solution, hints: ['⚙ Administration (en bas à gauche) › Stratégies.', `La policy « ${policy} » › onglet « Correctifs du système » › Enregistrer.`], done: (e) => e.type === 'nj-patch-policy' && e.policy === policy && check(e) });
const polCoach = (e, S) => {
  if (e.type === 'nj-admin' && e.page === 'policy') { S.coach('Onglet « Correctifs du système ».'); return true; }
  if (e.type === 'nj-pol-tab' && /Correctifs du système/.test(e.tab)) { S.coach('Change les listes, puis « Enregistrer » en bas.'); return true; }
  return false;
};

// ========== 1. Windows Update et son historique ==========
const wu = mission({
  id: 'poste-z5-wu', island: 'poste', zone: 5, n: 1, minutes: 11,
  title: 'La mise à jour qui a échoué',
  words: ['windowsupdate', 'correctif'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Mise à jour échouée', 'Ce matin, mon PC a affiché « Certaines mises à jour n’ont pas pu être installées ». C’est grave ?', 'Lire l’historique, relancer la mise à jour.', 'La mise à jour est installée.', v.u.full),
  intro: () => '🧭 Windows Update garde un HISTORIQUE : chaque mise à jour, installée ou en échec, avec son code d’erreur. On le lit d’abord (quoi ? quel code ?), puis on relance : souvent, un simple nouvel essai suffit.',
  schema: (v, st) => flow([['🕘', 'Historique', st.h ? '✓' : ''], ['🔎', 'Rechercher', ''], ['⬇️', 'Installer', st.i ? '✓' : ''], ['🔁', 'Redémarrer', st.ok ? '✓' : '']], st.ok ? 3 : st.i ? 2 : st.h ? 1 : 0),
  kid: () => 'Quand une mise à jour échoue, Windows garde une trace dans l’historique, avec un code d’erreur. Ce code dit pourquoi : plus de place, réseau coupé, fichier abîmé. On corrige la cause, puis on relance. Relancer sans lire le code donne souvent le même échec.',
  compare: () => [
    ['🕘', 'L’historique', 'Paramètres › Windows Update › Historique des mises à jour.'],
    ['🔢', 'Le code d’erreur', 'Commence par 0x. À chercher dans la documentation de Microsoft.'],
  ],
  paths: () => [PATH_WU],
  notes: () => ['Historique : Windows Update › Historique des mises à jour.', '0x800f0922 : souvent un problème passager (réseau, redémarrage).'],
  start: () => 'Aller au PC →',
  where: (v) => `Sur le PC de ${v.u.first} (${v.u.host})`,
  state: () => ({}),
  sim(v, S) {
    const pc = newPC(v, { host: v.u.host, wu: { rounds: [[{ kb: 'KB5048685', title: 'Mise à jour cumulative pour Windows 11 24H2 (2026-12)' }]], pending: [], state: 'idle', history: [{ kb: 'KB5048685', title: 'Mise à jour cumulative pour Windows 11 24H2 (2026-12)', date: 'aujourd’hui', ok: false, code: '0x800f0922' }, { kb: 'KB890830', title: 'Outil de suppression de logiciels malveillants (2026-12)', date: 'hier', ok: true }] } });
    return wrap(ptDesk({ S, v, pc }).el, ex(S, [{ id: 'ask', kind: 'ask', title: '🕘 L’historique', questions: [{ q: 'Le correctif en échec :', a: ['KB5048685'], ph: 'KB…', why: 'Historique : la ligne en rouge.' }, { q: 'Son code d’erreur :', a: ['0x800f0922'], ph: '0x…', why: 'Écrit au bout de la ligne en échec.' }] }]));
  },
  react(e, v, st, S) {
    if (e.type === 'set-page' && e.page === 'wu' && !st.h) S.coach('D’abord comprendre : « Historique des mises à jour ».');
    if (e.type === 'wu-history') { st.h = true; S.coach('Une ligne en échec, avec son code. Note-les, puis reviens à Windows Update et relance.'); }
    if (e.type === 'wu-install') { st.i = true; S.coach('Installée. « Redémarrer maintenant » pour finir.'); }
    if (e.type === 'pc-restart' && e.why === 'wu') { st.ok = true; S.coach('Cette fois, c’est passé ✓'); }
  },
  objectives: [setObj('wu', 'Windows Update', PATH_WU), { text: 'Lis l’historique des mises à jour.', solution: 'Windows Update › Historique des mises à jour.', hints: ['En bas de la page Windows Update.'], done: (e) => e.type === 'wu-history' }, exObj('ask', 'Note le correctif et son code.', 'KB5048685 ; 0x800f0922'), { text: 'Relance : recherche, installe et redémarre.', solution: 'Windows Update › Rechercher › Tout télécharger et installer › Redémarrer maintenant.', hints: ['« ‹ Windows Update » pour revenir.', 'Rechercher, installer, redémarrer.'], done: (e) => e.type === 'pc-restart' && e.why === 'wu' }],
  lesson: () => ['Historique : quoi, quand, quel code.', 'Souvent, un nouvel essai suffit.', 'Sinon : le code d’erreur sert à chercher la cause.'],
  flemme: () => 'Historique, puis relancer.',
});

// ========== 2. Les correctifs dans NinjaOne ==========
const correctifs = mission({
  id: 'poste-z5-correctifs', island: 'poste', zone: 5, n: 2, minutes: 11,
  title: 'Les correctifs à distance',
  words: ['correctif', 'rmm'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, `Correctifs du PC ${de2(v.u.first)}`, `Le PC ${de2(v.u.first)} a des correctifs en attente. Installe-les à distance avec NinjaOne, sans aller sur place.`, 'Analyser et installer les correctifs en attente dans NinjaOne.', 'Le PC est à jour, sans déplacement.'),
  intro: () => '🧭 Dans NinjaOne, l’onglet « Correctifs » d’un appareil liste les mises à jour Windows : installées, en attente, en échec. « Analyser » met la liste à jour, « Installer » les pose à distance, sans aller sur place.',
  schema: (v, st) => flow([['🔍', 'Analyser', st.scan ? '✓' : ''], ['⬇️', 'Installer', st.n ? `${st.n}/2` : ''], ['✅', 'À jour', st.n === 2 ? '✓' : '']], st.n === 2 ? 2 : st.scan ? 1 : 0),
  kid: () => 'NinjaOne montre les mises à jour qui manquent sur chaque PC et peut les installer à distance. On lance d’abord une analyse pour avoir une liste à jour. La personne n’a rien à faire, sauf accepter un redémarrage.',
  compare: () => [
    ['🔍', 'Analyser', 'Le PC compare ce qui est installé avec ce qui existe.'],
    ['⬇️', 'Installer', 'L’agent installe les correctifs approuvés.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['« En attente » = pas encore installé.', 'Certains correctifs demandent un redémarrage après.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: tech(v), model: ptModel(v, (m) => { m.devices.find((d) => d.id === v.u.id).patches = [{ kb: 'KB5048685', title: 'Mise à jour cumulative 2026-12', status: 'pending' }, { kb: 'KB5049622', title: 'Pile de maintenance 2026-12', status: 'pending' }, { kb: 'KB890830', title: 'Outil de suppression de logiciels malveillants', status: 'installed' }]; }) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) S.coach('Onglet « Correctifs ».');
    if (e.type === 'nj-patch-scan') { st.scan = true; S.coach('Deux en attente : « Installer » sur chacun.'); }
    if (e.type === 'nj-patch-install' && e.ok) { st.n = (st.n || 0) + 1; if (st.n === 2) S.coach('Les deux sont installés ✓'); }
  },
  objectives: [openNj('Sur ton PC : '), devObj(), { text: 'Dans l’onglet « Correctifs », lance une analyse.', solution: 'Onglet « Correctifs » › Analyser.', hints: ['L’onglet « Correctifs » de la fiche.'], done: (e) => e.type === 'nj-patch-scan' }, { text: 'Installe les deux correctifs en attente.', solution: 'Installer sur KB5048685 et KB5049622.', hints: ['Le bouton « Installer » au bout de chaque ligne « En attente ».'], done: (e, v, st) => e.type === 'nj-patch-install' && e.ok && (st.n || 0) >= 2 }],
  lesson: () => ['Fiche › Correctifs : installés, en attente, en échec.', 'Analyser, puis Installer.', 'À distance, sans déranger.'],
  flemme: () => 'Correctifs › Analyser › Installer.',
});

// ========== 3. Approuver avec un groupe test ==========
const approuver = mission({
  id: 'poste-z5-approuver', island: 'poste', zone: 5, n: 3, minutes: 13,
  title: 'Le groupe test d’abord',
  words: ['groupetest', 'correctif', 'policy'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Règles des mises à jour', 'Nouvelle règle : 1) Les PC du groupe test (policy « Postes - Test ») reçoivent les mises à jour CUMULATIVES tout de suite (Approuver). 2) Les autres (« Postes - Standard ») les reçoivent seulement quand on a vérifié (Manuel). 3) Les mises à jour de FONCTIONNALITÉS (nouvelle version de Windows) : refusées partout.', 'Régler les approbations des deux policies.', 'Le groupe test essuie les plâtres ; le reste du parc attend.'),
  intro: () => '🧭 Un GROUPE TEST (ou pilote) : quelques PC reçoivent les mises à jour en premier. Si rien ne casse pendant quelques jours, on les approuve pour tout le monde. Approuver = installé automatiquement ; Refuser = jamais ; Manuel = attend notre décision.',
  schema: (v, st) => flow([['🧪', 'Postes - Test', st.t ? 'Approuver ✓' : ''], ['⏳', 'Quelques jours', ''], ['🖥️', 'Postes - Standard', st.s ? 'Manuel ✓' : '']], st.s ? 2 : st.t ? 1 : 0),
  kid: () => 'Une mise à jour peut casser un logiciel. On l’installe donc d’abord sur quelques PC : le groupe test. Si tout va bien après quelques jours, on l’approuve pour les autres. Une erreur touche ainsi 3 PC au lieu de 300.',
  compare: () => [
    ['🧪', 'Le groupe test', 'Quelques PC de services différents.'],
    ['🏢', 'Le reste du parc', 'Reçoit la mise à jour après le test.'],
    ['🚫', 'Refuser', 'La mise à jour ne s’installe sur aucun PC.'],
  ],
  paths: () => [PATH_POL],
  notes: () => ['Le groupe test : des PC de collègues prévenus, pas celui de la directrice.', 'Mises à jour de fonctionnalités : on les planifie à part, en projet.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: tech(v), model: patchModel(v) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, '⚙ Administration, tout en bas du menu de gauche.')) return;
    if (polCoach(e, S)) return;
    if (e.type === 'nj-patch-policy') {
      const c = e.cat['Mises à jour cumulatives'], f = e.cat['Mises à jour de fonctionnalités'];
      if (e.policy === 'Postes - Test') { if (c === 'Approuver' && f === 'Refuser') { st.t = true; S.coach('Groupe test ✓ Maintenant « Postes - Standard ».'); } else S.coach('Test : cumulatives « Approuver », fonctionnalités « Refuser ».'); }
      if (e.policy === 'Postes - Standard') { if (c === 'Manuel' && f === 'Refuser') { st.s = true; S.coach('Standard ✓'); } else S.coach('Standard : cumulatives « Manuel », fonctionnalités « Refuser ».'); }
    }
  },
  objectives: [openNj('Sur ton PC : '), polObj('Postes - Test', 'Postes - Test : cumulatives Approuver, fonctionnalités Refuser.', (e) => e.cat['Mises à jour cumulatives'] === 'Approuver' && e.cat['Mises à jour de fonctionnalités'] === 'Refuser', '⚙ › Stratégies › Postes - Test › Correctifs du système › Cumulatives : Approuver, Fonctionnalités : Refuser › Enregistrer.'), polObj('Postes - Standard', 'Postes - Standard : cumulatives Manuel, fonctionnalités Refuser.', (e) => e.cat['Mises à jour cumulatives'] === 'Manuel' && e.cat['Mises à jour de fonctionnalités'] === 'Refuser', '⚙ › Stratégies › Postes - Standard › Correctifs du système › Cumulatives : Manuel, Fonctionnalités : Refuser › Enregistrer.')],
  lesson: () => ['Groupe test : Approuver tout de suite.', 'Le reste : Manuel, après vérification.', 'Fonctionnalités : Refuser (projet à part).'],
  flemme: () => 'Test d’abord, les autres après.',
});

// ========== 4. Le correctif en échec ==========
const echec = mission({
  id: 'poste-z5-echec', island: 'poste', zone: 5, n: 4, minutes: 12,
  title: 'Le correctif qui ne passe pas',
  words: ['correctif', 'script'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, `Correctif en échec sur le PC ${de2(v.u.first)}`, `NinjaOne signale un correctif en échec sur le PC ${de2(v.u.first)}, trois nuits de suite. Trouve pourquoi et règle-le.`, 'Lire la raison de l’échec, corriger la cause, réinstaller.', 'Le correctif est installé.'),
  intro: () => '🧭 Un correctif en ÉCHEC : on lit la RAISON (onglet Correctifs). Réessayer sans corriger la cause ne sert à rien. Ici, le disque est presque plein : on lance le script de nettoyage, puis on réinstalle.',
  schema: (v, st) => flow([['❌', 'Échec', 'lire la raison'], ['🧹', 'Nettoyer', st.clean ? '✓' : ''], ['✅', 'Réinstaller', st.ok ? '✓' : '']], st.ok ? 2 : st.clean ? 1 : 0, st.ok ? -1 : 0),
  kid: () => 'Une mise à jour a besoin de place pour se télécharger et s’installer. Si le disque est presque plein, elle échoue à chaque essai. On libère d’abord de la place avec le script de nettoyage, puis on relance.',
  compare: () => [
    ['💽', 'Disque plein', 'Visible sur la fiche du PC. Il faut souvent plusieurs gigaoctets libres.'],
    ['🧹', 'Script de nettoyage', 'Supprime les fichiers temporaires, pas les documents.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['0x80070070 = espace disque insuffisant.', 'Le script « Nettoyage disque » est dans Exécuter (▶).'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: tech(v), model: ptModel(v, (m) => { const d = m.devices.find((x) => x.id === v.u.id); d.disks = [{ letter: 'C:', size: 237, free: 4 }]; d.alerts = ['Low disk space : C: sous 10 %']; d.patches = [{ kb: 'KB5048685', title: 'Mise à jour cumulative 2026-12', status: 'failed', reason: 'Espace disque insuffisant (0x80070070) : il faut 20 Go libres', needFree: 20 }]; }) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) S.coach('Onglet « Correctifs » : lis la raison de l’échec.');
    if (e.type === 'nj-patch-install' && !e.ok && e.reason === 'disk') S.coach('Toujours pas de place ! D’abord : ▶ Exécuter › « Nettoyage disque ».');
    if (e.type === 'nj-script' && /Nettoyage/.test(e.name)) { st.clean = true; S.coach('De la place ✓ Maintenant, réinstalle le correctif.'); }
    if (e.type === 'nj-patch-install' && e.ok) { st.ok = true; S.coach('Installé ✓'); }
  },
  objectives: [openNj('Sur ton PC : '), devObj(), { text: 'Libère de la place avec le script de nettoyage.', solution: '▶ Exécuter › Nettoyage disque (Temp, corbeille, DISM) › Exécuter.', hints: ['La raison : 0x80070070, disque plein.', 'Le bouton « ▶ Exécuter » de la fiche.'], done: (e) => e.type === 'nj-script' && /Nettoyage/.test(e.name) }, { text: 'Réinstalle le correctif.', solution: 'Onglet Correctifs › KB5048685 › Installer.', hints: ['Onglet « Correctifs ».'], done: (e) => e.type === 'nj-patch-install' && e.ok }],
  lesson: () => ['Lire la raison de l’échec.', 'Corriger la cause (ici : la place).', 'Puis réinstaller.'],
  flemme: () => 'Nettoyer, puis réinstaller.',
});

// ========== 5. Redémarrer sans gêner ==========
const fenetre = mission({
  id: 'poste-z5-fenetre', island: 'poste', zone: 5, n: 5, minutes: 11,
  title: 'Redémarrer sans gêner',
  words: ['fenetremaint', 'policy'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Les PC redémarrent en pleine journée !', 'Les utilisateurs se plaignent : des PC redémarrent à midi pour finir les mises à jour. Règle « Postes - Standard » : installation la nuit du mardi au mercredi à 2 h, et redémarrage UNIQUEMENT pendant cette fenêtre.', 'Régler la fenêtre de maintenance et le redémarrage.', 'Les PC se mettent à jour la nuit.'),
  intro: () => '🧭 La FENÊTRE DE MAINTENANCE est le créneau où NinjaOne a le droit d’installer et de redémarrer. On la met quand personne ne travaille (la nuit), et on interdit les redémarrages en dehors.',
  schema: (v, st) => flow([['🌙', 'Mercredi 02:00', st.ok ? '✓' : ''], ['🔁', 'Redémarrer dans la fenêtre', st.ok ? '✓' : '']], st.ok ? 1 : 0),
  kid: () => 'Une fenêtre de maintenance est un moment choisi pour les mises à jour et les redémarrages, en général la nuit. Personne n’est interrompu. Le PC doit être allumé, ou s’allumer à distance, sinon l’opération est reportée.',
  compare: () => [
    ['🌙', 'Fenêtre de maintenance', 'Un jour et une heure, réglés dans la policy.'],
    ['⚠️', 'Redémarrer tout de suite', 'La personne perd ce qu’elle n’a pas enregistré.'],
  ],
  paths: () => [PATH_POL],
  notes: () => ['Un PC éteint la nuit rattrape au démarrage suivant.', 'Les portables : souvent pas branchés la nuit.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: tech(v), model: patchModel(v, (m) => { const p = m.policies.find((x) => x.name === 'Postes - Standard'); p.window = 'Tous les jours 12:00'; p.reboot = 'Redémarrer tout de suite'; }) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, '⚙ Administration › Stratégies › Postes - Standard.')) return;
    if (polCoach(e, S)) return;
    if (e.type === 'nj-patch-policy' && e.policy === 'Postes - Standard') { if (e.window === 'Mercredi 02:00' && /fenêtre/.test(e.reboot)) { st.ok = true; S.coach('Réglé ✓ Plus de redémarrage à midi.'); } else S.coach('Fenêtre : « Mercredi 02:00 ». Redémarrage : « pendant la fenêtre de maintenance ».'); }
  },
  objectives: [openNj('Sur ton PC : '), polObj('Postes - Standard', 'Règle la fenêtre (mercredi 2 h) et le redémarrage (pendant la fenêtre).', (e) => e.window === 'Mercredi 02:00' && /fenêtre/.test(e.reboot), '⚙ › Stratégies › Postes - Standard › Correctifs du système › Fenêtre : Mercredi 02:00 › Redémarrage : pendant la fenêtre de maintenance › Enregistrer.')],
  lesson: () => ['Fenêtre de maintenance : la nuit.', 'Redémarrer seulement pendant la fenêtre.'],
  flemme: () => 'Mercredi 2 h, redémarrage dans la fenêtre.',
});

// ========== 6. Boss : le correctif qui casse l'impression ==========
const boss = mission({
  id: 'poste-z5-boss', island: 'poste', zone: 5, n: 6, minutes: 17, boss: true,
  title: 'Le correctif qui casse l’impression',
  words: ['groupetest', 'correctif', 'script'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, `${KB_BAD} casse l’impression`, `Les deux PC du groupe test (policy « Postes - Test ») ont reçu ${KB_BAD} cette nuit : depuis, plus personne ne peut imprimer dessus. Le reste du parc ne l’a pas encore. 1) Empêche ${KB_BAD} d’arriver sur le reste du parc ET de revenir sur le groupe test. 2) Retire-le des PC du groupe test.`, 'Refuser le correctif dans les deux policies, le désinstaller du groupe test.', 'L’impression remarche, et le reste du parc n’a rien vu : merci le groupe test !'),
  intro: () => '👑 C’est exactement pour ça qu’on a un groupe test. On REFUSE ce correctif précis dans les deux policies (il ne viendra plus), puis on le désinstalle des PC test avec un script lancé sur les deux d’un coup.',
  schema: (v, st) => flow([['🚫', 'Refuser (Standard)', st.s ? '✓' : ''], ['🚫', 'Refuser (Test)', st.t ? '✓' : ''], ['🧯', 'Désinstaller (Test)', st.u ? '✓' : '']], st.u ? 2 : st.t ? 1 : 0),
  kid: () => 'Une mise à jour a cassé l’impression sur les PC du groupe test. On la refuse pour tout le parc, puis on la désinstalle des PC touchés. Le reste de l’entreprise n’a rien vu : c’est à cela que sert le groupe test.',
  compare: () => [
    ['🚫', 'Refuser le KB', 'KB = le numéro d’une mise à jour Microsoft. Refusée, elle ne s’installe plus.'],
    ['↩️', 'La désinstaller', 'Sur les PC du groupe test.'],
    ['🧪', 'Le groupe test', 'Grâce à lui, l’école n’a rien eu.'],
  ],
  paths: () => [PATH_POL],
  notes: () => ['« Correctifs précis » remplace la règle de la catégorie pour UN KB.', 'Les PC du groupe test : filtre « Groupe : Test ».'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    return ptDesk({ S, v, pc: tech(v), model: patchModel(v, (m) => {
      const test = [v.u2.id, v.u3.id];
      m.devices.forEach((d) => { if (test.includes(d.id)) { d.policy = 'Postes - Test'; d.patches = [{ kb: KB_BAD, title: 'Mise à jour cumulative 2027-01', status: 'installed' }]; d.alerts = ['Service « Spouleur d’impression » arrêté (plante au démarrage)']; } });
      m.groups = [{ name: 'Test', ids: test }];
      m.policies.find((p) => p.name === 'Postes - Test').patchCat = { 'Mises à jour cumulatives': 'Approuver' };
      m.scripts = [...m.scripts, { name: `Désinstaller le correctif ${KB_BAD}`, cat: 'Correctifs', effect: (d) => { const p = (d.patches || []).find((x) => x.kb === KB_BAD); if (!p || p.status !== 'installed') return `${KB_BAD} n’est pas installé sur ce PC.`; p.status = 'pending'; d.alerts = d.alerts.filter((a) => !/Spouleur/.test(a)); return `wusa /uninstall /kb:${KB_BAD.slice(2)} /quiet /norestart : succès. Spouleur redémarré.`; } }];
    }) }).el;
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, '⚙ Administration › Stratégies, puis Appareils pour le groupe Test.')) return;
    if (polCoach(e, S)) return;
    if (e.type === 'nj-patch-policy') { const r = e.approvals[KB_BAD] === 'Refuser'; if (e.policy === 'Postes - Standard') st.s = r; if (e.policy === 'Postes - Test') st.t = r; S.coach(r ? `${KB_BAD} refusé dans « ${e.policy} » ✓` : `Dans « Correctifs précis », mets ${KB_BAD} sur « Refuser ».`); }
    if (e.type === 'nj-bulk-script' || e.type === 'nj-script') { if (new RegExp(KB_BAD).test(e.name)) { const ids = e.ids || [e.id]; (st.done ||= new Set()); ids.forEach((i) => st.done.add(i)); if ([v.u2.id, v.u3.id].every((i) => st.done.has(i))) { st.u = true; S.coach('Désinstallé des deux PC test ✓'); } else S.coach('Un PC test de fait. Il en reste un.'); } }
  },
  objectives: [
    polObj('Postes - Standard', `Refuse ${KB_BAD} dans « Postes - Standard ».`, (e) => e.approvals[KB_BAD] === 'Refuser', `⚙ › Stratégies › Postes - Standard › Correctifs du système › ${KB_BAD} : Refuser › Enregistrer.`),
    polObj('Postes - Test', `Refuse ${KB_BAD} dans « Postes - Test ».`, (e) => e.approvals[KB_BAD] === 'Refuser', `⚙ › Stratégies › Postes - Test › Correctifs du système › ${KB_BAD} : Refuser › Enregistrer.`),
    { text: `Désinstalle ${KB_BAD} des deux PC du groupe test.`, solution: `Appareils › Groupe : Test › tout cocher › Actions ▾ › Exécuter une automatisation › Désinstaller le correctif ${KB_BAD}.`, hints: ['Filtre « Groupe : Test », puis coche les deux.', 'Actions ▾ › Exécuter une automatisation.'], done: (e, v, st) => (e.type === 'nj-bulk-script' || e.type === 'nj-script') && st.u },
  ],
  lesson: () => ['Le groupe test a protégé le parc.', 'Refuser un KB précis dans chaque policy.', 'Le désinstaller avec un script, sur plusieurs PC d’un coup.'],
  flemme: () => 'Refuser partout, désinstaller du test.',
});

export const POSTE_Z5 = [wu, correctifs, approuver, echec, fenetre, boss];
