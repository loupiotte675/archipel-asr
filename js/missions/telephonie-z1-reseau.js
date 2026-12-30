// Île Téléphonie · Zone 1 · Le réseau de la voix : PoE, VLAN voix, LLDP, le PC derrière le téléphone, la QoS,
// et le boss « le nouveau bureau ». Le switch est géré dans UniFi ; les téléphones dépendent vraiment de ses ports.
import { mission } from '../engine.js';
import { vlanSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { yealink, yealinkWeb, makePbx } from '../sim/phone.js';
import { cleanUrl } from '../sim/browser.js';
import { buildPC, baseVariant, UNIFI_P } from './reseau-z2-mac.js';
import { macFrom, macStyles } from '../sim/oui.js';
import { officeWorld, de } from './common.js';
import { telVariant, machines, siteObj, siteCoach, exObj, WAZO } from './telephonie-common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const SAM = 'Sam Durand (ton chef d’équipe)';
const VOIX = 20;
const UNIFI = 'UniFi Network';
const ufUrl = (v) => `https://${v.gw}`;
const PATH_PHONE = { goal: 'Ouvrir la page web du téléphone', clic: ['⊞ Démarrer', 'Microsoft Edge', 'barre d’adresse : l’IP du téléphone'], raccourci: ['⊞ Windows + R', 'http://IP-du-téléphone', 'OK'] };

// Le réseau : un switch 16 ports PoE, le réseau « Default » (VLAN 1) et « Voix » (VLAN 20). phones = [{ who, port, poe, voice, lldp }]
function voiceVariant(nPhones = 1) {
  const b = baseVariant(), t = telVariant();
  const users = shuffle(t.users.filter((u) => u.service !== 'Direction')).slice(0, nPhones);
  const ports = shuffle([2, 3, 4, 5, 6, 7]).slice(0, nPhones).sort((a, b2) => a - b2);
  return { ...b, ...t, gw: b.gw, net: b.net, mask: b.mask, ip: b.ip, users: t.users, who: users, ports };
}
function voiceNet(v, S, st, specs, { wazoPortal = false } = {}) {
  const P = {};
  for (let p = 1; p <= 16; p++) P[p] = { network: 'Default', poe: true, tagged: 'Allow All', voice: 'Voix' };
  specs.forEach((s) => Object.assign(P[s.port], { poe: s.poe !== false, voice: s.voice === false ? '' : 'Voix' }));
  const phones = specs.map((s, i) => ({ ...s, mac: s.u.line.device, ipV: `192.168.${VOIX}.${rint(30, 90)}`, ipD: `${v.net}.${rint(150, 199)}`, i }));
  const model = { site: 'Bureau', gatewayName: 'Cloud Gateway Ultra', voice: true,
    networks: [{ name: 'Default', vlan: 1, gw: v.gw, prefix: 24, dhcp: true }, { name: 'Voix', vlan: VOIX, gw: `192.168.${VOIX}.1`, prefix: 24, dhcp: true }],
    devices: [{ id: 'gw', name: 'Passerelle', model: 'Cloud Gateway Ultra', ip: v.gw, type: 'gateway' }, { id: 'sw', name: 'Switch bureau', model: 'USW Lite 16 PoE', ip: `${v.net}.2`, type: 'switch', ports: 16, poeBudget: 45 }],
    ports: P,
    clients: [...phones.map((p) => ({ sw: 'Switch bureau', name: `TEL-${p.u.ext}`, kind: 'phone', port: p.port, host: 20 + p.i, vendor: 'Yealink', poeW: 4, mac: macStyles(p.mac).unifi })),
      ...(st.pcBehind ? phones.map((p) => ({ sw: 'Switch bureau', name: `PC-${p.u.service.slice(0, 3).toUpperCase()}-${p.u.ext}`, kind: 'pc', port: p.port, host: 120 + p.i, vendor: 'Dell Inc.', mac: macStyles(macFrom('F8BC12')).unifi })) : [])] };
  const pbx = makePbx({ host: WAZO, ip: v.wazoIp, users: v.users.map((u) => ({ ...u, line: u.line && { ...u.line }, online: !phones.some((p) => p.u.id === u.id) })), devices: [], dids: v.dids, trunk: { name: 'Opérateur SIP', host: 'sip.operateur.fr', user: 'ent-0184', opUser: 'ent-0184', secret: 'ok' }, opSecret: 'ok' });
  const tels = phones.map((p) => {
    const port = () => model.ports[p.port];
    const phone = { model: 'T54W', mac: p.mac, sn: String(rint(1e11, 9e11)), ip: p.ipV, mask: '255.255.255.0', gw: `192.168.${VOIX}.1`, cable: 'internet', provisioned: true, lldp: p.lldp !== false, vlanManual: null, account: {} };
    Object.defineProperty(phone, 'power', { get: () => port().poe !== false });
    Object.defineProperty(phone, 'gw', { get: () => (phone.curVlan() === VOIX ? `192.168.${VOIX}.1` : v.gw) });
    phone.curVlan = () => { const pt = port(); if (phone.lldp && pt.voice && pt.med !== false) return VOIX; if (phone.vlanManual) return pt.tagged === 'Allow All' && phone.vlanManual === VOIX ? VOIX : null; return pt.network === 'Voix' ? VOIX : 1; };
    phone.vlanOk = () => phone.curVlan() === VOIX;
    phone.curIp = () => (phone.curVlan() === VOIX ? p.ipV : phone.curVlan() === 1 ? p.ipD : '—');
    pbx.phones.push(phone);
    const ucl = model.clients.find((c) => c.name === `TEL-${p.u.ext}`);
    if (ucl) { ucl.net = () => (phone.curVlan() === VOIX ? 'Voix' : 'Default'); ucl.ip = () => (phone.curVlan() === VOIX ? p.ipV : null); }
    const pu = pbx.users.find((x) => x.id === p.u.id);
    const tel = yealink({ S, phone, pbx });
    const web = yealinkWeb({ S, phone, pbx });
    web.onPhone(() => tel.refresh());
    return { p, phone, tel, web, pu };
  });
  const site = (t) => ({ id: `tel${t.p.i}`, title: `Yealink ${t.p.u.ext}`, url: `http://${t.phone.curIp()}`, el: t.web.el, match: (u) => u === cleanUrl(t.phone.curIp()) });
  const world = officeWorld(v);
  tels.forEach((t) => { world.hosts[t.p.ipD] = { name: `tel-${t.p.u.ext}`, ttl: 64 }; });
  const pc = buildPC(v, S, { world, model, show: ['cmd'], hidden: tels.map(site) });
  st.tels = tels; st.model = model; st.pbx = pbx;
  st.refreshPhones = () => tels.forEach((t) => t.tel.refresh());
  return { pc, tels, model, pbx, site };
}
const regOk = (st, i = 0) => !!st.pbx?.regOf(st.tels[i].phone);
// Le bon réglage : la voix est annoncée (Voice VLAN) et le PC derrière garde son réseau (Native VLAN : Default).
const portDe = (st, i = 0) => st.model.ports[st.tels[i].p.port];
const portOk = (st, i = 0) => regOk(st, i) && portDe(st, i).voice === 'Voix' && portDe(st, i).network === 'Default';
function portConseil(st, i = 0) {
  const p = portDe(st, i), n = st.tels[i].p.port;
  if (p.state === 'disabled') return `Le port ${n} est sur « Disabled » : plus rien ne passe. Remets State sur « Active ».`;
  if (p.poe === false) return `Le PoE du port ${n} est sur « Off » : le téléphone n’a plus de courant.`;
  if (p.network !== 'Default') return `Attention : « Native VLAN » est le réseau du PC branché derrière le téléphone. Sur le port ${n}, remets-le sur « Default », puis règle « Voice VLAN » dans Advanced Options.`;
  if (p.voice !== 'Voix') return `Le port ${n} n’annonce pas encore la voix. Ouvre Advanced Options, tout en bas : « Voice VLAN ».`;
  if (p.med === false) return `« LLDP-MED » est décoché sur le port ${n} : le switch n’annonce plus rien au téléphone. Recoche-le.`;
  return '';
}
const NETS = [{ name: 'VLAN 1 (PC)', color: '#27b36a' }, { name: 'VLAN 20 voix', color: '#006fff' }, { name: 'hors service', color: '#c0392b' }];
const schema = (v, st) => vlanSchema({ gwLabel: 'Passerelle', nets: NETS, devices: (st.tels || v.who.map((u, i) => ({ p: { u, port: v.ports[i] } }))).map((t) => { const vl = t.phone?.curVlan?.(); const reg = t.phone && st.pbx?.regOf(t.phone); return { port: t.p.port, kind: 'phone', name: `TEL-${t.p.u.ext}`, net: !t.phone || t.phone.power === false ? 2 : reg ? 1 : vl === 1 ? 0 : 2 }; }) });
const phoneTabs = (S, pc, tels, first = 'pc') => machines(S, [{ id: 'pc', label: '💻 Ton PC', el: pc.net.el }, ...tels.map((t) => ({ id: `tel${t.p.i}`, label: `☎️ Poste ${t.p.u.ext}`, el: t.tel.el }))], first);
function ufCoach(e, v, st, S, hello) { return siteCoach(e, v, st, S, 'unifi', UNIFI, hello); }
const ufObj = siteObj('unifi', UNIFI, ufUrl);
const phoneWebObj = (i = 0) => ({
  text: (v) => (v.route === 'clic' ? 'Ouvre la page web du téléphone : Edge, son adresse IP dans la barre d’adresse.' : 'Ouvre la page web du téléphone avec ⊞ Windows + R et son adresse IP.'),
  solution: (v) => (v.route === 'clic' ? 'Edge › barre d’adresse › http://IP-du-téléphone (lue dans Menu › État)' : '⊞ + R › http://IP-du-téléphone › OK'),
  hints: ['L’adresse IP est sur l’écran du téléphone : Menu › État (ou OK).', (v) => (v.route === 'clic' ? 'Dans Edge, tape l’adresse dans la barre en haut.' : 'Tape http:// suivi de l’adresse.')],
  done: (e, v) => e.type === 'web-go' && e.ok && e.site === `tel${i}` && (v.route === 'clic' ? ['bar', 'fav'].includes(e.via) : e.via === 'run'),
});

// ========== 1. Le PoE ==========
const poe = mission({
  id: 'telephonie-z1-poe', island: 'telephonie', zone: 1, n: 1, minutes: 11,
  title: 'L’écran tout noir',
  words: ['poe', 'switch'],
  variant: () => voiceVariant(1),
  ticket: (v) => ({ from: `${v.who[0].first} ${v.who[0].last}`, service: v.who[0].service, host: `TEL-${v.who[0].ext}`, category: 'Téléphonie › Poste éteint', subject: 'Mon téléphone ne s’allume plus', message: 'Bonjour, depuis ce matin mon téléphone est tout noir. Le câble est bien branché ! Il n’a pas de prise électrique, c’est normal ?', short: 'Le téléphone n’a plus de courant : vérifier le PoE de son port dans UniFi.', solved: `Le téléphone ${de(v.who[0].first)} s’allume.` }),
  intro: () => '🧭 Un téléphone IP n’a pas de prise électrique : le SWITCH lui envoie le courant par le câble (PoE). Si le port ne donne plus de courant, l’écran reste noir.',
  schema: (v, st) => schema(v, st),
  kid: () => 'Un téléphone de bureau reçoit son courant par le câble réseau : c’est le PoE (Power over Ethernet). Si le port du switch ne fournit pas de PoE, l’écran reste noir, même avec un câble en bon état. On le vérifie dans UniFi, sur le port concerné.',
  compare: () => [
    ['⚡', 'PoE', 'Le courant qui passe dans le câble réseau.'],
    ['🔌', 'Le port du switch', 'Réglage PoE dans Port Manager : « PoE+ » = courant fourni, « Off » = rien.'],
    ['🔋', 'Le budget PoE', 'La puissance totale que le switch peut donner (ex. 45 W).'],
  ],
  paths: () => [UNIFI_P, { goal: 'Activer le PoE', clic: ['UniFi Devices › Switch bureau', 'Port Manager', 'le port du téléphone', 'PoE : PoE+', 'Apply Changes'], raccourci: ['même chemin dans la console'] }],
  notes: () => ['Dans UniFi, l’onglet « Clients » dit sur quel port est branché chaque appareil… sauf un appareil éteint ! Regarde alors le port vide qui n’a pas d’éclair ⚡.'],
  start: () => 'Aller sur mon PC →',
  where: (v) => `Ton PC, et le téléphone ${de(v.who[0].first)}`,
  sim(v, S) {
    const st = S.st;
    const { pc, tels } = voiceNet(v, S, st, [{ u: v.who[0], port: v.ports[0], poe: false }]);
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '🔋 Le budget', questions: [{ q: 'Le switch a un budget PoE de 45 W. Un téléphone prend 4 W. Combien de téléphones au maximum ?', a: ['11'], ph: 'un nombre', why: '45 ÷ 4 = 11,25 : on ne peut pas brancher un quart de téléphone.', ok: 'Oui : 11 (et il faut garder un peu de marge).' }] }]);
    return h('div', {}, phoneTabs(S, pc, tels).el, ex.el);
  },
  react(e, v, st, S) {
    if (ufCoach(e, v, st, S, `Va dans UniFi Devices › Switch bureau › Port Manager. Le téléphone est sur le port ${v.ports[0]} (c’est noté sur l’étiquette de la prise).`)) return;
    if (e.type === 'uf-ports-applied') { st.refreshPhones(); if (e.ports.includes(v.ports[0]) && e.poe) { st.ok = true; S.coach('Le courant revient ⚡ Va voir le téléphone : il démarre.'); } else if (e.ports.includes(v.ports[0])) S.coach('Le PoE est toujours sur « Off » pour ce port.'); }
  },
  objectives: [ufObj,
    { type: 'cmd', text: (v) => `Remets le courant (PoE) sur le port ${v.ports[0]}.`, solution: (v) => `Port Manager › port ${v.ports[0]} › PoE : PoE+ › Apply Changes`, hints: ['UniFi Devices › Switch bureau › Port Manager.', 'Le port sans éclair ⚡ : PoE « Off ».'], done: (e, v, st) => e.type === 'uf-ports-applied' && !!st.ok },
    { text: 'Vérifie que le téléphone s’allume et s’enregistre.', solution: 'Onglet du téléphone : il affiche son numéro.', hints: ['Passe sur l’onglet ☎️ du téléphone.'], done: (e, v, st) => e.type === 'machine' && e.m === 'tel0' && regOk(st) },
    exObj('ask', 'Calcule le budget.', '11')],
  quizzes: [{ after: 2, q: () => 'Pourquoi le PoE est pratique pour les téléphones ?', options: () => [{ t: 'Un seul câble : le réseau ET le courant', ok: true, f: 'Oui : pas de bloc d’alimentation sur chaque bureau.' }, { t: 'Il rend le réseau plus rapide', f: 'Non, c’est juste le courant.' }] }],
  lesson: () => ['PoE = le courant par le câble réseau.', 'Écran noir : vérifier le PoE du port (UniFi › Port Manager).', 'Le switch a un budget PoE total.'],
  flemme: () => 'UniFi › Switch › Port Manager › PoE+',
});

