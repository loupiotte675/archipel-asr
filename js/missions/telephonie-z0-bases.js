// Île Téléphonie · Zone 0 · Les bases : classique ou VoIP, IPBX et poste, SIP et RTP, trunk / SDA / numéro présenté,
// et le boss « premier jour au standard ». (La mission 1 est telephonie-appel.js.)
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { yealink, wazoPortal } from '../sim/phone.js';
import { telVariant, telPbx, telPC, wazoSite, machines, WAZO, PATH_WAZO, siteObj, siteCoach, deskPhone, exObj, fname } from './telephonie-common.js';
import { de } from './common.js';
import { h, pick, shuffle } from '../ui.js';

const SAM = 'Sam Durand (ton chef d’équipe)';
const sch = (v, st, o = {}) => callSchema({ phones: [{ name: o.name || 'Ton poste', l1: o.l1 || '', state: st.ok ? 'ok' : 'neutral', link: 'ok' }], wazo: { l1: WAZO, l2: o.w2 || '', state: 'ok' }, trunk: 'ok', ext: { name: 'Extérieur', l1: '', state: 'neutral' }, flow: o.flow || null });
const vTel = () => { const t = telVariant(); const me = pick(t.users.filter((u) => u.service !== 'Direction')); return { ...t, me, col: pick(t.users.filter((u) => u.service === me.service && u !== me)) }; };
function phoneSim(v, S, st) {
  const pbx = telPbx(v);
  const phone = deskPhone(v.me);
  pbx.phones.push(phone);
  const tel = yealink({ S, phone, pbx });
  st.phone = phone; st.pbx = pbx;
  return tel;
}

