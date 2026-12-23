// Île Sécurité · Zone 3 · Le VPN : pourquoi un tunnel, créer le serveur WireGuard, un client par personne, brancher le
// tunnel sur le PC, couper la clé d'un partant, et le boss « la nouvelle télétravailleuse ». Outils : UniFi + WireGuard.
import { pick, flow, exObj, smission, secSim, ufModel, openSite, ufPage, evt, state, tk, paths, R, somePeople, parseCidr, overlaps } from './sec-common.js';

const CAT = 'Le VPN';
const SERVER = { name: 'VPN Entreprise', type: 'WireGuard', port: 51820, gw: '192.168.50.1', prefix: 24, on: true };
const vpnCheck = (S) => (name) => {
  const V = S.st.uf?.vpn;
  if (!V?.server) return { ok: false, why: 'aucun serveur VPN ne répond (il n’existe pas encore).' };
  if (!V.server.on) return { ok: false, why: 'le serveur VPN est coupé (Off) sur la passerelle.' };
  const c = V.clients.find((x) => x.name === name);
  if (!c) return { ok: false, why: 'cette clé n’est pas connue du serveur.' };
  if (!c.on) return { ok: false, why: 'cette clé a été révoquée.' };
  return { ok: true, ip: `${c.ip}/32` };
};
const openWg = () => ({
  text: (v) => R(v, 'Sur le portable : ouvre WireGuard (icône du bureau).', 'Sur le portable : ouvre WireGuard avec ⊞ Windows + R › wireguard.'),
  solution: (v) => R(v, 'Double-clic sur l’icône WireGuard du bureau (ou menu Démarrer › WireGuard).', '⊞ Windows + R › wireguard › OK.'),
  hints: [(v) => R(v, 'L’icône rouge avec un dragon stylisé, sur le bureau.', 'Sous le bureau : « ⊞ Windows » puis « R ».')],
  done: (e, v) => e.type === 'app-open' && e.id === 'wireguard' && (v.route === 'clic' ? e.via !== 'run' : e.via === 'run'),
});
const goodSubnet = (s) => { if (!s) return false; const c = parseCidr(`${s.gw}/${s.prefix}`); return c && !['192.168.0.1/24', '192.168.1.1/24'].some((x) => overlaps(c, parseCidr(x))) && !overlaps(c, parseCidr('192.168.10.1/24')); };

// ========== 1. Pourquoi un tunnel ==========
const tunnel = smission({
  id: 'sec-z3-tunnel', zone: 3, n: 1, minutes: 9,
  title: 'Le passage secret',
  words: ['vpn', 'wireguard'],
  ticket: (v) => tk(v, CAT, 'Comment travailler de chez soi ?', 'La direction veut que les salariés puissent travailler de chez eux, en sécurité. Avant de le monter, explique le principe, puis va voir la page VPN de la passerelle UniFi.', 'Comprendre le VPN, trouver la page.', 'Tu sais à quoi sert un VPN.'),
  intro: () => '🧭 Un VPN crée un tunnel chiffré entre un PC (à la maison, à l’hôtel) et le réseau du bureau. Dans le tunnel, tout est illisible pour les autres. Le PC se comporte comme s’il était branché au bureau : il voit le serveur de fichiers, l’imprimante… sans qu’on ouvre de porte dangereuse (comme une redirection RDP). Chez UniFi : Settings › VPN › VPN Server, avec WireGuard (moderne, rapide, une appli gratuite sur chaque PC).',
  schema: () => flow([['🏠', 'PC maison', 'WireGuard'], ['🔐', 'Tunnel chiffré', 'par Internet'], ['🏢', 'Passerelle', 'serveur VPN'], ['🗄️', 'Serveur', 'fichiers']], -1),
  kid: () => 'Un VPN (réseau privé virtuel) crée une connexion chiffrée entre un PC et le réseau du bureau. Même sur le Wi-Fi d’un hôtel, personne ne peut lire ce qui passe dedans. Le PC accède alors au serveur de fichiers comme au bureau. Sans VPN, ces services ne doivent pas être accessibles de l’extérieur.',
  compare: () => [
    ['🔐', 'VPN', 'Connexion chiffrée vers le bureau. Ici, avec WireGuard.'],
    ['🔑', 'Clé WireGuard', 'Chaque PC a la sienne. Sans clé reconnue, pas de connexion.'],
    ['⚠️', 'Redirection RDP', 'L’ancienne méthode : le PC est visible par tout Internet.'],
  ],
  paths: () => paths('uf', ['⚙ Settings', 'VPN']),
  sim(v, S) { return secSim(S, { uf: ufModel(), exs: [{ id: 'q', kind: 'choose', title: '🔐 Le VPN', questions: [
    { q: 'Sur le Wi-Fi de l’hôtel, que voit un pirate du trafic qui passe dans le VPN ?', options: [{ t: 'Rien de lisible : c’est chiffré.', ok: true }, { t: 'Tout, comme sans VPN.', f: 'Le tunnel chiffre tout ce qui passe dedans.' }, { t: 'Seulement les mots de passe.', f: 'Justement non : tout est chiffré.' }] },
    { q: 'Pourquoi un VPN plutôt qu’une redirection de port RDP ?', options: [{ t: 'Il faut une clé pour entrer, et aucune porte n’est ouverte au tout-venant.', ok: true }, { t: 'C’est plus joli.', f: 'C’est surtout beaucoup plus sûr.' }, { t: 'Le RDP ne marche pas depuis la maison.', f: 'Il marche… et les pirates aussi peuvent l’utiliser.' }] }] }] }); },
  objectives: [exObj('q', 'Réponds aux questions sur le VPN.', 'Rien de lisible · Une clé, aucune porte ouverte'), openSite('uf'), ufPage('vpn', 'VPN')],
  lesson: () => ['VPN = tunnel chiffré.', 'Le PC est « au bureau ».', 'Mieux qu’une porte ouverte.'],
  flemme: () => 'Connexion chiffrée + une clé par PC.',
});

