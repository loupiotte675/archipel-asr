// Île Sécurité · Zone 1 · Le pare-feu Windows : les profils, laisser passer le ping, ouvrir un port, limiter l'étendue,
// fermer une porte oubliée, et le boss « le serveur de l'appli métier ». Outil : wf.msc.
import { pick, rint, flow, exObj, smission, secSim, pcModel, openWf, evt, state, tk, paths } from './sec-common.js';

const CAT = 'Le pare-feu Windows';
const ICMP = 'Partage de fichiers et d’imprimantes (Demande d’écho - Trafic entrant ICMPv4)';
const APPS = [['Gestion Stock', 8443], ['Planning Atelier', 5000], ['Caisse Centrale', 9100 + 343], ['Badgeuse', 8081]];
const ruleOf = (st, name) => st.pc.rules.find((r) => r.name === name);
const vncRule = () => ({ name: 'VNC Server (TCP-Entrée)', group: '', dir: 'in', profiles: ['domain', 'private', 'public'], on: true, action: 'Autoriser', proto: 'TCP', port: '5900', remote: 'Toute' });
const portOk = (r, port) => r && r.dir === 'in' && r.on && r.action === 'Autoriser' && String(r.port).split(',').includes(String(port)) && r.proto === 'TCP';

// ========== 1. Les profils ==========
const profils = smission({
  id: 'sec-z1-profils', zone: 1, n: 1, minutes: 9,
  title: 'Trois maisons, trois règlements',
  words: ['profilreseau', 'regleentrante'],
  variant: () => ({ net: pick([['domain', 'Domaine'], ['private', 'Privé'], ['public', 'Public']]) }),
  ticket: (v) => tk(v, CAT, 'Quel profil réseau ?', 'Sur ce PC, quel profil du pare-feu est actif en ce moment (Domaine, Privé ou Public) ? Regarde aussi la liste des règles de trafic entrant.', 'Lire la vue d’ensemble de wf.msc.', 'On connaît le profil actif.'),
  intro: () => '🧭 La console « Pare-feu Windows Defender avec fonctions avancées » (wf.msc) montre tout : la vue d’ensemble des trois profils (lequel est actif), puis les règles de trafic entrant (ce qui a le droit d’ENTRER sur le PC) et sortant (ce qui a le droit de SORTIR). Par défaut : tout ce qui entre est bloqué, sauf s’il existe une règle ; tout ce qui sort est autorisé.',
  schema: () => flow([['🌍', 'Réseau', 'arrive'], ['🧱', 'Pare-feu', 'règle ?'], ['✅', 'Autorisé', 'ou ⛔ bloqué']], -1),
  kid: () => 'Le pare-feu Windows filtre les connexions qui arrivent sur le PC. Il a trois profils, et Windows choisit selon le réseau. Une règle créée pour le domaine ne marche pas sur un réseau public. C’est une cause fréquente de « ça marche au bureau mais pas ailleurs ».',
  compare: () => [
    ['🏢', 'Domaine', 'Le PC voit le serveur Active Directory (AD), l’annuaire de l’entreprise.'],
    ['🏠', 'Privé', 'Un réseau déclaré de confiance, comme à la maison.'],
    ['📶', 'Public', 'Tout autre réseau. Le plus strict.'],
  ],
  paths: () => paths('wf', ['Vue d’ensemble : le profil « (actif) »', 'Règles de trafic entrant']),
  sim(v, S) { return secSim(S, { pc: pcModel({ net: v.net[0] }), exs: [{ id: 'q', kind: 'choose', title: '🧱 Le profil actif', questions: [{ q: 'Quel profil est actif sur ce PC ?', options: [['Domaine', 'domain'], ['Privé', 'private'], ['Public', 'public']].map(([t, k]) => (k === v.net[0] ? { t, ok: true } : { t, f: 'Regarde la vue d’ensemble : le profil marqué « (actif) ».' })) }] }] }); },
  objectives: [openWf(), exObj('q', 'Quel profil est actif ?', (v) => v.net[1]), evt('Ouvre les règles de trafic entrant.', 'Arbre de gauche › Règles de trafic entrant.', 'wf-node', (e) => e.node === 'in')],
  lesson: () => ['wf.msc = le pare-feu en détail.', 'Entrant bloqué par défaut.', 'Sortant autorisé par défaut.'],
  flemme: () => 'Domaine, privé, public : wf.msc montre le profil actif.',
});

