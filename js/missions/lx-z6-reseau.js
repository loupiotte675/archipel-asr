// Île Linux · Zone 6 · Le réseau : ip a, ip route et ping, le DNS (resolv.conf), les ports qui écoutent (ss),
// les clés SSH, et le boss « le serveur isolé ».
import { pick, rint, flow, exObj, lmission, lxWorld, lxSim, connect, run, act, state, used, tk, paths, addF, svc } from './lx-common.js';

const CAT = 'Le réseau';
const ifaceFile = (X) => addF(X, '/etc/network/interfaces', `# Les cartes réseau (Debian)\nsource /etc/network/interfaces.d/*\n\nauto lo\niface lo inet loopback\n\nauto ${X.net.ifname}\niface ${X.net.ifname} inet static\n    address ${X.net.ip}/${X.net.prefix}\n    gateway ${X.net.gw}\n`);

// ========== 1. ip a ==========
const ipa = lmission({
  id: 'lx-z6-ip', zone: 6, n: 1, minutes: 10,
  title: 'L’adresse de la maison',
  words: ['ipa', 'interface'],
  variant: () => ({ ip: `192.168.10.${rint(30, 60)}`, ifn: pick(['ens18', 'ens192', 'eth0']), prefix: pick([24, 24, 23]) }),
  ticket: (v) => tk(v, CAT, 'Fiche réseau du serveur', 'Pour le schéma réseau : quelle est l’adresse IP de srv-lnx01, son masque (en /…) et le nom de sa carte réseau ?', 'ip a.', 'Le schéma est complet.'),
  intro: () => '🧭 Sous Linux, ipconfig n’existe pas : c’est « ip a » (ip address). Chaque carte a un nom (ens18, eth0…) ; lo est la carte « boucle » (127.0.0.1, le serveur se parle à lui-même). La ligne « inet » donne l’adresse et le masque en notation /24 (= 255.255.255.0). UP = la carte est branchée et active.',
  schema: () => flow([['🔌', 'ens18', 'la carte'], ['🏠', 'inet 192.168.10.30/24', 'l’adresse'], ['🔁', 'lo', 'soi-même']], -1),
  kid: () => 'ip a affiche les cartes réseau du serveur et leurs adresses. L’adresse est après « inet », suivie du masque, par exemple /24. Si la carte est « DOWN » ou sans adresse, le serveur n’est pas joignable.',
  compare: () => [
    ['🔌', 'ens18', 'Le nom d’une carte réseau. Il change selon le matériel.'],
    ['🔢', 'inet', 'L’adresse IP et son masque.'],
    ['↩️', 'lo', 'La carte interne, 127.0.0.1 : le serveur se parle à lui-même.'],
  ],
  paths: () => paths(['ip a']),
  notes: () => ['La configuration permanente est dans /etc/network/interfaces (Debian) ; sur Ubuntu, dans /etc/netplan/.', 'hostname -I donne juste l’adresse.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { x: { net: { ifname: v.ifn, ip: v.ip, prefix: v.prefix, gw: '192.168.10.1', mac: '52:54:00:3a:7c:11' } } }), [{ id: 'q', kind: 'ask', title: '🏠 La fiche', questions: [{ q: 'Adresse IP :', a: [v.ip], ph: '192.168…', why: v.ip }, { q: 'Masque (en /…) :', a: [`/${v.prefix}`, String(v.prefix)], ph: '/…', why: `/${v.prefix}` }, { q: 'Nom de la carte réseau :', a: [v.ifn], ph: 'nom', why: v.ifn }] }]); },
  objectives: [connect(), run('Affiche les adresses.', 'ip a', (e) => used(e, 'ip') && /^\s*(sudo\s+)?ip\s+a/.test(e.line)), exObj('q', 'Remplis la fiche.', (v) => `${v.ip} · /${v.prefix} · ${v.ifn}`)],
  lesson: () => ['ip a (pas ipconfig).', 'inet = adresse/masque.', 'lo = soi-même.'],
  flemme: () => 'ip a, ligne inet.',
});

// ========== 2. ip route et ping ==========
const route = lmission({
  id: 'lx-z6-route', zone: 6, n: 2, minutes: 10,
  title: 'La sortie du quartier',
  words: ['passerelle', 'ping'],
  variant: () => ({ gw: pick(['192.168.10.1', '192.168.10.254']) }),
  ticket: (v) => tk(v, CAT, 'Le serveur voit-il le réseau ?', 'Vérifie que srv-lnx01 voit le réseau : quelle est sa passerelle ? Répond-elle au ping ? Et le contrôleur de domaine srv-dc01 répond-il ?', 'ip route et ping.', 'Le réseau est vérifié.'),
  intro: () => '🧭 ip route (ou ip r) = les routes ; la ligne « default via » = la PASSERELLE (la sortie vers les autres réseaux et Internet). ping adresse = vérifier qu’un appareil répond. ⚠️ Sous Linux, ping ne s’arrête PAS tout seul : on fait Ctrl + C, ou on donne le nombre d’essais : ping -c 4 adresse.',
  schema: () => flow([['🗺️', 'ip route', 'default via'], ['🚪', 'Passerelle', 'la sortie'], ['📡', 'ping -c 4', 'tu m’entends ?']], -1),
  kid: () => 'La passerelle est l’appareil qui relie le réseau du serveur aux autres et à Internet. ip route la montre sur la ligne « default via ». Sans cette ligne, le serveur ne joint que son propre réseau. On la teste avec un ping.',
  compare: () => [
    ['🚪', 'default via', 'L’adresse de la passerelle.'],
    ['📡', 'ping', 'Vérifie qu’une adresse répond.'],
    ['✋', 'Ctrl + C', 'Arrête le ping, qui continue sans fin sous Linux.'],
  ],
  paths: () => paths(['ip route', 'ping -c 4 <passerelle>', 'ping -c 4 srv-dc01']),
  notes: () => ['Sous Windows, ping s’arrête après 4 essais. Sous Linux, il continue : pense à -c 4.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { X.net.gw = v.gw; X.realGw = v.gw; X.reach.add(v.gw); ifaceFile(X); } }), [{ id: 'q', kind: 'ask', title: '🚪 La sortie', questions: [{ q: 'Adresse de la passerelle :', a: [v.gw], ph: '192.168…', why: v.gw }] }]); },
  objectives: [connect(), run('Affiche les routes.', 'ip route', (e) => used(e, 'ip') && /^\s*(sudo\s+)?ip\s+r/.test(e.line)), run('Ping la passerelle.', (v) => `ping -c 4 ${v.gw}`, (e, v) => used(e, 'ping') && e.line.includes(v.gw) && / 0% /.test(e.out || '')), run('Ping srv-dc01 par son nom.', 'ping -c 4 srv-dc01', (e) => used(e, 'ping') && /srv-dc01/.test(e.line) && / 0% /.test(e.out || '')), exObj('q', 'Réponds.', (v) => v.gw)],
  lesson: () => ['ip route : default via.', 'ping -c 4.', 'Ctrl + C pour arrêter.'],
  flemme: () => 'ip route, puis ping -c 4 passerelle.',
});

// ========== 3. Le DNS ==========
const dns = lmission({
  id: 'lx-z6-dns', zone: 6, n: 3, minutes: 12,
  title: 'Le mauvais annuaire',
  words: ['resolvconf', 'dns'],
  variant: () => ({ wrong: pick(['192.168.10.99', '192.168.1.1', '10.0.0.53']) }),
  ticket: (v) => tk(v, CAT, 'Les noms ne marchent plus', 'Sur srv-lnx01, « ping srv-dc01 » répond « Échec temporaire dans la résolution du nom », alors que « ping 192.168.10.10 » marche. Le serveur DNS de l’entreprise est srv-dc01 (192.168.10.10). Répare.', 'Corriger /etc/resolv.conf.', 'Les noms remarchent.'),
  intro: () => '🧭 Si l’adresse IP répond mais pas le NOM, c’est le DNS. Sous Linux, les serveurs DNS sont écrits dans le fichier /etc/resolv.conf, sur des lignes « nameserver adresse ». La ligne « search entreprise.local » permet de taper « srv-dc01 » au lieu du nom complet. On corrige avec sudo nano /etc/resolv.conf, puis on reteste avec ping.',
  schema: () => flow([['✅', 'ping 192.168.10.10', 'l’IP marche'], ['❌', 'ping srv-dc01', 'le nom non'], ['📒', '/etc/resolv.conf', 'nameserver']], -1),
  kid: () => 'Le DNS est l’annuaire du réseau : il donne l’adresse IP qui correspond à un nom. Si on peut faire un ping vers une adresse mais pas vers un nom, le DNS est en cause. Sur ce serveur, son adresse est dans /etc/resolv.conf. Sur d’autres, ce fichier est géré automatiquement.',
  compare: () => [
    ['📄', 'resolv.conf', 'Le fichier qui indique quel serveur DNS utiliser.'],
    ['🔢', 'nameserver', 'L’adresse du serveur DNS.'],
  ],
  paths: () => paths(['ping -c 4 192.168.10.10', 'ping -c 4 srv-dc01', 'cat /etc/resolv.conf', 'sudo nano /etc/resolv.conf', 'ping -c 4 srv-dc01']),
  notes: () => ['Sur les serveurs récents, resolv.conf peut être géré automatiquement (systemd-resolved, DHCP) : on modifie alors la configuration réseau à la place.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { X.fs.get('/etc/resolv.conf').content = `search entreprise.local\nnameserver ${v.wrong}\n`; } })); },
  objectives: [connect(), run('Lis le fichier des DNS.', 'cat /etc/resolv.conf', (e) => used(e, 'cat') && /resolv\.conf/.test(e.line)), state('Mets le bon serveur DNS.', 'sudo nano /etc/resolv.conf › nameserver 192.168.10.10', (X, v) => /^nameserver\s+192\.168\.10\.10\s*$/m.test(X.fs.get('/etc/resolv.conf').content) && !X.fs.get('/etc/resolv.conf').content.includes(v.wrong), 'Remplace l’adresse fausse par 192.168.10.10.'), run('Reteste avec le nom.', 'ping -c 4 srv-dc01', (e) => used(e, 'ping') && /srv-dc01/.test(e.line) && / 0% /.test(e.out || ''))],
  lesson: () => ['IP oui, nom non = DNS.', '/etc/resolv.conf.', 'nameserver adresse.'],
  flemme: () => 'ping adresse OK, ping nom KO = DNS.',
});

// ========== 4. Les ports ==========
const ports = lmission({
  id: 'lx-z6-ports', zone: 6, n: 4, minutes: 10,
  title: 'Les portes ouvertes',
  words: ['ss', 'port'],
  variant: () => ({ db: pick([true, false]) }),
  ticket: (v) => tk(v, CAT, 'Audit des ports', 'L’audit de sécurité demande la liste des ports qui ÉCOUTENT sur srv-lnx01 (les portes ouvertes), et quel programme est derrière chacun.', 'ss -tlnp.', 'La liste est faite.'),
  intro: () => '🧭 Un programme serveur ÉCOUTE sur un port (22 = SSH, 80 = web, 443 = web sécurisé, 3306 = base de données MariaDB/MySQL). ss -tlnp liste les ports qui écoutent : t = TCP, l = écoute (listen), n = numéros, p = le programme (avec sudo pour voir les noms). Moins il y a de portes ouvertes, mieux c’est.',
  schema: () => flow([['🚪', 'Port', 'une porte'], ['👂', 'LISTEN', 'quelqu’un écoute'], ['🔍', 'sudo ss -tlnp', 'la liste']], -1),
  kid: () => 'Un service qui attend des connexions écoute sur un port, un numéro. ss -tlnp liste ces ports et le programme derrière. On vérifie qu’un service écoute bien, et qu’aucun port inutile n’est ouvert. S’il écoute sur 127.0.0.1, il n’est joignable que depuis le serveur.',
  compare: () => [
    ['🔢', 'Port', '22 = SSH, 80 = web, 443 = web chiffré.'],
    ['👂', 'LISTEN', 'Un programme attend des connexions.'],
    ['🔍', 'ss -tlnp', 'Avec sudo, pour voir le nom des programmes.'],
  ],
  paths: () => paths(['sudo ss -tlnp']),
  notes: () => ['Ancienne commande : netstat -tlnp (paquet net-tools).', 'Une base de données ne doit écouter que sur 127.0.0.1 si seul le serveur s’en sert.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { X.pkgs.installed.set('nginx', X.pkgs.repo.nginx.ver); svc(X, 'nginx', { desc: 'A high performance web server' }); X.ports.push({ p: 'tcp', port: 80, proc: 'nginx' }); if (v.db) { X.pkgs.installed.set('mariadb-server', X.pkgs.repo['mariadb-server'].ver); svc(X, 'mariadb', { desc: 'MariaDB database server' }); X.ports.push({ p: 'tcp', port: 3306, proc: 'mariadb' }); } } }), [{ id: 'q', kind: 'choose', title: '🚪 Les portes', questions: [{ q: 'Quels ports écoutent ?', options: [{ t: '22 et 80', ok: !v.db, f: 'Relis la colonne Local Address:Port.' }, { t: '22, 80 et 3306', ok: v.db, f: 'Relis la colonne Local Address:Port.' }, { t: '22 seulement', f: 'Il y en a d’autres.' }] }, { q: 'Quel programme écoute sur le port 80 ?', options: [{ t: 'nginx', ok: true }, { t: 'sshd', f: 'sshd, c’est le 22.' }] }] }]); },
  objectives: [connect(), run('Liste les ports qui écoutent (avec les programmes).', 'sudo ss -tlnp', (e) => (used(e, 'ss') || used(e, 'netstat')) && e.root && /LISTEN/.test(e.out || ''), 'Avec sudo, pour voir le nom des programmes.'), exObj('q', 'Réponds.', (v) => (v.db ? '22, 80, 3306' : '22, 80'))],
  lesson: () => ['ss -tlnp.', '22 SSH, 80 web, 3306 BDD.', 'Le moins de portes possible.'],
  flemme: () => 'sudo ss -tlnp',
});

// ========== 5. Les clés SSH ==========
const keys = lmission({
  id: 'lx-z6-cles', zone: 6, n: 5, minutes: 12,
  title: 'La clé au lieu du code',
  words: ['clessh', 'ssh'],
  variant: () => ({}),
  ticket: (v) => tk(v, CAT, 'Connexion sans mot de passe', 'Le script de sauvegarde de srv-lnx01 doit se connecter à srv-lnx02 SANS mot de passe. Crée une clé SSH pour admin sur srv-lnx01, copie-la sur srv-lnx02, puis vérifie : « ssh admin@srv-lnx02 » ne doit plus demander de mot de passe.', 'ssh-keygen, ssh-copy-id.', 'La connexion par clé marche.'),
  intro: () => '🧭 Une clé SSH = deux fichiers : la clé PRIVÉE (id_ed25519, qui ne quitte JAMAIS le serveur) et la clé PUBLIQUE (id_ed25519.pub, qu’on peut donner). ssh-keygen -t ed25519 crée la paire (dans ~/.ssh). ssh-copy-id admin@srv-lnx02 dépose la clé publique sur l’autre serveur. Ensuite, ssh admin@srv-lnx02 entre sans mot de passe. exit pour revenir.',
  schema: () => flow([['🔑', 'ssh-keygen', 'la paire'], ['📤', 'ssh-copy-id', 'la publique là-bas'], ['🚪', 'ssh', 'sans mot de passe']], -1),
  kid: () => 'Une clé SSH remplace le mot de passe. Elle est en deux parties. La clé privée reste sur ton PC et ne se donne jamais. La clé publique se copie sur les serveurs. Si le PC est perdu, on retire la clé publique des serveurs.',
  compare: () => [
    ['🔑', 'Privée', 'Sur ton PC, protégée par une phrase secrète.'],
    ['📤', 'Publique', 'Sur le serveur, dans ~/.ssh/authorized_keys.'],
    ['⌨️', 'ssh-copy-id', 'Copie la clé publique au bon endroit.'],
  ],
  paths: () => paths(['ssh-keygen -t ed25519', 'ssh-copy-id admin@srv-lnx02', 'ssh admin@srv-lnx02', 'hostname', 'exit']),
  notes: () => ['La clé publique est ajoutée dans ~/.ssh/authorized_keys de l’autre serveur.', 'Une clé privée volée = quelqu’un entre partout où elle est autorisée. On peut la protéger par une phrase secrète.'],
  sim(v, S) { return lxSim(S, lxWorld(v), [{ id: 'q', kind: 'choose', title: '🗝️ Laquelle ?', questions: [{ q: 'Quel fichier peut-on donner à l’autre serveur ?', options: [{ t: 'id_ed25519.pub (la publique)', ok: true }, { t: 'id_ed25519 (la privée)', f: 'JAMAIS la privée : elle ne quitte pas le serveur.' }] }] }]); },
  objectives: [connect(), act('Crée la paire de clés.', 'ssh-keygen -t ed25519', 'lx-key', (e) => e.action === 'gen'), act('Copie la clé publique sur srv-lnx02.', 'ssh-copy-id admin@srv-lnx02', 'lx-key', (e) => e.action === 'copy' && e.target === 'srv-lnx02'), act('Connecte-toi à srv-lnx02 sans mot de passe.', 'ssh admin@srv-lnx02', 'lx-ssh', (e) => e.via === 'ssh-lx' && e.host === 'srv-lnx02' && e.key), exObj('q', 'Réponds.', 'La publique.')],
  lesson: () => ['Privée = reste, publique = se donne.', 'ssh-keygen, ssh-copy-id.', 'Plus de mot de passe.'],
  flemme: () => 'ssh-keygen, puis ssh-copy-id.',
});

// ========== 6. 👑 Le serveur isolé ==========
const boss = lmission({
  id: 'lx-z6-boss', zone: 6, n: 6, boss: true, minutes: 16,
  title: 'Le serveur isolé',
  words: ['passerelle', 'resolvconf', 'ipa'],
  variant: () => ({ gw: pick(['192.168.10.254', '192.168.1.1']), dns: pick(['192.168.10.99', '192.168.1.53']) }),
  ticket: (v) => tk(v, CAT, 'srv-lnx02 ne sort plus', 'Depuis qu’un collègue a « refait le réseau » de srv-lnx02, le serveur ne joint plus Internet (ping deb.debian.example) et ne trouve plus les noms. Le réseau de l’entreprise : passerelle 192.168.10.1, DNS 192.168.10.10. Répare et vérifie avec ping deb.debian.example.', 'Passerelle, DNS, ping.', 'srv-lnx02 sort à nouveau.'),
  intro: () => '👑 Tout ce que tu as vu : ip a, ip route (default via = la passerelle), ping -c 4. La passerelle permanente est dans /etc/network/interfaces (ligne « gateway ») : on corrige avec sudo nano puis sudo systemctl restart networking. Le DNS est dans /etc/resolv.conf. Teste étape par étape : la passerelle, puis un nom.',
  schema: () => flow([['🗺️', 'ip route', 'mauvaise passerelle'], ['✏️', 'interfaces + resolv.conf', 'nano'], ['📡', 'ping', 'deb.debian.example']], -1),
  kid: () => 'Le serveur ne sort plus du réseau : deux réglages sont faux, la passerelle et le DNS. On teste dans l’ordre : la passerelle, une adresse extérieure, puis un nom. Chaque test réussi élimine une cause.',
  compare: () => [
    ['🚪', 'gateway', 'La passerelle, dans /etc/network/interfaces.'],
    ['🔢', 'nameserver', 'Le DNS, dans /etc/resolv.conf.'],
    ['🔄', 'restart networking', 'Applique la nouvelle configuration. À distance, une erreur coupe la connexion.'],
  ],
  paths: () => paths(['ip route', 'sudo nano /etc/network/interfaces', 'sudo systemctl restart networking', 'sudo nano /etc/resolv.conf', 'ping -c 4 deb.debian.example'], 'srv-lnx02'),
  notes: () => ['Ordre de test réseau : 1) ma propre adresse (ip a), 2) la passerelle (ping), 3) une IP sur Internet, 4) un nom (DNS). On trouve tout de suite l’étape cassée.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X, X2) => { X2.net.gw = v.gw; ifaceFile(X2); X2.fs.get('/etc/resolv.conf').content = `search entreprise.local\nnameserver ${v.dns}\n`; } })); },
  objectives: [connect('srv-lnx02'), run('Regarde la passerelle.', 'ip route', (e) => e.host === 'srv-lnx02' && used(e, 'ip') && /^\s*(sudo\s+)?ip\s+r/.test(e.line)), state('Corrige la passerelle (et applique-la).', 'sudo nano /etc/network/interfaces › gateway 192.168.10.1 › sudo systemctl restart networking', (X, v, st) => st.X2.net.gw === '192.168.10.1', 'Après avoir corrigé le fichier, il faut redémarrer le service networking.'), state('Corrige le DNS.', 'sudo nano /etc/resolv.conf › nameserver 192.168.10.10', (X, v, st) => /^nameserver\s+192\.168\.10\.10\s*$/m.test(st.X2.fs.get('/etc/resolv.conf').content)), run('Vérifie : ping deb.debian.example.', 'ping -c 4 deb.debian.example', (e) => e.host === 'srv-lnx02' && used(e, 'ping') && /deb\.debian/.test(e.line) && / 0% /.test(e.out || ''))],
  lesson: () => ['ip route, interfaces, restart networking.', 'resolv.conf.', 'Tester étape par étape.'],
  flemme: () => 'Passerelle, puis DNS, puis ping d’un nom.',
});

export const LX_Z6 = [ipa, route, dns, ports, keys, boss];