// ========== 2. Le serveur ==========
const serveur = smission({
  id: 'sec-z3-serveur', zone: 3, n: 2, minutes: 11,
  title: 'Creuser le tunnel',
  words: ['plagevpn'],
  ticket: (v) => tk(v, CAT, 'Créer le serveur VPN', 'Crée le serveur VPN WireGuard sur la passerelle (port par défaut). Choisis toi-même la plage d’adresses : privée, différente du bureau (192.168.10.x) et des box des maisons (192.168.0.x et 192.168.1.x).', 'Settings › VPN › Create New.', 'Le serveur VPN est prêt.'),
  intro: () => '🧭 Le serveur VPN donne une adresse à chaque PC connecté, dans une plage à part (« Gateway IP/Subnet », ex. 192.168.50.1/24). Piège classique : si cette plage est la même que celle de la box de la maison (souvent 192.168.1.x ou 192.168.0.x), le PC ne sait plus quel chemin prendre et rien ne marche. On choisit donc une plage rare. WireGuard écoute en UDP sur le port 51820.',
  schema: () => flow([['🏢', 'Bureau', '192.168.10.x'], ['🔐', 'VPN', '192.168.50.x'], ['🏠', 'Box maison', '192.168.1.x']], -1),
  kid: () => 'Le serveur VPN donne une adresse à chaque PC qui se connecte. Il faut choisir une plage d’adresses qui n’existe ni au bureau, ni chez les gens. Si elle est la même que celle de la box, le PC ne sait plus où envoyer les données et rien ne marche.',
  compare: () => [
    ['🔢', 'Plage VPN', 'Exemple : 192.168.50.1/24.'],
    ['🏠', '192.168.1.x', 'Très courant sur les box : à éviter.'],
    ['🔌', '51820', 'Le port par défaut de WireGuard, en UDP.'],
  ],
  paths: () => paths('uf', ['⚙ Settings', 'VPN', 'Create New', 'WireGuard · 51820 · ex. 192.168.50.1/24', 'Apply Changes']),
  sim(v, S) { return secSim(S, { uf: ufModel() }); },
  objectives: [openSite('uf'), ufPage('vpn', 'VPN'),
    state('Crée un serveur WireGuard sur le port 51820.', 'VPN › Create New › VPN Type : WireGuard › Port : 51820.', (st) => st.uf.vpn.server?.type === 'WireGuard' && st.uf.vpn.server.port === 51820),
    state('Sa plage : privée, ni le bureau, ni 192.168.0.x, ni 192.168.1.x.', 'Gateway IP/Subnet : par exemple 192.168.50.1/24 ou 10.10.50.1/24.', (st) => goodSubnet(st.uf.vpn.server), 'Si c’est raté, il faut supprimer… ici, le plus simple est de recommencer la mission.')],
  lesson: () => ['WireGuard, UDP 51820.', 'Une plage à part.', 'Jamais 192.168.0.x ou 1.x.'],
  flemme: () => 'Une plage à part, port UDP 51820.',
});

