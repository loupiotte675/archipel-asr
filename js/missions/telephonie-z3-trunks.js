// Île Téléphonie · Zone 3 · Les trunks SIP : lire l'état, le mot de passe de l'opérateur, le nom du serveur (nslookup,
// Test-NetConnection 5060), une nouvelle SDA, le numéro présenté, les appels sortants, et le boss « plus aucun appel extérieur ».
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { yealink, wazoPortal, mobile } from '../sim/phone.js';
import { cleanUrl } from '../sim/browser.js';
import { telVariant, telPbx, telPC, wazoSite, machines, siteObj, siteCoach, exObj, fname, deskPhone, WAZO, PATH_WAZO } from './telephonie-common.js';
import { de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const SAM = 'Sam Durand (ton chef d’équipe)';
const OPH = 'sip.operateur.fr';
const OPSITE = 'espace-client.operateur.fr';
const OPIP = '91.121.40.12';
const wzObj = siteObj('wazo', 'Wazo', `https://${WAZO}`);
const opObj = siteObj('op', 'Espace client opérateur', `https://${OPSITE}`);
const PATH_OP = { goal: 'Ouvrir l’espace client de l’opérateur', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori ★ Espace client opérateur'], raccourci: ['⊞ Windows + R', `https://${OPSITE}`, 'OK'] };
const PATH_TRUNK = { goal: 'Modifier le trunk', clic: ['Wazo', 'Interconnexions', 'la ligne', 'ENREGISTRER'], raccourci: ['même chemin'] };
const genPass = () => Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'[rint(0, 53)]).join('');
const TYPOS = ['sip.operateru.fr', 'sip.operater.fr', 'sip-operateur.fr', 'sip.operateur.com', 'sip.opérateur.fr'];

const vT = () => { const t = telVariant(); const me = pick(t.users.filter((u) => u.service !== 'Direction')); return { ...t, me, newPass: genPass(), typo: pick(TYPOS), client: `06 ${rint(10, 99)} ${rint(10, 99)} ${rint(10, 99)} ${rint(10, 99)}` }; };
const tschema = (v, st, bad) => callSchema({ phones: [{ name: v.me ? `Poste ${de(v.me.first)}` : 'Postes', l1: v.me?.ext || '', state: 'ok', link: 'ok' }], wazo: { l1: WAZO, l2: '', state: 'ok' }, trunk: st.ok ? 'ok' : bad ? 'bad' : 'ok', ext: { name: 'Extérieur', l1: '', state: st.ok ? 'ok' : 'neutral' }, flow: st.ok ? 'outgoing' : null });

// L'espace client de l'opérateur : les identifiants SIP du trunk (le mot de passe se dévoile avec 👁).
function opPortal(S, v, pbx) {
  const pw = h('code', {}, '••••••••••');
  let shown = false;
  const el = h('div', { class: 'wz' }, h('div', { class: 'wz-page' },
    h('h2', {}, '☁️ Opérateur SIP · Espace client'), h('p', { class: 'wz-mut' }, 'Client : Entreprise · Offre Trunk SIP Pro (10 appels simultanés)'),
    h('h3', {}, 'Vos identifiants SIP'),
    h('div', { class: 'wz-kv' }, h('span', {}, 'Serveur (registrar)'), h('code', {}, pbx.opHost), h('span', {}, 'Identifiant'), h('code', {}, pbx.trunk.opUser),
      h('span', {}, 'Mot de passe'), h('span', {}, pw, ' ', h('button', { class: 'wz-btn sm', type: 'button', onclick: (e) => { shown = !shown; pw.textContent = shown ? pbx.opSecret : '••••••••••'; e.target.textContent = shown ? '🙈' : '👁'; if (shown) S.emit('op-see', { key: 'secret' }); } }, '👁')),
      h('span', {}, 'Port'), h('code', {}, '5060 (UDP/TCP)')),
    h('h3', {}, 'Vos numéros (SDA)'), h('div', { class: 'wz-list' }, pbx.dids.map((d) => h('div', { class: 'wz-row u3' }, h('span', {}, d), h('span', {}, 'actif'), h('span', {}, '')))),
    h('h3', {}, 'Historique'), h('p', { class: 'wz-mut' }, v.pwChanged ? '08/12 · 🔐 Mot de passe SIP réinitialisé (sécurité : tentatives de connexion suspectes).' : '—')));
  return { id: 'op', title: 'Espace client opérateur', url: `https://${OPSITE}`, el, match: (u) => u === OPSITE };
}
// Le PC, Wazo, l'espace client, et (au choix) le téléphone du bureau ou le portable.
function trunkSim(v, S, { op = false, phone = false, mob = false, setup } = {}) {
  const st = S.st;
  const pbx = telPbx(v);
  pbx.opHost = OPH;
  setup?.(pbx);
  st.pbx = pbx;
  const wz = wazoPortal({ S, pbx });
  const sites = [wazoSite(v, wz.el)];
  if (op) sites.push(opPortal(S, v, pbx));
  const pc = telPC({ S, v, sites, favorites: [{ label: 'Wazo', url: `https://${WAZO}` }, ...(op ? [{ label: 'Espace client opérateur', url: `https://${OPSITE}` }] : [])], world: { hosts: { [OPIP]: { name: OPH, ttl: 52, ports: [5060] } }, records: { [OPH]: OPIP }, nx: TYPOS }, show: ['cmd', 'ps'] });
  const tabs = [{ id: 'pc', label: '💻 Ton PC', el: pc.el }];
  if (phone) { const p = deskPhone(v.me); pbx.phones.push(p); const tel = yealink({ S, phone: p, pbx }); st.tel = tel; tabs.push({ id: 'tel', label: `☎️ Poste ${v.me.ext}`, el: tel.el }); }
  if (mob) tabs.push({ id: 'mob', label: '📱 Ton portable', el: mobile({ S, pbx }).el });
  const m = tabs.length > 1 ? machines(S, tabs, 'pc') : null;
  if (m) S.on?.('machine', () => st.tel?.refresh?.());
  return { pbx, wz, pc, el: m ? m.el : pc.el };
}
const wzCoach = (e, v, st, S, hello) => siteCoach(e, v, st, S, 'wazo', 'Wazo', hello);
const extCall = (who = 'le portable du client') => ({ text: (v) => `Teste : depuis le téléphone ${de(v.me.first)}, appelle ${who} (${v.client}).`, solution: (v) => `☎️ ${v.client.replace(/\s/g, '')} › Envoyer`, hints: ['Onglet du téléphone.', 'Tape le numéro, puis Envoyer.'], done: (e) => e.type === 'ph-call' && e.res.ok && e.res.kind === 'external' });

// ========== 1. Lire l'état du trunk ==========
const etat = mission({
  id: 'telephonie-z3-etat', island: 'telephonie', zone: 3, n: 1, minutes: 9,
  title: 'Que dit la ligne opérateur ?',
  words: ['trunk', 'sip'],
  variant: () => ({ ...vT(), cause: pick(['dns', 'auth']) }),
  ticket: (v) => ({ from: 'Accueil', service: 'Accueil', host: 'Wazo', category: 'Téléphonie › Extérieur', subject: 'Plus d’appels de l’extérieur', message: 'Bonjour, depuis ce matin, aucun client n’arrive à nous joindre, et on ne peut pas appeler dehors. Entre nous, ça marche.', short: 'Lire l’état du trunk dans Wazo et comprendre le message d’erreur.', solved: 'Tu sais lire l’état d’un trunk.' }),
  intro: () => '🧭 Avant de réparer, on LIT. Dans Wazo, la ligne opérateur affiche son état et un message : « serveur introuvable » ou « authentification refusée ». Ce n’est pas la même panne !',
  schema: (v, st) => tschema(v, st, true),
  kid: () => 'L’état du trunk dit pourquoi les appels extérieurs ne passent pas. « Introuvable » : le nom du serveur est faux, ou il ne répond pas. « Authentification refusée » : le serveur répond, mais le mot de passe est mauvais. Lire l’état avant de changer un réglage fait gagner du temps.',
  compare: () => [
    ['🔍', 'Serveur introuvable', 'Le NOM du serveur de l’opérateur est faux, ou il ne répond pas.'],
    ['🔐', 'Authentification refusée (403)', 'Le serveur répond, mais refuse l’identifiant ou le mot de passe.'],
    ['✅', 'Enregistré', 'Tout va bien.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Lire l’état', clic: ['Tableau de bord', 'Interconnexions'], raccourci: ['même chemin'] }],
  notes: () => ['Entre nous ça marche = Wazo et le réseau vont bien. Le problème est entre Wazo et l’opérateur.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const s = trunkSim(v, S, { setup: (pbx) => { if (v.cause === 'dns') pbx.trunk.host = v.typo; else pbx.opSecret = v.newPass; } });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🔎 Le diagnostic', questions: [
      { q: 'Que dit Wazo ?', options: [{ t: 'Serveur introuvable', ok: v.cause === 'dns', f: v.cause === 'dns' ? 'Oui.' : 'Non : relis l’état du trunk.' }, { t: 'Authentification refusée', ok: v.cause === 'auth', f: v.cause === 'auth' ? 'Oui.' : 'Non : relis l’état du trunk.' }, { t: 'Enregistré', f: 'Non : la ligne est en panne.' }] },
      { q: 'Où chercher la solution ?', options: [{ t: v.cause === 'dns' ? 'Le nom du serveur de l’opérateur (DNS)' : 'Le mot de passe donné par l’opérateur', ok: true, f: 'Oui.' }, { t: 'Les câbles des téléphones', f: 'Non : entre nous ça marche.' }, { t: 'Le VLAN voix', f: 'Non : le réseau interne va bien.' }] }] }]);
    return h('div', {}, s.el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Regarde le tableau de bord, puis « Interconnexions ».')) return;
    if (e.type === 'wz-page' && e.page === 'trunks') { st.seen = true; S.coach('Lis l’état et la phrase en dessous : elle dit quelle sorte de panne.'); }
  },
  objectives: [wzObj, { text: 'Ouvre la page des lignes opérateur.', solution: 'Wazo › Interconnexions', hints: ['Menu de gauche.'], done: (e) => e.type === 'wz-page' && e.page === 'trunks' }, exObj('q', 'Fais le diagnostic.', (v) => (v.cause === 'dns' ? 'Serveur introuvable → nom du serveur' : 'Authentification refusée → mot de passe'))],
  quizzes: [{ after: 3, q: () => '« 403 Forbidden », c’est…', options: () => [{ t: 'Le serveur répond, mais refuse', ok: true, f: 'Oui : comme sur le web, 403 = interdit.' }, { t: 'Le serveur n’existe pas', f: 'Non, ça c’est « introuvable ».' }] }],
  lesson: () => ['Lire avant de réparer.', 'Introuvable = nom / réseau ; 403 = identifiants.', 'Entre nous ça marche = regarder le trunk.'],
  flemme: () => 'Wazo › Interconnexions : lire l’état.',
});

