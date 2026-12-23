// Île Linux · Zone 8 · Dépannage : le compte bloqué, le site en 403, la sauvegarde de la nuit qui ne tourne pas,
// l'attaque des mots de passe, le redémarrage après mise à jour, et le boss « le portail est en panne ».
import { pick, rint, flow, exObj, lmission, lxWorld, lxSim, connect, run, act, state, used, tk, paths, addD, addF, svc, somePeople } from './lx-common.js';
import { setupNginx } from './lx-z5-services.js';

const CAT = 'Dépannage';
const addUser = (X, login, groups = [], o = {}) => { X.users[login] = { uid: 1001 + Object.keys(X.users).length, groups: [login], home: `/home/${login}`, shell: '/bin/bash', locked: false, pw: true, ...o }; X.groups[login] = []; for (const g of groups) (X.groups[g] = X.groups[g] || []).push(login); addD(X, `/home/${login}`, { owner: login, group: login, mode: 0o750 }); };
// Le site renvoie 403 si www-data ne peut pas lire la page.
const forbid = (X) => { X.webForbidden = (x) => { const n = x.fs.get('/var/www/intranet/index.html'); if (!n) return true; const r = n.owner === 'www-data' ? n.mode & 0o400 : n.group === 'www-data' ? n.mode & 0o040 : n.mode & 0o004; return !r; }; };

