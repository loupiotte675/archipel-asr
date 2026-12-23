// Île Linux · Zone 0 · Les bases : se connecter (PuTTY / ssh), l'invite, se déplacer, lire un fichier, l'état du serveur,
// sudo, et le boss « le serveur inconnu ».
import { pick, rint, flow, exObj, lmission, lxWorld, lxSim, connect, run, ranCmd, used, tk, paths, addD, addF, SRV } from './lx-common.js';

const CAT = 'Les bases';

// ========== 1. Se connecter ==========
const ssh = lmission({
  id: 'lx-z0-ssh', zone: 0, n: 1, minutes: 9,
  title: 'Frapper à la porte du serveur',
  words: ['linux', 'ssh', 'putty'],
  variant: () => ({}),
  ticket: (v) => tk(v, CAT, 'Accès au serveur Linux', `On a un serveur Linux (Debian) : ${SRV}. Connecte-toi dessus avec le compte admin et vérifie que tu es bien sur le bon serveur (son nom) et avec le bon compte.`, 'Se connecter en SSH.', 'Tu es sur le serveur.'),
  intro: () => '🧭 Un serveur Linux n’a souvent PAS d’écran ni de souris : on le pilote à distance, en tapant des commandes. Le chemin s’appelle SSH (port 22, chiffré). Depuis Windows : le logiciel PuTTY (Host Name = le serveur, Open, « login as » = le compte), ou directement « ssh admin@srv-lnx01 » dans l’invite de commandes. La première fois, on accepte l’empreinte du serveur. Le mot de passe ne s’affiche pas quand on le tape. Une fois dedans : hostname (le nom du serveur) et whoami (qui je suis).',
  schema: () => flow([['💻', 'PC Windows', 'PuTTY ou ssh'], ['🔐', 'SSH port 22', 'chiffré'], ['🐧', 'srv-lnx01', 'Debian']], -1),
  kid: () => 'SSH est la façon normale d’administrer un serveur Linux à distance. On obtient une fenêtre où taper des commandes, et tout est chiffré. Il faut l’adresse du serveur, un compte et un mot de passe ou une clé. « Connection refused » veut dire que le service SSH ne répond pas sur ce serveur.',
  compare: () => [
    ['🔐', 'SSH', 'Connexion chiffrée, sur le port 22.'],
    ['🖥️', 'PuTTY', 'Un logiciel SSH pour Windows. Windows a aussi la commande ssh.'],
    ['🐧', 'Linux', 'Le système de beaucoup de serveurs. Il s’administre surtout en ligne de commande.'],
  ],
  paths: () => paths(['hostname', 'whoami']),
  notes: () => ['L’empreinte (fingerprint) est la carte d’identité du serveur. Si elle CHANGE un jour sans raison, on ne se connecte pas : quelqu’un se fait peut-être passer pour lui.'],
  sim(v, S) { return lxSim(S, lxWorld(v), [{ id: 'q', kind: 'choose', title: '🔐 SSH', questions: [{ q: 'Sur quel port écoute SSH ?', options: [{ t: '22', ok: true }, { t: '80', f: '80 = le web (HTTP).' }, { t: '3389', f: '3389 = le Bureau à distance de Windows (RDP).' }] }, { q: 'Tu tapes le mot de passe et rien ne s’affiche. Pourquoi ?', options: [{ t: 'C’est normal : Linux cache même les étoiles', ok: true }, { t: 'Le clavier est cassé', f: 'Non : c’est voulu, pour qu’on ne puisse pas compter les caractères.' }] }] }]); },
  objectives: [exObj('q', 'Réponds aux questions.', '22 · c’est normal'), connect(), ranCmd('Affiche le nom du serveur.', 'hostname', 'hostname'), ranCmd('Affiche ton compte.', 'whoami', 'whoami')],
  lesson: () => ['SSH = port 22, chiffré.', 'PuTTY ou ssh admin@serveur.', 'hostname, whoami.'],
  flemme: () => 'ssh compte@adresse',
});