// ========== 2. Le mot de passe de l'opérateur ==========
const secret = mission({
  id: 'telephonie-z3-secret', island: 'telephonie', zone: 3, n: 2, minutes: 12,
  title: 'L’opérateur a changé la serrure',
  words: ['trunk', 'enregistrement'],
  variant: () => ({ ...vT(), pwChanged: true }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'Wazo', category: 'Téléphonie › Trunk', subject: 'Trunk : 403 Forbidden', message: 'Le trunk est en « authentification refusée ». L’opérateur nous a envoyé un mail cette nuit : « mot de passe SIP réinitialisé pour raison de sécurité ». Le nouveau est dans notre espace client. Remets la ligne en route, puis fais un appel de test.', short: 'Copier le nouveau mot de passe de l’espace client dans le trunk Wazo.', solved: 'Le trunk est enregistré.' }),
  intro: () => '🧭 Le trunk se connecte à l’opérateur avec un identifiant et un mot de passe, comme toi sur un site web. L’opérateur l’a changé : il faut mettre le nouveau dans Wazo.',
  schema: (v, st) => tschema(v, st, true),
  kid: () => 'L’opérateur peut changer le mot de passe du trunk pour des raisons de sécurité. Wazo continue alors d’envoyer l’ancien, et l’opérateur refuse avec l’erreur 403. On récupère le nouveau dans l’espace client et on le recopie dans Wazo.',
  compare: () => [
    ['🏢', 'L’espace client', 'Le site de l’opérateur : identifiants SIP, numéros, factures.'],
    ['🔑', 'Le mot de passe SIP', 'À recopier SANS faute dans le trunk Wazo.'],
    ['✅', 'Enregistré', 'Wazo s’est connecté : les appels extérieurs reviennent.'],
  ],
  paths: () => [PATH_OP, PATH_WAZO, PATH_TRUNK],
  notes: () => ['Le mot de passe est caché : bouton 👁 pour le voir.', 'Attention aux lettres qui se ressemblent (l, I, 1, O, 0).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) { return trunkSim(v, S, { op: true, phone: true, setup: (pbx) => { pbx.opSecret = v.newPass; } }).el; },
  react(e, v, st, S) {
    if (siteCoach(e, v, st, S, 'op', 'Espace client opérateur', 'Voici l’espace client. Le mot de passe est caché : touche 👁.')) return;
    if (wzCoach(e, v, st, S, 'Interconnexions › la ligne : colle le nouveau mot de passe.')) return;
    if (e.type === 'op-see') S.coach('Note-le (ou copie-le). Puis ouvre Wazo.');
    if (e.type === 'wz-trunk-saved') { if (e.ok) { st.ok = true; S.coach('● Enregistré ✓ Fais un appel de test depuis le téléphone.'); } else S.coach(e.state === 'auth' ? 'Toujours refusé : vérifie le mot de passe, lettre par lettre.' : 'Oups, « serveur introuvable » : tu as changé le nom du serveur ? Il doit rester ' + OPH + '.'); }
  },
  objectives: [opObj, { text: 'Lis le nouveau mot de passe SIP.', solution: 'Espace client › 👁', hints: ['Le bouton 👁 à côté du mot de passe.'], done: (e) => e.type === 'op-see' }, wzObj,
    { type: 'cmd', text: 'Mets le nouveau mot de passe dans le trunk Wazo.', solution: 'Interconnexions › la ligne › Mot de passe › ENREGISTRER', hints: ['Interconnexions, touche la ligne.'], done: (e, v, st) => e.type === 'wz-trunk-saved' && !!st.ok }, extCall()],
  quizzes: [{ after: 4, q: () => 'Pourquoi l’opérateur change-t-il parfois le mot de passe ?', options: () => [{ t: 'Des pirates essayaient de l’utiliser pour appeler à nos frais', ok: true, f: 'Oui : un trunk piraté peut coûter des milliers d’euros (appels vers l’étranger).' }, { t: 'Pour nous embêter', f: 'Non : c’est pour notre sécurité.' }] }],
  lesson: () => ['Trunk = identifiant + mot de passe chez l’opérateur.', 'Espace client › nouveau mot de passe › Wazo.', 'Toujours un appel de test.'],
  flemme: () => 'Espace client › 👁 › Wazo › trunk › mot de passe.',
});