// ========== 2. Le VLAN voix ==========
const vlan = mission({
  id: 'telephonie-z1-vlan', island: 'telephonie', zone: 1, n: 2, minutes: 12,
  title: 'Le téléphone dans le mauvais étage',
  words: ['vlan', 'vlanvoix'],
  variant: () => voiceVariant(1),
  ticket: (v) => ({ from: `${v.who[0].first} ${v.who[0].last}`, service: v.who[0].service, host: `TEL-${v.who[0].ext}`, category: 'Téléphonie › Pas de service', subject: 'Pas de service', message: 'On a déplacé mon bureau. Le téléphone s’allume, mais il affiche « Réseau indisponible ».', short: 'Le port du nouveau bureau ne met pas le téléphone dans le VLAN voix.', solved: `Le téléphone ${de(v.who[0].first)} est dans le VLAN voix et enregistré.` }),
  intro: () => '🧭 Les téléphones vivent dans leur propre réseau : le VLAN VOIX (ici le 20). C’est là que se trouve Wazo. Le port du switch doit annoncer ce VLAN au téléphone.',
  schema: (v, st) => schema(v, st),
  kid: () => 'Les téléphones ont leur propre réseau séparé, le VLAN voix. Un VLAN fait comme si on avait plusieurs switchs dans un seul boîtier. Le port du switch doit annoncer ce VLAN au téléphone. Sinon, il prend une adresse dans le réseau des PC et ne trouve pas Wazo.',
  compare: () => [
    ['📞', 'VLAN voix', 'Le réseau des téléphones, n° 20 ici.'],
    ['💻', 'VLAN données (Default)', 'Le réseau des PC, n° 1.'],
    ['🏷️', 'Voice VLAN', 'Le réglage du port, dans UniFi, qui annonce au téléphone quel VLAN utiliser.'],
  ],
  paths: () => [UNIFI_P, { goal: 'Régler le port', clic: ['UniFi Devices › Switch bureau', 'Port Manager', 'le port', 'Advanced Options', 'Voice VLAN : Voix', 'Apply Changes'], raccourci: ['même chemin'] }, { goal: 'Vérifier sur le téléphone', clic: ['Menu › État', 'ligne VLAN voix'], raccourci: ['OK', 'ligne VLAN voix'] }],
  notes: () => ['Sur le téléphone, Menu › État › ▼ : « VLAN voix : aucun » ou « 20 ».', 'Le téléphone a une IP en 192.168.20.x quand il est dans le VLAN voix.'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le téléphone ${de(v.who[0].first)}, et ton PC`,
  sim(v, S) {
    const st = S.st;
    const { pc, tels } = voiceNet(v, S, st, [{ u: v.who[0], port: v.ports[0], voice: false }]);
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🚌 Pourquoi un VLAN voix ?', questions: [{ q: 'Pourquoi met-on les téléphones dans un VLAN à part ?', options: [{ t: 'Pour protéger la voix du trafic des PC, et la prioriser', ok: true, f: 'Oui : la voix ne supporte pas d’attendre.' }, { t: 'Parce que les téléphones ne savent pas parler aux PC', f: 'Non : c’est pour la qualité et la sécurité.' }, { t: 'Pour que ça coûte moins cher', f: 'Non.' }] }] }]);
    return h('div', {}, phoneTabs(S, pc, tels, 'tel0').el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'ph-see' && e.key === 'vlan' && !st.saw) { st.saw = true; S.coach('« VLAN voix : 1 »… le téléphone est avec les PC (VLAN 1), pas dans la voie 20. Il ne trouve pas Wazo. Va régler le port dans UniFi.'); }
    if (ufCoach(e, v, st, S, `UniFi Devices › Switch bureau › Port Manager › port ${v.ports[0]} › Advanced Options : regarde « Voice VLAN ».`)) return;
    if (e.type === 'uf-ports-applied') { st.refreshPhones(); if (portOk(st)) { st.ok = true; S.coach('Le téléphone redémarre dans le VLAN 20 ✓ Va vérifier son écran.'); } else S.coach(e.ports.includes(v.ports[0]) ? portConseil(st) : `Tu as réglé un autre port. Le téléphone est sur le port ${v.ports[0]}.`); }
  },
  objectives: [
    { text: 'Sur le téléphone, regarde dans quel VLAN il est.', solution: 'Menu › État › ▼ : ligne VLAN voix', hints: ['Menu › État, puis la flèche ▼.'], done: (e) => e.type === 'ph-see' && e.key === 'vlan' },
    ufObj,
    { type: 'cmd', text: (v) => `Fais annoncer le VLAN voix sur le port ${v.ports[0]}.`, solution: (v) => `Port Manager › port ${v.ports[0]} › Advanced Options › Voice VLAN : Voix (20) › Apply Changes`, hints: ['Port Manager, le port du téléphone.', 'Ouvre « Advanced Options » : le réglage « Voice VLAN » est tout en bas.'], done: (e, v, st) => e.type === 'uf-ports-applied' && portOk(st) },
    exObj('q', 'Réponds à la question.', 'Protéger et prioriser la voix.')],
  quizzes: [{ after: 3, q: () => 'Le téléphone a l’adresse 192.168.20.41. Dans quel VLAN est-il ?', options: () => [{ t: 'Le VLAN voix (20)', ok: true, f: 'Oui : son adresse est dans le réseau de la voix.' }, { t: 'Le VLAN 1', f: 'Non : le VLAN 1, c’est le réseau des PC.' }] }],
  lesson: () => ['Téléphones = VLAN voix (ici 20), avec Wazo.', 'Le port du switch annonce ce VLAN (Voice VLAN).', 'Vérifier : Menu › État › VLAN voix.'],
  flemme: () => 'UniFi › Port Manager › Advanced Options › Voice VLAN : Voix',
});

// ========== 3. LLDP ==========
const lldp = mission({
  id: 'telephonie-z1-lldp', island: 'telephonie', zone: 1, n: 3, minutes: 12,
  title: 'Le téléphone sourd',
  words: ['lldp', 'vlanvoix'],
  variant: () => voiceVariant(1),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: `TEL-${v.who[0].ext}`, category: 'Téléphonie › Pas de service', subject: 'Téléphone d’occasion', message: `On a récupéré un téléphone d’un autre site pour ${v.who[0].first} ${v.who[0].last}. Le port du switch est bon (il annonce le VLAN voix), mais le téléphone reste dans le VLAN 1. Je crois que son ancien propriétaire a coupé une option réseau dans sa page web.`, short: 'Réactiver LLDP dans la page web du téléphone.', solved: 'Le téléphone écoute de nouveau le switch.' }),
  intro: () => '🧭 LLDP, c’est la façon dont le switch PARLE au téléphone : « tu es un téléphone ? alors mets-toi dans le VLAN 20 ». Si le téléphone n’écoute plus (LLDP coupé), il reste dans le VLAN 1.',
  schema: (v, st) => schema(v, st),
  kid: () => 'LLDP est le protocole par lequel le switch annonce au téléphone son VLAN. Si LLDP est désactivé dans le téléphone, il ignore l’annonce et reste dans le VLAN des PC. Le port du switch est alors bien réglé, mais la panne est dans le téléphone.',
  compare: () => [
    ['📢', 'LLDP', 'Link Layer Discovery Protocol : les équipements voisins s’échangent des informations.'],
    ['🔕', 'LLDP désactivé', 'Le téléphone reste dans le VLAN 1 : son adresse IP n’est pas dans la plage voix.'],
    ['✍️', 'VLAN manuel', 'On peut aussi écrire le VLAN dans le téléphone, mais il faut le faire sur chacun.'],
  ],
  paths: () => [{ goal: 'Lire l’IP du téléphone', clic: ['Menu › État'], raccourci: ['OK'] }, PATH_PHONE, { goal: 'Réactiver LLDP', clic: ['admin / admin', 'Network › Advanced', 'LLDP Active : Enabled', 'Confirm'], raccourci: ['même chose'] }],
  notes: () => ['Compte de la page web : admin / admin.', 'Après « Confirm », le téléphone redémarre son réseau : son adresse IP CHANGE (il passe dans le VLAN 20).'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le téléphone ${de(v.who[0].first)}, et ton PC`,
  sim(v, S) {
    const st = S.st;
    const { pc, tels } = voiceNet(v, S, st, [{ u: v.who[0], port: v.ports[0], lldp: false }]);
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '📢 LLDP', questions: [{ q: 'Après la correction, l’adresse IP du téléphone a changé. Pourquoi ?', options: [{ t: 'Il est passé dans le VLAN voix, qui a ses propres adresses', ok: true, f: 'Oui : chaque VLAN a son réseau (192.168.20.x pour la voix).' }, { t: 'C’est une panne', f: 'Non : c’est normal.' }, { t: 'Le DHCP est cassé', f: 'Non.' }] }] }]);
    return h('div', {}, phoneTabs(S, pc, tels, 'tel0').el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'ph-see' && e.key === 'ip' && !st.ip) { st.ip = true; S.coach('Note cette adresse : elle n’est pas en 192.168.20.x, le téléphone est dans le réseau des PC. Passe sur « 💻 Ton PC » et ouvre sa page web.'); }
    if (e.type === 'web-go' && e.ok && e.site === 'tel0') S.coach('Connecte-toi (admin / admin), puis l’onglet « Network » (réseau).');
    if (e.type === 'yw-tab' && e.tab === 'network') S.coach('LLDP Active : « Disabled ». Remets-le sur « Enabled », puis Confirm.');
    if (e.type === 'yw-net-saved') { st.refreshPhones(); if (regOk(st)) { st.ok = true; S.coach('Le téléphone a entendu le switch ✓ Il est dans le VLAN 20 et enregistré. (Sa page web n’est plus à l’ancienne adresse : normal.)'); } else S.coach('Toujours pas : LLDP doit être « Activé ».'); }
  },
  objectives: [
    { text: 'Lis l’adresse IP du téléphone.', solution: 'Menu › État (ou OK)', hints: ['Sur le téléphone.'], done: (e) => e.type === 'ph-see' && e.key === 'ip' },
    phoneWebObj(0),
    { type: 'cmd', text: 'Réactive LLDP dans la page web du téléphone.', solution: 'admin/admin › Network › LLDP Active : Enabled › Confirm', hints: ['Onglet « Network » de la page.', 'LLDP Active : Enabled.'], done: (e, v, st) => e.type === 'yw-net-saved' && regOk(st) },
    exObj('q', 'Réponds à la question.', 'Il a changé de VLAN.')],
  quizzes: [{ after: 3, q: () => 'Qui « parle » en LLDP ?', options: () => [{ t: 'Le switch et le téléphone', ok: true, f: 'Oui : entre voisins directs, sur le même câble.' }, { t: 'Wazo et l’opérateur', f: 'Non, ça c’est SIP sur le trunk.' }] }],
  lesson: () => ['LLDP : le switch annonce le VLAN voix au téléphone.', 'LLDP coupé = téléphone dans le VLAN 1 = pas de service.', 'Page web du téléphone › Réseau.'],
  flemme: () => 'Page web du téléphone › Network › LLDP Active : Enabled',
});