// ========== 2. Classique ou VoIP ? ==========
const voip = mission({
  id: 'telephonie-z0-voip', island: 'telephonie', zone: 0, n: 2, minutes: 9,
  title: 'Classique ou VoIP ?',
  words: ['voip', 'ipbx', 'poe'],
  variant: () => vTel(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'Bureau ' + de(v.me.first), category: 'Formation › Téléphonie', subject: 'C’est quoi, un téléphone IP ?', message: `Avant de toucher à la téléphonie, regarde le téléphone ${de(v.me.first)} : derrière, il y a une prise « Internet » et pas de prise de téléphone classique. Range ensuite les situations : téléphone classique ou VoIP ?`, short: 'Regarder l’arrière du téléphone, puis ranger les situations.', solved: 'Tu sais reconnaître la téléphonie sur IP.' }),
  intro: () => '🧭 La téléphonie « classique » passe par un fil de cuivre dédié. La VoIP (voix sur IP) passe par le réseau informatique, comme un e-mail.',
  schema: (v, st) => sch(v, st, { name: `Poste ${de(v.me.first)}`, l1: v.me.ext }),
  kid: () => 'La VoIP (voix sur IP) transporte la voix sur le réseau informatique, comme les autres données. Avant, chaque téléphone avait son propre fil de cuivre. Un seul câble réseau suffit donc maintenant, mais si le réseau tombe, les téléphones aussi.',
  compare: () => [
    ['📞', 'Téléphonie classique', 'Un fil dédié au téléphone. Prise en T au mur, prise RJ11 sur l’appareil. En cours d’arrêt en France.'],
    ['🌐', 'VoIP', 'La voix est découpée en paquets sur le réseau. Prise RJ45, comme un PC.'],
    ['⚡', 'PoE', 'Le câble réseau apporte aussi le courant. Panne : port du switch sans PoE, téléphone éteint.'],
  ],
  paths: () => [{ goal: 'Voir l’arrière du téléphone', clic: ['« 🔄 Voir l’arrière du téléphone »'], raccourci: ['Menu', 'État (adresse IP = c’est un téléphone IP)'] }],
  notes: () => ['Un téléphone IP a une adresse IP et une adresse MAC, comme un PC.', 'Les deux prises RJ45 : « Internet » vers le switch, « PC » pour brancher l’ordinateur derrière.'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Bureau ${de(v.me.first)} · son téléphone`,
  sim(v, S) {
    const tel = phoneSim(v, S, S.st);
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '✉️ ou 📧 ?', cats: [{ id: 'old', label: '✉️ Téléphonie classique' }, { id: 'ip', label: '📧 VoIP (sur IP)' }], items: [
      { t: 'Une prise téléphone en T au mur', cat: 'old', why: 'La vieille prise France Télécom : c’est le cuivre.' }, { t: 'Le téléphone a une adresse IP', cat: 'ip', why: 'Une adresse IP = il est sur le réseau informatique.' },
      { t: 'Le téléphone est branché sur le switch', cat: 'ip', why: 'Le switch, c’est le réseau informatique.' }, { t: 'L’appli sur le PC qui sonne comme un téléphone (softphone)', cat: 'ip', why: 'Un softphone, c’est de la VoIP sur le PC.' },
      { t: 'Une ligne « RTC » chez l’opérateur, avec un fil de cuivre', cat: 'old', why: 'RTC = le Réseau Téléphonique Commuté, l’ancien réseau (il ferme en France d’ici 2030).' }, { t: 'Un câble RJ45 qui apporte le courant (PoE)', cat: 'ip', why: 'Le PoE, c’est le courant par le câble réseau.' }] }]);
    return h('div', {}, tel.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'ph-back' && e.side === 'back') { st.ok = true; S.coach('Tu vois ? Deux prises réseau (RJ45), « Internet » et « PC ». Pas de prise téléphone : c’est un téléphone IP, alimenté par le câble (PoE).'); }
    if (e.type === 'ph-see' && e.key === 'ip' && !st.ip) { st.ip = st.ok = true; S.coach('Une adresse IP, comme un PC : c’est bien de la VoIP.'); }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Regarde l’arrière du téléphone.' : 'Trouve l’adresse IP du téléphone (Menu › État).'), solution: (v) => (v.route === 'clic' ? '« 🔄 Voir l’arrière du téléphone »' : 'Menu › État › OK'), hints: [(v) => (v.route === 'clic' ? 'Le bouton sous le téléphone.' : 'La touche « Menu » sous l’écran.')], done: (e, v) => (v.route === 'clic' ? e.type === 'ph-back' && e.side === 'back' : e.type === 'ph-see' && e.key === 'ip') },
    exObj('sort', 'Range les situations.', 'Prise en T et RTC = classique ; le reste = VoIP.'),
  ],
  quizzes: [{ after: 2, q: () => 'Un téléphone IP s’éteint quand on débranche son câble réseau. Pourquoi ?', options: () => [{ t: 'Il prend son courant par le câble (PoE)', ok: true, f: 'Oui : le switch lui donne le courant.' }, { t: 'Il est en panne', f: 'Non : c’est normal, il est alimenté par le câble.' }, { t: 'Il a perdu son mot de passe', f: 'Non.' }] }],
  lesson: () => ['VoIP = la voix en paquets sur le réseau informatique.', 'Un téléphone IP a une IP, une MAC, et souvent le PoE.', 'Le réseau cuivre (RTC) disparaît peu à peu.'],
  flemme: () => 'Arrière du téléphone : prises Internet et PC = téléphone IP.',
});

// ========== 3. IPBX, poste, numéro interne ==========
const poste = mission({
  id: 'telephonie-z0-poste', island: 'telephonie', zone: 0, n: 3, minutes: 9,
  title: 'Mon numéro, c’est lequel ?',
  words: ['ipbx', 'poste', 'enregistrement'],
  variant: () => vTel(),
  ticket: (v) => ({ from: `${v.me.first} ${v.me.last}`, service: v.me.service, host: 'Son téléphone', category: 'Téléphonie › Question', subject: 'Mon numéro ?', message: 'Bonjour, je viens d’arriver. Un client me demande mon numéro direct, et le fournisseur de la fibre veut l’adresse IP de mon téléphone. Je les trouve où ?', short: 'Lire sur le téléphone : son numéro interne et son adresse IP.', solved: `${v.me.first} connaît son numéro.` }),
  intro: () => '🧭 L’IPBX (ici Wazo), c’est le standard de l’entreprise. Chaque téléphone y a un numéro court : le POSTE. Le téléphone affiche tout dans son écran « État ».',
  schema: (v, st) => sch(v, st, { name: `Poste ${de(v.me.first)}`, l1: st.ok ? v.me.ext : '?' }),
  kid: () => 'L’IPBX est le central téléphonique de l’entreprise. Il donne à chaque téléphone un numéro court, le poste, utilisable seulement en interne. Pour dépanner, on lit sur l’écran du téléphone son numéro, son adresse IP et son état.',
  compare: () => [
    ['🗄️', 'IPBX', 'Le serveur qui gère les numéros et les appels (ici Wazo).'],
    ['🔢', 'Le poste', 'Le numéro interne, à 3 chiffres ici. Un client ne peut pas le composer directement.'],
    ['✅', 'Enregistré', 'Le téléphone est connecté à l’IPBX. Sinon, il ne peut ni appeler ni recevoir.'],
  ],
  paths: () => [{ goal: 'Lire l’état du téléphone', clic: ['touche « Menu »', 'État', 'OK'], raccourci: ['touche OK (depuis l’écran d’accueil)'] }],
  notes: () => ['Sur un Yealink, appuyer sur OK depuis l’écran d’accueil ouvre directement l’État. Plus rapide que Menu › État !', 'Avec ▼ tu fais défiler les lignes de l’État.'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Bureau ${de(v.me.first)} · son téléphone`,
  sim(v, S) {
    const tel = phoneSim(v, S, S.st);
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '🔎 Ce que dit l’écran', questions: [{ q: 'Son numéro interne (poste) :', a: [v.me.ext], ph: '3 chiffres', why: 'Ligne « Ligne : … » de l’État, ou l’écran d’accueil.', ok: 'Oui.' }, { q: 'L’adresse IP du téléphone :', a: [S.st.phone.ip], ph: '192.168.…', why: 'Ligne « IPv4 » de l’État.', ok: 'Oui.' }] },
      { id: 'q', kind: 'choose', title: '🏨 Le standard', questions: [{ q: `Pour appeler ${v.col.first} (même service), ${v.me.first} tape…`, options: [{ t: `Son poste, ${v.col.ext}`, ok: true, f: 'Oui : en interne, le numéro court suffit.' }, { t: 'Son numéro de portable', f: 'Non : en interne, on utilise le poste.' }, { t: 'Le numéro de l’accueil', f: 'Non.' }] }] }]);
    return h('div', {}, tel.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'ph-okstatus' && v.route === 'clic') S.coach('Bravo, c’est le raccourci ! Aujourd’hui, on passe par le chemin complet : ✕, puis Menu › État.');
    if (e.type === 'ph-menu' && v.route === 'raccourci') S.coach('Ça marche aussi. Mais aujourd’hui on prend le raccourci : ✕, puis simplement OK depuis l’écran d’accueil.');
    if (e.type === 'ph-menu') st.lastWay = 'menu';
    if (e.type === 'ph-okstatus') st.lastWay = 'ok';
    if (e.type === 'ph-see' && e.key === 'ip') st.ok = true;
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre l’État du téléphone par le menu.' : 'Ouvre l’État du téléphone par le raccourci (OK).'), solution: (v) => (v.route === 'clic' ? 'Menu › État › OK' : 'OK depuis l’écran d’accueil'), hints: [(v) => (v.route === 'clic' ? 'La touche « Menu » sous l’écran.' : 'La grosse touche OK au milieu des flèches.')], done: (e, v, st) => e.type === 'ph-see' && st.lastWay === (v.route === 'clic' ? 'menu' : 'ok') },
    exObj('ask', 'Note le poste et l’adresse IP.', (v) => `${v.me.ext} · l’IPv4 de l’écran`),
    exObj('q', 'Réponds à la question.', 'Le poste du collègue.'),
  ],
  quizzes: [{ after: 3, q: () => 'Un client à l’extérieur peut-il appeler le « 104 » ?', options: () => [{ t: 'Non : le poste ne marche qu’à l’intérieur', ok: true, f: 'Oui : de l’extérieur, il faut un numéro public (SDA).' }, { t: 'Oui', f: 'Non : 104 n’est connu que du standard de l’entreprise.' }] }],
  lesson: () => ['IPBX = le standard (Wazo, 3CX).', 'Poste = numéro court interne.', 'État du Yealink : Menu › État, ou OK.'],
  flemme: () => 'OK sur le téléphone = État (poste, IP, MAC).',
});

