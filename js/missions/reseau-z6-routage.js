// Île Réseau · Zone 6 · Ports, NAT et routage : netstat, la table de routage, le NAT (IP publique),
// ouvrir une porte depuis Internet (redirection de port UniFi), relier deux sites (route statique), et le boss.
import { mission } from '../engine.js';
import { lan } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { buildPC, baseVariant, either, webObj, webCoach, UNIFI_P } from './reseau-z2-mac.js';
import { ufNet, someClients } from './reseau-z5-dhcp-dns.js';
import { officeWorld, openObj, deskCoach, PATHS, de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const CMDP = PATHS.cmd, PSP = PATHS.ps;
const SAM = 'Sam Durand (ton chef d’équipe)';
const num = (t) => parseInt(String(t).replace(/[^\d]/g, ''), 10);
const ipIs = (want) => (t) => t.trim().replace(/\s/g, '') === want;
const cmdOpen = openObj('cmd', 'l’invite de commandes', CMDP);
const psOpen = openObj('ps', 'Windows PowerShell', PSP);
const consoleOpen = either(cmdOpen, psOpen);
const consoleCoach = (e, v, st, S) => deskCoach(e, v, st, S, v.route === 'clic' ? { cmd: 'l’invite de commandes' } : { ps: 'Windows PowerShell' });
const pubIp = () => `${pick([82, 86, 90, 176, 185, 212])}.${rint(10, 250)}.${rint(10, 250)}.${rint(2, 250)}`;
const MONIP = 'monip.org', CHECK = 'testeur-de-port.fr';
const settings = (page) => `Settings (la roue ⚙ en bas à gauche) › ${page}.`;
const ufLink = (v) => (v.route === 'clic' ? 'Edge › favori « UniFi Network »' : `⊞ + R › https://${v.gw}`);

// Le site « Mon IP » : l'adresse publique vue d'Internet.
const monipSite = (v) => ({ id: 'monip', title: 'Mon IP', url: `https://${MONIP}`, match: (u) => u === MONIP || u === 'www.' + MONIP,
  el: h('div', { class: 'oui-site' }, h('h3', {}, '🌍 Mon adresse IP'), h('p', {}, 'Votre adresse IP publique est :'), h('p', { class: 'oui-res' }, h('b', { class: 'mono' }, v.pub)), h('p', {}, 'C’est l’adresse avec laquelle vous arrivez sur Internet.')) });

// Le « testeur de port » : frappe à une porte de l'adresse publique DEPUIS Internet (comme un téléphone en 4G).
function checkSite(S, v, model, world) {
  const ip = h('input', { class: 'uf-in mono', value: '', placeholder: 'adresse publique', inputmode: 'decimal', 'aria-label': 'Adresse publique' });
  const port = h('input', { class: 'uf-in mono', placeholder: 'port', inputmode: 'numeric', 'aria-label': 'Port' });
  const res = h('p', { class: 'oui-res' });
  const el = h('div', { class: 'oui-site' }, h('h3', {}, '🚪 Testeur de port'), h('p', {}, 'Ce site teste un port de votre adresse publique, depuis Internet (comme un téléphone en 4G).'),
    h('form', { class: 'oui-form', onsubmit: (e) => {
      e.preventDefault();
      const i = ip.value.trim(), p = +port.value;
      const f = (model.forwards || []).find((x) => x.wanPort === p && /TCP/.test(x.proto));
      const dev = f && world.hosts[f.ip];
      const open = i === v.pub && !!f && !!dev && (dev.ports || [80, 443]).includes(f.port);
      res.replaceChildren(...[h('b', { class: open ? 'ok' : 'bad' }, open ? `✅ Port ${p} OUVERT : quelqu’un répond.` : `❌ Port ${p} FERMÉ : personne ne répond.`),
        i !== v.pub ? h('small', {}, ' (Est-ce bien l’adresse PUBLIQUE de l’entreprise ?)') : null].filter(Boolean));
      S.emit('portcheck', { ip: i, port: p, open, pub: i === v.pub });
    } }, ip, port, h('button', { class: 'wbtn' }, 'Tester')), res);
  return { id: 'check', title: 'Testeur de port', url: `https://${CHECK}`, match: (u) => u === CHECK || u === 'www.' + CHECK, el };
}

// ========== 1. Les portes du PC (netstat) ==========
const SVC = [[80, 'http (site web non chiffré)'], [443, 'https (site web chiffré)'], [445, 'Dossiers partagés'], [3389, 'Bureau à distance'], [53, 'DNS'], [5060, 'Téléphone SIP']];
const portsM = mission({
  id: 'reseau-z6-ports', island: 'reseau', zone: 6, n: 1, minutes: 13,
  title: 'Les portes du PC',
  words: ['port', 'netstat'],
  variant: () => ({ ...baseVariant(), rdp: `${pick([78, 91, 109, 195])}.${rint(10, 250)}.${rint(10, 250)}.${rint(2, 250)}`, n443: rint(3, 5) }),
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Sécurité › Doute',
    subject: 'Quelqu’un est sur mon PC ?', message: 'Bonjour, ma souris a bougé toute seule ce matin… Est-ce que quelqu’un est connecté à mon PC à distance ? J’ai un peu peur.',
    short: 'Lire avec netstat qui « parle » au PC, et repérer une connexion en bureau à distance.', solved: 'Une connexion bureau à distance venant de l’extérieur a été repérée et signalée à la sécurité.' }),
  intro: () => '🧭 Chaque service d’un PC écoute sur un numéro de port. netstat montre les ports ouverts et qui est en train de parler au PC.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'la box', a: { name: v.host, l1: v.ip, l2: st.seen ? 'port 3389 occupé !' : '', state: st.seen ? 'bad' : 'neutral' }, b: { kind: 'server', name: 'Internet', l1: st.seen ? v.rdp : '?', l2: st.seen ? 'connecté en 3389' : '', state: st.seen ? 'bad' : 'neutral' } }),
  kid: () => 'Un port est un numéro, de 1 à 65535, qui désigne un service sur une machine. netstat montre les ports ouverts du PC et les connexions en cours. C’est utile pour vérifier si quelqu’un pilote un PC à distance, ou si un service est bien démarré.',
  compare: () => [
    ['👂', 'LISTENING', 'Un service attend des connexions sur ce port.'],
    ['🔗', 'ESTABLISHED', 'Une connexion est en cours : « adresse locale:port » ↔ « adresse distante:port ».'],
    ['🖥️', '3389', 'Le port du Bureau à distance. ESTABLISHED dessus = quelqu’un est connecté au PC.'],
  ],
  paths: (v) => [v.route === 'clic' ? CMDP : PSP, v.route === 'clic' ? { goal: 'Lister les connexions', clic: ['netstat -an', 'chercher :3389'], raccourci: '' } : { goal: 'Lister les connexions', raccourci: ['Get-NetTCPConnection', 'chercher 3389'], clic: '' }],
  notes: () => ['netstat -an (cmd) ou Get-NetTCPConnection (PowerShell).', 'Ports : 80 http · 443 https · 445 partages · 3389 bureau à distance · 53 DNS · 5060 SIP.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v);
    world.listen = [3389];
    world.conns = shuffle([...Array.from({ length: v.n443 }, () => ({ rip: `52.${pick([97, 98, 112, 113])}.${rint(1, 250)}.${rint(1, 250)}`, rport: 443 })), { rip: v.dc, rport: 445 }, { rip: v.rdp, rport: rint(50000, 60000), lport: 3389 }]);
    const { net } = buildPC(v, S, { world, show: ['cmd', 'ps'] });
    const ex = exercises(S, [
      { id: 'svc', kind: 'sort', title: '🚪 Quelle porte pour quel service ?', cats: [{ id: 'web', label: '🌐 Web' }, { id: 'lan', label: '🏢 Bureau' }, { id: 'tel', label: '📞 Téléphone' }], items: shuffle([
        { t: '80', cat: 'web', why: '80 = http, les sites web.' }, { t: '443', cat: 'web', why: '443 = https, les sites web chiffrés (Microsoft 365 aussi).' },
        { t: '445', cat: 'lan', why: '445 = les dossiers partagés.' }, { t: '3389', cat: 'lan', why: '3389 = le bureau à distance.' },
        { t: '5060', cat: 'tel', why: '5060 = SIP, les téléphones IP (Wazo, 3CX).' }]) },
      { id: 'read', kind: 'ask', title: '🔎 Ce que dit netstat', questions: [
        { q: 'Combien de conversations vers la porte 443 (Microsoft 365) ?', a: (t) => num(t) === v.n443, sol: String(v.n443), ph: 'un nombre', why: 'Compte les lignes ESTABLISHED dont l’adresse distante finit par :443.', ok: 'Normal : Teams, Outlook… parlent en 443.' },
        { q: 'L’adresse qui est connectée sur la porte 3389 du PC :', a: ipIs(v.rdp), sol: v.rdp, ph: '…', why: 'Cherche la ligne dont l’adresse LOCALE finit par :3389 et l’état est ESTABLISHED. Prends l’adresse distante.', ok: 'Une adresse d’Internet… sur le bureau à distance !' }] },
      { id: 'act', kind: 'choose', title: '🛡️ Que faire ?', questions: [{ q: 'Une adresse d’Internet pilote le PC en bureau à distance. Que fais-tu ?', options: shuffle([
        { t: 'Débrancher le câble réseau, prévenir tout de suite le responsable sécurité, ne rien effacer', ok: true, f: 'Oui : on coupe, on prévient, on garde les traces pour l’enquête (SentinelOne, journaux).' },
        { t: 'Rien, c’est sûrement Windows Update', f: 'Non : Windows Update ne passe pas par le bureau à distance (3389).' },
        { t: 'Réinstaller le PC tout de suite', f: 'Trop tôt : on effacerait les traces. D’abord couper et prévenir.' }]) }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (consoleCoach(e, v, st, S)) return;
    if (e.type === 'app-open' && (e.id === 'cmd' || e.id === 'ps') && !st.ns) S.coach(v.route === 'clic' ? 'Tape netstat -an' : 'Tape Get-NetTCPConnection');
    if (e.type === 'netstat') { st.ns = true; st.seen = true; S.coach('Lis le tableau : les portes LISTENING (ouvertes), puis les conversations ESTABLISHED. Une ligne doit t’inquiéter…'); }
  },
  objectives: [
    consoleOpen,
    { type: 'cmd', text: 'Liste les portes et les conversations du PC.', solution: (v) => (v.route === 'clic' ? 'netstat -an' : 'Get-NetTCPConnection'), hints: [(v) => (v.route === 'clic' ? 'netstat, avec -an (toutes, en chiffres).' : 'Get-NetTCPConnection (PowerShell).'), (v) => (v.route === 'clic' ? 'netstat -an' : 'Get-NetTCPConnection')], done: (e) => e.type === 'netstat' },
    { text: 'Range les ports par service.', solution: '80, 443 : web · 445, 3389 : bureau · 5060 : téléphone.', hints: ['443 = https.', '3389 = bureau à distance.'], done: (e) => e.type === 'ex-done' && e.id === 'svc' },
    { text: 'Lis le résultat de netstat.', solution: (v) => `${v.n443} connexions en 443 · ${v.rdp} connecté en 3389.`, hints: ['Cherche « :443 » dans la colonne de droite.', 'Cherche « :3389 » dans la colonne de gauche.'], done: (e) => e.type === 'ex-done' && e.id === 'read' },
    { text: 'Décide quoi faire.', solution: 'Couper le réseau, prévenir la sécurité, garder les traces.', hints: ['Une intrusion possible.', 'Couper, prévenir, ne rien effacer.'], done: (e) => e.type === 'ex-done' && e.id === 'act' },
  ],
  quizzes: [{ after: 2, q: () => 'Dans « 0.0.0.0:445  LISTENING », que veut dire 0.0.0.0 ?', options: () => [
    { t: 'Le PC écoute sur toutes ses adresses', ok: true, f: 'Oui : la porte 445 est ouverte quelle que soit la carte réseau.' },
    { t: 'Le PC n’a pas d’adresse', f: 'Non : ici 0.0.0.0 veut dire « toutes mes adresses ».' },
    { t: 'C’est une erreur', f: 'Non : c’est normal pour une porte en écoute.' }] }],
  lesson: (v) => ['netstat -an (ou Get-NetTCPConnection) : LISTENING = porte ouverte · ESTABLISHED = conversation en cours.', 'À connaître : 80, 443, 445, 3389, 53, 5060.', `Ici : ${v.rdp} était connecté en 3389 (bureau à distance) → couper, prévenir, garder les traces.`],
  flemme: () => 'netstat -an : cherche « :3389 ESTABLISHED » = quelqu’un pilote le PC.',
});

// ========== 2. La table de routage ==========
const routeM = mission({
  id: 'reseau-z6-route', island: 'reseau', zone: 6, n: 2, minutes: 12,
  title: 'La table de routage',
  words: ['routage', 'passerelle', 'masque'],
  variant: () => ({ ...baseVariant(), vpnN: 250 }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Réseau',
    subject: 'Par où sortent les paquets ?', message: `Le PC ${de(v.user.first)} a un logiciel VPN vers l’usine (réseau 10.20.x.x). Regarde sa table de routage et dis-moi par où il envoie chaque paquet.`,
    short: 'Lire route print : la route par défaut et une route vers un autre réseau.', solved: 'Tu sais lire une table de routage.' }),
  intro: () => '🧭 Le PC a une petite liste de chemins : « pour tel réseau, je donne le paquet à tel routeur ». C’est la table de routage.',
  schema: (v) => lan({ gw: v.gw, routerSub: 'route par défaut', a: { name: v.host, l1: v.ip, l2: 'route print', state: 'neutral' }, b: { kind: 'server', name: 'Routeur VPN', l1: `${v.net}.${v.vpnN}`, l2: 'vers 10.20.x.x', state: 'neutral' } }),
  kid: () => 'La table de routage est la liste des chemins que connaît le PC. Pour chaque message, Windows y cherche à quel routeur l’envoyer. La plupart des PC n’ont qu’un chemin vers l’extérieur, la route par défaut, qui mène à la box. Si elle manque, le réseau local marche mais pas Internet.',
  compare: () => [
    ['🌍', '0.0.0.0 / 0.0.0.0', 'La route par défaut, utilisée quand aucune autre ne correspond. Elle va à la passerelle.'],
    ['🟢', 'Une route précise', 'Pour un réseau donné (ex. 10.20.0.0 / 255.255.0.0), un autre routeur.'],
    ['🔵', 'On-link', 'Le réseau du bureau : pas besoin de routeur, on parle directement.'],
  ],
  paths: (v) => [v.route === 'clic' ? CMDP : PSP, v.route === 'clic' ? { goal: 'Lire', clic: ['route print', 'section IPv4 · Itinéraires actifs'], raccourci: '' } : { goal: 'Lire', raccourci: ['Get-NetRoute', 'colonnes DestinationPrefix · NextHop'], clic: '' }],
  notes: () => ['La route la plus PRÉCISE gagne (le plus grand masque). 0.0.0.0 = ce qui reste.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v);
    world.routes = [{ dest: '10.20.0.0', mask: '255.255.0.0', gw: `${v.net}.${v.vpnN}` }];
    const { net } = buildPC(v, S, { world, show: ['cmd', 'ps'] });
    const ex = exercises(S, [{ id: 'rt', kind: 'ask', title: '🗺️ Le panneau du centre de tri', questions: [
      { q: 'La route par défaut (0.0.0.0) part vers quel routeur ?', a: ipIs(v.gw), sol: v.gw, ph: '…', why: 'Ligne qui commence par 0.0.0.0 : colonne « Adr. passerelle » (ou NextHop).', ok: 'La passerelle : la box.' },
      { q: 'Un paquet pour 10.20.5.8 (l’usine) part vers :', a: ipIs(`${v.net}.${v.vpnN}`), sol: `${v.net}.${v.vpnN}`, ph: '…', why: 'Cherche la ligne 10.20.0.0 : elle est plus précise que 0.0.0.0.', ok: 'Le routeur VPN.' },
      { q: 'Un paquet pour 8.8.8.8 part vers :', a: ipIs(v.gw), sol: v.gw, ph: '…', why: '8.8.8.8 n’est ni dans le bureau ni dans 10.20.x.x : c’est « tout le reste ».', ok: 'Par défaut : la box.' },
      { q: 'Un paquet pour un collègue du bureau : il passe par un routeur ? (oui / non)', a: ['non'], ph: 'oui ou non', why: 'La ligne du réseau du bureau dit « On-link » (dans PowerShell : NextHop 0.0.0.0) : on parle directement.', ok: 'Non : directement (On-link).' }] }]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (consoleCoach(e, v, st, S)) return;
    if (e.type === 'app-open' && (e.id === 'cmd' || e.id === 'ps')) S.coach(v.route === 'clic' ? 'Tape route print' : 'Tape Get-NetRoute');
    if (e.type === 'route' && e.ok) S.coach('Cherche la ligne 0.0.0.0, puis la ligne 10.20.0.0. Réponds sous le PC.');
  },
  objectives: [
    consoleOpen,
    { type: 'cmd', text: 'Affiche la table de routage.', solution: (v) => (v.route === 'clic' ? 'route print' : 'Get-NetRoute'), hints: [(v) => (v.route === 'clic' ? 'route, puis « afficher » en anglais.' : 'Get-Net… puis Route.'), (v) => (v.route === 'clic' ? 'route print' : 'Get-NetRoute')], done: (e) => e.type === 'route' && e.ok },
    { text: 'Dis par où part chaque paquet.', solution: (v) => `0.0.0.0 → ${v.gw} · 10.20.x.x → ${v.net}.${v.vpnN} · 8.8.8.8 → ${v.gw} · collègue : On-link.`, hints: ['La ligne la plus précise gagne.', '0.0.0.0 = tout le reste.'], done: (e) => e.type === 'ex-done' && e.id === 'rt' },
  ],
  quizzes: [{ after: 1, q: () => 'Si la ligne 0.0.0.0 disparaissait ?', options: () => [
    { t: 'Plus d’Internet : le PC ne saurait plus où envoyer « tout le reste »', ok: true, f: 'Oui : c’est la passerelle par défaut qui crée cette ligne.' },
    { t: 'Rien ne changerait', f: 'Si : sans route par défaut, Internet est injoignable.' },
    { t: 'Le PC n’aurait plus d’adresse', f: 'Non : l’adresse reste, c’est le chemin qui manque.' }] }],
  lesson: (v) => ['route print (ou Get-NetRoute) : la table de routage.', '0.0.0.0 = route par défaut → la passerelle. Une route précise (10.20.0.0) → un autre routeur.', 'On-link = le réseau du bureau, sans routeur.'],
  flemme: () => 'route print : 0.0.0.0 → la box ; un réseau précis → son routeur.',
});

// ========== 3. Le NAT ==========
const natM = mission({
  id: 'reseau-z6-nat', island: 'reseau', zone: 6, n: 3, minutes: 12,
  title: 'Le NAT',
  words: ['nat', 'privee', 'passerelle'],
  variant: () => ({ ...baseVariant(), pub: pubIp() }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Réseau',
    subject: '30 PC, une seule adresse', message: 'Le fournisseur d’un logiciel demande « l’adresse IP de l’entreprise » pour nous autoriser. Trouve-la de deux façons (le site Mon IP et la console UniFi), et explique-moi pourquoi ce n’est pas celle des PC.',
    short: 'Trouver l’IP publique (site + UniFi) et comprendre le NAT.', solved: 'L’IP publique est confirmée deux fois : c’est elle qu’on donne au fournisseur.' }),
  intro: () => '🧭 Dans le bureau, chaque PC a une adresse privée. Sur Internet, tout le monde sort avec UNE seule adresse publique. La box fait la traduction : le NAT.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.wan ? `publique ${v.pub}` : 'NAT', a: { name: v.host, l1: v.ip, l2: 'privée', state: 'neutral' }, b: { kind: 'server', name: 'Internet', l1: st.pub ? v.pub : '?', l2: 'voit', state: 'neutral' } }),
  kid: () => 'Le NAT (Network Address Translation) permet à tout le bureau de partager une seule adresse publique, comme un standard téléphonique dont l’extérieur ne voit qu’un numéro. Il tourne dans la box. Conséquence : l’adresse d’ipconfig n’est jamais celle que voit un site ou un fournisseur.',
  compare: () => [
    ['🔁', 'La box', 'Elle remplace l’adresse privée du PC par l’adresse publique, dans les deux sens.'],
    ['📋', 'La table NAT', 'Elle retient quel PC a demandé quoi, pour renvoyer la réponse au bon.'],
    ['🌍', 'L’IP publique', 'Celle qu’on donne à un fournisseur. On la lit dans UniFi › Settings › Internet, pas dans ipconfig.'],
  ],
  paths: (v) => [CMDP, { goal: 'L’IP publique, par le site', clic: ['Edge', 'favori « ★ Mon IP »'], raccourci: ['⊞ Windows + R', `taper ${MONIP}`, 'OK'] }, UNIFI_P, { goal: 'L’IP publique, dans UniFi', clic: ['Settings', 'Internet', 'WAN IP Address'], raccourci: 'pareil' }],
  notes: () => ['IP privée : ipconfig · IP publique : site « Mon IP » ou UniFi › Settings › Internet.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const model = { ...ufNet(v, {}, someClients(v, 6)), wanIp: v.pub };
    const { net } = buildPC(v, S, { world: officeWorld(v), model, show: ['cmd'], sites: [monipSite(v)] });
    const ex = exercises(S, [
      { id: 'ips', kind: 'ask', title: '📝 Les adresses', questions: [
        { q: 'L’IP privée du PC :', a: ipIs(v.ip), sol: v.ip, ph: '…', why: 'ipconfig, ligne « Adresse IPv4 ».', ok: 'Privée : elle ne sort pas du bureau.' },
        { q: 'L’IP publique de l’entreprise :', a: ipIs(v.pub), sol: v.pub, ph: '…', why: 'Le site « Mon IP », ou UniFi › Settings › Internet › WAN IP Address.', ok: 'C’est celle-ci qu’on donne au fournisseur.' }] },
      { id: 'nat', kind: 'order', title: '☎️ Le voyage d’une page web', items: ['Le PC envoie la demande depuis son adresse privée', 'La box remplace l’adresse privée par l’adresse publique, et le note dans son carnet', 'Le site répond à l’adresse publique', 'La box regarde son carnet et renvoie la réponse au bon PC'] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { monip: 'Voilà l’adresse vue d’Internet. Vérifie-la dans UniFi aussi.', unifi: `Console ouverte ✓ ${settings('Internet')}` })) return;
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd') S.coach('ipconfig : l’adresse privée du PC.');
    if (e.type === 'ipconfig' && !st.pub) S.coach(`Adresse privée notée. Maintenant, l’adresse vue d’Internet : ${v.route === 'clic' ? 'Edge › favori « Mon IP »' : `⊞ + R › ${MONIP}`}.`);
    if (e.type === 'web-go' && e.site === 'monip') st.pub = true;
    if (e.type === 'uf-internet') { st.wan = true; S.coach('« WAN IP Address » : la même que sur le site ! C’est l’adresse de la box côté Internet.'); }
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Note l’adresse privée du PC.', solution: 'ipconfig', hints: ['La commande qui affiche l’adresse.', 'ipconfig'], done: (e) => e.type === 'ipconfig' },
    webObj('monip', { goal: 'Mon IP', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori « ★ Mon IP »'], raccourci: ['⊞ Windows + R', `taper ${MONIP}`, 'OK'] }, 'le site « Mon IP »'),
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Vérifie l’IP publique dans UniFi.', solution: settings('Internet') + ' WAN IP Address.', hints: ['Settings (la roue ⚙).', 'Rubrique « Internet ».'], done: (e) => e.type === 'uf-internet' },
    { text: 'Note les adresses et range le voyage d’une page web.', solution: (v) => `${v.ip} (privée) · ${v.pub} (publique). Ordre : PC → box traduit → site répond → box renvoie au PC.`, hints: ['ipconfig = privée ; Mon IP / UniFi = publique.', 'La box traduit à l’aller ET au retour.'], done: (e) => e.type === 'ex-done' && e.id === 'nat' },
  ],
  quizzes: [{ after: 5, q: () => 'Deux PC du bureau ouvrent le même site en même temps. Comment la box sait à qui rendre chaque réponse ?', options: () => [
    { t: 'Elle a noté dans son carnet (la table NAT) quel PC a demandé, avec un numéro de porte différent', ok: true, f: 'Oui : chaque conversation a son numéro de porte côté box.' },
    { t: 'Elle envoie la réponse aux deux', f: 'Non : chacun reçoit seulement sa réponse.' },
    { t: 'Le site connaît l’adresse privée des PC', f: 'Non : le site ne voit que l’adresse publique.' }] }],
  lesson: (v) => ['NAT : la box remplace les adresses privées par l’adresse publique, et retient qui a demandé quoi.', `IP publique : site « Mon IP » ou UniFi › Settings › Internet (${v.pub}).`, 'C’est l’IP publique qu’on donne à un fournisseur pour une autorisation.'],
  flemme: () => 'IP publique : monip.org ou UniFi › Settings › Internet. ipconfig = privée.',
});

// ========== 4. Ouvrir une porte depuis Internet ==========
const redir = mission({
  id: 'reseau-z6-redir', island: 'reseau', zone: 6, n: 4, minutes: 15,
  title: 'Ouvrir une porte depuis Internet',
  words: ['redirection', 'nat', 'port'],
  variant: () => ({ ...baseVariant(), pub: pubIp(), nvr: rint(30, 39), wan: pick([8443, 7443, 9443]) }),
  ticket: (v) => ({ from: 'Le gérant', service: 'Direction', host: v.host, category: 'Réseau › Accès extérieur',
    subject: 'Voir les caméras depuis chez moi', message: `Bonjour, je voudrais voir les caméras du magasin depuis mon téléphone, le soir. L’enregistreur est dans la baie, son site est en https (port 443). Le prestataire dit d’utiliser le port ${v.wan} côté Internet.`,
    short: `Rediriger la porte ${v.wan} d’Internet vers l’enregistreur (port 443), puis tester depuis l’extérieur.`, solved: `Redirection ${v.wan} → enregistreur:443 créée et testée depuis Internet.` }),
  intro: () => '🧭 Par défaut, la box ne laisse RIEN entrer depuis Internet (c’est très bien). Pour un appareil précis, on peut ouvrir UNE porte : la redirection de port.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.fwd ? `${v.wan} → .${v.nvr}:443` : 'tout est fermé', a: { name: 'Enregistreur', l1: `${v.net}.${v.nvr}`, l2: 'port 443', state: st.ok ? 'ok' : 'neutral' }, b: { kind: 'server', name: 'Téléphone 4G', l1: `${v.pub}:${v.wan}`, l2: st.ok ? 'ouvert ✓' : '?', state: st.ok ? 'ok' : 'neutral' } }),
  kid: () => 'Par défaut, la box refuse toute connexion qui arrive d’Internet. Une redirection de port crée une exception : ce qui arrive sur tel port est envoyé à tel appareil du bureau. Si l’adresse ou le port de destination est faux, la connexion n’aboutit pas.',
  compare: () => [
    ['🌍', 'WAN Port', 'Le port côté Internet, celui qu’on tape depuis l’extérieur.'],
    ['🏢', 'Forward IP + Forward Port', 'L’adresse de l’appareil du bureau, et le port de son service.'],
    ['⚠️', 'Prudence', 'Un port ouvert est visible de tout Internet et testé en permanence. Mieux : un VPN (une connexion chiffrée vers le bureau).'],
  ],
  paths: () => [UNIFI_P, { goal: 'Créer la redirection', clic: ['Settings', 'Policy Table', 'Create New Policy', 'Port Forwarding'], raccourci: 'pareil' }, { goal: 'Tester depuis Internet', clic: ['Edge', 'favori « ★ Testeur de port »'], raccourci: ['⊞ Windows + R', `taper ${CHECK}`, 'OK'] }],
  notes: (v) => [`L’enregistreur : ${v.net}.${v.nvr} (fiche dans UniFi › Client Devices).`, 'Un test depuis le bureau ne prouve rien : il faut tester depuis Internet.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v);
    world.hosts[`${v.net}.${v.nvr}`] = { name: 'NVR-CAMERAS', ttl: 64, ports: [443, 554] };
    const model = { ...ufNet(v, {}, [...someClients(v, 4), { name: 'NVR-CAMERAS', mac: '00-80-77-3A-12-9C', vendor: 'Hikvision', kind: 'pc', port: 20, ip: `${v.net}.${v.nvr}` }]), wanIp: v.pub, forwards: [] };
    const { net } = buildPC(v, S, { world, model, show: ['cmd'], sites: [monipSite(v), checkSite(S, v, model, world)] });
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: `Console ouverte ✓ ${settings('Policy Table')}`, check: 'Le testeur frappe depuis Internet. Il lui faut l’adresse PUBLIQUE (UniFi › Settings › Internet, ou le site Mon IP) et le port.', monip: 'Voilà l’adresse publique à utiliser dans le testeur.' })) return;
    if (deskCoach(e, v, st, S, {})) return;
    if (e.type === 'uf-fwd-new') S.coach(`Nom : Caméras · WAN Port : ${v.wan} · Forward IP Address : l’enregistreur · Forward Port : 443 · TCP.`);
    if (e.type === 'uf-fwd-save' && e.ok) {
      if (e.ip !== `${v.net}.${v.nvr}`) S.coach('Cette adresse n’est pas celle de l’enregistreur. Regarde dans Client Devices (NVR-CAMERAS).');
      else if (e.port !== 443) S.coach('L’enregistreur écoute sur 443 (son site https). Corrige « Forward Port ».');
      else if (e.wanPort !== v.wan) S.coach(`Le prestataire a dit ${v.wan} côté Internet. Corrige « WAN Port ».`);
      else { st.fwd = true; S.coach(`Règle créée ✓ Teste depuis Internet : ${v.route === 'clic' ? 'Edge › favori « Testeur de port »' : `⊞ + R › ${CHECK}`}.`); }
    }
    if (e.type === 'portcheck') {
      if (!e.pub) S.coach('Le testeur doit frapper à l’adresse PUBLIQUE (pas celle du PC ni de l’enregistreur).');
      else if (e.open && e.port === v.wan) { st.ok = true; S.coach('Ouvert ✓ Le gérant pourra voir ses caméras. Pense à lui conseiller un bon mot de passe !'); }
      else if (!e.open) S.coach('Fermé. Vérifie la règle : bon port côté Internet, bonne adresse, bon port de l’appareil.');
    }
  },
  objectives: [
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Trouve l’adresse de l’enregistreur.', solution: 'Client Devices › NVR-CAMERAS.', hints: ['La liste des appareils branchés.', 'Client Devices (l’icône écran).'], done: (e) => e.type === 'uf-clients' || e.type === 'uf-client-open' },
    { text: 'Crée la redirection de port.', solution: (v) => `${settings('Policy Table')} Create New Policy › Port Forwarding : WAN ${v.wan} → ${v.net}.${v.nvr}:443 TCP.`, hints: [settings('Policy Table'), (v) => `WAN Port ${v.wan} · Forward IP ${v.net}.${v.nvr} · Forward Port 443.`], done: (e, v, st) => e.type === 'uf-fwd-save' && !!st.fwd },
    webObj('check', { goal: 'Testeur', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori « ★ Testeur de port »'], raccourci: ['⊞ Windows + R', `taper ${CHECK}`, 'OK'] }, 'le testeur de port'),
    { text: 'Teste depuis Internet : la porte répond ?', solution: (v) => `Adresse publique ${v.pub}, port ${v.wan} → OUVERT.`, hints: ['L’adresse publique : UniFi › Settings › Internet.', (v) => `Port ${v.wan}.`], done: (e, v) => e.type === 'portcheck' && e.open && e.port === v.wan },
  ],
  quizzes: [{ after: 3, q: () => 'Pourquoi ne pas tout simplement ouvrir le port 443 de la box vers l’enregistreur ?', options: () => [
    { t: 'Le 443 est très scanné par les robots ; un port non standard attire moins (mais un VPN reste le mieux)', ok: true, f: 'Oui. Et ça laisse le 443 libre pour un autre service.' },
    { t: 'Le 443 est interdit par la loi', f: 'Non. C’est une question de prudence.' },
    { t: 'Ça ne marcherait pas', f: 'Ça marcherait, mais c’est plus exposé.' }] }],
  lesson: (v) => ['Redirection de port : UniFi › Settings › Policy Table › Create New Policy › Port Forwarding.', `WAN Port (dehors) ${v.wan} → Forward IP ${v.net}.${v.nvr} : Forward Port 443.`, 'Tester DEPUIS Internet. Et le mieux reste le VPN.'],
  flemme: () => 'UniFi › Policy Table › Port Forwarding : WAN port → IP interne:port. Tester depuis l’extérieur.',
});

// ========== 5. Deux sites reliés ==========
const sites = mission({
  id: 'reseau-z6-sites', island: 'reseau', zone: 6, n: 5, minutes: 15,
  title: 'Deux sites reliés',
  words: ['routestat', 'routage', 'tracert'],
  variant: () => ({ ...baseVariant(), city: pick(['Lyon', 'Nantes', 'Lille']), rN: pick([20, 30, 40]) }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Réseau › Multi-sites',
    subject: `Le serveur de ${v.city} est injoignable`, message: `Le prestataire a installé un routeur VPN (« VPN-ROUTER », son adresse est dans UniFi) qui relie notre bureau au site de ${v.city} (réseau 192.168.${v.rN}.0/24). Mais personne ici n’arrive à joindre leur serveur 192.168.${v.rN}.10. Il dit : « il manque juste la route sur votre passerelle ».`,
    short: `Ajouter sur la passerelle UniFi une route vers le réseau de ${v.city}, par le routeur VPN.`, solved: `Route statique ajoutée : le serveur de ${v.city} répond.` }),
  intro: () => '🧭 Notre box ne connaît que deux chemins : le bureau et Internet. Pour un 3ᵉ réseau (un autre site), il faut lui apprendre le chemin : une route statique.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.route ? `route ${v.city} ✓` : `${v.city} ?`, a: { name: v.host, l1: v.ip, l2: '', state: 'neutral' }, b: { kind: 'server', name: `SRV-${v.city.toUpperCase()}`, l1: `192.168.${v.rN}.10`, l2: st.ok ? 'répond ✓' : 'injoignable', state: st.ok ? 'ok' : 'bad' } }),
  kid: () => 'La passerelle ne connaît que deux destinations : le bureau et Internet. Pour joindre le réseau d’un autre site, il faut lui indiquer quel routeur y mène : c’est une route statique. Sans elle, les messages partent vers Internet et se perdent.',
  compare: () => [
    ['🗺️', 'Route statique', 'Une ligne ajoutée à la main : « pour le réseau X, envoie au routeur Y ».'],
    ['🎯', 'Destination Network', 'Le réseau de l’autre site, avec son masque (ex. /24).'],
    ['🔀', 'Next Hop', 'L’adresse du routeur qui sait aller là-bas. Il doit être dans NOTRE réseau : ici, le routeur VPN.'],
  ],
  paths: () => [CMDP, UNIFI_P, { goal: 'Ajouter la route', clic: ['Settings', 'Routing', 'Static Routes', 'Create Entry'], raccourci: 'pareil' }],
  notes: (v) => [`Site de ${v.city} : 192.168.${v.rN}.0/24 · serveur 192.168.${v.rN}.10 · routeur VPN chez nous : à lire dans UniFi (Client Devices).`, 'La route se met sur la passerelle (une fois), pas sur chaque PC.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v);
    world.hosts[`${v.net}.250`] = { name: 'VPN-ROUTER', ttl: 64 };
    world.hosts[`192.168.${v.rN}.10`] = { name: `SRV-${v.city.toUpperCase()}`, ttl: 126, via: [`${v.net}.250`, '10.255.0.2'], viaReach: 0, up: false };
    const model = { ...ufNet(v, {}, [...someClients(v, 5), { name: 'VPN-ROUTER', mac: '00:09:0f:4a:7c:22', vendor: 'Fortinet', kind: 'pc', port: 23, ip: `${v.net}.250` }]), routes: [] };
    S.st.onRoute = (e) => { if (e.dest === `192.168.${v.rN}.0/24` && e.nextHop === `${v.net}.250`) world.hosts[`192.168.${v.rN}.10`].up = true; };
    const { net } = buildPC(v, S, { world, model, show: ['cmd'] });
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: `Console ouverte ✓ ${settings('Routing')}` })) return;
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    const srv = `192.168.${v.rN}.10`;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.p) S.coach(`Constate : ping ${srv}`);
    if (e.type === 'ping' && e.target === srv && !e.ok && !st.route) { st.p = true; S.coach(`Pas de réponse. Où ça s’arrête ? tracert ${srv}`); }
    if (e.type === 'tracert' && e.target === srv && !st.route) { st.tr = true; S.coach(`Seule la box répond, puis plus rien : elle ne connaît pas le chemin vers ${v.city}. Apprends-le-lui dans UniFi (${ufLink(v)}).`); }
    if (e.type === 'uf-route-new') S.coach(`Nom : ${v.city} · Destination Network : 192.168.${v.rN}.0/24 · Next Hop : le routeur VPN.`);
    if (e.type === 'uf-route-save' && e.ok) {
      S.st.onRoute?.(e);
      if (e.dest !== `192.168.${v.rN}.0/24`) S.coach(`La destination doit être le réseau de ${v.city} : 192.168.${v.rN}.0/24.`);
      else if (e.nextHop !== `${v.net}.250`) S.coach('Le « Next Hop » doit être l’adresse du routeur VPN (UniFi › Client Devices › VPN-ROUTER).');
      else { st.route = true; S.coach(`Route ajoutée ✓ Reteste depuis le PC : ping ${srv}, puis tracert ${srv}.`); }
    }
    if (e.type === 'ping' && e.target === srv && e.ok) st.ok = true;
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Constate et trouve où ça bloque.', solution: (v) => `ping 192.168.${v.rN}.10 · tracert 192.168.${v.rN}.10`, hints: ['Un ping, puis un tracert.', 'Le tracert montre le dernier routeur qui répond.'], done: (e, v, st) => e.type === 'tracert' && !!st.tr },
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Ajoute la route statique sur la passerelle.', solution: (v) => `${settings('Routing')} Static Routes › Create Entry : 192.168.${v.rN}.0/24 → ${v.net}.250.`, hints: [settings('Routing'), (v) => `Destination 192.168.${v.rN}.0/24 · Next Hop ${v.net}.250.`], done: (e, v, st) => e.type === 'uf-route-save' && !!st.route },
    { type: 'cmd', text: 'Prouve que ça marche (ping, puis tracert).', solution: (v) => `ping 192.168.${v.rN}.10 · tracert 192.168.${v.rN}.10`, hints: ['Retourne dans l’invite de commandes.', 'Le tracert passe maintenant par le routeur VPN.'], done: (e, v, st) => e.type === 'tracert' && e.ok && !!st.ok },
  ],
  quizzes: [{ after: 4, q: () => 'Pourquoi mettre la route sur la passerelle plutôt que sur chaque PC ?', options: () => [
    { t: 'Tous les PC envoient déjà « le reste » à la passerelle : une seule route sert à tout le monde', ok: true, f: 'Oui : une seule règle sur la passerelle, au lieu d’un réglage sur chaque PC.' },
    { t: 'Les PC ne savent pas faire de routes', f: 'Ils savent (route add), mais ce serait à refaire sur chaque PC.' },
    { t: 'C’est obligatoire pour le VPN', f: 'Ce n’est pas une obligation, c’est simplement plus propre et plus simple.' }] }],
  lesson: (v) => ['Un 3ᵉ réseau (autre site) : la passerelle doit connaître le chemin.', `UniFi › Settings › Routing › Static Routes : 192.168.${v.rN}.0/24 → Next Hop ${v.net}.250.`, 'tracert montre le chemin : box → routeur VPN → … → serveur.'],
  flemme: () => 'Autre site injoignable : route statique sur la passerelle (réseau/masque → routeur VPN).',
});