// ========== 3. Le client ==========
const client = smission({
  id: 'sec-z3-client', zone: 3, n: 3, minutes: 10,
  title: 'Une clé par personne',
  words: ['clientvpn'],
  variant: () => ({ p: somePeople(1)[0] }),
  ticket: (v) => tk(v, CAT, `VPN pour ${v.p.full}`, `${v.p.full} (${v.p.service}) va télétravailler le mardi. Crée-lui un accès VPN à son nom (${v.p.login}) et télécharge son fichier de configuration pour l’installer sur son portable.`, 'Add Client, puis ⬇ .conf.', 'Le fichier .conf est prêt.'),
  intro: () => '🧭 Chaque personne a son propre client VPN (sa clé), jamais une clé partagée par tout le monde : le jour où elle part, on coupe SA clé et seulement la sienne. Dans UniFi : VPN › le serveur › Add Client › son nom › puis « ⬇ .conf » télécharge le fichier de configuration à importer dans WireGuard sur son PC. Ce fichier est secret : il ne voyage pas par mail en clair.',
  schema: () => flow([['👤', 'Une personne', 'un client'], ['🗝️', 'Sa clé', 'fichier .conf'], ['💻', 'Son PC', 'WireGuard']], -1),
  kid: () => 'Chaque personne reçoit son propre fichier de connexion, qui contient sa clé. Si un PC est perdu, on retire cette clé sans toucher aux autres. Avec une clé partagée, il faudrait la changer chez tout le monde.',
  compare: () => [
    ['👤', 'Client VPN', 'Un par personne et par appareil, avec un nom clair.'],
    ['📄', '.conf', 'Le fichier à importer. Il contient la clé secrète : à envoyer par un moyen sûr.'],
    ['🚫', 'Clé partagée', 'Impossible de savoir qui se connecte, ni de couper une seule personne.'],
  ],
  paths: (v) => paths('uf', ['⚙ Settings', 'VPN', 'Add Client', v.p.login, '⬇ .conf']),
  sim(v, S) { return secSim(S, { uf: ufModel({ vpn: { server: { ...SERVER }, clients: [{ name: 'nina.robert', ip: '192.168.50.2', on: true }] } }) }); },
  objectives: [openSite('uf'), ufPage('vpn', 'VPN'),
    state((v) => `Ajoute le client « ${v.p.login} ».`, (v) => `VPN › Add Client › ${v.p.login} › Create.`, (st, v) => st.uf.vpn.clients.some((c) => c.name === v.p.login && c.on)),
    evt('Télécharge son fichier de configuration.', 'Sur sa ligne : ⬇ .conf.', 'uf-vpn-dl', (e, v) => e.name === v.p.login)],
  lesson: () => ['Un client par personne.', 'Le .conf = la clé.', 'Jamais de clé partagée.'],
  flemme: () => 'Un client VPN par personne.',
});

