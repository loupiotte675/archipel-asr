// Île Réseau · Zone 5 · DHCP et DNS : DORA et le bail, la plage pleine, nslookup en détail (serveur, MX),
// le cache DNS, le fichier hosts piégé, et le boss du lundi matin (DHCP coupé + mauvais DNS dans UniFi).
import { mission } from '../engine.js';
import { lan } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { buildPC, baseVariant, either, webObj, webCoach, UNIFI_P } from './reseau-z2-mac.js';
import { macFrom, macStyles } from '../sim/oui.js';
import { people, officeWorld, openObj, deskCoach, PATHS, de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const CMDP = PATHS.cmd, PSP = PATHS.ps, NPP = PATHS.notepad;
const SAM = 'Sam Durand (ton chef d’équipe)';
const num = (t) => parseInt(String(t).replace(/[^\d]/g, ''), 10);
const ipIs = (want) => (t) => t.trim().replace(/\s/g, '') === want;
const cmdOpen = openObj('cmd', 'l’invite de commandes', CMDP);
const psOpen = openObj('ps', 'Windows PowerShell', PSP);
const consoleOpen = either(cmdOpen, psOpen);
const INTRA = 'intranet.entreprise.local';
const isIntra = (n) => /^intranet(\.entreprise\.local)?$/i.test(n || '');
const dnsEv = (e) => e.type === 'nslookup' || e.type === 'resolve';

// UniFi avec un réseau « Default » dont le DHCP se règle (plage, bail, DNS).
export function ufNet(v, net = {}, clients = []) {
  const ports = {};
  for (let p = 1; p <= 24; p++) ports[p] = { network: 'Default', poe: true };
  return { site: 'Bureau', gatewayName: 'Cloud Gateway Ultra', networks: [{ name: 'Default', vlan: 1, gw: v.gw, prefix: 24, dhcp: true, dhcpStart: `${v.net}.100`, dhcpStop: `${v.net}.199`, lease: 86400, dns: v.dc, ...net }],
    devices: [{ id: 'gw', name: 'Passerelle', model: 'Cloud Gateway Ultra', ip: v.gw, type: 'gateway' }, { id: 'sw', name: 'Switch Étage 1', model: 'USW Pro 24 PoE', ip: `${v.net}.2`, type: 'switch', ports: 24 }],
    ports, clients: clients.map((c) => ({ sw: 'Switch Étage 1', ...c, mac: macStyles(c.mac).unifi })) };
}
export const someClients = (v, n) => Array.from({ length: n }, (_, i) => ({ name: `PC-${v.code}-${String(i + 1).padStart(2, '0')}`, mac: macFrom('F8BC12'), vendor: 'Dell Inc.', kind: 'pc', port: (i % 22) + 1, ip: `${v.net}.${100 + i}` }));
const settingsHint = 'Settings (la roue ⚙ en bas à gauche) › Networks › « Default ».';

// ========== 1. Le DHCP distribue les adresses ==========
const dora = mission({
  id: 'reseau-z5-dora', island: 'reseau', zone: 5, n: 1, minutes: 13,
  title: 'Le DHCP distribue les adresses',
  words: ['dhcp', 'dora', 'bail'],
  variant: () => baseVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Réseau',
    subject: 'Comment un PC reçoit son adresse', message: `Sur le PC ${de(v.user.first)}, rends l’adresse (release) puis redemande-la (renew) : tu vas voir le DHCP travailler. Ensuite, va voir dans UniFi comment il est réglé : la plage d’adresses et la durée du bail.`,
    short: 'Voir le DHCP en action (release / renew), puis lire ses réglages dans UniFi.', solved: 'Tu sais comment le DHCP donne une adresse, et où il se règle.' }),
  intro: () => '🧭 Le DHCP prête les adresses IP aux PC, pour une durée limitée. On le regarde faire, puis on va voir ses réglages.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'serveur DHCP', a: { name: v.host, l1: st.renew ? v.ip : '…', l2: st.renew ? 'adresse prêtée ✓' : '', state: st.renew ? 'ok' : 'neutral' }, b: { kind: 'server', name: 'UniFi', l1: 'plage', l2: `${v.net}.100 → .199`, state: 'neutral' } }),
  kid: () => 'Le DHCP donne une adresse IP au PC en 4 messages : Découverte (le PC cherche un serveur), Offre, Requête, Accord. On retient D-O-R-A. L’adresse est prêtée pour une durée limitée, le bail. Si le serveur DHCP ne répond pas, le PC finit en 169.254.',
  compare: () => [
    ['📮', 'Le serveur DHCP', 'Ici, la passerelle UniFi. Réglages : Settings › Networks.'],
    ['🔢', 'La plage (DHCP Range)', 'Les adresses que le serveur a le droit de prêter.'],
    ['⏳', 'Le bail (Lease Time)', 'La durée du prêt. Le PC le renouvelle tout seul avant la fin.'],
  ],
  paths: () => [CMDP, UNIFI_P, { goal: 'Voir les réglages', clic: ['Settings', 'Networks', 'Default', 'DHCP Range · Lease Time'], raccourci: 'pareil' }],
  notes: () => ['ipconfig /release : rendre l’adresse · ipconfig /renew : la redemander.', 'UniFi › Settings › Networks › Default : plage (DHCP Range) et bail (Lease Time, en secondes).'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v); world.dhcp.leaseSec = 86400; world.dhcp.lease.ip = `${v.net}.${rint(100, 199)}`;
    const { net } = buildPC(v, S, { world, model: ufNet(v, {}, someClients(v, 6)), show: ['cmd'] });
    const ex = exercises(S, [
      { id: 'dora', kind: 'order', title: '🛎️ Les 4 étapes (DORA)', items: ['Découverte : le PC crie « Y a-t-il un serveur DHCP ? »', 'Offre : le serveur propose une adresse', 'Requête : le PC répond « je la prends »', 'Accord : le serveur confirme, le bail commence'] },
      { id: 'scope', kind: 'ask', title: '⚙️ Les réglages (dans UniFi)', intro: settingsHint, questions: [
        { q: 'Première adresse de la plage DHCP :', a: ipIs(`${v.net}.100`), sol: `${v.net}.100`, ph: '…', why: '« DHCP Range » : le premier champ.', ok: 'Le DHCP commence là.' },
        { q: 'Dernière adresse de la plage :', a: ipIs(`${v.net}.199`), sol: `${v.net}.199`, ph: '…', why: '« DHCP Range » : le second champ.', ok: 'Et s’arrête là.' },
        { q: 'Combien d’adresses dans la plage ?', a: (t) => num(t) === 100, sol: '100', ph: 'un nombre', why: 'De .100 à .199 inclus : 199 − 100 + 1.', ok: '100 adresses à prêter.' },
        { q: 'Durée du bail, en heures ?', a: (t) => num(t) === 24, sol: '24', ph: 'un nombre', why: '« Lease Time » en secondes : 86400 s ÷ 3600 = ? heures.', ok: '24 h : 1 jour.' }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: `Console ouverte ✓ ${settingsHint}` })) return;
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.rel) S.coach('Rends l’adresse : ipconfig /release');
    if (e.type === 'release') { st.rel = true; S.coach('Plus d’adresse IPv4 : le PC a rendu son adresse. Redemande-la : ipconfig /renew'); }
    if (e.type === 'renew' && e.ok) { st.renew = true; S.coach(`Une adresse est revenue ✓ (Découverte, Offre, Requête, Accord en 1 seconde !) Range les 4 étapes sous le PC, puis va voir les réglages dans UniFi (${v.route === 'clic' ? 'Edge › favori' : `⊞ + R › https://${v.gw}`}).`); }
    if (e.type === 'uf-net-open') S.coach('Lis « DHCP Range » et « Lease Time », et réponds sous le PC. Pas besoin de modifier !');
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Rends l’adresse IP, puis redemande-la.', solution: 'ipconfig /release · ipconfig /renew', hints: ['ipconfig avec /release, puis avec /renew.', 'release = rendre · renew = renouveler.'], done: (e, v, st) => e.type === 'renew' && e.ok && !!st.rel },
    { text: 'Range les 4 étapes du DHCP.', solution: 'Découverte · Offre · Requête · Accord (DORA).', hints: ['Qui parle en premier : le PC ou le serveur ?', 'D-O-R-A.'], done: (e) => e.type === 'ex-done' && e.id === 'dora' },
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Lis les réglages du DHCP dans UniFi.', solution: (v) => `${v.net}.100 → ${v.net}.199 · 100 adresses · 86400 s = 24 h.`, hints: [settingsHint, '86400 secondes ÷ 3600 = des heures.'], done: (e) => e.type === 'ex-done' && e.id === 'scope' },
  ],
  quizzes: [{ after: 2, q: () => 'Pendant /renew, à qui le PC envoie-t-il sa première question (Découverte) ?', options: () => [
    { t: 'À tout le monde (diffusion) : il ne connaît pas encore le serveur', ok: true, f: 'Oui : sans adresse, il crie à tout le réseau. Seul le serveur DHCP répond.' },
    { t: 'Au serveur DNS', f: 'Non : le DNS traduit les noms. Le PC appelle tout le monde pour trouver le DHCP.' },
    { t: 'À Internet', f: 'Non : le DHCP est dans le bureau, et le PC n’a pas encore d’adresse pour sortir.' }] }],
  lesson: (v) => ['DHCP = DORA : Découverte, Offre, Requête, Accord.', 'ipconfig /release (rendre) · /renew (redemander).', `UniFi › Settings › Networks › Default : plage ${v.net}.100 → .199, bail 86400 s (24 h).`],
  flemme: () => 'DHCP : D-O-R-A. /release puis /renew. Réglages : UniFi › Settings › Networks.',
});

