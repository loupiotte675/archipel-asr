// Île Réseau · Zone 3 · Adresses IP, masque et sous-réseaux : IP privée et publique, le /24, même réseau ou pas,
// découper en /25 /26, le plan d'adressage. C'est le joueur qui calcule ; Sam explique avec des comparaisons.
import { mission } from '../engine.js';
import { lan } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { sameNet } from '../sim/netpc.js';
import { validIp } from '../sim/win.js';
import { buildPC, baseVariant, webOk, webCoach } from './reseau-z2-mac.js';
import { people, officeWorld, openObj, deskCoach, PATHS, de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const NETP = PATHS.net, CMDP = PATHS.cmd;
const SAM = 'Sam Durand (ton chef d’équipe)';
const pre3 = (ip) => ip.split('.').slice(0, 3).join('.');
const last = (ip) => +ip.split('.')[3];
const num = (t) => parseInt(String(t).replace(/[^\d]/g, ''), 10);
const ipIs = (want) => (t) => t.trim().replace(/\s/g, '') === want;
const cmdOpen = openObj('cmd', 'l’invite de commandes', CMDP);
const netOpen = openObj('net', '« Connexions réseau »', NETP);
const SITE = 'monip.org';
const pubIp = () => `${pick([82, 86, 90, 176, 185, 212])}.${rint(10, 250)}.${rint(10, 250)}.${rint(2, 250)}`;

// ========== 1. IP privée, IP publique ==========
const privee = mission({
  id: 'reseau-z3-privee', island: 'reseau', zone: 3, n: 1, minutes: 10,
  title: 'IP privée, IP publique',
  words: ['privee', 'ip', 'routeur'],
  variant: () => ({ ...baseVariant(), pub: pubIp() }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Réseau',
    subject: 'Deux adresses pour un même PC ?', message: `Le prestataire de la fibre me demande « l’adresse IP de l’entreprise ». Va sur le PC ${de(v.user.first)} : trouve son adresse à lui (dans le bureau) et l’adresse que voit Internet. Tu verras qu’elles n’ont rien à voir !`,
    short: 'Trouver l’IP privée du PC et l’IP publique de l’entreprise, puis classer des adresses.', solved: 'Tu sais distinguer une IP privée d’une IP publique.' }),
  intro: () => '🧭 Dans le bureau, chaque PC a son adresse. Vu d’Internet, tout le bureau n’a qu’une seule adresse : celle de la box.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.pub ? v.pub : 'IP publique ?', a: { name: v.host, l1: st.priv ? v.ip : 'IP privée ?', l2: 'privée', state: st.priv ? 'ok' : 'neutral' }, b: { kind: 'server', name: 'Internet', l1: 'voit seulement', l2: st.pub ? v.pub : 'l’IP publique', state: st.pub ? 'ok' : 'neutral' } }),
  kid: () => 'Une IP privée ne sert qu’à l’intérieur du bâtiment : la même peut exister chez des milliers d’entreprises. L’IP publique est celle de la box, visible sur Internet et partagée par tout le bureau. Quand un fournisseur demande « votre adresse IP », il veut presque toujours la publique, pas celle d’ipconfig.',
  compare: () => [
    ['🏢', 'IP privée', 'Commence par 10., 172.16 à 172.31., ou 192.168. On ne peut pas la joindre depuis Internet.'],
    ['🌍', 'IP publique', 'Celle de la box côté Internet. On la lit sur un site « Mon IP ».'],
    ['🔁', 'Le NAT', 'Dans la box : il remplace l’adresse privée par l’adresse publique (détails en zone 6).'],
  ],
  paths: () => [CMDP, { goal: 'Voir l’IP publique', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori « ★ Mon IP »'], raccourci: ['⊞ Windows + R', `taper ${SITE}`, 'OK'] }],
  notes: () => ['IP privée : ipconfig (Adresse IPv4).', `IP publique : un site comme ${SITE} (il dit avec quelle adresse tu arrives sur Internet).`, 'Privées : 10.0.0.0 à 10.255.255.255 · 172.16.0.0 à 172.31.255.255 · 192.168.0.0 à 192.168.255.255.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const site = { id: 'monip', title: 'Mon IP', url: `https://${SITE}`, match: (u) => u === SITE || u === 'www.' + SITE,
      el: h('div', { class: 'oui-site' }, h('h3', {}, '🌍 Mon adresse IP'), h('p', {}, 'Votre adresse IP publique est :'), h('p', { class: 'oui-res' }, h('b', { class: 'mono' }, v.pub)), h('p', {}, 'C’est l’adresse avec laquelle vous arrivez sur Internet.')) };
    const { net } = buildPC(v, S, { world: officeWorld(v), show: ['cmd'], sites: [site] });
    const ex = exercises(S, [
      { id: 'ips', kind: 'ask', title: '📝 Les deux adresses', questions: [
        { q: 'L’IP privée du PC (dans le bureau) :', a: ipIs(v.ip), sol: v.ip, ph: '…', why: (t) => (t.trim() === v.pub ? 'Ça, c’est l’IP publique (vue d’Internet). Ici on veut celle du PC : ipconfig.' : t.trim() === v.gw ? 'Ça, c’est la passerelle (la box). Cherche « Adresse IPv4 ».' : 'ipconfig › ligne « Adresse IPv4 ».'), ok: 'Le numéro de bureau.' },
        { q: 'L’IP publique de l’entreprise (vue d’Internet) :', a: ipIs(v.pub), sol: v.pub, ph: '…', why: (t) => (t.trim() === v.ip ? 'Ça, c’est l’adresse privée du PC. L’IP publique, c’est le site « Mon IP » qui la donne.' : `Ouvre le site ${SITE} dans Edge : il l’affiche.`), ok: 'L’adresse vue depuis Internet.' }] },
      { id: 'cls', kind: 'sort', title: '🗂️ Privée ou publique ?', intro: 'Les privées commencent par 10. — 172.16 à 172.31. — 192.168. Tout le reste est public.', cats: [{ id: 'pv', label: '🏢 Privée' }, { id: 'pb', label: '📮 Publique' }], items: shuffle([
        { t: `10.${rint(0, 255)}.${rint(0, 255)}.${rint(1, 254)}`, cat: 'pv', why: '10. au début : toujours privée.' },
        { t: `192.168.${rint(0, 255)}.${rint(1, 254)}`, cat: 'pv', why: '192.168. : privée.' },
        { t: `172.${rint(16, 31)}.${rint(0, 255)}.${rint(1, 254)}`, cat: 'pv', why: '172. avec un 2ᵉ nombre entre 16 et 31 : privée.' },
        { t: `172.${pick([12, 40, 64, 99])}.${rint(0, 255)}.${rint(1, 254)}`, cat: 'pb', why: 'Piège : 172. mais le 2ᵉ nombre n’est pas entre 16 et 31. Elle est publique.' },
        { t: '8.8.8.8', cat: 'pb', why: 'Le DNS de Google, sur Internet : publique.' },
        { t: `192.${pick([169, 170, 0])}.${rint(1, 254)}.${rint(1, 254)}`, cat: 'pb', why: 'Piège : ce n’est pas 192.168. Elle est publique.' },
        { t: v.pub, cat: 'pb', why: 'C’est l’IP publique que tu viens de trouver.' }]) },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { monip: `Voilà l’adresse vue d’Internet. Compare-la avec celle d’ipconfig : rien à voir ! Note-la sous le PC.` })) return;
    if (!st.opened?.cmd && deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.priv) S.coach('Tape ipconfig : la ligne « Adresse IPv4 », c’est l’IP privée.');
    if (e.type === 'ipconfig' && !st.priv) { st.priv = true; S.coach(`Note l’IP privée sous le PC. Puis ouvre le site « Mon IP » (${v.route === 'clic' ? 'menu Démarrer › Edge › favori' : `⊞ + R › ${SITE}`}).`); }
    if (e.type === 'web-go' && e.site === 'monip') st.pub = true;
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Affiche l’adresse IP du PC.', solution: 'ipconfig', hints: ['La commande qui montre la configuration IP.', 'ipconfig'], done: (e) => e.type === 'ipconfig' },
    { text: (v) => (v.route === 'clic' ? 'Ouvre le site « Mon IP » en cliquant (Edge › favori).' : `Ouvre le site « Mon IP » : ⊞ Windows + R › ${SITE}.`), solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Microsoft Edge › ★ Mon IP.' : `⊞ Windows + R › ${SITE} › OK.`), hints: [(v) => (v.route === 'clic' ? 'Edge est dans le menu Démarrer.' : 'Dans Exécuter, on peut taper une adresse web.'), (v) => (v.route === 'clic' ? 'Les favoris sont sous la barre d’adresse.' : `Tape ${SITE} puis OK.`)], done: (e, v) => e.type === 'web-go' && e.ok && e.site === 'monip' && webOk(e.via, v.route) },
    { text: 'Note les deux adresses : privée et publique.', solution: (v) => `Privée : ${v.ip} · Publique : ${v.pub}.`, hints: ['Privée : ipconfig. Publique : le site.', 'Écris-les dans « Les deux adresses ».'], done: (e) => e.type === 'ex-done' && e.id === 'ips' },
    { text: 'Classe les adresses : privée ou publique ?', solution: 'Privées : 10.x, 172.16 à 172.31.x, 192.168.x. Le reste : publiques.', hints: ['Regarde seulement le début de l’adresse.', 'Attention aux pièges : 172.40 et 192.169 sont publiques.'], done: (e) => e.type === 'ex-done' && e.id === 'cls' },
  ],
  quizzes: [{ after: 3, q: () => 'Un collègue en télétravail chez lui a aussi une adresse 192.168.1.20. Problème ?', options: () => [
    { t: 'Non : les IP privées se répètent dans chaque maison et chaque bureau', ok: true, f: 'Exactement : ces adresses sont réservées à l’usage interne, tout le monde peut les réutiliser.' },
    { t: 'Oui : deux appareils ne peuvent jamais avoir la même IP', f: 'Dans le MÊME réseau, oui. Mais chez lui, c’est un autre réseau.' },
    { t: 'Oui : il faut l’appeler pour changer', f: 'Non : chaque réseau privé est séparé. Seule l’IP publique doit être unique au monde.' }] }],
  lesson: (v) => [`IP privée (ipconfig) : ${v.ip}. IP publique (site Mon IP) : ${v.pub}.`, 'Privées : 10.x · 172.16 à 172.31.x · 192.168.x. Elles se répètent dans chaque bureau.', 'Tout le bureau sort sur Internet avec une seule IP publique : celle de la box.'],
  flemme: () => 'Privée = ipconfig (10., 172.16-31., 192.168.). Publique = site « Mon IP ».',
});

// ========== 2. Le masque et le /24 ==========
const masque = mission({
  id: 'reseau-z3-masque', island: 'reseau', zone: 3, n: 2, minutes: 12,
  title: 'Le masque et le /24',
  words: ['masque', 'cidr', 'diffusion', 'binaire'],
  variant: () => baseVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Réseau',
    subject: 'Le masque, à quoi ça sert ?', message: `Sur le PC ${de(v.user.first)}, regarde l’adresse IP et le masque. Avec ça, tu peux trouver toi-même l’adresse du réseau, la première et la dernière adresse, et l’adresse de diffusion. Je t’explique la méthode, tu calcules.`,
    short: 'Lire IP et masque, puis calculer réseau, première, dernière, diffusion.', solved: 'Tu sais lire un réseau en /24.' }),
  intro: () => '🧭 Une adresse IP a deux parties : le réseau et l’appareil. Le masque dit où est la frontière.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: `${pre3(v.ip)}.0 /24`, a: { name: v.host, l1: v.ip, l2: '255.255.255.0', state: st.ok ? 'ok' : 'neutral' }, b: { kind: 'server', name: 'Le réseau', l1: st.ok ? `${pre3(v.ip)}.1 → .254` : '? → ?', l2: st.ok ? `diffusion .255` : '', state: st.ok ? 'ok' : 'neutral' } }),
  kid: () => 'Une adresse IP a deux parties, comme une adresse postale : la rue (le réseau) et le numéro (l’appareil). Le masque dit où est la limite entre les deux. Avec 255.255.255.0, les 3 premiers nombres sont le réseau, le dernier est l’appareil. Un masque faux empêche de joindre une partie du réseau.',
  compare: () => [
    ['🔢', '255 dans le masque', 'Ce nombre de l’adresse fait partie du réseau : il est identique pour tous les appareils du réseau.'],
    ['🖥️', '0 dans le masque', 'Ce nombre désigne l’appareil : il est différent pour chacun.'],
    ['💡', '/24', '255 = 8 bits à 1. Donc 255.255.255.0 = 8+8+8 = 24 bits à 1 : on écrit /24.'],
  ],
  paths: () => [CMDP, { goal: 'Calculer', clic: ['réseau = la partie réseau + .0', 'première = .1', 'dernière = .254', 'diffusion = .255'], raccourci: 'pareil' }],
  notes: () => ['En /24 : réseau = x.x.x.0 · première = .1 · dernière = .254 · diffusion = .255 → 254 appareils.', 'L’adresse du réseau et celle de diffusion ne sont données à aucun appareil.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const { net } = buildPC(v, S, { world: officeWorld(v), show: ['cmd'] });
    const r = pre3(v.ip);
    const ex = exercises(S, [
      { id: 'bits', kind: 'binary', title: '💡 255, c’est combien de lampes ?', intro: 'Comme en zone 0 : quel nombre écrivent ces lampes ?', values: [255, 0], mode: 'num' },
      { id: 'calc', kind: 'ask', title: '🧮 Le réseau du PC', intro: `Prends l’IP et le masque lus avec ipconfig. Masque 255.255.255.0 : les 3 premiers nombres = le réseau.`, questions: [
        { q: 'Le masque du PC, en notation / :', a: (t) => num(t) === 24, sol: '/24', ph: '/…', why: '255.255.255.0 = 8 + 8 + 8 lampes allumées.', ok: '/24 : 24 lampes allumées.' },
        { q: 'L’adresse du réseau :', a: ipIs(`${r}.0`), sol: `${r}.0`, ph: '…', why: 'Garde les 3 premiers nombres de l’IP du PC, et mets 0 à la fin.', ok: 'L’adresse qui désigne le réseau lui-même.' },
        { q: 'La première adresse utilisable :', a: ipIs(`${r}.1`), sol: `${r}.1`, ph: '…', why: 'Juste après l’adresse du réseau.', ok: 'Souvent, c’est la box (passerelle).' },
        { q: 'La dernière adresse utilisable :', a: ipIs(`${r}.254`), sol: `${r}.254`, ph: '…', why: 'Juste avant l’adresse de diffusion (.255).', ok: 'La dernière adresse utilisable.' },
        { q: 'L’adresse de diffusion (broadcast) :', a: ipIs(`${r}.255`), sol: `${r}.255`, ph: '…', why: 'La toute dernière : le dernier nombre au maximum (255).', ok: 'La diffusion : un message envoyé à tous les appareils du réseau.' },
        { q: 'Combien d’appareils au maximum dans ce réseau ?', a: (t) => num(t) === 254, sol: '254', ph: 'un nombre', why: 'De .1 à .254. (On enlève .0 et .255 : 256 − 2.)', ok: '254 appareils.' }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd') S.coach('Tape ipconfig : note l’« Adresse IPv4 » et le « Masque de sous-réseau ».');
    if (e.type === 'ipconfig') S.coach('Tu as l’IP et le masque. Fais les exercices sous le PC : c’est toi qui calcules.');
    if (e.type === 'ex-done' && e.id === 'calc') st.ok = true;
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Lis l’adresse IP et le masque du PC.', solution: 'ipconfig', hints: ['La commande de la configuration IP.', 'ipconfig : « Adresse IPv4 » et « Masque de sous-réseau ».'], done: (e) => e.type === 'ipconfig' },
    { text: 'Lis les lampes : 255 et 0.', solution: '11111111 = 255 · 00000000 = 0.', hints: ['Additionne les lampes allumées : 128 + 64 + 32 + …', 'Toutes allumées = 255.'], done: (e) => e.type === 'ex-done' && e.id === 'bits' },
    { text: 'Calcule le réseau du PC : réseau, première, dernière, diffusion, nombre d’appareils.', solution: (v) => `${pre3(v.ip)}.0 · .1 · .254 · .255 · 254 appareils.`, hints: ['Les 3 premiers nombres ne changent pas : c’est la partie réseau.', 'Réseau .0, première .1, dernière .254, diffusion .255.'], done: (e) => e.type === 'ex-done' && e.id === 'calc' },
  ],
  quizzes: [{ after: 3, q: () => 'Peut-on donner l’adresse .255 à une imprimante ?', options: () => [
    { t: 'Non : c’est l’adresse de diffusion, réservée', ok: true, f: 'Oui : .255 sert à parler à tout le monde. Comme .0 (le réseau), on ne la donne à personne.' },
    { t: 'Oui, si elle est libre', f: 'Non : .255 n’est jamais « libre », elle est réservée à la diffusion.' },
    { t: 'Oui, c’est même conseillé pour les imprimantes', f: 'Non : .0 et .255 sont réservées. Les imprimantes ont une plage à elles (plan d’adressage).' }] }],
  lesson: (v) => ['Masque 255.255.255.0 = /24 : 3 nombres pour le réseau, 1 pour la machine.', `Ici : réseau ${pre3(v.ip)}.0 · de .1 à .254 · diffusion .255 · 254 appareils.`, '.0 et .255 ne sont données à aucun appareil.'],
  flemme: () => '/24 = 255.255.255.0 → réseau .0, appareils .1 à .254, diffusion .255.',
});

// ========== 3. Même réseau ou pas ? ==========
const meme = mission({
  id: 'reseau-z3-meme', island: 'reseau', zone: 3, n: 3, minutes: 14,
  title: 'Même réseau ou pas ?',
  words: ['masque', 'cidr', 'ping'],
  variant() {
    const b = baseVariant(), ps = people(3), p = b.net.split('.');
    p[2] = String((+p[2] + pick([10, 20, 100])) % 250);
    return { ...b, col: ps[1], colIp: b.free(100, 199), wrong: `${p.join('.')}.${last(b.ip)}` };
  },
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Partage',
    subject: `Je ne vois plus le PC ${de(v.col.first)}`, message: `Bonjour, mon ancien collègue avait mis une adresse IP à la main sur mon PC. Depuis ce matin je n’arrive plus à joindre le PC ${de(v.col.first)} (${v.colIp}), ni Internet. ${v.col.first}, elle, n’a aucun souci.`,
    short: 'Vérifier si les deux PC sont dans le même réseau, puis corriger l’adresse.', solved: 'Le PC est revenu dans le bon réseau : il voit le collègue et Internet.' }),
  intro: () => '🧭 Deux PC se parlent directement seulement s’ils sont dans le même réseau. On compare les adresses avec le masque.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: `réseau ${v.net}.0/24`, a: { name: v.host, l1: st.fixed ? st.fixed : v.wrong, l2: st.fixed ? 'même réseau ✓' : 'autre rue ?', state: st.fixed ? 'ok' : 'bad' }, b: { kind: 'pc', name: `PC ${de(v.col.first)}`, l1: v.colIp, l2: '/24', state: 'ok' } }),
  kid: () => 'Deux appareils du même réseau se parlent directement. S’ils sont dans des réseaux différents, ils passent par la passerelle (le routeur). Et si l’adresse d’un PC ne correspond pas au réseau où il est branché, il ne joint plus rien, même pas la passerelle.',
  compare: () => [
    ['🟢', 'Même réseau', 'Avec /24 : les 3 premiers nombres sont identiques. Les PC se parlent directement.'],
    ['🔀', 'Réseaux différents', 'Il faut passer par la passerelle… qui doit être dans TON réseau.'],
    ['🔍', 'Le masque décide', 'Avec /16 (255.255.0.0), seuls les 2 premiers nombres comptent.'],
  ],
  paths: () => [CMDP, NETP, { goal: 'Corriger l’adresse', clic: ['Ethernet › Propriétés', 'Protocole Internet version 4 › Propriétés', 'Adresse IP', 'OK', 'OK'], raccourci: 'pareil' }],
  notes: (v) => ['Le masque dit combien de nombres doivent être identiques : /24 → les 3 premiers, /16 → les 2 premiers.', `Les PC du bureau sont en ${v.net}.x (plage des PC : .100 à .199).`],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const { net } = buildPC(v, S, { world: officeWorld(v), pc: { mode: 'static', ip: v.wrong, mask: v.mask, gw: v.gw, dnsMode: 'static', dns: [v.dc] } });
    const [a, b] = v.net.split('.');
    const ex = exercises(S, [
      { id: 'pairs', kind: 'choose', title: '🛣️ Même rue ?', intro: 'Regarde le masque, puis compare les nombres qui comptent.', questions: shuffle([
        { q: `${v.net}.20 et ${v.net}.200, masque /24 (255.255.255.0)`, options: [{ t: 'Même réseau', ok: true, f: 'Les 3 premiers nombres sont identiques.' }, { t: 'Réseaux différents', f: 'Avec /24, on compare les 3 premiers nombres : ils sont identiques.' }] },
        { q: `192.168.1.20 et 192.168.2.20, masque /24`, options: [{ t: 'Même réseau', f: 'Regarde le 3ᵉ nombre : 1 et 2. Avec /24, il doit être identique.' }, { t: 'Réseaux différents', ok: true, f: 'Le 3ᵉ nombre diffère : deux réseaux différents.' }] },
        { q: `10.0.5.1 et 10.0.200.9, masque /16 (255.255.0.0)`, options: [{ t: 'Même réseau', ok: true, f: 'Avec /16, seuls les 2 premiers nombres comptent : 10.0 = 10.0.' }, { t: 'Réseaux différents', f: 'Avec /16 (255.255.0.0), on ne compare que les 2 premiers nombres.' }] },
        { q: `172.16.5.10 et 172.16.50.10, masque /24`, options: [{ t: 'Même réseau', f: '3ᵉ nombre : 5 et 50. Avec /24, ce n’est pas le même réseau.' }, { t: 'Réseaux différents', ok: true, f: '5 ≠ 50 : deux réseaux différents.' }] },
      ]) },
      { id: 'mine', kind: 'choose', title: '🔎 Et ce PC ?', questions: [{ q: 'Ce PC et celui de ta collègue : quel nombre de l’adresse ne va pas ?', options: shuffle([
        { t: 'Le 3ᵉ nombre', ok: true, f: `Oui : ${v.wrong} n’est pas dans ${v.net}.x. Le PC est dans un autre réseau.` },
        { t: 'Le dernier nombre', f: 'Le dernier nombre désigne l’appareil : il peut être différent. Regarde le 3ᵉ.' },
        { t: 'Le masque', f: 'Le masque est bon (/24, comme les collègues). C’est l’adresse qui n’est pas dans le bon réseau.' }]) }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    const r = v.route;
    if (!st.opened?.cmd && deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (st.opened?.cmd && !st.opened?.net && deskCoach(e, v, st, S, { net: '« Connexions réseau »' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.cfg) S.coach('Tape ipconfig : compare l’adresse du PC avec celle de ta collègue.');
    if (e.type === 'ipconfig') { st.cfg = true; if (!st.fixed) S.coach('Compare : adresse du PC, masque, passerelle, et l’adresse de ta collègue. Puis les exercices sous le PC.'); }
    if (e.type === 'ping' && !st.fixed && !e.ok) S.coach('« Défaillance générale » : le PC ne sait pas aller vers cette adresse. Elle n’est pas dans son réseau, et sa passerelle non plus.');
    if (e.type === 'ex-done' && e.id === 'mine') S.coach(`Corrige l’adresse : ouvre « Connexions réseau » ${r === 'clic' ? 'en cliquant (Démarrer › Système Windows › Panneau de configuration…)' : 'avec ⊞ + R › ncpa.cpl'}, puis Ethernet › Propriétés › IPv4.`);
    if (e.type === 'ipv4-apply') {
      const c = e.cfg, ok = c.mode === 'dhcp' || (sameNet(c.ip, v.gw, c.mask) && c.mask === '255.255.255.0' && ![v.gw, v.dc, v.colIp].includes(c.ip) && !/\.(0|255)$/.test(c.ip));
      if (!ok) S.coach(c.ip === v.colIp ? 'C’est l’adresse de ta collègue : conflit assuré ! Choisis une autre adresse.' : `Pas encore : l’adresse doit être en ${v.net}.x (plage des PC .100 à .199), masque 255.255.255.0.`);
      else { st.fixed = c.mode === 'dhcp' ? v.ip : c.ip; S.coach(`Le PC est dans le bon réseau ✓ Vérifie : ping ${v.colIp}.`); }
    }
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Lis la configuration IP du PC.', solution: 'ipconfig', hints: ['La commande de la configuration IP.', 'ipconfig'], done: (e) => e.type === 'ipconfig' },
    { text: 'Entraîne-toi : même réseau ou pas ?', solution: 'Avec /24 : 3 premiers nombres identiques = même réseau. Avec /16 : les 2 premiers.', hints: ['Le masque dit combien de nombres comparer.', '255 dans le masque = ce nombre doit être identique.'], done: (e) => e.type === 'ex-done' && e.id === 'pairs' },
    { text: 'Trouve ce qui cloche dans l’adresse du PC.', solution: 'Le 3ᵉ nombre : le PC n’est pas dans le réseau des collègues.', hints: ['Compare avec l’adresse de ta collègue et la passerelle.', 'Lequel des 4 nombres est différent ?'], done: (e) => e.type === 'ex-done' && e.id === 'mine' },
    netOpen,
    { text: 'Donne au PC une adresse dans le bon réseau.', solution: (v) => `IPv4 : ${v.ip} (ou une autre libre de ${v.net}.100 à .199), masque 255.255.255.0, passerelle ${v.gw}. (Ou « Obtenir automatiquement ».)`, hints: [(v) => `Le bon réseau : ${v.net}.x (comme la passerelle ${v.gw}).`, 'Ethernet › Propriétés › Protocole Internet version 4 › Propriétés.'], done: (e, v, st) => e.type === 'ipv4-apply' && !!st.fixed },
    { type: 'cmd', text: (v) => `Vérifie : le PC joint celui ${de(v.col.first)}.`, solution: (v) => `ping ${v.colIp}`, hints: ['Retourne dans l’invite de commandes.', (v) => `ping ${v.colIp}`], done: (e, v, st) => e.type === 'ping' && e.ok && e.ip === v.colIp && !!st.fixed },
  ],
  quizzes: [{ after: 4, q: () => 'Pourquoi Internet ne marchait pas non plus ?', options: () => [
    { t: 'La passerelle n’était pas dans le réseau du PC : il ne pouvait pas l’atteindre', ok: true, f: 'Oui : pour sortir, il faut passer par la passerelle… qui doit être dans le même réseau que le PC.' },
    { t: 'La box était en panne', f: 'Non : ta collègue avait Internet. C’est ce PC qui était dans le mauvais réseau.' },
    { t: 'Le câble était abîmé', f: 'Le câble allait bien (pas de croix rouge). C’est l’adresse qui était fausse.' }] }],
  lesson: (v) => ['Même réseau en /24 = les 3 premiers nombres identiques ; en /16 = les 2 premiers.', 'Un PC dans le mauvais réseau ne joint ni les autres appareils ni sa passerelle (donc pas Internet).', `Correction : une adresse en ${v.net}.x, ou mieux : « Obtenir une adresse IP automatiquement ».`],
  flemme: () => 'Même réseau ? Compare les nombres où le masque vaut 255. Sinon : corriger l’IP (ou DHCP).',
});

// ========== 4. Découper le réseau (/25, /26) ==========
const decoupe = mission({
  id: 'reseau-z3-decoupe', island: 'reseau', zone: 3, n: 4, minutes: 14,
  title: 'Découper le réseau',
  words: ['sousreseau', 'cidr', 'masque'],
  variant: () => ({ net: pick(['192.168.10', '192.168.20', '10.1.1', '172.16.8']), compta: rint(35, 55), accueil: rint(8, 25) }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', category: 'Formation › Réseau',
    subject: 'Un réseau par service', message: `On veut séparer les services : la compta (${v.compta} PC) dans son morceau de réseau, l’accueil (${v.accueil} appareils) dans un autre. Au tableau, je t’explique comment on coupe un /24 en morceaux. Ensuite, c’est toi qui calcules.`,
    short: 'Couper un /24 en /25 et /26, compter les appareils, choisir la bonne taille.', solved: 'Tu sais découper un réseau et choisir la bonne taille.' }),
  intro: () => '🧭 Chaque bit en plus dans le masque coupe le réseau en deux. Pas de PC aujourd’hui : on est au tableau avec Sam.',
  schema: () => lan({ gw: '…', routerSub: 'un /24 coupé en morceaux', a: { name: 'Compta', l1: '/26 ?', l2: '', state: 'neutral' }, b: { kind: 'pc', name: 'Accueil', l1: '/27 ?', l2: '', state: 'neutral' } }),
  kid: () => 'Découper un réseau en sous-réseaux, c’est réserver une partie des adresses à chaque service ou chaque site. Chaque bit ajouté au masque coupe le réseau en deux. Dans chaque morceau, deux adresses ne peuvent pas servir : la première (le nom du réseau) et la dernière (la diffusion, qui parle à tous).',
  compare: () => [
    ['1️⃣', '/24', '1 réseau de 256 adresses → 254 appareils.'],
    ['2️⃣', '/25 (255.255.255.128)', '2 réseaux de 128 → 126 appareils chacun.'],
    ['4️⃣', '/26 (255.255.255.192)', '4 réseaux de 64 → 62 appareils chacun. Ils commencent à .0, .64, .128, .192.'],
  ],
  paths: () => [{ goal: 'La méthode', clic: ['taille = 256 ÷ nombre de morceaux', 'appareils = taille − 2', 'les morceaux commencent à 0, taille, 2×taille…'], raccourci: 'pareil' }],
  notes: () => ['/25 → 2 × 128 · /26 → 4 × 64 · /27 → 8 × 32. Appareils = taille − 2.', 'Masque : /25 = 255.255.255.128 · /26 = .192 · /27 = .224.'],
  start: () => 'Au tableau →',
  where: () => 'Au tableau avec Sam · c’est toi qui calcules',
  sim(v, S) {
    const n = v.net;
    return exercises(S, [
      { id: 'sizes', kind: 'ask', title: '🍕 Combien d’appareils ?', intro: 'Taille d’un morceau = 256 ÷ nombre de morceaux. Appareils = taille − 2.', questions: [
        { q: 'En /25 (2 morceaux), combien d’appareils par morceau ?', a: (t) => num(t) === 126, sol: '126', ph: 'un nombre', why: '256 ÷ 2 = 128 adresses, moins 2 (réseau et diffusion).', ok: '128 − 2 = 126.' },
        { q: 'En /26 (4 morceaux), combien d’appareils par morceau ?', a: (t) => num(t) === 62, sol: '62', ph: 'un nombre', why: '256 ÷ 4 = 64, moins 2.', ok: '64 − 2 = 62.' },
        { q: 'En /27 (8 morceaux), combien d’appareils par morceau ?', a: (t) => num(t) === 30, sol: '30', ph: 'un nombre', why: '256 ÷ 8 = 32, moins 2.', ok: '32 − 2 = 30.' }] },
      { id: 'pieces', kind: 'ask', title: `✂️ ${n}.0/24 coupé en /26`, intro: 'Les 4 morceaux de 64 commencent à .0, .64, .128 et .192.', questions: [
        { q: 'Le 2ᵉ morceau : son adresse de réseau ?', a: ipIs(`${n}.64`), sol: `${n}.64`, ph: '…', why: 'Le 1ᵉʳ commence à .0 ; le suivant 64 plus loin.', ok: 'Il commence à .64.' },
        { q: 'Le 2ᵉ morceau : sa première adresse utilisable ?', a: ipIs(`${n}.65`), sol: `${n}.65`, ph: '…', why: 'Juste après l’adresse du réseau (.64).', ok: '.65.' },
        { q: 'Le 2ᵉ morceau : son adresse de diffusion ?', a: ipIs(`${n}.127`), sol: `${n}.127`, ph: '…', why: 'Juste avant le début du morceau suivant (.128).', ok: '.127 : le dernier du morceau.' },
        { q: 'Le masque /26 s’écrit 255.255.255.… ?', a: (t) => num(t.split('.').pop()) === 192, sol: '192', ph: '…', why: '/26 = 24 + 2 lampes : les lampes 128 et 64 → 128 + 64.', ok: '128 + 64 = 192.' }] },
      { id: 'fit', kind: 'choose', title: '📏 La bonne taille', questions: [
        { q: `La compta a ${v.compta} PC. Quel morceau lui donner ?`, options: shuffle([{ t: '/26 (62 appareils)', ok: true, f: `62 places pour ${v.compta} PC : ça rentre, avec un peu de marge.` }, { t: '/27 (30 appareils)', f: `30 places pour ${v.compta} PC : trop petit !` }, { t: '/24 (254 appareils)', f: 'Ça rentre, mais on gaspille tout le réseau pour un seul service.' }]) },
        { q: `L’accueil a ${v.accueil} appareils. Quel morceau lui donner ?`, options: shuffle([{ t: '/27 (30 appareils)', ok: true, f: `30 places pour ${v.accueil} : parfait.` }, { t: '/28 (14 appareils)', f: v.accueil > 14 ? `14 places pour ${v.accueil} : trop petit.` : 'Ça rentre tout juste : aucune marge pour un nouvel appareil.' }, { t: '/25 (126 appareils)', f: 'Ça rentre, mais c’est la moitié du réseau pour l’accueil : gaspillage.' }]) },
      ] },
    ]).el;
  },
  react(e, v, st, S) {
    if (e.type === 'ex-wrong') S.coach('Reprends la méthode : taille = 256 ÷ morceaux ; appareils = taille − 2.');
  },
  objectives: [
    { text: 'Calcule combien d’appareils tiennent en /25, /26, /27.', solution: '126 · 62 · 30.', hints: ['256 ÷ 2, 256 ÷ 4, 256 ÷ 8…', '… puis enlève 2 à chaque fois.'], done: (e) => e.type === 'ex-done' && e.id === 'sizes' },
    { text: 'Trouve le 2ᵉ morceau d’un /24 coupé en /26.', solution: (v) => `${v.net}.64 · .65 · .127 · masque 255.255.255.192.`, hints: ['Les morceaux commencent à .0, .64, .128, .192.', 'Diffusion = juste avant le morceau suivant.'], done: (e) => e.type === 'ex-done' && e.id === 'pieces' },
    { text: 'Choisis la bonne taille pour chaque service.', solution: 'Compta : /26 · Accueil : /27.', hints: ['Il faut assez de places, sans gaspiller.', 'Le plus petit morceau où tout le monde rentre.'], done: (e) => e.type === 'ex-done' && e.id === 'fit' },
  ],
  quizzes: [{ after: 2, q: () => 'Un PC en 192.168.10.70/26 et un autre en 192.168.10.130/26 : même réseau ?', options: () => [
    { t: 'Non : l’un est dans le morceau .64, l’autre dans le morceau .128', ok: true, f: 'Oui : en /26, .70 est entre .64 et .127 ; .130 entre .128 et .191.' },
    { t: 'Oui : les 3 premiers nombres sont identiques', f: 'Ça marche en /24. En /26, la partie réseau continue dans le dernier nombre !' },
    { t: 'Oui : le masque est le même', f: 'Même masque, mais pas le même morceau : .70 et .130 ne sont pas dans le même quart.' }] }],
  lesson: () => ['/25 = 2 × 128 (126 appareils) · /26 = 4 × 64 (62) · /27 = 8 × 32 (30).', 'Les morceaux /26 : .0, .64, .128, .192. Diffusion = juste avant le suivant.', 'On choisit le plus petit morceau où tout le monde rentre, avec un peu de marge.'],
  flemme: () => 'Taille = 256 ÷ morceaux ; appareils = taille − 2. /26 = 62, /27 = 30.',
});

// ========== 6. Le plan d'adressage ==========
const planM = mission({
  id: 'reseau-z3-plan', island: 'reseau', zone: 3, n: 6, minutes: 12,
  title: 'Le plan d’adressage',
  words: ['plan', 'reservation', 'dhcp'],
  variant: () => ({ net: pick(['192.168.50', '192.168.60', '10.20.0']), site: pick(['Lyon', 'Nantes', 'Lille', 'Bordeaux']) }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', category: 'Réseau › Nouveau site',
    subject: `Le nouveau bureau de ${v.site}`, message: `On ouvre un bureau à ${v.site} : réseau ${v.net}.0/24. Avant de brancher quoi que ce soit, il faut le plan d’adressage : quelle plage pour quels appareils. J’ai préparé les plages, à toi de ranger chaque appareil au bon endroit.`,
    short: 'Ranger chaque appareil dans la bonne plage du plan d’adressage.', solved: 'Le plan d’adressage du nouveau site est prêt.' }),
  intro: () => '🧭 Un plan d’adressage réserve une plage d’adresses à chaque famille d’appareils. On évite les conflits, et on reconnaît un appareil à son adresse.',
  schema: (v) => lan({ gw: `${v.net}.1`, routerSub: `${v.net}.0/24`, a: { name: 'PC (DHCP)', l1: '.100 → .199', l2: '', state: 'neutral' }, b: { kind: 'server', name: 'Serveurs', l1: '.10 → .19', l2: 'adresses fixes', state: 'neutral' } }),
  kid: () => 'Un plan d’adressage est un document qui réserve une plage d’adresses à chaque famille d’appareils. Il évite les conflits et permet de reconnaître un appareil à son adresse. Sans plan, quelqu’un finit par fixer une imprimante sur une adresse que le DHCP donne aussi à un PC.',
  compare: () => [
    ['📌', 'Adresses fixes', 'Passerelle, switchs, serveurs, imprimantes : toujours la même adresse (fixe ou réservée).'],
    ['📮', 'Plage DHCP', 'Les PC et portables : le DHCP leur donne une adresse libre dans leur plage.'],
    ['📞', 'Une plage par famille', 'Téléphones, bornes Wi-Fi, caméras… Une adresse suffit à savoir de quoi il s’agit.'],
  ],
  paths: () => [{ goal: 'Ranger', clic: ['qui a besoin d’une adresse fixe ?', 'à quelle famille il appartient ?', 'la plage de cette famille'], raccourci: 'pareil' }],
  notes: (v) => [`.1 passerelle · .2-.9 réseau (switchs, bornes) · .10-.19 serveurs · .20-.39 imprimantes · .50-.69 divers · .100-.199 PC (DHCP) · .200-.249 téléphones.`],
  start: () => 'Faire le plan →',
  where: () => 'Au bureau avec Sam · c’est toi qui ranges',
  sim(v, S) {
    const n = v.net;
    const cats = [
      { id: 'gw', label: `🚪 .1 passerelle` }, { id: 'net', label: '🔀 .2 à .9 réseau' }, { id: 'srv', label: '🗄️ .10 à .19 serveurs' },
      { id: 'prt', label: '🖨️ .20 à .39 imprimantes' }, { id: 'pc', label: '💻 .100 à .199 PC (DHCP)' }, { id: 'tel', label: '📞 .200 à .249 téléphones' }];
    return exercises(S, [
      { id: 'ranges', kind: 'sort', title: `🗺️ Plan d’adressage de ${v.site} (${n}.0/24)`, intro: 'Touche un appareil, puis sa plage.', cats, items: shuffle([
        { t: 'La passerelle UniFi', cat: 'gw', why: 'La passerelle prend la première adresse : .1.' },
        { t: 'Le switch de la baie', cat: 'net', why: 'Le matériel réseau (switchs, bornes) : .2 à .9.' },
        { t: 'La borne Wi-Fi', cat: 'net', why: 'Une borne Wi-Fi est du matériel réseau : .2 à .9.' },
        { t: 'Le serveur de fichiers', cat: 'srv', why: 'Un serveur doit toujours avoir la même adresse : .10 à .19.' },
        { t: 'Le contrôleur de domaine', cat: 'srv', why: 'C’est un serveur : .10 à .19.' },
        { t: 'Le copieur multifonction', cat: 'prt', why: 'Imprimantes et copieurs : .20 à .39.' },
        { t: 'Le portable du commercial', cat: 'pc', why: 'Un PC portable prend une adresse du DHCP : .100 à .199.' },
        { t: 'Le PC de l’accueil', cat: 'pc', why: 'Les PC : DHCP, .100 à .199.' },
        { t: 'Le téléphone Yealink', cat: 'tel', why: 'Les téléphones ont leur plage : .200 à .249.' }]) },
      { id: 'count', kind: 'ask', title: '🔢 Les places', questions: [
        { q: 'La plage des PC va de .100 à .199 : combien de PC au maximum ?', a: (t) => num(t) === 100, sol: '100', ph: 'un nombre', why: 'De 100 à 199 inclus : 199 − 100 + 1.', ok: '100 PC.' },
        { q: `L’imprimante du site aura une réservation : donne une adresse possible.`, a: (t) => validIp(t.trim()) && pre3(t.trim()) === n && last(t.trim()) >= 20 && last(t.trim()) <= 39, sol: `${n}.20`, ph: `${n}.…`, why: `Une adresse de la plage imprimantes : ${n}.20 à ${n}.39.`, ok: 'Dans la bonne plage.' }] },
      { id: 'grow', kind: 'choose', title: '📈 Et si le site grandit ?', questions: [{ q: 'Dans 2 ans : 160 PC. La plage .100-.199 ne suffit plus. Que faire ?', options: shuffle([
        { t: 'Prévoir un réseau plus grand (/23) ou un 2ᵉ réseau (un VLAN pour les PC)', ok: true, f: 'Oui : on agrandit proprement. Les VLAN, c’est la zone 7.' },
        { t: 'Donner aux PC les adresses des téléphones', f: 'Non : on mélangerait tout, et les téléphones risquent des conflits.' },
        { t: 'Mettre des adresses fixes à la main sur les PC', f: 'Non : c’est la porte ouverte aux conflits (zone 2 !).' }]) }] },
    ]).el;
  },
  react(e, v, st, S) {
    if (e.type === 'ex-wrong' && e.id === 'ranges') S.coach('Demande-toi : cet appareil a-t-il besoin d’une adresse qui ne change jamais ? À quelle famille appartient-il ?');
  },
  objectives: [
    { text: 'Range chaque appareil dans sa plage.', solution: 'Passerelle .1 · switch et borne .2-.9 · serveurs .10-.19 · copieur .20-.39 · PC .100-.199 · téléphone .200-.249.', hints: ['Les appareils « qu’on doit toujours retrouver » ont une adresse fixe.', 'Les PC prennent une adresse du DHCP.'], done: (e) => e.type === 'ex-done' && e.id === 'ranges' },
    { text: 'Compte les places et propose une adresse.', solution: (v) => `100 PC · imprimante : ${v.net}.20 par exemple.`, hints: ['De 100 à 199 inclus.', 'L’imprimante va dans la plage .20-.39.'], done: (e) => e.type === 'ex-done' && e.id === 'count' },
    { text: 'Prévois l’avenir.', solution: 'Réseau plus grand (/23) ou un 2ᵉ réseau (VLAN).', hints: ['On ne mélange pas les familles.', 'Un réseau en plus, ou plus grand.'], done: (e) => e.type === 'ex-done' && e.id === 'grow' },
  ],
  quizzes: [{ after: 1, q: () => 'Pourquoi ne pas tout laisser en DHCP, même les serveurs ?', options: () => [
    { t: 'Les serveurs et imprimantes doivent toujours garder la même adresse', ok: true, f: 'Oui : sinon les PC ne les retrouvent plus (comme l’imprimante de la zone 2).' },
    { t: 'Le DHCP ne marche pas sur les serveurs', f: 'Il marche… mais un serveur qui change d’adresse, c’est la panne assurée.' },
    { t: 'C’est plus joli', f: 'C’est surtout plus sûr : on retrouve toujours les serveurs au même endroit.' }] }],
  lesson: (v) => [`Plan de ${v.site} : .1 passerelle · .2-.9 réseau · .10-.19 serveurs · .20-.39 imprimantes · .100-.199 PC (DHCP) · .200-.249 téléphones.`, 'Ce qu’on doit toujours retrouver : adresse fixe ou réservation, dans sa plage.', 'Le plan se respecte toujours, et se note dans la documentation.'],
  flemme: () => 'Plan d’adressage : une plage par famille. Fixes : passerelle, réseau, serveurs, imprimantes. DHCP : PC.',
});

// ========== 7. 👑 Boss : le PC qui ne voit que la moitié du réseau ==========
const boss = mission({
  id: 'reseau-z3-boss', island: 'reseau', zone: 3, n: 9, boss: true, minutes: 16,
  title: 'Le PC qui ne voit que la moitié du réseau',
  words: ['masque', 'cidr', 'sousreseau', 'passerelle'],
  variant() {
    const b = baseVariant(), net = pick(['192.168.10', '10.0.0', '172.16.5', '192.168.1']), ps = people(3);
    return { ...b, net, gw: `${net}.254`, dc: `${net}.200`, ip: `${net}.${rint(20, 90)}`, col: ps[1], colIp: `${net}.${rint(100, 120)}`, prt: `${net}.${rint(210, 230)}` };
  },
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Accès partiel',
    subject: 'Je vois certains appareils, pas les autres', message: `Bonjour, depuis qu’un prestataire est passé sur mon PC (adresse fixe), j’arrive à joindre le PC ${de(v.col.first)}, mais pas le serveur (${v.dc}), ni l’imprimante (${v.prt}), ni Internet. Bizarre, non ?`,
    short: 'Trouver pourquoi le PC ne voit qu’une partie du réseau, et corriger.', solved: 'Le masque est corrigé : le PC voit tout le réseau et Internet.' }),
  intro: () => '👑 Le boss de la zone : masque, réseau, passerelle. Le PC voit une partie du réseau seulement… à toi de comprendre pourquoi.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'passerelle', a: { name: v.host, l1: v.ip, l2: st.fixed ? '/24 ✓' : 'masque ?', state: st.fixed ? 'ok' : 'bad' }, b: { kind: 'server', name: 'SRV-DC01', l1: v.dc, l2: st.fixed ? 'joignable ✓' : 'injoignable', state: st.fixed ? 'ok' : 'bad' } }),
  kid: () => 'Un masque trop long coupe le réseau en morceaux. Avec /25, le PC croit que son réseau s’arrête à .127 : il joint les appareils en dessous, mais pas ceux au-dessus. Si la passerelle est en .254, il la considère hors de son réseau et n’a plus Internet.',
  compare: () => [
    ['✂️', 'Masque /25', '255.255.255.128 : le réseau va de .0 à .127, ou de .128 à .255.'],
    ['📏', 'Masque /24', '255.255.255.0 : les appareils vont de .1 à .254.'],
    ['🚦', 'La passerelle', 'Elle doit être DANS le réseau du PC, sinon impossible de sortir.'],
  ],
  paths: () => [CMDP, NETP],
  notes: (v) => [`Tout le bureau est en ${v.net}.0/24 (masque 255.255.255.0), passerelle ${v.gw}.`],
  start: () => 'Mener l’enquête →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v);
    world.hosts[v.colIp] = { ttl: 128 }; world.hosts[v.prt] = { ttl: 255 };
    const { net } = buildPC(v, S, { world, pc: { mode: 'static', ip: v.ip, mask: '255.255.255.128', gw: v.gw, dnsMode: 'static', dns: [v.dc] } });
    const ex = exercises(S, [
      { id: 'calc', kind: 'ask', title: '🧮 Le réseau vu par ce PC', intro: 'Avec SON masque à lui (lu dans ipconfig).', questions: [
        { q: 'Son masque, en notation / :', a: (t) => num(t) === 25, sol: '/25', ph: '/…', why: '255.255.255.128 = 24 lampes + la lampe 128 = 25.', ok: '/25 : la moitié d’un /24.' },
        { q: 'La dernière adresse de son réseau (diffusion) :', a: ipIs(`${v.net}.127`), sol: `${v.net}.127`, ph: '…', why: 'En /25, le 1ᵉʳ morceau va de .0 à .127.', ok: 'Pour lui, le réseau s’arrête à .127.' }] },
      { id: 'why', kind: 'choose', title: '🔎 Le verdict', questions: [{ q: `Pourquoi le PC joint ${v.colIp} mais pas ${v.dc} ni la passerelle ${v.gw} ?`, options: shuffle([
        { t: 'Avec /25, ils sont hors de son réseau, et sa passerelle aussi', ok: true, f: `Oui : pour lui, le réseau s’arrête à .127. ${v.dc} et ${v.gw} sont hors de son réseau, et il ne peut même pas atteindre la passerelle.` },
        { t: 'Le serveur est en panne', f: 'Les autres PC du bureau voient le serveur. C’est ce PC qui a un souci.' },
        { t: 'Le câble est mal branché', f: `Le PC joint ${v.colIp} : le câble va bien. C’est le masque.` }]) }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (!st.opened?.cmd && deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (st.opened?.cmd && !st.opened?.net && deskCoach(e, v, st, S, { net: '« Connexions réseau »' })) return;
    if (e.type === 'ipv4-apply') {
      const c = e.cfg;
      if (c.mode === 'dhcp' || (c.mask === '255.255.255.0' && sameNet(c.ip, v.gw, c.mask) && c.gw === v.gw)) { st.fixed = true; S.coach('Enregistré ✓ Vérifie : le serveur et Internet répondent-ils ?'); }
      else if (c.mask !== '255.255.255.0') S.coach('Le masque n’est toujours pas celui du bureau (255.255.255.0).');
      else S.coach(`Vérifie la passerelle : ${v.gw}.`);
    }
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Constate le problème : qui répond, qui ne répond pas ?', solution: (v) => `ping ${v.colIp} (répond) · ping ${v.dc} (ne répond pas).`, hints: ['Teste les adresses du ticket une par une.', 'ping'], done: (e, v, st) => { if (e.type === 'ping' && e.ip === v.dc && !e.ok) st.dcFail = true; if (e.type === 'ping' && e.ip === v.colIp && e.ok) st.colOk = true; return !!(st.dcFail && st.colOk); } },
    { type: 'cmd', text: 'Lis la configuration IP complète.', solution: 'ipconfig /all', hints: ['Masque et passerelle.', 'ipconfig /all'], done: (e) => e.type === 'ipconfig' },
    { text: 'Calcule le réseau vu par ce PC, et trouve la cause.', solution: (v) => `/25 → réseau ${v.net}.0 à .127 : serveur et passerelle hors réseau.`, hints: ['255.255.255.128 = /25.', 'En /25, le 1ᵉʳ morceau s’arrête à .127.'], done: (e) => e.type === 'ex-done' && e.id === 'why' },
    netOpen,
    { text: 'Corrige le masque.', solution: (v) => `IPv4 › masque 255.255.255.0 (passerelle ${v.gw}) › OK › OK.`, hints: ['Ethernet › Propriétés › Protocole Internet version 4 › Propriétés.', 'Masque du bureau : 255.255.255.0.'], done: (e, v, st) => e.type === 'ipv4-apply' && !!st.fixed },
    { type: 'cmd', text: 'Vérifie : le serveur et Internet répondent.', solution: (v) => `ping ${v.dc} · ping 8.8.8.8`, hints: ['Deux pings.', (v) => `ping ${v.dc}, puis ping 8.8.8.8.`], done: (e, v, st) => { if (e.type === 'ping' && e.ok && e.ip === v.dc) st.okDc = true; if (e.type === 'ping' && e.ok && e.internet) st.okNet = true; return !!(st.fixed && st.okDc && st.okNet); } },
  ],
  quizzes: [{ after: 3, q: () => 'Quand on enregistre une passerelle hors du réseau, Windows prévient. Que dit-il ?', options: () => [
    { t: 'Que la passerelle n’est pas sur le même segment (sous-réseau) que l’adresse IP', ok: true, f: 'Oui : ce message doit toujours alerter. Le prestataire a cliqué « Oui » sans lire…' },
    { t: 'Rien, Windows accepte tout', f: 'Si : Windows affiche un avertissement. Le prestataire l’a ignoré.' },
    { t: 'Qu’il faut redémarrer', f: 'Non : il prévient que la passerelle est hors du réseau.' }] }],
  lesson: (v) => ['Un mauvais masque coupe le réseau : en /25, le PC ne voit que .0 à .127.', `La passerelle (${v.gw}) doit être dans le réseau du PC, sinon : pas d’Internet.`, 'On remet le masque du bureau (255.255.255.0), et on lit les avertissements de Windows.'],
  flemme: () => 'PC qui voit la moitié du réseau : masque faux (/25). Remettre 255.255.255.0.',
});

export const RESEAU_Z3 = [privee, masque, meme, decoupe, planM, boss];
