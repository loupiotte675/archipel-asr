// Île Linux · Zone 3 · Utilisateurs et groupes : créer un compte (adduser, passwd), l'ajouter à un groupe (usermod -aG),
// donner sudo, verrouiller un compte, supprimer un compte, et le boss « les arrivées et les départs ».
import { pick, rint, flow, exObj, lmission, lxWorld, lxSim, connect, run, act, state, used, tk, paths, addD, addF, somePeople } from './lx-common.js';

const CAT = 'Utilisateurs et groupes';
const DEPS = ['compta', 'rh', 'commercial', 'logistique'];
const PW = 'Bienvenue-2027';
const addUser = (X, login, groups = [], o = {}) => { X.users[login] = { uid: 1001 + Object.keys(X.users).length, groups: [login], home: `/home/${login}`, shell: '/bin/bash', locked: false, pw: true, ...o }; X.groups[login] = []; for (const g of groups) (X.groups[g] = X.groups[g] || []).push(login); addD(X, `/home/${login}`, { owner: login, group: login, mode: 0o750 }); addF(X, `/home/${login}/.bashrc`, '# bashrc\n', { owner: login, group: login }); };
const inG = (X, u, g) => (X.groups[g] || []).includes(u) || (X.users[u]?.groups || []).includes(g);
const setupDeps = (X) => { for (const d of DEPS) X.groups[d] = X.groups[d] || []; };

// ========== 1. Créer un compte ==========
const add = lmission({
  id: 'lx-z3-creer', zone: 3, n: 1, minutes: 11,
  title: 'Une nouvelle clé',
  words: ['adduser', 'passwdlx'],
  variant: () => { const [p] = somePeople(1); return { p }; },
  ticket: (v) => tk(v, CAT, 'Nouveau compte sur le serveur', `${v.p.full} arrive dans l’équipe et doit pouvoir se connecter à srv-lnx01. Crée son compte (login : ${v.p.login}) et donne-lui le mot de passe provisoire ${PW}.`, 'adduser puis passwd.', 'Le compte est prêt.'),
  intro: () => '🧭 sudo adduser login = créer un compte (avec son dossier /home/login). Sous Debian, adduser pose des questions ; ici, il crée le compte tout de suite. Puis sudo passwd login = lui donner un mot de passe (à taper deux fois, rien ne s’affiche). Les comptes sont listés dans le fichier /etc/passwd. Le login : en minuscules, sans espace ni accent.',
  schema: () => flow([['➕', 'sudo adduser', 'le compte'], ['🔑', 'sudo passwd', 'le mot de passe'], ['🏠', '/home/login', 'son dossier']], -1),
  kid: () => 'adduser crée un compte et son dossier personnel dans /home. Il demande le mot de passe et le nom. passwd change un mot de passe plus tard. Sur Debian, useradd existe aussi, mais il ne crée pas le dossier personnel par défaut.',
  compare: () => [
    ['👤', 'adduser', 'Créer un compte, avec des questions simples.'],
    ['🔑', 'passwd', 'Changer le mot de passe d’un compte.'],
    ['📁', '/home', 'Les dossiers personnels.'],
  ],
  paths: (v) => paths([`sudo adduser ${v.p.login}`, `sudo passwd ${v.p.login}`, `${PW} (deux fois)`, `getent passwd ${v.p.login}`]),
  notes: () => ['useradd existe aussi, mais il ne crée pas le dossier /home sans -m : sous Debian, préfère adduser.', 'Un mot de passe provisoire se change à la première connexion : sudo passwd -e login l’oblige.'],
  sim(v, S) { return lxSim(S, lxWorld(v), [{ id: 'q', kind: 'choose', title: '🧑 Le login', questions: [{ q: 'Quel login est valable sous Linux ?', options: [{ t: v.p.login, ok: true }, { t: `${v.p.first} ${v.p.last}`, f: 'Pas d’espace, pas de majuscule.' }, { t: `${v.p.first}.${v.p.last}!`, f: 'Pas de majuscule ni de signe spécial.' }] }] }]); },
  objectives: [connect(), exObj('q', 'Choisis le login.', (v) => v.p.login), act('Crée le compte.', (v) => `sudo adduser ${v.p.login}`, 'lx-user', (e, v) => e.action === 'add' && e.name === v.p.login), act('Donne-lui le mot de passe provisoire.', (v) => `sudo passwd ${v.p.login}`, 'lx-user', (e, v) => e.action === 'passwd' && e.name === v.p.login, 'Le mot de passe est dans le ticket. Il faut le taper deux fois.')],
  lesson: () => ['sudo adduser login.', 'sudo passwd login (2 fois).', 'Minuscules, sans espace.'],
  flemme: () => 'sudo adduser login',
});