// ========== 2. Le ping ==========
const ping = smission({
  id: 'sec-z1-ping', zone: 1, n: 2, minutes: 9,
  title: 'Répondre « présent »',
  words: ['icmp'],
  ticket: (v) => tk(v, CAT, 'Le PC ne répond pas au ping', 'Notre outil de supervision fait un ping sur chaque PC pour savoir s’il est allumé. Celui-ci ne répond jamais, alors qu’il marche. Laisse-le répondre au ping, sans ouvrir autre chose.', 'Activer la règle « Demande d’écho ».', 'Le PC répond au ping.'),
  intro: () => '🧭 Le ping utilise ICMP, un petit message de test (« tu es là ? » / « oui »). Windows le bloque par défaut en entrée. Pas besoin de créer une règle : elle existe déjà, désactivée. C’est une règle prédéfinie du groupe « Partage de fichiers et d’imprimantes » : « Demande d’écho - Trafic entrant ICMPv4 ». On l’active (clic dessus › Activer la règle), ou par Nouvelle règle › Prédéfinie.',
  schema: () => flow([['📡', 'Supervision', 'ping'], ['🧱', 'Pare-feu', 'règle ICMPv4'], ['🙋', 'PC', 'répond']], -1),
  kid: () => 'Le ping envoie un message court pour vérifier qu’un appareil répond. Le pare-feu Windows peut le bloquer en entrée. Le PC paraît alors éteint alors qu’il marche. On active la règle « Demande d’écho », seulement pour le profil utile.',
  compare: () => [
    ['📡', 'Ping', 'La commande ping : test de base du réseau.'],
    ['✅', 'Demande d’écho', 'La règle entrante qui laisse le PC répondre (ICMPv4).'],
    ['🔇', 'Règle désactivée', '« Délai d’attente dépassé », même si le PC est allumé.'],
  ],
  paths: () => paths('wf', ['Règles de trafic entrant', 'Demande d’écho - Trafic entrant ICMPv4', 'Activer la règle']),
  sim(v, S) { return secSim(S, { pc: pcModel() }); },
  objectives: [openWf(), state('Active la règle « Demande d’écho » (ICMPv4) en entrée.', 'Règles de trafic entrant › Partage de fichiers… (Demande d’écho - Trafic entrant ICMPv4) › Activer la règle.', (st) => ruleOf(st, ICMP)?.on && ruleOf(st, ICMP).action === 'Autoriser', 'Dans les règles de trafic entrant, cherche « Demande d’écho ».')],
  lesson: () => ['Ping = ICMP.', 'Bloqué par défaut.', 'Activer la règle prédéfinie, pas en créer une.'],
  flemme: () => 'Règle entrante « Demande d’écho ».',
});