// ========== 2. Se déplacer ==========
const DIRS = ['compta', 'rh', 'commercial', 'direction'];
const nav = lmission({
  id: 'lx-z0-nav', zone: 0, n: 2, minutes: 10,
  title: 'Le plan de l’immeuble',
  words: ['arborescence', 'chemin'],
  variant: () => ({ dir: pick(DIRS), n: rint(3, 6) }),
  ticket: (v) => tk(v, CAT, 'Combien de fichiers ?', `Dans le dossier /srv/partage/${v.dir} du serveur ${SRV}, combien y a-t-il de fichiers ? (on prépare une migration)`, 'Aller dans le dossier et lister.', 'On connaît le nombre de fichiers.'),
  intro: () => '🧭 Sous Linux, tout part d’un seul dossier racine : « / » (pas de C:). Les dossiers sont séparés par des « / » (pas des « \\ »). pwd = où suis-je ? cd /chemin = aller dans un dossier (cd .. = remonter, cd ~ ou cd seul = rentrer chez soi). ls = lister le contenu (ls -l = en détail).',
  schema: () => flow([['🌳', '/', 'la racine'], ['📁', '/srv/partage', 'cd'], ['📋', 'ls', 'le contenu']], -1),
  kid: () => 'Sous Linux, il n’y a pas de lecteur C:. Tout part d’un seul dossier, la racine, écrite /. pwd affiche le dossier où l’on est, cd change de dossier, ls montre le contenu. Attention, majuscules et minuscules comptent : Docs et docs sont deux dossiers différents.',
  compare: () => [
    ['📁', '/', 'La racine : le point de départ de tous les chemins.'],
    ['➡️', 'cd', 'cd /etc va dans ce dossier. cd .. remonte d’un niveau.'],
    ['👀', 'ls', 'Affiche le contenu. ls -l donne les détails.'],
  ],
  paths: (v) => paths(['pwd', `cd /srv/partage/${v.dir}`, 'ls']),
  notes: () => ['La touche Tab complète les noms : tape cd /srv/pa puis Tab. (Ici, tape le nom en entier.)', 'Linux fait la différence entre Compta et compta.'],
  sim(v, S) { const w = lxWorld(v, { setup: (X) => { for (const d of DIRS) { addD(X, `/srv/partage/${d}`, { owner: 'root', group: 'users', mode: 0o775 }); const n = d === v.dir ? v.n : rint(2, 7); for (let i = 1; i <= n; i++) addF(X, `/srv/partage/${d}/${d}-2026-${String(i).padStart(2, '0')}.pdf`, 'PDF', { group: 'users', size: rint(20, 900) * 1024 }); } } });
    return lxSim(S, w, [{ id: 'q', kind: 'ask', title: '📋 Le compte', questions: [{ q: `Nombre de fichiers dans /srv/partage/${v.dir} :`, a: [String(v.n)], ph: 'nombre', why: String(v.n) }] }]); },
  objectives: [connect(), ranCmd('Affiche le dossier où tu es.', 'pwd', 'pwd'), run('Va dans le dossier du ticket.', (v) => `cd /srv/partage/${v.dir}`, (e, v) => e.cwd === `/srv/partage/${v.dir}`, 'cd suivi du chemin complet, qui commence par /.'), run('Liste son contenu.', 'ls', (e, v) => used(e, 'ls') && (e.cwd === `/srv/partage/${v.dir}` || e.line.includes(v.dir))), exObj('q', 'Réponds.', (v) => String(v.n))],
  lesson: () => ['/ = la racine.', 'pwd, cd, ls.', 'cd .. remonte.'],
  flemme: () => 'pwd, cd, ls.',
});