// ========== 6. 👑 Boss : le portail client injoignable ==========
const boss = mission({
  id: 'reseau-z6-boss', island: 'reseau', zone: 6, n: 9, boss: true, minutes: 18,
  title: 'Le portail client est injoignable',
  words: ['redirection', 'port', 'nat'],
  variant: () => ({ ...baseVariant(), pub: pubIp(), web: rint(40, 45) }),
  ticket: (v) => ({ from: 'Le responsable commercial', service: 'Commercial', host: v.host, category: 'Réseau › Accès extérieur',
    subject: 'URGENT : nos clients n’accèdent plus au portail', message: 'Bonjour, depuis le changement de box, nos clients n’arrivent plus sur le portail (https). Ici au bureau, le portail marche très bien. Le prestataire a « recopié les réglages de l’ancienne box ».',
    short: 'Trouver la vraie adresse et le vrai port du serveur web, corriger la redirection, tester depuis Internet.', solved: 'La redirection pointe vers le bon serveur et le bon port : les clients accèdent au portail.' }),
  intro: () => '👑 Le boss de la zone : une redirection mal recopiée. Deux erreurs à trouver. Moins d’aide : à toi.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.fixed ? `443 → .${v.web}:443 ✓` : '443 → ?', a: { name: 'SRV-WEB', l1: st.found ? `${v.net}.${v.web}` : '?', l2: 'portail https', state: 'neutral' }, b: { kind: 'server', name: 'Clients (Internet)', l1: v.pub, l2: st.ok ? 'ouvert ✓' : 'fermé', state: st.ok ? 'ok' : 'bad' } }),
  kid: () => 'La redirection de port existe, mais elle envoie vers une mauvaise adresse et un mauvais port. Depuis l’extérieur, le portail est donc injoignable alors que le serveur marche très bien en interne. Il faut trouver la vraie adresse et le vrai port, corriger la règle, puis tester depuis Internet.',
  compare: () => [
    ['🔎', 'La vraie adresse', 'ping srv-web (ou UniFi › Client Devices).'],
    ['🔢', 'Le vrai port', 'Test-NetConnection srv-web -Port 443, puis -Port 80 : True = ce port est ouvert.'],
    ['🌍', 'La preuve', 'Le testeur de port, depuis Internet.'],
  ],
  paths: () => [PSP, UNIFI_P],
  notes: () => ['Le portail est sur le serveur SRV-WEB.'],
  start: () => 'Mener l’enquête →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v);
    const ip = `${v.net}.${v.web}`;
    world.hosts[ip] = { name: 'SRV-WEB', ttl: 128, ports: [443, 3389] };
    world.records['srv-web.entreprise.local'] = ip;
    const model = { ...ufNet(v, {}, [...someClients(v, 4), { name: 'SRV-WEB', mac: '00-15-5D-21-0A-7E', vendor: 'Microsoft (Hyper-V)', kind: 'pc', port: 22, ip }]), wanIp: v.pub, forwards: [{ name: 'Portail', wanPort: 443, ip: `${v.net}.${v.web === 41 ? 42 : 41}`, port: 80, proto: 'TCP' }] };
    const { net } = buildPC(v, S, { world, model, show: ['cmd', 'ps'], sites: [monipSite(v), checkSite(S, v, model, world)] });
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓', check: 'Le testeur frappe depuis Internet (adresse publique + port).' })) return;
    if (deskCoach(e, v, st, S, {})) return;
    const ip = `${v.net}.${v.web}`;
    if ((e.type === 'ping' && e.ok && e.ip === ip) || (e.type === 'uf-client-open' && e.name === 'SRV-WEB')) st.found = true;
    if (e.type === 'tnc' && e.ip === ip && e.port === 443 && e.ok) st.p443 = true;
    if (e.type === 'uf-fwd-save' && e.ok) {
      const good = e.wanPort === 443 && e.ip === ip && e.port === 443;
      st.fixed = good;
      S.coach(good ? 'Règle corrigée. La preuve : le testeur de port, depuis Internet.' : 'La règle est enregistrée… mais est-elle juste ? Vérifie l’adresse du serveur ET sa porte.');
    }
    if (e.type === 'portcheck' && e.open && e.port === 443) st.ok = true;
    if (e.type === 'portcheck' && !e.open && e.pub && !st.fixed) S.coach('Fermé, comme pour les clients. La règle de redirection est-elle juste ?');
  },
  objectives: [
    { text: 'Trouve la vraie adresse du serveur SRV-WEB.', solution: (v) => `ping srv-web → ${v.net}.${v.web} (ou UniFi › Client Devices).`, hints: ['Un ping par son nom donne son adresse.', 'ping srv-web'], done: (e, v, st) => !!st.found },
    { type: 'cmd', text: 'Vérifie sur quelle porte il répond vraiment.', solution: 'Test-NetConnection srv-web -Port 443 (True) — et -Port 80 (False).', hints: ['PowerShell : Test-NetConnection … -Port …', 'Le portail est en https.'], done: (e, v, st) => !!st.p443 },
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Corrige la redirection.', solution: (v) => `${settings('Policy Table')} Portail : WAN 443 → ${v.net}.${v.web}:443.`, hints: [settings('Policy Table'), 'Deux champs sont faux : Forward IP Address et Forward Port.'], done: (e, v, st) => e.type === 'uf-fwd-save' && !!st.fixed },
    { text: 'Prouve-le depuis Internet.', solution: (v) => `Testeur de port : ${v.pub} · 443 → OUVERT.`, hints: ['Le testeur de port (Edge).', 'Adresse publique : UniFi › Settings › Internet.'], done: (e, v, st) => !!st.ok },
  ],
  quizzes: [{ after: 4, q: () => 'Pourquoi le portail marchait-il au bureau ?', options: () => [
    { t: 'Au bureau, on va directement au serveur, sans passer par la redirection de la box', ok: true, f: 'Oui : la redirection ne sert qu’aux visiteurs venus d’Internet. Toujours tester depuis l’extérieur !' },
    { t: 'Le bureau a un meilleur Internet', f: 'Non : c’est le chemin qui est différent.' },
    { t: 'Les clients ont un mauvais navigateur', f: 'Non : la porte était fermée pour eux.' }] }],
  lesson: (v) => ['Accès extérieur cassé, intérieur OK → regarder la redirection de port.', `Vraie adresse (ping srv-web) et vraie porte (Test-NetConnection -Port 443) → WAN 443 → ${v.net}.${v.web}:443.`, 'Prouver avec un test depuis Internet.'],
  flemme: () => 'Redirection : vérifier Forward IP (ping) et Forward Port (Test-NetConnection), tester de l’extérieur.',
});

export const RESEAU_Z6 = [portsM, routeM, natM, redir, sites, boss];