// ========== 1. Le compte bloqué ==========
const locked = lmission({
  id: 'lx-z8-compte', zone: 8, n: 1, minutes: 11,
  title: 'La porte qui ne s’ouvre plus',
  words: ['verroulx', 'passwdlx'],
  variant: () => { const [p] = somePeople(1); return { p }; },
  ticket: (v) => tk(v, CAT, 'Accès refusé', `${v.p.full} (${v.p.login}) n’arrive plus à se connecter à srv-lnx01 : « Access denied ». Il est revenu de congé aujourd’hui. Trouve pourquoi, répare, et vérifie en te connectant avec son compte (mot de passe d’entraînement).`, 'passwd -S, passwd -u.', 'Il peut se reconnecter.'),
  intro: () => '🧭 Méthode : 1) le compte existe-t-il ? (getent passwd login ou id login) 2) est-il verrouillé ? (sudo passwd -S login : L = verrouillé, P = normal) 3) les journaux de connexion (sudo grep login /var/log/auth.log). Pour déverrouiller : sudo passwd -u login. Puis on vérifie en vrai.',
  schema: () => flow([['🔍', 'id / passwd -S', 'existe ? L ?'], ['🔓', 'passwd -u', 'déverrouiller'], ['✅', 'Connexion', 'vérifier']], -1),
  kid: () => 'Une personne ne peut plus se connecter en SSH. Son compte est peut-être verrouillé. passwd -S montre son état. Avant de déverrouiller, on se demande pourquoi il l’a été : départ, sécurité ou simple oubli.',
  compare: () => [
    ['📋', 'passwd -S', 'Affiche l’état du mot de passe.'],
    ['🔒', 'L', 'Verrouillé. P = utilisable.'],
    ['🔓', 'passwd -u', 'Déverrouille.'],
  ],
  paths: (v) => paths([`id ${v.p.login}`, `sudo passwd -S ${v.p.login}`, `sudo grep ${v.p.login} /var/log/auth.log`, `sudo passwd -u ${v.p.login}`, `(se connecter avec ${v.p.login})`]),
  notes: () => ['Pendant les longues absences, certaines entreprises verrouillent les comptes automatiquement : c’est une bonne pratique de sécurité.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { addUser(X, v.p.login, ['users'], { locked: true }); X.fs.get('/var/log/auth.log').content = `Dec 01 18:02:11 srv-lnx01 passwd[2201]: password for '${v.p.login}' locked (congé)\nDec 22 08:55:40 srv-lnx01 sshd[2390]: User ${v.p.login} not allowed because account is locked\n`; } })); },
  objectives: [connect(), run('Regarde l’état du compte.', (v) => `sudo passwd -S ${v.p.login}`, (e, v) => e.line.includes(v.p.login) && ((used(e, 'passwd') && /-S/.test(e.line)) || (used(e, 'grep') && /auth\.log/.test(e.line) && /locked/.test(e.out || '')))), act('Déverrouille-le.', (v) => `sudo passwd -u ${v.p.login}`, 'lx-user', (e, v) => e.action === 'unlock' && e.name === v.p.login), { text: 'Vérifie : connecte-toi avec son compte.', solution: (v) => `Nouvelle connexion avec le login ${v.p.login}.`, hints: [(v) => `exit, puis reconnecte-toi au serveur avec le login ${v.p.login}.`, 'N’importe quel mot de passe d’entraînement.'], done: (e, v) => e.type === 'lx-connect' && e.ok && e.user === v.p.login }],
  lesson: () => ['Existe ? Verrouillé ?', 'passwd -S / -u.', 'Vérifier en vrai.'],
  flemme: () => 'passwd -S login, puis passwd -u login.',
});

// ========== 2. 403 Forbidden ==========
const forbidden = lmission({
  id: 'lx-z8-403', zone: 8, n: 2, minutes: 12,
  title: 'Interdit d’entrer',
  words: ['rwx', 'chmod'],
  variant: () => ({ mode: pick([0o600, 0o640]) }),
  ticket: (v) => tk(v, CAT, 'L’intranet affiche « 403 Forbidden »', 'Depuis qu’un collègue a remplacé la page d’accueil de l’intranet (/var/www/intranet/index.html), le site affiche « 403 Forbidden ». nginx tourne pourtant. Répare.', 'ls -l, chmod.', 'La page s’affiche.'),
  intro: () => '🧭 403 Forbidden = le serveur web a trouvé la page mais n’a PAS LE DROIT de la lire. nginx lit les pages avec le compte « www-data ». Si le fichier est en -rw------- root root, www-data ne peut pas le lire. Solution : chmod 644 (tout le monde peut LIRE) ou chown www-data. On vérifie avec curl http://localhost.',
  schema: () => flow([['🌐', 'curl', '403'], ['🔍', 'ls -l', 'rw------- root'], ['🔢', 'chmod 644', '200 OK']], -1),
  kid: () => 'L’erreur 403 veut dire : la page existe, mais le serveur web n’a pas le droit de la lire. nginx tourne avec le compte www-data. Si le fichier est en rw-------, seul son propriétaire peut le lire. 404, au contraire, veut dire que la page n’existe pas.',
  compare: () => [
    ['👤', 'www-data', 'Le compte du serveur web.'],
    ['🔒', 'rw-------', 'Seul le propriétaire lit : nginx est bloqué.'],
    ['✅', '644', 'Tout le monde peut lire, seul le propriétaire modifie.'],
  ],
  paths: () => paths(['curl -I http://localhost', 'ls -l /var/www/intranet', 'sudo chmod 644 /var/www/intranet/index.html', 'curl http://localhost']),
  notes: () => ['Erreur 404 = la page n’existe pas ; 403 = elle existe mais c’est interdit ; 502 = le programme derrière nginx ne répond pas.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { X.pkgs.installed.set('curl', X.pkgs.repo.curl.ver); setupNginx(X); const n = X.fs.get('/var/www/intranet/index.html'); n.owner = 'root'; n.group = 'root'; n.mode = v.mode; forbid(X); } }), [{ id: 'q', kind: 'choose', title: '🌐 Les codes', questions: [{ q: '« 403 Forbidden » veut dire…', options: [{ t: 'La page existe, mais le serveur n’a pas le droit de la lire', ok: true }, { t: 'La page n’existe pas', f: 'Ça, c’est 404.' }, { t: 'Le serveur est éteint', f: 'Non : un serveur éteint ne répond rien du tout.' }] }] }]); },
  objectives: [connect(), run('Constate l’erreur.', 'curl http://localhost', (e) => used(e, 'curl') && /403/.test(e.out || '')), run('Regarde les droits de la page.', 'ls -l /var/www/intranet', (e) => used(e, 'ls') && /intranet/.test(e.line) && /index\.html/.test(e.out || '')), state('Donne le droit de lecture à nginx.', 'sudo chmod 644 /var/www/intranet/index.html', (X) => !X.webForbidden(X), 'chmod 644 (ou chown www-data).'), run('Vérifie que la page s’affiche.', 'curl http://localhost', (e) => used(e, 'curl') && /Intranet/.test(e.out || '') && !/403/.test(e.out || '')), exObj('q', 'Réponds.', 'Pas le droit de lire.')],
  lesson: () => ['403 = pas le droit de lire.', 'nginx lit en www-data.', 'chmod 644.'],
  flemme: () => '403 = droits. chmod 644 sur la page.',
});

// ========== 3. La sauvegarde de la nuit ==========
const TYPOS = [['/srv/script/sauvegarde.sh', 'le dossier s’appelle scripts'], ['/srv/scripts/sauvegarde', 'il manque .sh'], ['srv/scripts/sauvegarde.sh', 'il manque le / du début']];
const nightly = lmission({
  id: 'lx-z8-cron', zone: 8, n: 3, minutes: 12,
  title: 'Le réveil n’a pas sonné',
  words: ['cron', 'chemin'],
  variant: () => ({ t: rint(0, 2) }),
  ticket: (v) => tk(v, CAT, 'Pas de sauvegarde cette nuit', 'Le dossier /srv/sauvegardes de srv-lnx01 est vide depuis lundi : la sauvegarde de 2h ne tourne plus. Pourtant le script /srv/scripts/sauvegarde.sh marche quand on le lance à la main. Trouve et corrige.', 'grep CRON, crontab -e.', 'La sauvegarde est replanifiée.'),
  intro: () => '🧭 cron écrit dans le journal système chaque fois qu’il lance une tâche. sudo grep CRON /var/log/syslog montre ce qu’il a essayé et les erreurs (« not found » = le chemin est faux). crontab -l pour voir la ligne, crontab -e pour la corriger. Le chemin doit être COMPLET et EXACT (cron ne devine rien).',
  schema: () => flow([['📜', 'grep CRON syslog', 'not found'], ['📋', 'crontab -l', 'la ligne'], ['✏️', 'crontab -e', 'le bon chemin']], -1),
  kid: () => 'Une tâche programmée ne s’est pas lancée. cron laisse une trace à chaque essai dans le journal. Ici, « not found » veut dire que le chemin du script est faux. On corrige la ligne, puis on attend ou on teste la commande complète à la main.',
  compare: () => [
    ['📜', 'syslog', '/var/log/syslog. Sur certains systèmes : journalctl -u cron.'],
    ['❌', 'not found', 'Le chemin est faux.'],
    ['✏️', 'crontab -e', 'Corriger la ligne.'],
  ],
  paths: () => paths(['sudo grep CRON /var/log/syslog', 'crontab -l', 'crontab -e', '0 2 * * * /srv/scripts/sauvegarde.sh']),
  notes: () => ['Pour savoir si un chemin est juste : ls -l /le/chemin. S’il répond « Aucun fichier », cron ne le trouvera pas non plus.'],
  sim(v, S) { const bad = TYPOS[v.t][0]; return lxSim(S, lxWorld(v, { setup: (X) => { addD(X, '/srv/scripts', { owner: 'admin', group: 'admin', mode: 0o755 }); addD(X, '/srv/sauvegardes', { owner: 'admin', group: 'admin' }); addF(X, '/srv/scripts/sauvegarde.sh', '#!/bin/bash\ntar -czf /srv/sauvegardes/intranet-$(date +%F).tar.gz /var/www/intranet\n', { owner: 'admin', group: 'admin', mode: 0o755 }); X.fs.get('/var/spool/cron/crontabs/admin').content = `# m h  dom mon dow   commande\n0 2 * * * ${bad}\n`; X.fs.get('/var/log/syslog').content = ['20', '21', '22'].map((d) => `Dec ${d} 02:00:01 srv-lnx01 CRON[${3100 + +d}]: (admin) CMD (${bad})\nDec ${d} 02:00:01 srv-lnx01 CRON[${3100 + +d}]: (CRON) info (No MTA installed, discarding output)\nDec ${d} 02:00:01 srv-lnx01 CRON[${3100 + +d}]: (admin) ERREUR (/bin/sh: 1: ${bad}: not found)`).join('\n') + '\n'; } }), [{ id: 'q', kind: 'choose', title: '❌ L’erreur', questions: [{ q: 'Qu’est-ce qui ne va pas dans la ligne de cron ?', options: TYPOS.map(([, why], i) => ({ t: why, ok: i === v.t, f: 'Compare lettre par lettre avec /srv/scripts/sauvegarde.sh.' })) }] }]); },
  objectives: [connect(), run('Lis ce que cron a essayé.', 'sudo grep CRON /var/log/syslog', (e) => used(e, 'grep') && /syslog/.test(e.line) && /not found/.test(e.out || '')), exObj('q', 'Trouve l’erreur.', (v) => TYPOS[v.t][1]), state('Corrige la ligne de cron.', 'crontab -e › 0 2 * * * /srv/scripts/sauvegarde.sh', (X) => /^\s*0\s+2\s+\*\s+\*\s+\*\s+\/srv\/scripts\/sauvegarde\.sh\s*$/m.test(X.fs.get('/var/spool/cron/crontabs/admin').content) && !/^\s*0\s+2\s.*(\/srv\/script\/|sauvegarde\s*$|\ssrv\/)/m.test(X.fs.get('/var/spool/cron/crontabs/admin').content.replace(/\/srv\/scripts\/sauvegarde\.sh/g, 'OK')))],
  lesson: () => ['grep CRON /var/log/syslog.', 'not found = mauvais chemin.', 'Chemin complet et exact.'],
  flemme: () => 'grep CRON /var/log/syslog, puis crontab -e.',
});

// ========== 4. L'attaque des mots de passe ==========
const brute = lmission({
  id: 'lx-z8-attaque', zone: 8, n: 4, minutes: 13,
  title: 'Quelqu’un essaie toutes les clés',
  words: ['grep', 'fail2ban'],
  variant: () => ({ ip: `203.0.113.${rint(10, 250)}`, n: rint(12, 40) }),
  ticket: (v) => tk(v, CAT, 'Connexions suspectes', 'La supervision signale beaucoup d’échecs de connexion SSH sur srv-lnx01. Combien d’échecs « Failed password » dans /var/log/auth.log, et de quelle adresse IP viennent-ils ? Ensuite, protège le serveur avec fail2ban (installé et démarré, aussi au prochain démarrage).', 'grep -c, apt install, enable.', 'Le serveur est protégé.'),
  intro: () => '🧭 Une attaque « par force brute » = un robot qui essaie des milliers de mots de passe. Elle laisse des traces dans /var/log/auth.log : « Failed password for … from IP ». sudo grep "Failed password" /var/log/auth.log les affiche ; avec -c, grep COMPTE les lignes. fail2ban lit ce journal et bloque automatiquement les IP qui ratent trop souvent.',
  schema: () => flow([['🤖', 'Robot', 'essaie tout'], ['📜', 'grep -c', 'compter'], ['🚨', 'fail2ban', 'bloquer']], -1),
  kid: () => 'Un serveur SSH visible sur Internet reçoit sans cesse des essais de mots de passe. On les voit dans /var/log/auth.log. fail2ban bloque une adresse après plusieurs échecs. La meilleure protection reste la clé SSH, avec la connexion par mot de passe désactivée.',
  compare: () => [
    ['🤖', 'Force brute', 'Un programme qui essaie des milliers de mots de passe.'],
    ['📜', 'auth.log', 'Le journal des connexions, réussies ou non.'],
    ['🛡️', 'fail2ban', 'Bloque les adresses qui échouent trop souvent.'],
  ],
  paths: () => paths(['sudo grep -c "Failed password" /var/log/auth.log', 'sudo grep "Failed password" /var/log/auth.log | tail -n 3', 'sudo apt install fail2ban', 'sudo systemctl enable --now fail2ban']),
  notes: () => ['Autres protections : interdire la connexion directe de root en SSH (PermitRootLogin no dans /etc/ssh/sshd_config), n’utiliser que des clés SSH, ne pas exposer le port 22 sur Internet.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { const L = ['Dec 22 08:02:11 srv-lnx01 sshd[1398]: Accepted password for admin from 192.168.10.50 port 51522 ssh2']; const users = ['root', 'admin', 'test', 'oracle', 'user', 'ubuntu']; for (let i = 0; i < v.n; i++) L.push(`Dec 22 0${3 + Math.floor(i / 20)}:${String(10 + (i % 50)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')} srv-lnx01 sshd[${4000 + i}]: Failed password for ${i % 3 ? 'invalid user ' : ''}${users[i % users.length]} from ${v.ip} port ${40000 + i * 3} ssh2`); L.push('Dec 22 09:01:02 srv-lnx01 sudo:    admin : TTY=pts/0 ; PWD=/home/admin ; USER=root ; COMMAND=/usr/bin/apt update'); X.fs.get('/var/log/auth.log').content = L.join('\n') + '\n'; } }), [{ id: 'q', kind: 'ask', title: '📜 Les traces', questions: [{ q: 'Nombre de « Failed password » :', a: [String(v.n)], ph: 'nombre', why: String(v.n) }, { q: 'Adresse IP de l’attaquant :', a: [v.ip], ph: '…', why: v.ip }] }]); },
  objectives: [connect(), run('Compte les échecs.', 'sudo grep -c "Failed password" /var/log/auth.log', (e) => used(e, 'grep') && /-c/.test(e.line) && /auth\.log/.test(e.line) && /^\d+\s*$/.test(e.out || ''), 'grep -c compte les lignes (avec sudo, et le texte entre guillemets).'), exObj('q', 'Réponds.', (v) => `${v.n} · ${v.ip}`), state('Installe fail2ban.', 'sudo apt install fail2ban', (X) => X.pkgs.installed.has('fail2ban')), state('Qu’il tourne et redémarre tout seul.', 'sudo systemctl enable --now fail2ban', (X) => X.svcs.fail2ban?.active === 'active' && X.svcs.fail2ban.enabled)],
  lesson: () => ['Failed password dans auth.log.', 'grep -c compte.', 'fail2ban bloque.'],
  flemme: () => 'grep "Failed password" auth.log, puis fail2ban.',
});

// ========== 5. Le redémarrage ==========
const reboot = lmission({
  id: 'lx-z8-reboot', zone: 8, n: 5, minutes: 11,
  title: 'Le bon moment pour redémarrer',
  words: ['noyau', 'uptime'],
  variant: () => ({ other: pick([true, false]) }),
  ticket: (v) => tk(v, CAT, 'Redémarrage après mises à jour', 'Les mises à jour d’hier sur srv-lnx02 contenaient un nouveau noyau. Vérifie si un redémarrage est demandé, regarde si quelqu’un d’autre est connecté (si oui, préviens-le — ici, c’est fait), redémarre, puis reconnecte-toi et vérifie qu’il vient de redémarrer.', 'reboot-required, who, reboot, uptime.', 'Le serveur a redémarré.'),
  intro: () => '🧭 Après certaines mises à jour (le noyau surtout), Debian crée le fichier /var/run/reboot-required. cat /var/run/reboot-required le confirme. Avant de redémarrer : who = qui est connecté. Puis sudo reboot : la connexion SSH se coupe, on attend une minute et on se reconnecte. uptime doit dire « up 0 min » ou quelques minutes.',
  schema: () => flow([['📄', 'reboot-required', 'oui ?'], ['👥', 'who', 'personne ?'], ['🔄', 'sudo reboot', 'puis uptime']], -1),
  kid: () => 'Après une mise à jour du noyau, le serveur doit redémarrer pour l’utiliser. Sur Debian et Ubuntu, un fichier le signale. Avant de redémarrer, on regarde qui est connecté et on prévient. Après, on vérifie que les services sont revenus.',
  compare: () => [
    ['📄', 'reboot-required', '/var/run/reboot-required existe = redémarrage nécessaire.'],
    ['👥', 'who', 'Les personnes connectées.'],
    ['⏱️', 'uptime', 'Après : confirme que le serveur vient de redémarrer.'],
  ],
  paths: () => paths(['cat /var/run/reboot-required', 'who', 'sudo reboot', '(se reconnecter)', 'uptime'], 'srv-lnx02'),
  notes: () => ['On redémarre un serveur en dehors des heures de travail, et on prévient avant.', 'shutdown -r 22:00 programme un redémarrage à 22h.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X, X2) => { addF(X2, '/var/run/reboot-required', '*** Redémarrage du système nécessaire ***\n'); addF(X2, '/var/run/reboot-required.pkgs', 'linux-image-6.1.0-29-amd64\n'); X2.who = [{ u: 'admin', tty: 'pts/0', at: '2026-12-22 09:30', from: '192.168.10.50' }, ...(v.other ? [{ u: 'sdurand', tty: 'pts/1', at: '2026-12-22 08:47', from: '192.168.10.52' }] : [])]; } }), [{ id: 'q', kind: 'choose', title: '👥 Qui est là ?', questions: [{ q: 'Quelqu’un d’autre que toi était-il connecté ?', options: [{ t: 'Oui', ok: v.other, f: 'Relis la sortie de who : une ligne par personne connectée.' }, { t: 'Non, seulement moi', ok: !v.other, f: 'Relis la sortie de who : il y a une deuxième ligne.' }] }] }]); },
  objectives: [connect('srv-lnx02'), run('Vérifie que le redémarrage est demandé.', 'cat /var/run/reboot-required', (e) => e.host === 'srv-lnx02' && /reboot-required/.test(e.line) && /nécessaire/.test(e.out || '')), run('Regarde qui est connecté.', 'who', (e) => e.host === 'srv-lnx02' && (used(e, 'who') || used(e, 'w'))), exObj('q', 'Réponds.', 'Lis who.'), act('Redémarre.', 'sudo reboot', 'lx-reboot', (e) => e.host === 'srv-lnx02'), run('Reconnecte-toi et vérifie avec uptime.', 'uptime', (e, v, st) => e.host === 'srv-lnx02' && used(e, 'uptime') && st.X2.rebooted)],
  lesson: () => ['/var/run/reboot-required.', 'who avant reboot.', 'uptime après.'],
  flemme: () => 'who, prévenir, sudo reboot, uptime.',
});

// ========== 6. 👑 Le portail est en panne ==========
const boss = lmission({
  id: 'lx-z8-boss', zone: 8, n: 6, boss: true, minutes: 18,
  title: 'Le portail est en panne',
  words: ['journalctl', 'chmod', 'enable'],
  variant: () => ({ bad: pick([1, 3]), mode: pick([0o600, 0o640]) }),
  ticket: (v) => tk(v, CAT, 'URGENT : intranet en panne', 'Un collègue a « mis à jour le site » de l’intranet sur srv-lnx02 hier soir, et depuis plus rien ne marche. Remets-le en route (la page doit s’afficher avec curl http://localhost) et fais en sorte qu’il redémarre tout seul au prochain démarrage du serveur.', 'Tout ce que tu sais.', 'L’intranet est revenu.'),
  intro: () => '👑 Tout ce que tu as vu, dans l’ordre : systemctl status nginx, journalctl -u nginx (le fichier et la ligne), sudo nano, sudo nginx -t, sudo systemctl start, curl http://localhost (403 ? → ls -l et chmod), sudo systemctl enable. Une panne cache souvent une deuxième panne : reteste après chaque correction.',
  schema: () => flow([['🔴', 'status / journalctl', 'nano'], ['🧪', 'nginx -t', 'start'], ['🌐', 'curl', '403 ? chmod, enable']], -1),
  kid: () => 'Une panne peut en cacher une autre. On corrige la configuration, le service démarre, mais la page renvoie encore une erreur : ses droits sont faux. On teste donc après chaque correction, et on ne ferme le ticket que si la page s’affiche.',
  compare: () => [
    ['1️⃣', '1re panne', 'La configuration : nginx ne démarre pas.'],
    ['2️⃣', '2e panne', 'Les droits de la page : erreur 403.'],
    ['✅', 'curl', 'La page s’affiche : c’est réparé.'],
  ],
  paths: () => paths(['systemctl status nginx', 'journalctl -u nginx', 'sudo nano /etc/nginx/sites-enabled/intranet', 'sudo nginx -t', 'sudo systemctl start nginx', 'curl http://localhost', 'sudo chmod 644 /var/www/intranet/index.html', 'sudo systemctl enable nginx'], 'srv-lnx02'),
  notes: () => ['Après un dépannage, on note dans le ticket ce qu’on a trouvé et corrigé : la prochaine fois, ça ira plus vite.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X, X2) => { X2.pkgs.installed.set('curl', X2.pkgs.repo.curl.ver); setupNginx(X2, { bad: v.bad, enabled: false }); const n = X2.fs.get('/var/www/intranet/index.html'); n.owner = 'root'; n.group = 'root'; n.mode = v.mode; forbid(X2); } })); },
  objectives: [connect('srv-lnx02'), state('Corrige la configuration de nginx.', 'journalctl -u nginx puis sudo nano …', (X, v, st) => !st.X2.svcs.nginx.check(st.X2), 'journalctl -u nginx donne le fichier et le numéro de ligne.'), state('Démarre nginx.', 'sudo systemctl start nginx', (X, v, st) => st.X2.svcs.nginx.active === 'active'), state('Répare la page interdite (403).', 'sudo chmod 644 /var/www/intranet/index.html', (X, v, st) => !st.X2.webForbidden(st.X2), 'curl répond 403 ? Regarde les droits de index.html.'), state('Fais-le démarrer tout seul.', 'sudo systemctl enable nginx', (X, v, st) => st.X2.svcs.nginx.enabled), run('Vérifie : la page s’affiche.', 'curl http://localhost', (e, v, st) => e.host === 'srv-lnx02' && used(e, 'curl') && /Intranet/.test(e.out || '') && !/403/.test(e.out || ''))],
  lesson: () => ['Une panne peut en cacher une autre.', 'Retester après chaque correction.', 'Noter dans le ticket.'],
  flemme: () => 'Corriger, tester, recommencer jusqu’à la page.',
});

export const LX_Z8 = [locked, forbidden, nightly, brute, reboot, boss];
