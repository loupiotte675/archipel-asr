// Île Windows & GPO · Zone 3 · Comptes de domaine : copier un modèle, départ, rechercher, fiches, changer de service.
// (La mission 1 « nouvelle arrivée » est windows-nouveau.js.) Tout se passe sur le serveur SRV-DC01.
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { openObj, deskCoach, viaOk, PATHS } from './common.js';
import { SAM, DOMAIN, SERVICES, winVariant, dcServer, baseDir, people, shuffle } from './windows-common.js';
import { h, pick, rint } from '../ui.js';

const low = (s) => String(s || '').toLowerCase();
const exObj = (id, text, solution, hints) => ({ text, solution, hints: hints || ['Chaque erreur affiche une explication : lis-la.', 'Relis ce que tu as vu dans la console.'], done: (e) => e.type === 'ex-done' && e.id === id });
const SRV = () => 'Serveur SRV-DC01 · tu pars du bureau du serveur';
const TITLES = { COMPTA: ['Comptable', 'Assistante comptable', 'Responsable comptable'], RH: ['Chargée RH', 'Gestionnaire paie', 'Responsable RH'], COM: ['Commercial', 'Assistante commerciale', 'Directeur commercial'], LOG: ['Magasinier', 'Préparateur', 'Responsable logistique'], ACCUEIL: ['Hôtesse d’accueil', 'Standardiste', 'Responsable accueil'], DIR: ['Assistante de direction', 'Directeur général', 'Directeur général'] };
const phone = () => `01 45 ${rint(10, 99)} ${rint(10, 99)} ${rint(10, 99)}`;

// Le monde du jour : la cible courante (une seule mission ouverte à la fois).
const W = { dir: null };
const U = (login) => W.dir?.nodes.find((n) => n.kind === 'user' && low(n.login) === low(login));
const G = (name) => W.dir?.nodes.find((n) => n.kind === 'group' && low(n.name) === low(name));
const adEv = (e) => /^(ad-|ps-)/.test(e.type);

/* Un annuaire vivant : 3 services, un groupe GG_<CODE> par service, 3 à 4 personnes par service (avec fonction, téléphone,
   chef), un modèle désactivé par service, et l'OU « Comptes désactivés ». */
// Les données (tirées au sort dans variant, car le ticket les cite) …
function mkWorld(v) {
  const services = [v.svc, ...shuffle(SERVICES.filter((s) => s.code !== v.svc.code && s.code !== 'DIR')).slice(0, 2)];
  const groups = services.map((s) => ({ id: `g-${s.code}`, name: `GG_${s.code}`, desc: `Personnel ${s.name}` }));
  const users = [];
  const pool = people(16);
  let k = 0;
  for (const s of services) {
    const team = pool.slice(k, k + 3); k += 3;
    const chief = { id: `u-${s.code}-0`, parent: `ou-${s.code}`, ...team[0], dept: s.name, title: TITLES[s.code][2], phone: phone(), memberOf: [`g-${s.code}`], company: 'Entreprise' };
    users.push(chief);
    team.slice(1).forEach((p, i) => users.push({ id: `u-${s.code}-${i + 1}`, parent: `ou-${s.code}`, ...p, dept: s.name, title: TITLES[s.code][i % 2], phone: phone(), manager: chief.id, memberOf: [`g-${s.code}`], company: 'Entreprise' }));
    users.push({ id: `t-${s.code}`, parent: `ou-${s.code}`, first: '', last: '', name: `_Modèle ${s.name}`, login: `modele.${low(s.code)}`, desc: 'Modèle à copier pour les arrivées', disabled: true, mustChange: true, dept: s.name, company: 'Entreprise', manager: chief.id, memberOf: [`g-${s.code}`] });
  }
  return { services, groups, users, rest: pool.slice(k), extraGroups: [] };
}
const wv = (more) => () => { const v = winVariant(); v.wd = mkWorld(v); return { ...v, ...(more ? more(v, v.wd) : {}) }; };
const byId = (wd, id) => wd.users.find((u) => u.id === id);
// … et l'annuaire (construit à chaque essai, sur une copie : « Recommencer » repart de zéro).
function world(v) {
  const wd = structuredClone(v.wd);
  const dir = baseDir(v, { services: wd.services, users: wd.users, groups: [...wd.groups, ...wd.extraGroups] });
  dir.nodes.push({ id: 'ou-off', kind: 'ou', name: 'Comptes désactivés', parent: 'co', desc: 'Les comptes des personnes parties', protected: true });
  W.dir = dir;
  return { dir, ...wd };
}
const memberNames = (u) => (u?.memberOf || []).map((id) => W.dir.nodes.find((n) => n.id === id)?.name).filter(Boolean);
const schemaUsers = (v, st, tree, line) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree, pcs: [{ name: 'SRV-DC01', login: 'admin.tech', state: st.ok ? 'ok' : 'neutral', line: st.ok ? 'fait ✓' : line }] });
const aducCoach = (e, v, st, S, extra) => {
  if (deskCoach(e, v, st, S, { aduc: '« Utilisateurs et ordinateurs Active Directory »', ...(extra || {}) })) return true;
  return false;
};

