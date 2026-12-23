// Île Poste de travail · Zone 8 · Changer le PC d'un utilisateur : préparer, les données (OneDrive), le nouveau PC,
// le jour J, effacer et retirer l'ancien, et le boss « le PC de la direction ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { SAM, devObj, devCoach } from './support-common.js';
import { h, flow, exObj, de2, pick, rint, ptVariant, nextName, ptModel, ptDesk, newPC, entraModel, baseApps, CATALOG, openNj, openEn, njCoach, enCoach, setObj, PATH_NJ, PATH_EN, PATH_WORK, W_TECH } from './poste-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => (list ? exercises(S, list).el : null);
const tk = (v, subject, message, short, solved, from) => ({ from: from || SAM, service: from ? v.u.service : 'Équipe technique', host: v.u.host, category: 'Poste › Remplacement', subject, message, short, solved });
const tech = (v) => newPC(v, { host: 'PC-TECH-01' });
const BIZ = { name: 'DevisPro 2026', ver: '26.3.1', publisher: 'Logiciels Métier SA' };
const SIGN = { name: 'SignaturePro', ver: '4.2.0', publisher: 'Logiciels Métier SA' };
const ONEDRIVE = 'Vérifier la synchro OneDrive';
const RESET = 'Réinitialiser Windows (tout effacer)';
const LOCAL = ['C:\\Devis', 'C:\\Scans', 'C:\\Archives-clients', 'C:\\Modeles'];
const v8 = () => { const v = ptVariant(); v.newName = nextName(v, v.u.code); v.local = pick(LOCAL); v.nfiles = rint(80, 480); return v; };
// Le parc NinjaOne : l'ancien PC (avec le logiciel métier) et le nouveau.
function swapModel(v, o = {}) {
  return ptModel(v, (m) => {
    const old = m.devices.find((d) => d.id === v.u.id);
    old.software = [...baseApps(), o.biz || BIZ, { name: '7-Zip', ver: '24.09', publisher: 'Igor Pavlov' }];
    m.devices.push({ id: 'new', name: v.newName, org: 'ent', location: old.location, role: 'Windows Desktop', os: 'Windows 11 Pro 24H2', user: v.u.full, ip: v.free(100, 199), online: true, disks: [{ letter: 'C:', size: 476, free: 430 }], software: baseApps(), patches: [], services: [], activities: [], alerts: [], policy: 'Postes - Standard', fields: { 'Numéro d’inventaire': `INV-2026-0${rint(400, 499)}` }, serial: `D${rint(10, 99)}N${rint(1000, 9999)}`, maker: 'Dell Inc.', model: 'Latitude 5450', kind: 'Portable' });
    m.appCatalog = [...CATALOG.map((c) => ({ ...c })), { id: 'biz', ...BIZ }, { id: 'sign', ...SIGN }];
    m.scripts = [...m.scripts,
      { name: ONEDRIVE, cat: 'Utilisateurs', runAs: 'Utilisateur connecté', effect: () => `OneDrive connecté (${v.u.mail}). Bureau, Documents, Images : synchronisés ✓\n⚠ ${v.local} : ${v.nfiles} fichiers HORS OneDrive (non sauvegardés).` },
      { name: RESET, cat: 'Fin de vie', effect: (d) => { d.wiped = true; d.online = false; d.lastSeen = 'réinitialisé'; return 'Réinitialisation lancée : le disque est effacé, Windows se réinstalle. L’agent NinjaOne ne reviendra pas.'; } }];
    o.mod?.(m);
  });
}
const runCoach = (e, v, S) => {
  if (e.type === 'nj-script' && e.name === RESET && e.id !== v.u.id) { S.coach('STOP : ce n’est pas l’ancien PC ! On n’efface que le PC qu’on retire.'); return true; }
  return false;
};