// ========== 4. Le PC derrière le téléphone ==========
const derriere = mission({
  id: 'telephonie-z1-pc', island: 'telephonie', zone: 1, n: 4, minutes: 10,
  title: 'Un câble pour deux',
  words: ['vlanvoix', 'vlan'],
  variant: () => voiceVariant(1),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'UniFi', category: 'Formation › Réseau voix', subject: 'Une seule prise au mur', message: `Dans le bureau ${de(v.who[0].first)}, il n’y a qu’une prise réseau. Le PC est branché DERRIÈRE le téléphone (port « PC »). Va voir dans UniFi : sur le même port, deux appareils, deux réseaux différents. Dis-moi lesquels.`, short: 'Lire dans UniFi les deux appareils d’un même port, et leurs réseaux.', solved: 'Tu comprends le PC derrière le téléphone.' }),
  intro: () => '🧭 Le téléphone a un petit switch intégré : port « Internet » vers le mur, port « PC » pour l’ordinateur. Sur le même câble passent la voix (VLAN 20, étiquetée) et les données du PC (VLAN 1).',
  schema: (v, st) => schema(v, st),
  kid: () => 'Sur un bureau, le PC se branche souvent derrière le téléphone : un seul câble va jusqu’au switch. Les paquets de la voix portent une étiquette avec leur numéro de VLAN, ceux du PC n’en ont pas. Le téléphone contient un petit switch qui les sépare. S’il est éteint, le PC perd aussi le réseau.',
  compare: () => [
    ['🏷️', 'Étiqueté (tagged)', 'Les paquets de la voix portent l’étiquette « 20 ».'],
    ['📦', 'Non étiqueté (native)', 'Les paquets du PC n’ont pas d’étiquette : réseau principal du port (VLAN 1).'],
    ['🔀', 'Le switch du téléphone', 'Deux prises au dos : « Internet » vers le mur, « PC » vers l’ordinateur.'],
  ],
  paths: () => [UNIFI_P, { goal: 'Voir les appareils', clic: ['onglet Clients (3ᵉ icône)'], raccourci: ['même chemin'] }],
  notes: () => ['Dans UniFi › Clients, chaque appareil a son port et son réseau.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const st = S.st; st.pcBehind = true;
    const { pc, tels } = voiceNet(v, S, st, [{ u: v.who[0], port: v.ports[0] }]);
    const ex = exercises(S, [
      { id: 'ask', kind: 'ask', title: '🔎 Le port partagé', questions: [{ q: `Le numéro du port où sont branchés le téléphone et le PC ${de(v.who[0].first)} :`, a: [String(v.ports[0])], ph: 'un nombre', why: 'UniFi › Clients : colonne du port.', ok: 'Oui.' }] },
      { id: 'sort', kind: 'sort', title: '🏷️ Étiqueté ou pas ?', cats: [{ id: 't', label: '🏷️ VLAN 20 étiqueté (voix)' }, { id: 'n', label: '📦 VLAN 1 sans étiquette (PC)' }], items: [
        { t: 'Le téléphone', cat: 't', why: 'Il se met dans le VLAN voix.' }, { t: 'Les appels (RTP)', cat: 't', why: 'La voix voyage dans le VLAN voix.' }, { t: 'Le PC derrière le téléphone', cat: 'n', why: 'Le PC reste dans le réseau principal.' }, { t: 'Les e-mails du PC', cat: 'n', why: 'Les données du PC.' }] }]);
    return h('div', {}, phoneTabs(S, pc, tels).el, ex.el);
  },
  react(e, v, st, S) {
    if (ufCoach(e, v, st, S, 'Va dans « Clients » (3ᵉ icône) : cherche le téléphone et le PC sur le même port.')) return;
    if (e.type === 'uf-clients') st.ok = true;
  },
  objectives: [ufObj, { text: 'Affiche la liste des appareils (Clients).', solution: 'UniFi › Clients', hints: ['3ᵉ icône à gauche.'], done: (e) => e.type === 'uf-clients' }, exObj('ask', 'Trouve le port.', (v) => String(v.ports[0])), exObj('sort', 'Range : étiqueté ou pas ?', 'Téléphone et voix = 20 étiqueté ; PC = VLAN 1.')],
  quizzes: [{ after: 2, q: () => 'Le câble du mur est branché dans le port « PC » du téléphone, et le PC dans « Internet ». Que se passe-t-il ?', options: () => [{ t: 'Rien ne marche bien : il faut inverser', ok: true, f: 'Oui : « Internet » vers le mur, « PC » vers l’ordinateur.' }, { t: 'Aucune différence', f: 'Si : les deux prises n’ont pas le même rôle.' }] }],
  lesson: () => ['Une prise, deux appareils : téléphone + PC derrière.', 'Voix = VLAN 20 étiqueté ; PC = VLAN 1 sans étiquette.', 'Internet → mur, PC → ordinateur.'],
  flemme: () => 'UniFi › Clients : même port, deux réseaux.',
});