// ========== 3. Lire un fichier ==========
const VERS = [['11', 'bullseye'], ['12', 'bookworm'], ['13', 'trixie']];
const cat = lmission({
  id: 'lx-z0-cat', zone: 0, n: 3, minutes: 9,
  title: 'La plaque sur la porte',
  words: ['distribution', 'cat'],
  variant: () => { const [ver, code] = pick(VERS); return { ver, code }; },
  ticket: (v) => tk(v, CAT, 'Quelle version de Debian ?', `Pour l’inventaire, quelle est la version de Debian de ${SRV} (le numéro) ?`, 'Lire /etc/os-release.', 'L’inventaire est à jour.'),
  intro: () => '🧭 Sous Linux, presque tout est rangé dans des fichiers texte. Les réglages sont dans /etc (comme le Panneau de configuration, mais en fichiers). cat fichier = afficher tout le fichier. Pour un long fichier : less fichier (q pour quitter), head (le début), tail (la fin). La version du système est dans /etc/os-release.',
  schema: () => flow([['📁', '/etc', 'les réglages'], ['📄', 'os-release', 'la version'], ['👀', 'cat', 'afficher']], -1),
  kid: () => 'Sous Linux, les réglages sont presque toujours dans des fichiers texte, rangés dans /etc. La commande cat affiche un fichier à l’écran. On lit ainsi la version du système avant d’installer quoi que ce soit. Si le fichier est protégé, on obtient « Permission denied ».',
  compare: () => [
    ['📁', '/etc', 'Le dossier des réglages du système.'],
    ['👀', 'cat', 'Affiche tout le fichier. Pour un long fichier : less.'],
    ['🐧', 'Distribution', 'Une version de Linux : Debian, Ubuntu, Red Hat…'],
  ],
  paths: () => paths(['cat /etc/os-release']),
  notes: () => ['Debian, Ubuntu, Red Hat… ce sont des « distributions » : le même cœur Linux, avec des outils et des réglages différents.', 'Les versions Debian ont un nom (bookworm = 12).'],
  sim(v, S) { const w = lxWorld(v, { x: { os: { id: 'debian', name: 'Debian GNU/Linux', ver: v.ver, code: v.code, kernel: v.ver === '11' ? '5.10.0-33-amd64' : v.ver === '12' ? '6.1.0-28-amd64' : '6.12.6-amd64' } } });
    return lxSim(S, w, [{ id: 'q', kind: 'ask', title: '🐧 La version', questions: [{ q: 'Version de Debian (le numéro) :', a: [v.ver], ph: 'numéro', why: `${v.ver} (${v.code})` }] }]); },
  objectives: [connect(), run('Affiche le fichier de version.', 'cat /etc/os-release', (e) => used(e, 'cat') && /os-release/.test(e.line), 'Le fichier est /etc/os-release.'), exObj('q', 'Réponds.', (v) => v.ver)],
  lesson: () => ['Réglages = fichiers dans /etc.', 'cat = afficher.', '/etc/os-release = la version.'],
  flemme: () => 'cat /etc/os-release',
});

// ========== 4. L'état du serveur ==========
const state = lmission({
  id: 'lx-z0-etat', zone: 0, n: 4, minutes: 10,
  title: 'Le bilan de santé',
  words: ['uptime', 'noyau'],
  variant: () => ({ days: rint(3, 90), users: rint(1, 3) }),
  ticket: (v) => tk(v, CAT, 'Il a redémarré ?', `Un collègue pense que ${SRV} a redémarré cette nuit. Depuis combien de JOURS tourne-t-il sans arrêt ? Et quelle est la version de son noyau (kernel) ?`, 'uptime et uname -r.', 'On sait s’il a redémarré.'),
  intro: () => '🧭 uptime = depuis combien de temps le serveur tourne (« up 12 days » = 12 jours sans redémarrer), combien de personnes sont connectées et la charge. uname -r = la version du noyau (le cœur de Linux, qui parle au matériel). uname -a = tout d’un coup.',
  schema: () => flow([['⏱️', 'uptime', 'depuis quand'], ['🧠', 'uname -r', 'le noyau'], ['✅', 'Bilan', '']], -1),
  kid: () => 'uptime dit depuis combien de temps le serveur tourne et s’il est chargé. uname -r donne la version du noyau, la partie centrale du système. Un serveur qui a redémarré cette nuit sans raison mérite une recherche dans les journaux.',
  compare: () => [
    ['⏱️', 'uptime', 'Durée depuis le démarrage + charge du processeur.'],
    ['⚙️', 'Noyau', 'La partie de Linux qui fait le lien entre les programmes et le matériel.'],
  ],
  paths: () => paths(['uptime', 'uname -r']),
  notes: () => ['load average = la charge sur 1, 5 et 15 minutes. Au-dessus du nombre de processeurs, le serveur rame.'],
  sim(v, S) { const w = lxWorld(v, { setup: (X) => { X.uptime = ` 09:30:12 up ${v.days} days,  4:17,  ${v.users} user${v.users > 1 ? 's' : ''},  load average: 0,12, 0,09, 0,04`; } });
    return lxSim(S, w, [{ id: 'q', kind: 'ask', title: '⏱️ Le bilan', questions: [{ q: 'Nombre de jours sans redémarrage :', a: [String(v.days)], ph: 'jours', why: String(v.days) }, { q: 'Version du noyau :', a: ['6.1.0-28-amd64', '6.1.0-28', '6.1.0'], ph: '6.…', why: '6.1.0-28-amd64' }, { q: 'A-t-il redémarré cette nuit ? (oui / non)', a: ['non'], ph: 'oui ou non', why: 'Non : il tourne depuis plusieurs jours.' }] }]); },
  objectives: [connect(), ranCmd('Regarde depuis quand il tourne.', 'uptime', 'uptime'), run('Affiche la version du noyau.', 'uname -r', (e) => used(e, 'uname') && /-r|-a/.test(e.line)), exObj('q', 'Réponds.', (v) => `${v.days} jours · 6.1.0-28-amd64 · non`)],
  lesson: () => ['uptime = depuis quand.', 'uname -r = le noyau.', 'load average = la charge.'],
  flemme: () => 'uptime, uname -r.',
});

