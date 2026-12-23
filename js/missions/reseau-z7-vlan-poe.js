// Île Réseau · Zone 7 · Switch, VLAN et PoE : pourquoi des VLAN, ports « access » et « trunk »,
// le PoE (courant par le câble) et son budget, le réseau invités isolé, et le boss (PoE coupé + mauvais réseau).
import { mission } from '../engine.js';
import { lan } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { buildPC, baseVariant, webObj, webCoach, UNIFI_P } from './reseau-z2-mac.js';
import { macFrom, macStyles } from '../sim/oui.js';
import { officeWorld, deskCoach, de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const SAM = 'Sam Durand (ton chef d’équipe)';
const num = (t) => parseInt(String(t).replace(/[^\d]/g, ''), 10);
const PM = 'UniFi Devices (2ᵉ icône) › le switch › Port Manager';

// Un switch 16 ports PoE, avec plusieurs réseaux et des appareils déjà branchés.
function ufSw(v, { nets = [], clients = [], ports = {}, budget = 45 } = {}) {
  const P = {};
  for (let p = 1; p <= 16; p++) P[p] = { network: 'Default', poe: true, tagged: 'Allow All', ...(ports[p] || {}) };
  return { site: 'Bureau', gatewayName: 'Cloud Gateway Ultra',
    networks: [{ name: 'Default', vlan: 1, gw: v.gw, prefix: 24, dhcp: true }, ...nets],
    devices: [{ id: 'gw', name: 'Passerelle', model: 'Cloud Gateway Ultra', ip: v.gw, type: 'gateway' }, { id: 'sw', name: 'Switch bureau', model: 'USW Lite 16 PoE', ip: `${v.net}.2`, type: 'switch', ports: 16, poeBudget: budget }],
    ports: P, clients: clients.map((c) => ({ sw: 'Switch bureau', mac: macStyles(c.mac || macFrom(c.kind === 'phone' ? '805EC0' : 'F8BC12')).unifi, ...c })) };
}
const pcs = (v, list) => list.map((p, i) => ({ name: `PC-${v.code}-${String(i + 1).padStart(2, '0')}`, kind: 'pc', port: p, host: 101 + i, vendor: 'Dell Inc.' }));
const phones = (list) => list.map((p, i) => ({ name: `TEL-${String(i + 1).padStart(2, '0')}`, kind: 'phone', port: p, host: 11 + i, vendor: 'Yealink', poeW: 4 }));

// ========== 1. Pourquoi des VLAN ? ==========
const pourquoi = mission({
  id: 'reseau-z7-pourquoi', island: 'reseau', zone: 7, n: 1, minutes: 11,
  title: 'Pourquoi des VLAN ?',
  words: ['vlan', 'switch', 'diffusion'],
  variant: () => ({ ...baseVariant(), vVoix: pick([20, 30]), vCam: pick([60, 70]) }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › VLAN',
    subject: 'Visite du switch', message: 'Avant de toucher aux VLAN, fais le tour : quels réseaux existent, qui est dans quel réseau. Et dis-moi pourquoi on ne met pas tout le monde ensemble.',
    short: 'Lire les réseaux (VLAN) dans UniFi et comprendre pourquoi on sépare.', solved: 'Tu sais lire les VLAN d’un site et expliquer à quoi ils servent.' }),
  intro: () => '🧭 Un seul switch, mais plusieurs réseaux séparés dedans : ce sont les VLAN. On les regarde avant de les régler.',
  schema: (v) => lan({ gw: v.gw, routerSub: '3 réseaux', a: { name: 'PC', l1: 'Default (VLAN 1)', l2: '', state: 'neutral' }, b: { kind: 'server', name: 'Caméras', l1: `VLAN ${v.vCam}`, l2: 'à part', state: 'neutral' } }),
  kid: () => 'Un VLAN (Virtual LAN) coupe un switch en plusieurs réseaux séparés, comme plusieurs switchs dans un seul boîtier. Les appareils de deux VLAN différents ne se parlent que si la passerelle l’autorise. On l’utilise pour isoler les téléphones, les caméras ou les invités.',
  compare: () => [
    ['🔢', 'Un VLAN', 'Un réseau à part, avec son numéro (1, 20, 60…) et sa plage d’adresses. On les voit dans Settings › Networks.'],
    ['🔒', 'Sécurité', 'Une caméra piratée ne peut pas joindre directement les PC. Par défaut, UniFi laisse les VLAN se parler : il faut des règles.'],
    ['📣', 'Moins de trafic inutile', 'Les messages envoyés à tous (diffusions) restent dans leur VLAN.'],
  ],
  paths: () => [UNIFI_P, { goal: 'Visiter', clic: ['Settings › Networks : la liste des VLAN', 'Client Devices : qui est où'], raccourci: 'pareil' }],
  notes: () => ['Settings › Networks : nom, numéro de VLAN, adresses.', 'Client Devices : la colonne « Network » dit dans quel réseau est chaque appareil.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const nets = [{ name: 'Voix', vlan: v.vVoix, gw: `192.168.${v.vVoix}.1`, prefix: 24, dhcp: true }, { name: 'Caméras', vlan: v.vCam, gw: `192.168.${v.vCam}.1`, prefix: 24, dhcp: true }];
    const P = { 5: { network: 'Voix' }, 6: { network: 'Voix' }, 7: { network: 'Voix' }, 12: { network: 'Caméras' }, 13: { network: 'Caméras' } };
    const model = ufSw(v, { nets, ports: P, clients: [...pcs(v, [1, 2, 3]), ...phones([5, 6, 7]), { name: 'CAM-ENTREE', kind: 'pc', port: 12, host: 21, vendor: 'Hikvision', poeW: 6 }, { name: 'CAM-PARKING', kind: 'pc', port: 13, host: 22, vendor: 'Hikvision', poeW: 6 }] });
    const { net } = buildPC(v, S, { world: officeWorld(v), model, show: ['cmd'] });
    const ex = exercises(S, [
      { id: 'tour', kind: 'ask', title: '🏢 La visite', intro: 'Tout se lit dans UniFi.', questions: [
        { q: 'Combien de réseaux (VLAN) sur ce site ?', a: (t) => num(t) === 3, sol: '3', ph: 'un nombre', why: 'Settings › Networks : compte les lignes.', ok: 'Default, Voix et Caméras.' },
        { q: 'Le numéro de VLAN du réseau « Voix » :', a: (t) => num(t) === v.vVoix, sol: String(v.vVoix), ph: 'un nombre', why: 'Settings › Networks, colonne « VLAN ID ».', ok: 'Les téléphones sont à cet étage.' },
        { q: 'Dans quel réseau est CAM-ENTREE ?', a: (t) => /cam/i.test(t), sol: 'Caméras', ph: 'un nom', why: 'Client Devices, colonne « Network ».', ok: 'Les caméras sont isolées.' }] },
      { id: 'sort', kind: 'sort', title: '🗂️ Quel étage pour qui ?', cats: [{ id: 'pc', label: '💻 Default' }, { id: 'voix', label: '📞 Voix' }, { id: 'cam', label: '📷 Caméras' }], items: shuffle([
        { t: 'Le PC de la compta', cat: 'pc', why: 'Les PC restent dans le réseau principal.' }, { t: 'Le téléphone Yealink', cat: 'voix', why: 'Les téléphones vont dans « Voix ».' },
        { t: 'La caméra du parking', cat: 'cam', why: 'Les caméras vont dans leur réseau à part.' }, { t: 'Le portable du directeur', cat: 'pc', why: 'Un PC : Default.' }, { t: 'L’enregistreur des caméras', cat: 'cam', why: 'Avec les caméras.' }]) },
      { id: 'why', kind: 'choose', title: '🔒 Pourquoi séparer ?', questions: [{ q: 'Une caméra bon marché se fait pirater. Grâce au VLAN Caméras…', options: shuffle([
        { t: 'Le pirate ne peut pas parler directement aux PC : il est coincé à l’étage des caméras', ok: true, f: 'Oui : c’est la première raison des VLAN, la sécurité.' },
        { t: 'La caméra ne peut plus être piratée', f: 'Non : le VLAN ne protège pas la caméra, il protège les AUTRES.' },
        { t: 'Ça va plus vite', f: 'Un peu moins de bruit, oui, mais la vraie raison ici c’est la sécurité.' }]) }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓ Va voir Settings › Networks, puis Client Devices.' })) return;
    if (deskCoach(e, v, st, S, {})) return;
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Fais la visite : réseaux et appareils.', solution: (v) => `3 réseaux · Voix = VLAN ${v.vVoix} · CAM-ENTREE dans Caméras.`, hints: ['Settings (la roue ⚙) › Networks.', 'Client Devices (l’icône écran).'], done: (e) => e.type === 'ex-done' && e.id === 'tour' },
    { text: 'Range les appareils et explique pourquoi.', solution: 'PC → Default · téléphones → Voix · caméras → Caméras. Raison : la sécurité.', hints: ['Chaque famille d’appareils a son réseau.', 'Le VLAN protège les autres.'], done: (e) => e.type === 'ex-done' && e.id === 'why' },
  ],
  quizzes: [{ after: 2, q: () => 'Un PC du VLAN 1 peut-il parler à un téléphone du VLAN Voix ?', options: () => [
    { t: 'Seulement en passant par la passerelle, et si ses règles l’autorisent', ok: true, f: 'Oui : entre deux étages, on passe par l’accueil (la passerelle), qui contrôle.' },
    { t: 'Oui, directement, ils sont sur le même switch', f: 'Non : même switch, mais pas le même étage.' },
    { t: 'Jamais', f: 'Si la passerelle l’autorise, oui (en passant par elle).' }] }],
  lesson: (v) => ['Un VLAN = un réseau à part dans le même switch.', `Ici : Default (1) pour les PC, Voix (${v.vVoix}), Caméras (${v.vCam}).`, 'Pourquoi : sécurité d’abord, moins de bruit, priorité à la voix.'],
  flemme: () => 'VLAN = réseaux séparés dans un même switch. Settings › Networks pour les voir.',
});

// ========== 3. Port « access » ou « trunk » ==========
const trunk = mission({
  id: 'reseau-z7-trunk', island: 'reseau', zone: 7, n: 3, minutes: 14,
  title: 'Port « access » ou « trunk »',
  words: ['vlan', 'switch', 'borne'],
  variant: () => ({ ...baseVariant(), apPort: pick([14, 15, 16]), vGuest: pick([50, 80]) }),
  ticket: (v) => ({ from: 'L’accueil', service: 'Accueil', host: v.host, category: 'Réseau › Wi-Fi invités',
    subject: 'Le Wi-Fi invités ne marche plus', message: 'Bonjour, depuis que le prestataire a « rangé » le switch, les visiteurs se connectent au Wi-Fi « Invités » mais n’ont pas Internet (adresse en 169.254). Le Wi-Fi du personnel marche très bien.',
    short: 'Le port de la borne Wi-Fi doit transporter deux réseaux : le remettre en « trunk ».', solved: 'Le port de la borne transporte à nouveau tous les VLAN : les invités ont Internet.' }),
  intro: () => '🧭 Un port « access » transporte UN réseau. Une borne Wi-Fi qui diffuse deux Wi-Fi (personnel + invités) a besoin d’un port qui en transporte plusieurs : un « trunk ».',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.fixed ? `port ${v.apPort} : trunk ✓` : `port ${v.apPort} ?`, a: { name: 'Wi-Fi Personnel', l1: 'Default', l2: 'marche', state: 'ok' }, b: { kind: 'server', name: 'Wi-Fi Invités', l1: `VLAN ${v.vGuest}`, l2: st.fixed ? 'marche ✓' : '169.254…', state: st.fixed ? 'ok' : 'bad' } }),
  kid: () => 'Un port « access » transporte un seul VLAN : c’est le cas pour un PC. Un port « trunk » en transporte plusieurs sur le même câble, en ajoutant à chaque message une étiquette avec le numéro du VLAN. Il en faut un entre deux switchs, ou pour une borne qui diffuse plusieurs Wi-Fi. Panne typique : le Wi-Fi invités se connecte, mais ne donne pas d’adresse.',
  compare: () => [
    ['🔌', 'Port access', 'Un seul réseau, sans étiquette : un PC, une imprimante.'],
    ['🔀', 'Port trunk', 'Un réseau sans étiquette + d’autres VLAN avec étiquette : borne Wi-Fi, autre switch, téléphone avec un PC derrière.'],
    ['🏷️', 'Dans UniFi', '« Native VLAN » = sans étiquette · « Tagged VLAN Management : Allow All » = les autres aussi.'],
  ],
  paths: () => [UNIFI_P, { goal: 'Régler le port', clic: ['UniFi Devices', 'Switch bureau', 'Port Manager', 'port de la borne', 'Tagged VLAN Management', 'Apply Changes'], raccourci: 'pareil' }],
  notes: () => ['La borne Wi-Fi est branchée sur le switch : Client Devices te dit quel port.', 'Son Wi-Fi personnel = réseau principal (Default) ; son Wi-Fi invités = VLAN étiqueté.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const model = ufSw(v, { nets: [{ name: 'Invités', vlan: v.vGuest, gw: `192.168.${v.vGuest}.1`, prefix: 24, dhcp: true, isolate: true }], ports: { [v.apPort]: { tagged: 'Block All' } },
      clients: [...pcs(v, [1, 2, 3, 4]), { name: 'Borne Wi-Fi Accueil', kind: 'pc', port: v.apPort, host: 3, vendor: 'Ubiquiti', poeW: 9, trunk: true, mac: macFrom('FCECDA') }] });
    const { net } = buildPC(v, S, { world: officeWorld(v), model, show: ['cmd'] });
    const ex = exercises(S, [{ id: 'kind', kind: 'sort', title: '🛗 Access ou trunk ?', cats: [{ id: 'a', label: '🚪 Access (1 réseau)' }, { id: 't', label: '🛗 Trunk (plusieurs)' }], items: shuffle([
      { t: 'Un PC de bureau', cat: 'a', why: 'Un PC n’a besoin que de son réseau.' }, { t: 'Une imprimante', cat: 'a', why: 'Un seul réseau.' },
      { t: 'Une borne Wi-Fi avec 2 Wi-Fi', cat: 't', why: 'Chaque Wi-Fi est dans son VLAN : le port doit tous les transporter.' },
      { t: 'Le câble vers un 2ᵉ switch', cat: 't', why: 'L’autre switch a des appareils de tous les VLAN.' }, { t: 'Une caméra', cat: 'a', why: 'Un seul réseau (Caméras).' }]) }]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓ Où est branchée la borne ? Client Devices.' })) return;
    if (deskCoach(e, v, st, S, {})) return;
    if (e.type === 'uf-client-open' && /borne/i.test(e.name)) S.coach(`La borne est sur le port ${v.apPort}. Va voir ce port : ${PM}.`);
    if (e.type === 'uf-port-sel' && e.port === v.apPort) S.coach('Regarde « Tagged VLAN Management » : « Block All » = le port ne transporte QUE Default. Le Wi-Fi invités ne passe pas !');
    if (e.type === 'uf-ports-applied' && e.ports.includes(v.apPort)) {
      if (e.network !== 'Default') S.coach('Attention : la borne doit garder « Default » comme réseau principal (son Wi-Fi personnel et sa gestion). C’est le réglage « Tagged » qu’il faut changer.');
      else if (e.tagged !== 'Allow All') S.coach('Toujours « Block All » : le VLAN invités ne passe pas.');
      else { st.fixed = true; S.coach('Port en trunk ✓ Le Wi-Fi invités repasse par le câble. Range les exemples sous le PC.'); }
    }
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Trouve sur quel port est la borne Wi-Fi.', solution: (v) => `Client Devices › Borne Wi-Fi Accueil : port ${v.apPort}.`, hints: ['Client Devices (l’icône écran).', 'Colonne « Uplink ».'], done: (e) => e.type === 'uf-client-open' && /borne/i.test(e.name) },
    { text: 'Fais transporter tous les VLAN par ce port.', solution: (v) => `${PM} › port ${v.apPort} › Native VLAN : Default · Tagged VLAN Management : Allow All › Apply Changes.`, hints: [PM, '« Tagged VLAN Management » : Allow All.'], done: (e, v, st) => e.type === 'uf-ports-applied' && !!st.fixed },
    { text: 'Range : access ou trunk ?', solution: 'Access : PC, imprimante, caméra · Trunk : borne Wi-Fi, 2ᵉ switch.', hints: ['Combien de réseaux l’appareil utilise-t-il ?', 'Une borne avec 2 Wi-Fi = 2 réseaux.'], done: (e) => e.type === 'ex-done' && e.id === 'kind' },
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi le Wi-Fi du personnel marchait-il encore ?', options: () => [
    { t: 'Il utilise le réseau principal du port (Default), qui passe sans étiquette', ok: true, f: 'Oui : « Block All » bloque seulement les VLAN étiquetés (les invités).' },
    { t: 'Il a un meilleur mot de passe', f: 'Rien à voir : c’est une question de VLAN.' },
    { t: 'Il passe par un autre câble', f: 'Non : un seul câble pour la borne.' }] }],
  lesson: (v) => ['Access = un seul réseau (PC, imprimante). Trunk = le principal + d’autres étiquetés (borne Wi-Fi, switch).', `UniFi : port ${v.apPort} · Native VLAN Default · Tagged VLAN Management : Allow All.`, '« Block All » sur une borne = son Wi-Fi invités ne passe plus.'],
  flemme: () => 'Borne Wi-Fi à 2 réseaux : son port en « Tagged : Allow All » (trunk).',
});