// ========== 3. Le nom du serveur (nslookup, Test-NetConnection) ==========
const dns = mission({
  id: 'telephonie-z3-dns', island: 'telephonie', zone: 3, n: 3, minutes: 13,
  title: 'L’adresse mal écrite',
  words: ['trunk', 'nslookup', 'port'],
  variant: () => vT(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'Wazo', category: 'Téléphonie › Trunk', subject: 'Trunk : serveur introuvable', message: `Un stagiaire a « nettoyé » la configuration du trunk hier soir. Depuis : serveur introuvable. Le bon nom du serveur est écrit dans notre espace client opérateur (favori sur ton PC). Vérifie avec nslookup et Test-NetConnection avant de corriger.`, short: 'Comparer le nom du serveur dans Wazo avec le vrai, le tester, corriger.', solved: 'Le trunk retrouve son serveur.' }),
  intro: () => '🧭 Wazo doit trouver le serveur de l’opérateur par son NOM (DNS). Une lettre de travers et le nom n’existe plus. On vérifie depuis le PC : nslookup (le nom existe ?), puis Test-NetConnection -Port 5060 (le port SIP répond ?).',
  schema: (v, st) => tschema(v, st, true),
  kid: () => 'Wazo joint l’opérateur par un nom de serveur. Le DNS, comme un annuaire, transforme ce nom en adresse IP. Une seule lettre fausse, et le nom n’existe pas. nslookup vérifie le nom, Test-NetConnection vérifie que le port répond.',
  compare: () => [
    ['📖', 'nslookup nom', 'Demande au DNS l’adresse IP d’un nom. « Non-existent domain » = le nom n’existe pas.'],
    ['🔌', 'Test-NetConnection nom -Port 5060', 'Teste le port SIP du serveur, en TCP. TcpTestSucceeded : True = il répond.'],
    ['✏️', 'Corriger', 'Recopier le bon nom dans le trunk.'],
  ],
  paths: () => [{ goal: 'Le nom existe ?', clic: ['⊞ Démarrer', 'Invite de commandes', 'nslookup <le nom lu dans l’espace client>'], raccourci: ['⊞ Windows + R', 'cmd', 'nslookup <le nom lu dans l’espace client>'] }, { goal: 'Le port SIP répond ?', clic: ['⊞ Démarrer', 'Windows PowerShell', 'Test-NetConnection <le nom> -Port 5060'], raccourci: ['⊞ Windows + R', 'powershell', 'tnc <le nom> -Port 5060'] }, PATH_WAZO, PATH_TRUNK],
  notes: () => ['Test-NetConnection est une commande PowerShell (pas cmd). En court : tnc.', 'Le ping dit seulement que la machine existe : c’est la porte 5060 (SIP) qui compte. Beaucoup de serveurs d’opérateur ignorent même le ping.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const s = trunkSim(v, S, { op: true, phone: true, setup: (pbx) => { pbx.trunk.host = v.typo; } });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '📖 Ce que dit le DNS', questions: [{ q: 'L’adresse IP du vrai serveur de l’opérateur :', a: [OPIP], ph: 'x.x.x.x', why: `nslookup ${OPH}`, ok: 'Oui.' }, { q: 'Le nom écrit (avec l’erreur) dans Wazo :', a: [v.typo], ph: 'sip…', why: 'Wazo › Interconnexions, colonne Serveur.', ok: 'Oui : une erreur de frappe.' }] }]);
    return h('div', {}, s.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'nslookup') S.coach(e.ok ? `${e.name} existe : ${e.ip}.` : `« ${e.name} » n’existe pas dans le DNS. C’est sûrement le nom écrit dans Wazo !`);
    if (e.type === 'tnc' && e.port === 5060) { if (e.ok) { st.tnc = true; S.coach('TcpTestSucceeded : True ✓ Le port SIP du bon serveur répond. Va corriger Wazo.'); } else S.coach('Pas de réponse sur 5060 : vérifie le nom tapé.'); }
    if (wzCoach(e, v, st, S, 'Interconnexions : compare le serveur écrit avec celui de l’espace client.')) return;
    if (e.type === 'wz-trunk-saved') { if (e.ok) { st.ok = true; S.coach('● Enregistré ✓ Appel de test depuis le téléphone !'); } else S.coach(e.state === 'dns' ? 'Toujours introuvable : recopie le nom exactement.' : 'Le serveur répond, mais refuse : tu as touché au mot de passe ?'); }
  },
  objectives: [
    { type: 'cmd', text: 'Lis le bon nom dans l’espace client, puis vérifie-le : nslookup (cmd), puis Test-NetConnection sur le port 5060 (PowerShell).', solution: `cmd : nslookup ${OPH} ; PowerShell : Test-NetConnection ${OPH} -Port 5060`, hints: [(v) => (v.route === 'clic' ? '⊞ Démarrer › Système Windows › Invite de commandes, puis Windows PowerShell.' : '⊞ + R › cmd, puis ⊞ + R › powershell.'), 'Test-NetConnection nom -Port 5060'], done: (e, v, st) => e.type === 'tnc' && !!st.tnc },
    exObj('ask', 'Note ce que tu as trouvé.', (v) => `${OPIP} · ${v.typo}`),
    wzObj,
    { type: 'cmd', text: 'Corrige le nom du serveur dans le trunk.', solution: `Interconnexions › la ligne › Serveur : ${OPH} › ENREGISTRER`, hints: ['Interconnexions, la ligne.'], done: (e, v, st) => e.type === 'wz-trunk-saved' && !!st.ok }, extCall()],
  quizzes: [{ after: 5, q: () => 'Le ping vers le serveur de l’opérateur échoue, mais Test-NetConnection -Port 5060 réussit. Le serveur…', options: () => [{ t: 'Marche : il bloque juste le ping', ok: true, f: 'Oui : beaucoup de serveurs ignorent le ping.' }, { t: 'Est en panne', f: 'Non : la porte SIP a répondu.' }] }],
  lesson: () => ['nslookup : le nom existe ?', 'Test-NetConnection nom -Port 5060 : le port SIP répond ?', 'Recopier le nom exactement.'],
  flemme: () => `nslookup + tnc ${OPH} -Port 5060, puis corriger le trunk.`,
});