// ========== 4. SIP et RTP ==========
const sip = mission({
  id: 'telephonie-z0-sip', island: 'telephonie', zone: 0, n: 4, minutes: 10,
  title: 'La sonnette et la conversation',
  words: ['sip', 'rtp', 'enregistrement'],
  variant: () => vTel(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'Bureau ' + de(v.me.first), category: 'Formation › SIP', subject: 'Ce qui se passe pendant un appel', message: `Passe un appel de test du poste ${de(v.me.first)} vers ${v.col.first} (${v.col.ext}). Ensuite, remets dans l’ordre les messages SIP échangés, et dis ce qui est SIP et ce qui est RTP.`, short: 'Un appel de test, puis l’ordre des étapes d’un appel.', solved: 'Tu connais les étapes d’un appel SIP.' }),
  intro: () => '🧭 Deux « langues » dans un appel : SIP pour organiser (sonner, décrocher, raccrocher), RTP pour transporter la voix.',
  schema: (v, st) => sch(v, st, { name: `Poste ${de(v.me.first)}`, l1: v.me.ext, flow: st.ok ? 'internal' : null }),
  kid: () => 'Un appel VoIP utilise deux protocoles. SIP organise l’appel : faire sonner, décrocher, raccrocher. RTP transporte la voix pendant la conversation. Si ça sonne mais qu’on n’entend rien, SIP marche et c’est RTP qui est bloqué.',
  compare: () => [
    ['🔔', 'SIP', 'Prépare et termine l’appel, en général sur le port 5060. Panne : pas de sonnerie, « Pas de service ».'],
    ['🗣️', 'RTP', 'Transporte la voix en petits paquets. Panne : pas de son, ou d’un seul côté.'],
    ['📝', 'REGISTER', 'Le message SIP par lequel le téléphone s’enregistre sur le serveur.'],
  ],
  paths: () => [{ goal: 'Passer un appel de test', clic: ['taper le numéro', '« Envoyer »'], raccourci: ['taper le numéro', 'touche OK'] }],
  notes: () => ['Les messages SIP ont des codes comme sur le web : 100 Trying (j’essaie), 180 Ringing (ça sonne), 200 OK (décroché), 404 (inconnu), 486 (occupé).'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Bureau ${de(v.me.first)} · son téléphone`,
  sim(v, S) {
    const tel = phoneSim(v, S, S.st);
    const ex = exercises(S, [
      { id: 'order', kind: 'order', title: '🔢 Dans l’ordre', items: ['REGISTER (le téléphone s’annonce au standard)', 'INVITE (je veux appeler le 1xx)', '180 Ringing (ça sonne)', '200 OK (on a décroché)', 'RTP (la voix passe)', 'BYE (on raccroche)'], labels: { top: 'Le début', bottom: 'La fin' } },
      { id: 'sort', kind: 'sort', title: '🔔 ou 🗣️ ?', cats: [{ id: 'sip', label: '🔔 SIP (organiser)' }, { id: 'rtp', label: '🗣️ RTP (la voix)' }], items: [
        { t: 'INVITE', cat: 'sip', why: 'C’est la demande d’appel.' }, { t: '486 Occupé', cat: 'sip', why: 'Une réponse SIP.' }, { t: 'BYE', cat: 'sip', why: 'Raccrocher, c’est de l’organisation.' },
        { t: 'Les paquets de voix', cat: 'rtp', why: 'La voix, c’est RTP.' }, { t: 'Le son haché quand le réseau est saturé', cat: 'rtp', why: 'Des paquets de voix perdus.' }] }]);
    return h('div', {}, tel.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'ph-call') { if (e.res.ok && e.res.kind === 'internal') { st.ok = true; S.coach(`Ça sonne chez ${v.col.first} ✓ Pendant ces 2 secondes : INVITE, 100 Trying, 180 Ringing… Puis 200 OK quand on décroche, et la voix passe en RTP.`); } else S.coach(`Compose le ${v.col.ext}.`); }
  },
  objectives: [
    { text: (v) => `Appelle ${v.col.first} (${v.col.ext}) depuis le téléphone.`, solution: (v) => `${v.col.ext} › Envoyer`, hints: ['Tape le numéro sur le clavier du téléphone.', '« Envoyer » (ou OK).'], done: (e) => e.type === 'ph-call' && e.res.ok && e.res.kind === 'internal' },
    exObj('order', 'Remets les étapes dans l’ordre.', 'REGISTER, INVITE, 180, 200 OK, RTP, BYE'),
    exObj('sort', 'Range : SIP ou RTP ?', 'INVITE, 486, BYE = SIP ; voix = RTP.'),
  ],
  quizzes: [{ after: 3, q: () => 'Le téléphone sonne, mais on n’entend personne en décrochant. Quelle partie ne marche pas ?', options: () => [{ t: 'RTP (la voix)', ok: true, f: 'Oui : SIP a marché (ça a sonné), c’est la voix qui ne passe pas. On le verra en zone 7.' }, { t: 'SIP', f: 'Non : si ça sonne, SIP a fait son travail.' }, { t: 'L’enregistrement', f: 'Non : sans enregistrement, ça ne sonnerait même pas.' }] }],
  lesson: () => ['SIP organise l’appel (port 5060).', 'RTP transporte la voix.', 'REGISTER, INVITE, 180, 200 OK, BYE.'],
  flemme: () => 'SIP = organiser l’appel ; RTP = transporter la voix.',
});

// ========== 5. Trunk, SDA, numéro présenté ==========
const sda = mission({
  id: 'telephonie-z0-trunk', island: 'telephonie', zone: 0, n: 5, minutes: 11,
  title: 'La grosse ligne et les numéros directs',
  words: ['trunk', 'sda', 'numpresente'],
  variant: () => vTel(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'PC-TECH-01', category: 'Formation › Trunk', subject: 'Visite de Wazo', message: 'Ouvre le portail Wazo. Va voir la ligne opérateur (le trunk) : est-elle en service ? Puis les appels entrants : où arrive le numéro principal ? Et quel numéro voient les clients quand on les appelle ?', short: 'Lire le trunk, les SDA et le numéro présenté dans Wazo.', solved: 'Tu sais où sont les numéros de l’entreprise.' }),
  intro: () => '🧭 Le TRUNK relie Wazo à l’opérateur. L’opérateur donne des numéros publics (SDA). Le NUMÉRO PRÉSENTÉ, c’est celui qui s’affiche chez la personne appelée.',
  schema: (v, st) => callSchema({ phones: [{ name: 'Postes', l1: '', state: 'neutral', link: 'ok' }], wazo: { l1: WAZO, l2: '', state: 'ok' }, trunk: 'ok', ext: { name: 'Client', l1: v.dids[0], state: st.ok ? 'ok' : 'neutral' }, flow: 'incoming' }),
  kid: () => 'Le trunk SIP relie Wazo à l’opérateur et transporte plusieurs appels en même temps. Les SDA sont les numéros publics loués chez lui. Le numéro présenté est celui que voit la personne appelée. Si le trunk est coupé, plus aucun appel n’entre ni ne sort.',
  compare: () => [
    ['☁️', 'Trunk', 'La liaison avec l’opérateur. Son état se lit dans Wazo › Interconnexions.'],
    ['📲', 'SDA', 'Un numéro public à 10 chiffres, dirigé vers une personne, un groupe ou un menu.'],
    ['👁️', 'Numéro présenté', 'Le numéro affiché chez la personne appelée.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Lire les numéros', clic: ['Interconnexions', 'Appels entrants'], raccourci: ['même chose, dans le portail'] }],
  notes: () => ['SDA = Sélection Directe à l’Arrivée.', 'Le numéro présenté est réglé dans la ligne opérateur (ou par utilisateur).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const pbx = telPbx(v);
    const acc = v.users.filter((u) => u.service === 'Accueil');
    pbx.groups.push({ name: 'Accueil', ext: '600', strategy: 'Sonner tous en même temps', ring: 20, members: acc.map((u) => u.id), fallback: '' });
    v.direct = pick(v.users.filter((u) => u.service === 'Direction'));
    pbx.incalls.push({ did: v.dids[0], dest: 'group:600' }, { did: v.dids[2], dest: `user:${v.direct.id}` });
    pbx.trunk.callerid = v.dids[0];
    const wz = wazoPortal({ S, pbx });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)] });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '📮 Les numéros', questions: [
      { q: 'L’état de la ligne opérateur (un mot) :', a: ['enregistre', 'enregistré', 'en service'], ph: 'Enregistré ?', why: 'Interconnexions › colonne État.', ok: 'Oui : la ligne marche.' },
      { q: `Le numéro direct (SDA) de ${fname(v.direct)} :`, a: [v.dids[2], v.dids[2].replace(/\s/g, '')], ph: '01 …', why: 'Appels entrants : quelle SDA va vers cette personne ?', ok: 'Oui.' },
      { q: 'Le numéro que voient les clients quand on les appelle :', a: [v.dids[0], v.dids[0].replace(/\s/g, '')], ph: '01 …', why: 'Interconnexions › en bas : « Numéro présenté ».', ok: 'Oui : le numéro principal.' }] }]);
    return h('div', {}, pc.el, ex.el);
  },
  react(e, v, st, S) {
    if (siteCoach(e, v, st, S, 'wazo', 'Wazo', 'Voici Wazo. Va voir « Interconnexions », puis « Appels entrants ».')) return;
    if (e.type === 'wz-page' && (e.page === 'trunks' || e.page === 'incalls')) { (st.seen ||= {})[e.page] = true; st.ok = st.seen.trunks && st.seen.incalls; }
  },
  objectives: [siteObj('wazo', 'Wazo', `https://${WAZO}`),
    { text: 'Va voir la ligne opérateur et les appels entrants.', solution: 'Menu de gauche : « Interconnexions », puis « Appels entrants ».', hints: ['Les deux pages sont dans le menu de gauche de Wazo.'], done: (e, v, st) => e.type === 'wz-page' && !!st.ok },
    exObj('ask', 'Note ce que tu as trouvé.', (v) => `Enregistré · ${v.dids[2]} · ${v.dids[0]}`)],
  quizzes: [{ after: 3, q: () => 'Le trunk tombe en panne. Que se passe-t-il ?', options: () => [{ t: 'Plus d’appels avec l’extérieur, mais les appels internes marchent', ok: true, f: 'Oui : les postes parlent toujours entre eux par Wazo.' }, { t: 'Plus aucun téléphone ne marche', f: 'Non : l’interne passe par Wazo, pas par le trunk.' }] }],
  lesson: () => ['Trunk = la ligne vers l’opérateur.', 'SDA = numéro public direct.', 'Numéro présenté = ce que voit l’appelé.'],
  flemme: () => 'Wazo › Interconnexions + Appels entrants.',
});

