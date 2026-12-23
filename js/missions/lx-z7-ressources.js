// Île Linux · Zone 7 · Ressources et scripts : la place disque (df), trouver ce qui prend de la place (du), un processus
// qui s'emballe (top, kill), écrire un script bash, le planifier (cron), et le boss « le disque plein de la nuit ».
import { pick, rint, flow, exObj, lmission, lxWorld, lxSim, connect, run, act, state, used, tk, paths, addD, addF } from './lx-common.js';

const CAT = 'Ressources et scripts';
const GB = 1073741824;
// /var se remplit avec les fichiers qu'on y met (df suit en direct).
const dynVar = (X, base = 3) => { const d = X.disks.find((k) => k.mount === '/var'); d.dyn = true; d.base = base; return d; };
const bigLogs = (X, n, each) => { addD(X, '/var/log/appli', { mode: 0o755 }); for (let i = 1; i <= n; i++) addF(X, `/var/log/appli/appli.log.${i}.gz`, 'gz', { size: Math.round(each * GB), group: 'adm', mode: 0o640 }); addF(X, '/var/log/appli/appli.log', 'log', { size: 120 * 1048576, group: 'adm', mode: 0o640 }); };

// ========== 1. df ==========
const df = lmission({
  id: 'lx-z7-df', zone: 7, n: 1, minutes: 9,
  title: 'Le placard est-il plein ?',
  words: ['df', 'partition'],
  variant: () => ({ n: rint(8, 9) }),
  ticket: (v) => tk(v, CAT, 'Alerte place disque', 'La supervision dit qu’un disque de srv-lnx01 est presque plein. Lequel (le point de montage) et à combien de % ?', 'df -h.', 'On sait quel disque est plein.'),
  intro: () => '🧭 df -h = la place sur chaque disque (h = lisible : G pour giga, M pour méga). Sous Linux, il n’y a pas de C: ou D: : chaque disque (ou partition) est « monté » dans un dossier (/ = le disque principal, /var = les journaux et les données…). La colonne Uti% est à surveiller : au-dessus de 90 %, il faut agir. free -h fait pareil pour la mémoire (RAM).',
  schema: () => flow([['💽', '/dev/sdb1', 'le disque'], ['📁', 'monté sur /var', 'son dossier'], ['📊', 'df -h', 'Uti%']], -1),
  kid: () => 'df -h montre l’espace utilisé sur chaque partition, une partie du disque. Une partition pleine à 100 % arrête les services : ils ne peuvent plus écrire leurs journaux. On regarde toutes les lignes, car / peut aller bien alors que /var est pleine.',
  compare: () => [
    ['💽', 'Partition', 'Une partie du disque, avec sa propre limite.'],
    ['📁', 'Point de montage', 'Le dossier où l’on trouve cette partition : /var.'],
    ['📊', 'Uti%', 'Le taux de remplissage. Au-dessus de 90 %, on agit.'],
  ],
  paths: () => paths(['df -h']),
  notes: () => ['Un disque plein à 100 % fait planter les services (plus de place pour écrire les journaux, les bases de données…).'],
  sim(v, S) { const w = lxWorld(v, { setup: (X) => { dynVar(X, 4); bigLogs(X, v.n, 5); } }); const used = 4 + v.n * 5 + 0.1; const pct = Math.round((100 * +used.toFixed(1)) / 50);
    return lxSim(S, w, [{ id: 'q', kind: 'ask', title: '📊 Le disque plein', questions: [{ q: 'Point de montage presque plein :', a: ['/var'], ph: '/…', why: '/var' }, { q: 'Pourcentage utilisé (sans %) :', a: [String(pct), pct + '%'], ph: 'nombre', why: pct + ' %' }] }]); },
  objectives: [connect(), run('Affiche la place des disques.', 'df -h', (e) => used(e, 'df')), exObj('q', 'Réponds.', '/var')],
  lesson: () => ['df -h.', 'Monté sur = le dossier.', 'Au-dessus de 90 % : agir.'],
  flemme: () => 'df -h',
});