// ========== 2. Les groupes ==========
const grp = lmission({
  id: 'lx-z3-groupe', zone: 3, n: 2, minutes: 11,
  title: 'Rejoindre l’équipe',
  words: ['usermod', 'groupelx'],
  variant: () => { const [p] = somePeople(1); const d = pick(DEPS); return { p, dep: d, old: pick(DEPS.filter((x) => x !== d)) }; },
  ticket: (v) => tk(v, CAT, 'Accès au dossier de l’équipe', `${v.p.full} (${v.p.login}) travaille maintenant AUSSI pour l’équipe ${v.dep} : ajoute-le au groupe ${v.dep}. Attention, il doit GARDER son groupe actuel (${v.old}).`, 'usermod -aG.', 'Il a les deux équipes.'),
  intro: () => '🧭 Un groupe rassemble des comptes pour leur donner les mêmes droits (le dossier de l’équipe). groups login = ses groupes. sudo usermod -aG groupe login = l’AJOUTER à un groupe. ⚠️ Le -a (append = ajouter) est indispensable : sans lui, usermod -G REMPLACE tous ses groupes par celui-là. Le changement compte à sa prochaine connexion.',
  schema: () => flow([['👤', 'groups login', 'avant'], ['➕', 'usermod -aG', 'ajouter'], ['👥', 'groups login', 'après']], -1),
  kid: () => 'Un groupe donne les mêmes droits à plusieurs comptes. usermod -aG ajoute une personne à un groupe sans la retirer des autres. Si on oublie le a, elle perd tous ses autres groupes, y compris sudo. La personne doit se reconnecter pour que ce soit actif.',
  compare: () => [
    ['➕', '-aG', 'Ajouter à un groupe, en gardant les autres.'],
    ['⚠️', '-G seul', 'Remplace toute la liste des groupes.'],
  ],
  paths: (v) => paths([`groups ${v.p.login}`, `sudo usermod -aG ${v.dep} ${v.p.login}`, `groups ${v.p.login}`]),
  notes: () => ['Autre façon : sudo gpasswd -a login groupe (ajoute aussi sans rien retirer).'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { setupDeps(X); addUser(X, v.p.login, [v.old, 'users']); } }), [{ id: 'q', kind: 'choose', title: '⚠️ Le -a', questions: [{ q: 'Que fait « usermod -G compta sophie » (sans -a) ?', options: [{ t: 'Sophie n’est plus QUE dans compta', ok: true }, { t: 'Sophie est ajoutée à compta en plus', f: 'Ça, c’est avec -aG. Sans -a, ça remplace.' }] }] }]); },
  objectives: [connect(), run('Regarde ses groupes actuels.', (v) => `groups ${v.p.login}`, (e, v) => used(e, 'groups') || (used(e, 'id') && e.line.includes(v.p.login))), state('Ajoute-le au groupe (en gardant l’ancien).', (v) => `sudo usermod -aG ${v.dep} ${v.p.login}`, (X, v) => inG(X, v.p.login, v.dep) && inG(X, v.p.login, v.old), 'Avec -aG, pas -G seul. S’il a perdu son ancien groupe, rajoute-le aussi.'), exObj('q', 'Réponds.', 'Il ne reste que compta.')],
  lesson: () => ['groups login.', 'usermod -aG groupe login.', 'Sans -a = remplace.'],
  flemme: () => 'sudo usermod -aG groupe login',
});

