// Île Réseau · Zone 4 · « Un réseau à part pour les téléphones »
// On part du bureau du PC : on ouvre la console UniFi Network dans Edge (favori, ou ⊞ + R et son adresse),
// on trouve soi-même les ports des téléphones, on crée le réseau « Voix » (VLAN) et on y met ces ports.
import { mission } from '../engine.js';
import { vlanSchema } from '../schema.js';
import { unifi } from '../sim/unifi.js';
import { netPC } from '../sim/netpc.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { people, lanNet, officeWorld, deskCoach } from './common.js';
import { h, pick, rint } from '../ui.js';

const GREEN = '#27b36a', BLUE = '#006fff';
const isVoice = (name) => /^voix$/i.test((name || '').trim());
const consoleOk = (via, route) => (route === 'clic' ? via === 'fav' : via === 'run' || via === 'bar');

export default mission({
  id: 'reseau-z4-vlan',
  island: 'reseau', zone: 7, n: 2, minutes: 9,
  title: 'Un réseau à part pour les téléphones',
  words: ['vlan', 'switch', 'poe', 'unifi'],

  variant() {
    const [boss] = people(1), n = lanNet(), vlan = pick([20, 30, 40]), p0 = pick([4, 5]);
    return { boss, ...n, ip: n.free(100, 199), vlan, voiceGw: `192.168.${vlan}.1`, phonePorts: [p0, p0 + 1, p0 + 2], ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.boss.full, service: 'Direction', category: 'Réseau › Switch / VLAN',
    subject: 'Réseau séparé pour les nouveaux téléphones',
    message: ['Bonjour, le prestataire a branché 3 téléphones IP sur le switch du bureau. Il demande qu’ils soient dans un réseau à part, appelé « Voix ». Voici ses consignes (il n’a pas noté les ports, désolé) :', fiche(v)],
    short: 'Crée le réseau « Voix » et mets les ports des téléphones dedans.',
    solved: `Les téléphones sont dans leur propre réseau (VLAN ${v.vlan}).`,
  }),
  intro: () => '🧭 Ici, on règle le réseau depuis la console UniFi, dans le navigateur. Tu pars du bureau de ton PC.',
  schema: (v, st) => {
    const done = st.portsOk;
    const nets = [{ name: 'Default', vlan: 1, color: GREEN, subnet: `${v.net}.0/24 (les PC)` }, { name: 'Voix', vlan: v.vlan, color: BLUE, subnet: `192.168.${v.vlan}.0/24 (les téléphones)` }];
    return vlanSchema({
      gwLabel: 'Cloud Gateway Ultra', nets: done ? nets : [nets[0], { ...nets[1], name: 'Voix (à créer)' }],
      devices: [
        { kind: 'pc', name: 'PC 1', port: 1, net: 0 }, { kind: 'pc', name: 'PC 2', port: 2, net: 0 },
        ...v.phonePorts.map((p, i) => ({ kind: 'phone', name: st.foundPorts ? `Tél. ${i + 1}` : 'Tél. port ?', port: st.foundPorts ? p : '?', net: done ? 1 : 0 })),
      ],
    });
  },
  kid: () => 'Un VLAN (Virtual LAN) coupe un switch en plusieurs réseaux séparés, comme si on avait plusieurs switchs dans un seul boîtier. Au bureau, on met les téléphones dans un VLAN et les PC dans un autre : plus clair, plus sûr, et la voix peut passer en priorité. Panne typique : un appareil branché sur un port du mauvais VLAN n’a pas la bonne adresse et ne trouve plus ses serveurs.',
  compare: (v) => [
    ['🔢', 'Le VLAN', `Un réseau à part, avec son numéro. Les PC sont dans le VLAN 1, les téléphones iront dans le VLAN ${v.vlan}.`],
    ['🔌', 'Le switch et ses ports', 'Le boîtier où arrivent les câbles. Chaque prise (un port) a un numéro : 1, 2, 3…'],
    ['🏷️', 'Le « Native VLAN » d’un port', 'Le réseau donné à l’appareil branché sur ce port. Réglage dans Port Manager.'],
    ['🚪', 'La passerelle du réseau Voix', 'L’adresse du routeur dans ce VLAN. Par habitude, on prend le n° 1 : 192.168.x.1.'],
    ['🎛️', 'La console UniFi', 'Le site web qui sert à régler les switchs, les bornes et la passerelle.'],
  ],
  paths: () => [
    { goal: '1. Ouvrir la console UniFi', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori ★ UniFi Network'], raccourci: ['⊞ Windows + R', 'taper https:// suivi de l’adresse de la passerelle', 'OK'] },
    { goal: '2. Trouver les ports des téléphones', clic: ['Client Devices (3ᵉ icône à gauche)', 'colonne « Uplink »'], raccourci: 'pas de raccourci : on clique' },
    { goal: '3. Créer le réseau « Voix »', clic: ['Settings (roue dentée)', 'Networks', 'New Virtual Network', 'Advanced : Manual', 'VLAN ID', 'Add Network'], raccourci: 'pas de raccourci : on clique' },
    { goal: '4. Mettre les ports dans « Voix »', clic: ['UniFi Devices (2ᵉ icône)', 'Switch bureau', 'Port Manager', 'touche les ports', 'Native VLAN : Voix', 'Apply Changes'], raccourci: 'pas de raccourci : on clique' },
  ],
  notes: () => [
    'Aujourd’hui, tout le monde est dans le même réseau, « Default » (VLAN 1).',
    'On va créer un 2ᵉ réseau, « Voix », avec son propre numéro de VLAN et ses propres adresses.',
    'Le prestataire n’a pas noté les ports des téléphones : tu les trouveras dans la console, dans la liste des appareils branchés.',
  ],
  start: () => 'Aller sur mon PC →',
  where: () => 'Sur ton PC · tu pars du bureau',
  memo: (v) => fiche(v),

  sim(v, S) {
    const ports = {};
    for (let p = 1; p <= 8; p++) ports[p] = { network: 'Default', poe: true };
    const model = {
      site: 'Bureau', gatewayName: 'Cloud Gateway Ultra',
      networks: [{ name: 'Default', vlan: 1, gw: v.gw, prefix: 24, dhcp: true }],
      devices: [
        { id: 'gw', name: 'Passerelle', model: 'Cloud Gateway Ultra', ip: v.gw, type: 'gateway' },
        { id: 'sw', name: 'Switch bureau', model: 'USW Lite 8 PoE', ip: `${v.net}.2`, type: 'switch', ports: 8 },
      ],
      ports,
      clients: [
        { name: 'PC-COMPTA-01', kind: 'pc', port: 1, host: 101 }, { name: 'PC-COMPTA-02', kind: 'pc', port: 2, host: 102 },
        ...v.phonePorts.map((p, i) => ({ name: `Yealink T54W (${['accueil', 'compta', 'direction'][i]})`, kind: 'phone', port: p, host: 21 + i })),
      ],
    };
    S.st.model = model;
    const uf = unifi({ S, model, start: 'dashboard' });
    const consoleUrl = `https://${v.gw}`;
    const web = edge({
      S,
      sites: [{ id: 'unifi', title: 'UniFi Network', url: consoleUrl, el: uf.el, match: (u) => u === cleanUrl(v.gw) || u === 'unifi.ui.com' }],
      favorites: [{ label: 'UniFi Network', url: consoleUrl }, { label: 'Intranet', url: 'intranet.entreprise.local' }],
    });
    const pc = { host: 'PC-TECH-01', user: 'technicien', mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [] };
    // ⊞ + R accepte aussi une adresse web : elle s'ouvre dans Edge.
    let net = null;
    const runAny = (text) => {
      if (!/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/i.test(text.trim())) return false;
      net.desk.show('edge', 'run'); web.go(text, 'run');
      return true;
    };
    net = netPC({ S, pc, world: officeWorld(v), show: ['cmd'], desk: { runAny }, extraApps: [web.app] });
    return net.el;
  },
  react(e, v, st, S) {
    const m = st.model, r = v.route;
    if (!st.consoleOk && ['sh-start', 'sh-run-open', 'sh-run'].includes(e.type)) {
      if (e.type === 'sh-start' && r === 'clic') S.coach('Le menu Démarrer est ouvert : touche « Microsoft Edge ».');
      if (e.type === 'sh-run-open') S.coach(r === 'clic' ? 'Exécuter, c’est le chemin des raccourcis. Aujourd’hui, on clique : passe par Edge et ses favoris.' : 'Tape https:// suivi de l’adresse de la passerelle, puis OK. (Pas d’adresse ? Tape d’abord cmd, puis ipconfig.)');
      if (e.type === 'sh-run' && !e.ok) S.coach(`Windows ne connaît pas « ${e.text} ». Une adresse web commence par https://`);
      return;
    }
    if (e.type === 'app-open' && e.id === 'edge' && !st.consoleOk && e.via !== 'run' && e.via !== 'taskbar') S.coach(r === 'clic' ? 'Voici Edge. Dans la barre des favoris (sous l’adresse), touche « ★ UniFi Network ».' : 'Aujourd’hui, on s’entraîne au raccourci : ferme Edge (✕), puis ⊞ Windows + R et l’adresse de la console.');
    if (e.type === 'app-open' && e.id === 'cmd' && e.via !== 'taskbar' && !st.consoleOk) S.coach('La console UniFi est sur la passerelle. Tape ipconfig et lis la « Passerelle par défaut ».');
    if (e.type === 'ipconfig' && !st.consoleOk) S.coach(r === 'raccourci' ? 'Voilà l’adresse de la passerelle ✓ Maintenant : ⊞ Windows + R, tape https:// suivi de cette adresse, puis OK.' : 'Voilà l’adresse de la passerelle. Mais aujourd’hui, on passe par le favori d’Edge.');
    if (e.type === 'web-go' && !e.ok) S.coach('Edge ne trouve pas cette adresse. La console est sur la passerelle : https:// suivi de l’adresse de la « Passerelle par défaut » (ipconfig).');
    if (e.type === 'web-go' && e.ok && e.site === 'unifi' && !st.consoleOk) {
      if (consoleOk(e.via, r)) { st.consoleOk = true; S.coach('Tu es dans la console UniFi ✓ D’abord, trouve où sont branchés les téléphones : « Client Devices » (3ᵉ icône à gauche).'); }
      else S.coach(r === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne en cliquant : utilise le favori « ★ UniFi Network ».' : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ferme Edge, puis ⊞ Windows + R et l’adresse.');
      return;
    }
    if (e.type === 'uf-clients' && st.consoleOk && !st.foundPorts) { st.foundPorts = true; S.coach('Regarde la colonne « Uplink » des Yealink : ce sont les numéros de port des téléphones. Retiens-les !'); return; }
    if (e.type === 'uf-new-network') S.coach('Le nom, puis la passerelle : le n° 1 du réseau Voix. Pour le numéro de VLAN, passe « Advanced » sur « Manual ».');
    if (e.type === 'uf-net-created') {
      st.netOk = netOk(e, v);
      if (st.netOk) S.coach('Le réseau « Voix » existe ✓ Maintenant, va dans « UniFi Devices » (2ᵉ icône à gauche) et ouvre le switch.');
      else S.coach(`Ce réseau ne correspond pas aux consignes (${netProblem(e, v)}). Supprime-le avec 🗑 et recommence.`);
    }
    if (e.type === 'uf-net-deleted') st.netOk = m.networks.some((n) => netOk(n, v));
    if (e.type === 'uf-ports') S.coach(st.netOk ? 'Touche les ports des téléphones (ceux trouvés dans Client Devices), puis choisis le réseau « Voix ».' : 'Il faut d’abord créer le réseau « Voix » (Settings › Networks).');
    if (e.type === 'uf-clients' && st.portsOk) S.coach(`Bravo : les PC restent en ${v.net}.x, les téléphones ont maintenant une adresse en 192.168.${v.vlan}.x.`);
    if (e.type === 'uf-ports-applied') {
      st.portsOk = portsOk(m, v);
      const pcMoved = [1, 2].some((p) => m.ports[p].network !== 'Default');
      const missing = v.phonePorts.filter((p) => !isVoice(m.ports[p].network)).length;
      S.coach(st.portsOk ? 'Les ports des téléphones sont dans « Voix » ✓ Regarde maintenant « Client Devices » (3ᵉ icône).'
        : pcMoved ? 'Attention : les ports 1 et 2 sont ceux des PC. Ils doivent rester dans « Default ».' : `Il manque encore ${missing} téléphone${missing > 1 ? 's' : ''}. Revérifie les numéros dans « Client Devices » › Uplink.`);
    }
  },
  objectives: [
    {
      text: (v) => (v.route === 'clic' ? 'Ouvre la console UniFi en cliquant : Edge › favori.' : 'Ouvre la console UniFi avec ⊞ Windows + R et son adresse.'),
      solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Microsoft Edge › dans la barre des favoris : « ★ UniFi Network ».' : `⊞ Windows + R › https://${v.gw} › OK. (L’adresse = la passerelle, lue avec ipconfig.)`),
      hints: [(v) => (v.route === 'clic' ? 'Le navigateur Edge est dans le menu Démarrer (et sur le bureau).' : 'La console UniFi est installée sur la passerelle (la box UniFi). Son adresse : ⊞ + R › cmd › ipconfig, ligne « Passerelle par défaut ».'),
        (v) => (v.route === 'clic' ? 'Dans Edge, sous la barre d’adresse, il y a la barre des favoris : « ★ UniFi Network ».' : '⊞ Windows + R, puis tape https:// suivi de l’adresse de la passerelle, puis OK.')],
      done: (e, v) => e.type === 'web-go' && e.ok && e.site === 'unifi' && consoleOk(e.via, v.route),
    },
    {
      text: 'Trouve sur quels ports sont branchés les téléphones.',
      solution: (v) => `3ᵉ icône à gauche (Client Devices) › colonne Uplink : ports ${v.phonePorts.join(', ')}.`,
      hints: ['Les appareils branchés sont dans « Client Devices » : la 3ᵉ icône du menu de gauche.', 'La colonne « Uplink » (branché sur) donne le numéro du port de chaque appareil. Les téléphones s’appellent « Yealink ».'],
      done: (e, v, st) => e.type === 'uf-clients' && st.consoleOk,
    },
    {
      text: 'Crée le réseau « Voix » avec le bon VLAN.',
      solution: (v) => `Settings (roue dentée) › Networks › New Virtual Network : nom « Voix », passerelle ${v.voiceGw} /24, Advanced › Manual › VLAN ID ${v.vlan} › Add Network.`,
      hints: ['Les réglages sont dans « Settings » : la roue dentée, en bas du menu de gauche. Puis « Networks » › « New Virtual Network ».', (v) => `La passerelle = le n° 1 du réseau 192.168.${v.vlan}. Pour le numéro de VLAN, passe « Advanced » sur « Manual ».`],
      done: (e, v, st) => !!st.netOk,
    },
    {
      text: 'Ouvre le switch et son « Port Manager ».',
      solution: '2ᵉ icône à gauche (UniFi Devices) › « Switch bureau » › onglet « Port Manager ».',
      hints: ['Les switchs sont dans « UniFi Devices » : la 2ᵉ icône du menu de gauche.', 'Touche « Switch bureau », puis l’onglet « Port Manager ».'],
      done: (e) => e.type === 'uf-ports',
    },
    {
      text: 'Mets les ports des téléphones dans « Voix », puis applique.',
      solution: (v) => `Touche les ports ${v.phonePorts.join(', ')} › Native VLAN : Voix › Apply Changes.`,
      hints: ['Ce sont les ports trouvés dans « Client Devices » (colonne Uplink). Tu peux en toucher plusieurs.', 'Dans « Native VLAN / Network », choisis « Voix », puis « Apply Changes ».'],
      done: (e, v, st) => e.type === 'uf-ports-applied' && st.portsOk,
    },
    {
      text: 'Vérifie que les téléphones ont une adresse du réseau Voix.',
      solution: '3ᵉ icône à gauche (Client Devices) : les téléphones sont dans « Voix ».',
      hints: ['Retourne dans « Client Devices » : la 3ᵉ icône du menu de gauche.', (v) => `Les téléphones doivent avoir une adresse en 192.168.${v.vlan}.x.`],
      done: (e, v, st) => e.type === 'uf-clients' && st.portsOk && e.list.filter((x) => x.kind === 'phone').every((x) => isVoice(x.network)),
    },
  ],
  quizzes: [
    {
      after: 2,
      q: () => 'Un VLAN, c’est quoi ?',
      options: () => [
        { t: 'Un réseau séparé, qui passe par les mêmes câbles et le même switch', ok: true, f: 'Oui ! Les deux réseaux partagent le même switch, mais ils ne se parlent pas, sauf si la passerelle l’autorise.' },
        { t: 'Un câble spécial pour les téléphones', f: 'Non : les téléphones utilisent les mêmes câbles réseau. Le VLAN est un réglage, pas un câble.' },
        { t: 'Un deuxième switch qu’il faut acheter', f: 'Justement, pas besoin ! Le VLAN permet d’avoir plusieurs réseaux sur UN seul switch.' },
      ],
    },
    {
      after: 4,
      q: () => 'Pourquoi mettre les téléphones dans un réseau à part ?',
      options: () => [
        { t: 'Pour que la voix ne soit pas gênée par le reste, et pour la sécurité', ok: true, f: 'Exactement. La voix a besoin d’un couloir calme (pas de coupure pendant un appel), et un réseau séparé limite les dégâts en cas de problème.' },
        { t: 'Parce que les téléphones ne savent pas utiliser le réseau Default', f: 'Ils sauraient, mais ce serait moins bien : la voix serait mélangée avec les gros téléchargements des PC.' },
        { t: 'Pour que les téléphones aillent plus vite sur internet', f: 'Ce n’est pas le but : un téléphone a besoin d’un réseau stable, pas d’internet rapide.' },
      ],
    },
  ],
  lesson: (v) => [
    'La console UniFi s’ouvre dans le navigateur, à l’adresse de la passerelle (ou par un favori).',
    `Client Devices › Uplink dit sur quel port est chaque appareil. Settings › Networks › New Virtual Network : un nom, la passerelle (n° 1 du réseau) et le VLAN (${v.vlan}) en « Manual ».`,
    'UniFi Devices › le switch › Port Manager : chaque port a son « Native VLAN ». On vérifie dans Client Devices.',
  ],
  flemme: () => 'Edge › console UniFi → Client Devices (Uplink = ports) → Settings › Networks › New Virtual Network (VLAN en Manual) → Switch › Port Manager › Native VLAN.',
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 Consignes du prestataire'),
    [['Nom du réseau', 'Voix'], ['VLAN ID', String(v.vlan)], ['Le réseau', `192.168.${v.vlan}.x /24`]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', {}, h('span', {}, 'Passerelle'), h('span', { class: 'q' }, '? le n° 1 de ce réseau')),
    h('div', {}, h('span', {}, 'Ports des téléphones'), h('span', { class: 'q' }, '? à trouver dans UniFi')));
}
const netOk = (n, v) => isVoice(n.name) && n.vlan === v.vlan && n.gw === v.voiceGw && n.prefix === 24;
function netProblem(n, v) {
  if (!isVoice(n.name)) return 'le nom doit être « Voix »';
  if (n.vlan !== v.vlan) return n.manual ? `VLAN ${n.vlan} au lieu de ${v.vlan}` : `en « Auto », UniFi a choisi le VLAN ${n.vlan} au lieu de ${v.vlan}`;
  if (n.gw !== v.voiceGw) return `la passerelle doit être le n° 1 du réseau 192.168.${v.vlan}`;
  return 'la taille doit être /24';
}
function portsOk(m, v) {
  const voice = m.networks.find((n) => netOk(n, v));
  return !!voice && v.phonePorts.every((p) => m.ports[p].network === voice.name) && [1, 2].every((p) => m.ports[p].network === 'Default');
}