// ========== 4. Le PoE ==========
const poe = mission({
  id: 'reseau-z7-poe', island: 'reseau', zone: 7, n: 4, minutes: 13,
  title: 'Le PoE : le courant par le câble',
  words: ['poe', 'switch', 'poste'],
  variant: () => ({ ...baseVariant(), newP: pick([9, 10, 11]), budget: pick([45, 60]), used1: 4 * 4 + 9 }),
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Téléphonie › Poste éteint',
    subject: 'Mon nouveau téléphone reste noir', message: `Bonjour, on m’a installé un téléphone Yealink sur la prise murale (port ${v.newP} du switch, d’après l’étiquette). Il reste complètement éteint. Il n’y a pas de prise électrique pour lui, c’est normal ?`,
    short: 'Le téléphone vit du câble (PoE) : rallumer le PoE de son port, et vérifier le budget.', solved: `PoE remis sur le port ${v.newP} : le téléphone s’allume.` }),
  intro: () => '🧭 Les téléphones IP et les bornes Wi-Fi n’ont souvent pas de prise électrique : le switch leur envoie le courant dans le câble. C’est le PoE.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'switch PoE', a: { name: 'Téléphone', l1: `port ${v.newP}`, l2: st.fixed ? 'allumé ✓' : 'éteint', state: st.fixed ? 'ok' : 'bad' }, b: { kind: 'server', name: 'Switch', l1: `budget ${v.budget} W`, l2: '', state: 'neutral' } }),
  kid: () => 'Le PoE (Power over Ethernet) alimente un appareil par le câble réseau : téléphone, borne Wi-Fi, caméra. Le switch ne peut fournir qu’une puissance totale limitée, le budget PoE. Si le PoE est coupé sur le port ou si le budget est dépassé, l’appareil reste éteint alors que son câble est bon.',
  compare: () => [
    ['⚡', 'PoE sur un port', 'Réglage dans Port Manager, port par port.'],
    ['🔋', 'Le budget PoE', 'Le total de watts disponible pour tous les ports (ex. 45 W).'],
    ['🔌', 'Pas de PoE ?', 'Un petit injecteur PoE, ou l’adaptateur secteur du téléphone.'],
  ],
  paths: () => [UNIFI_P, { goal: 'Rallumer le PoE', clic: ['UniFi Devices', 'Switch bureau', 'Port Manager', 'le port', 'PoE : PoE+', 'Apply Changes'], raccourci: 'pareil' }],
  notes: () => ['Un téléphone Yealink consomme environ 4 W, une borne Wi-Fi environ 9 W, une caméra environ 6 W.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const model = ufSw(v, { budget: v.budget, ports: { [v.newP]: { poe: false } },
      clients: [...pcs(v, [1, 2, 3]), ...phones([5, 6, 7, v.newP]), { name: 'Borne Wi-Fi', kind: 'pc', port: 16, host: 3, vendor: 'Ubiquiti', poeW: 9, trunk: true }] });
    const { net } = buildPC(v, S, { world: officeWorld(v), model, show: ['cmd'] });
    const ex = exercises(S, [
      { id: 'bud', kind: 'ask', title: '🔋 Le budget PoE', intro: 'UniFi Devices › Switch bureau › Overview : « PoE Budget ».', questions: [
        { q: 'Le budget total du switch (en W) :', a: (t) => num(t) === v.budget, sol: String(v.budget), ph: 'un nombre', why: 'Le 2ᵉ nombre de « PoE Budget ».', ok: 'Sa réserve de courant.' },
        { q: 'La consommation actuelle (en W) :', a: (t) => num(t) === v.used1, sol: String(v.used1), ph: 'un nombre', why: 'Le 1ᵉʳ nombre de « PoE Budget » (après avoir rallumé le port).', ok: 'Tout le monde est allumé.' },
        { q: 'Combien de téléphones de 4 W peut-on encore ajouter ?', a: (t) => num(t) === Math.floor((v.budget - v.used1) / 4), sol: String(Math.floor((v.budget - v.used1) / 4)), ph: 'un nombre', why: '(budget − consommation) ÷ 4, sans les virgules.', ok: 'Au-delà, il faudra un plus gros switch ou des injecteurs.' }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: `Console ouverte ✓ Va voir le port ${v.newP} : ${PM}.` })) return;
    if (deskCoach(e, v, st, S, {})) return;
    if (e.type === 'uf-port-sel' && e.port === v.newP && !st.fixed) S.coach('« PoE : 0 W (éteint) » et le réglage PoE est sur « Off » : le port ne donne pas de courant.');
    if (e.type === 'uf-ports-applied' && e.ports.includes(v.newP)) {
      if (!e.poe) S.coach('Le PoE est toujours sur « Off ».');
      else { st.fixed = true; S.coach('⚡ Le téléphone s’allume ! Regarde maintenant le budget : onglet « Overview » du switch.'); }
    }
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: (v) => `Regarde le port ${v.newP} dans le Port Manager.`, solution: PM, hints: ['UniFi Devices (2ᵉ icône), puis le switch.', 'Onglet « Port Manager », puis touche le port.'], done: (e, v) => e.type === 'uf-port-sel' && e.port === v.newP },
    { text: 'Rallume le courant sur ce port.', solution: 'PoE : PoE+ › Apply Changes.', hints: ['Le réglage « PoE ».', 'PoE+ puis Apply Changes.'], done: (e, v, st) => e.type === 'uf-ports-applied' && !!st.fixed },
    { text: 'Fais les comptes du budget PoE.', solution: (v) => `${v.budget} W · ${v.used1} W utilisés · encore ${Math.floor((v.budget - v.used1) / 4)} téléphones.`, hints: ['Overview du switch : « PoE Budget ».', '(budget − utilisé) ÷ 4.'], done: (e) => e.type === 'ex-done' && e.id === 'bud' },
  ],
  quizzes: [{ after: 3, q: () => 'Un vieux switch sans PoE, et un téléphone sans prise. Que faire ?', options: () => [
    { t: 'Un injecteur PoE entre le switch et le téléphone (ou son adaptateur secteur)', ok: true, f: 'Oui : l’injecteur ajoute le courant dans le câble.' },
    { t: 'Le brancher sur le port de la box', f: 'Les box ne font presque jamais de PoE.' },
    { t: 'Rien, il ne marchera jamais', f: 'Si : avec un injecteur ou un bloc secteur.' }] }],
  lesson: (v) => ['PoE = le courant passe par le câble (téléphones, bornes, caméras).', `UniFi : Port Manager › PoE (PoE+ / Off). Budget du switch : ${v.budget} W.`, 'Appareil PoE éteint → port en « Off », budget épuisé, ou câble abîmé.'],
  flemme: () => 'Téléphone éteint sans prise : Port Manager › PoE+ sur son port. Vérifier le budget.',
});

