// Île Linux · Zone 4 · Les paquets (apt) : apt update, installer, chercher, mettre à jour (upgrade), désinstaller,
// et le boss « préparer le serveur web ».
import { pick, rint, shuffle, flow, exObj, lmission, lxWorld, lxSim, connect, run, act, state, used, tk, paths } from './lx-common.js';

const CAT = 'Les paquets (apt)';
// Des mises à jour disponibles sur les paquets installés.
const UPS = [['openssh-server', '1:9.2p1-2+deb12u4'], ['sudo', '1.9.13p3-1+deb12u2'], ['bash', '5.2.15-2+b8'], ['coreutils', '9.1-1+deb12u1'], ['nano', '7.2-1+deb12u1'], ['cron', '3.0pl1-162+deb12u1']];
const withUps = (X, n) => { const list = shuffle([...UPS]).slice(0, n); for (const [p, nv] of list) X.pkgs.repo[p].newver = nv; return list.map(([p]) => p); };

// ========== 1. apt update ==========
const upd = lmission({
  id: 'lx-z4-update', zone: 4, n: 1, minutes: 10,
  title: 'Le catalogue du magasin',
  words: ['apt', 'depot'],
  variant: () => ({ n: rint(2, 5) }),
  ticket: (v) => tk(v, CAT, 'Des mises à jour en attente ?', 'Combien de paquets peuvent être mis à jour sur srv-lnx01 ? Ne les installe pas encore : je veux juste le nombre (et leurs noms).', 'apt update puis apt list --upgradable.', 'On connaît les mises à jour.'),
  intro: () => '🧭 Sous Debian, les logiciels s’appellent des PAQUETS et viennent de DÉPÔTS (des serveurs officiels sur Internet). apt est le gestionnaire : sudo apt update = télécharger le CATALOGUE à jour (ça n’installe rien !). apt list --upgradable = la liste des paquets qui ont une version plus récente. C’est la première commande à taper avant toute installation.',
  schema: () => flow([['🌐', 'Dépôts Debian', 'les magasins'], ['📒', 'apt update', 'le catalogue'], ['📋', 'list --upgradable', 'ce qui est plus récent']], -1),
  kid: () => 'Avant d’aller faire les courses, tu regardes le nouveau catalogue du magasin : tu sais ce qui est en promo, mais tu n’as encore rien acheté.',
  compare: () => [['🏬', 'Dépôt', 'Le magasin.'], ['📒', 'apt update', 'Lire le nouveau catalogue.'], ['📦', 'Paquet', 'Un article.']],
  paths: () => paths(['sudo apt update', 'apt list --upgradable']),
  notes: () => ['La liste des dépôts est dans /etc/apt/sources.list (et /etc/apt/sources.list.d/).', 'apt update demande sudo : il écrit dans /var/lib/apt.'],
  sim(v, S) { let ups = []; const w = lxWorld(v, { setup: (X) => { ups = withUps(X, v.n); } });
    return lxSim(S, w, [{ id: 'q', kind: 'ask', title: '📋 Les mises à jour', questions: [{ q: 'Nombre de paquets à mettre à jour :', a: [String(v.n)], ph: 'nombre', why: ups.join(', ') }] }, { id: 'c', kind: 'choose', title: '📒 apt update', questions: [{ q: 'Après « sudo apt update », les paquets sont-ils mis à jour ?', options: [{ t: 'Non, seul le catalogue est à jour', ok: true }, { t: 'Oui, tout est installé', f: 'Non : update = le catalogue. C’est upgrade qui installe.' }] }] }]); },
  objectives: [connect(), act('Mets le catalogue à jour.', 'sudo apt update', 'lx-pkg', (e) => e.action === 'update', 'apt update a besoin de sudo.'), run('Affiche les paquets à mettre à jour.', 'apt list --upgradable', (e) => used(e, 'apt') && /--upgradable/.test(e.line) && /pouvant/.test(e.out || '')), exObj('q', 'Réponds.', (v) => String(v.n)), exObj('c', 'Réponds.', 'Non.')],
  lesson: () => ['Paquet, dépôt, apt.', 'apt update = le catalogue.', 'list --upgradable.'],
  flemme: () => 'Le catalogue du magasin.',
});

