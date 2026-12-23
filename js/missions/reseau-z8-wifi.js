// Île Réseau · Zone 8 · Wi-Fi : les bases (SSID, bandes, canaux, sécurité), créer le Wi-Fi invités,
// connecter un PC, le signal faible (bornes et canaux), le mot de passe changé, et le boss de la salle de réunion.
import { mission } from '../engine.js';
import { lan } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { buildPC, baseVariant, webObj, webCoach, UNIFI_P } from './reseau-z2-mac.js';
import { overlap } from '../sim/wifi.js';
import { officeWorld, openObj, PATHS, de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const SAM = 'Sam Durand (ton chef d’équipe)';
const num = (t) => parseInt(String(t).replace(/[^\d]/g, ''), 10);
const CMDP = PATHS.cmd;
const WIFIP = { goal: 'Ouvrir les Paramètres Wi-Fi', clic: ['⊞ Démarrer', 'Paramètres (la roue ⚙)'], raccourci: ['⊞ Windows + R', 'taper ms-settings:network-wifi', 'OK'], run: 'ms-settings:network-wifi' };
const wifiOpen = openObj('wifi', 'les Paramètres Wi-Fi', WIFIP);
const cmdOpen = openObj('cmd', 'l’invite de commandes', CMDP);
const WIFI_UF = 'Settings (la roue ⚙ en bas à gauche) › WiFi';
const RADIOS = 'UniFi Devices › la borne › onglet « Radios »';
const bssid = () => Array.from({ length: 6 }, (_, i) => (i < 3 ? ['74', '83', 'c2'][i] : rint(16, 255).toString(16))).join(':');
const pw = () => `${pick(['Soleil', 'Marine', 'Cactus', 'Galet', 'Orage'])}${rint(10, 99)}${pick(['!', '#', '$'])}${pick(['Bleu', 'Vert', 'Lune'])}${rint(100, 999)}`;

// Un site avec des bornes UniFi (APs) et des Wi-Fi. aps: [{ id, name, ch24, ch5, s24, s5 }] (s = signal vu depuis le PC)
function site(v, { aps, wifis, cur = null, profiles = {}, nets = [] }) {
  const radios = [];
  for (const a of aps) for (const wf of wifis) {
    if (a.only && !a.only.includes(wf.name)) continue;
    if (a.s24 != null) radios.push({ ssid: wf.name, bssid: bssid(), ap: a.id, signal: a.s24, band: '2,4 GHz', channel: a.ch24, pass: wf.pass, auth: wf.security === 'Open' ? 'Ouvrir' : 'WPA2 - Personnel' });
    if (a.s5 != null) radios.push({ ssid: wf.name, bssid: bssid(), ap: a.id, signal: a.s5, band: '5 GHz', channel: a.ch5, pass: wf.pass, auth: 'WPA2 - Personnel' });
  }
  const world = officeWorld(v, { wifi: { nets: radios, profiles: { ...profiles }, cur: null } });
  if (cur) world.wifi.cur = (radios.find((r) => r.ap === cur.ap && r.ssid === cur.ssid && (!cur.band || r.band === cur.band)) || {}).bssid || null;
  const ports = {};
  for (let p = 1; p <= 16; p++) ports[p] = { network: 'Default', poe: true, tagged: 'Allow All' };
  const model = { site: 'Bureau', gatewayName: 'Cloud Gateway Ultra',
    networks: [{ name: 'Default', vlan: 1, gw: v.gw, prefix: 24, dhcp: true }, ...nets],
    devices: [{ id: 'gw', name: 'Passerelle', model: 'Cloud Gateway Ultra', ip: v.gw, type: 'gateway' }, { id: 'sw', name: 'Switch bureau', model: 'USW Lite 16 PoE', ip: `${v.net}.2`, type: 'switch', ports: 16, poeBudget: 45 },
      ...aps.map((a, i) => ({ id: a.id, name: a.name, model: 'U6 Pro', ip: `${v.net}.${5 + i}`, type: 'ap', ch24: a.ch24, ch5: a.ch5, clients: a.clients ?? rint(3, 12), util24: () => (world.wifi.nets.some((n) => n.ap === a.id && overlap(world.wifi, n)) ? rint(78, 92) : rint(18, 35)) }))],
    ports, clients: [], wifis: wifis.map((w) => ({ band: '2.4 GHz, 5 GHz', ...w })) };
  return { world, model };
}
// Ce que l'on règle dans UniFi se répercute sur les ondes (les « radios » vues par le PC).
function sync(e, world) {
  const W = world.wifi;
  if (e.type === 'uf-wifi-save' && e.ok) {
    const old = e.old || e.name;
    for (const n of W.nets.filter((x) => x.ssid === old)) Object.assign(n, { ssid: e.name, pass: e.pass });
  }
  if (e.type === 'uf-ap-save') for (const n of W.nets.filter((x) => x.ap === e.id)) n.channel = n.band === '2,4 GHz' ? (e.ch24 === 'Auto' ? 6 : e.ch24) : e.ch5;
}
const settingsCoach = (e, v, st, S) => {
  if (e.type === 'sh-start' && v.route === 'clic' && !st.opened?.wifi) { S.coach('Touche « Paramètres » (la roue ⚙), dans la liste.'); return true; }
  if (e.type === 'sh-run-open' && v.route === 'clic' && !st.opened?.wifi) { S.coach('Aujourd’hui on s’entraîne en cliquant : menu Démarrer › Paramètres.'); return true; }
  return false;
};

// ========== 1. Les bases du Wi-Fi ==========
const bases = mission({
  id: 'reseau-z8-bases', island: 'reseau', zone: 8, n: 1, minutes: 12,
  title: 'Les bases du Wi-Fi',
  words: ['borne', 'wifi', 'ssid'],
  variant: () => ({ ...baseVariant(), ch5: pick([36, 44, 149]), sig: rint(62, 88), ssid: pick(['Bureau', 'Personnel', 'Staff']) }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Wi-Fi',
    subject: 'Lire une connexion Wi-Fi', message: `Le PC portable ${de(v.user.first)} est en Wi-Fi. Trouve : le nom du Wi-Fi, la bande (2,4 ou 5 GHz), le canal et la force du signal. C’est la base de tout dépannage Wi-Fi.`,
    short: 'Lire SSID, bande, canal et signal d’une connexion Wi-Fi.', solved: 'Tu sais lire une connexion Wi-Fi.' }),
  intro: () => '🧭 Le Wi-Fi, c’est du réseau par la radio. Avant de dépanner, on apprend à lire : quel Wi-Fi, quelle bande, quel canal, quel signal.',
  schema: (v) => lan({ gw: v.gw, routerSub: 'borne Wi-Fi', a: { name: v.host, l1: 'Wi-Fi', l2: '', state: 'neutral' }, b: { kind: 'server', name: 'Borne', l1: `5 GHz · ch ${v.ch5}`, l2: '', state: 'neutral' } }),
  kid: () => 'Le Wi-Fi transporte le réseau par ondes radio. Il utilise deux grandes bandes de fréquences, 2,4 et 5 GHz, chacune découpée en canaux. Plus on s’éloigne de la borne, plus le signal baisse et plus c’est lent. Pour dépanner, on lit d’abord quatre choses : le nom du Wi-Fi, la bande, le canal et le signal.',
  compare: () => [
    ['🏷️', 'SSID', 'Le nom du Wi-Fi, celui qu’on voit dans la liste.'],
    ['📻', '2,4 GHz', 'Porte loin, traverse les murs, mais lent et encombré (seulement 3 canaux propres : 1, 6, 11).'],
    ['🚀', '5 GHz', 'Rapide, beaucoup de canaux, mais porte moins loin.'],
    ['🔐', 'Sécurité', 'WPA2 ou WPA3 avec un bon mot de passe. Jamais « ouvert » pour le personnel.'],
  ],
  paths: (v) => [WIFIP, v.route === 'clic' ? { goal: 'Lire', clic: ['Propriétés de <le Wi-Fi>'], raccourci: '' } : { goal: 'Lire (en commande)', raccourci: ['⊞ + R › cmd', 'netsh wlan show interfaces'], clic: '' }],
  notes: () => ['Paramètres › Wi-Fi › Propriétés, ou la commande netsh wlan show interfaces.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le portable ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const wf = { name: v.ssid, pass: pw(), network: 'Default', security: 'WPA2/WPA3' };
    const { world } = site(v, { aps: [{ id: 'ap1', name: 'Borne Open-space', ch24: 6, ch5: v.ch5, s24: v.sig + 8, s5: v.sig }], wifis: [wf], cur: { ap: 'ap1', ssid: wf.name, band: '5 GHz' }, profiles: { [wf.name]: wf.pass } });
    const { net } = buildPC(v, S, { world, show: ['wifi', 'cmd'] });
    const ex = exercises(S, [
      { id: 'read', kind: 'ask', title: '📻 La connexion', questions: [
        { q: 'Le nom du Wi-Fi (SSID) :', a: (t) => t.trim().toLowerCase() === wf.name.toLowerCase(), sol: wf.name, ph: '…', why: 'Ligne « SSID ».', ok: 'Le nom de la station.' },
        { q: 'La bande (2,4 ou 5) :', a: (t) => num(t) === 5, sol: '5 GHz', ph: '2,4 ou 5', why: 'Ligne « Bande » (ou « Bande réseau »).', ok: 'Rapide, mais porte moins loin.' },
        { q: 'Le canal :', a: (t) => num(t) === v.ch5, sol: String(v.ch5), ph: 'un nombre', why: 'Ligne « Canal ».', ok: 'La fréquence exacte.' },
        { q: 'Le signal (en %) :', a: (t) => num(t) === v.sig, sol: String(v.sig), ph: 'un nombre', why: 'Ligne « Signal ».', ok: 'Au-dessus de 60 %, c’est confortable.' }] },
      { id: 'band', kind: 'sort', title: '📻 2,4 ou 5 GHz ?', cats: [{ id: 'a', label: '2,4 GHz' }, { id: 'b', label: '5 GHz' }], items: shuffle([
        { t: 'Porte plus loin, traverse mieux les murs', cat: 'a', why: 'Les ondes « basses » vont plus loin.' }, { t: 'Plus rapide', cat: 'b', why: '5 GHz = plus de débit.' },
        { t: 'Seulement 3 canaux qui ne se chevauchent pas', cat: 'a', why: '1, 6 et 11.' }, { t: 'Beaucoup de canaux libres', cat: 'b', why: '36, 40, 44, 48, 149…' }]) },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (settingsCoach(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'wifi') S.coach(v.route === 'clic' ? 'Touche « Propriétés de … » : tout y est.' : 'Bien ! Maintenant, la même chose en commande : ⊞ + R › cmd, puis netsh wlan show interfaces.');
    if (e.type === 'wifi-props' || e.type === 'wifi-iface') S.coach('Lis SSID, bande, canal et signal, puis réponds sous le PC.');
  },
  objectives: [
    wifiOpen,
    { type: 'cmd', text: (v) => (v.route === 'clic' ? 'Ouvre les propriétés de la connexion Wi-Fi.' : 'Affiche la connexion Wi-Fi en commande.'), solution: (v) => (v.route === 'clic' ? 'Paramètres › Propriétés de …' : 'cmd › netsh wlan show interfaces'), hints: [(v) => (v.route === 'clic' ? 'Le lien « Propriétés de … » en haut.' : 'Ouvre cmd (⊞ + R › cmd).'), (v) => (v.route === 'clic' ? 'Propriétés de <nom du Wi-Fi>.' : 'netsh wlan show interfaces')], done: (e, v) => (v.route === 'clic' ? e.type === 'wifi-props' : e.type === 'wifi-iface') },
    { text: 'Lis la connexion et range les bandes.', solution: (v) => `${v.ssid} · 5 GHz · canal ${v.ch5} · ${v.sig} %.`, hints: ['Chaque question donne le nom de la ligne.', '2,4 = loin, 5 = rapide.'], done: (e) => e.type === 'ex-done' && e.id === 'band' },
  ],
  quizzes: [{ after: 2, q: () => 'Un Wi-Fi « ouvert » (sans mot de passe) pour le personnel ?', options: () => [
    { t: 'Jamais : n’importe qui pourrait entrer dans le réseau et espionner', ok: true, f: 'Oui : WPA2/WPA3 avec un bon mot de passe, minimum.' },
    { t: 'Oui, c’est plus pratique', f: 'Pratique… pour les pirates aussi !' },
    { t: 'Oui si le signal est faible', f: 'Le signal porte souvent jusque dans la rue.' }] }],
  lesson: (v) => ['SSID = nom du Wi-Fi · bande 2,4 GHz (loin, lent) ou 5 GHz (rapide, court) · canal · signal en %.', 'Paramètres › Wi-Fi › Propriétés, ou netsh wlan show interfaces.', 'Sécurité : WPA2/WPA3, jamais ouvert pour le personnel.'],
  flemme: () => 'netsh wlan show interfaces : SSID, bande, canal, signal.',
});

// ========== 2. Créer le Wi-Fi invités ==========
const invites = mission({
  id: 'reseau-z8-invites', island: 'reseau', zone: 8, n: 2, minutes: 13,
  title: 'Créer le Wi-Fi invités',
  words: ['wifi', 'vlan', 'unifi'],
  variant: () => ({ ...baseVariant(), vG: pick([50, 80]) }),
  ticket: (v) => ({ from: 'La direction', service: 'Direction', host: v.host, category: 'Réseau › Wi-Fi',
    subject: 'Un Wi-Fi pour les visiteurs', message: 'Bonjour, les visiteurs demandent sans arrêt le code du Wi-Fi du personnel. Pouvez-vous créer un Wi-Fi « Invités », avec son propre mot de passe, qui n’ait accès qu’à Internet ? Le réseau « Invités » (isolé) existe déjà sur le switch.',
    short: 'Créer le Wi-Fi « Invités » relié au réseau Invités, avec un mot de passe.', solved: 'Le Wi-Fi « Invités » est diffusé, dans le réseau isolé.' }),
  intro: () => '🧭 Un Wi-Fi (un nom + un mot de passe) arrive toujours dans un réseau (un VLAN). Le Wi-Fi invités doit arriver dans le réseau Invités, isolé.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: `Invités · VLAN ${v.vG}`, a: { name: 'Wi-Fi Invités', l1: st.ok ? 'diffusé ✓' : 'à créer', l2: '', state: st.ok ? 'ok' : 'neutral' }, b: { kind: 'server', name: 'Nos PC', l1: 'Default', l2: 'protégés', state: 'neutral' } }),
  kid: () => 'Chaque Wi-Fi est relié à un réseau (un VLAN). C’est ce choix qui décide à quoi ont accès les appareils connectés. Un Wi-Fi « Invités » relié au réseau des bureaux donnerait les dossiers partagés à tous les visiteurs.',
  compare: () => [
    ['📛', 'Name (SSID)', 'Le nom que les visiteurs voient.'],
    ['🔑', 'Password', '8 caractères minimum, différent de celui du personnel.'],
    ['🌐', 'Network', 'Le réseau où arrivent les appareils : « Invités », pas « Default ».'],
  ],
  paths: () => [UNIFI_P, { goal: 'Créer le Wi-Fi', clic: ['Settings', 'WiFi', 'Create New', 'Name · Password · Network', 'Apply Changes'], raccourci: 'pareil' }],
  notes: () => ['Un mot de passe solide : 12 caractères ou plus, mélangés. Pas le nom de l’entreprise !'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const { world, model } = site(v, { aps: [{ id: 'ap1', name: 'Borne Accueil', ch24: 1, ch5: 36, s24: 70, s5: 60 }], wifis: [{ name: 'Bureau', pass: pw(), network: 'Default', security: 'WPA2/WPA3' }], nets: [{ name: 'Invités', vlan: v.vG, gw: `192.168.${v.vG}.1`, prefix: 24, dhcp: true, isolate: true }] });
    const { net } = buildPC(v, S, { world, model, show: ['cmd'] });
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: `Console ouverte ✓ ${WIFI_UF}.` })) return;
    if (e.type === 'uf-wifi-new') S.coach('Name : Invités · Password : un mot de passe solide (12 caractères) · Network : Invités · Security : WPA2/WPA3.');
    if (e.type === 'uf-wifi-save' && !e.ok) S.coach('UniFi refuse : lis le message rouge.');
    if (e.type === 'uf-wifi-save' && e.ok && e.isNew) {
      if (!/^invit/i.test(e.name)) S.coach('Le nom demandé est « Invités ».');
      else if (e.network !== 'Invités') S.coach('Attention : ce Wi-Fi arrive dans le réseau des bureaux ! Ouvre-le et choisis Network : Invités.');
      else if (e.security === 'Open') S.coach('Sans mot de passe, n’importe qui dans la rue l’utilise. Mets WPA2/WPA3.');
      else if (e.pass.length < 12) { st.ok = true; S.coach('Créé ✓ (Conseil : 12 caractères ou plus, c’est mieux.)'); }
      else { st.ok = true; S.coach('Wi-Fi Invités créé ✓ dans le réseau isolé.'); }
    }
    if (e.type === 'uf-wifi-save' && e.ok && !e.isNew && /^invit/i.test(e.name) && e.network === 'Invités' && e.security !== 'Open') { st.ok = true; S.coach('Corrigé ✓ Le Wi-Fi Invités arrive dans le bon réseau.'); }
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Crée le Wi-Fi « Invités », relié au réseau Invités.', solution: `${WIFI_UF} › Create New : Invités · mot de passe · Network : Invités · WPA2/WPA3.`, hints: [WIFI_UF, '« Network » : Invités.'], done: (e, v, st) => e.type === 'uf-wifi-save' && !!st.ok },
  ],
  quizzes: [{ after: 1, q: () => 'Pourquoi un mot de passe différent de celui du personnel ?', options: () => [
    { t: 'Celui des invités circule beaucoup : on peut le changer souvent sans gêner le personnel', ok: true, f: 'Oui. Et le Wi-Fi du personnel reste réservé aux appareils de l’entreprise.' },
    { t: 'C’est obligatoire techniquement', f: 'Non, c’est une question de sécurité et d’organisation.' },
    { t: 'Pour que les invités aillent plus vite', f: 'Le mot de passe ne change pas la vitesse.' }] }],
  lesson: () => [`Wi-Fi invités : ${WIFI_UF} › Create New.`, 'Name : Invités · Password solide · Network : Invités (isolé) · WPA2/WPA3.', 'Un Wi-Fi arrive toujours dans un réseau (VLAN) : c’est LE réglage important.'],
  flemme: () => 'UniFi › WiFi › Create New : nom, mot de passe, Network = Invités.',
});