// ========== 5. Le réseau invités ==========
const invites = mission({
  id: 'reseau-z7-invites', island: 'reseau', zone: 7, n: 5, minutes: 15,
  title: 'Le réseau invités',
  words: ['vlan', 'unifi', 'passerelle'],
  variant: () => ({ ...baseVariant(), vG: pick([50, 80, 90]), roomP: pick([10, 11, 12]) }),
  ticket: (v) => ({ from: 'La direction', service: 'Direction', host: v.host, category: 'Réseau › Invités',
    subject: 'Prise réseau pour les visiteurs', message: `Bonjour, les visiteurs branchent leur portable sur la prise de la salle de réunion (port ${v.roomP} du switch). Ils doivent avoir Internet, mais SURTOUT ne pas voir nos PC ni nos serveurs. Le prestataire propose : réseau « Invités », VLAN ${v.vG}, passerelle 192.168.${v.vG}.1/24, isolé.`,
    short: 'Créer le réseau « Invités » isolé, et y mettre la prise de la salle de réunion.', solved: 'La prise de la salle de réunion est dans un réseau invités isolé.' }),
  intro: () => '🧭 Un invité a besoin d’Internet, pas de nos dossiers. On lui fait un réseau à part, isolé : il peut sortir sur Internet, mais pas joindre les autres réseaux.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.net ? `Invités (VLAN ${v.vG}) ✓` : 'Invités ?', a: { name: 'Portable visiteur', l1: `port ${v.roomP}`, l2: st.port ? 'Invités ✓' : 'Default !', state: st.port ? 'ok' : 'bad' }, b: { kind: 'server', name: 'Nos serveurs', l1: v.dc, l2: st.net ? 'protégés' : 'visibles !', state: st.net ? 'ok' : 'bad' } }),
  kid: () => 'Un réseau invités donne Internet aux visiteurs sans leur ouvrir les dossiers de l’entreprise. On crée un réseau avec son propre VLAN, puis on l’isole. Sans l’isolation, un visiteur branché dans la salle de réunion peut joindre les serveurs et les imprimantes.',
  compare: () => [
    ['🏷️', 'Un nouveau réseau', 'Un nom, une passerelle (192.168.x.1), un numéro de VLAN (réglage « Manual »).'],
    ['🔒', 'Isolate Network', 'Le réseau a Internet, mais ne peut pas parler aux autres réseaux.'],
    ['🔌', 'La prise', 'On met ensuite le port de la salle dans ce réseau (Native VLAN).'],
  ],
  paths: () => [UNIFI_P, { goal: '1. Créer le réseau', clic: ['Settings', 'Networks', 'New Virtual Network', 'Advanced : Manual', 'VLAN ID', 'Isolate Network', 'Add Network'], raccourci: 'pareil' }, { goal: '2. La prise', clic: ['UniFi Devices', 'Switch bureau', 'Port Manager', 'le port', 'Native VLAN : Invités', 'Apply Changes'], raccourci: 'pareil' }],
  notes: (v) => [`Invités · VLAN ${v.vG} · passerelle 192.168.${v.vG}.1 /24 · isolé.`],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const model = ufSw(v, { clients: [...pcs(v, [1, 2, 3, 4, 5]), { name: 'Portable-Visiteur', kind: 'pc', port: v.roomP, host: 150, vendor: 'Apple, Inc.', mac: macFrom('F01898') }] });
    const { net } = buildPC(v, S, { world: officeWorld(v), model, show: ['cmd'] });
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓ D’abord le réseau : Settings › Networks › New Virtual Network.' })) return;
    if (deskCoach(e, v, st, S, {})) return;
    if (e.type === 'uf-new-network') S.coach(`Nom : Invités · Router : la passerelle · Gateway : 192.168.${v.vG}.1 /24 · Advanced : Manual (VLAN ${v.vG}, Isolate Network).`);
    if (e.type === 'uf-advanced') S.coach(`VLAN ID : ${v.vG}. Et coche « Isolate Network » : c’est tout l’intérêt !`);
    if (e.type === 'uf-net-created') {
      if (!/^invit/i.test(e.name)) S.coach('Le nom demandé est « Invités ».');
      else if (e.vlan !== v.vG) S.coach(`Le prestataire a demandé le VLAN ${v.vG}. Supprime (🗑) et recrée en « Manual ».`);
      else if (!e.isolate) S.coach('Pas isolé : les invités verraient nos PC ! Supprime-le (🗑) et recrée-le en cochant « Isolate Network ».');
      else { st.net = true; S.coach(`Réseau Invités isolé ✓ Maintenant la prise de la salle : port ${v.roomP}, ${PM}.`); }
    }
    if (e.type === 'uf-net-deleted') st.net = false;
    if (e.type === 'uf-ports-applied' && e.ports.includes(v.roomP)) {
      if (!st.net) S.coach('Crée d’abord un réseau « Invités » isolé.');
      else if (!/^invit/i.test(e.network)) S.coach('Native VLAN : Invités.');
      else if (e.ports.some((p) => p !== v.roomP)) S.coach('Attention : tu as aussi changé d’autres ports ! Seul le port de la salle doit aller dans Invités.');
      else { st.port = true; S.coach('La salle de réunion est chez les invités ✓ Va voir Client Devices : le portable du visiteur a changé de réseau.'); }
    }
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Crée le réseau « Invités », isolé.', solution: (v) => `Settings › Networks › New Virtual Network : Invités · 192.168.${v.vG}.1 /24 · Manual · VLAN ${v.vG} · Isolate Network › Add.`, hints: ['Settings (la roue ⚙) › Networks › New Virtual Network.', '« Manual » fait apparaître le VLAN et « Isolate Network ».'], done: (e, v, st) => e.type === 'uf-net-created' && !!st.net },
    { text: (v) => `Mets la prise de la salle (port ${v.roomP}) dans Invités.`, solution: (v) => `${PM} › port ${v.roomP} › Native VLAN : Invités › Apply Changes.`, hints: [PM, 'Native VLAN : Invités.'], done: (e, v, st) => e.type === 'uf-ports-applied' && !!st.port },
    { text: 'Vérifie : dans quel réseau est le portable du visiteur ?', solution: 'Client Devices › Portable-Visiteur : Invités.', hints: ['Client Devices.', 'Colonne « Network ».'], done: (e, v, st) => e.type === 'uf-clients' && !!st.port && e.list.some((c) => /visiteur/i.test(c.name) && /^invit/i.test(c.network)) },
  ],
  quizzes: [{ after: 2, q: () => 'Sans « Isolate Network », que pourrait faire un visiteur ?', options: () => [
    { t: 'Passer par la passerelle pour joindre nos PC et serveurs', ok: true, f: 'Oui : un VLAN seul sépare, mais la passerelle relie les réseaux entre eux. L’isolation bloque ce passage.' },
    { t: 'Rien de plus', f: 'Si : par défaut, la passerelle laisse les réseaux se parler.' },
    { t: 'Il n’aurait pas Internet', f: 'Il aurait Internet ET nos réseaux.' }] }],
  lesson: (v) => [`Réseau invités : Settings › Networks › New Virtual Network › Manual · VLAN ${v.vG} · Isolate Network.`, `Puis la prise : Port Manager › port ${v.roomP} › Native VLAN : Invités.`, 'Un VLAN sépare ; l’isolation empêche de repasser par la passerelle.'],
  flemme: () => 'Invités : nouveau réseau + VLAN + Isolate Network, puis le port de la salle dedans.',
});