// ========== 5. sudo ==========
const sudo = lmission({
  id: 'lx-z0-sudo', zone: 0, n: 5, minutes: 10,
  title: 'Le badge du gardien',
  words: ['sudo', 'root'],
  variant: () => ({}),
  ticket: (v) => tk(v, CAT, 'Lire le journal de sécurité', `Je dois lire le fichier /var/log/auth.log de ${SRV} (les connexions), mais on me dit « Permission non accordée ». Lis-le pour moi.`, 'Utiliser sudo.', 'Le journal est lu.'),
  intro: () => '🧭 Sous Linux, le grand chef s’appelle « root » (comme Administrateur sous Windows). On ne travaille PAS en root tout le temps : on reste un compte normal, et on met « sudo » DEVANT une commande qui a besoin des droits d’admin (sudo cat /var/log/auth.log). Seuls les comptes du groupe « sudo » ont le droit. L’invite finit par $ pour un compte normal, # pour root.',
  schema: () => flow([['🙂', 'admin $', 'compte normal'], ['🪪', 'sudo …', 'une seule commande'], ['👑', 'root #', 'tous les droits']], -1),
  kid: () => 'root est le compte administrateur de Linux : il peut tout faire, même détruire le système. On travaille donc avec un compte normal. On ajoute sudo devant une commande quand elle demande ces droits. Sans sudo, on lit « Permission denied ».',
  compare: () => [
    ['👑', 'root', 'Le compte qui a tous les droits. L’invite finit par #.'],
    ['🔑', 'sudo', 'Lance UNE commande avec les droits de root. Il demande ton mot de passe.'],
    ['👤', '$', 'L’invite d’un compte normal.'],
  ],
  paths: () => paths(['cat /var/log/auth.log', 'sudo cat /var/log/auth.log']),
  notes: () => ['sudo demande normalement TON mot de passe (pas celui de root). Ici, il ne le demande pas.', 'Chaque sudo est noté dans /var/log/auth.log : on sait qui a fait quoi.'],
  sim(v, S) { const w = lxWorld(v, { setup: (X) => { X.fs.get('/var/log/auth.log').content = 'Dec 22 08:02:11 srv-lnx01 sshd[1398]: Accepted password for admin from 192.168.10.50 port 51522 ssh2\nDec 22 08:40:03 srv-lnx01 sshd[1455]: Failed password for invalid user test from 203.0.113.45 port 40122 ssh2\nDec 22 08:40:07 srv-lnx01 sshd[1455]: Failed password for invalid user test from 203.0.113.45 port 40122 ssh2\n'; X.fs.get('/var/log/auth.log').mode = 0o640; X.groups.adm = X.groups.adm.filter((u) => u !== 'admin'); X.users.admin.groups = X.users.admin.groups.filter((g) => g !== 'adm'); } });
    return lxSim(S, w, [{ id: 'q', kind: 'ask', title: '🔍 Le journal', questions: [{ q: 'Adresse IP qui a raté son mot de passe :', a: ['203.0.113.45'], ph: '…', why: '203.0.113.45 (utilisateur « test » qui n’existe pas : quelqu’un essaie au hasard).' }] }]); },
  objectives: [connect(), run('Essaie de lire le fichier (sans sudo).', 'cat /var/log/auth.log', (e) => /auth\.log/.test(e.line) && !e.root && /Permission/.test(e.err)), run('Relis-le avec sudo.', 'sudo cat /var/log/auth.log', (e) => /auth\.log/.test(e.line) && e.root && !e.err, 'Mets sudo devant la même commande.'), exObj('q', 'Réponds.', '203.0.113.45')],
  lesson: () => ['root = le chef.', 'sudo devant UNE commande.', '$ normal, # root.'],
  flemme: () => 'sudo devant la commande qui en a besoin.',
});