// ========== 3. Ouvrir un port ==========
const port = smission({
  id: 'sec-z1-port', zone: 1, n: 3, minutes: 11,
  title: 'Une porte pour l’appli',
  words: ['regleentrante', 'port'],
  variant: () => { const [app, p] = pick(APPS); return { app, p }; },
  ticket: (v) => tk(v, CAT, `Installer ${v.app} sur le poste serveur`, `On installe le logiciel « ${v.app} » sur ce PC. Les autres postes s’y connectent sur le port TCP ${v.p}. Ouvre ce port en entrée, nommé « ${v.app} », UNIQUEMENT sur le réseau du domaine (pas en public).`, 'Nouvelle règle de type Port.', 'Les postes du bureau joignent l’appli.'),
  intro: () => '🧭 Pour laisser entrer une application, on crée une règle de trafic entrant : Nouvelle règle… › Port › TCP + le numéro › Autoriser la connexion › les profils › un nom clair. Les profils comptent : une appli du bureau n’a rien à faire ouverte sur le Wi-Fi d’un hôtel. On coche seulement « Domaine ».',
  schema: () => flow([['📋', 'Type', 'Port'], ['🔢', 'TCP', 'le numéro'], ['✅', 'Autoriser', ''], ['🏢', 'Domaine', 'seulement'], ['🏷️', 'Nom', 'clair']], -1),
  kid: () => 'Une application qui reçoit des connexions écoute sur un numéro de port. Si aucune règle ne l’autorise, le pare-feu bloque et les autres PC ne peuvent pas s’y connecter. On crée une règle entrante pour ce port, et seulement pour le réseau du bureau.',
  compare: () => [
    ['🔢', 'Port', 'Le numéro sur lequel l’application écoute, en TCP ou en UDP.'],
    ['✅', 'Autoriser', 'La règle laisse entrer ce trafic.'],
    ['🏢', 'Profil Domaine', 'La règle ne s’applique qu’au bureau.'],
  ],
  paths: (v) => paths('wf', ['Règles de trafic entrant', 'Nouvelle règle…', `Port › TCP › ${v.p}`, 'Autoriser la connexion', 'Domaine seulement', `Nom : ${v.app}`]),
  sim(v, S) { return secSim(S, { pc: pcModel() }); },
  objectives: [openWf(),
    state((v) => `Crée la règle entrante « ${v.app} » : TCP ${v.p}, autorisée.`, (v) => `Nouvelle règle… › Port › TCP › ${v.p} › Autoriser › … › Nom : ${v.app}.`, (st, v) => st.pc.rules.some((r) => r.name.toLowerCase() === v.app.toLowerCase() && portOk(r, v.p)), 'Clique sur « Règles de trafic entrant », puis « Nouvelle règle… » à droite.'),
    state('Elle ne doit s’appliquer qu’au profil Domaine.', 'Étape Profil : coche seulement Domaine.', (st, v) => st.pc.rules.some((r) => r.name.toLowerCase() === v.app.toLowerCase() && portOk(r, v.p) && r.profiles.length === 1 && r.profiles[0] === 'domain'), 'À l’étape « Profil », décoche Privé et Public. (Si c’est raté : supprime la règle et recommence.)')],
  lesson: () => ['Nouvelle règle › Port.', 'Le bon protocole et le bon numéro.', 'Le profil le plus petit.'],
  flemme: () => 'Nouvelle règle › Port › TCP › Autoriser › Domaine.',
});

// ========== 4. L'étendue ==========
const portee = smission({
  id: 'sec-z1-portee', zone: 1, n: 4, minutes: 10,
  title: 'Seulement le serveur',
  words: ['portee'],
  variant: () => { const [app, p] = pick(APPS); return { app, p, ip: `192.168.10.${rint(11, 29)}` }; },
  ticket: (v) => tk(v, CAT, 'Règle trop ouverte', `La règle « ${v.app} » (TCP ${v.p}) accepte tout le monde. Seul le serveur SRV-APP01 (${v.ip}) a besoin de venir sur ce port : limite la règle à cette adresse.`, 'Propriétés › Étendue › Adresse IP distante.', 'Seul le serveur passe.'),
  intro: () => '🧭 Une règle a une « étendue » : les adresses IP distantes qui ont le droit de l’utiliser. Par défaut : « Toute adresse IP ». Si un seul serveur en a besoin, on limite : Propriétés de la règle (double-clic) › onglet Étendue › Adresse IP distante › « Ces adresses IP » › l’adresse du serveur. Moins de monde = moins de risques.',
  schema: () => flow([['🧱', 'Règle', 'un port'], ['🎯', 'Étendue', 'adresse distante'], ['🖥️', 'SRV-APP01', 'seul autorisé']], -1),
  kid: () => 'Une règle de pare-feu peut accepter tout le monde, ou seulement certaines adresses. Si seul un serveur doit se connecter, on met son adresse IP dans l’étendue de la règle. Un autre PC infecté ne pourra pas utiliser ce port.',
  compare: () => [
    ['🌍', 'Toute adresse', 'Le réglage par défaut : trop large.'],
    ['🎯', 'Ces adresses IP', 'Onglet Étendue › Adresse IP distante.'],
    ['🔒', 'Moindre privilège', 'On n’autorise que ce qui est nécessaire.'],
  ],
  paths: (v) => paths('wf', ['Règles de trafic entrant', `${v.app}`, 'Propriétés', 'Étendue › Ces adresses IP', v.ip]),
  sim(v, S) { const pc = pcModel(); pc.rules.unshift({ name: v.app, group: '', dir: 'in', profiles: ['domain'], on: true, action: 'Autoriser', proto: 'TCP', port: String(v.p), remote: 'Toute' }); return secSim(S, { pc }); },
  objectives: [openWf(), evt((v) => `Ouvre les propriétés de la règle « ${v.app} ».`, 'Règles de trafic entrant › clic sur la règle › Propriétés.', 'wf-props', (e, v) => e.name === v.app, 'Clique sur la règle, puis « Propriétés » à droite (ou double-clic).'),
    state((v) => `Limite l’adresse IP distante à ${v.ip}.`, (v) => `Étendue › Ces adresses IP : ${v.ip} › OK.`, (st, v) => ruleOf(st, v.app)?.remote === v.ip && ruleOf(st, v.app).on)],
  lesson: () => ['Étendue = qui peut utiliser la règle.', 'Limiter à l’adresse qui en a besoin.', 'Moindre privilège.'],
  flemme: () => 'Propriétés de la règle › Étendue › l’adresse du serveur.',
});

