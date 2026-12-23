// Île Imprimantes · Zone 1 · « Une adresse fixe pour l'imprimante »
// On lit l'adresse sur le panneau de l'imprimante, on trouve masque / passerelle / DNS (ipconfig /all),
// on cherche une adresse libre dans la plage des imprimantes (ping), puis on règle la page web de l'imprimante (EWS)
// ouverte dans Edge : en cliquant (Démarrer › Edge › barre d'adresse) ou au raccourci (⊞ + R http://adresse).
import { mission } from '../engine.js';
import { printSchema } from '../schema.js';
import { netPC } from '../sim/netpc.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { printerPanel, ews } from '../sim/printing.js';
import { people, lanNet, officeWorld, PATHS } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

export const PRINTERS = [
  { brand: 'Brother', model: 'MFC-L8900CDW', driver: 'Brother MFC-L8900CDW series', host: 'BRN' },
  { brand: 'HP', model: 'LaserJet Pro M404dn', driver: 'HP LaserJet Pro M404-M405 PCL 6', host: 'NPI' },
  { brand: 'Kyocera', model: 'ECOSYS M2540dn', driver: 'Kyocera ECOSYS M2540dn KX', host: 'KM' },
];
export const serial = () => Array.from({ length: 10 }, (_, i) => (i < 2 || i === 4 ? 'ABCDEFGHJKLMNPRSTUVWXYZ'[rint(0, 22)] : String(rint(0, 9)))).join('');
const last = (ip) => +String(ip).split('.').pop();
const inRange = (ip, v) => String(ip).startsWith(v.net + '.') && last(ip) >= 20 && last(ip) <= 29;
const ewsOk = (via, route) => (route === 'clic' ? via === 'bar' : via === 'run');