// ========== 3. Donner sudo ==========
const sudoer = lmission({
  id: 'lx-z3-sudo', zone: 3, n: 3, minutes: 10,
  title: 'Prêter le badge',
  words: ['sudo', 'usermod'],
  variant: () => { const [p, q] = somePeople(2); return { p, q, keep: rint(0, 1) === 1 }; },
  ticket: (v) => tk(v, CAT, 'Droits d’admin pour un technicien', `${v.p.full} (${v.p.login}) rejoint l’équipe technique : il doit pouvoir utiliser sudo sur srv-lnx01. Vérifie aussi si ${v.q.full} (${v.q.login}) a encore ce droit (il a quitté l’équipe) et dis-le-moi.`, 'Groupe sudo.', 'Les droits sont à jour.'),
  intro: () => '🧭 Sous Debian, pouvoir faire sudo = être membre du groupe « sudo ». sudo usermod -aG sudo login pour le donner. id login (ou groups login) montre ses groupes. Pour retirer : sudo gpasswd -d login sudo. On donne sudo au MINIMUM de personnes (le moindre privilège).',
  schema: () => flow([['👤', 'login', 'compte normal'], ['🪪', 'groupe sudo', 'usermod -aG'], ['👑', 'peut faire sudo', '']], -1),
  kid: () => 'Sur Debian, les membres du groupe « sudo » peuvent lancer des commandes en administrateur. On y met le moins de personnes possible. Une personne absente du groupe voit « is not in the sudoers file ».',
  compare: () => [
    ['👥', 'groupe sudo', 'Ses membres peuvent agir comme root.'],
    ['🔍', 'id login', 'Affiche les groupes d’un compte.'],
  ],
  paths: (v) => paths([`id ${v.q.login}`, `sudo usermod -aG sudo ${v.p.login}`, `id ${v.p.login}`]),
  notes: () => ['Sur d’autres distributions (Red Hat, Rocky), le groupe s’appelle « wheel ».', 'Ne jamais donner sudo à un compte partagé (« stagiaire », « accueil »).'],
  sim(v, S) { const keep = v.keep; return lxSim(S, lxWorld(v, { setup: (X) => { addUser(X, v.p.login, ['users']); addUser(X, v.q.login, keep ? ['sudo', 'users'] : ['users']); } }), [{ id: 'q', kind: 'choose', title: '🔍 Et lui ?', questions: [{ q: `${v.q.login} peut-il encore faire sudo ?`, options: [{ t: 'Oui, il est dans le groupe sudo', ok: keep, f: 'Relis la ligne de id : « sudo » apparaît-il dans « groupes= » ?' }, { t: 'Non', ok: !keep, f: 'Relis la ligne de id : « sudo » apparaît dans « groupes= ».' }] }] }]); },
  objectives: [connect(), run('Regarde les groupes de l’ancien technicien.', (v) => `id ${v.q.login}`, (e, v) => (used(e, 'id') || used(e, 'groups')) && e.line.includes(v.q.login)), exObj('q', 'Réponds.', 'Regarde « sudo » dans la liste.'), state('Donne sudo au nouveau.', (v) => `sudo usermod -aG sudo ${v.p.login}`, (X, v) => inG(X, v.p.login, 'sudo') && inG(X, v.p.login, 'users'))],
  lesson: () => ['sudo = groupe sudo.', 'id login pour vérifier.', 'Le moins de monde possible.'],
  flemme: () => 'sudo usermod -aG sudo login',
});