// ========== 6. 👑 Le serveur inconnu ==========
const boss = lmission({
  id: 'lx-z0-boss', zone: 0, n: 6, boss: true, minutes: 14,
  title: 'Le serveur inconnu',
  words: ['ssh', 'sudo', 'distribution'],
  variant: () => { const [ver, code] = pick(VERS); return { ver, code, days: rint(20, 200), dir: pick(['factures', 'contrats', 'devis']), n: rint(2, 5) }; },
  ticket: (v) => tk(v, CAT, 'Le serveur dont personne ne se souvient', `On a retrouvé srv-lnx02 dans la baie. Connecte-toi dessus (compte admin) et dis-moi : 1) sa version de Debian, 2) depuis combien de jours il tourne, 3) combien de fichiers il y a dans /srv/${v.dir}, 4) les dernières lignes de /var/log/syslog (lis-les avec sudo).`, 'Inventaire complet.', 'On sait ce qu’est ce serveur.'),
  intro: () => '👑 Tout ce que tu as vu : la connexion (PuTTY ou ssh admin@srv-lnx02), cat /etc/os-release, uptime, cd + ls, et sudo pour lire un journal protégé (sudo tail /var/log/syslog).',
  schema: () => flow([['🔐', 'Connexion', 'srv-lnx02'], ['🐧', 'Version', 'uptime'], ['📁', 'Fichiers', 'sudo journal']], -1),
  kid: () => 'Devant un serveur inconnu, on commence par l’identifier : se connecter, lire la version du système, regarder depuis quand il tourne. On regarde sans rien modifier. Une commande d’une autre distribution peut ne pas exister ici.',
  compare: () => [
    ['🔐', 'ssh', 'Se connecter.'],
    ['🏷️', 'os-release', 'Lire le système et sa version.'],
    ['🔑', 'sudo', 'Seulement si une lecture est refusée.'],
  ],
  paths: (v) => paths(['cat /etc/os-release', 'uptime', `ls /srv/${v.dir}`, 'sudo tail /var/log/syslog'], 'srv-lnx02'),
  notes: () => ['Un serveur oublié est dangereux : pas mis à jour, personne ne le surveille. On l’inventorie, puis on décide : on le garde (et on le surveille) ou on l’éteint.'],
  sim(v, S) { const w = lxWorld(v, { x2: { os: { id: 'debian', name: 'Debian GNU/Linux', ver: v.ver, code: v.code, kernel: '6.1.0-28-amd64' } }, setup: (X, X2) => { X2.uptime = ` 09:30:12 up ${v.days} days,  1:02,  1 user,  load average: 0,01, 0,02, 0,00`; addD(X2, `/srv/${v.dir}`); for (let i = 1; i <= v.n; i++) addF(X2, `/srv/${v.dir}/${v.dir}-${i}.odt`, 'doc'); X2.fs.get('/var/log/syslog').content = 'Dec 22 09:00:01 srv-lnx02 CRON[2210]: (root) CMD (/opt/sauvegarde.sh)\nDec 22 09:00:03 srv-lnx02 sauvegarde.sh[2211]: ERREUR : disque de sauvegarde absent\n'; X2.groups.adm = []; X2.users.admin.groups = ['admin', 'sudo']; } });
    return lxSim(S, w, [{ id: 'q', kind: 'ask', title: '🏷️ L’inventaire', questions: [{ q: 'Version de Debian :', a: [v.ver], ph: 'numéro', why: v.ver }, { q: 'Jours sans redémarrage :', a: [String(v.days)], ph: 'jours', why: String(v.days) }, { q: `Fichiers dans /srv/${v.dir} :`, a: [String(v.n)], ph: 'nombre', why: String(v.n) }, { q: 'Que dit la dernière ligne du syslog ? (un mot-clé)', a: ['erreur', 'disque', 'sauvegarde', 'disque de sauvegarde absent'], ph: 'mot-clé', why: 'ERREUR : disque de sauvegarde absent.' }] }]); },
  objectives: [connect('srv-lnx02'), run('Lis la version.', 'cat /etc/os-release', (e) => e.host === 'srv-lnx02' && used(e, 'cat') && /os-release/.test(e.line)), run('Regarde depuis quand il tourne.', 'uptime', (e) => e.host === 'srv-lnx02' && used(e, 'uptime')), run('Liste le dossier.', (v) => `ls /srv/${v.dir}`, (e, v) => e.host === 'srv-lnx02' && used(e, 'ls') && (e.line.includes(v.dir) || e.cwd === `/srv/${v.dir}`)), run('Lis la fin du journal système avec sudo.', 'sudo tail /var/log/syslog', (e) => e.host === 'srv-lnx02' && e.root && /syslog/.test(e.line) && !e.err), exObj('q', 'Remplis l’inventaire.', (v) => `${v.ver} · ${v.days} · ${v.n} · disque de sauvegarde absent`)],
  lesson: () => ['ssh admin@serveur.', 'os-release, uptime, ls.', 'sudo pour les journaux.'],
  flemme: () => 'Connexion, version, état.',
});

export const LX_Z0 = [ssh, nav, cat, state, sudo, boss];