export default mission({
  id: 'imprimantes-z1-ip',
  island: 'imprimantes', zone: 1, n: 3, minutes: 10,
  title: 'Une adresse fixe pour l’imprimante',
  words: ['ews', 'ipfixe', 'plageimp', 'ping'],

  variant() {
    const [boss] = people(1), n = lanNet(), p = pick(PRINTERS);
    const taken = shuffle([20, 21, 22, 23, 24, 25]).slice(0, 3).sort((a, b) => a - b);
    const ip = n.free(100, 199), pip = n.free(100, 199);
    return { boss, ...n, ip, pip, taken, p, serial: serial(), service: pick(['Comptabilité', 'Accueil', 'Commercial', 'Logistique']), ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.boss.full, service: v.service, category: 'Impression › Imprimante introuvable',
    subject: 'L’imprimante disparaît tout le temps !',
    message: [`Bonjour, depuis la coupure de courant, plus personne au service ${v.service} n’arrive à imprimer sur la ${v.p.brand}. Le prestataire dit qu’elle « change d’adresse » et qu’il faudrait lui en mettre une fixe. Tu peux t’en occuper ?`, fiche(v)],
    short: 'Donne une adresse IP fixe à l’imprimante, dans la plage des imprimantes.',
    solved: `L’imprimante garde maintenant toujours la même adresse.`,
  }),
  intro: () => '🧭 Deux choses à regarder : l’imprimante elle-même (son petit écran), et ton PC. Sur le PC, tu pars du bureau.',
  schema: (v, st) => printSchema({
    pcs: [{ name: 'Ton PC', l1: v.ip, l2: 'pour régler', state: 'neutral' }, { name: `PC ${v.service}`, l1: st.fixed ? 'imprime ✓' : 'introuvable ✗', l2: '', state: st.fixed ? 'ok' : 'bad' }],
    server: null,
    printer: { name: `${v.p.brand} ${v.p.model}`, l1: st.fixed ? st.newIp : st.seenIp ? `${v.pip} (DHCP)` : '? (lis son écran)', l2: st.fixed ? 'adresse fixe ✓' : 'adresse qui change', state: st.fixed ? 'ok' : 'bad', lcd: st.fixed ? 'Prêt' : 'Prêt' },
    cables: { pc: st.fixed ? 'ok' : 'bad' }, flow: !!st.fixed,
  }),
  kid: () => 'Les PC envoient leurs documents à l’adresse IP de l’imprimante, c’est-à-dire son adresse sur le réseau. Si cette adresse change, plus rien ne s’imprime et l’imprimante paraît hors ligne. On lui donne donc une adresse fixe, dans une plage réservée aux imprimantes.',
  compare: () => [
    ['📮', 'Le DHCP', 'Le service qui donne une adresse automatiquement. Elle peut changer après une coupure : gênant pour une imprimante.'],
    ['📌', 'L’adresse IP fixe', 'Réglée dans la page web de l’imprimante, en mode « Manuelle ». Elle ne change plus.'],
    ['🔢', 'La plage .20 à .29', 'Les adresses réservées aux imprimantes. Le DHCP n’y touche pas.'],
    ['📣', 'ping avant de choisir', 'Si l’adresse répond, elle est déjà prise. Sans réponse, elle est probablement libre : un appareil éteint ne répond pas non plus.'],
    ['🌐', 'La page web de l’imprimante', 'On tape son adresse IP dans le navigateur pour la régler depuis son PC.'],
  ],
  paths: () => [
    { goal: 'Lire l’adresse de l’imprimante', clic: ['son panneau', '☰ Menu', 'Infos réseau', 'OK'], raccourci: 'pas de raccourci : on lit son écran' },
    { goal: 'Trouver masque, passerelle et DNS', clic: [...PATHS.cmd.clic, 'ipconfig /all'], raccourci: [...PATHS.cmd.raccourci, 'ipconfig /all'] },
    { goal: 'Ouvrir la page web de l’imprimante', clic: ['⊞ Démarrer', 'Microsoft Edge', 'barre d’adresse : http://adresse', 'Entrée'], raccourci: ['⊞ Windows + R', 'taper http://adresse', 'OK'] },
  ],
  notes: (v) => [
    'L’imprimante prend son adresse au DHCP : après une coupure, elle en a eu une nouvelle, et les PC cherchent encore l’ancienne.',
    `Règle de l’entreprise : les imprimantes ont une adresse fixe entre .20 et .29. Certaines sont déjà prises : à toi de trouver une adresse libre (ping).`,
    'Le masque, la passerelle et le DNS sont les mêmes que ceux des PC : tu les trouveras sur ton PC.',
  ],
  start: () => 'Aller voir l’imprimante →',
  where: (v) => `Bureau ${v.service} · l’imprimante, puis ton PC (tu pars du bureau)`,
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const printer = { brand: v.p.brand, model: v.p.model, serial: v.serial, ip: v.pip, mask: v.mask, gw: v.gw, dns: v.dc, mode: 'dhcp', host: `${v.p.host}${v.serial.slice(-6)}`, pages: rint(3000, 40000) };
    st.printer = printer;
    const world = officeWorld(v);
    world.hosts[v.pip] = { name: printer.host, ttl: 64 };
    for (const t of v.taken) world.hosts[`${v.net}.${t}`] = { ttl: 64 };
    st.world = world;
    const panel = printerPanel({ S, printer });
    st.panel = panel;
    const validate = (cfg) => {
      if (cfg.mode === 'dhcp') return 'Elle reste en DHCP : son adresse changera encore. Choisis « Manuelle ».';
      return problem(cfg, v);
    };
    const page = ews({ S, printer, validate });
    const web = edge({
      S,
      sites: [{ id: 'ews', title: `${v.p.brand} ${v.p.model}`, url: printer.ip, el: page.el, match: (u) => { if (u !== printer.ip) return false; if (page.isLost()) page.reopen(); return true; } }],
      favorites: [{ label: 'Intranet', url: 'intranet.entreprise.local' }],
    });
    const pc = { host: 'PC-TECH-01', user: 'technicien', mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [] };
    let net = null;
    const runAny = (text) => {
      if (!/^(https?:\/\/)?\d{1,3}(\.\d{1,3}){3}\/?$/i.test(text.trim()) && !/^https?:\/\//i.test(text.trim())) return false;
      net.desk.show('edge', 'run'); web.go(text, 'run');
      return true;
    };
    net = netPC({ S, pc, world, show: ['cmd'], desk: { runAny }, extraApps: [web.app] });

    const tabsBar = h('div', { class: 'machines' });
    const wrap = h('div', {}, tabsBar, panel.el, net.el);
    function showMachine(m) {
      panel.el.hidden = m !== 'prn'; net.el.hidden = m !== 'pc';
      tabsBar.replaceChildren(
        h('button', { class: m === 'prn' ? 'on' : '', onclick: () => showMachine('prn') }, '🖨️ L’imprimante'),
        h('button', { class: m === 'pc' ? 'on' : '', onclick: () => showMachine('pc') }, '💻 Ton PC'));
      S.emit('machine', { m });
    }
    showMachine('prn');
    return wrap;
  },
  react(e, v, st, S) {
    const r = v.route;
    if (e.type === 'pp-see' && e.key === 'ip' && !st.seenIp) { st.seenIp = true; S.coach(`Voilà son adresse actuelle (donnée par le DHCP). Note-la, puis passe sur « 💻 Ton PC » (en haut).`); }
    if (e.type === 'pp-see' && e.key === 'serial' && !st.seenSerial) { st.seenSerial = true; S.coach('Le numéro de série : c’est aussi le mot de passe administrateur (l’étiquette le dit).'); }
    if (e.type === 'machine' && e.m === 'pc' && !st.seenIp) S.coach('D’abord, il faut l’adresse actuelle de l’imprimante : elle est sur son petit écran (☰ Menu › Infos réseau).');
    if (e.type === 'ipconfig' && e.all && !st.ipc) { st.ipc = true; S.coach('Note le masque, la passerelle par défaut et le serveur DNS : l’imprimante aura les mêmes. Maintenant, cherche une adresse libre entre .20 et .29 avec ping.'); }
    if (e.type === 'ipconfig' && !e.all && !st.ipc) S.coach('Il manque le serveur DNS. Ajoute /all : ipconfig /all.');
    if (e.type === 'ping' && e.ip && inRange(e.ip, v)) {
      if (e.ok) S.coach(`${e.ip} répond : quelqu’un habite déjà là (une autre imprimante). Essaie une autre adresse.`);
      else { st.free = e.ip; S.coach(`${e.ip} ne répond pas : la place est libre ✓ C’est l’adresse que tu donneras à l’imprimante.`); }
    }
    if (e.type === 'ping' && e.ip && !inRange(e.ip, v) && e.ip.startsWith(v.net + '.') && last(e.ip) >= 100) S.coach('Les adresses .100 et plus, c’est le DHCP qui les distribue. Les imprimantes, c’est entre .20 et .29.');
    if (e.type === 'app-open' && e.id === 'edge') st.edgeVia = e.via;
    if (e.type === 'sh-start' && r === 'clic' && !st.ewsOpen) S.coach(st.free ? 'Le menu Démarrer est ouvert : touche « Microsoft Edge ».' : 'Le menu Démarrer est ouvert. L’invite de commandes est dans « Système Windows » ; Edge est dans la liste.');
    if (e.type === 'sh-run-open' && !st.ewsOpen) S.coach(r === 'clic' ? 'Exécuter, c’est le raccourci. Aujourd’hui, on clique : Démarrer › Microsoft Edge, puis la barre d’adresse.' : 'Pour la page de l’imprimante : tape http:// suivi de son adresse, puis OK. (Pour ipconfig : tape cmd.)');
    if (e.type === 'app-open' && e.id === 'edge' && e.via !== 'run' && e.via !== 'taskbar' && !st.ewsOpen) S.coach(r === 'clic' ? 'Voici Edge. Touche la barre d’adresse en haut, tape l’adresse de l’imprimante, puis Entrée.' : 'Aujourd’hui, on s’entraîne au raccourci : ferme Edge (✕), puis ⊞ Windows + R et http://adresse.');
    if (e.type === 'web-go' && !e.ok && /^\d/.test(e.url)) S.coach(st.fixed ? 'Rien à cette adresse. La nouvelle adresse, c’est celle que tu viens de régler.' : 'Rien à cette adresse. Relis l’adresse sur l’écran de l’imprimante (☰ Menu › Infos réseau).');
    if (e.type === 'web-go' && e.ok && e.site === 'ews') {
      if (!st.fixed && !st.ewsOpen) {
        if (ewsOk(e.via, r)) { st.ewsOpen = true; S.coach('Voici la page web de l’imprimante ✓ Va dans « Réseau ». Elle demande un mot de passe : regarde l’étiquette de l’imprimante.'); }
        else S.coach(r === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne en cliquant : Démarrer › Edge, et la barre d’adresse.' : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R, puis http://adresse.');
      }
      if (st.fixed) { st.back = true; S.coach('La page répond à sa nouvelle adresse ✓ Les PC du service pourront imprimer, même après une coupure.'); }
    }
    if (e.type === 'ews-login') S.coach(e.ok ? 'Connecté ✓ Configuration IPv4 : passe en « Manuelle » et remplis les 4 cases.' : 'Mot de passe refusé. L’étiquette dit : le numéro de série. Il est dans le menu de l’imprimante (☰ Menu › Infos imprimante).');
    if (e.type === 'ews-tab' && e.tab === 'net' && !st.fixed) S.coach('Réseau : il faut d’abord te connecter (mot de passe administrateur).');
    if (e.type === 'ews-apply' && !e.ok && e.err) S.coach(e.err);
    if (e.type === 'ews-apply' && e.ok) {
      delete st.world.hosts[v.pip];
      st.world.hosts[e.cfg.ip] = { name: st.printer.host, ttl: 64 };
      st.fixed = true; st.newIp = e.cfg.ip;
      st.panel.refresh();
    }
    if (e.type === 'ews-lost') S.coach(`Normal : l’imprimante a changé d’adresse, l’ancienne page ne répond plus. Ouvre sa NOUVELLE adresse (${r === 'clic' ? 'barre d’adresse d’Edge' : '⊞ Windows + R'}).`);
  },
  objectives: [
    {
      text: 'Lis l’adresse actuelle de l’imprimante sur son écran.',
      solution: '🖨️ L’imprimante › ☰ Menu › Infos réseau › OK.',
      hints: ['L’imprimante a un petit écran et des boutons : touche « ☰ Menu ».', 'Avec ▼ choisis « Infos réseau », puis OK.'],
      done: (e) => e.type === 'pp-see' && e.key === 'ip',
    },
    {
      type: 'cmd',
      text: 'Sur ton PC : trouve le masque, la passerelle et le DNS.',
      solution: 'ipconfig /all',
      hints: ['Ouvre l’invite de commandes (Démarrer › Système Windows, ou ⊞ + R › cmd).', 'La commande qui montre TOUT, DNS compris : ipconfig /all.'],
      done: (e) => e.type === 'ipconfig' && e.all,
    },
    {
      type: 'cmd',
      text: 'Trouve une adresse libre entre .20 et .29 (ping).',
      solution: (v) => `ping ${v.net}.${[20, 21, 22, 23, 24, 25, 26].find((x) => !v.taken.includes(x))}`,
      hints: [(v) => `Essaie ping ${v.net}.20, puis .21, .22… Si ça répond, c’est pris.`, '« Délai d’attente dépassé » = personne ne répond = l’adresse est libre.'],
      done: (e, v) => e.type === 'ping' && e.ip && inRange(e.ip, v) && !e.ok,
    },
    {
      text: (v) => (v.route === 'clic' ? 'Ouvre la page web de l’imprimante en cliquant : Edge › barre d’adresse.' : 'Ouvre la page web de l’imprimante avec ⊞ Windows + R.'),
      solution: (v) => (v.route === 'clic' ? `⊞ Démarrer › Microsoft Edge › barre d’adresse : http://${v.pip} › Entrée.` : `⊞ Windows + R › http://${v.pip} › OK.`),
      hints: [(v) => (v.route === 'clic' ? 'Edge est dans le menu Démarrer.' : 'Touche « ⊞ Windows » puis « R ».'), 'L’adresse, c’est celle que tu as lue sur l’écran de l’imprimante, avec http:// devant.'],
      done: (e, v, st) => e.type === 'web-go' && e.ok && e.site === 'ews' && ewsOk(e.via, v.route) && !st.fixed,
    },
    {
      text: 'Connecte-toi : trouve le mot de passe administrateur.',
      solution: (v) => `Réseau › mot de passe : ${v.serial} (le numéro de série).`,
      hints: ['Regarde l’étiquette collée sur l’imprimante (onglet 🖨️).', 'Le numéro de série est dans ☰ Menu › Infos imprimante.'],
      done: (e) => e.type === 'ews-login' && e.ok,
    },
    {
      text: 'Réseau : mets l’adresse fixe (Manuelle) avec les bonnes valeurs.',
      solution: (v) => `Manuelle › IP : une adresse libre entre ${v.net}.20 et .29 · Masque ${v.mask} · Passerelle ${v.gw} · DNS ${v.dc} › Appliquer.`,
      hints: ['Choisis « Manuelle (adresse fixe) ».', 'IP = l’adresse libre trouvée avec ping. Masque, passerelle, DNS = ceux de ton PC (ipconfig /all).'],
      done: (e) => e.type === 'ews-apply' && e.ok,
    },
    {
      text: 'Vérifie : rouvre la page à sa nouvelle adresse.',
      solution: (v) => (v.route === 'clic' ? 'Barre d’adresse d’Edge : http://nouvelle-adresse › Entrée.' : '⊞ Windows + R › http://nouvelle-adresse › OK.'),
      hints: ['L’ancienne adresse ne marche plus : c’est normal.', 'Tape la nouvelle adresse, celle que tu viens de régler.'],
      done: (e, v, st) => e.type === 'web-go' && e.ok && e.site === 'ews' && st.fixed,
    },
  ],
  quizzes: [
    {
      after: 2,
      q: () => 'Pourquoi faire un ping AVANT de choisir l’adresse ?',
      options: () => [
        { t: 'Pour être sûr que personne n’utilise déjà cette adresse', ok: true, f: 'Oui ! Deux appareils avec la même adresse, c’est un « conflit d’adresse » : aucun des deux ne marche bien.' },
        { t: 'Pour réveiller l’imprimante', f: 'Non : le ping sert à vérifier si quelqu’un répond à cette adresse.' },
        { t: 'Pour mesurer la vitesse d’internet', f: 'Non : ici on vérifie seulement si l’adresse est déjà prise.' },
      ],
    },
    {
      after: 5,
      q: () => 'Pourquoi choisir une adresse entre .20 et .29, et pas .150 ?',
      options: () => [
        { t: 'Parce que le DHCP distribue les .100 et plus : il pourrait donner .150 à un PC', ok: true, f: 'Exactement. Les adresses fixes se mettent HORS de la plage du DHCP, sinon un jour il la donnera à quelqu’un d’autre.' },
        { t: 'Parce que les petits numéros vont plus vite', f: 'Non, la vitesse ne change pas.' },
        { t: 'Parce que .150 n’existe pas', f: 'Elle existe, mais c’est le DHCP qui la distribue : risque de conflit.' },
      ],
    },
  ],
  lesson: (v) => [
    'L’adresse actuelle d’une imprimante se lit sur son écran (☰ Menu › Infos réseau).',
    'Page web de l’imprimante : Edge › barre d’adresse, ou ⊞ Windows + R › http://adresse.',
    `Adresse fixe : dans la plage des imprimantes (.20 à .29), libre (ping), avec le masque, la passerelle et le DNS des PC.`,
  ],
  flemme: () => 'Écran de l’imprimante › ipconfig /all › ping pour trouver une place libre › page web › Réseau › Manuelle › Appliquer.',
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 À savoir'),
    [['Imprimante', `${v.p.brand} ${v.p.model}`], ['Règle', 'imprimantes : adresses .20 à .29 (hors DHCP)']].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'Adresse actuelle'), h('code', {}, '? (sur son écran)')),
    h('div', { class: 'q' }, h('span', {}, 'Mot de passe admin'), h('code', {}, '? (étiquette)')),
    h('div', { class: 'q' }, h('span', {}, 'Adresse fixe'), h('code', {}, '? (libre entre .20 et .29)')),
    h('div', { class: 'q' }, h('span', {}, 'Masque, passerelle, DNS'), h('code', {}, '? (les mêmes que les PC)')));
}
// Ce qui ne va pas dans la configuration choisie (sans donner la réponse).
function problem(c, v) {
  if (!c.ip.startsWith(v.net + '.')) return `L’adresse ${c.ip} n’est pas dans le même réseau que les PC (${v.net}.x) : plus personne ne pourrait la joindre. Rien n’a été changé.`;
  if (!inRange(c.ip, v)) return `${c.ip} n’est pas dans la plage des imprimantes (.20 à .29). Rien n’a été changé.`;
  if (v.taken.includes(last(c.ip))) return `${c.ip} est déjà prise par une autre imprimante (elle répond au ping). Choisis une adresse libre. Rien n’a été changé.`;
  if (c.mask !== v.mask) return 'Le masque n’est pas le même que celui des PC. Regarde ipconfig /all. Rien n’a été changé.';
  if (c.gw !== v.gw) return 'La passerelle n’est pas la bonne : c’est la même que celle des PC (ipconfig /all). Rien n’a été changé.';
  if (c.dns !== v.dc) return 'Le serveur DNS n’est pas le bon : c’est le même que celui des PC (ipconfig /all, ligne « Serveurs DNS »). Rien n’a été changé.';
  return null;
}