// ========== 5. La QoS ==========
const qos = mission({
  id: 'telephonie-z1-qos', island: 'telephonie', zone: 1, n: 5, minutes: 10,
  title: 'La voix passe en premier',
  words: ['qos', 'rtp'],
  variant: () => voiceVariant(1),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: `TEL-${v.who[0].ext}`, category: 'Formation › QoS', subject: 'La priorité de la voix', message: `Va lire dans la page web du téléphone ${de(v.who[0].first)} les valeurs de QoS (DSCP) de la voix et de la signalisation. On en aura besoin pour régler le pare-feu.`, short: 'Lire les valeurs DSCP dans la page web du téléphone.', solved: 'Tu connais les valeurs de priorité de la voix.' }),
  intro: () => '🧭 La QoS (qualité de service) donne la PRIORITÉ à la voix. Le téléphone colle une étiquette de priorité (DSCP) sur ses paquets : 46 pour la voix, 26 pour SIP.',
  schema: (v, st) => schema(v, st),
  kid: () => 'La voix ne supporte pas l’attente : quelques dixièmes de seconde de retard, et l’appel devient haché. La QoS (qualité de service) donne une marque aux paquets de voix, pour que le switch et le routeur les fassent passer en premier. Un téléchargement, lui, peut attendre.',
  compare: () => [
    ['🔊', 'DSCP 46 (EF)', 'La marque habituelle de la voix : priorité haute. DSCP = le champ du paquet qui contient cette marque.'],
    ['🔔', 'DSCP 26 (AF31)', 'La marque souvent utilisée pour la signalisation SIP.'],
    ['💻', 'DSCP 0', 'Le trafic normal, sans priorité.'],
  ],
  paths: () => [{ goal: 'Lire l’IP du téléphone', clic: ['Menu › État'], raccourci: ['OK'] }, PATH_PHONE, { goal: 'Lire la QoS', clic: ['admin / admin', 'Network', 'Voice QoS'], raccourci: ['même chose'] }],
  notes: () => ['EF = Expedited Forwarding (« envoi express »).', 'Il faut aussi que les switchs et le routeur RESPECTENT ces marques.'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le téléphone ${de(v.who[0].first)}, et ton PC`,
  sim(v, S) {
    const st = S.st;
    const { pc, tels } = voiceNet(v, S, st, [{ u: v.who[0], port: v.ports[0] }]);
    tels[0].phone.qos = { voice: 46, sip: 26 };
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '🚑 Les priorités', questions: [{ q: 'DSCP de la voix (RTP) :', a: ['46'], ph: 'un nombre', why: 'Page web › Réseau › QoS.', ok: 'Oui : EF, la priorité maximale.' }, { q: 'DSCP de la signalisation (SIP) :', a: ['26'], ph: 'un nombre', why: 'Juste en dessous.', ok: 'Oui.' }] },
      { id: 'q', kind: 'choose', title: '🚦 Quand ça compte', questions: [{ q: 'La QoS sert surtout quand…', options: [{ t: 'Le réseau est chargé (gros téléchargements, sauvegardes)', ok: true, f: 'Oui : quand tout est fluide, tout passe de toute façon.' }, { t: 'Le téléphone est éteint', f: 'Non !' }, { t: 'On appelle en interne seulement', f: 'Non : interne ou externe, la voix doit passer.' }] }] }]);
    return h('div', {}, phoneTabs(S, pc, tels, 'tel0').el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'web-go' && e.ok && e.site === 'tel0') S.coach('admin / admin, puis l’onglet « Network ».');
    if (e.type === 'yw-tab' && e.tab === 'network') { st.ok = true; S.coach('En bas : « QoS ». Note les deux valeurs.'); }
  },
  objectives: [
    { text: 'Lis l’adresse IP du téléphone.', solution: 'Menu › État (ou OK)', hints: ['Sur le téléphone.'], done: (e) => e.type === 'ph-see' && e.key === 'ip' },
    phoneWebObj(0),
    { text: 'Ouvre l’onglet Network (réseau) de la page web.', solution: 'admin / admin › Network', hints: ['Connexion : admin / admin.'], done: (e) => e.type === 'yw-tab' && e.tab === 'network' },
    exObj('ask', 'Note les deux valeurs DSCP.', '46 et 26'), exObj('q', 'Réponds à la question.', 'Quand le réseau est chargé.')],
  quizzes: [{ after: 4, q: () => 'Pourquoi la voix a-t-elle besoin de priorité, et pas un e-mail ?', options: () => [{ t: 'La voix est en direct : un retard s’entend tout de suite', ok: true, f: 'Oui : un e-mail en retard d’une seconde, personne ne le voit.' }, { t: 'La voix est plus lourde', f: 'Non : c’est même léger. C’est le temps réel qui compte.' }] }],
  lesson: () => ['QoS = priorité à la voix.', 'DSCP 46 (EF) pour la voix, 26 pour SIP.', 'Utile quand le réseau est chargé.'],
  flemme: () => 'Page web du téléphone › Réseau › QoS : 46 / 26',
});

// ========== 6. 👑 Boss : le nouveau bureau ==========
const boss = mission({
  id: 'telephonie-z1-boss', island: 'telephonie', zone: 1, n: 9, boss: true, minutes: 18,
  title: 'Le nouveau bureau',
  words: ['poe', 'vlanvoix', 'lldp'],
  variant: () => voiceVariant(3),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'Nouveau bureau', category: 'Téléphonie › Déménagement', subject: 'Trois téléphones en panne', message: `Le service a déménagé. Trois téléphones ne marchent pas : ${v.who.map((u) => `${u.ext} (${u.first})`).join(', ')}. L’un est tout noir, les deux autres affichent « Pas de service ». Répare-les tous.`, short: 'Trois pannes différentes : PoE, VLAN voix du port, LLDP du téléphone.', solved: 'Les trois téléphones marchent.' }),
  intro: () => '👑 Le boss du réseau de la voix : trois téléphones, trois causes. Regarde chaque téléphone (écran, État, VLAN), puis répare au bon endroit (UniFi ou page web du téléphone).',
  schema: (v, st) => schema(v, st),
  kid: () => 'Trois téléphones ne marchent pas, pour trois raisons différentes. Écran noir : pas de courant. Mauvaise adresse IP : le VLAN n’est pas annoncé par le port, ou le téléphone ne l’écoute pas. On regarde l’écran, puis le port, puis les réglages.',
  compare: () => [
    ['⚡', 'Écran noir', 'Le PoE du port.'],
    ['🏷️', 'VLAN 1 alors que LLDP est actif', 'Le Voice VLAN du port manque.'],
    ['🔕', 'VLAN 1 alors que le port est bon', 'Le LLDP du téléphone est coupé.'],
  ],
  paths: () => [UNIFI_P, PATH_PHONE],
  notes: () => ['Commence par regarder chaque téléphone : Menu › État (IP, VLAN).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC et trois téléphones',
  sim(v, S) {
    const st = S.st;
    const causes = shuffle(['poe', 'voice', 'lldp']);
    st.causes = causes;
    const specs = v.who.map((u, i) => ({ u, port: v.ports[i], poe: causes[i] !== 'poe', voice: causes[i] !== 'voice', lldp: causes[i] !== 'lldp' }));
    const { pc, tels } = voiceNet(v, S, st, specs);
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🔎 Le diagnostic', questions: tels.map((t, i) => ({ q: `Le poste ${t.p.u.ext} : quelle était la panne ?`, options: [['poe', 'Pas de courant (PoE)'], ['voice', 'Le port n’annonçait pas le VLAN voix'], ['lldp', 'Le téléphone n’écoutait pas LLDP']].map(([k, tx]) => ({ t: tx, ok: k === causes[i], f: k === causes[i] ? 'Oui.' : 'Non : relis ce que tu as réparé pour ce poste.' })) })) }]);
    return h('div', {}, phoneTabs(S, pc, tels).el, ex.el);
  },
  react(e, v, st, S) {
    if (['uf-ports-applied', 'yw-net-saved'].includes(e.type)) {
      st.refreshPhones();
      const ok = st.tels.map((t, i) => portOk(st, i));
      if (ok.every(Boolean)) { st.ok = true; S.coach('Les trois téléphones sont enregistrés ✓'); } else S.coach(`Encore ${ok.filter((x) => !x).length} téléphone(s) à réparer.`);
    }
  },
  objectives: [
    ufObj,
    { type: 'cmd', text: 'Répare les trois téléphones.', solution: 'Écran noir → PoE du port ; VLAN 1 → Voice VLAN du port (Advanced Options), ou LLDP dans la page web du téléphone.', hints: ['Regarde l’état de chaque téléphone (État › VLAN).', 'Port sans PoE, port sans Voice VLAN, téléphone sans LLDP.'], done: (e, v, st) => ['uf-ports-applied', 'yw-net-saved'].includes(e.type) && st.tels.every((t, i) => portOk(st, i)) },
    exObj('q', 'Pour chaque poste, nomme la panne.', 'Selon ce que tu as réparé.')],
  quizzes: [{ after: 3, q: () => 'Un téléphone a une IP du réseau des PC (pas 192.168.20.x). Tu penses à…', options: () => [{ t: 'Un problème de VLAN voix (port ou LLDP)', ok: true, f: 'Oui : il est dans le réseau des PC.' }, { t: 'Un problème de PoE', f: 'Non : s’il a une IP, il a du courant.' }] }],
  lesson: () => ['Écran noir : PoE.', 'Mauvais VLAN : Voice VLAN du port, ou LLDP du téléphone.', 'Toujours lire l’État du téléphone d’abord.'],
  flemme: () => 'PoE, Voice VLAN, LLDP.',
});

export const TEL_Z1 = [poe, vlan, lldp, derriere, qos, boss];