// ========== 3. Connecter un PC ==========
const connect = mission({
  id: 'reseau-z8-connect', island: 'reseau', zone: 8, n: 3, minutes: 12,
  title: 'Connecter un PC au Wi-Fi',
  words: ['wifi', 'ssid'],
  variant: () => ({ ...baseVariant(), ssid: pick(['Bureau', 'Personnel', 'Staff']) }),
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Wi-Fi',
    subject: 'Nouveau portable : pas de Wi-Fi', message: `Bonjour, je viens de recevoir mon portable. Je ne connais pas le mot de passe du Wi-Fi « ${v.ssid} ». Vous pouvez le connecter ?`,
    short: 'Trouver la clé dans UniFi, connecter le PC, vérifier le profil enregistré.', solved: `Le portable est connecté au Wi-Fi « ${v.ssid} ».` }),
  intro: () => '🧭 Le mot de passe du Wi-Fi, on ne le devine pas : il est dans la console UniFi. Ensuite on connecte le PC, et on vérifie que Windows l’a bien retenu (le profil).',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'borne', a: { name: v.host, l1: st.ok ? v.ssid : 'pas de Wi-Fi', l2: '', state: st.ok ? 'ok' : 'bad' }, b: { kind: 'server', name: 'UniFi', l1: 'la clé', l2: '', state: 'neutral' } }),
  kid: () => 'Pour connecter un PC, il faut le nom du Wi-Fi (SSID) et sa clé, visibles dans UniFi. Windows enregistre ensuite les deux dans un « profil » et se reconnecte tout seul. Si la clé change plus tard, ce profil devient faux et bloque la connexion.',
  compare: () => [
    ['🔑', 'La clé', 'Le mot de passe du Wi-Fi : UniFi › Settings › WiFi › le Wi-Fi › 👁.'],
    ['💾', 'Le profil', 'Windows retient le Wi-Fi et sa clé : netsh wlan show profiles.'],
  ],
  paths: (v) => [UNIFI_P, WIFIP, v.route === 'clic' ? { goal: 'Vérifier', clic: ['Paramètres', 'Gérer les réseaux connus'], raccourci: '' } : { goal: 'Vérifier', raccourci: ['cmd', 'netsh wlan show profiles'], clic: '' }],
  notes: () => ['Ne colle jamais le mot de passe dans un ticket ou un e-mail : tu le tapes directement.'],
  start: () => 'Aller sur le portable →',
  where: (v) => `Sur le portable ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const wf = { name: v.ssid, pass: pw(), network: 'Default', security: 'WPA2/WPA3' };
    const { world, model } = site(v, { aps: [{ id: 'ap1', name: 'Borne Étage', ch24: 11, ch5: 44, s24: 74, s5: 66 }, { id: 'ap2', name: 'Borne Accueil', ch24: 1, ch5: 149, s24: 35, s5: 22 }],
      wifis: [wf, { name: 'Invités', pass: pw(), network: 'Default', security: 'WPA2/WPA3' }] });
    world.wifi.nets.push({ ssid: 'Livebox-7A21', bssid: bssid(), ap: 'x', signal: 18, band: '2,4 GHz', channel: 6, pass: 'x' });
    const { net } = buildPC(v, S, { world, model, show: ['wifi', 'cmd'] });
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: `Console ouverte ✓ ${WIFI_UF} › « ${v.ssid} » › 👁 pour voir la clé.` })) return;
    if (settingsCoach(e, v, st, S)) return;
    if (e.type === 'uf-wifi-reveal') S.coach(`La clé est affichée. Ouvre les Paramètres Wi-Fi du PC (${v.route === 'clic' ? 'menu Démarrer › Paramètres' : '⊞ + R › ms-settings:network-wifi'}) et connecte-toi à « ${v.ssid} ».`);
    if (e.type === 'uf-wifi-save') S.coach('Pas besoin de modifier le Wi-Fi : on veut juste lire sa clé (👁), puis « Cancel ».');
    if (e.type === 'wifi-connect' && !e.ok && e.reason === 'badkey') S.coach('Clé incorrecte. Attention aux majuscules et aux symboles.');
    if (e.type === 'wifi-connect' && e.ok && e.ssid !== v.ssid) S.coach(`Ce n’est pas le bon Wi-Fi : le personnel utilise « ${v.ssid} ».`);
    if (e.type === 'wifi-connect' && e.ok && e.ssid === v.ssid) { st.ok = true; S.coach(v.route === 'clic' ? 'Connecté ✓ Vérifie que Windows l’a retenu : « Gérer les réseaux connus ».' : 'Connecté ✓ Vérifie que Windows l’a retenu : ⊞ + R › cmd › netsh wlan show profiles'); }
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: (v) => `Trouve la clé du Wi-Fi « ${v.ssid} ».`, solution: (v) => `${WIFI_UF} › ${v.ssid} › 👁.`, hints: [WIFI_UF, 'L’œil 👁 à côté du mot de passe.'], done: (e) => e.type === 'uf-wifi-reveal' },
    wifiOpen,
    { text: (v) => `Connecte le PC à « ${v.ssid} ».`, solution: (v) => `Paramètres › Wi-Fi › ${v.ssid} › la clé › Suivant.`, hints: ['Touche le nom du Wi-Fi dans la liste.', 'Tape la clé lue dans UniFi.'], done: (e, v) => e.type === 'wifi-connect' && e.ok && e.ssid === v.ssid },
    { text: 'Vérifie que Windows a retenu ce Wi-Fi.', solution: (v) => (v.route === 'clic' ? 'Paramètres › Gérer les réseaux connus.' : 'netsh wlan show profiles'), hints: [(v) => (v.route === 'clic' ? 'Le lien « Gérer les réseaux connus ».' : 'Dans cmd : netsh wlan show profiles.'), 'Le Wi-Fi doit être dans la liste.'], done: (e, v, st) => !!st.ok && (v.route === 'clic' ? e.type === 'wifi-known' : e.type === 'wifi-profiles') },
  ],
  quizzes: [{ after: 4, q: () => 'Pourquoi le PC se reconnectera-t-il tout seul demain ?', options: () => [
    { t: 'Windows a enregistré un profil avec le nom et la clé du Wi-Fi', ok: true, f: 'Oui. Si la clé change un jour, il faudra oublier ce profil (mission suivante).' },
    { t: 'La borne se souvient du PC', f: 'Non : c’est le PC qui retient le profil.' },
    { t: 'Il ne se reconnectera pas', f: 'Si : grâce au profil.' }] }],
  lesson: (v) => [`Clé du Wi-Fi : ${WIFI_UF} › ${v.ssid} › 👁.`, 'Connexion : Paramètres › Wi-Fi › le réseau › la clé.', 'Le profil : « Gérer les réseaux connus » ou netsh wlan show profiles.'],
  flemme: () => 'Clé dans UniFi (👁), connexion dans Paramètres › Wi-Fi, profil : netsh wlan show profiles.',
});

// ========== 4. Le signal est faible ==========
const signal = mission({
  id: 'reseau-z8-signal', island: 'reseau', zone: 8, n: 4, minutes: 16,
  title: 'Le Wi-Fi rame',
  words: ['wifi', 'borne'],
  variant: () => ({ ...baseVariant(), far: rint(18, 28), near: rint(70, 84), ch: pick([3, 4]) }),
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Wi-Fi lent',
    subject: 'Le Wi-Fi rame dans la salle du fond', message: 'Bonjour, depuis qu’on a déménagé dans la salle du fond, le Wi-Fi est très lent. Pourtant il y a une borne juste au plafond !',
    short: 'Voir à quelle borne le PC est accroché, corriger les canaux 2,4 GHz qui se chevauchent, reconnecter.', solved: 'Canaux 1 et 6, et le PC est sur la borne la plus proche : le débit est revenu.' }),
  intro: () => '🧭 Deux causes classiques d’un Wi-Fi lent : le PC reste accroché à une borne lointaine, et des bornes voisines qui parlent sur des canaux qui se chevauchent.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.ch ? 'canaux 1 / 6 ✓' : `canaux ${v.ch} / ${v.ch + 2} ✗`, a: { name: v.host, l1: st.near ? 'Borne Fond ✓' : 'Borne Accueil (loin)', l2: '', state: st.near ? 'ok' : 'bad' }, b: { kind: 'server', name: 'Borne Fond', l1: `${v.near} %`, l2: 'au plafond', state: 'neutral' } }),
  kid: () => 'Un Wi-Fi lent a souvent deux causes. Le PC reste connecté à une borne éloignée alors qu’une autre est plus proche. Ou des bornes voisines utilisent des canaux qui se chevauchent : elles se brouillent et doivent répéter leurs messages.',
  compare: () => [
    ['📶', 'La borne', 'netsh wlan show networks mode=bssid : chaque borne qui diffuse le Wi-Fi, avec son signal.'],
    ['📡', 'Les canaux 2,4 GHz', 'Seuls 1, 6 et 11 ne se chevauchent pas. Deux bornes voisines : deux canaux différents parmi ceux-là.'],
    ['🔁', 'Reconnecter', 'netsh wlan disconnect puis connect : le PC choisit la meilleure borne.'],
  ],
  paths: () => [CMDP, UNIFI_P, { goal: 'Les canaux', clic: ['UniFi Devices', 'la borne', 'Radios', '2.4 GHz Channel', 'Apply Changes'], raccourci: 'pareil' }],
  notes: () => ['netsh wlan show interfaces : la borne actuelle (BSSID), signal, vitesse.', 'netsh wlan show networks mode=bssid : toutes les bornes.'],
  start: () => 'Aller sur le portable →',
  where: (v) => `Sur le portable ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const wf = { name: 'Bureau', pass: pw(), network: 'Default', security: 'WPA2/WPA3' };
    const { world, model } = site(v, { aps: [{ id: 'ap1', name: 'Borne Accueil', ch24: v.ch, ch5: 36, s24: v.far, s5: null }, { id: 'ap2', name: 'Borne Fond', ch24: v.ch + 2, ch5: null, s24: v.near, s5: null }],
      wifis: [wf], cur: { ap: 'ap1', ssid: 'Bureau' }, profiles: { Bureau: wf.pass } });
    v.apNear = world.wifi.nets.find((n) => n.ap === 'ap2').bssid;
    S.st.world = world;
    const { net } = buildPC(v, S, { world, model, show: ['cmd'] });
    const ex = exercises(S, [{ id: 'read', kind: 'ask', title: '📶 Les bornes', questions: [
      { q: 'Le signal actuel du PC (%) :', a: (t) => num(t) === v.far, sol: String(v.far), ph: 'un nombre', why: 'netsh wlan show interfaces › Signal.', ok: 'Très faible : il est sur la borne lointaine.' },
      { q: 'Le signal de la borne la plus forte (%) :', a: (t) => num(t) === v.near, sol: String(v.near), ph: 'un nombre', why: 'netsh wlan show networks mode=bssid : le plus grand « Signal ».', ok: 'C’est la borne du plafond.' }] }]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: `Console ouverte ✓ Va voir les canaux : ${RADIOS}.` })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.i) S.coach('À quelle borne est accroché le PC ? netsh wlan show interfaces');
    if (e.type === 'wifi-iface' && !st.i) { st.i = true; S.coach(`Signal ${e.signal} %, canal ${e.channel}. Et les autres bornes ? netsh wlan show networks mode=bssid`); }
    if (e.type === 'wifi-networks' && e.bssid) { st.n = true; S.coach(`Une borne à ${v.near} % existe ! Mais d’abord, les canaux : ${v.ch} et ${v.ch + 2}, c’est trop proche. Ouvre UniFi (${v.route === 'clic' ? 'Edge › favori' : `⊞ + R › https://${v.gw}`}).`); }
    if (e.type === 'uf-radios') S.coach('Les deux bornes en 2,4 GHz sont presque sur le même canal : elles se gênent (utilisation très haute). Mets l’une sur 1, l’autre sur 6 (ou 11).');
    if (e.type === 'uf-ap-save') {
      const W = S.st.world.wifi; sync(e, S.st.world);
      const ch = [...new Set(W.nets.filter((n) => n.band === '2,4 GHz' && n.ap !== 'x').map((n) => n.channel))];
      const good = ch.length === 2 && ch.every((c) => [1, 6, 11].includes(c));
      st.ch = good;
      S.coach(good ? 'Canaux propres ✓ Maintenant, fais changer le PC de borne : netsh wlan disconnect, puis netsh wlan connect name="Bureau".' : ch.length < 2 ? 'Les deux bornes sont sur le même canal : choisis-en deux différents (1, 6 ou 11).' : 'Utilise seulement 1, 6 ou 11, un différent pour chaque borne.');
    }
    if (e.type === 'wifi-connect' && e.ok && e.bssid === v.apNear) { st.near = true; S.coach(st.ch ? 'Le PC est sur la borne du plafond ✓ Vérifie la vitesse : netsh wlan show interfaces' : 'Bonne borne ✓ Mais les canaux se chevauchent encore (UniFi › Radios).'); }
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Regarde la borne actuelle, puis toutes les bornes.', solution: 'netsh wlan show interfaces · netsh wlan show networks mode=bssid', hints: ['netsh wlan show interfaces', 'netsh wlan show networks mode=bssid'], done: (e, v, st) => e.type === 'wifi-networks' && e.bssid && !!st.i },
    { text: 'Note les signaux.', solution: (v) => `${v.far} % maintenant · ${v.near} % pour la borne du plafond.`, hints: ['« Signal » dans show interfaces.', 'Le plus grand « Signal » dans show networks.'], done: (e) => e.type === 'ex-done' && e.id === 'read' },
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Mets les deux bornes sur des canaux 2,4 GHz qui ne se chevauchent pas.', solution: `${RADIOS} : Borne Accueil 1 · Borne Fond 6 (ou 11).`, hints: [RADIOS, '1, 6 ou 11 : un différent par borne.'], done: (e, v, st) => e.type === 'uf-ap-save' && !!st.ch },
    { type: 'cmd', text: 'Fais changer le PC de borne, et vérifie.', solution: 'netsh wlan disconnect · netsh wlan connect name="Bureau" · netsh wlan show interfaces', hints: ['Se déconnecter puis se reconnecter : le PC choisit la meilleure borne.', 'netsh wlan connect name="Bureau"'], done: (e, v, st) => e.type === 'wifi-iface' && !!st.near && !!st.ch && e.bssid === v.apNear },
  ],
  quizzes: [{ after: 4, q: () => 'Pourquoi 1, 6 et 11 ?', options: () => [
    { t: 'En 2,4 GHz, chaque canal déborde sur ses voisins : seuls 1, 6 et 11 sont assez écartés', ok: true, f: 'Oui : 3 et 5 se marchent dessus ; 1 et 6, non.' },
    { t: 'Ce sont les plus rapides', f: 'Non : ils sont simplement assez éloignés les uns des autres.' },
    { t: 'C’est une règle de UniFi', f: 'Non : c’est la physique des ondes, pour toutes les marques.' }] }],
  lesson: (v) => ['Wi-Fi lent : netsh wlan show interfaces (signal, borne) et show networks mode=bssid (les autres bornes).', '2,4 GHz : canaux 1, 6, 11 seulement, un par borne voisine (UniFi › borne › Radios).', 'Reconnecter le PC pour qu’il choisisse la meilleure borne.'],
  flemme: () => 'Wi-Fi lent : vérifier le signal et la borne (netsh), canaux 1/6/11, reconnecter.',
});