// ========== 2. Copier un modèle ==========
const copier = mission({
  id: 'windows-z3-copier', island: 'windows', zone: 3, n: 2, minutes: 13,
  title: 'Copier le modèle',
  words: ['ad', 'ou', 'groupe'],
  variant: wv((v, wd) => ({ nw: wd.rest[0], nwLogin: wd.rest[0].login })),
  ticket: (v) => ({ from: 'Service RH', service: 'Ressources humaines', host: 'SRV-DC01', category: 'Windows › Comptes', subject: `Arrivée : ${v.nw.first} ${v.nw.last}`, message: `Bonjour, ${v.nw.first} ${v.nw.last} arrive lundi au service ${v.svc.name}. Pouvez-vous créer son compte (identifiant ${v.nwLogin}) avec les mêmes accès que ses collègues ? Merci !`, short: `Créer ${v.nwLogin} en copiant « _Modèle ${v.svc.name} », compte actif.`, solved: `${v.nw.first} a son compte avec les accès du service.` }),
  intro: () => '🧭 Pour ne rien oublier (groupes, service, chef), on part d’un compte modèle et on le COPIE. Le modèle est désactivé exprès… attention à ce que la copie, elle, soit active !',
  schema: (v, st) => schemaUsers(v, st, [{ text: 'Entreprise', depth: 0, kind: 'ou' }, { text: 'Utilisateurs', depth: 1, kind: 'ou' }, { text: v.svc.name, depth: 2, kind: 'ou' }, { text: `_Modèle ${v.svc.name}`, depth: 3, kind: 'user', hl: true }, { text: `${v.nw.first} ${v.nw.last}`, depth: 3, kind: 'user', ghost: !st.ok }], 'à créer'),
  kid: () => 'Pour un nouvel arrivant, on copie un compte modèle au lieu de tout remplir. La copie reprend les groupes, le service et le chef, donc les bons accès. Panne typique : la copie reste désactivée comme le modèle, et la personne ne peut pas se connecter le premier jour.',
  compare: () => [
    ['📄', 'Le modèle', '« _Modèle Service » : désactivé, rangé dans l’OU du service, avec ses groupes.'],
    ['📑', 'Copier…', 'Crée un nouveau compte qui reçoit les groupes, le service et le chef du modèle.'],
    ['🚫➜✅', 'Désactivé', 'La copie reprend la case « désactivé » du modèle : il faut la décocher.'],
  ],
  paths: () => [PATHS.aduc, { goal: 'Copier le modèle', clic: ['OU du service', '_Modèle (touche deux fois)', 'Copier…', 'prénom, nom, identifiant', 'mot de passe', 'décocher « Le compte est désactivé »', 'Terminer'], raccourci: ['même chemin dans la console'] }],
  notes: () => ['Le « _ » au début du nom range le modèle tout en haut de la liste.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const { dir } = world(v);
    const srv = dcServer(v, S, { dir, apps: ['aduc'], open: ['co', 'co-users'] });
    const ex = exercises(S, [{ id: 'q', kind: 'ask', title: '📑 Ce que la copie a donné', questions: [
      { q: `Le groupe que ${v.nw.first} a reçu automatiquement :`, a: [`GG_${v.svc.code}`], ph: 'GG_…', why: 'Propriétés du nouveau compte › onglet « Membre de ».', ok: 'Il vient du modèle : rien à ajouter à la main.' }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (aducCoach(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`Ouvre Entreprise › Utilisateurs › ${v.svc.name}. Le modèle est tout en haut.`);
    if (e.type === 'ad-copy-open') S.coach(`Prénom, nom, et l’identifiant ${v.nwLogin}. Page suivante : un mot de passe, et regarde bien les cases cochées…`);
    if (e.type === 'ad-wizard-page' && e.page === 1 && st.copy !== false) S.coach('« Le compte est désactivé » est coché (copié du modèle). Décoche-le !');
    if (e.type === 'ad-new-user-open') S.coach('Un compte tout neuf marche, mais il faudra ajouter les groupes et le service à la main. Le plus sûr : touche le modèle puis « Copier… ».');
    if (e.type === 'ad-user-created' && low(e.user.login) === low(v.nwLogin)) { if (e.user.disabled) S.coach('Créé… mais désactivé ! Touche-le deux fois › « Activer le compte ».'); else { st.ok = true; S.coach('Créé et actif. Vérifie ses groupes (Propriétés › Membre de).'); } }
    if (e.type === 'ad-enabled' && low(e.user.login) === low(v.nwLogin)) { st.ok = true; S.coach('Activé ✓. Vérifie ses groupes (Propriétés › Membre de).'); }
  },
  objectives: [
    openObj('aduc', '« Utilisateurs et ordinateurs Active Directory »', PATHS.aduc),
    { text: (v) => `Copie « _Modèle ${v.svc.name} » pour créer ${v.nwLogin}.`, solution: (v) => `_Modèle ${v.svc.name} › Copier… › ${v.nw.first} / ${v.nw.last} / ${v.nwLogin}`, hints: ['Le modèle est en haut de l’OU du service.', 'Touche-le deux fois : « Copier… » est en haut du menu.'], done: (e, v) => e.type === 'ad-user-created' && low(e.user.login) === low(v.nwLogin) && !!e.from },
    { text: (v) => `Le compte ${v.nwLogin} doit être ACTIF.`, solution: 'Décocher « Le compte est désactivé » (ou menu › Activer le compte)', hints: ['La copie reprend la case du modèle.', 'Touche le compte deux fois › « Activer le compte ».'], done: (e, v) => adEv(e) && !!U(v.nwLogin) && !U(v.nwLogin).disabled },
    exObj('q', 'Quel groupe a-t-il reçu ?', (v) => `GG_${v.svc.code}`),
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi le modèle est-il désactivé ?', options: () => [{ t: 'Pour que personne ne puisse se connecter avec : ce n’est pas une vraie personne', ok: true, f: 'Oui : un compte sans propriétaire ne doit jamais être actif.' }, { t: 'Parce qu’il est cassé', f: 'Non, c’est voulu.' }, { t: 'Pour économiser une licence', f: 'Ce n’est pas la raison principale.' }] }],
  lesson: () => ['Copier… un modèle donne les groupes, le service et le chef d’un coup.', 'La copie reprend « désactivé » : on le décoche.', 'On vérifie l’onglet « Membre de ».'],
  flemme: () => '_Modèle › Copier… › décocher « désactivé ».',
});

// ========== 3. Le départ ==========
const depart = mission({
  id: 'windows-z3-depart', island: 'windows', zone: 3, n: 3, minutes: 13,
  title: 'Le départ',
  words: ['ad', 'ou', 'groupe'],
  variant: wv((v, wd) => { const lv = byId(wd, `u-${v.svc.code}-1`); lv.memberOf.push('g-x'); wd.extraGroups.push({ id: 'g-x', name: 'GG_Imprimante_Couleur', desc: 'Droit d’imprimer en couleur' }); return { lv }; }),
  ticket: (v) => ({ from: 'Service RH', service: 'Ressources humaines', host: 'SRV-DC01', category: 'Windows › Comptes', subject: 'Départ ce soir', message: `Bonjour, ${v.lv.first} ${v.lv.last} (${v.lv.login}), du service ${v.svc.name}, quitte l’entreprise ce soir. Merci de faire le nécessaire pour son compte, selon la procédure.`, short: 'Procédure de départ : désactiver, retirer les groupes, ranger, noter.', solved: 'Le compte est fermé proprement.' }),
  intro: () => '🧭 Quand quelqu’un part, on ne supprime PAS son compte tout de suite (ses fichiers, ses mails…). On le désactive, on lui retire ses accès, et on le range à part.',
  schema: (v, st) => schemaUsers(v, st, [{ text: 'Entreprise', depth: 0, kind: 'ou' }, { text: 'Utilisateurs', depth: 1, kind: 'ou' }, { text: v.svc.name, depth: 2, kind: 'ou' }, { text: 'Comptes désactivés', depth: 1, kind: 'ou', hl: true }], 'départ ce soir'),
  kid: () => 'Quand quelqu’un quitte l’entreprise, on désactive son compte tout de suite, mais on ne le supprime pas. On pourra ainsi récupérer ses fichiers ou ses mails. Un compte supprimé est difficile à récupérer, et en recréer un du même nom ne redonne pas les anciens droits.',
  compare: () => [
    ['🚫', 'Désactiver', 'La connexion est refusée, mais le compte existe encore.'],
    ['👥', 'Retirer les groupes', 'Plus d’accès aux dossiers, même si on réactive par erreur.'],
    ['🗄️', 'L’OU « Comptes désactivés »', 'On y range les comptes des personnes parties. Ils seront supprimés dans quelques mois.'],
    ['📝', 'La description', '« Parti le … » : le prochain technicien comprendra.'],
  ],
  paths: () => [PATHS.aduc, { goal: 'Procédure de départ', clic: ['le compte (deux touches)', 'Désactiver le compte', 'Propriétés › Membre de › Supprimer les groupes', 'Général › Description', 'Déplacer… › Comptes désactivés'], raccourci: ['même chemin dans la console'] }],
  notes: () => ['« Utilisateurs du domaine » ne peut pas être retiré : c’est le groupe principal. Ce n’est pas grave.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const { dir } = world(v); const lv = v.lv;
    const srv = dcServer(v, S, { dir, apps: ['aduc'], open: ['co', 'co-users'] });
    const box = h('div', { class: 'card ex-note' }, h('b', {}, '📄 Fiche RH : '), `${lv.first} ${lv.last} (${lv.login}), ${lv.title}, service ${v.svc.name}. Dernier jour : aujourd’hui.`);
    return h('div', {}, box, srv.el);
  },
  react(e, v, st, S) {
    if (aducCoach(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`Trouve ${v.lv.first} ${v.lv.last} dans Entreprise › Utilisateurs › ${v.svc.name}.`);
    if (e.type === 'ad-deleted' && e.obj.kind === 'user') S.coach('Oh non, supprimé ! On aurait dû désactiver. Dans la vraie vie, il faudrait la corbeille AD… Recommence la mission.');
    if (e.type === 'ad-disabled' && e.user.id === v.lv.id) S.coach('Désactivé ✓. Ensuite : ses groupes (Propriétés › Membre de).');
    if (e.type === 'ad-moved' && e.obj.id === v.lv.id && e.to.id === 'ou-off') S.coach('Rangé dans « Comptes désactivés » ✓.');
  },
  objectives: [
    openObj('aduc', '« Utilisateurs et ordinateurs Active Directory »', PATHS.aduc),
    { text: (v) => `Désactive le compte de ${v.lv.first} ${v.lv.last}.`, solution: 'le compte › Désactiver le compte', hints: ['Touche le compte deux fois pour son menu.', '« Désactiver le compte ».'], done: (e, v) => adEv(e) && !!U(v.lv.login)?.disabled },
    { text: 'Retire-lui tous ses groupes.', solution: 'Propriétés › Membre de › choisir chaque groupe › Supprimer › OK', hints: ['Onglet « Membre de ».', 'Il a deux groupes : celui du service et celui de l’imprimante couleur.'], done: (e, v) => adEv(e) && !!U(v.lv.login) && U(v.lv.login).memberOf.length === 0 },
    { text: 'Écris « Parti le » + la date dans sa description.', solution: 'Propriétés › Général › Description : Parti le JJ/MM/AAAA', hints: ['Onglet « Général », champ « Description ».', 'Par exemple : Parti le 09/12/2026'], done: (e, v) => adEv(e) && /parti/i.test(U(v.lv.login)?.desc || '') && /\d/.test(U(v.lv.login)?.desc || '') },
    { text: 'Range-le dans « Comptes désactivés ».', solution: 'le compte › Déplacer… › Entreprise › Comptes désactivés', hints: ['Menu du compte › « Déplacer… ».', 'Entreprise › Comptes désactivés.'], done: (e, v) => adEv(e) && U(v.lv.login)?.parent === 'ou-off' },
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi retirer les groupes si le compte est déjà désactivé ?', options: () => [{ t: 'Si quelqu’un le réactive par erreur, il n’aura plus aucun accès', ok: true, f: 'Oui : deux sécurités valent mieux qu’une.' }, { t: 'Pour gagner de la place', f: 'Non.' }, { t: 'C’est obligatoire pour désactiver', f: 'Non, on peut désactiver sans ça.' }] }],
  lesson: () => ['Départ : désactiver, retirer les groupes, noter la date, ranger à part.', 'On ne supprime pas tout de suite (fichiers, mails, enquête…).', 'On supprimera plus tard, quand tout est récupéré.'],
  flemme: () => 'Désactiver › Membre de vide › « Parti le … » › Comptes désactivés.',
});

// ========== 4. Rechercher un compte ==========
const rechercher = mission({
  id: 'windows-z3-rechercher', island: 'windows', zone: 3, n: 4, minutes: 11,
  title: 'Les homonymes',
  words: ['ad'],
  variant: wv((v, wd) => { const last = pick(['Martin', 'Bernard', 'Petit', 'Durand']); const fs = shuffle(['Paul', 'Inès', 'Hugo', 'Chloé', 'Nina', 'Tom']); const homos = shuffle(wd.services).slice(0, 3).map((s, i) => ({ id: `h${i}`, parent: `ou-${s.code}`, first: fs[i], last, name: `${fs[i]} ${last}`, login: `${low(fs[i]).normalize('NFD').replace(/[^a-z]/g, '')}.${low(last)}`, dept: s.name, title: TITLES[s.code][1], phone: phone(), memberOf: [`g-${s.code}`], company: 'Entreprise' })); wd.users.push(...homos); const tgt = homos[1]; return { tgtLast: last, tgtSvc: tgt.dept, tgt }; }),
  ticket: (v) => ({ from: 'Standard', service: 'Accueil', host: 'SRV-DC01', category: 'Windows › Comptes', subject: 'Appel pour un collègue', message: `Bonjour, un fournisseur demande « ${v.tgtLast} du service ${v.tgtSvc} ». On a plusieurs ${v.tgtLast} ! Pouvez-vous me donner son identifiant et son numéro de téléphone ?`, short: `Trouver ${v.tgtLast} du service ${v.tgtSvc} : identifiant et téléphone.`, solved: 'Le standard a le bon numéro.' }),
  intro: () => '🧭 Dans un grand annuaire, on ne fouille pas les dossiers un par un : on RECHERCHE.',
  schema: (v, st) => schemaUsers(v, st, [{ text: DOMAIN, depth: 0, kind: 'domain' }, { text: `${v.tgtLast} ?`, depth: 1, kind: 'user', hl: true }], 'plusieurs homonymes'),
  kid: () => 'Dans un annuaire de plusieurs centaines de comptes, on cherche au lieu d’ouvrir les OU une par une. La console et PowerShell savent chercher par nom. Attention aux homonymes : on vérifie le service avant de modifier un compte.',
  compare: () => [
    ['🔎', 'Rechercher… (console)', 'Clic sur le domaine › Rechercher… › Nom › Rechercher maintenant.'],
    ['⌨️', 'Get-ADUser -Filter', `Get-ADUser -Filter "Surname -eq 'Martin'" -Properties Department, OfficePhone`],
    ['👯', 'Les homonymes', 'Même nom de famille : on regarde le service pour choisir.'],
  ],
  paths: () => [PATHS.aduc, PATHS.adps, { goal: 'Rechercher', clic: ['domaine (deux touches)', 'Rechercher…', 'Nom', 'Rechercher maintenant'], raccourci: ['PowerShell', `Get-ADUser -Filter "Surname -eq 'NOM'" -Properties Department, OfficePhone`] }],
  notes: () => ['En PowerShell, -Properties ajoute des colonnes : Department (service), OfficePhone (téléphone), Title (fonction).'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const { dir } = world(v); const tgt = v.tgt, last = v.tgtLast;
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co'] });
    const ex = exercises(S, [{ id: 'q', kind: 'ask', title: '🔎 Ta réponse au standard', questions: [
      { q: 'Son identifiant :', a: [tgt.login], ph: 'prenom.nom', why: `Plusieurs ${last} : prends celui du service ${tgt.dept}.`, ok: 'Bon homonyme !' },
      { q: 'Son numéro de téléphone :', a: [tgt.phone, tgt.phone.replace(/\s/g, '')], ph: '01 45 …', why: 'Propriétés › Général › Numéro de téléphone (ou -Properties OfficePhone).', ok: 'Le standard peut transférer l’appel.' }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, v.route === 'clic' ? { aduc: '« Utilisateurs et ordinateurs Active Directory »' } : { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach('Touche deux fois le domaine (entreprise.local) en haut de l’arbre : « Rechercher… ».');
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`Get-ADUser -Filter "Surname -eq '${v.tgtLast}'" -Properties Department, OfficePhone`);
    if (e.type === 'ad-find' || e.type === 'ps-aduser-filter') { if (e.count > 1) { st.ok = true; S.coach(`${e.count} résultats. Lequel est au service ${v.tgtSvc} ?`); } else if (!e.count) S.coach('Aucun résultat : vérifie l’orthographe du nom.'); }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre l’annuaire en cliquant (Gestionnaire de serveur › Outils).' : 'Ouvre Windows PowerShell avec ⊞ Windows + R.'), solution: (v) => (v.route === 'clic' ? 'Gestionnaire de serveur › Outils › Utilisateurs et ordinateurs Active Directory' : '⊞ + R › powershell'), hints: [(v) => (v.route === 'clic' ? 'Le menu « Outils », en haut à droite du Gestionnaire de serveur.' : 'Touche « ⊞ Windows » puis « R ».'), (v) => (v.route === 'clic' ? 'Outils › Utilisateurs et ordinateurs Active Directory' : 'Tape powershell, puis OK.')], done: (e, v, st) => { const ok = e.type === 'app-open' && e.id === (v.route === 'clic' ? 'aduc' : 'ps') && viaOk(e.via, v.route); if (ok) (st.opened ||= {})[e.id] = true; return ok; } },
    { type: 'cmd', text: (v) => `Recherche tous les « ${v.tgtLast} ».`, solution: (v) => (v.route === 'clic' ? `entreprise.local › Rechercher… › Nom : ${v.tgtLast} › Rechercher maintenant` : `Get-ADUser -Filter "Surname -eq '${v.tgtLast}'" -Properties Department, OfficePhone`), hints: [(v) => (v.route === 'clic' ? 'Menu du domaine › « Rechercher… ».' : 'Get-ADUser -Filter "Surname -eq \'…\'"'), (v) => (v.route === 'clic' ? `Nom : ${v.tgtLast}` : 'Ajoute -Properties Department, OfficePhone pour voir le service et le téléphone.')], done: (e) => (e.type === 'ad-find' || e.type === 'ps-aduser-filter') && e.count > 1 },
    exObj('q', 'Donne l’identifiant et le téléphone au standard.', (v) => `${v.tgt.login} · ${v.tgt.phone}`),
  ],
  quizzes: [{ after: 2, q: () => 'Il y a plusieurs résultats. Comment choisir le bon ?', options: () => [{ t: 'Regarder le service (Department) et la fonction', ok: true, f: 'Oui : on croise les informations.' }, { t: 'Prendre le premier de la liste', f: 'Risqué : ce n’est peut-être pas lui.' }, { t: 'Appeler tout le monde', f: 'Ça marche… mais c’est long !' }] }],
  lesson: () => ['Console : menu du domaine › Rechercher… › Nom.', `PowerShell : Get-ADUser -Filter "Surname -eq 'Nom'" -Properties Department, OfficePhone.`, 'Avec des homonymes, on vérifie le service.'],
  flemme: () => `Get-ADUser -Filter "Surname -eq 'Nom'" -Properties Department, OfficePhone`,
});

// ========== 5. Mettre la fiche à jour ==========
const fiche = mission({
  id: 'windows-z3-fiche', island: 'windows', zone: 3, n: 5, minutes: 12,
  title: 'Une promotion',
  words: ['ad'],
  variant: wv((v, wd) => { const p = byId(wd, `u-${v.svc.code}-2`); return { p, boss: byId(wd, `u-${wd.services[1].code}-0`), newTitle: `${TITLES[v.svc.code][0]} senior`, newPhone: phone() }; }),
  ticket: (v) => ({ from: 'Service RH', service: 'Ressources humaines', host: 'SRV-DC01', category: 'Windows › Comptes', subject: 'Changement de poste', message: `Bonjour, ${v.p.first} ${v.p.last} (${v.svc.name}) devient « ${v.newTitle} » à partir d’aujourd’hui. Son nouveau numéro : ${v.newPhone}. Son responsable devient ${v.boss.first} ${v.boss.last}. Merci de mettre l’annuaire à jour (Teams et Outlook lisent ces informations).`, short: `Fonction, téléphone et responsable de ${v.p.first} ${v.p.last}.`, solved: 'La fiche est à jour dans l’annuaire.' }),
  intro: () => '🧭 L’annuaire n’est pas que des mots de passe : il contient la fonction, le téléphone, le responsable. Outlook, Teams et l’organigramme les lisent.',
  schema: (v, st) => schemaUsers(v, st, [{ text: 'Entreprise', depth: 0, kind: 'ou' }, { text: v.svc.name, depth: 1, kind: 'ou' }, { text: `${v.p.first} ${v.p.last}`, depth: 2, kind: 'user', hl: true }], 'fiche à jour ?'),
  kid: () => 'La fiche AD d’une personne contient sa fonction, son téléphone et son chef. D’autres outils la lisent : l’annuaire de Teams et d’Outlook, les signatures, les circuits de validation. Si elle n’est pas à jour, une demande de congés peut partir chez l’ancien chef.',
  compare: () => [
    ['🏷️', 'Fonction (Title)', 'Onglet « Organisation » › Fonction.'],
    ['☎️', 'Téléphone (OfficePhone)', 'Onglet « Général » › Numéro de téléphone.'],
    ['👔', 'Gestionnaire (Manager)', 'Onglet « Organisation » › Gestionnaire › Modifier….'],
  ],
  paths: () => [PATHS.aduc, PATHS.adps, { goal: 'Mettre à jour', clic: ['Propriétés', 'Général › téléphone', 'Organisation › fonction', 'Gestionnaire › Modifier…', 'OK'], raccourci: ['PowerShell', 'Set-ADUser login -Title "…" -OfficePhone "…" -Manager login.du.chef'] }],
  notes: () => ['Set-ADUser peut tout changer d’un coup. Get-ADUser login -Properties Title, OfficePhone, Manager pour vérifier.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const { dir } = world(v);
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co', 'co-users'] });
    return srv.el;
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, v.route === 'clic' ? { aduc: '« Utilisateurs et ordinateurs Active Directory »' } : { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`Ouvre les propriétés de ${v.p.first} ${v.p.last} (dans ${v.svc.name}).`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`Set-ADUser ${v.p.login} -Title "${v.newTitle}" -OfficePhone "${v.newPhone}" -Manager ${v.boss.login}`);
    if (e.type === 'ad-tab' && e.tab === 'Organisation') S.coach('Fonction en haut ; le responsable dans « Gestionnaire » › Modifier….');
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre l’annuaire en cliquant (Gestionnaire de serveur › Outils).' : 'Ouvre Windows PowerShell avec ⊞ Windows + R.'), solution: (v) => (v.route === 'clic' ? 'Outils › Utilisateurs et ordinateurs Active Directory' : '⊞ + R › powershell'), hints: [(v) => (v.route === 'clic' ? 'Menu « Outils » du Gestionnaire de serveur.' : 'Touche « ⊞ Windows » puis « R ».')], done: (e, v, st) => { const ok = e.type === 'app-open' && e.id === (v.route === 'clic' ? 'aduc' : 'ps') && viaOk(e.via, v.route); if (ok) (st.opened ||= {})[e.id] = true; return ok; } },
    { text: (v) => `Fonction : « ${v.newTitle} ».`, solution: (v) => `Organisation › Fonction (ou Set-ADUser ${v.p.login} -Title "${v.newTitle}")`, hints: ['Onglet « Organisation ».', 'En PowerShell : -Title "…" (avec les guillemets).'], done: (e, v) => adEv(e) && low(U(v.p.login)?.title) === low(v.newTitle) },
    { text: (v) => `Téléphone : ${v.newPhone}.`, solution: (v) => `Général › Numéro de téléphone (ou -OfficePhone "${v.newPhone}")`, hints: ['Onglet « Général ».', '-OfficePhone "…"'], done: (e, v) => adEv(e) && (U(v.p.login)?.phone || '').replace(/\s/g, '') === v.newPhone.replace(/\s/g, '') },
    { text: (v) => `Responsable : ${v.boss.first} ${v.boss.last}.`, solution: (v) => `Organisation › Gestionnaire › Modifier… › ${v.boss.login} (ou -Manager ${v.boss.login})`, hints: ['Onglet « Organisation », cadre « Gestionnaire ».', (v) => `Tape ${v.boss.login}, puis « Vérifier les noms ».`], done: (e, v) => adEv(e) && U(v.p.login)?.manager === v.boss.id },
  ],
  quizzes: [{ after: 3, q: () => 'Qui lit ces informations ?', options: () => [{ t: 'Outlook, Teams, l’organigramme… tout ce qui interroge l’annuaire', ok: true, f: 'Oui : une fiche à jour évite des erreurs partout.' }, { t: 'Personne, c’est décoratif', f: 'Si : beaucoup d’applications les lisent.' }, { t: 'Seulement le technicien', f: 'Tout le monde en profite.' }] }],
  lesson: () => ['Fonction et gestionnaire : onglet « Organisation ».', 'Téléphone : onglet « Général ».', 'Set-ADUser login -Title "…" -OfficePhone "…" -Manager chef'],
  flemme: () => 'Set-ADUser login -Title "…" -OfficePhone "…" -Manager chef',
});

// ========== 6. Changer de service ==========
const service = mission({
  id: 'windows-z3-service', island: 'windows', zone: 3, n: 6, minutes: 13,
  title: 'Changer de service',
  words: ['ou', 'groupe'],
  variant: wv((v, wd) => ({ p: byId(wd, `u-${v.svc.code}-1`), to: wd.services[1] })),
  ticket: (v) => ({ from: 'Service RH', service: 'Ressources humaines', host: 'SRV-DC01', category: 'Windows › Comptes', subject: 'Mutation interne', message: `Bonjour, ${v.p.first} ${v.p.last} quitte le service ${v.svc.name} et rejoint le service ${v.to.name} lundi. Elle ne doit plus voir les dossiers de son ancien service, mais avoir ceux du nouveau.`, short: `Passer ${v.p.first} ${v.p.last} de ${v.svc.name} à ${v.to.name}.`, solved: `${v.p.first} est au service ${v.to.name}.` }),
  intro: () => '🧭 Changer de service, c’est trois choses : le ranger dans la nouvelle OU, changer ses groupes, et mettre à jour sa fiche.',
  schema: (v, st) => schemaUsers(v, st, [{ text: 'Utilisateurs', depth: 0, kind: 'ou' }, { text: v.svc.name, depth: 1, kind: 'ou' }, { text: `${v.p.first} ${v.p.last}`, depth: 2, kind: 'user', hl: !st.ok }, { text: v.to.name, depth: 1, kind: 'ou' }, { text: `${v.p.first} ${v.p.last}`, depth: 2, kind: 'user', ghost: !st.ok, hl: !!st.ok }], 'mutation'),
  kid: () => 'Quand une personne change de service, trois choses doivent changer : son OU, ses groupes et le champ « Service ». L’oubli classique est de laisser l’ancien groupe. La personne garde alors l’accès aux dossiers de son ancien service.',
  compare: () => [
    ['🗄️', 'L’OU', 'Elle décide des GPO reçues : clic droit › Déplacer….'],
    ['👥', 'Les groupes', 'Les accès : retirer l’ancien, ajouter le nouveau.'],
    ['🏷️', 'Service', 'Le champ de la fiche : Organisation › Service.'],
  ],
  paths: () => [PATHS.aduc, { goal: 'Muter', clic: ['Déplacer… › nouvelle OU', 'Propriétés › Membre de › retirer GG_ancien, ajouter GG_nouveau', 'Organisation › Service'], raccourci: ['même chemin dans la console'] }],
  notes: () => ['Copier un modèle ne sert que pour les arrivées. Pour une mutation, on modifie le compte existant.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const { dir } = world(v);
    const srv = dcServer(v, S, { dir, apps: ['aduc'], open: ['co', 'co-users'] });
    return srv.el;
  },
  react(e, v, st, S) {
    if (aducCoach(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`${v.p.first} est dans Entreprise › Utilisateurs › ${v.svc.name}.`);
    if (adEv(e)) { const u = U(v.p.login); if (u && u.parent === `ou-${v.to.code}` && memberNames(u).includes(`GG_${v.to.code}`) && !memberNames(u).includes(`GG_${v.svc.code}`) && low(u.dept) === low(v.to.name)) { if (!st.ok) S.coach('Tout est fait ✓.'); st.ok = true; } }
  },
  objectives: [
    openObj('aduc', '« Utilisateurs et ordinateurs Active Directory »', PATHS.aduc),
    { text: (v) => `Range-la dans l’OU ${v.to.name}.`, solution: (v) => `Déplacer… › Entreprise › Utilisateurs › ${v.to.name}`, hints: ['Menu du compte › « Déplacer… ».', 'Attention : l’OU des Utilisateurs, pas celle des Ordinateurs.'], done: (e, v) => adEv(e) && U(v.p.login)?.parent === `ou-${v.to.code}` },
    { text: (v) => `Groupes : retire GG_${v.svc.code}, ajoute GG_${v.to.code}.`, solution: (v) => `Propriétés › Membre de › GG_${v.svc.code} › Supprimer ; Ajouter… › GG_${v.to.code}`, hints: ['Onglet « Membre de ».', 'Retirer l’ancien ET ajouter le nouveau.'], done: (e, v) => adEv(e) && memberNames(U(v.p.login)).includes(`GG_${v.to.code}`) && !memberNames(U(v.p.login)).includes(`GG_${v.svc.code}`) },
    { text: (v) => `Service sur la fiche : « ${v.to.name} ».`, solution: (v) => `Organisation › Service : ${v.to.name}`, hints: ['Onglet « Organisation ».'], done: (e, v) => adEv(e) && low(U(v.p.login)?.dept) === low(v.to.name) },
  ],
  quizzes: [{ after: 2, q: () => 'Que se passe-t-il si on oublie de retirer l’ancien groupe ?', options: () => [{ t: 'Elle voit encore les dossiers de son ancien service', ok: true, f: 'Oui : c’est une fuite d’accès classique.' }, { t: 'Rien du tout', f: 'Si : elle garde les anciens accès.' }, { t: 'Son compte se bloque', f: 'Non, il marche… trop bien.' }] }],
  lesson: () => ['Mutation : Déplacer… dans la nouvelle OU.', 'Retirer l’ancien groupe, ajouter le nouveau.', 'Mettre à jour Service (et souvent le Gestionnaire).'],
  flemme: () => 'Déplacer, groupes (− ancien, + nouveau), Service.',
});

// ========== 7. 👑 Boss : le lundi des RH ==========
const boss = mission({
  id: 'windows-z3-boss', island: 'windows', zone: 3, n: 9, boss: true, minutes: 18,
  title: 'Le lundi des RH',
  words: ['ad', 'ou', 'groupe'],
  variant: wv((v, wd) => ({ nw: wd.rest[0], lv: byId(wd, `u-${wd.services[1].code}-1`), mv: byId(wd, `u-${wd.services[2].code}-2`) })),
  ticket: (v) => ({ from: 'Service RH', service: 'Ressources humaines', host: 'SRV-DC01', category: 'Windows › Comptes', subject: 'Mouvements de la semaine', message: `Bonjour, voici les mouvements de la semaine :\n• ARRIVÉE : ${v.nw.first} ${v.nw.last} (${v.nw.login}) au service ${v.svc.name}.\n• DÉPART : ${v.lv.first} ${v.lv.last} (${v.lv.login}) quitte ${v.lv.dept} vendredi.\n• MUTATION : ${v.mv.first} ${v.mv.last} passe de ${v.mv.dept} à ${v.svc.name}.\nMerci !`, short: 'Une arrivée, un départ, une mutation.', solved: 'Les trois mouvements sont faits.' }),
  intro: () => '👑 Le boss des comptes : trois mouvements à faire, avec les bonnes procédures.',
  schema: (v, st) => schemaUsers(v, st, [{ text: 'Entreprise', depth: 0, kind: 'ou' }, { text: 'Utilisateurs', depth: 1, kind: 'ou' }, { text: 'Comptes désactivés', depth: 1, kind: 'ou' }], '3 mouvements'),
  kid: () => 'Arrivée, départ, mutation : ce sont les trois demandes que les RH envoient tout le temps. Chacune a sa liste d’étapes. Une étape oubliée donne une personne bloquée le premier jour, ou un ancien salarié qui a encore accès.',
  compare: () => [
    ['📑', 'Arrivée', 'Copier le modèle, compte actif.'],
    ['🚫', 'Départ', 'Désactiver, groupes vides, ranger à part.'],
    ['🔀', 'Mutation', 'OU, groupes, service.'],
  ],
  paths: () => [PATHS.aduc],
  notes: () => ['Tu peux faire les trois dans l’ordre que tu veux.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const { dir } = world(v);
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co', 'co-users'] });
    return srv.el;
  },
  react(e, v, st, S) {
    if (e.type === 'ad-new-user-open') S.coach('Pour une arrivée, copie plutôt le modèle du service : les groupes suivent tout seuls.');
    if (e.type === 'ad-user-created' && e.user.disabled) S.coach('Le nouveau compte est désactivé : active-le !');
    if (e.type === 'ad-deleted' && e.obj.kind === 'user') S.coach('Supprimé ?! La procédure de départ, c’est désactiver et ranger. Recommence la mission.');
  },
  objectives: [
    { text: (v) => `Arrivée : ${v.nw.login}, actif, avec GG_${v.svc.code}.`, solution: (v) => `_Modèle ${v.svc.name} › Copier… › ${v.nw.login} › décocher « désactivé »`, hints: ['Copie le modèle du service.', 'La copie est désactivée comme le modèle : décoche.'], done: (e, v) => { if (!adEv(e)) return false; const u = U(v.nw.login); return !!u && !u.disabled && memberNames(u).includes(`GG_${v.svc.code}`); } },
    { text: (v) => `Départ : ${v.lv.login} désactivé, sans groupes, dans « Comptes désactivés ».`, solution: 'Désactiver › Membre de vide › Déplacer… › Comptes désactivés', hints: ['Trois choses : désactiver, groupes, ranger.'], done: (e, v) => { if (!adEv(e)) return false; const u = U(v.lv.login); return !!u && u.disabled && !u.memberOf.length && u.parent === 'ou-off'; } },
    { text: (v) => `Mutation : ${v.mv.login} dans l’OU ${v.svc.name}, groupe GG_${v.svc.code} seulement, service à jour.`, solution: (v) => `Déplacer… › ${v.svc.name} ; Membre de : −GG_ancien +GG_${v.svc.code} ; Organisation › Service`, hints: ['OU, groupes, fiche.'], done: (e, v) => { if (!adEv(e)) return false; const u = U(v.mv.login), m = memberNames(u); return !!u && u.parent === `ou-${v.svc.code}` && m.length === 1 && m[0] === `GG_${v.svc.code}` && low(u.dept) === low(v.svc.name); } },
  ],
  quizzes: [{ after: 3, q: () => 'Dans six mois, que fera-t-on du compte parti ?', options: () => [{ t: 'Le supprimer, une fois ses fichiers et mails récupérés', ok: true, f: 'Oui : désactiver d’abord, supprimer plus tard.' }, { t: 'Le réactiver pour un nouveau', f: 'Jamais : chaque personne a son propre compte.' }, { t: 'Le garder pour toujours', f: 'Non : un compte inutile est un risque.' }] }],
  lesson: () => ['Arrivée = copier le modèle (et activer).', 'Départ = désactiver, groupes vides, ranger à part.', 'Mutation = OU, groupes, service.'],
  flemme: () => 'Copier, désactiver, déplacer.',
});

export const WINDOWS_Z3 = [copier, depart, rechercher, fiche, service, boss];