// ========== 5. La porte oubliée ==========
const vnc = smission({
  id: 'sec-z1-vnc', zone: 1, n: 5, minutes: 9,
  title: 'La porte de derrière',
  words: ['parefeuwin'],
  ticket: (v) => tk(v, CAT, 'Audit : port 5900 ouvert', 'L’audit a trouvé un port 5900 ouvert sur ce PC (un vieux logiciel de prise en main « VNC », remplacé depuis par NinjaOne). Ferme ce port, sans toucher au reste.', 'Désactiver la règle VNC.', 'Le port 5900 est fermé.'),
  intro: () => '🧭 Une vieille règle oubliée laisse un accès dont personne ne s’occupe : un logiciel désinstallé laisse parfois sa règle ouverte, sur TOUS les profils. On la repère (nom, port, profil « Tout »), puis on la désactive (on peut la réactiver si besoin) ou on la supprime. On ne touche pas aux autres règles qui servent encore.',
  schema: () => flow([['🔍', 'Repérer', 'port 5900'], ['⛔', 'Désactiver', 'ou supprimer'], ['✅', 'Le reste', 'intact']], -1),
  kid: () => 'VNC est un outil de prise en main à distance, sur le port 5900. Une ancienne règle l’autorise encore alors que plus personne ne l’utilise. C’est un accès possible pour un pirate. On désactive d’abord la règle, puis on la supprime si rien ne casse.',
  compare: () => [
    ['🔎', 'Règle oubliée', 'Visible dans wf.msc › Règles de trafic entrant.'],
    ['⛔', 'Désactiver', 'La règle ne s’applique plus, mais on peut la remettre.'],
    ['🗑️', 'Supprimer', 'Définitif, quand on est sûr.'],
  ],
  paths: () => paths('wf', ['Règles de trafic entrant', 'VNC Server (TCP-Entrée)', 'Désactiver la règle']),
  sim(v, S) { const pc = pcModel(); pc.rules.splice(2, 0, vncRule()); return secSim(S, { pc }); },
  objectives: [openWf(), state('Ferme le port 5900 (désactive ou supprime la règle VNC).', 'Règles de trafic entrant › VNC Server (TCP-Entrée) › Désactiver la règle.', (st) => !st.pc.rules.some((r) => r.port === '5900' && r.on)),
    state('Les autres règles (bureau à distance, partage de fichiers) restent comme avant.', 'Ne touche qu’à la règle VNC.', (st) => ruleOf(st, 'Bureau à distance - Mode utilisateur (TCP-Entrée)')?.on && ruleOf(st, 'Partage de fichiers et d’imprimantes (SMB-Entrée)')?.on && !st.pc.rules.some((r) => r.port === '5900' && r.on))],
  lesson: () => ['Les vieilles règles = des trappes.', 'Désactiver (réversible) ou supprimer.', 'Ne toucher qu’au nécessaire.'],
  flemme: () => 'Règle inutile : désactiver, puis supprimer.',
});