// ========== 5. Le mot de passe a changé ==========
const mdp = mission({
  id: 'reseau-z8-mdp', island: 'reseau', zone: 8, n: 5, minutes: 12,
  title: 'Le mot de passe a changé',
  words: ['wifi', 'ssid'],
  variant: () => ({ ...baseVariant() }),
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Wi-Fi',
    subject: '« Impossible de se connecter à ce réseau »', message: 'Bonjour, de retour de congés, mon portable ne se connecte plus au Wi-Fi « Bureau » : « Impossible de se connecter à ce réseau ». Les collègues disent que le mot de passe a changé pendant mon absence.',
    short: 'Oublier l’ancien profil Wi-Fi, puis se reconnecter avec la nouvelle clé (lue dans UniFi).', solved: 'Ancien profil oublié, portable reconnecté avec la nouvelle clé.' }),
  intro: () => '🧭 Le PC a retenu l’ANCIENNE clé dans son profil. Il réessaie avec, encore et encore. Il faut lui faire oublier ce profil, puis lui donner la nouvelle.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'borne', a: { name: v.host, l1: st.forgot ? 'profil oublié' : 'ancienne clé', l2: st.ok ? 'connecté ✓' : '', state: st.ok ? 'ok' : 'bad' }, b: { kind: 'server', name: 'Wi-Fi Bureau', l1: 'nouvelle clé', l2: '', state: 'neutral' } }),
  kid: () => 'Windows garde la clé du Wi-Fi dans un profil. Quand la clé change dans UniFi, le PC continue d’essayer l’ancienne et la connexion échoue. Il faut supprimer le profil (« Oublier »), puis se reconnecter avec la nouvelle clé.',
  compare: () => [
    ['🗑️', 'Oublier', 'Paramètres › Gérer les réseaux connus › Oublier, ou netsh wlan delete profile name="Bureau".'],
    ['🔑', 'La nouvelle clé', 'UniFi › Settings › WiFi › Bureau › 👁.'],
  ],
  paths: (v) => [v.route === 'clic' ? { goal: 'Oublier le profil', clic: ['⊞ Démarrer', 'Paramètres', 'Gérer les réseaux connus', 'Bureau', 'Oublier'], raccourci: '' } : { goal: 'Oublier le profil', raccourci: ['⊞ + R › cmd', 'netsh wlan delete profile name="Bureau"'], clic: '' }, UNIFI_P, WIFIP],
  notes: () => ['« Impossible de se connecter à ce réseau » sur un Wi-Fi connu = souvent une clé changée.'],
  start: () => 'Aller sur le portable →',
  where: (v) => `Sur le portable ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const wf = { name: 'Bureau', pass: pw(), network: 'Default', security: 'WPA2/WPA3' };
    const { world, model } = site(v, { aps: [{ id: 'ap1', name: 'Borne Open-space', ch24: 6, ch5: 44, s24: 80, s5: 72 }], wifis: [wf], profiles: { Bureau: pw() } });
    const { net } = buildPC(v, S, { world, model, show: ['wifi', 'cmd'] });
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: `Console ouverte ✓ ${WIFI_UF} › Bureau › 👁.` })) return;
    if (settingsCoach(e, v, st, S)) return;
    if (e.type === 'wifi-connect' && !e.ok && e.reason === 'oldkey') { st.seen = true; S.coach(v.route === 'clic' ? 'Voilà l’erreur : le PC réessaie l’ancienne clé. « Gérer les réseaux connus » › Bureau › Oublier.' : 'Voilà l’erreur : le PC réessaie l’ancienne clé. Dans cmd : netsh wlan delete profile name="Bureau"'); }
    if (e.type === 'wifi-forget') { st.forgot = true; S.coach(`Profil oublié ✓ Va lire la nouvelle clé dans UniFi (${v.route === 'clic' ? 'Edge › favori' : `⊞ + R › https://${v.gw}`}).`); }
    if (e.type === 'uf-wifi-reveal') S.coach('Nouvelle clé affichée. Connecte le PC : Paramètres › Wi-Fi › Bureau.');
    if (e.type === 'wifi-connect' && e.ok) st.ok = true;
  },
  objectives: [
    { text: 'Constate l’erreur : essaie de te connecter à « Bureau ».', solution: (v) => (v.route === 'clic' ? 'Paramètres › Wi-Fi › Bureau › Se connecter.' : 'cmd › netsh wlan connect name="Bureau"'), hints: [(v) => (v.route === 'clic' ? 'Menu Démarrer › Paramètres.' : '⊞ + R › cmd.'), (v) => (v.route === 'clic' ? 'Touche « Bureau » puis « Se connecter ».' : 'netsh wlan connect name="Bureau"')], done: (e) => e.type === 'wifi-connect' && !e.ok && e.reason === 'oldkey' },
    { text: 'Fais oublier l’ancien profil.', solution: (v) => (v.route === 'clic' ? 'Paramètres › Gérer les réseaux connus › Bureau › Oublier.' : 'netsh wlan delete profile name="Bureau"'), hints: [(v) => (v.route === 'clic' ? '« Gérer les réseaux connus ».' : 'netsh wlan delete profile …'), (v) => (v.route === 'clic' ? 'Bouton « Oublier ».' : 'netsh wlan delete profile name="Bureau"')], done: (e) => e.type === 'wifi-forget' },
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Lis la nouvelle clé.', solution: `${WIFI_UF} › Bureau › 👁.`, hints: [WIFI_UF, 'L’œil 👁.'], done: (e) => e.type === 'uf-wifi-reveal' },
    { text: 'Reconnecte le PC avec la nouvelle clé.', solution: 'Paramètres › Wi-Fi › Bureau › la clé › Suivant.', hints: ['Paramètres › Wi-Fi (⊞ + R › ms-settings:network-wifi marche aussi).', 'Bureau › tape la nouvelle clé.'], done: (e) => e.type === 'wifi-connect' && e.ok },
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi Windows ne redemandait-il pas la clé tout seul ?', options: () => [
    { t: 'Il pense avoir la bonne : elle est dans son profil', ok: true, f: 'Oui : tant que le profil existe, il réessaie l’ancienne clé.' },
    { t: 'La borne est en panne', f: 'Non : les collègues sont connectés.' },
    { t: 'Le PC n’a pas de Wi-Fi', f: 'Si : il voit le réseau.' }] }],
  lesson: () => ['Clé changée : le PC réessaie l’ancienne (« Impossible de se connecter à ce réseau »).', 'Oublier : Paramètres › Gérer les réseaux connus › Oublier, ou netsh wlan delete profile name="Bureau".', 'Puis se reconnecter avec la nouvelle clé (UniFi › WiFi › 👁).'],
  flemme: () => 'netsh wlan delete profile name="Bureau", puis se reconnecter avec la nouvelle clé.',
});

// ========== 6. 👑 Boss : le Wi-Fi de la salle de réunion ==========
const boss = mission({
  id: 'reseau-z8-boss', island: 'reseau', zone: 8, n: 9, boss: true, minutes: 20,
  title: 'Le Wi-Fi de la salle de réunion',
  words: ['wifi', 'vlan', 'borne'],
  variant: () => ({ ...baseVariant(), vG: pick([50, 80]) }),
  ticket: (v) => ({ from: 'La direction', service: 'Direction', host: 'PC-SALLE-REUNION', category: 'Réseau › Wi-Fi',
    subject: 'Salle de réunion : trois soucis', message: 'Bonjour, dans la salle de réunion : 1) le Wi-Fi « Réunion » est très lent ; 2) un visiteur a pu ouvrir nos dossiers partagés depuis ce Wi-Fi (!) ; 3) le PC de la salle ne se connecte plus depuis qu’on a changé la clé de « Réunion ». Merci de tout régler.',
    short: 'Canaux qui se chevauchent, Wi-Fi Réunion dans le mauvais réseau, profil à mettre à jour sur le PC.', solved: 'Canaux propres, Wi-Fi Réunion dans le réseau Invités, PC de la salle reconnecté.' }),
  intro: () => '👑 Le boss de l’île Réseau : trois problèmes de Wi-Fi d’un coup. Tu as tous les outils.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.ch ? 'canaux ✓' : 'canaux ?', a: { name: 'Wi-Fi Réunion', l1: st.vlan ? 'Invités ✓' : 'Default ?!', l2: '', state: st.vlan ? 'ok' : 'bad' }, b: { kind: 'server', name: 'PC salle', l1: st.pc ? 'connecté ✓' : 'déconnecté', l2: '', state: st.pc ? 'ok' : 'bad' } }),
  kid: () => 'Trois pannes différentes dans la même salle. Les canaux des bornes se chevauchent : c’est lent. Le Wi-Fi des visiteurs mène au réseau des bureaux : c’est un risque de sécurité. Le PC garde l’ancienne clé dans son profil : il ne se connecte plus.',
  compare: () => [
    ['📡', 'Canaux', 'UniFi › borne › Radios : 1, 6 ou 11, différents pour deux bornes voisines.'],
    ['🌐', 'Réseau du Wi-Fi', 'UniFi › Settings › WiFi › Network : « Invités » pour les visiteurs.'],
    ['🔑', 'Le PC', 'Oublier le profil, se reconnecter.'],
  ],
  paths: () => [UNIFI_P, CMDP, WIFIP],
  notes: () => ['Le Wi-Fi « Réunion » sert aux visiteurs.'],
  start: () => 'Mener l’enquête →',
  where: () => 'Sur le PC de la salle de réunion · tu pars du bureau',
  sim(v, S) {
    v.host = 'PC-SALLE-REUNION';
    const wf = { name: 'Réunion', pass: pw(), network: 'Default', security: 'WPA2/WPA3' };
    const { world, model } = site(v, { aps: [{ id: 'ap1', name: 'Borne Salle', ch24: 4, ch5: null, s24: 82, s5: null, only: ['Réunion', 'Bureau'] }, { id: 'ap2', name: 'Borne Couloir', ch24: 6, ch5: null, s24: 41, s5: null }],
      wifis: [wf, { name: 'Bureau', pass: pw(), network: 'Default', security: 'WPA2/WPA3' }], nets: [{ name: 'Invités', vlan: v.vG, gw: `192.168.${v.vG}.1`, prefix: 24, dhcp: true, isolate: true }], profiles: { 'Réunion': pw() } });
    S.st.world = world;
    const { net } = buildPC(v, S, { world, model, show: ['wifi', 'cmd'] });
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓' })) return;
    if (settingsCoach(e, v, st, S)) return;
    if (e.type === 'uf-ap-save') {
      sync(e, S.st.world);
      const ch = [...new Set(S.st.world.wifi.nets.filter((n) => n.band === '2,4 GHz').map((n) => n.channel))];
      st.ch = ch.length === 2 && ch.every((c) => [1, 6, 11].includes(c));
      S.coach(st.ch ? 'Canaux propres ✓' : 'Encore des canaux qui se chevauchent (1, 6, 11 seulement, un par borne).');
    }
    if (e.type === 'uf-wifi-save' && e.ok) {
      sync(e, S.st.world);
      if (/r[ée]union/i.test(e.name)) { st.vlan = e.network === 'Invités'; S.coach(st.vlan ? 'Le Wi-Fi Réunion arrive chez les invités ✓' : 'Le Wi-Fi des visiteurs doit arriver dans « Invités ».'); }
      if (/bureau/i.test(e.name) && e.network !== 'Default') S.coach('Attention : le Wi-Fi « Bureau » est celui du personnel, il doit rester dans Default.');
    }
    if (e.type === 'wifi-connect' && !e.ok && e.reason === 'oldkey') S.coach('« Impossible de se connecter » : le PC réessaie une ancienne clé…');
    if (e.type === 'wifi-connect' && e.ok && /r[ée]union/i.test(e.ssid)) { st.pc = true; S.coach('Le PC de la salle est reconnecté ✓'); }
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Problème 1 : supprime le chevauchement des canaux.', solution: `${RADIOS} : Borne Salle 1 (ou 11), Borne Couloir 6.`, hints: ['UniFi Devices › une borne › Radios : regarde les canaux 2,4 GHz des deux bornes.', '4 et 6 se chevauchent : 1, 6, 11.'], done: (e, v, st) => !!st.ch },
    { text: 'Problème 2 : le Wi-Fi des visiteurs doit arriver chez les invités.', solution: `${WIFI_UF} › Réunion › Network : Invités.`, hints: [WIFI_UF, '« Network » du Wi-Fi Réunion.'], done: (e, v, st) => !!st.vlan },
    { text: 'Problème 3 : reconnecte le PC de la salle avec la clé actuelle.', solution: 'Oublier le profil « Réunion » (Paramètres ou netsh wlan delete profile name="Réunion"), lire la clé dans UniFi (👁), se reconnecter.', hints: ['Le PC a l’ancienne clé dans son profil.', 'Oublier, puis se reconnecter avec la clé lue dans UniFi.'], done: (e, v, st) => !!st.pc },
  ],
  quizzes: [{ after: 3, q: () => 'Comment un visiteur a-t-il pu ouvrir nos dossiers partagés ?', options: () => [
    { t: 'Le Wi-Fi Réunion arrivait dans le réseau des bureaux (Default)', ok: true, f: 'Oui : le nom « Réunion » ne protège rien, c’est le réseau (VLAN) qui compte.' },
    { t: 'Il a deviné le mot de passe des dossiers', f: 'Le problème venait du réseau : il était chez nous.' },
    { t: 'À cause des canaux', f: 'Les canaux jouent sur la vitesse, pas sur la sécurité.' }] }],
  lesson: () => ['Wi-Fi lent : canaux 2,4 GHz 1/6/11 (UniFi › borne › Radios).', 'Wi-Fi visiteurs : Network = Invités (isolé). Le nom ne protège rien.', 'Clé changée : oublier le profil, se reconnecter.'],
  flemme: () => 'Canaux 1/6/11, Wi-Fi visiteurs dans Invités, oublier le profil et se reconnecter.',
});

export const RESEAU_Z8 = [bases, invites, connect, signal, mdp, boss];