// ========== 2. Plus de place ! (plage pleine) ==========
const plein = mission({
  id: 'reseau-z5-plein', island: 'reseau', zone: 5, n: 2, minutes: 14,
  title: 'Plus de place !',
  words: ['dhcp', 'apipa', 'bail', 'plan'],
  variant: () => ({ ...baseVariant(), stop: pick([115, 120, 125]), intern: people(2)[1] }),
  ticket: (v) => ({ from: v.intern.full, service: v.service, host: v.host, category: 'Réseau › Pas d’adresse',
    subject: 'Mon nouveau PC n’a pas de réseau', message: 'Bonjour, je suis le nouveau stagiaire. Mon PC est branché (pas de croix rouge), mais rien ne marche. Mes collègues, eux, n’ont aucun souci. Le câble a déjà été changé.',
    short: 'Comprendre pourquoi le DHCP ne donne plus d’adresse, et agrandir la plage.', solved: 'La plage DHCP est agrandie (dans le plan d’adressage) : le PC a reçu son adresse.' }),
  intro: () => '🧭 Câble OK, collègues OK… mais pas d’adresse. Et si la plage DHCP était pleine ?',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.fixed ? 'DHCP : de la place ✓' : 'DHCP : complet ?', a: { name: v.host, l1: st.fixed ? 'adresse reçue ✓' : '169.254…', l2: '', state: st.fixed ? 'ok' : 'bad' }, b: { kind: 'server', name: 'UniFi', l1: `${v.net}.100 → .${st.fixed ? '199' : v.stop}`, l2: '', state: st.fixed ? 'ok' : 'bad' } }),
  kid: () => 'Le serveur DHCP n’a qu’un nombre limité d’adresses à prêter. Quand la plage est pleine, les nouveaux arrivants n’obtiennent rien et se retrouvent en 169.254, alors que les collègues déjà connectés travaillent normalement. On agrandit la plage, ou on raccourcit le bail pour libérer les adresses plus vite.',
  compare: () => [
    ['🏨', 'Plage pleine', 'Toutes les adresses de la plage sont prêtées : le DHCP ne répond plus aux nouveaux.'],
    ['🆘', '169.254.x.x (APIPA)', 'L’adresse de secours que Windows se donne quand aucun DHCP n’a répondu.'],
    ['📐', 'Agrandir, mais dans le plan', 'Le plan d’adressage dit : PC de .100 à .199.'],
  ],
  paths: () => [CMDP, UNIFI_P, { goal: 'Agrandir la plage', clic: ['Settings', 'Networks', 'Default', 'DHCP Range', 'Apply Changes'], raccourci: 'pareil' }],
  notes: (v) => [`Plan d’adressage : les PC de ${v.net}.100 à ${v.net}.199.`, 'UniFi affiche sous la plage : combien d’adresses, combien sont utilisées.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.intern.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v); world.dhcp.full = true; world.dhcp.lease.ip = `${v.net}.${v.stop + 1}`;
    const size = v.stop - 100 + 1, clients = someClients(v, 14);
    const model = ufNet(v, { dhcpStop: `${v.net}.${v.stop}`, extraLeases: size - clients.length }, clients);
    const { net } = buildPC(v, S, { world, model, pc: { host: v.host, user: v.intern.login.split('.')[0], state: 'apipa' } });
    S.st.onNet = (e) => { if (e.ok) world.dhcp.full = !(e.size > e.used); };
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: `Console ouverte ✓ ${settingsHint}` })) return;
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.seen) S.coach('Tape ipconfig.');
    if (e.type === 'ipconfig' && !st.fixed && !st.seen) { st.seen = true; S.coach('169.254 : le PC n’a pas reçu d’adresse. Redemande-la : ipconfig /renew'); }
    if (e.type === 'renew' && !e.ok && !st.fixed) { st.failed = true; S.coach(`Le DHCP ne répond pas… alors que les collègues ont une adresse. Va voir ses réglages dans UniFi (${v.route === 'clic' ? 'Edge › favori' : `⊞ + R › https://${v.gw}`}).`); }
    if (e.type === 'uf-net-open') S.coach('Regarde sous « DHCP Range » : combien d’adresses dans la plage, combien utilisées ?');
    if (e.type === 'uf-net-save') {
      S.st.onNet?.(e);
      if (!e.ok) S.coach('UniFi refuse : lis le message rouge.');
      else if (!e.dhcp) S.coach('Attention : « None » coupe le DHCP pour tout le monde ! Remets « DHCP Server ».');
      else if (num(e.stop.split('.')[3]) > 199 || num(e.start.split('.')[3]) < 100) S.coach(`Ça marche, mais le plan d’adressage dit : PC de ${v.net}.100 à ${v.net}.199. Corrige la plage.`);
      else if (e.size <= e.used) S.coach('La plage est toujours pleine : agrandis-la encore.');
      else { st.fixed = true; S.coach('Il y a de la place ✓ Sur le PC du stagiaire : ipconfig /renew'); }
    }
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Constate : pas d’adresse, et /renew échoue.', solution: 'ipconfig · ipconfig /renew', hints: ['ipconfig montre une adresse en 169.254.', 'ipconfig /renew : le DHCP répond-il ?'], done: (e, v, st) => e.type === 'renew' && !e.ok && !st.fixed },
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Agrandis la plage DHCP, dans le respect du plan.', solution: (v) => `${settingsHint} DHCP Range : ${v.net}.100 → ${v.net}.199 › Apply Changes.`, hints: [settingsHint, (v) => `Plan : PC de .100 à .199. Change la fin de la plage : ${v.net}.199.`], done: (e, v, st) => e.type === 'uf-net-save' && !!st.fixed },
    { type: 'cmd', text: 'Sur le PC : redemande une adresse.', solution: 'ipconfig /renew', hints: ['Retourne dans l’invite de commandes.', 'ipconfig /renew'], done: (e, v, st) => e.type === 'renew' && e.ok && !!st.fixed },
  ],
  quizzes: [{ after: 4, q: () => 'Autre solution si on ne pouvait pas agrandir la plage ?', options: () => [
    { t: 'Raccourcir le bail : les adresses des appareils partis reviennent plus vite', ok: true, f: 'Oui : avec un bail de 8 jours, un visiteur garde son adresse 8 jours. Avec 8 heures, elle se libère le soir.' },
    { t: 'Mettre des adresses fixes à la main sur les PC', f: 'Non : conflits assurés (zone 2).' },
    { t: 'Éteindre des PC de collègues', f: 'Ça ne libère rien tout de suite : le bail court toujours.' }] }],
  lesson: (v) => ['Câble OK + 169.254 + /renew qui échoue + collègues OK → la plage DHCP est sans doute pleine.', `UniFi › Settings › Networks › Default : DHCP Range ${v.net}.100 → .199 (dans le plan).`, 'Autre levier : un bail plus court.'],
  flemme: () => 'Plage DHCP pleine : UniFi › Networks › Default › agrandir la plage (dans le plan) › /renew.',
});