// ========== 2. Installer ==========
const inst = lmission({
  id: 'lx-z4-installer', zone: 4, n: 2, minutes: 10,
  title: 'Faire les courses',
  words: ['apt', 'paquet'],
  variant: () => ({}),
  ticket: (v) => tk(v, CAT, 'Un outil pour surveiller', 'Installe l’outil htop sur srv-lnx01 (un moniteur de processus plus lisible que top) et lance-le pour vérifier qu’il marche.', 'sudo apt install htop.', 'htop est installé.'),
  intro: () => '🧭 sudo apt install nom = installer un paquet (et ce dont il a besoin : les « dépendances »). apt affiche ce qu’il va faire, puis demande « Souhaitez-vous continuer ? [O/n] » : on tape O (ou Entrée). Pour ne pas avoir la question : -y (sudo apt install -y htop). Toujours faire sudo apt update avant.',
  schema: () => flow([['📒', 'apt update', 'catalogue'], ['📦', 'apt install', 'installer'], ['▶️', 'htop', 'lancer']], -1),
  kid: () => 'Tu demandes un article au vendeur : il te dit ce que ça comprend (les piles avec le jouet) et te demande « on y va ? ». Tu dis oui.',
  compare: () => [['📦', 'apt install', 'Acheter l’article.'], ['🔋', 'Dépendances', 'Les piles fournies avec.'], ['✅', '[O/n]', '« On y va ? »']],
  paths: () => paths(['sudo apt update', 'sudo apt install htop', 'O', 'htop']),
  notes: () => ['Dans le vrai htop, on quitte avec q ou F10.'],
  sim(v, S) { return lxSim(S, lxWorld(v)); },
  objectives: [connect(), act('Installe htop.', 'sudo apt install htop', 'lx-pkg', (e) => e.action === 'install' && e.name === 'htop', 'Si apt pose une question, réponds O.'), ranCmd2('Lance htop.', 'htop', 'htop')],
  lesson: () => ['sudo apt install nom.', '[O/n] : O.', '-y pour ne pas avoir la question.'],
  flemme: () => 'Acheter l’article.',
});
function ranCmd2(text, sol, c) { return run(text, sol, (e) => used(e, c), 'Tape juste son nom.'); }

// ========== 3. Chercher ==========
const NEEDS = [['ufw', 'pare-feu'], ['fail2ban', 'bannit'], ['rsync', 'synchronise'], ['curl', 'pages web']];
const srch = lmission({
  id: 'lx-z4-chercher', zone: 4, n: 3, minutes: 10,
  title: 'Trouver le bon article',
  words: ['paquet', 'depot'],
  variant: () => { const [pkg, kw] = pick(NEEDS); return { pkg, kw }; },
  ticket: (v) => tk(v, CAT, 'Quel paquet ?', `On cherche un outil qui « ${v.kw} ». Trouve le NOM du paquet avec apt, et sa version dans le dépôt. Ne l’installe pas.`, 'apt search puis apt show.', 'On connaît le paquet.'),
  intro: () => '🧭 apt search mot = chercher un paquet par son nom OU sa description (en anglais dans la vraie vie, en français ici). apt show nom = la fiche du paquet : version, description, taille. Pas besoin de sudo pour chercher.',
  schema: () => flow([['🔍', 'apt search', 'trouver le nom'], ['📄', 'apt show', 'la fiche'], ['✅', 'Décider', '']], -1),
  kid: () => 'Tu cherches « un jeu de construction » dans le catalogue : tu trouves la page, tu lis la fiche (âge, prix), et tu décides.',
  compare: () => [['🔍', 'search', 'Chercher dans le catalogue.'], ['📄', 'show', 'Lire la fiche de l’article.']],
  paths: (v) => paths([`apt search ${v.kw}`, `apt show ${v.pkg}`]),
  notes: () => ['N’installe que des paquets des dépôts officiels : un logiciel téléchargé n’importe où peut contenir un virus.'],
  sim(v, S) { let ver = ''; const w = lxWorld(v, { setup: (X) => { ver = X.pkgs.repo[v.pkg].ver; } });
    return lxSim(S, w, [{ id: 'q', kind: 'ask', title: '🔍 Le paquet', questions: [{ q: 'Nom du paquet :', a: [v.pkg], ph: 'nom', why: v.pkg }, { q: 'Version dans le dépôt :', a: [ver], ph: 'version', why: ver }] }]); },
  objectives: [connect(), run('Cherche le paquet.', (v) => `apt search ${v.kw}`, (e, v) => used(e, 'apt') && /search/.test(e.line) && (e.out || '').includes(v.pkg + '/')), run('Affiche sa fiche.', (v) => `apt show ${v.pkg}`, (e, v) => used(e, 'apt') && /show/.test(e.line) && e.line.includes(v.pkg) && !e.err), exObj('q', 'Réponds.', (v) => v.pkg)],
  lesson: () => ['apt search mot.', 'apt show nom.', 'Seulement les dépôts officiels.'],
  flemme: () => 'Le catalogue et la fiche.',
});