// ========== 2. du : trouver et faire de la place ==========
const du = lmission({
  id: 'lx-z7-du', zone: 7, n: 2, minutes: 12,
  title: 'Qui prend toute la place ?',
  words: ['du', 'logrotate'],
  variant: () => ({ n: rint(5, 8) }),
  ticket: (v) => tk(v, CAT, '/var presque plein', '/var est presque plein sur srv-lnx01. Trouve ce qui prend la place, et supprime les vieux journaux compressés (.gz) de l’appli (on a l’accord de garder seulement le journal en cours, appli.log). Puis vérifie la place avec df -h.', 'du -sh, rm *.gz.', '/var respire.'),
  intro: () => '🧭 du -sh dossier = la taille d’un dossier (s = un total, h = lisible). du -sh /var/* = la taille de chaque sous-dossier de /var : on descend dans le plus gros, puis encore… jusqu’au coupable. Souvent ce sont des JOURNAUX : les vieux, compressés en .gz, se suppriment (sudo rm). Le journal en cours, on n’y touche pas.',
  schema: () => flow([['📊', 'du -sh /var/*', 'le plus gros'], ['🔍', 'du -sh /var/log/*', 'on descend'], ['🗑️', 'rm *.gz', 'les vieux']], -1),
  kid: () => 'df dit quelle partition est pleine, du dit quel dossier prend la place. On descend de dossier en dossier jusqu’à trouver le responsable. Ce sont souvent des journaux. On supprime les anciens fichiers .gz, jamais le journal en cours d’utilisation.',
  compare: () => [
    ['📊', 'du', 'du -sh /var/* : la taille de chaque dossier.'],
    ['🗜️', '.gz', 'Un ancien journal compressé.'],
    ['🗑️', 'rm', 'Seulement les anciens.'],
  ],
  paths: () => paths(['sudo du -sh /var/*', 'sudo du -sh /var/log/*', 'ls -lh /var/log/appli', 'sudo rm /var/log/appli/*.gz', 'df -h']),
  notes: () => ['Normalement, logrotate fait tourner les journaux tout seul (il compresse et supprime les vieux). S’ils s’entassent, sa configuration (/etc/logrotate.d/) est à revoir.', 'du -sh /var/* | sort -h trie du plus petit au plus gros.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { dynVar(X, 4); bigLogs(X, v.n, 5); addD(X, '/var/cache/apt'); addF(X, '/var/cache/apt/pkgcache.bin', 'bin', { size: 60 * 1048576 }); addF(X, '/var/www/intranet/index.html', '<h1>Intranet</h1>'); } })); },
  objectives: [connect(), run('Mesure les dossiers de /var.', 'sudo du -sh /var/*', (e) => used(e, 'du') && /\/var/.test(e.line) && /G\t/.test(e.out || ''), 'du -sh /var/* (avec sudo pour pouvoir tout lire).'), state('Supprime les vieux journaux .gz (garde appli.log).', 'sudo rm /var/log/appli/*.gz', (X) => ![...X.fs.keys()].some((k) => k.startsWith('/var/log/appli/') && k.endsWith('.gz')) && X.fs.has('/var/log/appli/appli.log'), 'Seulement les .gz. Le dossier appartient à root : sudo.'), run('Vérifie la place.', 'df -h', (e, v, st) => used(e, 'df') && ![...st.X.fs.keys()].some((k) => k.endsWith('.gz')))],
  lesson: () => ['du -sh dossier/*.', 'Descendre vers le plus gros.', 'Vieux .gz = à supprimer.'],
  flemme: () => 'du -sh dossier/*',
});

// ========== 3. top et kill ==========
const top = lmission({
  id: 'lx-z7-top', zone: 7, n: 3, minutes: 11,
  title: 'Le programme qui s’emballe',
  words: ['processus', 'kill'],
  variant: () => ({ pid: rint(2100, 9800), prog: pick(['export-compta', 'calcul-stats', 'import-clients']), who: pick(['hpetit', 'nrobert', 'lbernard']) }),
  ticket: (v) => tk(v, CAT, 'Serveur très lent', `srv-lnx01 rame depuis ce matin. Trouve le programme qui mange le processeur. Son propriétaire (${v.who}) est d’accord pour qu’on l’arrête : arrête-le.`, 'top, puis kill PID.', 'Le serveur respire.'),
  intro: () => '🧭 Un PROCESSUS = un programme qui tourne. top = la liste en direct, triée par %CPU (le plus gourmand en haut) ; q pour quitter. Chaque processus a un numéro : le PID. kill PID = lui demander de s’arrêter (sudo si ce n’est pas le tien). S’il refuse : kill -9 PID (arrêt forcé, en dernier recours). ps aux = la liste complète, d’un coup.',
  schema: () => flow([['📈', 'top', '%CPU'], ['🔢', 'PID', 'son numéro'], ['🛑', 'sudo kill PID', 'stop']], -1),
  kid: () => 'top affiche en direct les programmes qui utilisent le processeur et la mémoire. Chaque programme a un numéro, le PID. kill lui demande de s’arrêter proprement. kill -9 le coupe de force : des données peuvent être perdues, on le garde pour la fin.',
  compare: () => [
    ['📈', 'top', 'q pour quitter.'],
    ['🔢', 'PID', 'Le numéro du programme.'],
    ['🛑', 'kill', 'Demande l’arrêt.'],
    ['⚠️', 'kill -9', 'Arrêt forcé, en dernier recours.'],
  ],
  paths: (v) => paths(['top', `sudo kill ${v.pid}`, 'top']),
  notes: () => ['On ne tue JAMAIS un processus sans savoir ce qu’il fait (une base de données au milieu d’une écriture, par exemple).', 'htop (zone 4) est plus lisible que top.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { X.procs.push({ pid: v.pid, user: v.who, cpu: 98.7, mem: 12.4, cmd: `/opt/outils/${v.prog} --tout` }, { pid: v.pid + 31, user: 'www-data', cpu: 0.3, mem: 1.1, cmd: 'nginx: worker process' }); X.load = '3,98, 3,71, 2,95'; X.uptime = ' 09:30:12 up 12 days,  3:02,  1 user,  load average: 3,98, 3,71, 2,95'; } }), [{ id: 'q', kind: 'ask', title: '🔢 Le dossard', questions: [{ q: 'PID du programme qui s’emballe :', a: [String(v.pid)], ph: 'numéro', why: `${v.pid} (${v.prog})` }] }]); },
  objectives: [connect(), run('Affiche les processus par %CPU.', 'top', (e) => used(e, 'top') || used(e, 'htop') || (used(e, 'ps') && /aux/.test(e.line))), exObj('q', 'Note son PID.', (v) => String(v.pid)), act('Arrête-le.', (v) => `sudo kill ${v.pid}`, 'lx-kill', (e, v) => e.pid === v.pid, 'Ce n’est pas ton processus : sudo kill PID.')],
  lesson: () => ['top, %CPU.', 'PID = le numéro.', 'kill (sudo), -9 en dernier.'],
  flemme: () => 'top, noter le PID, kill PID.',
});

// ========== 4. Un script bash ==========
const script = lmission({
  id: 'lx-z7-script', zone: 7, n: 4, minutes: 14,
  title: 'La recette automatique',
  words: ['scriptbash', 'tar'],
  variant: () => ({}),
  ticket: (v) => tk(v, CAT, 'Sauvegarder le site', 'Écris un script /srv/scripts/sauvegarde.sh qui crée une archive du site (/var/www/intranet) dans /srv/sauvegardes, avec la date dans le nom. Rends-le exécutable et lance-le une fois pour vérifier.', 'nano, chmod +x, ./script.', 'Le script marche.'),
  intro: () => '🧭 Un script bash = une liste de commandes dans un fichier, lancées les unes après les autres. 1re ligne : #!/bin/bash. Pour archiver : tar -czf archive.tar.gz dossier (c = créer, z = compresser, f = le fichier). $(date +%F) est remplacé par la date du jour (2026-12-22). Le script : #!/bin/bash puis tar -czf /srv/sauvegardes/intranet-$(date +%F).tar.gz /var/www/intranet. Ensuite chmod +x et on le lance.',
  schema: () => flow([['📝', 'nano script.sh', '#!/bin/bash + tar'], ['🔘', 'chmod +x', ''], ['▶️', './sauvegarde.sh', 'l’archive']], -1),
  kid: () => 'Un script bash est un fichier texte qui contient des commandes, lancées l’une après l’autre. Il sert à refaire une tâche toujours de la même façon, comme une sauvegarde. Il faut le rendre exécutable, puis le tester à la main avant de le programmer.',
  compare: () => [
    ['📝', 'Script', 'Un fichier .sh.'],
    ['#!', '#!/bin/bash', 'Première ligne : le programme qui doit lire le script.'],
    ['📅', '$(date +%F)', 'Remplacé par la date du jour : 2026-03-14.'],
  ],
  paths: () => paths(['nano /srv/scripts/sauvegarde.sh', '#!/bin/bash', 'tar -czf /srv/sauvegardes/intranet-$(date +%F).tar.gz /var/www/intranet', 'chmod +x /srv/scripts/sauvegarde.sh', '/srv/scripts/sauvegarde.sh', 'ls -lh /srv/sauvegardes']),
  notes: () => ['tar -tzf archive.tar.gz montre ce qu’il y a dedans ; tar -xzf l’extrait.', 'Une sauvegarde sur le même disque que l’original ne protège pas d’une panne de disque : on la copie ailleurs (rsync, zone Sauvegarde).'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { addD(X, '/srv/scripts', { owner: 'admin', group: 'admin', mode: 0o755 }); addD(X, '/srv/sauvegardes', { owner: 'admin', group: 'admin', mode: 0o750 }); addD(X, '/var/www/intranet'); addF(X, '/var/www/intranet/index.html', '<h1>Intranet</h1>', { size: 18000 }); addF(X, '/var/www/intranet/logo.png', 'png', { size: 92000 }); } }), [{ id: 'q', kind: 'choose', title: '📦 tar', questions: [{ q: 'Dans « tar -czf a.tar.gz dossier », que veut dire c ?', options: [{ t: 'Créer une archive', ok: true }, { t: 'Copier', f: 'c = create (créer).' }, { t: 'Chiffrer', f: 'Non : z = compresser, f = le fichier.' }] }] }]); },
  objectives: [connect(), state('Écris le script.', 'nano /srv/scripts/sauvegarde.sh', (X) => { const t = X.fs.get('/srv/scripts/sauvegarde.sh')?.content || ''; return /^#!\/bin\/bash/.test(t) && /tar\s+-?c?z?f?\S*\s+\/srv\/sauvegardes\/\S*\$\(date/.test(t) && /\/var\/www\/intranet/.test(t); }, 'Deux lignes : #!/bin/bash, puis la commande tar de la fiche (avec $(date +%F) dans le nom).'), state('Rends-le exécutable.', 'chmod +x /srv/scripts/sauvegarde.sh', (X) => ((X.fs.get('/srv/scripts/sauvegarde.sh')?.mode || 0) & 0o100) > 0), { text: 'Lance-le : l’archive doit apparaître.', solution: '/srv/scripts/sauvegarde.sh', type: 'cmd', hints: ['Lance-le avec son chemin complet, ou ./sauvegarde.sh depuis /srv/scripts.', 'Puis ls -lh /srv/sauvegardes.'], done: (e, v, st) => e.type === 'lx-script' && e.ok && e.path === '/srv/scripts/sauvegarde.sh' && [...st.X.fs.keys()].some((k) => /^\/srv\/sauvegardes\/\S*2026-12-22\S*\.tar\.gz$/.test(k)) }, exObj('q', 'Réponds.', 'Créer.')],
  lesson: () => ['#!/bin/bash en 1re ligne.', 'tar -czf archive dossier.', '$(date +%F) = la date.'],
  flemme: () => 'nano, chmod +x, ./script.sh',
});

// ========== 5. cron ==========
const HOURS = [1, 2, 3, 4];
const cron = lmission({
  id: 'lx-z7-cron', zone: 7, n: 5, minutes: 12,
  title: 'Le réveil de la nuit',
  words: ['cron', 'scriptbash'],
  variant: () => ({ h: pick(HOURS), m: pick([0, 15, 30, 45]) }),
  ticket: (v) => tk(v, CAT, 'Sauvegarde chaque nuit', `Le script /srv/scripts/sauvegarde.sh existe déjà. Fais-le tourner TOUTES les nuits à ${v.h}h${String(v.m).padStart(2, '0')} (avec le compte admin).`, 'crontab -e.', 'La sauvegarde est planifiée.'),
  intro: () => '🧭 cron = le planificateur de Linux (comme le Planificateur de tâches de Windows). crontab -e ouvre TA liste de tâches dans nano ; crontab -l l’affiche. Une ligne = 5 champs de temps puis la commande : minute heure jour-du-mois mois jour-de-la-semaine commande. * = « tous ». Exemple : 30 2 * * * /srv/scripts/sauvegarde.sh = à 2h30, tous les jours.',
  schema: () => flow([['⏰', 'm h jdm mois jds', '5 champs'], ['✳️', '*', 'tous'], ['▶️', 'commande', 'à lancer']], -1),
  kid: () => 'cron lance des commandes à heure fixe. On écrit une ligne : minute, heure, jour du mois, mois, jour de la semaine, puis la commande. On donne toujours le chemin complet du script. Sinon, cron ne le trouve pas, alors qu’il marche à la main.',
  compare: () => [
    ['⏰', 'cron', 'Le service qui lance les tâches programmées.'],
    ['📋', 'crontab', 'crontab -e modifie la liste, -l l’affiche.'],
    ['*️⃣', '*', '« Tous » : tous les jours, tous les mois…'],
  ],
  paths: (v) => paths(['crontab -e', `${v.m} ${v.h} * * * /srv/scripts/sauvegarde.sh`, 'Ctrl + O, Ctrl + X', 'crontab -l']),
  notes: () => ['Toujours le chemin COMPLET du script dans cron (cron ne sait pas dans quel dossier tu es).', '0 3 * * 1 = tous les lundis à 3h (1 = lundi, 0 ou 7 = dimanche).'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { addD(X, '/srv/scripts', { owner: 'admin', group: 'admin', mode: 0o755 }); addF(X, '/srv/scripts/sauvegarde.sh', '#!/bin/bash\ntar -czf /srv/sauvegardes/intranet-$(date +%F).tar.gz /var/www/intranet\n', { owner: 'admin', group: 'admin', mode: 0o755 }); } }), [{ id: 'q', kind: 'choose', title: '⏰ Décode', questions: [{ q: 'Que veut dire « 0 3 * * 1 » ?', options: [{ t: 'Tous les lundis à 3h00', ok: true }, { t: 'Le 3 janvier à minuit', f: 'Ordre : minute (0) heure (3) jour-du-mois (*) mois (*) jour-de-la-semaine (1 = lundi).' }, { t: 'Toutes les 3 minutes', f: 'Le 1er champ (0) est la minute, le 2e (3) l’heure.' }] }] }]); },
  objectives: [connect(), exObj('q', 'Décode la ligne.', 'Lundi 3h.'), state('Planifie le script.', (v) => `crontab -e › ${v.m} ${v.h} * * * /srv/scripts/sauvegarde.sh`, (X, v) => new RegExp(`^\\s*${v.m}\\s+${v.h}\\s+\\*\\s+\\*\\s+\\*\\s+/srv/scripts/sauvegarde\\.sh\\s*$`, 'm').test(X.fs.get('/var/spool/cron/crontabs/admin')?.content || ''), 'minute heure * * * puis le chemin complet du script. Pas sudo : c’est la crontab d’admin.'), run('Vérifie la liste.', 'crontab -l', (e) => used(e, 'crontab') && /-l/.test(e.line) && /sauvegarde/.test(e.out || ''))],
  lesson: () => ['crontab -e / -l.', 'm h jdm mois jds commande.', 'Chemin complet.'],
  flemme: () => 'minute heure jour mois jour-semaine commande',
});