// ========== 6. 👑 Boss : premier jour au standard ==========
const DEMANDES = [
  { t: 'Le téléphone de Paul affiche « Pas de service » et son câble est débranché.', a: 'reseau', why: 'Un câble débranché, c’est le réseau.' },
  { t: 'Personne n’arrive à appeler l’extérieur, mais en interne ça marche.', a: 'trunk', why: 'L’interne marche : seul le chemin vers l’opérateur est coupé.' },
  { t: 'Une nouvelle collègue a besoin d’un numéro interne.', a: 'wazo', why: 'Les numéros internes sont créés dans le standard.' },
  { t: 'Le numéro principal doit sonner chez les 3 personnes de l’accueil.', a: 'wazo', why: 'Un groupe d’appel se crée dans le standard.' },
  { t: 'Un téléphone ne s’allume plus depuis qu’il a changé de prise.', a: 'reseau', why: 'Pas de courant : la nouvelle prise ne donne pas de PoE.' },
  { t: 'Léa veut changer la sonnerie et le volume de son téléphone.', a: 'poste', why: 'Sonnerie et volume se règlent sur le téléphone.' },
  { t: 'L’opérateur a changé le mot de passe de la ligne.', a: 'trunk', why: 'Le mot de passe de l’opérateur est dans le trunk.' },
];
const WHERE = { poste: '☎️ le téléphone lui-même', wazo: '🖥️ Wazo (le standard)', trunk: '☁️ le trunk (opérateur)', reseau: '🔌 le réseau (câble, switch, PoE)' };
const boss = mission({
  id: 'telephonie-z0-boss', island: 'telephonie', zone: 0, n: 9, boss: true, minutes: 12,
  title: 'Premier jour au standard',
  words: ['ipbx', 'trunk', 'poste'],
  variant: () => ({ ...vTel(), dem: shuffle(DEMANDES).slice(0, 6) }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'PC-TECH-01', category: 'Téléphonie › Tri', subject: '6 tickets ce matin', message: 'Six demandes de téléphonie ce matin. Avant de foncer : ouvre Wazo pour vérifier que la ligne opérateur va bien, puis dis-moi pour chaque demande OÙ il faut regarder.', short: 'Vérifier le trunk, puis trier les 6 demandes.', solved: 'Tu sais où chercher pour chaque problème de téléphonie.' }),
  intro: () => '👑 Le boss des bases : savoir OÙ regarder. Le téléphone ? Le standard (Wazo) ? L’opérateur (trunk) ? Le réseau ?',
  schema: (v, st) => callSchema({ phones: [{ name: 'Postes', l1: '', state: 'neutral', link: 'ok' }, { name: 'Postes', l1: '', state: 'neutral', link: 'ok' }], wazo: { l1: WAZO, l2: '', state: 'ok' }, trunk: 'ok', ext: { name: 'Extérieur', l1: '', state: 'neutral' }, flow: null }),
  kid: () => 'Selon la demande, on n’agit pas au même endroit. Le volume se règle sur le téléphone, un numéro se change dans Wazo, les appels extérieurs dépendent du trunk, un écran éteint vient du réseau. Bien trier évite de chercher partout.',
  compare: () => [
    ['☎️', 'Le téléphone', 'Ses réglages à lui : sonnerie, volume, écran.'],
    ['🖥️', 'Wazo', 'Les numéros, les groupes, la messagerie.'],
    ['☁️', 'Le trunk', 'Tout ce qui va vers l’extérieur.'],
    ['🔌', 'Le réseau', 'Câble, prise, switch, courant (PoE).'],
  ],
  paths: () => [PATH_WAZO],
  notes: () => ['Le bon réflexe : l’interne marche ? Alors le réseau et Wazo vont bien, regarde le trunk.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const pbx = telPbx(v);
    const wz = wazoPortal({ S, pbx });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)] });
    const opts = (d) => Object.entries(WHERE).map(([k, t]) => ({ t, ok: k === d.a, f: k === d.a ? `Oui : ${d.why}` : `Non. Indice : ${d.why}` }));
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🗂️ Où regarder ?', questions: v.dem.map((d) => ({ q: d.t, options: opts(d) })) }]);
    return h('div', {}, pc.el, ex.el);
  },
  react(e, v, st, S) {
    if (siteCoach(e, v, st, S, 'wazo', 'Wazo', 'Regarde le tableau de bord : la « Interconnexion » est-elle en service ?')) return;
    if (e.type === 'wz-page' && e.page === 'trunks') S.coach('Le trunk est enregistré ✓ Maintenant, trie les demandes sous le PC.');
  },
  objectives: [siteObj('wazo', 'Wazo', `https://${WAZO}`), exObj('q', 'Pour chaque demande : où regarder ?', 'Câble/prise = réseau ; numéro, groupe = Wazo ; extérieur, mot de passe opérateur = trunk ; sonnerie = téléphone.')],
  quizzes: [{ after: 2, q: () => 'Les appels internes marchent, l’extérieur non. Tu regardes d’abord…', options: () => [{ t: 'Le trunk', ok: true, f: 'Oui : tout le reste marche.' }, { t: 'Le câble du téléphone', f: 'Non : l’interne marche, donc le câble aussi.' }] }],
  lesson: () => ['Téléphone, Wazo, trunk, réseau : 4 endroits.', 'L’interne marche → regarde le trunk.', 'Pas de service → réseau ou compte.'],
  flemme: () => 'Interne OK + extérieur KO = trunk.',
});

export const TEL_Z0 = [voip, poste, sip, sda, boss];