// ========== 4. Une nouvelle SDA ==========
const sda = mission({
  id: 'telephonie-z3-sda', island: 'telephonie', zone: 3, n: 4, minutes: 10,
  title: 'Un numéro direct, s’il vous plaît',
  words: ['sda', 'trunk'],
  variant() { const t = vT(); const boss = pick(t.users.filter((u) => u.service === 'Commercial')); return { ...t, boss }; },
  ticket: (v) => ({ from: fname(v.boss), service: 'Commercial', host: 'Wazo', category: 'Téléphonie › SDA', subject: 'Un numéro direct', message: `Bonjour, je voudrais que mes clients puissent m’appeler directement, sans passer par l’accueil. L’opérateur dit qu’un de nos numéros n’est pas utilisé. Tu peux me le donner ?`, short: 'Trouver la SDA libre, la diriger vers la personne, tester.', solved: `${v.boss.first} a son numéro direct.` }),
  intro: () => '🧭 L’opérateur nous loue plusieurs numéros (SDA). Dans Wazo, « Appels entrants » dit où va chacun. Un numéro sans ligne là-dedans ne mène nulle part.',
  schema: (v, st) => callSchema({ phones: [{ name: `Poste ${de(v.boss.first)}`, l1: v.boss.ext, state: 'ok', link: 'ok' }], wazo: { l1: WAZO, l2: '', state: 'ok' }, trunk: 'ok', ext: { name: 'Client', l1: v.dids[1], state: st.ok ? 'ok' : 'neutral' }, flow: st.ok ? 'incoming' : null }),
  kid: () => 'L’entreprise loue plusieurs numéros publics chez l’opérateur, les SDA. Chacun doit être dirigé vers quelqu’un dans Wazo. Une SDA sans destination ne sonne nulle part. On en choisit une libre, on l’associe à la personne, et on teste depuis l’extérieur.',
  compare: () => [
    ['📮', 'SDA libre', 'Un numéro loué, mais dirigé vers personne.'],
    ['➡️', 'Appel entrant', 'La règle « ce numéro va vers cette personne ».'],
    ['📱', 'Test', 'Appeler le numéro depuis l’extérieur.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Ajouter l’appel entrant', clic: ['Appels entrants', '＋ CRÉER', 'Numéro', 'Destination', 'ENREGISTRER'], raccourci: ['même chemin'] }],
  notes: () => ['La liste « Numéro public » ne propose que les SDA pas encore utilisées.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const s = trunkSim(v, S, { mob: true, setup: (pbx) => { pbx.groups.push({ name: 'Accueil', ext: '600', strategy: 'Sonner tous en même temps', ring: 20, members: v.users.filter((u) => u.service === 'Accueil').map((u) => u.id), fallback: '' }); pbx.incalls.push({ did: v.dids[0], dest: 'group:600' }, { did: v.dids[2], dest: `user:${pick(v.users.filter((u) => u.service === 'Direction')).id}` }); } });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '📮 La SDA libre', questions: [{ q: 'Le numéro qui n’était utilisé par personne :', a: [v.dids[1], v.dids[1].replace(/\s/g, '')], ph: '01 …', why: 'Appels entrants : quelle SDA manque ? (l’espace client ou ＋ CRÉER les liste)', ok: 'Oui.' }] }]);
    return h('div', {}, s.el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Appels entrants : quels numéros sont déjà utilisés ? Puis ＋ CRÉER.')) return;
    if (e.type === 'wz-incall-saved') { const i = st.pbx.incalls.find((x) => x.did === v.dids[1]); if (i?.dest === `user:${v.boss.id}`) { st.set = true; S.coach(`${v.dids[1]} → ${v.boss.first} ✓ Teste depuis ton portable.`); } else if (i) S.coach('Ce n’est pas la bonne destination.'); }
    if (e.type === 'mob-call' && e.res?.reached === 'user' && e.res.user?.id === v.boss.id) { st.ok = true; S.coach(`Ça sonne chez ${v.boss.first} ✓`); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: (v) => `Dirige la SDA libre vers ${v.boss.first}.`, solution: (v) => `Appels entrants › ＋ CRÉER › ${v.dids[1]} › ${fname(v.boss)} › CRÉER`, hints: ['Appels entrants › ＋ CRÉER.', 'Destination : la personne.'], done: (e, v, st) => e.type === 'wz-incall-saved' && !!st.set },
    { text: 'Teste depuis ton portable (quelqu’un décroche).', solution: (v) => `📱 ${v.dids[1]} › 📞 › Quelqu’un décroche`, hints: ['Onglet 📱.'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok },
    exObj('ask', 'Note la SDA.', (v) => v.dids[1])],
  quizzes: [{ after: 3, q: () => 'Avant, on appelait ce numéro. Que se passait-il ?', options: () => [{ t: 'Wazo ne savait pas où l’envoyer : message d’erreur', ok: true, f: 'Oui : pas d’appel entrant = pas de destination.' }, { t: 'Ça sonnait à l’accueil', f: 'Non : seulement si une règle le dit.' }] }],
  lesson: () => ['SDA = numéro public loué à l’opérateur.', 'Appels entrants : SDA → destination.', 'Tester depuis l’extérieur.'],
  flemme: () => 'Appels entrants › ＋ › SDA libre › personne.',
});

// ========== 5. Le numéro présenté ==========
const presente = mission({
  id: 'telephonie-z3-presente', island: 'telephonie', zone: 3, n: 5, minutes: 10,
  title: 'Les clients rappellent la Direction',
  words: ['numpresente', 'trunk'],
  variant() { const t = vT(); const dir = pick(t.users.filter((u) => u.service === 'Direction')); return { ...t, dir }; },
  ticket: (v) => ({ from: fname(v.dir), service: 'Direction', host: 'Wazo', category: 'Téléphonie › Numéro présenté', subject: 'Tout le monde me rappelle !', message: `Bonjour, quand les commerciaux appellent les clients, les clients voient MON numéro direct, et c’est moi qu’ils rappellent ! Les clients doivent voir le numéro principal de l’entreprise (celui de l’accueil).`, short: 'Mettre le numéro principal comme numéro présenté du trunk, puis tester.', solved: 'Les clients voient le numéro principal.' }),
  intro: () => '🧭 Le NUMÉRO PRÉSENTÉ, c’est le numéro qui s’affiche chez la personne qu’on appelle. Il se règle dans le trunk Wazo (pour tout le monde).',
  schema: (v, st) => tschema(v, st, false),
  kid: () => 'Quand on appelle un client, il voit un numéro : le numéro présenté. S’il rappelle, il tombe sur ce numéro. On met donc celui de l’accueil, pas celui d’une personne. L’opérateur n’accepte que les numéros qui appartiennent à l’entreprise.',
  compare: () => [
    ['👁️', 'Numéro présenté', 'Réglé dans le trunk. C’est ce qui s’affiche chez la personne appelée.'],
    ['🏢', 'Le numéro principal', 'Celui qui arrive à l’accueil (Appels entrants).'],
    ['🧪', 'Test', 'Appeler un portable : « l’autre voit : … ».'],
  ],
  paths: () => [PATH_WAZO, PATH_TRUNK, { goal: 'Tester', clic: ['téléphone', 'numéro du portable', 'Envoyer'], raccourci: ['même chose'] }],
  notes: () => ['Le numéro principal = celui dirigé vers l’accueil dans « Appels entrants ».', 'On ne peut présenter QUE nos propres numéros (loi française).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    return trunkSim(v, S, { phone: true, setup: (pbx) => { pbx.groups.push({ name: 'Accueil', ext: '600', strategy: 'Sonner tous en même temps', ring: 20, members: v.users.filter((u) => u.service === 'Accueil').map((u) => u.id), fallback: '' }); pbx.incalls.push({ did: v.dids[0], dest: 'group:600' }, { did: v.dids[2], dest: `user:${v.dir.id}` }); pbx.trunk.callerid = v.dids[2]; } }).el;
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Regarde d’abord « Appels entrants » : quel numéro arrive à l’accueil ? Puis Interconnexions.')) return;
    if (e.type === 'wz-trunk-saved') { if (e.trunk.callerid === v.dids[0]) { st.set = true; S.coach('Numéro présenté : le principal ✓ Teste avec un appel vers un portable.'); } else S.coach('Ce n’est pas le numéro principal (celui de l’accueil).'); }
    if (e.type === 'ph-call' && e.res.kind === 'external') { if (e.res.cid === v.dids[0]) { st.ok = true; S.coach(`Le client voit ${v.dids[0]} ✓`); } else S.coach(`Le client voit encore ${e.res.cid}.`); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Mets le numéro principal comme numéro présenté.', solution: (v) => `Interconnexions › la ligne › Numéro présenté : ${v.dids[0]} › ENREGISTRER`, hints: ['Appels entrants : la SDA qui va au groupe Accueil.', 'Interconnexions, champ « Numéro présenté ».'], done: (e, v, st) => e.type === 'wz-trunk-saved' && !!st.set },
    { text: (v) => `Teste : depuis le téléphone ${de(v.me.first)}, appelle un portable (${v.client}).`, solution: (v) => `☎️ ${v.client.replace(/\s/g, '')} › Envoyer`, hints: ['Regarde la ligne « l’autre voit ».'], done: (e, v, st) => e.type === 'ph-call' && !!st.ok }],
  quizzes: [{ after: 3, q: () => 'Peut-on présenter le numéro d’une autre entreprise ?', options: () => [{ t: 'Non : seulement nos propres numéros', ok: true, f: 'Oui : c’est la loi (contre les arnaques).' }, { t: 'Oui, n’importe lequel', f: 'Non, c’est interdit.' }] }],
  lesson: () => ['Numéro présenté : réglé dans le trunk.', 'En général : le numéro principal.', 'Tester vers un portable.'],
  flemme: () => 'Trunk › Numéro présenté = numéro de l’accueil.',
});

// ========== 6. Les appels sortants ==========
const sortants = mission({
  id: 'telephonie-z3-sortants', island: 'telephonie', zone: 3, n: 6, minutes: 10,
  title: 'La facture qui pique',
  words: ['trunk'],
  variant: () => vT(),
  ticket: (v) => ({ from: 'Comptabilité', service: 'Comptabilité', host: 'Wazo', category: 'Téléphonie › Appels sortants', subject: 'Facture : 312 € d’appels 0899', message: 'Bonjour, la facture de l’opérateur contient 312 € d’appels vers des numéros 0899 (jeux, voyance…). Personne n’a besoin d’appeler ça au travail. Peut-on les bloquer ? Mais attention : les urgences doivent toujours marcher !', short: 'Bloquer les surtaxés (089…), garder les urgences, tester.', solved: 'Les 089 sont bloqués, les urgences restent ouvertes.' }),
  intro: () => '🧭 Les « appels sortants », ce sont les règles pour appeler dehors : quelle ligne, et ce qui est interdit. On bloque les numéros surtaxés, JAMAIS les urgences.',
  schema: (v, st) => tschema(v, st, false),
  kid: () => 'Certains numéros coûtent cher, comme les 089. On les bloque dans les règles d’appels sortants pour éviter les abus et la fraude. Les numéros d’urgence doivent toujours rester joignables depuis chaque poste.',
  compare: () => [
    ['💸', '089…', 'Numéros surtaxés, facturés à la minute ou à l’appel.'],
    ['🚑', '15, 17, 18, 112', 'Urgences : ne JAMAIS les bloquer. À vérifier après chaque changement de règle.'],
    ['🧪', 'Test', 'Appeler un 089 : « bloqué ».'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Régler', clic: ['Appels sortants', '☑ Bloquer les surtaxés', 'ENREGISTRER'], raccourci: ['même chemin'] }],
  notes: () => ['112 = urgences dans toute l’Europe. 114 = urgences par SMS (personnes sourdes).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const s = trunkSim(v, S, { phone: true });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🚦 Autoriser ou bloquer ?', cats: [{ id: 'ok', label: '✅ Toujours autoriser' }, { id: 'no', label: '⛔ On peut bloquer' }], items: [
      { t: '15 (SAMU)', cat: 'ok', why: 'Urgence médicale.' }, { t: '18 (pompiers)', cat: 'ok', why: 'Urgence.' }, { t: '112 (urgences Europe)', cat: 'ok', why: 'Urgence.' },
      { t: '0899 12 34 56 (voyance)', cat: 'no', why: 'Surtaxé.' }, { t: '0892 … (jeu télé)', cat: 'no', why: 'Surtaxé.' }] }]);
    return h('div', {}, s.el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Va dans « Appels sortants ».')) return;
    if (e.type === 'wz-out-saved') { if (!e.out.emergency) S.coach('⚠️ Tu as bloqué les URGENCES ! Recoche-les tout de suite : c’est obligatoire.'); else if (e.out.blockPremium) { st.set = true; S.coach('Surtaxés bloqués, urgences ouvertes ✓ Teste un 0899 depuis le téléphone.'); } }
    if (e.type === 'ph-call' && e.res.reason === 'premium') { st.ok = true; S.coach('« Bloqué » ✓'); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Bloque les surtaxés, garde les urgences.', solution: 'Appels sortants › ☑ Bloquer les surtaxés (urgences cochées) › ENREGISTRER', hints: ['Page « Appels sortants ».'], done: (e, v, st) => e.type === 'wz-out-saved' && !!st.set && e.out.emergency },
    { text: 'Teste : appelle un 0899 depuis le téléphone.', solution: '☎️ 0899123456 › Envoyer', hints: ['Onglet du téléphone.'], done: (e, v, st) => e.type === 'ph-call' && !!st.ok },
    exObj('sort', 'Range les numéros.', 'Urgences : toujours ; 089 : bloquer.')],
  quizzes: [{ after: 3, q: () => 'Bloquer le 112 sur le standard, c’est…', options: () => [{ t: 'Interdit : les urgences doivent toujours passer', ok: true, f: 'Oui.' }, { t: 'Une bonne idée pour éviter les erreurs', f: 'Non ! Jamais.' }] }],
  lesson: () => ['Appels sortants : les règles vers l’extérieur.', 'Bloquer 089 ; JAMAIS les urgences.', 'Tester.'],
  flemme: () => 'Appels sortants › ☑ surtaxés.',
});

// ========== 7. 👑 Boss : plus aucun appel extérieur ==========
const boss = mission({
  id: 'telephonie-z3-boss', island: 'telephonie', zone: 3, n: 9, boss: true, minutes: 18,
  title: 'Plus aucun appel extérieur',
  words: ['trunk', 'nslookup', 'sda'],
  variant: () => ({ ...vT(), pwChanged: true }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'Wazo', category: 'Téléphonie › Urgent', subject: 'URGENT : coupés du monde', message: 'Plus personne ne peut appeler dehors ni être appelé. Hier, quelqu’un a modifié le trunk. Et l’opérateur a envoyé un mail de sécurité cette nuit. Répare, puis teste dans les DEUX sens : un appel sortant depuis un téléphone, et un appel entrant depuis ton portable.', short: 'Deux pannes : le nom du serveur, et le mot de passe. Puis tester dans les deux sens.', solved: 'L’entreprise est de nouveau joignable.' }),
  intro: () => '👑 Le boss des trunks : plusieurs causes à la fois. Lis l’état, corrige, relis l’état… jusqu’à « Enregistré ».',
  schema: (v, st) => tschema(v, st, true),
  kid: () => 'Deux erreurs se suivent sur le trunk. D’abord le nom du serveur est faux : Wazo ne le trouve pas. Une fois corrigé, le serveur répond, mais refuse le mot de passe. La deuxième erreur était cachée par la première.',
  compare: () => [
    ['🔍', 'Introuvable', 'Le nom du serveur (nslookup).'],
    ['🔐', '403', 'Le mot de passe (espace client).'],
    ['↔️', 'Deux tests', 'Sortant (téléphone) et entrant (portable).'],
  ],
  paths: () => [PATH_WAZO, PATH_OP, PATH_TRUNK],
  notes: () => ['On corrige une chose à la fois, et on relit l’état après chaque essai.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    return trunkSim(v, S, { op: true, phone: true, mob: true, setup: (pbx) => { pbx.trunk.host = v.typo; pbx.opSecret = v.newPass; pbx.groups.push({ name: 'Accueil', ext: '600', strategy: 'Sonner tous en même temps', ring: 20, members: v.users.filter((u) => u.service === 'Accueil').map((u) => u.id), fallback: '' }); pbx.incalls.push({ did: v.dids[0], dest: 'group:600' }); } }).el;
  },
  react(e, v, st, S) {
    if (e.type === 'wz-trunk-saved') { if (e.ok) { st.ok = true; S.coach('● Enregistré ✓ Maintenant, les deux tests.'); } else S.coach(e.state === 'dns' ? 'Encore « introuvable » : le nom du serveur.' : '« Authentification refusée » : le nom est bon, maintenant le mot de passe (espace client).'); }
    if (e.type === 'ph-call' && e.res.ok && e.res.kind === 'external') { st.out = true; S.coach('Sortant ✓' + (st.in ? '' : ' Maintenant, un appel entrant depuis ton portable (le numéro principal).')); }
    if (e.type === 'mob-call' && e.res?.ok && ['group', 'user'].includes(e.res.reached)) { st.in = true; S.coach('Entrant ✓' + (st.out ? '' : ' Maintenant, un appel sortant depuis le téléphone.')); }
  },
  objectives: [
    { type: 'cmd', text: 'Remets le trunk « Enregistré ».', solution: (v) => `Trunk : Serveur ${OPH} + mot de passe de l’espace client`, hints: ['Lis l’état après chaque essai.', 'nslookup pour le nom ; espace client (👁) pour le mot de passe.'], done: (e, v, st) => e.type === 'wz-trunk-saved' && !!st.ok },
    { text: 'Teste un appel sortant (téléphone).', solution: (v) => `☎️ ${v.client.replace(/\s/g, '')}`, hints: ['Onglet du téléphone.'], done: (e, v, st) => e.type === 'ph-call' && !!st.out },
    { text: 'Teste un appel entrant (portable → numéro principal).', solution: (v) => `📱 ${v.dids[0]} › Quelqu’un décroche`, hints: ['Le numéro principal est dans Appels entrants.'], done: (e, v, st) => e.type === 'mob-call' && !!st.in }],
  quizzes: [{ after: 3, q: () => 'Pourquoi tester dans les deux sens ?', options: () => [{ t: 'Sortant et entrant ne suivent pas les mêmes règles (appels entrants, appels sortants)', ok: true, f: 'Oui : l’un peut marcher sans l’autre.' }, { t: 'Pour faire joli', f: 'Non.' }] }],
  lesson: () => ['Une panne peut en cacher une autre.', 'Introuvable → nom ; 403 → mot de passe.', 'Tester sortant ET entrant.'],
  flemme: () => 'Nom du serveur + mot de passe, puis deux tests.',
});

export const TEL_Z3 = [etat, secret, dns, sda, presente, sortants, boss];
