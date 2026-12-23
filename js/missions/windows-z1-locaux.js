// Île Windows & GPO · Zone 1 · Comptes locaux : lister, créer, administrateurs locaux, désactiver, netplwiz.
// Toujours sur le PC, depuis le bureau. Clic : Démarrer › Outils d'administration ; raccourci : ⊞ + R lusrmgr.msc / netplwiz.
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { openObj, deskCoach, PATHS } from './common.js';
import { SAM, DOMAIN, winVariant, domainPC, localBase, shuffle } from './windows-common.js';
import { h, pick } from '../ui.js';

const low = (s) => String(s || '').toLowerCase();
const LUP = PATHS.lusrmgr;
const exObj = (id, text, solution, hints) => ({ text, solution, hints: hints || ['Chaque erreur affiche une explication : lis-la.', 'Relis ce que tu as vu sur le PC.'], done: (e) => e.type === 'ex-done' && e.id === id });
const OLD = ['stagiaire', 'ancien.stagiaire', 'temp', 'test'];
const KIOSK = ['formation', 'reunion', 'atelier', 'visiteur'];

function variant() {
  const v = winVariant();
  const intr = v.people[0];
  return { ...v, old: pick(OLD), kiosk: pick(KIOSK), intr, intrName: `ENTREPRISE\\${intr.login}` };
}
// Les comptes locaux de la mission : le compte du copieur, un vieux compte, et (option) un intrus chez les administrateurs.
function locals(v, { scanOff = false, scanMust = false, oldOn = false, intruder = false } = {}) {
  const L = localBase({ host: v.host, extra: [
    { name: 'scan', full: 'Copieur', desc: 'Dépôt des scans du copieur', disabled: scanOff, mustChange: scanMust },
    { name: v.old, full: '', desc: 'Ancien compte de stage', disabled: !oldOn },
  ] });
  if (intruder) L.groups[0].members.push(v.intrName);
  return L;
}
const pcSchema = (v, st = {}, line) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: v.host, depth: 0, kind: 'folder' }, { text: 'Utilisateurs (locaux)', depth: 1, kind: 'ou' }, { text: 'Groupes (locaux)', depth: 1, kind: 'ou' }],
  pcs: [{ name: v.host, login: 'comptes locaux', state: st.ok ? 'ok' : 'neutral', line: st.ok ? 'corrigé ✓' : (line || 'à vérifier') }] });
const isAdmins = (n) => low(n) === 'administrateurs';
const where = (v) => `Sur le PC ${v.host} · tu pars du bureau`;
const lusrCoach = (e, v, st, S) => {
  if (deskCoach(e, v, st, S, { compmgmt: '« Gestion de l’ordinateur »' })) return true;
  if (e.type === 'app-open' && e.id === 'compmgmt') { S.coach(e.via === 'run' ? 'Tu es directement dans « Utilisateurs ». Les groupes sont juste en dessous, dans l’arbre.' : 'Dans l’arbre : Outils système › Utilisateurs et groupes locaux.'); return true; }
  return false;
};
const userState = (pc, name) => pc.local.users.find((u) => low(u.name) === low(name));