// ========== 6. 👑 Le disque plein de la nuit ==========
const boss = lmission({
  id: 'lx-z7-boss', zone: 7, n: 6, boss: true, minutes: 16,
  title: 'Le disque plein de la nuit',
  words: ['df', 'kill', 'cron'],
  variant: () => ({ pid: rint(3000, 9000), n: rint(6, 8) }),
  ticket: (v) => tk(v, CAT, 'Disque plein + serveur lent', '/var est plein sur srv-lnx01 et le serveur rame. 1) Trouve le programme qui s’emballe (il écrit des journaux en boucle) et arrête-le. 2) Supprime les vieux journaux .gz de l’appli. 3) Pour éviter que ça recommence, planifie le script /srv/scripts/purge-logs.sh chaque dimanche à 4h00.', 'top/kill, du/rm, crontab.', 'Le serveur est sauvé.'),
  intro: () => '👑 Tout ce que tu as vu : df -h, du -sh, sudo rm des vieux .gz, top puis sudo kill PID, et crontab -e (minute heure jour-du-mois mois jour-de-la-semaine ; dimanche = 0).',
  schema: () => flow([['📈', 'top', 'kill'], ['📊', 'df / du', 'rm *.gz'], ['⏰', 'crontab', 'dimanche 4h']], -1),
  kid: () => 'Un programme remplit le disque avec son journal. On l’arrête d’abord : sinon, la place libérée se remplit à nouveau. On supprime les anciens fichiers, puis on programme un nettoyage. On vérifie avec df -h.',
  compare: () => [
    ['🛑', 'kill', 'Arrêter ce qui remplit le disque.'],
    ['🗑️', 'rm *.gz', 'Libérer la place.'],
    ['⏰', 'cron', 'Nettoyer chaque nuit.'],
  ],
  paths: (v) => paths(['df -h', 'top', `sudo kill ${v.pid}`, 'sudo du -sh /var/log/*', 'sudo rm /var/log/appli/*.gz', 'crontab -e', '0 4 * * 0 /srv/scripts/purge-logs.sh']),
  notes: () => ['Toujours dans cet ordre : arrêter la cause d’abord, sinon le disque se remplit à nouveau pendant que tu nettoies.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { dynVar(X, 4); bigLogs(X, v.n, 5.5); X.procs.push({ pid: v.pid, user: 'root', cpu: 97.2, mem: 8.1, cmd: '/opt/appli/bin/appli-sync --debug' }); X.load = '4,12, 3,90, 3,40'; addD(X, '/srv/scripts', { owner: 'admin', group: 'admin', mode: 0o755 }); addF(X, '/srv/scripts/purge-logs.sh', '#!/bin/bash\nfind /var/log/appli -name "*.gz" -mtime +7 -delete\n', { owner: 'admin', group: 'admin', mode: 0o755 }); } })); },
  objectives: [connect(), act('Arrête le programme qui s’emballe.', 'top puis sudo kill PID', 'lx-kill', (e, v) => e.pid === v.pid, 'Il tourne en root : sudo kill.'), state('Supprime les vieux journaux .gz.', 'sudo rm /var/log/appli/*.gz', (X) => ![...X.fs.keys()].some((k) => k.startsWith('/var/log/appli/') && k.endsWith('.gz'))), state('Planifie la purge chaque dimanche à 4h00.', 'crontab -e › 0 4 * * 0 /srv/scripts/purge-logs.sh', (X) => /^\s*0\s+4\s+\*\s+\*\s+(0|7|sun)\s+\/srv\/scripts\/purge-logs\.sh\s*$/im.test((X.fs.get('/var/spool/cron/crontabs/admin')?.content || '') + '\n' + (X.fs.get('/var/spool/cron/crontabs/root')?.content || '')), 'minute 0, heure 4, *, *, dimanche = 0.')],
  lesson: () => ['Arrêter la cause d’abord.', 'Puis faire de la place.', 'Puis automatiser.'],
  flemme: () => 'Arrêter, libérer, programmer.',
});

export const LX_Z7 = [df, du, top, script, cron, boss];