// ========== 4. Verrouiller ==========
const lock = lmission({
  id: 'lx-z3-verrou', zone: 3, n: 4, minutes: 10,
  title: 'Le départ',
  words: ['verroulx', 'passwdlx'],
  variant: () => { const [p] = somePeople(1); return { p }; },
  ticket: (v) => tk(v, CAT, 'Départ d’un salarié', `${v.p.full} (${v.p.login}) quitte l’entreprise ce soir. Son compte ne doit plus pouvoir se connecter, MAIS on garde ses fichiers pour son remplaçant. Verrouille le compte (ne le supprime pas).`, 'passwd -l.', 'Le compte est bloqué.'),
  intro: () => '🧭 Quand quelqu’un part : on VERROUILLE d’abord (on garde ses fichiers), on supprime plus tard. sudo passwd -l login (l comme lock) ou sudo usermod -L login. Pour déverrouiller : passwd -u. On vérifie avec sudo passwd -S login (L = verrouillé, P = mot de passe actif)… ou en essayant de se connecter avec ce compte !',
  schema: () => flow([['👋', 'Départ', 'ce soir'], ['🔒', 'passwd -l', 'verrouiller'], ['📁', 'Fichiers', 'gardés']], -1),
  kid: () => 'Quand une personne part, on verrouille d’abord son compte. Son mot de passe ne marche plus, mais ses fichiers restent. Attention : si elle a une clé SSH, elle peut encore entrer. Il faut aussi retirer cette clé ou faire expirer le compte.',
  compare: () => [
    ['🔒', 'passwd -l', 'Verrouille le mot de passe.'],
    ['🗑️', 'userdel', 'Supprime le compte. Plus tard, quand les fichiers sont récupérés.'],
  ],
  paths: (v) => paths([`sudo passwd -l ${v.p.login}`, `ssh ${v.p.login}@srv-lnx01 (doit échouer)`]),
  notes: () => ['Verrouiller le mot de passe ne bloque pas une clé SSH : dans la vraie vie, on retire aussi son fichier ~/.ssh/authorized_keys, ou on fait usermod -s /usr/sbin/nologin.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { addUser(X, v.p.login, ['users']); addF(X, `/home/${v.p.login}/dossiers-clients.ods`, 'ods', { owner: v.p.login, group: v.p.login }); } })); },
  objectives: [connect(), act('Verrouille le compte.', (v) => `sudo passwd -l ${v.p.login}`, 'lx-user', (e, v) => e.action === 'lock' && e.name === v.p.login), { text: 'Vérifie : essaie de te connecter avec son compte (ça doit être refusé).', solution: (v) => `Une nouvelle connexion au serveur avec le login ${v.p.login}.`, hints: [(v) => `exit pour quitter, puis reconnecte-toi au serveur mais avec le login ${v.p.login}.`, 'Le refus prouve que le verrou marche.'], done: (e, v) => e.type === 'lx-connect' && !e.ok && e.user === v.p.login }, state('Ses fichiers sont toujours là.', 'Ne supprime rien.', (X, v) => X.fs.has(`/home/${v.p.login}/dossiers-clients.ods`) && X.users[v.p.login]?.locked)],
  lesson: () => ['Verrouiller avant de supprimer.', 'passwd -l / -u.', 'Vérifier en essayant.'],
  flemme: () => 'sudo passwd -l login',
});

// ========== 5. Supprimer ==========
const del = lmission({
  id: 'lx-z3-supprimer', zone: 3, n: 5, minutes: 10,
  title: 'Vider le casier',
  words: ['userdel', 'adduser'],
  variant: () => ({ n: rint(1, 3) }),
  ticket: (v) => tk(v, CAT, 'Comptes de stagiaires', `Les stages sont finis. Sur srv-lnx01, supprime les comptes des stagiaires (ils commencent tous par « stagiaire ») AVEC leur dossier personnel. Ne touche à aucun autre compte. Combien y en avait-il ?`, 'Lister puis userdel -r.', 'Les comptes sont supprimés.'),
  intro: () => '🧭 Tous les comptes sont dans /etc/passwd (un compte par ligne : login:x:numéro:…:/home/login:/bin/bash). grep stagiaire /etc/passwd les trouve. sudo userdel -r login supprime le compte ET son dossier /home (-r) : définitif. Les comptes « système » (www-data, root…) ne se suppriment jamais.',
  schema: () => flow([['📋', 'grep stagiaire /etc/passwd', 'lister'], ['🗑️', 'userdel -r', 'compte + dossier'], ['✅', 'Vérifier', '']], -1),
  kid: () => 'userdel supprime un compte. Avec -r, il supprime aussi le dossier personnel, sans retour possible. On vérifie donc que les fichiers utiles ont été copiés. La liste des comptes est dans /etc/passwd.',
  compare: () => [
    ['📋', '/etc/passwd', 'Tous les comptes du système. Les mots de passe n’y sont pas.'],
    ['🗑️', 'userdel -r', 'Supprime le compte ET son dossier /home.'],
  ],
  paths: () => paths(['grep stagiaire /etc/passwd', 'sudo userdel -r stagiaire1', '…']),
  notes: () => ['Avant de supprimer un VRAI salarié, on sauvegarde son dossier (tar, zone 7).'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { for (let i = 1; i <= v.n; i++) addUser(X, `stagiaire${i}`, ['users']); addUser(X, 'sdurand', ['users', 'sudo']); } }), [{ id: 'q', kind: 'ask', title: '📋 Le compte', questions: [{ q: 'Nombre de comptes stagiaires supprimés :', a: [String(v.n)], ph: 'nombre', why: String(v.n) }] }]); },
  objectives: [connect(), run('Liste les comptes de stagiaires.', 'grep stagiaire /etc/passwd', (e) => used(e, 'grep') && /passwd/.test(e.line) && /stagiaire/.test(e.out || '')), state('Supprime-les avec leur dossier.', 'sudo userdel -r stagiaireN (pour chacun)', (X, v) => !Object.keys(X.users).some((u) => u.startsWith('stagiaire')) && ![...X.fs.keys()].some((k) => k.startsWith('/home/stagiaire')) && !!X.users.sdurand, 'N’oublie pas -r pour le dossier. Et ne supprime pas sdurand !'), exObj('q', 'Réponds.', (v) => String(v.n))],
  lesson: () => ['Comptes = /etc/passwd.', 'userdel -r = compte + dossier.', 'Jamais les comptes système.'],
  flemme: () => 'sudo userdel -r login',
});