// ========== 1. Qui a un compte sur ce PC ? ==========
const liste = mission({
  id: 'windows-z1-liste', island: 'windows', zone: 1, n: 1, minutes: 11,
  title: 'Qui a un compte sur ce PC ?',
  words: ['comptelocal', 'lusrmgr', 'adminlocal'],
  variant,
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Windows › Comptes locaux', subject: `Inventaire des comptes de ${v.host}`, message: `Avant de rendre le PC ${v.host}, fais l’inventaire de ses comptes LOCAUX : lesquels sont actifs, et qui est administrateur du PC. Regarde avec la console, puis avec la commande.`, short: 'Lister les comptes locaux et les administrateurs du PC.', solved: 'Tu sais lire les comptes locaux d’un PC.' }),
  intro: () => '🧭 Même dans un domaine, chaque PC garde quelques comptes à lui : les comptes locaux. Il faut savoir les lire.',
  schema: (v, st) => pcSchema(v, st, 'inventaire'),
  kid: () => 'Même dans un domaine, chaque PC garde quelques comptes à lui : les comptes locaux. Il faut savoir qui y est administrateur, car un administrateur local peut tout installer et tout changer. On le vérifie quand un PC change de main ou quand un logiciel interdit apparaît.',
  compare: () => [
    ['👤', 'Les comptes locaux', 'Ils n’existent que sur ce PC. On les voit dans lusrmgr.msc.'],
    ['👑', 'Le groupe Administrateurs', 'Ses membres peuvent tout modifier sur le PC.'],
    ['🚫', 'Un compte désactivé', 'Il existe encore, mais personne ne peut se connecter avec. Une flèche vers le bas apparaît sur son icône.'],
  ],
  paths: () => [LUP, PATHS.cmd, { goal: 'La même liste en commande', clic: ['net user', 'net localgroup administrateurs'], raccourci: ['net user', 'net localgroup administrateurs'] }],
  notes: () => ['Dans la console, un compte désactivé a une petite flèche ↓ sur son icône.', 'net user NOM montre le détail d’un compte (« Compte : actif »).'],
  start: () => 'Aller sur le PC →',
  where,
  sim(v, S) {
    const { el } = domainPC(v, S, { local: locals(v), show: ['cmd', 'net'] });
    const ex = exercises(S, [{ id: 'read', kind: 'ask', title: '🗝️ Ton inventaire', questions: [
      { q: 'Combien de comptes locaux sont ACTIFS (pas désactivés) ?', a: ['2', 'deux'], ph: 'un nombre', why: 'Compte ceux sans flèche ↓ (ou net user NOM → « Compte : actif Oui »). Administrateur, DefaultAccount et Invité sont désactivés.', ok: 'admin.local et scan.' },
      { q: 'Le compte LOCAL du support, membre des Administrateurs :', a: ['admin.local', `${v.host}\\admin.local`, '.\\admin.local'], ph: '…', why: 'Groupe Administrateurs : le compte local qui n’est pas « Administrateur ».', ok: 'C’est le compte de secours du support.' },
      { q: 'Le groupe DU DOMAINE qui est aussi administrateur de ce PC :', a: ['ENTREPRISE\\Admins du domaine', 'Admins du domaine'], ph: 'ENTREPRISE\\…', why: 'Dans le groupe Administrateurs, le nom qui commence par ENTREPRISE\\.', ok: 'Les admins du domaine sont administrateurs de tous les PC.' }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (lusrCoach(e, v, st, S)) return;
    if (e.type === 'lu-node' && e.id === 'users') S.coach('Voici les comptes. Ensuite, ouvre le dossier « Groupes » et le groupe « Administrateurs » (touche deux fois).');
    if ((e.type === 'lu-gprops' && isAdmins(e.name)) || (e.type === 'net-localgroup' && isAdmins(e.name))) { st.g = true; S.coach(st.n ? 'Bien. Réponds sous le PC.' : 'Maintenant la même chose en commande : ouvre l’invite de commandes et tape net user'); }
    if (e.type === 'app-open' && e.id === 'cmd') S.coach('Tape net user (la liste), puis net localgroup administrateurs');
    if (e.type === 'net-user' && e.list) { st.n = true; S.coach(st.g ? 'Réponds sous le PC.' : 'Et les administrateurs : net localgroup administrateurs'); }
  },
  objectives: [
    openObj('compmgmt', 'les utilisateurs et groupes locaux', LUP),
    { text: 'Ouvre le groupe « Administrateurs » (console ou commande).', solution: 'Groupes › Administrateurs (deux touches) · ou net localgroup administrateurs', hints: ['Dans l’arbre, sous « Utilisateurs et groupes locaux », il y a « Groupes ».', 'Touche « Administrateurs » deux fois, puis « Propriétés ».'], done: (e) => (e.type === 'lu-gprops' || e.type === 'net-localgroup') && isAdmins(e.name) },
    { type: 'cmd', text: 'Affiche la liste des comptes en ligne de commande.', solution: 'invite de commandes › net user', hints: ['Ouvre l’invite de commandes (menu Démarrer › Système Windows, ou ⊞ + R cmd).', 'net user'], done: (e) => (e.type === 'net-user' && e.list) },
    exObj('read', 'Écris ton inventaire.', '2 comptes actifs · admin.local · ENTREPRISE\\Admins du domaine.'),
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi le compte « Administrateur » intégré est-il désactivé ?', options: () => [{ t: 'Parce que tout le monde connaît son nom : c’est la première cible des pirates', ok: true, f: 'Oui : on utilise un autre compte d’administration, au nom moins connu.' }, { t: 'Parce qu’il est cassé', f: 'Non, il marche : on l’a coupé exprès.' }, { t: 'Pour faire de la place', f: 'Un compte ne prend presque pas de place.' }] }],
  lesson: () => ['lusrmgr.msc : les comptes et groupes LOCAUX du PC.', 'net user : la liste ; net user NOM : le détail ; net localgroup administrateurs : les admins du PC.', 'Le groupe Administrateurs contient Admins du domaine : les admins du domaine gèrent tous les PC.'],
  flemme: () => 'lusrmgr.msc, ou net user / net localgroup administrateurs.',
});

// ========== 2. Créer un compte local ==========
const PWDS = (k) => [
  { t: 'Soleil-2026', cat: 'ok', why: 'Majuscule, minuscules, chiffres, symbole, 11 caractères : parfait.' },
  { t: 'Cle!Salle42', cat: 'ok', why: 'Majuscules, minuscules, chiffres, symbole : parfait.' },
  { t: '1234567', cat: 'ko', why: 'Une seule sorte de caractères (des chiffres).' },
  { t: 'Bonjour', cat: 'ko', why: 'Seulement des lettres : il faut 3 sortes parmi majuscules, minuscules, chiffres, symboles.' },
  { t: `${k[0].toUpperCase()}${k.slice(1)}2026!`, cat: 'ko', why: 'Il contient le nom du compte : Windows refuse.' },
  { t: 'Ab1!', cat: 'ko', why: 'Trop court : 7 caractères minimum.' },
];
const creer = mission({
  id: 'windows-z1-creer', island: 'windows', zone: 1, n: 2, minutes: 11,
  title: 'Créer un compte local',
  words: ['comptelocal', 'lusrmgr'],
  variant,
  ticket: (v) => ({ from: 'Nadia Morel (Accueil)', service: 'Accueil', host: v.host, category: 'Windows › Comptes locaux', subject: 'Un compte pour la salle', message: `Bonjour, le PC ${v.host} va servir dans la salle « ${v.kiosk} ». Les visiteurs n’ont pas de compte du domaine. Pouvez-vous créer un compte LOCAL « ${v.kiosk} » sur ce PC, simple utilisateur, avec un bon mot de passe ? Merci !`, short: `Créer le compte local « ${v.kiosk} » (pas administrateur).`, solved: `Le compte local ${v.kiosk} existe, simple utilisateur.` }),
  intro: () => '🧭 Un compte local se crée sur le PC lui-même. Windows refuse les mots de passe trop faibles : à toi d’en choisir un bon.',
  schema: (v, st) => pcSchema(v, st, `pas de compte ${v.kiosk}`),
  kid: () => 'Un compte local permet d’utiliser un PC sans compte du domaine, par exemple sur une borne d’accueil. On le laisse simple utilisateur, pas administrateur. Ainsi, une personne de passage ne peut rien installer ni casser dans les réglages.',
  compare: () => [
    ['🔑', 'Nouvel utilisateur', 'Dans lusrmgr.msc › Utilisateurs › clic droit.'],
    ['🔒', 'Un bon mot de passe', '7 caractères ou plus, 3 sortes (majuscules, minuscules, chiffres, symboles), et pas le nom du compte.'],
    ['👤', 'Groupe Utilisateurs', 'Le groupe normal : on travaille, mais on ne change pas les réglages du PC.'],
  ],
  paths: () => [LUP, { goal: 'Créer le compte', clic: ['Utilisateurs (touche deux fois)', 'Nouvel utilisateur…'], raccourci: ['invite de commandes', `net user NOM MotDePasse /add`] }],
  notes: () => ['Un nouveau compte local va tout seul dans le groupe « Utilisateurs ». On ne l’ajoute PAS aux Administrateurs.'],
  start: () => 'Aller sur le PC →',
  where,
  sim(v, S) {
    const { el } = domainPC(v, S, { local: locals(v), show: ['cmd', 'net'] });
    const ex = exercises(S, [{ id: 'pwd', kind: 'sort', title: '🔒 Windows accepte ou refuse ?', intro: `Pour le compte « ${v.kiosk} ».`, cats: [{ id: 'ok', label: '✅ Accepté' }, { id: 'ko', label: '⛔ Refusé' }], items: shuffle(PWDS(v.kiosk)) }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (lusrCoach(e, v, st, S)) return;
    if (e.type === 'lu-node' && e.id === 'users') S.coach('Touche encore « Utilisateurs » dans l’arbre : son menu propose « Nouvel utilisateur… ».');
    if (e.type === 'lu-new-open') S.coach(`Nom d’utilisateur : ${v.kiosk}. Un mot de passe solide, deux fois. Décoche « doit changer le mot de passe » : les visiteurs ne le connaîtront pas.`);
    if (e.type === 'lu-pwd-weak') S.coach('Windows refuse : 7 caractères minimum, 3 sortes de caractères, et pas le nom du compte.');
    if (e.type === 'lu-user-created' && low(e.user.name) === low(v.kiosk)) { st.ok = true; S.coach('Créé ! Vérifie qu’il n’est pas administrateur : net user ' + v.kiosk + ' (ou ses propriétés › Membre de).'); }
    if (e.type === 'lu-user-created' && low(e.user.name) !== low(v.kiosk)) S.coach(`Ce compte s’appelle « ${e.user.name} » : le ticket demande « ${v.kiosk} ».`);
  },
  objectives: [
    openObj('compmgmt', 'les utilisateurs et groupes locaux', LUP),
    { text: (v) => `Crée le compte local « ${v.kiosk} » avec un mot de passe accepté.`, solution: (v) => `Utilisateurs › Nouvel utilisateur… › ${v.kiosk} (ou net user ${v.kiosk} Soleil-2026 /add)`, hints: ['Touche deux fois le dossier « Utilisateurs » pour voir son menu.', 'Un mot de passe comme Soleil-2026 : majuscule, minuscules, chiffres, symbole.'], done: (e, v) => e.type === 'lu-user-created' && low(e.user.name) === low(v.kiosk) },
    { text: (v) => `Vérifie que « ${v.kiosk} » est simple utilisateur.`, solution: (v) => `net user ${v.kiosk} → « Appartient aux groupes locaux : *Utilisateurs » (ou Propriétés › Membre de)`, hints: ['Propriétés du compte › onglet « Membre de ».', (v) => `Ou en commande : net user ${v.kiosk}`], done: (e, v, st) => !!st.ok && ((e.type === 'net-user' && low(e.name) === low(v.kiosk)) || (e.type === 'lu-tab' && e.tab === 'Membre de' && low(e.name) === low(v.kiosk)) || (e.type === 'lu-props' && low(e.name) === low(v.kiosk))) },
    exObj('pwd', 'Range les mots de passe : acceptés ou refusés ?', '7 caractères, 3 sortes, pas le nom du compte.'),
  ],
  quizzes: [{ after: 1, q: (v) => `Le compte « ${v.kiosk} » marchera-t-il sur un autre PC ?`, options: () => [{ t: 'Non : un compte local n’existe que sur ce PC', ok: true, f: 'Oui. Pour un compte qui marche partout, il faut un compte du domaine (zone 3).' }, { t: 'Oui, sur tous les PC du domaine', f: 'Ça, c’est un compte du domaine.' }, { t: 'Oui, si on redémarre', f: 'Non, redémarrer n’y change rien.' }] }],
  lesson: () => ['Utilisateurs › Nouvel utilisateur… ou net user NOM MotDePasse /add.', 'Mot de passe : 7 caractères, 3 sortes, pas le nom du compte.', 'Un compte local va dans « Utilisateurs », pas dans « Administrateurs ».'],
  flemme: () => 'net user NOM MotDePasse /add : un compte local simple utilisateur.',
});

// ========== 3. Qui est administrateur du PC ? ==========
const admin = mission({
  id: 'windows-z1-admin', island: 'windows', zone: 1, n: 3, minutes: 12,
  title: 'Un administrateur de trop',
  words: ['adminlocal', 'lusrmgr', 'comptelocal'],
  variant,
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Windows › Sécurité', subject: `${v.intr.first} est administrateur de ${v.host}`, message: `Le stagiaire ${v.intr.first} ${v.intr.last} installe des logiciels non autorisés sur ${v.host} : quelqu’un l’a mis administrateur du PC « pour dépanner ». Retire-le des Administrateurs du PC. Attention : on garde admin.local et les Admins du domaine, sinon le support ne pourra plus rien faire !`, short: `Retirer ${v.intrName} des Administrateurs du PC, sans toucher au reste.`, solved: `${v.intr.first} n’est plus administrateur du PC.` }),
  intro: () => '🧭 Être administrateur d’un PC, c’est pouvoir tout y faire. On ne donne ce pouvoir qu’au support.',
  schema: (v, st) => pcSchema(v, st, `${v.intr.login} est admin`),
  kid: () => 'Un compte administrateur peut installer des logiciels et désactiver l’antivirus. Un virus lancé par cette personne aurait les mêmes pouvoirs. On retire donc ce droit dès qu’il ne sert plus, mais on garde les comptes du support.',
  compare: () => [
    ['👑', 'Administrateurs', 'Groupe local du PC. Ses membres peuvent installer, supprimer et tout régler.'],
    ['👤', 'Utilisateurs', 'Les droits normaux : travailler, sans changer le système.'],
    ['🛡️', 'admin.local et Admins du domaine', 'Les comptes du support. Si on les retire, plus personne ne peut dépanner le PC.'],
  ],
  paths: () => [LUP, { goal: 'Retirer du groupe', clic: ['Groupes', 'Administrateurs (deux touches) › Propriétés', 'choisir le compte', 'Supprimer', 'OK'], raccourci: ['invite de commandes', `net localgroup administrateurs ENTREPRISE\\nom /delete`] }],
  notes: () => ['Retirer quelqu’un d’un groupe ne supprime pas son compte : il garde sa session et ses fichiers.'],
  start: () => 'Aller sur le PC →',
  where,
  sim(v, S) { return domainPC(v, S, { local: locals(v, { intruder: true }), show: ['cmd', 'net'] }).el; },
  react(e, v, st, S) {
    if (lusrCoach(e, v, st, S)) return;
    if (e.type === 'lu-gprops' && isAdmins(e.name)) S.coach(`Choisis ${v.intrName} dans la liste, « Supprimer », puis OK.`);
    if (e.type === 'net-localgroup' && isAdmins(e.name)) S.coach(`Pour le retirer : net localgroup administrateurs ${v.intrName} /delete`);
    if (e.type === 'lu-group-saved' && isAdmins(e.group.name)) {
      const m = e.group.members.map(low);
      if (!m.some((x) => x.includes('admins du domaine')) || !m.includes('admin.local')) S.coach('Aïe ! Tu as retiré un compte du support. Remets-le : Ajouter… (ENTREPRISE\\Admins du domaine ou admin.local).');
      else if (!m.includes(low(v.intrName))) { st.ok = true; S.coach('Parfait : le stagiaire n’est plus administrateur, et le support garde ses clés.'); }
    }
  },
  objectives: [
    openObj('compmgmt', 'les utilisateurs et groupes locaux', LUP),
    { text: 'Regarde qui est dans le groupe « Administrateurs ».', solution: 'Groupes › Administrateurs › Propriétés (ou net localgroup administrateurs)', hints: ['Dans l’arbre : Groupes.', 'Touche deux fois « Administrateurs ».'], done: (e) => (e.type === 'lu-gprops' || e.type === 'net-localgroup') && isAdmins(e.name) },
    { text: (v) => `Retire ${v.intrName} des Administrateurs (et seulement lui).`, solution: (v) => `Propriétés d’Administrateurs › ${v.intrName} › Supprimer › OK (ou net localgroup administrateurs ${v.intrName} /delete)`, hints: ['Choisis la ligne du stagiaire, puis « Supprimer », puis OK.', 'admin.local et ENTREPRISE\\Admins du domaine doivent rester.'],
      done: (e, v) => { if (e.type !== 'lu-group-saved' || !isAdmins(e.group.name)) return false; const m = e.group.members.map(low); return !m.includes(low(v.intrName)) && m.includes('admin.local') && m.some((x) => x.includes('admins du domaine')); } },
  ],
  quizzes: [{ after: 2, q: (v) => `Le compte de ${v.intr.first} existe-t-il encore ?`, options: () => [{ t: 'Oui : on l’a juste retiré du groupe', ok: true, f: 'Oui : il se connecte toujours, en simple utilisateur.' }, { t: 'Non, il est supprimé', f: 'Retirer d’un groupe ne supprime rien.' }, { t: 'Il est bloqué', f: 'Non, il marche normalement.' }] }],
  lesson: () => ['Administrateurs du PC = le pouvoir de tout changer sur ce PC.', 'On retire du groupe : Propriétés › Supprimer, ou net localgroup administrateurs NOM /delete.', 'On garde toujours admin.local et Admins du domaine.'],
  flemme: () => 'net localgroup administrateurs DOMAINE\\nom /delete',
});

// ========== 4. Désactivé, mot de passe à changer ==========
const etat = mission({
  id: 'windows-z1-etat', island: 'windows', zone: 1, n: 4, minutes: 12,
  title: 'Le copieur ne scanne plus',
  words: ['comptelocal', 'lusrmgr'],
  variant,
  ticket: (v) => ({ from: `${v.user.first} ${v.user.last}`, service: v.svc.name, host: v.host, category: 'Windows › Comptes locaux', subject: 'Le scan vers le PC ne marche plus', message: `Bonjour, depuis ce matin le copieur n’arrive plus à déposer les scans sur ${v.host}. Il utilise le compte local « scan » du PC. Et au passage : le compte « ${v.old} » du dernier stagiaire est toujours actif, c’est normal ?`, short: `Remettre en marche le compte « scan » ; désactiver « ${v.old} ».`, solved: `scan marche à nouveau, ${v.old} est désactivé.` }),
  intro: () => '🧭 Un compte peut être désactivé, ou obligé de changer son mot de passe. Pour un appareil (le copieur), les deux bloquent tout !',
  schema: (v, st) => pcSchema(v, st, 'scan bloqué'),
  kid: () => 'Un copieur qui scanne vers un dossier se connecte avec un compte, comme une personne. Si ce compte est désactivé, ou s’il doit changer de mot de passe, la connexion est refusée et le scan n’arrive plus. Un appareil ne sait pas choisir un nouveau mot de passe.',
  compare: () => [
    ['🚫', 'Le compte est désactivé', 'Personne ne peut l’utiliser. Case « Le compte est désactivé » dans ses propriétés.'],
    ['🔁', 'Doit changer le mot de passe', 'À la prochaine connexion, il faut en choisir un nouveau. Un appareil ne sait pas le faire.'],
    ['📦', 'L’ancien stagiaire', 'Un compte qui ne sert plus : on le désactive (on le supprimera plus tard).'],
  ],
  paths: () => [LUP, { goal: 'Changer l’état d’un compte', clic: ['Utilisateurs', 'le compte (deux touches) › Propriétés', 'cocher / décocher', 'OK'], raccourci: ['invite de commandes', 'net user scan /active:yes', 'net user scan /logonpasswordchg:no', `net user NOM /active:no`] }],
  notes: () => ['On DÉSACTIVE d’abord un compte qui ne sert plus : si quelqu’un en avait besoin, on le réactive en 2 secondes. Supprimer, c’est définitif.'],
  start: () => 'Aller sur le PC →',
  where,
  sim(v, S) {
    const D = domainPC(v, S, { local: locals(v, { scanOff: true, scanMust: true, oldOn: true }), show: ['cmd', 'net'] });
    S.pc = D.pc;
    return D.el;
  },
  react(e, v, st, S) {
    if (lusrCoach(e, v, st, S)) return;
    if (e.type === 'lu-props' && low(e.name) === 'scan') S.coach('Regarde les cases : « Le compte est désactivé » et « doit changer le mot de passe ». Le copieur a besoin des deux décochées.');
    if (e.type === 'net-user' && low(e.name) === 'scan') S.coach('« Compte : actif Non ». Pour le rallumer : net user scan /active:yes ; et pour le mot de passe : net user scan /logonpasswordchg:no');
    if (e.type === 'lu-user-saved') {
      const u = e.user;
      if (low(u.name) === 'scan') S.coach(u.disabled ? 'Le compte scan est toujours désactivé.' : u.mustChange ? 'Actif ✓. Mais il doit encore changer son mot de passe : décoche cette case (ou /logonpasswordchg:no).' : 'scan est prêt ✓.');
      if (low(u.name) === low(v.old)) S.coach(u.disabled ? `${v.old} est désactivé ✓.` : `${v.old} est toujours actif.`);
    }
  },
  objectives: [
    openObj('compmgmt', 'les utilisateurs et groupes locaux', LUP),
    { text: 'Remets le compte « scan » en marche (actif, sans changement de mot de passe obligatoire).', solution: 'Propriétés de scan › décocher « désactivé » et « doit changer le mot de passe » (ou net user scan /active:yes puis /logonpasswordchg:no)', hints: ['Ouvre les propriétés du compte « scan » : deux cases bloquent le copieur.', 'net user scan /active:yes · net user scan /logonpasswordchg:no'], done: (e, v, st, S) => e.type === 'lu-user-saved' && low(e.user.name) === 'scan' && !e.user.disabled && !e.user.mustChange },
    { text: (v) => `Désactive le compte « ${v.old} » (sans le supprimer).`, solution: (v) => `Propriétés de ${v.old} › cocher « Le compte est désactivé » (ou net user ${v.old} /active:no)`, hints: ['Désactiver, ce n’est pas supprimer : c’est une case à cocher.', (v) => `net user ${v.old} /active:no`], done: (e, v) => e.type === 'lu-user-saved' && low(e.user.name) === low(v.old) && e.user.disabled },
  ],
  quizzes: [{ after: 1, q: () => 'Pourquoi « doit changer le mot de passe » bloque-t-il le copieur ?', options: () => [{ t: 'Le copieur ne sait pas choisir un nouveau mot de passe', ok: true, f: 'Oui : pour un appareil, on décoche cette case (et souvent « n’expire jamais », zone 4).' }, { t: 'Le copieur est en panne', f: 'Non : c’est le compte qui bloque.' }, { t: 'Il faut redémarrer le copieur', f: 'Non, le problème est sur le PC.' }] }],
  lesson: () => ['Un compte désactivé ne peut plus se connecter : /active:yes ou décocher la case.', '« Doit changer le mot de passe » : parfait pour une personne, bloquant pour un appareil.', 'Un compte qui ne sert plus : d’abord désactiver.'],
  flemme: () => 'net user NOM /active:yes|no · net user NOM /logonpasswordchg:no',
});

// ========== 5. L'ouverture de session automatique (netplwiz) ==========
const NPWP = PATHS.netplwiz;
const autolog = mission({
  id: 'windows-z1-netplwiz', island: 'windows', zone: 1, n: 5, minutes: 10,
  title: 'Le PC qui s’ouvre tout seul',
  words: ['netplwiz', 'adminlocal'],
  variant,
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Windows › Sécurité', subject: `${v.host} s’ouvre sans mot de passe !`, message: `Quand on allume ${v.host}, la session admin.local s’ouvre toute seule, sans mot de passe. N’importe qui peut s’asseoir et tout faire ! Coupe l’ouverture de session automatique.`, short: 'Couper l’ouverture de session automatique (netplwiz).', solved: 'Le PC demande à nouveau un nom et un mot de passe.' }),
  intro: () => '🧭 netplwiz permet d’ouvrir une session toute seule au démarrage. Pratique pour un écran d’affichage… dangereux sur un PC de bureau.',
  schema: (v, st) => pcSchema(v, st, 'session automatique'),
  kid: () => 'Windows peut ouvrir une session tout seul au démarrage, sans demander de mot de passe. C’est dangereux : toute personne qui allume le PC a accès aux dossiers, et ici avec un compte administrateur. On rétablit la demande de mot de passe.',
  compare: () => [
    ['▶️', 'Session automatique', 'Le PC démarre et arrive directement sur le Bureau.'],
    ['☑️', 'La case de netplwiz', '« Les utilisateurs doivent entrer un nom d’utilisateur et un mot de passe » : cochée = le mot de passe est demandé.'],
  ],
  paths: () => [NPWP],
  notes: () => ['Le mot de passe de la session automatique est gardé sur le PC : encore une raison de la couper.'],
  start: () => 'Aller sur le PC →',
  where,
  sim(v, S) { return domainPC(v, S, { local: locals(v), autoLogon: 'admin.local', user: 'admin.local', show: ['cmd', 'net'] }).el; },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { netplwiz: '« Comptes d’utilisateurs »' })) return;
    if (e.type === 'app-open' && e.id === 'control' && v.route === 'clic') S.coach('Touche « Comptes d’utilisateurs », puis « Modifier le type de compte ».');
    if (e.type === 'netplwiz-open') S.coach('La case du haut est décochée : la porte s’ouvre toute seule. Coche-la, puis OK.');
    if (e.type === 'netplwiz-save') { if (!e.auto) { st.ok = true; S.coach('La porte est fermée : au prochain démarrage, Windows demandera le mot de passe.'); } else S.coach('La session automatique est toujours active : coche la case du haut.'); }
  },
  objectives: [
    openObj('netplwiz', '« Comptes d’utilisateurs » (netplwiz)', NPWP),
    { text: 'Oblige à taper un nom et un mot de passe, puis OK.', solution: 'Cocher « Les utilisateurs doivent entrer un nom d’utilisateur et un mot de passe » › OK', hints: ['C’est la case tout en haut.', 'Coche-la, puis OK.'], done: (e) => e.type === 'netplwiz-save' && !e.auto },
  ],
  quizzes: [{ after: 1, q: () => 'Quand une session automatique est-elle acceptable ?', options: () => [{ t: 'Pour un écran d’affichage, avec un compte sans aucun droit', ok: true, f: 'Oui : et jamais avec un compte administrateur.' }, { t: 'Pour le PC du directeur, c’est plus rapide', f: 'Non ! N’importe qui pourrait l’utiliser.' }, { t: 'Toujours, c’est pratique', f: 'Pratique… pour les voleurs aussi.' }] }],
  lesson: () => ['netplwiz (ou control userpasswords2) : « Comptes d’utilisateurs ».', 'La case du haut cochée = il faut un mot de passe.', 'Jamais de session automatique avec un compte administrateur.'],
  flemme: () => 'netplwiz › cocher la case du haut › OK.',
});

// ========== 6. 👑 Boss : le PC de l'accueil ==========
const boss = mission({
  id: 'windows-z1-boss', island: 'windows', zone: 1, n: 9, boss: true, minutes: 15,
  title: 'Le PC de l’accueil',
  words: ['comptelocal', 'adminlocal', 'netplwiz', 'lusrmgr'],
  variant: () => { const v = variant(); return { ...v, host: `PC-ACCUEIL-0${1 + Math.floor(Math.random() * 3)}`, svc: { code: 'ACCUEIL', name: 'Accueil' } }; },
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Windows › Sécurité', subject: `Audit du PC ${v.host}`, message: `L’audit de sécurité a trouvé 4 problèmes sur ${v.host} :\n1. La session admin.local s’ouvre toute seule au démarrage.\n2. ${v.intrName} est administrateur du PC.\n3. Le compte « ${v.old} » est toujours actif.\n4. Le compte « scan » du copieur ne marche plus (désactivé, et doit changer son mot de passe).\nCorrige les 4, dans l’ordre que tu veux.`, short: 'Corriger les 4 problèmes de l’audit.', solved: 'Le PC de l’accueil est propre.' }),
  intro: () => '👑 Le boss des comptes locaux : quatre problèmes sur le même PC. À toi de choisir les outils.',
  schema: (v, st) => pcSchema(v, st, '4 problèmes'),
  kid: () => 'Un PC ouvert au public se contrôle sur quatre points : la session automatique, les administrateurs, les comptes qui ne servent plus, et les comptes utilisés par un appareil. Chacun peut laisser entrer quelqu’un, ou bloquer un service.',
  compare: () => [
    ['▶️', 'netplwiz', 'La session automatique : elle doit être coupée.'],
    ['👑', 'Administrateurs', 'On retire ceux qui n’ont pas à y être.'],
    ['👤', 'Propriétés d’un compte', 'Actif ou non, mot de passe à changer ou non.'],
  ],
  paths: () => [LUP, NPWP, PATHS.cmd],
  notes: () => ['Tout peut se faire en commande : net user, net localgroup… sauf la session automatique (netplwiz).'],
  start: () => 'Aller sur le PC →',
  where,
  sim(v, S) { return domainPC(v, S, { local: locals(v, { scanOff: true, scanMust: true, oldOn: true, intruder: true }), autoLogon: 'admin.local', show: ['cmd', 'net'] }).el; },
  react(e, v, st, S) {
    if (e.type === 'netplwiz-save' && !e.auto) S.coach('1 ✓ La session automatique est coupée.');
    if (e.type === 'lu-group-saved' && isAdmins(e.group.name)) { const m = e.group.members.map(low); if (!m.includes('admin.local') || !m.some((x) => x.includes('admins du domaine'))) S.coach('Attention : admin.local et ENTREPRISE\\Admins du domaine doivent rester administrateurs !'); }
  },
  objectives: [
    { text: '1. Coupe l’ouverture de session automatique.', solution: 'netplwiz › cocher la case du haut › OK', hints: ['⊞ + R netplwiz (ou Panneau de configuration › Comptes d’utilisateurs › Modifier le type de compte).', 'Coche « Les utilisateurs doivent entrer un nom… », puis OK.'], done: (e) => e.type === 'netplwiz-save' && !e.auto },
    { text: (v) => `2. Retire ${v.intrName} des Administrateurs (et seulement lui).`, solution: (v) => `net localgroup administrateurs ${v.intrName} /delete`, hints: ['Groupes › Administrateurs › Propriétés.', 'Choisis le stagiaire › Supprimer › OK.'], done: (e, v) => { if (e.type !== 'lu-group-saved' || !isAdmins(e.group.name)) return false; const m = e.group.members.map(low); return !m.includes(low(v.intrName)) && m.includes('admin.local') && m.some((x) => x.includes('admins du domaine')); } },
    { text: (v) => `3. Désactive « ${v.old} ».`, solution: (v) => `net user ${v.old} /active:no`, hints: ['Propriétés du compte › « Le compte est désactivé ».'], done: (e, v) => e.type === 'lu-user-saved' && low(e.user.name) === low(v.old) && e.user.disabled },
    { text: '4. Remets « scan » en marche (actif, sans changement de mot de passe).', solution: 'net user scan /active:yes · net user scan /logonpasswordchg:no', hints: ['Deux cases bloquent le copieur.'], done: (e) => e.type === 'lu-user-saved' && low(e.user.name) === 'scan' && !e.user.disabled && !e.user.mustChange },
  ],
  quizzes: [{ after: 4, q: () => 'Pourquoi désactiver plutôt que supprimer l’ancien compte ?', options: () => [{ t: 'On peut le réactiver si on s’est trompé ; supprimer est définitif', ok: true, f: 'Oui : on supprime plus tard, quand on est sûr.' }, { t: 'Supprimer est interdit', f: 'Non, c’est permis, mais définitif.' }, { t: 'Ça va plus vite', f: 'Les deux sont rapides.' }] }],
  lesson: () => ['netplwiz : la session automatique.', 'Administrateurs : seulement le support.', 'Désactiver les vieux comptes ; pour un appareil, pas de changement de mot de passe obligatoire.'],
  flemme: () => 'netplwiz, net localgroup administrateurs … /delete, net user … /active:no|yes.',
});

export const WINDOWS_Z1 = [liste, creer, admin, etat, autolog, boss];