// ========== 6. 👑 Boss : téléphone éteint et PC dans le mauvais réseau ==========
const boss = mission({
  id: 'reseau-z7-boss', island: 'reseau', zone: 7, n: 9, boss: true, minutes: 17,
  title: 'Le téléphone est éteint et le PC est perdu',
  words: ['poe', 'vlan', 'switch'],
  variant: () => { const b = baseVariant(); const telP = pick([5, 6, 7]); return { ...b, vV: pick([20, 30]), telP, pcP: telP + 3 }; },
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Poste de travail',
    subject: 'Rien ne marche à mon bureau', message: 'Bonjour, depuis le passage du prestataire : mon téléphone reste noir, et mon PC a Internet… mais plus les dossiers partagés ni l’intranet ! Mon voisin n’a aucun problème.',
    short: 'Trouver dans UniFi les deux ports mal réglés, et les corriger.', solved: 'PoE rallumé pour le téléphone, PC remis dans le bon réseau.' }),
  intro: () => '👑 Le boss de la zone : deux ports mal réglés pour un seul utilisateur. À toi de les trouver.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'switch', a: { name: 'PC', l1: st.pc ? 'Default ✓' : 'Voix ?!', l2: '', state: st.pc ? 'ok' : 'bad' }, b: { kind: 'server', name: 'Téléphone', l1: st.tel ? 'allumé ✓' : 'éteint', l2: '', state: st.tel ? 'ok' : 'bad' } }),
  kid: () => 'Deux erreurs sur le même bureau, dues au passage du prestataire. Le téléphone ne reçoit plus de courant : le PoE (l’alimentation par le câble réseau) est coupé sur son port. Le PC est dans le mauvais VLAN, celui des téléphones : il a Internet, mais pas les serveurs.',
  compare: () => [
    ['🔎', 'Client Devices', 'Qui est branché où, et dans quel réseau.'],
    ['🎛️', 'Port Manager', 'Native VLAN et PoE, port par port.'],
  ],
  paths: () => [UNIFI_P],
  notes: () => ['Le PC de l’utilisateur doit être dans « Default », comme les autres PC.'],
  start: () => 'Mener l’enquête →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const model = ufSw(v, { nets: [{ name: 'Voix', vlan: v.vV, gw: `192.168.${v.vV}.1`, prefix: 24, dhcp: true }],
      ports: { 5: { network: 'Voix' }, 6: { network: 'Voix' }, 7: { network: 'Voix' }, [v.telP]: { network: 'Voix', poe: false }, [v.pcP]: { network: 'Voix' } },
      clients: [...pcs(v, [1, 2, v.pcP]).map((c, i) => (i === 2 ? { ...c, name: v.host } : c)), ...phones([5, 6, 7].filter((p) => p !== v.telP)), { name: `TEL-${v.user.first.toUpperCase()}`, kind: 'phone', port: v.telP, host: 19, vendor: 'Yealink', poeW: 4 }] });
    const { net } = buildPC(v, S, { world: officeWorld(v), model, show: ['cmd'] });
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓' })) return;
    if (deskCoach(e, v, st, S, {})) return;
    if (e.type === 'uf-ports-applied') {
      if (e.ports.includes(v.pcP)) st.pc = e.network === 'Default';
      if (e.ports.includes(v.telP)) st.tel = e.poe && e.network === 'Voix';
      if (e.ports.includes(v.telP) && e.network !== 'Voix') S.coach('Attention : le téléphone doit rester dans le réseau « Voix ».');
      else S.coach(st.pc && st.tel ? 'Les deux ports sont corrigés ✓ Vérifie dans Client Devices.' : st.pc ? 'Le PC est revenu dans Default ✓ Et le téléphone ?' : st.tel ? 'Le téléphone s’allume ✓ Et le PC ?' : 'Enregistré. Est-ce le bon réglage ?');
    }
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Remets le PC de l’utilisateur dans le bon réseau.', solution: (v) => `${PM} › port ${v.pcP} › Native VLAN : Default.`, hints: ['Client Devices : dans quel réseau est son PC ? Sur quel port ?', 'Les PC vont dans « Default ».'], done: (e, v, st) => !!st.pc },
    { text: 'Rallume son téléphone.', solution: (v) => `${PM} › port ${v.telP} › PoE : PoE+ (réseau Voix).`, hints: ['Un téléphone éteint n’apparaît pas dans Client Devices : cherche le port éteint dans le Port Manager.', 'Regarde les ports du réseau Voix (couleur), un par un.'], done: (e, v, st) => !!st.tel },
    { text: 'Vérifie dans Client Devices.', solution: 'Le PC en Default, le téléphone de nouveau présent en Voix.', hints: ['Client Devices.', 'Les deux doivent y être, dans le bon réseau.'], done: (e, v, st) => e.type === 'uf-clients' && !!st.pc && !!st.tel },
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi le PC avait-il Internet, mais pas les dossiers partagés ?', options: () => [
    { t: 'Dans le réseau Voix, il reçoit une adresse et Internet, mais pas l’accès aux serveurs du réseau Default', ok: true, f: 'Oui : le réseau Voix sort sur Internet, mais les règles le séparent des serveurs.' },
    { t: 'Le câble est abîmé', f: 'Non : Internet marchait.' },
    { t: 'Le serveur est éteint', f: 'Non : le voisin y accède.' }] }],
  lesson: (v) => ['Client Devices : qui est où. Port Manager : réseau et PoE de chaque port.', `Port ${v.pcP} (PC) → Default · port ${v.telP} (téléphone) → Voix + PoE+.`, 'Un appareil PoE éteint n’apparaît pas dans les clients : on le cherche par son port.'],
  flemme: () => 'PC dans le mauvais VLAN + téléphone sans PoE : Port Manager, port par port.',
});

export const RESEAU_Z7 = [pourquoi, trunk, poe, invites, boss];