// ========== 6. 👑 Les arrivées et les départs ==========
const boss = lmission({
  id: 'lx-z3-boss', zone: 3, n: 6, boss: true, minutes: 15,
  title: 'Les arrivées et les départs',
  words: ['adduser', 'usermod', 'verroulx'],
  variant: () => { const [p, q] = somePeople(2); return { p, q, dep: pick(DEPS) }; },
  ticket: (v) => tk(v, CAT, 'Lundi : mouvements de personnel', `1) ${v.p.full} arrive au service ${v.dep} : crée son compte (${v.p.login}), mot de passe provisoire ${PW}, et ajoute-le au groupe ${v.dep}. 2) ${v.q.full} (${v.q.login}) part : verrouille son compte, mais garde ses fichiers.`, 'adduser, passwd, usermod, passwd -l.', 'Les comptes sont à jour.'),
  intro: () => '👑 Tout ce que tu as vu : sudo adduser, sudo passwd (deux fois), sudo usermod -aG groupe login (avec le -a !), sudo passwd -l login pour verrouiller.',
  schema: () => flow([['➕', 'adduser', 'passwd'], ['👥', 'usermod -aG', 'le groupe'], ['🔒', 'passwd -l', 'le départ']], -1),
  kid: () => 'Une arrivée et un départ le même jour. Pour l’arrivée : créer le compte et l’ajouter aux bons groupes. Pour le départ : verrouiller sans supprimer. On vérifie avec id et passwd -S avant de fermer le ticket.',
  compare: () => [
    ['➕', 'adduser', 'Créer le compte.'],
    ['👥', '-aG', 'L’ajouter au groupe, sans perdre les autres.'],
    ['🔒', '-l', 'Verrouiller le compte de la personne partie.'],
  ],
  paths: (v) => paths([`sudo adduser ${v.p.login}`, `sudo passwd ${v.p.login}`, `sudo usermod -aG ${v.dep} ${v.p.login}`, `sudo passwd -l ${v.q.login}`]),
  notes: () => ['Dans la vraie vie, ces comptes viennent souvent de l’Active Directory (le serveur Linux rejoint le domaine) : on ne les crée pas un par un.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { setupDeps(X); addUser(X, v.q.login, ['users', v.dep]); addF(X, `/home/${v.q.login}/suivi.ods`, 'ods', { owner: v.q.login, group: v.q.login }); } })); },
  objectives: [connect(), act('Crée le compte du nouveau.', (v) => `sudo adduser ${v.p.login}`, 'lx-user', (e, v) => e.action === 'add' && e.name === v.p.login), act('Donne-lui son mot de passe provisoire.', (v) => `sudo passwd ${v.p.login}`, 'lx-user', (e, v) => e.action === 'passwd' && e.name === v.p.login), state('Ajoute-le à son groupe.', (v) => `sudo usermod -aG ${v.dep} ${v.p.login}`, (X, v) => inG(X, v.p.login, v.dep)), state('Verrouille le compte de celui qui part (fichiers gardés).', (v) => `sudo passwd -l ${v.q.login}`, (X, v) => X.users[v.q.login]?.locked && X.fs.has(`/home/${v.q.login}/suivi.ods`))],
  lesson: () => ['adduser + passwd.', 'usermod -aG.', 'passwd -l au départ.'],
  flemme: () => 'adduser, usermod -aG, passwd -l.',
});

export const LX_Z3 = [add, grp, sudoer, lock, del, boss];