// ========== 4. nslookup en détail ==========
const DOMS = ['atelier-horizon.fr', 'batiplus-conseil.fr', 'groupe-atlas-services.fr'];
const nsl = mission({
  id: 'reseau-z5-nslookup', island: 'reseau', zone: 5, n: 4, minutes: 13,
  title: 'nslookup en détail',
  words: ['nslookup', 'dns', 'mx'],
  variant: () => ({ ...baseVariant(), dom: pick(DOMS), intra: '' }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › DNS',
    subject: 'Interroger le DNS comme un pro', message: `Trois questions à poser au DNS depuis le PC ${de(v.user.first)} : 1) l’adresse de l’intranet ; 2) la même question, mais à Google (8.8.8.8) : il saura ? 3) quel serveur reçoit nos e-mails (le « MX » de ${v.dom}) ?`,
    short: 'Interroger notre DNS, puis un autre serveur DNS, puis lire un enregistrement MX.', solved: 'Tu sais choisir le serveur DNS interrogé et lire un MX.' }),
  intro: () => '🧭 nslookup (ou Resolve-DnsName dans PowerShell) pose une question au DNS. On peut choisir QUEL serveur on interroge, et QUEL type de réponse on veut.',
  schema: (v) => lan({ gw: v.gw, routerSub: 'la box', a: { name: v.host, l1: v.ip, l2: '', state: 'neutral' }, b: { kind: 'server', name: 'SRV-DC01', l1: v.dc, l2: 'DNS interne', state: 'neutral' } }),
  kid: () => 'nslookup interroge un serveur DNS et affiche sa réponse. On peut choisir quel serveur interroger, ce qui permet de comparer le DNS de l’entreprise et un DNS public. Le DNS ne donne pas que des adresses : il dit aussi quel serveur reçoit les mails d’un domaine (l’enregistrement MX).',
  compare: () => [
    ['📒', 'Notre DNS', 'Connaît les noms internes (…entreprise.local) et sait chercher sur Internet.'],
    ['🌍', 'Un DNS public (8.8.8.8)', 'Connaît Internet, PAS nos noms internes.'],
    ['📮', 'MX', 'L’enregistrement qui dit où livrer les e-mails d’un domaine (Microsoft 365 : …mail.protection.outlook.com).'],
  ],
  paths: (v) => [v.route === 'clic' ? CMDP : PSP, v.route === 'clic'
    ? { goal: 'Interroger', clic: ['nslookup intranet', 'nslookup intranet.entreprise.local 8.8.8.8', `nslookup -type=mx ${v.dom}`], raccourci: '' }
    : { goal: 'Interroger', raccourci: ['Resolve-DnsName intranet.entreprise.local', 'Resolve-DnsName intranet.entreprise.local -Server 8.8.8.8', `Resolve-DnsName ${v.dom} -Type MX`], clic: '' }],
  notes: () => ['nslookup nom serveur : interroger un serveur précis. -type=mx : demander le MX.', 'PowerShell : Resolve-DnsName nom -Server x -Type MX.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld({ ...v, intranet: `${v.net}.${rint(11, 19)}` });
    world.records[INTRA] = world.records[INTRA] || v.dc;
    v.intra = world.records[INTRA];
    world.mx = { [v.dom]: `${v.dom.replace(/\./g, '-')}.mail.protection.outlook.com` };
    const { net } = buildPC(v, S, { world, show: ['cmd', 'ps'] });
    const ex = exercises(S, [
      { id: 'a1', kind: 'ask', title: '📒 Question 1', questions: [{ q: 'L’adresse de l’intranet (réponse de notre DNS) :', a: (t) => t.trim() === v.intra, sol: v.intra, ph: '…', why: 'La dernière ligne « Address » (ou IPAddress) de la réponse.', ok: 'Notre DNS connaît l’intranet.' }] },
      { id: 'a2', kind: 'choose', title: '🌍 Question 2', questions: [{ q: 'Pourquoi 8.8.8.8 ne trouve pas l’intranet ?', options: shuffle([
        { t: 'C’est un nom interne : seul le DNS de l’entreprise le connaît', ok: true, f: 'Oui : c’est pour ça que les PC du bureau doivent utiliser NOTRE DNS (zone 5, mission 3 !).' },
        { t: 'Google est en panne', f: 'Non : il répond (« Non-existent domain »), il ne connaît juste pas ce nom.' },
        { t: 'Il faut attendre un peu', f: 'Non : il ne le connaîtra jamais, c’est un nom interne.' }]) }] },
      { id: 'a3', kind: 'ask', title: '📮 Question 3', questions: [{ q: `Le serveur qui reçoit les e-mails de ${v.dom} (MX) :`, a: (t) => /mail\.protection\.outlook\.com/i.test(t), sol: world.mx[v.dom], ph: '…', why: 'Ligne « mail exchanger = … » (nslookup) ou colonne « NameExchange » (PowerShell).', ok: 'Microsoft 365 reçoit nos e-mails.' }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, v.route === 'clic' ? { cmd: 'l’invite de commandes' } : { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && (e.id === 'cmd' || e.id === 'ps') && !st.q1) S.coach(v.route === 'clic' ? 'Question 1 : nslookup intranet' : 'Question 1 : Resolve-DnsName intranet.entreprise.local');
    if (!dnsEv(e)) return;
    if (isIntra(e.name) && e.ok && !e.server?.startsWith('8.')) { st.q1 = true; S.coach(v.route === 'clic' ? 'Notre DNS répond ✓ Question 2 : même nom, mais à Google : nslookup intranet.entreprise.local 8.8.8.8' : 'Notre DNS répond ✓ Question 2 : Resolve-DnsName intranet.entreprise.local -Server 8.8.8.8'); }
    if (isIntra(e.name) && !e.ok && e.server === '8.8.8.8') { st.q2 = true; S.coach(v.route === 'clic' ? `Google ne connaît pas ce nom ! Question 3 : nslookup -type=mx ${v.dom}` : `Google ne connaît pas ce nom ! Question 3 : Resolve-DnsName ${v.dom} -Type MX`); }
    if (e.mx) S.coach('Voilà le MX ✓ Note-le sous le PC.');
  },
  objectives: [
    consoleOpen,
    { type: 'cmd', text: 'Demande l’adresse de l’intranet à notre DNS.', solution: (v) => (v.route === 'clic' ? 'nslookup intranet' : 'Resolve-DnsName intranet.entreprise.local'), hints: [(v) => (v.route === 'clic' ? 'nslookup + le nom.' : 'Resolve-DnsName + le nom complet.'), 'Le nom : intranet (ou intranet.entreprise.local).'], done: (e) => dnsEv(e) && isIntra(e.name) && e.ok },
    { type: 'cmd', text: 'Pose la même question au DNS de Google (8.8.8.8).', solution: (v) => (v.route === 'clic' ? 'nslookup intranet.entreprise.local 8.8.8.8' : 'Resolve-DnsName intranet.entreprise.local -Server 8.8.8.8'), hints: [(v) => (v.route === 'clic' ? 'Ajoute le serveur à la fin de la commande.' : 'Ajoute -Server 8.8.8.8.'), (v) => (v.route === 'clic' ? 'nslookup intranet.entreprise.local 8.8.8.8' : 'Resolve-DnsName intranet.entreprise.local -Server 8.8.8.8')], done: (e) => dnsEv(e) && isIntra(e.name) && e.server === '8.8.8.8' && !e.ok },
    { type: 'cmd', text: (v) => `Demande le MX de ${v.dom}.`, solution: (v) => (v.route === 'clic' ? `nslookup -type=mx ${v.dom}` : `Resolve-DnsName ${v.dom} -Type MX`), hints: [(v) => (v.route === 'clic' ? 'L’option -type=mx, avant le nom.' : 'L’option -Type MX, après le nom.'), (v) => (v.route === 'clic' ? `nslookup -type=mx ${v.dom}` : `Resolve-DnsName ${v.dom} -Type MX`)], done: (e) => dnsEv(e) && !!e.mx },
    { text: 'Réponds aux trois questions.', solution: (v) => `${v.intra} · nom interne inconnu de Google · …mail.protection.outlook.com.`, hints: ['Relis chaque réponse dans la fenêtre.', 'Le MX : « mail exchanger » ou « NameExchange ».'], done: (e) => e.type === 'ex-done' && e.id === 'a3' },
  ],
  quizzes: [{ after: 2, q: () => '« Réponse ne faisant pas autorité », ça veut dire quoi ?', options: () => [
    { t: 'Le serveur répond de mémoire (il a demandé à un autre), il n’est pas le « propriétaire » du nom', ok: true, f: 'Oui : c’est normal pour les noms d’Internet. Pour nos noms internes, notre DNS fait autorité.' },
    { t: 'La réponse est fausse', f: 'Non : elle est juste, mais vient d’un autre serveur.' },
    { t: 'Le serveur est en panne', f: 'Non : il a bien répondu.' }] }],
  lesson: (v) => ['nslookup nom [serveur] · nslookup -type=mx domaine.', 'PowerShell : Resolve-DnsName nom -Server x -Type MX.', `Les noms internes ne sont connus que de NOTRE DNS. Le MX de ${v.dom} pointe vers Microsoft 365.`],
  flemme: () => 'nslookup nom 8.8.8.8 = interroger Google · nslookup -type=mx domaine = le serveur mail.',
});

// ========== 5. Le cache DNS ==========
const cache = mission({
  id: 'reseau-z5-cache', island: 'reseau', zone: 5, n: 5, minutes: 12,
  title: 'Le cache DNS',
  words: ['cachedns', 'dns', 'nslookup'],
  variant: () => { const b = baseVariant(); return { ...b, old: `${b.net}.${rint(11, 14)}`, neu: `${b.net}.${rint(15, 19)}` }; },
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Intranet',
    subject: 'L’intranet ne marche plus sur mon PC', message: 'Bonjour, hier soir l’intranet a été déplacé sur un nouveau serveur. Depuis, chez moi il ne s’ouvre plus. Chez mes collègues qui ont redémarré, ça marche. Moi je ne redémarre jamais 😅',
    short: 'Le PC se souvient de l’ancienne adresse : voir et vider le cache DNS.', solved: 'Le cache DNS est vidé : le PC va à la nouvelle adresse.' }),
  intro: () => '🧭 Pour aller plus vite, le PC garde en mémoire les noms déjà cherchés : c’est le cache DNS. Quand une adresse change, il peut se souvenir de l’ancienne.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'la box', a: { name: v.host, l1: st.fixed ? `intranet → ${v.neu}` : `intranet → ${v.old} ?`, l2: 'cache', state: st.fixed ? 'ok' : 'bad' }, b: { kind: 'server', name: 'Nouvel intranet', l1: v.neu, l2: '', state: 'ok' } }),
  kid: () => 'Le PC garde en mémoire les réponses DNS déjà reçues : c’est le cache. Il évite de redemander à chaque clic. Mais si un serveur vient de changer d’adresse, le PC continue d’utiliser l’ancienne jusqu’à l’expiration, et l’utilisateur a une erreur que ses collègues n’ont pas.',
  compare: () => [
    ['💾', 'Le cache DNS', 'La liste « nom → adresse » déjà cherchée, gardée en mémoire par Windows.'],
    ['👀', 'Le voir', 'ipconfig /displaydns (ou Get-DnsClientCache dans PowerShell).'],
    ['🧽', 'Le vider', 'ipconfig /flushdns (ou Clear-DnsClientCache). Redémarrer le PC le vide aussi.'],
  ],
  paths: (v) => [v.route === 'clic' ? CMDP : PSP, v.route === 'clic' ? { goal: 'Le cache', clic: ['ipconfig /displaydns', 'ipconfig /flushdns'], raccourci: '' } : { goal: 'Le cache', raccourci: ['Get-DnsClientCache', 'Clear-DnsClientCache'], clic: '' }],
  notes: () => ['ping utilise le cache ; nslookup demande toujours au serveur. S’ils ne disent pas la même adresse : le cache (ou le fichier hosts) est en cause.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld({ ...v, intranet: v.neu });
    world.hosts[v.neu] = { name: 'SRV-WEB02', ttl: 128 };
    const { net } = buildPC(v, S, { world, show: ['cmd', 'ps'], pc: { dnsCache: { [INTRA]: v.old } } });
    const ex = exercises(S, [{ id: 'why', kind: 'choose', title: '🧠 Pourquoi ?', questions: [{ q: 'ping va vers l’ancienne adresse, nslookup donne la nouvelle. Pourquoi ?', options: shuffle([
      { t: 'ping utilise le cache du PC ; nslookup demande directement au serveur DNS', ok: true, f: 'Exactement : le serveur DNS est à jour, c’est la mémoire du PC qui est vieille.' },
      { t: 'Le serveur DNS se trompe', f: 'Non : nslookup interroge le serveur, et il donne la bonne (nouvelle) adresse.' },
      { t: 'Le câble est abîmé', f: 'Non : le PC sort très bien, il va juste à la mauvaise adresse.' }]) }] }]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    const ps = v.route !== 'clic';
    if (deskCoach(e, v, st, S, ps ? { ps: 'Windows PowerShell' } : { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && (e.id === 'cmd' || e.id === 'ps') && !st.p1) S.coach('Teste : ping intranet');
    if (e.type === 'ping' && isIntra(e.target) && e.ip === v.old) { st.p1 = true; S.coach(`ping va vers ${v.old}… l’ANCIENNE adresse. Que dit le serveur DNS ? ${ps ? 'Resolve-DnsName intranet.entreprise.local' : 'nslookup intranet'}`); }
    if (dnsEv(e) && isIntra(e.name) && e.ok) { st.ns = true; S.coach(`Le serveur DNS donne ${v.neu} (la nouvelle). Regarde la mémoire du PC : ${ps ? 'Get-DnsClientCache' : 'ipconfig /displaydns'}`); }
    if (e.type === 'displaydns') S.coach(`La voilà : le PC se souvient de ${v.old}. Vide la mémoire : ${ps ? 'Clear-DnsClientCache' : 'ipconfig /flushdns'}`);
    if (e.type === 'flushdns') { st.flushed = true; S.coach('Mémoire vidée ✓ Reteste : ping intranet'); }
    if (e.type === 'ping' && isIntra(e.target) && e.ip === v.neu && e.ok) st.fixed = true;
  },
  objectives: [
    consoleOpen,
    { type: 'cmd', text: 'Teste l’intranet avec ping : quelle adresse ?', solution: 'ping intranet', hints: ['ping + le nom.', 'ping intranet'], done: (e, v) => e.type === 'ping' && isIntra(e.target) && e.ip === v.old },
    { type: 'cmd', text: 'Demande au serveur DNS l’adresse de l’intranet.', solution: (v) => (v.route === 'clic' ? 'nslookup intranet' : 'Resolve-DnsName intranet.entreprise.local'), hints: ['La commande qui interroge le serveur DNS.', (v) => (v.route === 'clic' ? 'nslookup intranet' : 'Resolve-DnsName intranet.entreprise.local')], done: (e) => dnsEv(e) && isIntra(e.name) && e.ok },
    { text: 'Explique la différence.', solution: 'ping utilise le cache ; nslookup demande au serveur.', hints: ['Qui donne la bonne adresse ?', 'D’où vient la mauvaise ?'], done: (e) => e.type === 'ex-done' && e.id === 'why' },
    { type: 'cmd', text: 'Regarde le cache, puis vide-le.', solution: (v) => (v.route === 'clic' ? 'ipconfig /displaydns · ipconfig /flushdns' : 'Get-DnsClientCache · Clear-DnsClientCache'), hints: [(v) => (v.route === 'clic' ? 'ipconfig /displaydns pour voir.' : 'Get-DnsClientCache pour voir.'), (v) => (v.route === 'clic' ? 'ipconfig /flushdns pour vider.' : 'Clear-DnsClientCache pour vider.')], done: (e, v, st) => { if (e.type === 'displaydns') st.disp = true; return e.type === 'flushdns' && !!st.disp; } },
    { type: 'cmd', text: 'Reteste l’intranet.', solution: 'ping intranet', hints: ['Le même ping qu’au début.', 'Il doit aller vers la nouvelle adresse.'], done: (e, v) => e.type === 'ping' && isIntra(e.target) && e.ip === v.neu && e.ok },
  ],
  quizzes: [{ after: 5, q: () => 'Pourquoi les collègues qui ont redémarré n’avaient pas le problème ?', options: () => [
    { t: 'Redémarrer vide aussi le cache DNS', ok: true, f: 'Oui. Mais /flushdns évite de redémarrer : plus rapide pour l’utilisateur.' },
    { t: 'Leur PC est plus récent', f: 'Non : c’est le redémarrage qui a vidé leur mémoire DNS.' },
    { t: 'Ils ont un autre DNS', f: 'Non : même DNS. Leur cache a été vidé au redémarrage.' }] }],
  lesson: (v) => ['ping utilise le cache DNS ; nslookup interroge le serveur.', 'Voir : ipconfig /displaydns (Get-DnsClientCache) · vider : ipconfig /flushdns (Clear-DnsClientCache).', `Ici : le PC gardait ${v.old} ; après le vidage, il va vers ${v.neu}.`],
  flemme: () => 'Ancienne adresse en mémoire : ipconfig /flushdns (ou Clear-DnsClientCache).',
});

// ========== 6. Le fichier hosts piégé ==========
const hostsM = mission({
  id: 'reseau-z5-hosts', island: 'reseau', zone: 5, n: 6, minutes: 15,
  title: 'Le fichier hosts piégé',
  words: ['hosts', 'cachedns', 'dns'],
  variant: () => { const b = baseVariant(); return { ...b, old: `${b.net}.${rint(11, 14)}`, neu: `${b.net}.${rint(15, 19)}` }; },
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Intranet',
    subject: 'Toujours l’ancien intranet !', message: `Bonjour, j’ai redémarré 3 fois, et l’intranet ne marche toujours pas sur mon PC. Il y a quelques mois, un prestataire avait « bricolé quelque chose » sur ce PC pour tester l’intranet…`,
    short: 'Un vieux réglage dans le fichier hosts envoie vers la mauvaise adresse : le trouver et le corriger.', solved: 'La vieille ligne du fichier hosts est retirée : l’intranet marche.' }),
  intro: () => '🧭 Avant de demander au DNS, Windows lit un petit fichier : hosts. Une vieille ligne oubliée dedans passe AVANT tout le reste… et le redémarrage n’y change rien.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'la box', a: { name: v.host, l1: st.fixed ? `intranet → ${v.neu}` : `intranet → ${v.old}`, l2: 'fichier hosts', state: st.fixed ? 'ok' : 'bad' }, b: { kind: 'server', name: 'Intranet', l1: v.neu, l2: '', state: 'ok' } }),
  kid: () => 'Le fichier hosts est une petite liste « adresse nom » enregistrée sur le PC. Windows la lit AVANT d’interroger le DNS. Une vieille ligne oubliée envoie donc ce PC, et lui seul, vers une mauvaise adresse. Certains virus l’utilisent aussi pour détourner un site.',
  compare: () => [
    ['🗒️', 'Le fichier hosts', 'C:\\Windows\\System32\\drivers\\etc\\hosts. Une ligne = « adresse   nom ». Les lignes qui commencent par # sont ignorées.'],
    ['🥇', 'Il passe en premier', 'hosts → cache → serveur DNS. Vider le cache ou redémarrer n’y change rien.'],
    ['🔧', 'La correction', 'Supprimer la ligne (ou mettre # devant), puis enregistrer.'],
  ],
  paths: () => [CMDP, NPP],
  notes: () => ['Ordre de Windows : 1) fichier hosts, 2) cache DNS, 3) serveur DNS.', 'ipconfig /displaydns montre aussi les lignes du fichier hosts.', 'En vrai : le Bloc-notes doit être lancé « en tant qu’administrateur » pour enregistrer ce fichier.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld({ ...v, intranet: v.neu }, { hostsFile: { [INTRA]: v.old } });
    world.hosts[v.neu] = { name: 'SRV-WEB02', ttl: 128 };
    const { net } = buildPC(v, S, { world, show: ['cmd', 'notepad'] });
    return net.el;
  },
  react(e, v, st, S) {
    const r = v.route;
    if (!st.opened?.cmd && deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.p1) S.coach('Teste : ping intranet');
    if (e.type === 'ping' && isIntra(e.target) && e.ip === v.old && !st.fixed) { st.p1 = true; S.coach(st.flushed ? 'Toujours l’ancienne adresse, même cache vidé ! Regarde d’où vient la réponse : ipconfig /displaydns' : `Ancienne adresse (${v.old}). Que dit le serveur DNS ? nslookup intranet`); }
    if (e.type === 'nslookup' && isIntra(e.name) && e.ok && !st.ns) { st.ns = true; S.coach(`Le DNS dit ${v.neu}. Le cache ? Essaie ipconfig /flushdns puis ping intranet.`); }
    if (e.type === 'flushdns') st.flushed = true;
    if (e.type === 'displaydns' && e.entries.some((x) => x.src === 'hosts')) { st.disp = true; S.coach(`« Réponse (fichier hosts) » : la ligne vient du fichier hosts ! Ouvre-le dans le Bloc-notes : ${r === 'clic' ? 'menu Démarrer › Accessoires Windows › Bloc-notes, puis Fichier › Ouvrir…' : '⊞ + R › notepad C:\\Windows\\System32\\drivers\\etc\\hosts'}`); }
    if (e.type === 'app-open' && e.id === 'notepad' && r === 'clic' && e.via !== 'run') S.coach('Fichier › Ouvrir… puis tape le chemin : C:\\Windows\\System32\\drivers\\etc\\hosts');
    if (e.type === 'np-open-fail') S.coach('Fichier introuvable : le chemin est C:\\Windows\\System32\\drivers\\etc\\hosts (avec des \\).');
    if (e.type === 'hosts-open') S.coach(`La dernière ligne : « ${v.old}  ${INTRA} ». Supprime-la (ou mets # devant), puis Fichier › Enregistrer.`);
    if (e.type === 'hosts-save') {
      const ip = e.entries[INTRA];
      if (!ip) { st.fixed = true; S.coach('Enregistré ✓ Reteste : ping intranet'); }
      else if (ip === v.neu) { st.fixed = true; S.coach('Ça marche aussi… mais la bonne pratique est de supprimer la ligne : sinon, au prochain déménagement, même piège ! Reteste : ping intranet'); }
      else S.coach('La ligne est toujours là. Supprime-la, ou mets # au début.');
    }
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Compare ping et nslookup pour l’intranet.', solution: 'ping intranet · nslookup intranet', hints: ['ping utilise hosts + cache ; nslookup demande au serveur.', 'Les deux commandes, l’une après l’autre.'], done: (e, v, st) => !!st.p1 && e.type === 'nslookup' && isIntra(e.name) && e.ok },
    { type: 'cmd', text: 'Vide le cache… et constate que ça ne suffit pas.', solution: 'ipconfig /flushdns · ping intranet', hints: ['ipconfig /flushdns', 'Puis ping intranet : toujours l’ancienne ?'], done: (e, v, st) => e.type === 'ping' && isIntra(e.target) && e.ip === v.old && !!st.flushed },
    { type: 'cmd', text: 'Trouve d’où vient l’ancienne adresse.', solution: 'ipconfig /displaydns : « Réponse (fichier hosts) ».', hints: ['La commande qui affiche le cache (et le fichier hosts).', 'ipconfig /displaydns'], done: (e) => e.type === 'displaydns' && e.entries.some((x) => x.src === 'hosts') },
    { text: (v) => (v.route === 'clic' ? 'Ouvre le fichier hosts en cliquant (Bloc-notes › Fichier › Ouvrir).' : 'Ouvre le fichier hosts avec ⊞ Windows + R.'), solution: (v) => NPP[v.route].join(' › '), hints: [(v) => (v.route === 'clic' ? 'Le Bloc-notes est dans « Accessoires Windows ».' : 'Dans Exécuter : notepad suivi du chemin du fichier.'), 'Le chemin : C:\\Windows\\System32\\drivers\\etc\\hosts'], done: (e, v) => e.type === 'hosts-open' && (v.route === 'clic' ? e.via === 'menu' : e.via === 'run') },
    { text: 'Retire la vieille ligne et enregistre.', solution: (v) => `Supprimer « ${v.old}  ${INTRA} » (ou # devant) › Fichier › Enregistrer.`, hints: ['C’est la dernière ligne du fichier.', 'Supprime-la, puis « Fichier › Enregistrer ».'], done: (e, v, st) => e.type === 'hosts-save' && !!st.fixed },
    { type: 'cmd', text: 'Reteste l’intranet.', solution: 'ping intranet', hints: ['Retourne dans l’invite de commandes.', 'ping intranet'], done: (e, v, st) => e.type === 'ping' && isIntra(e.target) && e.ip === v.neu && e.ok },
  ],
  quizzes: [{ after: 3, q: () => 'Pourquoi redémarrer ne réglait rien, cette fois ?', options: () => [
    { t: 'Le fichier hosts est sur le disque : il reste après un redémarrage', ok: true, f: 'Oui : le cache s’efface au redémarrage, pas le fichier hosts.' },
    { t: 'L’utilisateur n’a pas vraiment redémarré', f: 'Même un vrai redémarrage n’efface pas le fichier hosts.' },
    { t: 'Le DNS est en panne', f: 'Non : nslookup donne la bonne adresse.' }] }],
  lesson: (v) => ['Windows lit d’abord le fichier hosts, puis son cache, puis le serveur DNS.', 'ipconfig /displaydns montre « Réponse (fichier hosts) ».', 'Correction : retirer la ligne de C:\\Windows\\System32\\drivers\\etc\\hosts (Bloc-notes en administrateur).'],
  flemme: () => 'ping ≠ nslookup même après /flushdns → fichier hosts. Retirer la vieille ligne.',
});

// ========== 7. 👑 Boss : lundi matin, personne n'a Internet ==========
const boss = mission({
  id: 'reseau-z5-boss', island: 'reseau', zone: 5, n: 9, boss: true, minutes: 18,
  title: 'Lundi matin, personne n’a Internet',
  words: ['dhcp', 'dns', 'apipa', 'unifi'],
  variant: () => ({ ...baseVariant(), presta: pick(['NetSolutions', 'InfraPlus', 'TechnoServices']) }),
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Panne générale',
    subject: 'URGENT : personne n’a Internet', message: `Bonjour, ce lundi matin personne n’a de réseau : ni Internet, ni l’intranet. Le prestataire ${v.presta} a fait « de la maintenance sur le réseau » ce week-end…`,
    short: 'Retrouver ce que la maintenance a cassé dans UniFi, et tout remettre en marche.', solved: 'DHCP remis en route et DNS corrigé : tout le monde a Internet et l’intranet.' }),
  intro: () => '👑 Le boss de la zone : DHCP et DNS. Deux réglages cassés en même temps. Moins d’aide : à toi de jouer.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.dhcp ? 'DHCP ✓' : 'DHCP ?', a: { name: v.host, l1: st.renew ? v.ip : '169.254…', l2: '', state: st.done ? 'ok' : 'bad' }, b: { kind: 'server', name: 'SRV-DC01', l1: v.dc, l2: st.dns ? 'DNS ✓' : 'DNS ?', state: st.dns ? 'ok' : 'bad' } }),
  kid: () => 'Deux réglages de la passerelle sont faux en même temps. Le DHCP est coupé : les PC n’ont plus d’adresse. Le DNS donné aux PC est mauvais : même avec une adresse, l’intranet reste introuvable. Il faut corriger les deux, puis renouveler l’adresse des PC.',
  compare: () => [
    ['🛎️', 'DHCP Mode', '« DHCP Server » = la passerelle distribue les adresses. « None » = personne.'],
    ['📒', 'DNS Server', 'Le DNS donné aux PC. En entreprise : le contrôleur de domaine, sinon l’intranet ne marche pas.'],
    ['🔁', 'Après', 'Sur chaque PC : ipconfig /renew (ou attendre).'],
  ],
  paths: () => [CMDP, UNIFI_P],
  notes: (v) => [`Le DNS de l’entreprise : le contrôleur de domaine SRV-DC01 (${v.dc}).`],
  start: () => 'Mener l’enquête →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v); world.dhcp.up = false;
    const model = ufNet(v, { dhcp: false, dns: '1.1.1.1' }, someClients(v, 8));
    const { net } = buildPC(v, S, { world, model, pc: { state: 'apipa' } });
    S.st.onNet = (e) => { if (!e.ok) return; world.dhcp.up = e.dhcp; world.dhcp.lease.dns = [e.dns || v.gw]; };
    return net.el;
  },
  react(e, v, st, S) {
    if (webCoach(e, v, st, S, { unifi: 'Console ouverte ✓' })) return;
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'uf-net-save' && e.ok) {
      S.st.onNet?.(e);
      st.dhcp = e.dhcp; st.dns = e.dns === v.dc;
      if (!e.dhcp) S.coach('« DHCP Mode : None » : personne ne distribue les adresses.');
      else if (e.dns !== v.dc) S.coach(e.dns ? `DHCP ✓. Mais le DNS donné aux PC est ${e.dns} : il ne connaît pas nos noms internes.` : 'DHCP ✓. Mais DNS « Auto » = la passerelle : elle ne connaît pas nos noms internes.');
      else S.coach('DHCP ✓ DNS ✓ Sur le PC : ipconfig /renew, puis teste.');
    }
    if (e.type === 'renew' && e.ok) st.renew = true;
    if (e.type === 'ping' && e.dnsFail && isIntra(e.target) && !st.dns) S.coach('Internet revient peut-être… mais pas l’intranet. Quel serveur DNS les PC reçoivent-ils ? (ipconfig /all, ou UniFi)');
    if (e.type === 'ping' && e.ok && isIntra(e.target)) st.intra = true;
    if (e.type === 'ping' && e.ok && e.internet) st.net = true;
    if (st.intra && st.net) st.done = true;
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Constate : quelle adresse a le PC ? Le DHCP répond-il ?', solution: 'ipconfig (169.254…) · ipconfig /renew (échec)', hints: ['ipconfig', 'ipconfig /renew'], done: (e, v, st) => e.type === 'renew' && !e.ok && !st.dhcp },
    webObj('unifi', UNIFI_P, 'la console UniFi'),
    { text: 'Remets le DHCP en marche.', solution: `${settingsHint} DHCP Mode : DHCP Server › Apply Changes.`, hints: [settingsHint, '« DHCP Mode ».'], done: (e) => e.type === 'uf-net-save' && e.ok && e.dhcp },
    { text: 'Donne aux PC le bon serveur DNS.', solution: (v) => `Même page : décocher « DNS Server: Auto », DNS Server : ${v.dc} › Apply Changes.`, hints: ['Quel serveur connaît l’intranet ?', (v) => `Le contrôleur de domaine : ${v.dc}.`], done: (e, v) => e.type === 'uf-net-save' && e.ok && e.dhcp && e.dns === v.dc },
    { type: 'cmd', text: 'Sur le PC : récupère une adresse.', solution: 'ipconfig /renew', hints: ['Retourne dans l’invite de commandes.', 'ipconfig /renew'], done: (e, v, st) => e.type === 'renew' && e.ok && !!st.dns },
    { type: 'cmd', text: 'Prouve que tout marche : l’intranet ET Internet.', solution: 'ping intranet · ping google.fr', hints: ['Deux pings, avec des noms.', 'ping intranet, puis ping google.fr.'], done: (e, v, st) => !!st.done },
  ],
  quizzes: [{ after: 4, q: () => 'Si on avait seulement remis le DHCP, sans corriger le DNS ?', options: () => [
    { t: 'Internet aurait marché, mais pas l’intranet ni les dossiers du domaine', ok: true, f: 'Oui : 1.1.1.1 connaît Internet, mais pas nos noms internes. Les utilisateurs auraient rappelé !' },
    { t: 'Rien n’aurait marché', f: 'Si : Internet aurait marché (1.1.1.1 connaît Internet). Mais pas nos noms internes.' },
    { t: 'Tout aurait marché', f: 'Non : un DNS public ne connaît pas l’intranet.' }] }],
  lesson: (v) => ['169.254 + /renew qui échoue pour tout le monde → regarder le DHCP (UniFi › Networks › DHCP Mode).', `Le DNS donné aux PC doit être le nôtre (${v.dc}) : un DNS public ne connaît pas les noms internes.`, 'Après la correction : ipconfig /renew, puis tester un nom interne ET un nom Internet.'],
  flemme: () => 'Personne n’a de réseau : UniFi › Networks › DHCP Server + DNS = le contrôleur de domaine.',
});

export const RESEAU_Z5 = [dora, plein, nsl, cache, hostsM, boss];