// ========== 1. Préparer ==========
const preparer = mission({
  id: 'poste-z8-preparer', island: 'poste', zone: 8, n: 1, minutes: 11,
  title: 'Préparer le changement',
  words: ['cyclevie', 'inventaire'],
  variant: v8,
  ticket: (v) => tk(v, `Nouveau PC pour ${v.u.full}`, `Le PC ${de2(v.u.first)} (${v.u.host}) a 6 ans : il sera remplacé jeudi par ${v.newName}. Prépare le changement : liste les étapes, et repère dans NinjaOne le logiciel métier à réinstaller.`, 'Lister les étapes, repérer le logiciel métier.', 'Le changement est préparé.'),
  intro: () => '🧭 Changer le PC de quelqu’un se PRÉPARE : ce qu’on fait avant (logiciels, données), le jour J (installer, vérifier avec la personne), et après (effacer et retirer l’ancien). L’onglet « Logiciels » de NinjaOne dit ce qu’il faudra réinstaller.',
  schema: () => flow([['📋', 'Avant', 'logiciels, données'], ['🤝', 'Jour J', 'avec la personne'], ['♻️', 'Après', 'effacer, retirer']], 0),
  kid: () => 'Remplacer un PC se prépare. Avant : lister les logiciels et vérifier les données. Le jour J : installer et vérifier avec la personne. Après : effacer l’ancien. Le logiciel métier oublié est l’erreur la plus fréquente.',
  compare: () => [
    ['📋', 'Avant', 'Liste des logiciels, sauvegarde des données, date fixée.'],
    ['💻', 'Jour J', 'Livrer, connecter, vérifier ensemble.'],
    ['🧽', 'Après', 'Effacer l’ancien PC et le retirer de l’annuaire.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['Logiciel métier : souvent une licence à transférer.', 'Prévenir la personne de la date et de la durée.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return wrap(ptDesk({ S, v, pc: tech(v), model: swapModel(v) }).el,
      ex(S, [{ id: 'sort', kind: 'sort', title: '📋 Les étapes', cats: [{ id: 'a', label: '📦 Avant' }, { id: 'b', label: '🤝 Le jour J' }, { id: 'c', label: '♻️ Après' }], items: [
        { t: 'Vérifier que les données sont dans OneDrive', cat: 'a', why: 'Avant : sinon on risque de les perdre.' }, { t: 'Lister les logiciels à réinstaller', cat: 'a', why: 'Avant : l’onglet Logiciels de NinjaOne.' },
        { t: 'Tester l’impression et Teams avec la personne', cat: 'b', why: 'Le jour J, ensemble.' }, { t: 'Installer le logiciel métier sur le nouveau PC', cat: 'b', why: 'Le jour J (ou juste avant).' },
        { t: 'Effacer le disque de l’ancien PC', cat: 'c', why: 'Après : quand tout marche sur le nouveau.' }, { t: 'Retirer l’ancien PC d’Entra et de l’inventaire', cat: 'c', why: 'Après : sinon il traîne dans les listes.' }] },
        { id: 'ask', kind: 'ask', title: '💼 Le logiciel métier', questions: [{ q: 'Le logiciel métier à réinstaller :', a: [BIZ.name, 'DevisPro'], ph: 'son nom', why: 'Onglet Logiciels : le seul qui n’est pas standard.' }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve l’ancien PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) S.coach('Onglet « Logiciels ».');
  },
  objectives: [exObj('sort', 'Range les étapes : avant, jour J, après.', 'Avant : données, liste. Jour J : installer, tester. Après : effacer, retirer.'), openNj('Sur ton PC : '), devObj(), { text: 'Ouvre l’onglet « Logiciels ».', solution: 'Fiche › onglet « Logiciels ».', hints: ['Les onglets de la fiche.'], done: (e, v) => e.type === 'nj-tab' && e.tab === 'software' && e.id === v.u.id }, exObj('ask', 'Repère le logiciel métier.', BIZ.name)],
  lesson: () => ['Avant, jour J, après.', 'NinjaOne › Logiciels : ce qu’il faut réinstaller.'],
  flemme: () => 'Préparer, installer, effacer.',
});

// ========== 2. Les données ==========
const donnees = mission({
  id: 'poste-z8-donnees', island: 'poste', zone: 8, n: 2, minutes: 12,
  title: 'Rien ne doit se perdre',
  words: ['onedrive', 'script'],
  variant: v8,
  ticket: (v) => tk(v, `Données du PC ${de2(v.u.first)}`, `Avant de changer le PC ${de2(v.u.first)}, vérifie que toutes ses données sont dans OneDrive : lance le script « ${ONEDRIVE} » sur ${v.u.host}.`, 'Lancer le script, repérer le dossier hors OneDrive.', 'On sait quoi mettre à l’abri.'),
  intro: () => '🧭 ONEDRIVE synchronise le Bureau, les Documents et les Images dans le cloud : sur le nouveau PC, ils reviennent tout seuls. Mais un dossier créé ailleurs (par exemple C:\\Devis) n’est PAS sauvegardé : il faut le déplacer dans OneDrive avant le changement.',
  schema: (v, st) => flow([['💻', 'Ancien PC', ''], ['☁️', 'OneDrive', st.run ? '✓' : ''], ['⚠️', 'Hors OneDrive', st.run ? v.local : '']], st.run ? 2 : 0),
  kid: () => 'OneDrive copie en ligne le Bureau, les Documents et les Images. Sur le nouveau PC, ces fichiers reviennent tout seuls. Mais un dossier créé ailleurs, comme C:\\Projets, n’est pas copié. On le cherche avant d’effacer l’ancien PC.',
  compare: () => [
    ['☁️', 'Dossiers OneDrive', 'Synchronisés : une coche verte ou un nuage à côté du fichier.'],
    ['⚠️', 'Un dossier hors OneDrive', 'Resté seulement sur l’ancien disque : à déplacer à la main.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['Le script tourne en « Utilisateur connecté » : il voit son OneDrive.', 'Favoris du navigateur : synchronisés avec le compte Edge.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return wrap(ptDesk({ S, v, pc: tech(v), model: swapModel(v) }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '⚠️ Hors OneDrive', questions: [{ q: 'Le dossier qui n’est pas sauvegardé :', a: [v.local, v.local.replace('C:\\', '')], ph: 'C:\\…', why: 'La ligne ⚠ de la sortie du script (onglet Activités).' }] },
        { id: 'choose', kind: 'choose', title: '☁️ Que faire ?', questions: [{ q: `Que faire du dossier ${v.local} ?`, options: [{ t: 'Le déplacer dans ses Documents (OneDrive) avant le changement', ok: true, f: 'Oui : il sera sauvegardé et reviendra sur le nouveau PC.' }, { t: 'Rien : il sera sur le nouveau PC', f: 'Non : le nouveau PC a un disque neuf, vide.' }, { t: 'Le copier sur une clé USB qu’on garde dans un tiroir', f: 'Non : une clé se perd, n’est pas chiffrée, et personne ne la retrouvera.' }] }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve l’ancien PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) S.coach('▶ Exécuter › le script OneDrive.');
    if (e.type === 'nj-script' && e.name === ONEDRIVE) { st.run = true; S.coach('Lis la sortie dans Activités : une ligne ⚠.'); }
  },
  objectives: [openNj('Sur ton PC : '), devObj(), { text: `Lance « ${ONEDRIVE} » sur l’ancien PC.`, solution: `▶ Exécuter › ${ONEDRIVE} › Exécuter.`, hints: ['Le bouton « ▶ Exécuter » de la fiche.'], done: (e, v) => e.type === 'nj-script' && e.name === ONEDRIVE && e.id === v.u.id }, exObj('ask', 'Repère le dossier hors OneDrive.', 'La ligne ⚠ de la sortie.'), exObj('choose', 'Décide quoi en faire.', 'Le déplacer dans OneDrive.')],
  lesson: () => ['OneDrive : Bureau, Documents, Images.', 'Un dossier ailleurs : à déplacer avant.', 'Pas de clé USB dans un tiroir.'],
  flemme: () => 'Script OneDrive, déplacer le reste.',
});

// ========== 3. Le nouveau PC ==========
const nouveau = mission({
  id: 'poste-z8-nouveau', island: 'poste', zone: 8, n: 3, minutes: 13,
  title: 'Le nouveau PC',
  words: ['entra', 'master'],
  variant: v8,
  ticket: (v) => tk(v, `Préparer ${v.newName}`, `Le nouveau PC ${de2(v.u.first)} sort du carton (nom d’usine ${v.factory}). 1) Nomme-le ${v.newName} et redémarre. 2) Joins-le à Microsoft Entra avec son compte : ${v.u.mail}, mot de passe provisoire ${v.u.pass} (elle/il le changera jeudi).`, 'Renommer, redémarrer, joindre à Entra.', 'Le nouveau PC est prêt pour jeudi.'),
  intro: () => '🧭 Le nouveau PC : on lui donne son NOM (règle de l’entreprise), on redémarre, puis on le JOINT à Entra avec le compte de la personne. NinjaOne et les stratégies arrivent ensuite tout seuls.',
  schema: (v, st) => flow([['🏷️', v.newName, st.name ? '✓' : ''], ['🔁', 'Redémarrer', st.name ? '✓' : ''], ['☁️', 'Entra', st.join ? '✓' : '']], st.join ? 2 : st.name ? 1 : 0),
  kid: () => 'Le nouveau PC arrive avec un nom d’usine. On lui donne son nom définitif, on redémarre, puis on le joint à Entra avec le compte de la personne. On garde cet ordre, sinon il apparaît dans l’annuaire avec son nom d’usine.',
  compare: () => [
    ['🏷️', 'Le nom', 'PC-SERVICE-NUMÉRO, puis redémarrer.'],
    ['☁️', 'Joindre à Entra', 'La personne ouvrira sa session avec son adresse professionnelle.'],
  ],
  paths: () => [{ goal: 'Renommer', clic: ['⊞ Démarrer', 'Paramètres', 'Système', 'Informations', 'Renommer ce PC'], raccourci: ['⊞ Windows + R', 'powershell', 'Rename-Computer -NewName … -Restart'] }, PATH_WORK],
  notes: () => ['Renommer avant de joindre : Entra garde le nom.', 'Le mot de passe provisoire se change à la première connexion.'],
  start: () => 'Aller au PC →',
  where: (v) => `Sur le nouveau PC (${v.factory})`,
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: newPC(v, {}), entra: entraModel(v) }).el; },
  react(e, v, st, S) {
    if (e.type === 'pc-rename' && e.name !== v.newName) S.coach(`Le ticket demande : ${v.newName}.`);
    if (e.type === 'pc-restart' && e.name === v.newName) { st.name = true; S.coach(`Il s’appelle ${v.newName} ✓ Maintenant : Paramètres › Comptes › Accès professionnel ou scolaire.`); }
    if (e.type === 'set-page' && e.page === 'work') S.coach('Touche « Joindre cet appareil à Microsoft Entra ID ».');
    if (e.type === 'en-join') { if (e.ok && e.email === v.u.mail) { st.join = true; S.coach('Joint à Entra ✓'); } else if (e.ok) S.coach(`Ce n’est pas le compte ${de2(v.u.first)} : ${v.u.mail}.`); }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? `Renomme le PC en ${v.newName} (Paramètres › Système › Informations), puis redémarre.` : `Renomme le PC en PowerShell : Rename-Computer -NewName ${v.newName} -Restart.`), solution: (v) => (v.route === 'clic' ? `Paramètres › Système › Informations › Renommer ce PC › ${v.newName} › Suivant › Redémarrer maintenant.` : `⊞ Windows + R › powershell › Rename-Computer -NewName ${v.newName} -Restart`), hints: [(v) => (v.route === 'clic' ? 'Paramètres › Système › Informations.' : 'Rename-Computer, puis -NewName et -Restart.')], done: (e, v) => e.type === 'pc-restart' && e.name === v.newName },
    setObj('work', '« Accès professionnel ou scolaire »', PATH_WORK),
    { text: (v) => `Joins le PC à Microsoft Entra avec le compte de ${v.u.first}.`, solution: (v) => `Joindre cet appareil à Microsoft Entra ID › ${v.u.mail} › ${v.u.pass} › Suivant › Joindre › Terminé.`, hints: ['« Joindre cet appareil à Microsoft Entra ID », pas « Connecter ».'], done: (e, v) => e.type === 'en-join' && e.ok && e.email === v.u.mail },
  ],
  lesson: () => ['Nommer, redémarrer.', 'Joindre à Entra avec le compte de la personne.'],
  flemme: () => 'Renommer, joindre.',
});

// ========== 4. Le jour J ==========
const jourj = mission({
  id: 'poste-z8-jourj', island: 'poste', zone: 8, n: 4, minutes: 12,
  title: 'Le jour J',
  words: ['agentmsi', 'onedrive'],
  variant: v8,
  ticket: (v) => tk(v, `Jour J pour ${v.u.first}`, `C’est jeudi : ${v.u.first} arrive dans une heure. Installe ${BIZ.name} sur ${v.newName} depuis NinjaOne, puis prépare la vérification à faire avec elle/lui.`, 'Installer le logiciel métier à distance, vérifier avec la personne.', `${v.u.first} travaille sur son nouveau PC.`),
  intro: () => '🧭 Le jour J : le nouveau PC a l’agent NinjaOne (arrivé avec la jonction). On installe le logiciel métier à distance, puis on VÉRIFIE AVEC LA PERSONNE : sa session, OneDrive, Outlook, Teams, l’imprimante, le logiciel métier. On ne part pas avant qu’elle ait dit « tout marche ».',
  schema: (v, st) => flow([['⬇️', BIZ.name, st.inst ? '✓' : ''], ['🤝', 'Vérifier ensemble', st.chk ? '✓' : '']], st.chk ? 1 : 0),
  kid: () => 'Le jour du changement, on installe le logiciel métier, puis on vérifie tout avec la personne : fichiers, imprimante, mails, logiciels. Dix minutes ensemble évitent plusieurs appels le lendemain. On garde l’ancien PC intact jusqu’à cette vérification.',
  compare: () => [
    ['💿', 'Installer', 'Le logiciel métier, depuis NinjaOne.'],
    ['✅', 'Vérifier ensemble', 'Elle ouvre elle-même ses fichiers et imprime une page.'],
  ],
  paths: () => [{ goal: 'Installer sur le nouveau PC', clic: ['NinjaOne', 'Appareils', 'le nouveau PC', 'Logiciels', '＋ Installer une application'], raccourci: ['NinjaOne', 'recherche : le nom du PC', 'Logiciels', '＋ Installer une application'] }],
  notes: () => ['Le logiciel métier : licence transférée de l’ancien PC.', 'Garder l’ancien PC quelques jours, éteint, au cas où.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return wrap(ptDesk({ S, v, pc: tech(v), model: swapModel(v) }).el,
      ex(S, [{ id: 'choose', kind: 'choose', title: '🤝 Avec la personne', questions: [{ q: `${v.u.first} s’assoit devant son nouveau PC. Qu’est-ce qu’on vérifie ensemble ?`, options: [{ t: 'Sa session, OneDrive, Outlook, Teams, l’imprimante et le logiciel métier', ok: true, f: 'Oui : tout ce qu’elle/il utilise chaque jour.' }, { t: 'Rien : NinjaOne dit que tout est installé', f: 'Non : seule la personne sait si son travail marche.' }, { t: 'Seulement que le PC s’allume', f: 'Non : il faut tester ce qu’elle/il utilise vraiment.' }] }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve ${v.newName}.`)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) S.coach(`C’est l’ancien PC ! Le nouveau : ${v.newName}.`);
    if (e.type === 'nj-device' && e.id === 'new') S.coach('Onglet « Logiciels », puis « ＋ Installer une application ».');
    if (e.type === 'nj-app-install') { if (e.ids.includes('new') && e.name === BIZ.name) { st.inst = true; S.coach('Installé ✓'); } else S.coach(e.ids.includes('new') ? `Le ticket demande ${BIZ.name}.` : 'Pas sur l’ancien PC : sur le nouveau !'); }
    if (e.type === 'ex-done') st.chk = true;
  },
  objectives: [openNj('Sur ton PC : '), { text: (v) => `Installe ${BIZ.name} sur ${v.newName}.`, solution: (v) => `Appareils › ${v.newName} › Logiciels › ＋ Installer une application › ${BIZ.name} › Installer.`, hints: ['La fiche du NOUVEAU PC.', 'Onglet « Logiciels ».'], done: (e) => e.type === 'nj-app-install' && e.ids.includes('new') && e.name === BIZ.name }, exObj('choose', 'Prépare la vérification avec la personne.', 'Session, OneDrive, Outlook, Teams, imprimante, logiciel métier.')],
  lesson: () => ['Installer à distance sur le nouveau PC.', 'Vérifier AVEC la personne avant de partir.'],
  flemme: () => 'Installer, puis vérifier ensemble.',
});

// ========== 5. Effacer et retirer ==========
const effacer = mission({
  id: 'poste-z8-effacer', island: 'poste', zone: 8, n: 5, minutes: 13,
  title: 'Effacer et retirer',
  words: ['effacer', 'entra', 'cyclevie'],
  variant: v8,
  ticket: (v) => tk(v, `Retirer ${v.u.host}`, `${v.u.first} travaille depuis une semaine sur ${v.newName} : tout marche. L’ancien PC (${v.u.host}) part au recyclage. 1) Efface-le (script « ${RESET} » dans NinjaOne). 2) Supprime-le d’Entra.`, 'Effacer l’ancien PC, puis le supprimer d’Entra.', 'L’ancien PC est vide et ne traîne plus dans les listes.'),
  intro: () => '🧭 Un PC qui part (recyclage, don, revente) doit être EFFACÉ : sinon les données de l’entreprise partent avec. Ensuite on le RETIRE des listes : Entra (supprimer l’appareil), NinjaOne, inventaire. Dans cet ordre : effacer d’abord, retirer ensuite.',
  schema: (v, st) => flow([['🧽', 'Effacer', st.wipe ? '✓' : ''], ['🗑️', 'Entra', st.del ? '✓' : ''], ['♻️', 'Recyclage', '']], st.del ? 2 : st.wipe ? 1 : 0),
  kid: () => 'Supprimer des fichiers ne suffit pas : ils peuvent être récupérés. Avant de donner ou recycler un PC, on l’efface complètement avec la réinitialisation Windows ou un outil dédié. Puis on supprime sa fiche dans Entra et dans l’inventaire.',
  compare: () => [
    ['🧽', 'Effacer', 'Réinitialiser › Supprimer tout › Nettoyer le lecteur.'],
    ['🗑️', 'Retirer d’Entra', 'Le PC n’est plus reconnu par l’entreprise.'],
  ],
  paths: () => [PATH_NJ, PATH_EN],
  notes: () => ['Supprimer d’Entra efface aussi sa clé BitLocker : donc APRÈS l’effacement.', 'Sur un disque BitLocker, effacer la clé rend les données illisibles.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: tech(v), model: swapModel(v), entra: entraModel(v, [{ id: 'new', name: v.newName, enabled: true, join: 'entra', owner: v.u.mail, last: 'il y a 5 min', deviceId: 'c0ffee00-1a2b-4c3d-8e9f-0a1b2c3d4e5f', bl: null }]) }).el; },
  react(e, v, st, S) {
    if (runCoach(e, v, S)) return;
    if (e.type === 'nj-script' && e.name === RESET && e.id === v.u.id) { st.wipe = true; S.coach('Effacement lancé ✓ Maintenant, supprime-le d’Entra.'); }
    if (e.type === 'en-delete') { if (e.name === v.newName) S.coach('NON ! C’est le NOUVEAU PC !'); else if (e.name === v.u.host) { st.del = true; S.coach(st.wipe ? 'Retiré d’Entra ✓' : 'Attention : tu l’as retiré AVANT de l’effacer. Sa clé BitLocker est perdue… efface-le quand même.'); } }
    if (e.type === 'en-enable' && e.name === v.u.host && !e.enabled) S.coach('Désactiver, c’est pour un PC perdu. Ici, il part pour de bon : Supprimer.');
  },
  objectives: [openNj('Sur ton PC : '), { text: (v) => `Efface l’ancien PC (${v.u.host}).`, solution: (v) => `Appareils › ${v.u.host} › ▶ Exécuter › ${RESET}.`, hints: ['La fiche de l’ANCIEN PC.', '▶ Exécuter.'], done: (e, v) => e.type === 'nj-script' && e.name === RESET && e.id === v.u.id }, openEn(), { text: (v) => `Supprime ${v.u.host} d’Entra.`, solution: (v) => `Entra › Appareils › ${v.u.host} › 🗑 Supprimer › Oui.`, hints: ['Appareils, puis l’ancien PC.', '🗑 Supprimer (pas Désactiver).'], done: (e, v) => e.type === 'en-delete' && e.name === v.u.host }],
  lesson: () => ['D’abord effacer.', 'Ensuite supprimer d’Entra (et de l’inventaire).'],
  flemme: () => 'Effacer, puis supprimer.',
});

// ========== 6. Boss : le PC de la direction ==========
const boss = mission({
  id: 'poste-z8-boss', island: 'poste', zone: 8, n: 6, minutes: 18, boss: true,
  title: 'Le PC de la direction',
  words: ['onedrive', 'effacer', 'entra'],
  variant: () => { const v = v8(); return v; },
  ticket: (v) => tk(v, `Remplacement du PC de la direction`, `${v.u.full} (direction) change de PC : ${v.u.host} → ${v.newName} (déjà joint et dans NinjaOne). Fais tout, dans l’ordre : 1) vérifie ses données (script OneDrive sur l’ancien PC) ; 2) installe ${SIGN.name} sur le nouveau ; 3) efface l’ancien ; 4) supprime l’ancien d’Entra. Zéro perte de données !`, 'OneDrive, logiciel, effacer, retirer : dans l’ordre.', 'Changement réussi, zéro perte de données.'),
  intro: () => '👑 Tout le changement, dans l’ordre. Le piège : effacer l’ancien PC AVANT d’avoir vérifié les données. Un dossier hors OneDrive serait perdu pour toujours.',
  schema: (v, st) => flow([['☁️', 'Données', st.od ? '✓' : ''], ['⬇️', SIGN.name, st.inst ? '✓' : ''], ['🧽', 'Effacer', st.wipe ? '✓' : ''], ['🗑️', 'Entra', st.del ? '✓' : '']], [st.od, st.inst, st.wipe, st.del].filter(Boolean).length - 1, st.lost ? 2 : -1),
  kid: () => 'Remplacer le PC de la direction suit toujours le même ordre : vérifier les données, préparer le nouveau, vérifier avec la personne, puis effacer l’ancien. L’effacement est définitif : c’est toujours la dernière étape.',
  compare: () => [
    ['☁️', 'Vérifier les données', 'Y compris les dossiers hors OneDrive.'],
    ['🧽', 'Effacer', 'En dernier, quand la personne a tout confirmé.'],
  ],
  paths: () => [PATH_NJ, PATH_EN],
  notes: () => ['L’ordre compte : données › logiciel › effacer › retirer.', 'Un dossier hors OneDrive : le déplacer avant d’effacer.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return wrap(ptDesk({ S, v, pc: tech(v), model: swapModel(v, { biz: SIGN }), entra: entraModel(v, [{ id: 'new', name: v.newName, enabled: true, join: 'entra', owner: v.u.mail, last: 'il y a 5 min', deviceId: 'c0ffee00-1a2b-4c3d-8e9f-0a1b2c3d4e5f', bl: null }]) }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '☁️ Les données', questions: [{ q: 'Le dossier hors OneDrive à déplacer avant d’effacer :', a: [v.local, v.local.replace('C:\\', '')], ph: 'C:\\…', why: 'Sortie du script OneDrive.' }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `L’ancien PC : ${v.u.host}. Le nouveau : ${v.newName}.`)) return;
    if (runCoach(e, v, S)) return;
    if (e.type === 'nj-script' && e.name === ONEDRIVE && e.id === v.u.id) { st.od = true; S.coach('Lis la sortie (Activités), et réponds à la question sur le dossier.'); }
    if (e.type === 'nj-app-install' && e.ids.includes('new') && e.name === SIGN.name) { st.inst = true; S.coach('Installé ✓'); }
    if (e.type === 'nj-script' && e.name === RESET && e.id === v.u.id) { if (!st.od) { st.lost = true; S.coach(`Aïe : effacé SANS vérifier les données ! ${v.local} est perdu… Recommence la mission pour faire mieux.`); } else { st.wipe = true; S.coach('Effacé ✓ Dernière étape : Entra.'); } }
    if (e.type === 'en-delete') { if (e.name === v.newName) S.coach('NON ! C’est le NOUVEAU PC !'); else if (e.name === v.u.host) { st.del = true; S.coach('Retiré d’Entra ✓'); } }
  },
  objectives: [
    { text: 'Vérifie les données : script OneDrive sur l’ancien PC.', solution: (v) => `NinjaOne › ${v.u.host} › ▶ Exécuter › ${ONEDRIVE}.`, hints: ['L’ANCIEN PC, ▶ Exécuter.'], done: (e, v) => e.type === 'nj-script' && e.name === ONEDRIVE && e.id === v.u.id },
    exObj('ask', 'Note le dossier hors OneDrive.', 'La ligne ⚠ de la sortie.'),
    { text: (v) => `Installe ${SIGN.name} sur ${v.newName}.`, solution: (v) => `${v.newName} › Logiciels › ＋ Installer une application › ${SIGN.name}.`, hints: ['Le NOUVEAU PC, onglet Logiciels.'], done: (e) => e.type === 'nj-app-install' && e.ids.includes('new') && e.name === SIGN.name },
    { text: 'Efface l’ancien PC (après avoir vérifié les données !).', solution: (v) => `${v.u.host} › ▶ Exécuter › ${RESET}.`, hints: ['Seulement après le script OneDrive.'], done: (e, v, st) => st.od && e.type === 'nj-script' && e.name === RESET && e.id === v.u.id },
    { text: 'Supprime l’ancien PC d’Entra.', solution: (v) => `Entra › Appareils › ${v.u.host} › 🗑 Supprimer › Oui.`, hints: ['Ouvre Entra depuis Edge.', 'L’ANCIEN PC.'], done: (e, v) => e.type === 'en-delete' && e.name === v.u.host },
  ],
  lesson: () => ['Données › logiciel › effacer › retirer.', 'Jamais effacer avant d’avoir vérifié les données.'],
  flemme: () => 'Dans l’ordre, sans rien perdre.',
});

export const POSTE_Z8 = [preparer, donnees, nouveau, jourj, effacer, boss];