// ========== 4. Le PC ==========
const pc = smission({
  id: 'sec-z3-pc', zone: 3, n: 4, minutes: 10,
  title: 'Brancher le tunnel',
  words: ['wireguard'],
  variant: () => ({ p: somePeople(1)[0] }),
  ticket: (v) => tk(v, CAT, 'Installer le VPN sur le portable', `Le portable de ${v.p.full} est sur ton bureau. Son fichier ${v.p.login}.conf est déjà dans Téléchargements. Importe-le dans WireGuard et active le tunnel pour vérifier que ça marche.`, 'WireGuard : importer, activer.', 'Le tunnel est actif.', { full: v.p.full, service: v.p.service, host: v.p.host }),
  intro: () => '🧭 Sur le PC : l’appli WireGuard › « Importer un tunnel depuis un fichier » › le fichier .conf. Le tunnel apparaît dans la liste ; « Activer » le lance. Si tout va bien : « Activé » et une « dernière poignée de main » récente (le serveur a répondu). Sans poignée de main : le serveur est coupé, la clé est révoquée, ou le port est bloqué.',
  schema: () => flow([['📄', '.conf', 'importer'], ['▶️', 'Activer', ''], ['🤝', 'Poignée de main', 'le serveur répond']], -1),
  kid: () => 'Sur le PC, on importe le fichier .conf dans l’application WireGuard, puis on active la connexion. « Activé » ne prouve pas que ça marche. La preuve, c’est la ligne « Dernière poignée de main » : elle montre que le serveur a répondu.',
  compare: () => [
    ['📄', 'Importer', 'Ajoute le tunnel dans l’application.'],
    ['▶️', 'Activer', 'Lance la connexion.'],
    ['🤝', 'Poignée de main', 'L’échange avec le serveur. Absente : clé, adresse ou port en cause.'],
  ],
  paths: (v) => [{ goal: 'Ouvrir WireGuard', clic: ['Icône WireGuard (bureau)'], raccourci: ['⊞ Windows + R', 'wireguard', 'OK'] }, { goal: 'Faire le travail', clic: ['Importer un tunnel depuis un fichier', `${v.p.login}.conf`, 'Activer'], raccourci: ['Importer un tunnel depuis un fichier', `${v.p.login}.conf`, 'Activer'] }],
  sim(v, S) { const uf = ufModel({ vpn: { server: { ...SERVER }, clients: [{ name: v.p.login, ip: '192.168.50.3', on: true }] } }); S.st.uf = uf; return secSim(S, { downloads: [`${v.p.login}.conf`], vpnCheck: vpnCheck(S), uf }); },
  objectives: [openWg(), evt((v) => `Importe le fichier ${v.p.login}.conf.`, 'Importer un tunnel depuis un fichier › Téléchargements › le .conf.', 'wg-import', (e, v) => e.name === v.p.login), evt('Active le tunnel : il doit y avoir une poignée de main.', 'Sélectionne le tunnel › Activer.', 'wg-on', (e) => e.ok)],
  lesson: () => ['Importer le .conf.', 'Activer.', 'Poignée de main = ça marche.'],
  flemme: () => 'Importer, activer, vérifier la poignée de main.',
});

// ========== 5. Le départ ==========
const depart = smission({
  id: 'sec-z3-depart', zone: 3, n: 5, minutes: 9,
  title: 'Rendre la clé',
  words: ['clientvpn'],
  variant: () => { const ps = somePeople(3); return { ps, gone: ps[1] }; },
  ticket: (v) => tk(v, CAT, `Départ de ${v.gone.full}`, `${v.gone.full} a quitté l’entreprise hier soir. Coupe son accès VPN tout de suite, sans gêner les autres télétravailleurs.`, 'Révoquer son client.', 'Son accès est coupé.'),
  intro: () => '🧭 Le jour d’un départ, on coupe tous les accès, et le VPN en premier : avec sa clé, l’ancien salarié pourrait encore entrer dans le réseau depuis chez lui. Dans UniFi : VPN › sa ligne › Revoke. Les autres clients continuent de marcher, puisque chacun a sa propre clé.',
  schema: () => flow([['👋', 'Départ', 'hier soir'], ['🗝️', 'Sa clé', 'Revoke'], ['✅', 'Les autres', 'toujours OK']], -1),
  kid: () => 'Quand une personne quitte l’entreprise, on retire sa clé VPN le jour même. Désactiver son compte ne suffit pas : la clé WireGuard ne dépend pas de son mot de passe. Les autres clés continuent de marcher.',
  compare: () => [
    ['🚫', 'Revoke', 'Retire l’accès de ce client.'],
    ['🔑', 'Les autres clés', 'Ne changent pas.'],
    ['⏱️', 'Tout de suite', 'Le jour du départ, pas à la fin du mois.'],
  ],
  paths: (v) => paths('uf', ['⚙ Settings', 'VPN', `${v.gone.login}`, 'Revoke']),
  sim(v, S) { return secSim(S, { uf: ufModel({ vpn: { server: { ...SERVER }, clients: v.ps.map((p, i) => ({ name: p.login, ip: `192.168.50.${i + 2}`, on: true })) } }) }); },
  objectives: [openSite('uf'), ufPage('vpn', 'VPN'),
    state((v) => `Révoque le client de ${v.gone.full}.`, (v) => `VPN › ${v.gone.login} › Revoke.`, (st, v) => st.uf.vpn.clients.some((c) => c.name === v.gone.login && !c.on)),
    state('Les autres clients restent actifs.', 'Ne touche qu’à sa ligne.', (st, v) => st.uf.vpn.clients.every((c) => (c.name === v.gone.login ? !c.on : c.on)))],
  lesson: () => ['Départ = couper le VPN tout de suite.', 'Sa clé seulement.', 'Les autres marchent.'],
  flemme: () => 'Départ = Revoke le jour même.',
});