// ========== 6. Boss ==========
const boss = smission({
  id: 'sec-z1-boss', zone: 1, n: 6, minutes: 14, boss: true,
  title: '👑 Le poste de l’appli métier',
  words: ['portee', 'icmp'],
  variant: () => { const [app, p] = pick(APPS); return { app, p, ip: `192.168.10.${rint(11, 29)}` }; },
  ticket: (v) => tk(v, CAT, `Préparer le poste de « ${v.app} »`, `Ce PC va héberger « ${v.app} » (TCP ${v.p}). 1) Ouvre ce port en entrée, nommé « ${v.app} », profil Domaine seulement, et uniquement pour le serveur ${v.ip}. 2) La supervision doit pouvoir le pinguer. 3) L’audit signale aussi un vieux VNC (port 5900) : ferme-le.`, 'Trois réglages de pare-feu.', 'Le poste est prêt et propre.'),
  intro: () => '🧭 Boss ! Tout le pare-feu Windows d’un coup : une règle de port bien limitée (profil + étendue), une règle prédéfinie à activer, et un port oublié à fermer.',
  schema: () => flow([['🚪', 'Port', 'Domaine + 1 IP'], ['🙋', 'Ping', 'ICMPv4'], ['⛔', 'VNC', 'fermé']], -1),
  kid: () => 'On règle le pare-feu d’un poste : autoriser le port de l’application pour un seul serveur, laisser répondre au ping, et désactiver l’ancienne règle VNC. Chaque règle doit préciser qui peut entrer et depuis quel réseau.',
  compare: () => [
    ['🎯', 'Étendue', 'Une seule adresse autorisée.'],
    ['🏢', 'Profil', 'Domaine seulement.'],
    ['⛔', '5900', 'Le port de VNC : règle à désactiver.'],
  ],
  paths: (v) => paths('wf', [`Nouvelle règle… › Port TCP ${v.p} › Autoriser › Domaine › ${v.app}`, `Propriétés › Étendue › ${v.ip}`, 'Demande d’écho ICMPv4 › Activer', 'VNC › Désactiver']),
  sim(v, S) { const pc = pcModel(); pc.rules.splice(3, 0, vncRule()); return secSim(S, { pc }); },
  objectives: [openWf(),
    state((v) => `Règle « ${v.app} » : TCP ${v.p}, Domaine seulement.`, (v) => `Nouvelle règle… › Port › TCP ${v.p} › Autoriser › Domaine › Nom : ${v.app}.`, (st, v) => st.pc.rules.some((r) => r.name.toLowerCase() === v.app.toLowerCase() && portOk(r, v.p) && r.profiles.join() === 'domain')),
    state((v) => `Limite-la au serveur ${v.ip}.`, (v) => `Propriétés › Étendue › Ces adresses IP : ${v.ip}.`, (st, v) => st.pc.rules.some((r) => r.name.toLowerCase() === v.app.toLowerCase() && portOk(r, v.p) && r.remote === v.ip)),
    state('Laisse passer le ping (règle prédéfinie).', 'Demande d’écho - Trafic entrant ICMPv4 › Activer la règle.', (st) => ruleOf(st, ICMP)?.on),
    state('Ferme le port 5900.', 'VNC Server (TCP-Entrée) › Désactiver la règle.', (st) => !st.pc.rules.some((r) => r.port === '5900' && r.on))],
  lesson: () => ['Port + profil + étendue.', 'Activer le prédéfini.', 'Fermer l’oublié.'],
  flemme: () => 'Port limité au serveur, ping, VNC désactivé.',
});

export const SEC_Z1 = [profils, ping, port, portee, vnc, boss];
