// Île Réseau · Zone 2 · Adresse MAC et ARP : lire une MAC, la retrouver avec ARP, reconnaître le fabricant,
// régler un conflit d'adresse IP, réserver une adresse dans UniFi. Chaque mission part du bureau Windows.
import { mission } from '../engine.js';
import { lan } from '../schema.js';
import { netPC } from '../sim/netpc.js';
import { places } from '../sim/hardware.js';
import { exercises } from '../sim/exercises.js';
import { unifi } from '../sim/unifi.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { OUI, vendorOf, sameMac, macFrom, macStyles, hex12, ouiSite } from '../sim/oui.js';
import { people, lanNet, officeWorld, office, openObj, deskCoach, viaOk, PATHS, de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const NETP = PATHS.net, CMDP = PATHS.cmd;
const SAM = 'Sam Durand (ton chef d’équipe)';
const MACSITE = 'macvendors.com';
export const UNIFI_P = { goal: 'Ouvrir la console UniFi', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori « ★ UniFi Network »'], raccourci: ['⊞ Windows + R', 'taper https:// + l’adresse de la passerelle', 'OK'] };
const LOOKUP_P = { goal: 'Ouvrir l’annuaire des fabricants', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori « ★ MAC Vendor Lookup »'], raccourci: ['⊞ Windows + R', `taper ${MACSITE}`, 'OK'] };
export const webOk = (via, r) => (r === 'clic' ? via === 'fav' : via === 'run');
const inRange = (ip, net, a, b) => { const x = ip.split('.'); return x.slice(0, 3).join('.') === net && +x[3] >= a && +x[3] <= b; };

// Une objective « ouvre X » qui change selon le chemin du jour (clic → A, raccourci → B).
export function either(A, B) {
  const pickO = (v) => (v.route === 'clic' ? A : B);
  const val = (x, v) => (typeof x === 'function' ? x(v) : x);
  return {
    text: (v) => val(pickO(v).text, v), solution: (v) => val(pickO(v).solution, v),
    hints: [0, 1].map((i) => (v) => val(pickO(v).hints[i], v)),
    done: (e, v, st) => pickO(v).done(e, v, st),
  };
}
// « Ouvre la console UniFi / l'annuaire » par le chemin du jour.
export const webObj = (site, P, name) => ({
  text: (v) => (v.route === 'clic' ? `Ouvre ${name} : Edge › favori.` : `Ouvre ${name} avec ⊞ Windows + R et son adresse.`),
  solution: (v) => (v.route === 'clic' ? P.clic.join(' › ') + '.' : site === 'unifi' ? `⊞ Windows + R › https://${v.gw} › OK.` : `⊞ Windows + R › ${MACSITE} › OK.`),
  hints: [
    (v) => (v.route === 'clic' ? 'Edge est dans le menu Démarrer. Les favoris sont sous la barre d’adresse.' : site === 'unifi' ? 'La console UniFi est sur la passerelle : son adresse est la « Passerelle par défaut » (ipconfig).' : `Dans Exécuter, on peut taper une adresse web : ${MACSITE}.`),
    (v) => (v.route === 'clic' ? `Favori « ★ ${site === 'unifi' ? 'UniFi Network' : 'MAC Vendor Lookup'} ».` : site === 'unifi' ? `Tape https://${v.gw}` : `Tape ${MACSITE}`),
  ],
  done: (e, v) => e.type === 'web-go' && e.ok && e.site === site && webOk(e.via, v.route),
});
export function webCoach(e, v, st, S, names) {
  if (e.type === 'web-go' && e.ok && names[e.site] && !(st.web ||= {})[e.site]) {
    if (webOk(e.via, v.route)) { st.web[e.site] = true; S.coach(names[e.site]); }
    else S.coach(v.route === 'clic' ? 'Ça marche aussi, mais aujourd’hui on passe par les favoris d’Edge (en cliquant).' : 'Ça marche aussi, mais aujourd’hui on s’entraîne au raccourci : ⊞ + R et l’adresse.');
    return true;
  }
  if (e.type === 'web-go' && !e.ok) { S.coach(`Adresse introuvable. UniFi : https:// + la passerelle (${v.gw}). L’annuaire : ${MACSITE}.`); return true; }
  return false;
}

// Le PC (bureau Windows) + Edge avec la console UniFi et/ou l'annuaire des fabricants.
export function buildPC(v, S, { world, pc: pcOver = {}, model = null, lookup = false, show = ['cmd', 'net'], sites: more = [], hidden = [] } = {}) {
  const pc = { host: v.host, user: v.user.login.split('.')[0], mac: v.mac, wmac: v.wmac, ll: v.ll, apipa: v.apipa, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [], ...pcOver };
  const sites = [], favorites = [];
  let uf = null;
  if (model) { uf = unifi({ S, model, start: 'dashboard' }); sites.push({ id: 'unifi', title: 'UniFi Network', url: `https://${v.gw}`, el: uf.el, match: (u) => u === cleanUrl(v.gw) }); favorites.push({ label: 'UniFi Network', url: `https://${v.gw}` }); }
  if (lookup) { sites.push({ id: 'oui', title: 'MAC Vendor Lookup', url: `https://${MACSITE}`, el: ouiSite(S), match: (u) => u === MACSITE || u === 'www.' + MACSITE }); favorites.push({ label: 'MAC Vendor Lookup', url: `https://${MACSITE}` }); }
  for (const s of more) { sites.push(s); favorites.push({ label: s.title, url: s.url }); }
  for (const s of hidden) sites.push(s);
  favorites.push({ label: 'Intranet', url: 'intranet.entreprise.local' });
  const web = sites.length ? edge({ S, sites, favorites }) : null;
  let net = null;
  const runAny = web ? (t) => { if (!/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/i.test(t.trim())) return false; net.desk.show('edge', 'run'); web.go(t, 'run'); return true; } : null;
  net = netPC({ S, pc, world, show, desk: { runAny }, extraApps: web ? [web.app] : [] });
  return { net, pc, uf, web };
}
export const baseVariant = () => {
  const o = office(), n = lanNet();
  return { ...o, ...n, mac: macFrom('F8BC12'), ip: n.free(100, 199), user: people(1)[0], wmac: macFrom(pick(['9CB6D0', '3C9C0F', 'A4C3F0'])) };
};
export const ufBase = (v, clients) => {
  const ports = {};
  for (let p = 1; p <= 24; p++) ports[p] = { network: 'Default', poe: true };
  clients.forEach((c) => { c.mac = macStyles(c.mac).unifi; });
  return { site: 'Bureau', gatewayName: 'Cloud Gateway Ultra', networks: [{ name: 'Default', vlan: 1, gw: v.gw, prefix: 24, dhcp: true }], devices: [{ id: 'gw', name: 'Passerelle', model: 'Cloud Gateway Ultra', ip: v.gw, type: 'gateway' }, { id: 'sw', name: 'Switch Étage 1', model: 'USW Pro 24 PoE', ip: `${v.net}.2`, type: 'switch', ports: 24 }], ports, clients };
};
const macAsk = (mac, why) => (t) => sameMac(t, mac);
const wordsZ2 = ['mac', 'arp', 'oui'];

// ========== 1. La carte d'identité du PC ==========
const carte = mission({
  id: 'reseau-z2-mac', island: 'reseau', zone: 2, n: 1, minutes: 9,
  title: 'La carte d’identité du PC',
  words: ['mac', 'getmac'],
  variant: () => baseVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Réseau › Inventaire',
    subject: `La MAC du PC ${de(v.user.first)}`, message: `Salut ! Le pare-feu doit laisser passer le PC ${de(v.user.first)} (${v.host}). Il me faut son adresse MAC, écrite comme dans UniFi (minuscules et deux-points). Va la lire sur le PC, je ne l’ai pas.`,
    short: 'Lire l’adresse MAC du PC et l’écrire au format UniFi.', solved: 'La MAC est lue sur le PC et écrite au bon format.' }),
  intro: () => '🧭 La MAC, on l’a vue en zone 0. Aujourd’hui : la lire de deux façons, et reconnaître la même MAC écrite autrement.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'la box', a: { name: v.host, l1: 'MAC ?', l2: st.done ? 'trouvée ✓' : '', state: st.done ? 'ok' : 'neutral' }, b: { kind: 'server', name: 'Pare-feu', l1: 'veut la MAC', l2: '', state: 'neutral' } }),
  kid: () => 'L’adresse MAC (Media Access Control) est le numéro de la carte réseau, donné par le fabricant. Windows et UniFi l’affichent avec une écriture différente, mais c’est le même numéro. On en a besoin pour autoriser un PC sur un pare-feu ou lui réserver une adresse.',
  compare: () => [
    ['🪟', 'Windows', '80-5E-C0-1A-2B-3C : majuscules et tirets.'],
    ['📶', 'UniFi', '80:5e:c0:1a:2b:3c : minuscules et deux-points.'],
    ['🔢', 'La règle', '12 caractères (0 à 9 et A à F). Seule la façon de les séparer change.'],
  ],
  paths: () => [NETP, { goal: 'Lire la MAC', clic: ['clic droit sur « Ethernet »', 'Statut', 'Détails…', 'ligne « Adresse physique »'], raccourci: ['⊞ Windows + R', 'cmd', 'getmac'] }],
  notes: () => ['La MAC est dans Connexions réseau › Ethernet › Statut › Détails (« Adresse physique »), ou avec getmac / ipconfig /all.', 'getmac montre aussi la carte Wi-Fi : prends la carte branchée (Ethernet).'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const { net } = buildPC(v, S, { world: officeWorld(v) });
    const st = macStyles(v.mac), other = macStyles(v.wmac);
    const swapped = (() => { const p = hex12(v.mac).match(/../g); [p[3], p[4]] = [p[4], p[3]]; return p.join(':').toLowerCase(); })();
    const ex = exercises(S, [
      { id: 'mac', kind: 'ask', title: '📝 La MAC du PC', intro: 'Recopie la MAC de la carte Ethernet (comme Windows l’écrit).', questions: [{ q: 'Adresse MAC de la carte Ethernet :', a: macAsk(v.mac), sol: v.mac, ph: 'XX-XX-XX-XX-XX-XX', why: (t) => (sameMac(t, v.wmac) ? 'Ça, c’est la carte Wi-Fi (désactivée). Il faut la carte Ethernet, celle qui est branchée.' : 'Cherche « Adresse physique » (Détails de la carte) ou la 1ʳᵉ ligne de getmac. 12 caractères.'), ok: 'C’est bien elle.' }] },
      { id: 'styles', kind: 'choose', title: '🔍 La même, écrite autrement', questions: [{ q: 'Laquelle de ces adresses est la même MAC que celle du PC ?', options: shuffle([
        { t: st.unifi, ok: true, f: 'Oui : mêmes 12 caractères, en minuscules avec deux-points.' },
        { t: swapped, f: 'Regarde bien : deux paires sont inversées. Ce n’est pas la même.' },
        { t: other.unifi, f: 'Ça, c’est la MAC de la carte Wi-Fi.' }]) }] },
      { id: 'unifi', kind: 'ask', title: '✍️ Pour le pare-feu', intro: 'Sam la veut comme UniFi : minuscules, paires séparées par « : ».', questions: [{ q: 'La MAC au format UniFi :', a: (t) => t.trim() === st.unifi, sol: st.unifi, ph: 'xx:xx:xx:xx:xx:xx', why: (t) => (sameMac(t, v.mac) ? 'C’est la bonne MAC, mais pas le bon format : tout en minuscules, avec « : » entre les paires.' : 'Reprends la MAC du PC et remplace les « - » par « : », en minuscules.'), ok: 'Parfait, prêt pour le pare-feu.' }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    const r = v.route;
    if (deskCoach(e, v, st, S, r === 'clic' ? { net: '« Connexions réseau »' } : { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'net' && r === 'clic') S.coach('Touche la carte « Ethernet » › Statut › Détails… : la ligne « Adresse physique ».');
    if (e.type === 'app-open' && e.id === 'cmd' && r !== 'clic') S.coach('Tape getmac.');
    if (e.type === 'eth-details') S.coach('« Adresse physique » = la MAC. Recopie-la dans la case sous le PC.');
    if (e.type === 'getmac') S.coach('Deux lignes : la 1ʳᵉ est la carte Ethernet (branchée), la 2ᵉ la carte Wi-Fi (« Matériel désactivé »). Prends la 1ʳᵉ.');
    if (e.type === 'ex-done' && e.id === 'unifi') st.done = true;
  },
  objectives: [
    either(openObj('net', '« Connexions réseau »', NETP), openObj('cmd', 'l’invite de commandes', CMDP)),
    { text: (v) => (v.route === 'clic' ? 'Affiche les détails de la carte Ethernet.' : 'Affiche les adresses MAC avec une commande.'), solution: (v) => (v.route === 'clic' ? 'Ethernet › Statut › Détails…' : 'getmac'), hints: [(v) => (v.route === 'clic' ? 'Touche la carte « Ethernet » : un menu s’ouvre.' : 'La commande s’appelle « get mac » collé.'), (v) => (v.route === 'clic' ? 'Statut, puis le bouton « Détails… ».' : 'Tape getmac puis Entrée.')], done: (e, v) => (v.route === 'clic' ? e.type === 'eth-details' : e.type === 'getmac' || (e.type === 'ipconfig' && e.all)), type: 'cmd' },
    { text: 'Recopie la MAC de la carte Ethernet.', solution: (v) => v.mac, hints: ['« Adresse physique », ou la 1ʳᵉ ligne de getmac.', 'Pas la carte Wi-Fi : celle qui est branchée.'], done: (e) => e.type === 'ex-done' && e.id === 'mac' },
    { text: 'Reconnais la même MAC écrite autrement, puis écris-la au format UniFi.', solution: (v) => macStyles(v.mac).unifi, hints: ['Compare paire par paire : les 12 caractères doivent être identiques.', 'Minuscules, et « : » à la place de « - ».'], done: (e) => e.type === 'ex-done' && e.id === 'unifi' },
  ],
  quizzes: [{ after: 2, q: () => 'Les 6 premiers caractères d’une MAC disent quelque chose. Quoi ?', options: () => [
    { t: 'Qui a fabriqué la carte réseau', ok: true, f: 'Oui : c’est le préfixe du fabricant (OUI). On s’en sert dans la mission 3.' },
    { t: 'L’étage où est le PC', f: 'Non : la MAC est gravée en usine, elle ne sait pas où est le PC.' },
    { t: 'L’adresse IP du PC', f: 'Non : l’IP et la MAC n’ont rien à voir. L’IP change selon le réseau.' }] }],
  lesson: (v) => ['La MAC : Connexions réseau › Ethernet › Statut › Détails (« Adresse physique »), ou getmac.', `Même MAC, trois écritures : ${macStyles(v.mac).windows} (Windows) · ${macStyles(v.mac).unifi} (UniFi) · ${macStyles(v.mac).cisco} (Cisco).`, 'getmac montre aussi la carte Wi-Fi : on prend celle qui est branchée.'],
  flemme: () => 'MAC = Adresse physique (Statut › Détails) ou getmac. Même MAC : AA-BB-… = aa:bb:…',
});

// ========== 2. « Qui a cette adresse ? » (ARP) ==========
const arpM = mission({
  id: 'reseau-z2-arp', island: 'reseau', zone: 2, n: 2, minutes: 11,
  title: '« Qui a cette adresse ? »',
  words: ['arp', 'mac', 'ping'],
  variant() {
    const b = baseVariant(), ps = people(3);
    return { ...b, prt: b.free(20, 39), prtMac: macFrom(pick(['3CD92B', '008077'])), col: ps[1], colIp: b.free(100, 199), colMac: macFrom('F8BC12') };
  },
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Réseau › Inventaire',
    subject: 'La MAC de l’imprimante, sans se déplacer', message: `Pour l’inventaire, il me faut la MAC de l’imprimante de l’étage (adresse ${v.prt}). Elle est au bout du couloir et j’ai la flemme d’aller lire l’étiquette 😄 Trouve-la depuis le PC ${de(v.user.first)}. Et ${v.col.first} dit que son PC « ne répond pas » au ping : vérifie s’il est vraiment éteint (son adresse : ${v.colIp}).`,
    short: 'Trouver la MAC de l’imprimante avec ARP, et vérifier si le PC du collègue est allumé.', solved: 'MAC de l’imprimante trouvée ; le PC du collègue est allumé (son pare-feu bloque le ping).' }),
  intro: () => '🧭 Dans un réseau, les appareils se parlent avec leur MAC. Pour trouver la MAC d’une IP, le PC crie « qui a cette adresse ? » : c’est ARP.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'la box', a: { name: v.host, l1: 'toi', l2: '', state: 'neutral' }, b: { kind: 'printer', name: 'Imprimante', l1: v.prt, l2: st.prtOk ? macStyles(v.prtMac).arp : 'MAC ?', state: st.prtOk ? 'ok' : 'neutral' } }),
  kid: () => 'Sur le réseau local, les messages sont livrés grâce aux adresses MAC, pas aux adresses IP. ARP (Address Resolution Protocol) fait le lien : le PC demande à tous « qui a cette IP ? », et l’appareil concerné répond avec sa MAC. C’est utile pour savoir quel appareil utilise vraiment une adresse.',
  compare: () => [
    ['📣', 'La question ARP', '« Qui a l’adresse 192.168.1.30 ? » : envoyée à tous les appareils du réseau local.'],
    ['💬', 'La réponse', 'Seul l’appareil qui a cette IP répond, en donnant sa MAC.'],
    ['📋', 'La table ARP (arp -a)', 'La liste IP ↔ MAC gardée par le PC. Un appareil y apparaît seulement après un échange avec lui.'],
  ],
  paths: () => [CMDP, { goal: 'Lire la table ARP', clic: ['ping de l’appareil', 'arp -a'], raccourci: 'pareil' }],
  notes: () => ['arp -a : la table IP ↔ MAC des voisins à qui le PC a parlé récemment.', 'Si l’appareil n’y est pas : un ping d’abord (même si le ping échoue, ARP a souvent répondu).'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v);
    world.hosts[v.prt] = { name: 'imprimante', ttl: 255, mac: v.prtMac };
    world.hosts[v.colIp] = { name: v.col.first, ttl: 128, mac: v.colMac, icmp: false };
    const { net } = buildPC(v, S, { world, show: ['cmd'] });
    const ex = exercises(S, [
      { id: 'prtmac', kind: 'ask', title: '📝 La MAC de l’imprimante', questions: [{ q: `MAC de l’imprimante (${v.prt}) :`, a: macAsk(v.prtMac), sol: macStyles(v.prtMac).arp, ph: 'xx-xx-xx-xx-xx-xx', why: 'Dans arp -a, trouve la ligne qui commence par l’adresse de l’imprimante : la MAC est juste à côté.', ok: 'C’est elle !' }] },
      { id: 'lea', kind: 'choose', title: `💻 Le PC ${de(v.col.first)}`, questions: [{ q: `Le ping vers ${v.colIp} échoue, mais arp -a montre une MAC pour cette adresse. Conclusion ?`, options: shuffle([
        { t: 'Le PC est allumé : il répond à ARP, c’est son pare-feu qui bloque le ping', ok: true, f: 'Exactement. Le pare-feu de Windows bloque souvent le ping, mais pas ARP.' },
        { t: 'Le PC est éteint', f: 'Un PC éteint ne répondrait pas à ARP : il n’apparaîtrait pas dans arp -a.' },
        { t: 'Le câble est débranché', f: 'Avec un câble débranché, pas de réponse ARP non plus.' }]) }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.arp1) S.coach('Commence par regarder la table ARP : tape arp -a.');
    if (e.type === 'arp') {
      const has = (ip) => e.entries.some((x) => x.ip === ip);
      st.arp1 = true;
      if (!has(v.prt) && !st.prtOk) S.coach(`L’imprimante (${v.prt}) n’est pas dans la liste : ton PC ne lui a jamais parlé. Fais-lui d’abord un ping, puis relis arp -a.`);
      else if (has(v.prt) && !st.prtOk) { st.prtOk = true; S.coach('La voilà ! Recopie sa MAC dans la case sous le PC.'); }
      else if (has(v.colIp)) S.coach(`${v.colIp} est dans la table, avec une MAC : quelqu’un a répondu à ARP. Réponds à la question sous le PC.`);
      else if (st.prtOk && st.pingCol) S.coach(`Le PC ${de(v.col.first)} n’est pas dans la liste ? Refais un ping ${v.colIp}, puis arp -a.`);
    }
    if (e.type === 'ping' && e.ip === v.prt && e.ok) S.coach('L’imprimante répond. Maintenant, arp -a.');
    if (e.type === 'ping' && e.ip === v.colIp) { st.pingCol = true; S.coach('« Délai d’attente dépassé »… Il est éteint ? Pas si vite : regarde arp -a.'); }
  },
  objectives: [
    openObj('cmd', 'l’invite de commandes', CMDP),
    { type: 'cmd', text: (v) => `Fais parler ton PC à l’imprimante (${v.prt}).`, solution: (v) => `ping ${v.prt}`, hints: ['Une commande qui envoie un petit message et attend la réponse.', (v) => `ping ${v.prt}`], done: (e, v) => e.type === 'ping' && e.ip === v.prt && e.ok },
    { type: 'cmd', text: 'Affiche la table ARP : l’imprimante doit y être.', solution: 'arp -a', hints: ['ARP, avec l’option -a (comme « all »).', 'arp -a'], done: (e, v) => e.type === 'arp' && e.entries.some((x) => x.ip === v.prt) },
    { text: 'Note la MAC de l’imprimante.', solution: (v) => macStyles(v.prtMac).arp, hints: ['La ligne qui commence par l’adresse de l’imprimante.', 'La 2ᵉ colonne : « Adresse physique ».'], done: (e) => e.type === 'ex-done' && e.id === 'prtmac' },
    { type: 'cmd', text: (v) => `Le PC ${de(v.col.first)} (${v.colIp}) : ping, puis regarde s’il est dans la table ARP.`, solution: (v) => `ping ${v.colIp} puis arp -a`, hints: ['Même méthode que pour l’imprimante.', (v) => `ping ${v.colIp}, puis arp -a.`], done: (e, v) => e.type === 'arp' && e.entries.some((x) => x.ip === v.colIp) },
    { text: (v) => `Conclus : le PC ${de(v.col.first)} est-il éteint ?`, solution: 'Non : il répond à ARP (il est dans arp -a). C’est son pare-feu qui bloque le ping.', hints: ['Un appareil éteint ne répond à rien, même pas à ARP.', 'Qui bloque le ping sur Windows ?'], done: (e) => e.type === 'ex-done' && e.id === 'lea' },
  ],
  quizzes: [{ after: 3, q: () => 'Pourquoi l’imprimante n’était pas dans arp -a au tout début ?', options: () => [
    { t: 'Le PC ne lui avait encore jamais parlé', ok: true, f: 'Oui : la table ARP ne contient que les voisins à qui le PC a parlé récemment.' },
    { t: 'L’imprimante était éteinte', f: 'Non : elle a répondu au ping juste après. Le PC ne lui avait simplement jamais parlé.' },
    { t: 'arp -a ne montre que les PC', f: 'Non : arp -a montre tout appareil du réseau qui a répondu, imprimantes comprises.' }] }],
  lesson: (v) => ['arp -a = la table IP ↔ MAC des voisins à qui le PC a parlé.', 'Pas dans la liste ? Un ping d’abord, puis arp -a.', `Ping qui échoue + présent dans arp -a = l’appareil est allumé ; c’est un pare-feu qui bloque le ping (le PC ${de(v.col.first)}).`],
  flemme: () => 'MAC d’une IP : ping <ip> puis arp -a. Présent dans arp -a = allumé, même si le ping échoue.',
});

// ========== 3. Le fabricant caché ==========
const MYSTERY = ['805EC0', 'B827EB', '008077', '00155D'];
const fab = mission({
  id: 'reseau-z2-oui', island: 'reseau', zone: 2, n: 3, minutes: 12,
  title: 'Le fabricant caché',
  words: ['oui', 'unifi', 'mac'],
  variant() {
    const b = baseVariant(), p = pick(MYSTERY);
    return { ...b, oui: p, mMac: macFrom(p), mIp: b.free(150, 199), mPort: rint(13, 20), room: pick(['la salle de réunion', 'la salle de pause', 'le bureau 12']) };
  },
  ticket: (v) => ({ from: SAM, service: 'Support informatique', category: 'Réseau › Sécurité',
    subject: 'Un appareil inconnu sur le réseau', message: `UniFi me signale un nouvel appareil sans nom, branché dans ${v.room}. Personne ne sait ce que c’est. Trouve qui l’a fabriqué, déduis ce que c’est, et donne-lui un nom clair dans UniFi.`,
    short: 'Identifier un appareil inconnu grâce au début de sa MAC, puis le nommer dans UniFi.', solved: 'L’appareil est identifié et nommé dans UniFi.' }),
  intro: () => '🧭 Un appareil sans nom ? Sa MAC le trahit : les 6 premiers caractères disent qui l’a fabriqué.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'passerelle UniFi', a: { name: v.host, l1: 'toi', l2: '', state: 'neutral' }, b: { kind: 'pc', name: st.named ? 'identifié ✓' : '❓ Inconnu', l1: v.mIp, l2: macStyles(v.mMac).unifi, state: st.named ? 'ok' : 'neutral' } }),
  kid: () => 'Les 6 premiers caractères d’une adresse MAC désignent le fabricant de la carte réseau. C’est pratique quand un appareil inconnu apparaît dans UniFi : la marque aide à deviner si c’est un téléphone, une imprimante ou une caméra. Attention, les téléphones mobiles utilisent souvent une MAC aléatoire, sans marque.',
  compare: () => [
    ['🏭', 'Les 6 premiers (OUI)', 'Le code du fabricant, attribué par l’organisme IEEE. Exemple : 80:5E:C0 = Yealink.'],
    ['🔢', 'Les 6 derniers', 'Le numéro de la carte chez ce fabricant.'],
    ['🔎', 'La recherche de fabricant', 'Un site web donne la marque à partir du début de la MAC.'],
  ],
  paths: () => [UNIFI_P, LOOKUP_P],
  notes: () => ['UniFi › Client Devices : l’appareil sans nom est affiché par sa MAC.', `L’annuaire (${MACSITE}) : tape les 6 premiers caractères.`, 'UniFi › fiche du client › Alias = un nom clair.'],
  start: () => 'Aller sur le PC →',
  where: () => 'Sur ton PC · tu pars du bureau',
  sim(v, S) {
    const ps = people(4);
    const known = [
      { name: `PC-${v.code}-0${rint(1, 9)}`, mac: macFrom('F8BC12'), vendor: 'Dell Inc.', kind: 'pc', port: 3, ip: v.free(100, 149) },
      { name: `Téléphone ${ps[0].first}`, mac: macFrom('805EC0'), vendor: 'Yealink', kind: 'phone', port: 5, ip: v.free(100, 149) },
      { name: 'Imprimante étage', mac: macFrom('3CD92B'), vendor: 'Hewlett Packard', kind: 'printer', port: 7, ip: v.free(20, 39) },
      { name: `PC-${v.code}-1${rint(0, 9)}`, mac: macFrom('F8BC12'), vendor: 'Dell Inc.', kind: 'pc', port: 9, ip: v.free(100, 149) },
    ];
    const model = ufBase(v, shuffle([...known, { name: '', mac: macStyles(v.mMac).unifi, kind: 'pc', port: v.mPort, ip: v.mIp, sw: 'Switch Étage 1' }]).map((c) => ({ sw: 'Switch Étage 1', ...c })));
    const { net } = buildPC(v, S, { world: officeWorld(v), model, lookup: true, show: ['cmd'] });
    const truth = OUI[v.oui];
    const ex = exercises(S, [{ id: 'what', kind: 'choose', title: '🕵️ Alors, c’est quoi ?', questions: [{ q: 'D’après son fabricant, cet appareil est sans doute…', options: shuffle([
      { t: truth.kind, ok: true, f: `Oui : ${truth.vendor} fabrique ce genre d’appareil.` },
      ...shuffle(Object.keys(OUI).filter((k) => k !== v.oui && OUI[k].kind !== truth.kind)).slice(0, 2).map((k) => ({ t: OUI[k].kind, f: 'Relis le fabricant donné par l’annuaire.' }))]) }] }]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓ Va dans « Client Devices » (3ᵉ icône à gauche).', oui: `Tape le début de la MAC de l’appareil inconnu (${'les 6 premiers caractères'}) puis « Rechercher ».` })) return;
    if (deskCoach(e, v, st, S, {})) return;
    if (e.type === 'sh-start' && v.route === 'clic') S.coach('Ouvre Microsoft Edge.');
    if (e.type === 'uf-clients' && !st.seen) { st.seen = true; S.coach('Une ligne n’a pas de nom : juste une MAC. Touche-la pour ouvrir sa fiche.'); }
    if (e.type === 'uf-client-open' && sameMac(e.mac, v.mMac) && !st.opened2) { st.opened2 = true; S.coach(`Fabricant : « Unknown ». Note les 6 premiers caractères de sa MAC, puis ouvre la recherche de fabricant (${v.route === 'clic' ? 'favori « MAC Vendor Lookup »' : `⊞ + R › ${MACSITE}`}).`); }
    if (e.type === 'oui-lookup') {
      if (e.prefix === v.oui) { st.vendor = true; S.coach(`${e.vendor} ✓ Réponds sous le PC : qu’est-ce que c’est ?`); }
      else if (e.vendor) S.coach('Ça, c’est le fabricant d’un autre appareil. Prends la MAC de la ligne sans nom.');
    }
    if (e.type === 'ex-done' && e.id === 'what') S.coach('Bien vu ! Retourne dans UniFi, fiche de l’appareil : écris un nom clair dans « Alias » puis « Apply Changes ».');
    if (e.type === 'uf-client-save' && sameMac(e.mac, v.mMac) && e.ok) st.named = true;
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Dans « Client Devices », ouvre la fiche de l’appareil sans nom.', solution: 'Client Devices (3ᵉ icône) › la ligne sans nom (juste une MAC).', hints: ['La 3ᵉ icône à gauche.', 'Touche la ligne qui n’a qu’une MAC.'], done: (e, v) => e.type === 'uf-client-open' && sameMac(e.mac, v.mMac) },
    webObj('oui', LOOKUP_P, 'l’annuaire des fabricants'),
    { text: 'Trouve le fabricant de l’appareil inconnu.', solution: (v) => `Tape ${v.oui.match(/../g).join(':')} › ${OUI[v.oui].vendor}.`, hints: ['Les 6 premiers caractères de sa MAC.', 'Tape-les dans l’annuaire, puis « Rechercher ».'], done: (e, v) => e.type === 'oui-lookup' && e.prefix === v.oui },
    { text: 'Déduis ce que c’est.', solution: (v) => OUI[v.oui].kind, hints: ['Que fabrique cette marque ?', 'Relis le nom donné par l’annuaire.'], done: (e) => e.type === 'ex-done' && e.id === 'what' },
    { text: 'Dans UniFi, donne-lui un nom clair (Alias).', solution: (v) => `Fiche du client › Alias : « ${OUI[v.oui].kind} ${v.room.replace(/^(la|le) /, '')} » › Apply Changes.`, hints: ['Retourne dans l’onglet UniFi, fiche de l’appareil.', 'Champ « Alias », puis « Apply Changes ».'], done: (e, v) => e.type === 'uf-client-save' && e.ok && sameMac(e.mac, v.mMac) && e.name && !sameMac(e.name, v.mMac) },
  ],
  quizzes: [{ after: 4, q: () => 'Deux PC Dell différents ont-ils le même début de MAC ?', options: () => [
    { t: 'Souvent oui : le début, c’est la marque', ok: true, f: 'Oui : même fabricant = souvent même début. Ce sont les 6 derniers caractères qui les distinguent.' },
    { t: 'Jamais', f: 'Si : le début est le code de la marque, partagé par beaucoup de ses cartes.' },
    { t: 'Seulement s’ils sont dans le même bureau', f: 'La MAC ne dépend pas du lieu : elle est gravée en usine.' }] }],
  lesson: (v) => ['Les 6 premiers caractères de la MAC = le fabricant (OUI).', `${v.oui.match(/../g).join(':')} = ${OUI[v.oui].vendor} → ${OUI[v.oui].kind}.`, 'Dans UniFi : un nom clair (Alias) pour chaque appareil, sinon personne ne s’y retrouve.'],
  flemme: () => 'Appareil inconnu : début de MAC → recherche de fabricant → on devine ce que c’est → Alias dans UniFi.',
});

// ========== 4. Conflit d'adresse IP ==========
const conflit = mission({
  id: 'reseau-z2-conflit', island: 'reseau', zone: 2, n: 4, minutes: 14,
  title: 'Conflit d’adresse IP',
  words: ['conflitip', 'dhcp', 'apipa'],
  variant() {
    const b = baseVariant();
    return { ...b, dup: b.free(20, 39), prtMac: macFrom('3CD92B'), prtName: `Imprimante ${b.service}` };
  },
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Pas de connexion',
    subject: 'Conflit d’adresse IP ?!', message: `Bonjour, ce matin j’ai mis moi-même une adresse IP sur mon PC (je l’avais notée sur un post-it). Depuis, Windows dit « conflit d’adresse IP », je n’ai plus de réseau… et les collègues disent que l’imprimante ne marche plus non plus. Oups ?`,
    short: 'Retrouver l’adresse en double, remettre le PC en automatique, trouver qui avait l’adresse.', solved: 'Le PC est en automatique (DHCP), plus de conflit. L’imprimante a retrouvé son adresse.' }),
  intro: () => '🧭 Deux appareils avec la même adresse se gênent : les réponses partent vers l’un ou vers l’autre. On trouve l’adresse en double, puis on rend au PC une adresse automatique.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'DHCP', a: { name: v.host, l1: st.fixed ? v.ip : `${v.dup} (Dupliqué)`, l2: st.fixed ? 'DHCP ✓' : 'adresse fixe', state: st.fixed ? 'ok' : 'bad' }, b: { kind: 'printer', name: v.prtName, l1: v.dup, l2: '', state: st.fixed ? 'ok' : 'bad' } }),
  kid: () => 'Une adresse IP doit être unique sur le réseau. Si deux appareils ont la même, les réponses partent vers l’un ou l’autre et les deux deviennent instables. La cause habituelle : quelqu’un a tapé une adresse à la main sans vérifier qu’elle était libre.',
  compare: () => [
    ['⚠️', 'Conflit d’adresse', 'Deux appareils ont la même IP. Windows le détecte grâce à ARP (la question « qui a cette adresse ? ») et abandonne la sienne.'],
    ['🏷️', '(Dupliqué)', 'Le mot que ipconfig /all écrit à côté de l’adresse en double.'],
    ['📮', 'Le DHCP', 'Le service qui donne les adresses. Il ne prête pas deux fois la même : les PC doivent rester en « automatique ».'],
  ],
  paths: () => [CMDP, NETP, { goal: 'Remettre en automatique', clic: ['Ethernet › Propriétés', 'Protocole Internet version 4 › Propriétés', 'Obtenir une adresse IP automatiquement', 'OK', 'OK'], raccourci: 'pareil' }],
  notes: () => ['ipconfig /all : « Adresse IPv4 … (Dupliqué) » = conflit.', 'Un PC de bureau reste en DHCP. Les adresses fixes, c’est pour les serveurs et imprimantes, et elles sont notées dans le plan d’adressage.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v, { taken: { [v.dup]: true } });
    world.hosts[v.dup] = { name: 'imprimante', ttl: 255, mac: v.prtMac };
    const clients = [
      { name: v.prtName, mac: macStyles(v.prtMac).unifi, vendor: 'Hewlett Packard', kind: 'printer', port: 6, ip: v.dup },
      { name: v.host, mac: macStyles(v.mac).unifi, vendor: 'Dell Inc.', kind: 'pc', port: 11, ip: v.ip },
      { name: `PC-${v.code}-0${rint(1, 9)}`, mac: macFrom('F8BC12').toLowerCase().replace(/-/g, ':'), vendor: 'Dell Inc.', kind: 'pc', port: 4, ip: v.free(100, 199) },
      { name: 'Téléphone accueil', mac: macFrom('805EC0').toLowerCase().replace(/-/g, ':'), vendor: 'Yealink', kind: 'phone', port: 8, ip: v.free(100, 199) },
    ].map((c) => ({ sw: 'Switch Étage 1', ...c }));
    const { net } = buildPC(v, S, { world, model: ufBase(v, shuffle(clients)), pc: { mode: 'static', ip: v.dup, mask: v.mask, gw: v.gw, dnsMode: 'static', dns: [v.dc] } });
    const ex = exercises(S, [
      { id: 'dup', kind: 'ask', title: '📝 L’adresse en double', questions: [{ q: 'Quelle adresse IP est en double ?', a: [v.dup], ph: '…', why: 'Dans ipconfig /all : la ligne « Adresse IPv4 » qui se termine par « (Dupliqué) ». Pas l’adresse en 169.254.', ok: 'C’est elle.' }] },
      { id: 'who', kind: 'choose', title: '🕵️ Qui l’avait déjà ?', intro: 'Une fois le PC réparé, regarde dans UniFi › Client Devices quel appareil a cette adresse.', questions: [{ q: `Quel appareil utilisait déjà ${v.dup} ?`, options: shuffle([
        { t: v.prtName, ok: true, f: 'Oui : l’imprimante avait cette adresse. En la prenant, le PC l’a bloquée pour tout le service.' },
        { t: 'La box (passerelle)', f: `Non : la passerelle, c’est ${v.gw}. Regarde la colonne « IP Address » dans UniFi.` },
        { t: 'Le téléphone de l’accueil', f: 'Regarde bien la colonne « IP Address » dans UniFi.' }]) }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    const r = v.route;
    if (!st.opened?.cmd && deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (st.opened?.cmd && !st.opened?.net && deskCoach(e, v, st, S, { net: '« Connexions réseau »' })) return;
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓ Client Devices : qui a l’adresse en double ?' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.seenDup) S.coach('Tape ipconfig /all et regarde bien la ligne « Adresse IPv4 ».');
    if (e.type === 'ipconfig' && e.conflict) { st.seenDup = true; S.coach('« (Dupliqué) » : quelqu’un d’autre a déjà cette adresse. Windows ne l’utilise pas et se met en 169.254 (pas de réseau). Note l’adresse en double sous le PC.'); }
    if (e.type === 'ex-done' && e.id === 'dup') S.coach(`Un PC de bureau ne doit pas avoir d’adresse fixe : remets-le en automatique. Ouvre « Connexions réseau » ${r === 'clic' ? 'en cliquant (menu Démarrer › Système Windows › Panneau de configuration…)' : 'avec ⊞ + R › ncpa.cpl'}.`);
    if (e.type === 'app-open' && e.id === 'net' && st.seenDup && !st.fixed) S.coach('Ethernet › Propriétés › « Protocole Internet version 4 » › Propriétés.');
    if (e.type === 'ipv4-open' && !st.fixed) S.coach('Coche « Obtenir une adresse IP automatiquement » ET « Obtenir les adresses des serveurs DNS automatiquement », puis OK, puis OK.');
    if (e.type === 'ipv4-apply') {
      if (e.cfg.mode === 'dhcp') { st.fixed = true; S.coach('Enregistré ✓ Vérifie avec ipconfig /all : plus de « (Dupliqué) » ?'); }
      else S.coach('Le PC est encore en adresse fixe. Choisis « Obtenir une adresse IP automatiquement ».');
    }
    if (e.type === 'ipconfig' && !e.conflict && st.fixed && !st.checked) { st.checked = true; S.coach(`Nouvelle adresse ${v.ip}, donnée par le DHCP ✓ Dernière question : qui avait ${v.dup} ? Ouvre la console UniFi (${r === 'clic' ? 'Edge › favori' : `⊞ + R › https://${v.gw}`}).`); }
  },
  objectives: [
    openObj('cmd', 'l’invite de commandes', CMDP),
    { type: 'cmd', text: 'Affiche toute la configuration IP : trouve le problème.', solution: 'ipconfig /all', hints: ['ipconfig, avec l’option qui montre tout.', 'ipconfig /all : la ligne « Adresse IPv4 ».'], done: (e) => e.type === 'ipconfig' && e.all && e.conflict },
    { text: 'Note l’adresse en double.', solution: (v) => v.dup, hints: ['Le mot « (Dupliqué) » est collé à l’adresse.', 'Pas l’adresse en 169.254 : celle-là, Windows l’a inventée en secours.'], done: (e) => e.type === 'ex-done' && e.id === 'dup' },
    openObj('net', '« Connexions réseau »', NETP),
    { text: 'Remets le PC en adresse automatique (DHCP).', solution: 'Ethernet › Propriétés › IPv4 › Propriétés › « Obtenir une adresse IP automatiquement » + DNS automatique › OK › OK.', hints: ['Touche « Ethernet » › Propriétés.', '« Protocole Internet version 4 (TCP/IPv4) » › Propriétés › Obtenir automatiquement.'], done: (e) => e.type === 'ipv4-apply' && e.cfg.mode === 'dhcp' },
    { type: 'cmd', text: 'Vérifie : plus de « (Dupliqué) », une adresse donnée par le DHCP.', solution: 'ipconfig /all', hints: ['Retourne dans l’invite de commandes.', 'ipconfig /all : « DHCP activé : Oui » et une vraie adresse.'], done: (e, v, st) => e.type === 'ipconfig' && !e.conflict && st.fixed },
    { text: 'Dans UniFi, trouve quel appareil avait l’adresse en double.', solution: (v) => `Edge › UniFi › Client Devices : ${v.dup} = ${v.prtName}.`, hints: ['Console UniFi › Client Devices (3ᵉ icône).', 'Colonne « IP Address ».'], done: (e) => e.type === 'ex-done' && e.id === 'who' },
  ],
  quizzes: [{ after: 3, q: () => 'Pourquoi Windows a pris une adresse en 169.254 ?', options: () => [
    { t: 'Son adresse était déjà prise : il s’en invente une de secours', ok: true, f: 'Oui : en conflit, Windows n’utilise pas l’adresse en double. La 169.254 ne mène nulle part.' },
    { t: 'C’est l’adresse de l’imprimante', f: 'Non : 169.254, c’est l’adresse « de secours » que Windows s’invente seul.' },
    { t: 'Le DHCP la lui a donnée', f: 'Non : le PC était en adresse fixe, il ne demandait rien au DHCP.' }] }],
  lesson: (v) => ['ipconfig /all : « (Dupliqué) » = conflit d’adresse IP.', 'Un PC de bureau reste en DHCP (Obtenir une adresse IP automatiquement).', `UniFi › Client Devices dit qui a quelle adresse : ici ${v.dup} = ${v.prtName}.`],
  flemme: () => 'Conflit IP : ipconfig /all montre (Dupliqué). Remettre le PC en automatique (DHCP).',
});

// L'imprimante en vrai : l'étiquette sous l'appareil, l'écran, le bouton marche/arrêt.
function printerPlace(S, d) {
  const el = h('div', { class: 'hw' });
  const draw = () => el.replaceChildren(
    h('div', { class: 'hw-screen ' + (d.ok ? 'ok' : 'bad') }, h('b', {}, `🖨️ ${d.model}`), h('span', {}, d.screen())),
    h('div', { class: 'prt-label' }, h('b', {}, 'Étiquette sous l’imprimante'), h('div', { class: 'mono' }, `Modèle : ${d.model}`), h('div', { class: 'mono' }, `N° de série : ${d.serial}`), h('div', { class: 'mono' }, `MAC (LAN) : ${hex12(d.mac).match(/../g).join(':')}`)),
    h('div', { class: 'hw-actions' }, h('button', { class: 'btn', onclick: async () => { d.ok = false; d.booting = true; draw(); S.emit('prt-reboot-start'); await new Promise((r) => setTimeout(r, 1200)); d.booting = false; d.onBoot?.(); draw(); S.emit('prt-reboot', { ip: d.ip }); } }, '🔁 Éteindre et rallumer l’imprimante')));
  draw();
  return { el, draw };
}

// ========== 5. Toujours la même adresse (réservation DHCP) ==========
const reserve = mission({
  id: 'reseau-z2-reserve', island: 'reseau', zone: 2, n: 5, minutes: 14,
  title: 'Toujours la même adresse',
  words: ['reservation', 'dhcp', 'unifi'],
  variant() {
    const b = baseVariant();
    const used = [b.free(20, 39), b.free(20, 39), b.free(20, 39)];
    const prtMac = macFrom('3CD92B');
    return { ...b, used, cur: b.free(150, 199), prtMac, serial: `CNB${rint(1000, 9999)}${pick(['K', 'M', 'R'])}${rint(10, 99)}`, npi: `NPI${hex12(prtMac).slice(6)}` };
  },
  ticket: (v) => ({ from: v.user.full, service: v.service, category: 'Imprimantes › Ne répond plus',
    subject: 'L’imprimante disparaît toutes les semaines', message: `Bonjour, toutes les semaines l’imprimante de l’${v.service === 'Accueil' ? 'accueil' : 'étage'} ne répond plus et il faut la réinstaller. Le technicien d’avant disait qu’elle « change d’adresse ». Vous pouvez régler ça une bonne fois ?`,
    short: 'Réserver une adresse fixe pour l’imprimante dans le DHCP (UniFi).', solved: 'L’imprimante a une réservation DHCP : elle garde toujours la même adresse.' }),
  intro: () => '🧭 Une imprimante doit toujours avoir la même adresse, sinon les PC la perdent. La bonne méthode : une réservation dans le DHCP, liée à sa MAC.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'DHCP (UniFi)', a: { name: v.host, l1: 'toi', l2: '', state: 'neutral' }, b: { kind: 'printer', name: 'Imprimante', l1: st.fixedIp || `${v.cur} (change)`, l2: st.fixedIp ? 'réservée ✓' : 'adresse qui bouge', state: st.fixedIp ? 'ok' : 'bad' } }),
  kid: () => 'Une réservation DHCP donne toujours la même adresse IP au même appareil, reconnu par son adresse MAC. L’appareil reste en automatique : rien à régler dessus. C’est la solution pour une imprimante, car les PC impriment vers une adresse précise. Si elle change, plus rien ne sort.',
  compare: () => [
    ['📮', 'DHCP normal', 'Donne une adresse libre, qui peut changer d’une fois à l’autre.'],
    ['📌', 'Réservation (Fixed IP)', 'Dans la fiche de l’appareil, sur UniFi : donne TOUJOURS la même adresse à cette MAC.'],
    ['🗂️', 'Le plan d’adressage', 'La règle de l’entreprise : quelle plage pour quels appareils (ici, imprimantes de .20 à .39).'],
  ],
  paths: () => [UNIFI_P, { goal: 'Réserver', clic: ['Client Devices', 'la fiche de l’imprimante', 'Fixed IP Address', 'adresse', 'Apply Changes'], raccourci: 'pareil' }],
  notes: (v) => [`Plan d’adressage : imprimantes de ${v.net}.20 à ${v.net}.39.`, 'Retrouver l’imprimante dans UniFi : sa MAC (étiquette) ; son nom réseau commence souvent par NPI (HP).', 'Après la réservation : on redémarre l’imprimante pour qu’elle prenne sa nouvelle adresse.'],
  start: () => 'Aller sur le PC →',
  where: () => 'Ton PC et l’imprimante · tu pars du bureau',
  sim(v, S) {
    const world = officeWorld(v);
    world.hosts[v.cur] = { name: 'imprimante', ttl: 255, mac: v.prtMac };
    v.used.forEach((ip) => { world.hosts[ip] = { name: 'autre imprimante', ttl: 255, mac: macFrom('008077') }; });
    const clients = [
      { name: v.npi, mac: macStyles(v.prtMac).unifi, vendor: 'Hewlett Packard', kind: 'printer', port: 7, ip: v.cur },
      ...v.used.map((ip, i) => ({ name: ['Imprimante RH', 'Copieur 1er étage', 'Imprimante Direction'][i], mac: macStyles(macFrom('008077')).unifi, vendor: 'Brother Industries', kind: 'printer', port: 14 + i, ip, fixed: ip })),
      { name: `NPI${hex12(macFrom('3CD92B')).slice(6)}`, mac: macStyles(macFrom('3CD92B')).unifi, vendor: 'Hewlett Packard', kind: 'printer', port: 18, ip: v.free(150, 199) },
      { name: v.host, mac: macStyles(v.mac).unifi, vendor: 'Dell Inc.', kind: 'pc', port: 3, ip: v.ip },
    ].map((c) => ({ sw: 'Switch Étage 1', ...c }));
    const model = ufBase(v, shuffle(clients));
    const { net } = buildPC(v, S, { world, model, show: ['cmd'] });
    const me = model.clients.find((c) => sameMac(c.mac, v.prtMac));
    const d = { model: 'HP LaserJet Pro M404dn', serial: v.serial, mac: v.prtMac, ip: v.cur, ok: true, screen: () => (d.booting ? 'Démarrage…' : `Prêt · IP ${d.ip}`) };
    d.onBoot = () => { d.ok = true; if (me.fixed && me.fixed !== d.ip) { delete world.hosts[d.ip]; d.ip = me.fixed; world.hosts[d.ip] = { name: 'imprimante', ttl: 255, mac: v.prtMac }; } };
    const pp = printerPlace(S, d);
    const pl = places([
      { id: 'pc', label: '💻 Ton PC', el: net.el, onShow: () => S.emit('place', { id: 'pc' }) },
      { id: 'prt', label: '🖨️ L’imprimante', el: pp.el, onShow: () => { pp.draw(); S.emit('place', { id: 'prt' }); } },
    ], 'pc');
    return pl.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓ Client Devices : laquelle est notre imprimante ? Va lire sa MAC sur l’étiquette (onglet « 🖨️ L’imprimante »).' })) return;
    if (deskCoach(e, v, st, S, {})) return;
    if (e.type === 'sh-start' && v.route === 'clic' && !st.web?.unifi) S.coach('Ouvre Microsoft Edge.');
    if (e.type === 'place' && e.id === 'prt' && !st.label) { st.label = true; S.coach('L’étiquette donne la MAC. Dans UniFi, cherche la ligne qui a la même MAC (attention : deux imprimantes HP !).'); }
    if (e.type === 'uf-client-open') {
      if (sameMac(e.mac, v.prtMac)) { st.found = true; S.coach(`C’est elle ✓ Coche « Fixed IP Address » et choisis une adresse libre entre ${v.net}.20 et ${v.net}.39 (regarde celles déjà prises dans la liste).`); }
      else if (/^NPI/.test(e.name || '')) S.coach('C’est une HP aussi… mais compare la MAC avec l’étiquette : ce n’est pas la nôtre.');
    }
    if (e.type === 'uf-client-save' && sameMac(e.mac, v.prtMac)) {
      if (!e.ok) S.coach('UniFi refuse : lis le message rouge. Choisis une adresse libre de la plage des imprimantes.');
      else if (!e.fixed) S.coach('« Fixed IP Address » n’est pas coché : rien n’est réservé.');
      else if (!inRange(e.fixed, v.net, 20, 39)) S.coach(`UniFi accepte, mais le plan d’adressage dit : imprimantes entre ${v.net}.20 et ${v.net}.39. Change l’adresse.`);
      else { st.fixedIp = e.fixed; S.coach(`Réservé : ${e.fixed} ✓ L’imprimante prendra cette adresse à son prochain démarrage. Va sur « 🖨️ L’imprimante » et redémarre-la.`); }
    }
    if (e.type === 'uf-client-save' && e.ok && !sameMac(e.mac, v.prtMac)) S.coach('Attention : ce n’est pas la bonne imprimante ! Compare avec la MAC de l’étiquette.');
    if (e.type === 'prt-reboot' && st.fixedIp) S.coach(`L’écran affiche ${e.ip} ✓ Vérifie depuis ton PC : ping ${e.ip}.`);
    if (e.type === 'prt-reboot' && !st.fixedIp) S.coach('Elle a redémarré… sans réservation, elle garde une adresse au hasard. Fais d’abord la réservation dans UniFi.');
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Trouve la bonne imprimante dans UniFi (compare avec l’étiquette).', solution: (v) => `Étiquette : MAC ${macStyles(v.prtMac).unifi} › Client Devices › la ligne avec cette MAC.`, hints: ['Onglet « 🖨️ L’imprimante » : l’étiquette donne la MAC.', 'Deux imprimantes HP (NPI…) : seule la MAC les distingue.'], done: (e, v) => e.type === 'uf-client-open' && sameMac(e.mac, v.prtMac) },
    { text: 'Réserve-lui une adresse libre de la plage des imprimantes.', solution: (v) => `Fixed IP Address ✓ › une adresse de ${v.net}.20 à ${v.net}.39 qui n’est pas déjà prise › Apply Changes.`, hints: [(v) => `Plage des imprimantes : ${v.net}.20 à ${v.net}.39.`, 'Regarde les adresses déjà prises dans la liste, et choisis-en une autre.'], done: (e, v) => e.type === 'uf-client-save' && e.ok && sameMac(e.mac, v.prtMac) && e.fixed && inRange(e.fixed, v.net, 20, 39) },
    { text: 'Redémarre l’imprimante pour qu’elle prenne sa nouvelle adresse.', solution: '🖨️ L’imprimante › 🔁 Éteindre et rallumer.', hints: ['Onglet « 🖨️ L’imprimante ».', 'Le bouton « Éteindre et rallumer ».'], done: (e, v, st) => e.type === 'prt-reboot' && !!st.fixedIp },
    { type: 'cmd', text: 'Vérifie depuis ton PC : l’imprimante répond à sa nouvelle adresse.', solution: (v) => 'ping + l’adresse réservée.', hints: ['Ouvre l’invite de commandes sur ton PC.', 'ping + la nouvelle adresse (elle est sur l’écran de l’imprimante).'], done: (e, v, st) => e.type === 'ping' && e.ok && e.ip === st.fixedIp },
  ],
  quizzes: [{ after: 3, q: () => 'Pourquoi réserver dans le DHCP plutôt que taper l’adresse sur l’imprimante ?', options: () => [
    { t: 'Tout est noté au même endroit, et le DHCP ne donnera jamais cette adresse à un autre', ok: true, f: 'Oui : c’est la méthode propre. Pas de conflit possible, et on voit tout dans UniFi.' },
    { t: 'C’est plus rapide pour l’imprimante', f: 'Non, la vitesse est la même. L’avantage : tout est au même endroit, sans risque de conflit.' },
    { t: 'Une imprimante ne sait pas avoir d’adresse fixe', f: 'Si, elle sait. Mais le DHCP ne le saurait pas : il pourrait donner la même à un autre (conflit !).' }] }],
  lesson: (v) => ['Réservation DHCP = toujours la même adresse pour une MAC (UniFi : Fixed IP Address).', `Respecter le plan d’adressage : imprimantes de ${v.net}.20 à ${v.net}.39.`, 'Puis redémarrer l’appareil, et vérifier avec un ping.'],
  flemme: () => 'Imprimante qui change d’adresse : UniFi › Client Devices › sa fiche › Fixed IP Address › redémarrer.',
});

// ========== 6. 👑 Boss : l'appareil mystère ==========
const boss = mission({
  id: 'reseau-z2-boss', island: 'reseau', zone: 2, n: 9, boss: true, minutes: 18,
  title: 'L’appareil mystère',
  words: wordsZ2,
  variant() {
    const b = baseVariant(), ps = people(3);
    return { ...b, prt: b.free(20, 39), prtMac: macFrom('3CD92B'), piMac: macFrom('B827EB'), owner: ps[1], serial: `CNB${rint(1000, 9999)}K${rint(10, 99)}` };
  },
  ticket: (v) => ({ from: v.user.full, service: v.service, category: 'Imprimantes › Ne répond plus',
    subject: 'Imprimante en panne depuis lundi', message: `Bonjour, depuis lundi plus personne n’imprime. L’écran de l’imprimante dit « Conflit d’adresse IP ». Pourtant, si on fait un ping de son adresse (elle est dans UniFi), « ça répond » ! Il paraît que ${v.owner.full} a branché « un petit boîtier » vendredi…`,
    short: 'Trouver qui a pris l’adresse de l’imprimante, lui en donner une autre, rendre la sienne à l’imprimante.', solved: 'L’intrus a une autre adresse, l’imprimante a retrouvé la sienne (réservée).' }),
  intro: () => '👑 Le boss de la zone : ARP, fabricant, UniFi, réservation. Moins d’aide : à toi de mener l’enquête.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'DHCP (UniFi)', a: { name: '❓ Qui répond ?', l1: v.prt, l2: st.who ? 'Raspberry Pi' : 'MAC ?', state: st.done ? 'ok' : 'bad' }, b: { kind: 'printer', name: 'Imprimante', l1: v.prt, l2: st.done ? 'réservée ✓' : 'conflit', state: st.done ? 'ok' : 'bad' } }),
  kid: () => 'Un appareil a pris l’adresse prévue pour l’imprimante. Il faut d’abord l’identifier avec sa MAC, puis lui donner une autre adresse. Ensuite, on réserve la bonne adresse à l’imprimante pour que ça ne recommence pas.',
  compare: () => [
    ['📒', 'arp -a', 'Qui répond vraiment à cette adresse (sa MAC).'],
    ['🏭', 'Le début de la MAC', 'Le fabricant : est-ce bien une imprimante ?'],
    ['📌', 'UniFi › Fixed IP', 'Donner une autre adresse à l’intrus, réserver la bonne pour l’imprimante.'],
  ],
  paths: () => [CMDP, UNIFI_P, LOOKUP_P],
  notes: (v) => [`Plan d’adressage : imprimantes ${v.net}.20 à .39 · appareils divers ${v.net}.50 à .69.`, 'arp -d * vide la table ARP (en vrai : invite de commandes en administrateur).'],
  start: () => 'Mener l’enquête →',
  where: () => 'Ton PC et l’imprimante · tu pars du bureau',
  sim(v, S) {
    const world = officeWorld(v);
    world.hosts[v.prt] = { name: 'raspberry', ttl: 64, mac: v.piMac };
    const clients = [
      { name: 'raspberrypi', mac: macStyles(v.piMac).unifi, kind: 'pc', port: 19, ip: v.prt },
      { name: 'Imprimante étage', mac: macStyles(v.prtMac).unifi, vendor: 'Hewlett Packard', kind: 'printer', port: 7, ip: v.prt },
      { name: v.host, mac: macStyles(v.mac).unifi, vendor: 'Dell Inc.', kind: 'pc', port: 3, ip: v.ip },
      { name: `Téléphone ${v.owner.first}`, mac: macStyles(macFrom('805EC0')).unifi, vendor: 'Yealink', kind: 'phone', port: 9, ip: v.free(100, 199) },
      { name: 'Caméra parking', mac: macStyles(macFrom('FCECDA')).unifi, vendor: 'Ubiquiti Inc', kind: 'pc', port: 21, ip: v.free(50, 69), fixed: null },
    ].map((c) => ({ sw: 'Switch Étage 1', ...c }));
    const model = ufBase(v, shuffle(clients));
    model.clients.forEach((c) => { if (c.name === 'Caméra parking') c.fixed = c.ip; });
    const { net, uf } = buildPC(v, S, { world, model, lookup: true, show: ['cmd'] });
    const pi = model.clients.find((c) => sameMac(c.mac, v.piMac)), prt = model.clients.find((c) => sameMac(c.mac, v.prtMac));
    // Quand l'intrus reçoit une autre adresse, il la prend tout de suite (on simplifie) ; l'imprimante, elle, attend d'être redémarrée.
    S.st.onSave = (e) => {
      if (sameMac(e.mac, v.piMac) && e.fixed && e.fixed !== v.prt) { delete world.hosts[v.prt]; world.hosts[e.fixed] = { name: 'raspberry', ttl: 64, mac: v.piMac }; }
    };
    const d = { model: 'HP LaserJet Pro M404dn', serial: v.serial, mac: v.prtMac, ip: v.prt, ok: false, screen: () => (d.booting ? 'Démarrage…' : d.ok ? `Prêt · IP ${d.ip}` : '⚠️ Conflit d’adresse IP : réseau désactivé') };
    d.onBoot = () => {
      const free = !model.clients.some((c) => c !== prt && uf.clientIp(c) === v.prt);
      d.ok = free && prt.fixed === v.prt;
      if (free) world.hosts[v.prt] = { name: 'imprimante', ttl: 255, mac: v.prtMac };
    };
    const pp = printerPlace(S, d);
    const pl = places([
      { id: 'pc', label: '💻 Ton PC', el: net.el, onShow: () => S.emit('place', { id: 'pc' }) },
      { id: 'prt', label: '🖨️ L’imprimante', el: pp.el, onShow: () => { pp.draw(); S.emit('place', { id: 'prt' }); } },
    ], 'pc');
    const ex = exercises(S, [{ id: 'who', kind: 'choose', title: '🕵️ Qui répond à l’adresse de l’imprimante ?', questions: [{ q: `La MAC qui répond à ${v.prt} (arp -a) est-elle celle de l’imprimante (étiquette) ?`, options: shuffle([
      { t: 'Non : c’est un autre appareil qui a pris son adresse', ok: true, f: 'Exactement : le ping répond… mais ce n’est pas l’imprimante !' },
      { t: 'Oui, c’est bien l’imprimante', f: 'Compare caractère par caractère avec l’étiquette (onglet « 🖨️ L’imprimante »).' },
      { t: 'On ne peut pas savoir', f: 'Si : la MAC de l’étiquette et celle de arp -a doivent être identiques.' }]) }] }]);
    return h('div', {}, pl.el, ex.el);
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓', oui: 'Annuaire ouvert ✓' })) return;
    if (deskCoach(e, v, st, S, {})) return;
    if (e.type === 'arp' && e.entries.some((x) => x.ip === v.prt)) {
      const m = e.entries.find((x) => x.ip === v.prt).mac;
      if (sameMac(m, v.piMac) && !st.arpPi) { st.arpPi = true; S.coach('Une MAC répond à l’adresse de l’imprimante. Est-ce bien la sienne ? Compare avec l’étiquette.'); }
      if (sameMac(m, v.prtMac)) { st.done = true; S.coach('C’est enfin la MAC de l’imprimante ✓'); }
      else if (st.prtOk && sameMac(m, v.piMac)) S.coach('La table ARP se souvient encore de l’ancienne réponse ! Vide-la : arp -d *, puis ping et arp -a.');
    }
    if (e.type === 'oui-lookup' && e.prefix === 'B827EB') { st.who = true; S.coach('Un Raspberry Pi : le « petit boîtier » ! Dans UniFi, donne-lui une autre adresse (appareils divers : .50 à .69) et un nom clair.'); }
    if (e.type === 'uf-client-save') {
      S.st.onSave?.(e);
      if (sameMac(e.mac, v.prtMac) && !e.ok) S.coach('UniFi refuse : l’adresse est encore prise par l’intrus. Déplace-le d’abord.');
      if (sameMac(e.mac, v.piMac) && e.ok && e.fixed && !inRange(e.fixed, v.net, 50, 69)) S.coach(`Le plan d’adressage dit : appareils divers entre ${v.net}.50 et ${v.net}.69.`);
      else if (sameMac(e.mac, v.piMac) && e.ok && e.fixed && e.name === 'raspberrypi') S.coach('Adresse changée ✓ Donne-lui aussi un nom clair (Alias) : à qui est-il ?');
      else if (sameMac(e.mac, v.piMac) && e.ok && e.fixed) S.coach(`L’intrus est déplacé en ${e.fixed} ✓ L’adresse ${v.prt} est libre : réserve-la pour l’imprimante.`);
      else if (sameMac(e.mac, v.piMac) && e.ok) S.coach('Nom enregistré. Coche aussi « Fixed IP Address » pour lui donner une autre adresse.');
      if (sameMac(e.mac, v.prtMac) && e.ok && e.fixed === v.prt) S.coach('Adresse réservée pour l’imprimante ✓ Redémarre-la.');
    }
    if (e.type === 'prt-reboot') {
      if (st.prtFixed) { st.prtOk = true; S.coach('L’imprimante est « Prête » ✓ Vérifie depuis ton PC qu’elle répond… et que c’est bien elle (arp -a).'); }
      else S.coach('Toujours en conflit : l’adresse est encore prise, ou pas réservée pour elle.');
    }
  },
  objectives: [
    openObj('cmd', 'l’invite de commandes', CMDP),
    { type: 'cmd', text: 'Qui répond à l’adresse de l’imprimante (lue dans UniFi) ? Trouve sa MAC.', solution: (v) => `ping ${v.prt} puis arp -a`, hints: ['Un ping, puis la table ARP.', (v) => `ping ${v.prt}, puis arp -a.`], done: (e, v) => e.type === 'arp' && e.entries.some((x) => x.ip === v.prt && sameMac(x.mac, v.piMac)) },
    { text: 'Compare avec l’étiquette de l’imprimante.', solution: 'Les deux MAC sont différentes : un intrus a pris l’adresse.', hints: ['Onglet « 🖨️ L’imprimante » : la MAC est sur l’étiquette.', 'Compare les 6 premiers caractères.'], done: (e) => e.type === 'ex-done' && e.id === 'who' },
    { text: 'Trouve le fabricant de l’intrus.', solution: (v) => `${MACSITE} › B8:27:EB › Raspberry Pi Foundation.`, hints: [(v) => (v.route === 'clic' ? 'Edge › favori « MAC Vendor Lookup ».' : `⊞ + R › ${MACSITE}.`), 'Les 6 premiers caractères de la MAC trouvée avec arp -a.'], done: (e) => e.type === 'oui-lookup' && e.prefix === 'B827EB' },
    { text: 'Dans UniFi : donne à l’intrus un nom clair et une adresse de la plage « appareils divers ».', solution: (v) => `Client Devices › raspberrypi › Alias « Raspberry Pi ${v.owner.first} » › Fixed IP ${v.net}.5x (libre) › Apply.`, hints: [(v) => `Appareils divers : ${v.net}.50 à ${v.net}.69 (une adresse libre).`, 'Fiche du client › Alias + Fixed IP Address › Apply Changes.'], done: (e, v) => e.type === 'uf-client-save' && e.ok && sameMac(e.mac, v.piMac) && e.fixed && inRange(e.fixed, v.net, 50, 69) && e.name && e.name !== 'raspberrypi' },
    { text: 'Réserve l’adresse de l’imprimante pour l’imprimante.', solution: (v) => `Client Devices › Imprimante étage › Fixed IP ${v.prt} › Apply.`, hints: ['Comme à la mission 5.', (v) => `Fixed IP Address : ${v.prt}.`], done: (e, v, st) => { const ok = e.type === 'uf-client-save' && e.ok && sameMac(e.mac, v.prtMac) && e.fixed === v.prt; if (ok) st.prtFixed = true; return ok; } },
    { text: 'Redémarre l’imprimante.', solution: '🖨️ L’imprimante › 🔁 Éteindre et rallumer.', hints: ['Onglet « 🖨️ L’imprimante ».', 'Bouton « Éteindre et rallumer ».'], done: (e, v, st) => e.type === 'prt-reboot' && !!st.prtFixed },
    { type: 'cmd', text: 'Prouve que son adresse répond enfin avec la MAC de l’imprimante (arp -a).', solution: (v) => `arp -d * › ping ${v.prt} › arp -a : la MAC de l’étiquette.`, hints: ['La table ARP garde l’ancienne réponse un moment.', 'arp -d * pour la vider, puis ping et arp -a.'], done: (e, v) => e.type === 'arp' && e.entries.some((x) => x.ip === v.prt && sameMac(x.mac, v.prtMac)) },
  ],
  quizzes: [{ after: 4, q: () => 'Pourquoi le ping de l’adresse de l’imprimante « répondait » alors qu’elle était en panne ?', options: () => [
    { t: 'C’est le Raspberry Pi qui répondait à sa place', ok: true, f: 'Oui : un ping qui répond prouve qu’un appareil a cette adresse… pas lequel. ARP, lui, donne la MAC.' },
    { t: 'L’imprimante répond même quand elle est en panne', f: 'Non : en conflit, elle avait coupé son réseau. C’est l’intrus qui répondait.' },
    { t: 'Le ping se trompe souvent', f: 'Le ping dit vrai : quelqu’un répond. Mais seul ARP dit qui.' }] }],
  lesson: (v) => ['Un ping qui répond ne dit pas QUI répond : arp -a donne la MAC.', 'MAC ≠ étiquette → intrus. Le début de la MAC dit sa marque (B8:27:EB = Raspberry Pi).', `UniFi : l’intrus reçoit une adresse de sa plage, l’imprimante sa réservation ${v.prt}, puis redémarrage et arp -d *.`],
  flemme: () => 'Imprimante en conflit : arp -a (qui répond ?) → fabricant → UniFi : déplacer l’intrus, réserver l’adresse → redémarrer.',
});

export const RESEAU_Z2 = [carte, arpM, fab, conflit, reserve, boss];