// ========== 6. Boss ==========
const boss = smission({
  id: 'sec-z3-boss', zone: 3, n: 6, minutes: 15, boss: true,
  title: '👑 La relève du télétravail',
  words: ['vpn', 'clientvpn'],
  variant: () => { const [a, b, c] = somePeople(3); return { nu: a, gone: b, stay: c }; },
  ticket: (v) => tk(v, CAT, 'Arrivée et départ en télétravail', `1) ${v.gone.full} est parti : coupe son VPN. 2) ${v.nu.full} le remplace : crée son accès (${v.nu.login}), télécharge son fichier, installe-le sur son portable (WireGuard) et vérifie que le tunnel marche. Attention : quelqu’un a coupé le serveur VPN pendant la maintenance de cette nuit…`, 'UniFi puis WireGuard.', 'Le nouveau est connecté, l’ancien ne peut plus entrer.'),
  intro: () => '🧭 Boss ! Tout le cycle du VPN : couper une clé, en créer une, l’installer, et vérifier. Si la poignée de main ne vient pas, cherche pourquoi côté serveur (il est peut-être coupé : interrupteur On/Off).',
  schema: () => flow([['🚫', 'Revoke', 'l’ancien'], ['🗝️', 'Add Client', 'le nouveau'], ['⚡', 'Serveur', 'On ?'], ['🤝', 'WireGuard', 'activé']], -1),
  kid: () => 'On retire l’accès de la personne partie, on crée celui de la nouvelle et on teste. Si aucun client ne se connecte, on vérifie d’abord que le serveur VPN est bien activé. On ne donne l’accès qu’après avoir vu la poignée de main.',
  compare: () => [
    ['⚡', 'Serveur Off', 'Le serveur VPN est désactivé : personne ne peut se connecter.'],
    ['🔑', 'Nouvelle clé', 'Un nouveau fichier .conf pour la nouvelle personne.'],
    ['🤝', 'Poignée de main', 'La preuve que la connexion marche.'],
  ],
  paths: (v) => paths('uf', [`VPN › ${v.gone.login} › Revoke`, `Add Client › ${v.nu.login} › ⬇ .conf`, 'Serveur : On', `WireGuard › Importer › ${v.nu.login}.conf › Activer`]),
  sim(v, S) { const uf = ufModel({ vpn: { server: { ...SERVER, on: false }, clients: [{ name: v.gone.login, ip: '192.168.50.2', on: true }, { name: v.stay.login, ip: '192.168.50.3', on: true }] } }); S.st.uf = uf; return secSim(S, { uf, vpnCheck: vpnCheck(S) }); },
  objectives: [openSite('uf'),
    state((v) => `Révoque ${v.gone.login} (et garde ${v.stay.login}).`, (v) => `VPN › ${v.gone.login} › Revoke.`, (st, v) => st.uf.vpn.clients.some((c) => c.name === v.gone.login && !c.on) && st.uf.vpn.clients.some((c) => c.name === v.stay.login && c.on)),
    evt((v) => `Crée le client ${v.nu.login} et télécharge son .conf.`, (v) => `Add Client › ${v.nu.login} › ⬇ .conf.`, 'uf-vpn-dl', (e, v) => e.name === v.nu.login),
    evt('Sur le portable : importe son fichier dans WireGuard.', 'WireGuard › Importer un tunnel depuis un fichier.', 'wg-import', (e, v) => e.name === v.nu.login),
    evt('Active son tunnel avec succès (poignée de main).', 'Rallume le serveur (On) dans UniFi, puis WireGuard › Activer.', 'wg-on', (e, v) => e.ok && e.name === v.nu.login, 'Pas de poignée de main ? Regarde l’interrupteur On/Off du serveur VPN dans UniFi.')],
  lesson: () => ['Revoke l’ancien.', 'Une clé neuve pour le nouveau.', 'Vérifier : poignée de main.'],
  flemme: () => 'Serveur activé, ancienne clé retirée, nouvelle testée.',
});

export const SEC_Z3 = [tunnel, serveur, client, pc, depart, boss];