// ========== 4. Mettre à jour ==========
const upg = lmission({
  id: 'lx-z4-upgrade', zone: 4, n: 4, minutes: 11,
  title: 'Changer les pièces usées',
  words: ['upgrade', 'apt'],
  variant: () => ({ n: rint(2, 5) }),
  ticket: (v) => tk(v, CAT, 'Mises à jour de sécurité', 'Le bulletin de sécurité Debian de la semaine est sorti. Installe TOUTES les mises à jour sur srv-lnx01, puis vérifie qu’il n’en reste plus.', 'apt update puis apt upgrade.', 'Le serveur est à jour.'),
  intro: () => '🧭 Les deux commandes vont TOUJOURS ensemble : sudo apt update (le catalogue) puis sudo apt upgrade (installer les nouvelles versions). Sans update avant, upgrade ne voit rien de nouveau. Puis apt list --upgradable doit être vide. Si le noyau a été mis à jour, il faudra redémarrer (en dehors des heures de travail).',
  schema: () => flow([['📒', 'apt update', 'catalogue'], ['⬆️', 'apt upgrade', 'installer'], ['✅', 'list --upgradable', 'vide']], -1),
  kid: () => 'Le garagiste lit d’abord la liste des pièces neuves disponibles (update), puis il change celles qui sont usées sur ta voiture (upgrade).',
  compare: () => [['📒', 'update', 'La liste des pièces neuves.'], ['🔧', 'upgrade', 'Changer les pièces.']],
  paths: () => paths(['sudo apt update', 'sudo apt upgrade', 'O', 'apt list --upgradable']),
  notes: () => ['On met à jour un serveur au moins une fois par mois, et tout de suite pour une faille grave.', 'Le paquet unattended-upgrades installe les mises à jour de sécurité tout seul, chaque nuit.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { withUps(X, v.n); } })); },
  objectives: [connect(), act('Mets le catalogue à jour.', 'sudo apt update', 'lx-pkg', (e) => e.action === 'update'), act('Installe les mises à jour.', 'sudo apt upgrade', 'lx-pkg', (e, v) => e.action === 'upgrade' && e.names?.length === v.n, 'Sans apt update juste avant, upgrade ne voit rien.'), run('Vérifie qu’il n’en reste plus.', 'apt list --upgradable', (e, v, st) => used(e, 'apt') && /--upgradable/.test(e.line) && ![...st.X.pkgs.installed.keys()].some((k) => st.X.pkgs.repo[k]?.newver))],
  lesson: () => ['update PUIS upgrade.', 'list --upgradable vide.', 'Noyau = redémarrer.'],
  flemme: () => 'Le garagiste.',
});

// ========== 5. Désinstaller ==========
const rem = lmission({
  id: 'lx-z4-supprimer', zone: 4, n: 5, minutes: 10,
  title: 'Jeter le vieux jouet',
  words: ['paquet', 'dpkg'],
  variant: () => ({ old: pick(['telnet', 'apache2']) }),
  ticket: (v) => tk(v, CAT, 'Logiciel à retirer', v.old === 'telnet' ? 'L’audit de sécurité dit que telnet (un vieux protocole NON chiffré) est installé sur srv-lnx01. Vérifie-le et désinstalle-le.' : 'apache2 est installé sur srv-lnx01 alors qu’on utilise nginx : vérifie-le et désinstalle-le (moins de logiciels = moins de failles).', 'dpkg -l puis apt remove.', 'Le paquet est retiré.'),
  intro: () => '🧭 dpkg -l = la liste de TOUS les paquets installés (ii = installé). Avec un filtre : dpkg -l | grep nom (le « | », la barre verticale, envoie le résultat de la 1re commande dans la 2e). sudo apt remove nom = désinstaller (sudo apt purge nom supprime aussi ses réglages). Règle de sécurité : on n’installe que ce qui sert.',
  schema: () => flow([['📋', 'dpkg -l | grep', 'vérifier'], ['🗑️', 'apt remove', 'désinstaller'], ['🛡️', 'Moins de failles', '']], -1),
  kid: () => 'Le jouet cassé qui traîne dans la chambre : on peut se blesser avec. Tu vérifies qu’il est bien là, puis tu le jettes.',
  compare: () => [['📋', 'dpkg -l', 'L’inventaire de la chambre.'], ['🔀', '|', 'Le tuyau entre deux commandes.'], ['🗑️', 'remove', 'Jeter le jouet.']],
  paths: (v) => paths([`dpkg -l | grep ${v.old}`, `sudo apt remove ${v.old}`, 'O']),
  notes: () => ['sudo apt autoremove retire ensuite les dépendances qui ne servent plus à personne.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { X.pkgs.installed.set(v.old, X.pkgs.repo[v.old].ver); if (v.old === 'apache2') X.svcs.apache2 = { active: 'inactive', enabled: false, desc: 'serveur web Apache', pid: 990, logs: [], since: '' }; } })); },
  objectives: [connect(), run('Vérifie qu’il est installé.', (v) => `dpkg -l | grep ${v.old}`, (e, v) => used(e, 'dpkg') && e.line.includes(v.old) && (e.out || '').includes(v.old)), act('Désinstalle-le.', (v) => `sudo apt remove ${v.old}`, 'lx-pkg', (e, v) => e.action === 'remove' && e.name === v.old, 'Si apt pose une question, réponds O.')],
  lesson: () => ['dpkg -l | grep.', 'apt remove / purge.', 'Que ce qui sert.'],
  flemme: () => 'Le jouet cassé.',
});

// ========== 6. 👑 Préparer le serveur web ==========
const boss = lmission({
  id: 'lx-z4-boss', zone: 4, n: 6, boss: true, minutes: 15,
  title: 'Préparer le serveur web',
  words: ['apt', 'upgrade', 'paquet'],
  variant: () => ({ n: rint(2, 4) }),
  ticket: (v) => tk(v, CAT, 'Le futur serveur web', 'srv-lnx02 va devenir notre serveur web. Prépare-le : 1) installe toutes les mises à jour, 2) installe nginx (le serveur web) et fail2ban (contre les attaques de mots de passe), 3) retire telnet qui ne doit pas être là.', 'update, upgrade, install, remove.', 'Le serveur est prêt.'),
  intro: () => '👑 Tout ce que tu as vu : sudo apt update, sudo apt upgrade, sudo apt install (on peut en mettre plusieurs : sudo apt install nginx fail2ban), dpkg -l | grep, sudo apt remove.',
  schema: () => flow([['⬆️', 'update + upgrade', 'à jour'], ['📦', 'install', 'nginx fail2ban'], ['🗑️', 'remove', 'telnet']], -1),
  kid: () => 'Avant d’ouvrir la boutique : tu répares ce qui est vieux, tu installes la vitrine et l’alarme, et tu jettes ce qui est dangereux.',
  compare: () => [['⬆️', 'upgrade', 'Réparer.'], ['🪟', 'nginx', 'La vitrine.'], ['🚨', 'fail2ban', 'L’alarme.']],
  paths: () => paths(['sudo apt update', 'sudo apt upgrade -y', 'sudo apt install -y nginx fail2ban', 'sudo apt remove -y telnet'], 'srv-lnx02'),
  notes: () => ['fail2ban lit les journaux : après plusieurs mots de passe ratés, il bloque l’adresse IP de l’attaquant pendant un moment.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X, X2) => { withUps(X2, v.n); X2.pkgs.installed.set('telnet', X2.pkgs.repo.telnet.ver); } })); },
  objectives: [connect('srv-lnx02'), state('Installe toutes les mises à jour.', 'sudo apt update puis sudo apt upgrade', (X, v, st) => st.X2.pkgs.updated && ![...st.X2.pkgs.installed.keys()].some((k) => st.X2.pkgs.repo[k]?.newver), 'update avant upgrade.'), state('Installe nginx et fail2ban.', 'sudo apt install nginx fail2ban', (X, v, st) => st.X2.pkgs.installed.has('nginx') && st.X2.pkgs.installed.has('fail2ban')), state('Retire telnet.', 'sudo apt remove telnet', (X, v, st) => !st.X2.pkgs.installed.has('telnet'))],
  lesson: () => ['update + upgrade.', 'install plusieurs d’un coup.', 'remove ce qui ne sert pas.'],
  flemme: () => 'Ouvrir la boutique.',
});

export const LX_Z4 = [upd, inst, srch, upg, rem, boss];
