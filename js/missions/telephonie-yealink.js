// Île Téléphonie · Zone 3 · « Configurer le téléphone à la main » : un téléphone remis à zéro (sans provisioning).
// On lit son adresse IP (Menu › État), on trouve les identifiants SIP de la ligne dans Wazo, on ouvre la page web
// du téléphone (Edge › barre d'adresse, ou ⊞ + R http://IP), on se connecte (admin/admin) et on remplit le compte.
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { yealink, yealinkWeb, wazoPortal } from '../sim/phone.js';
import { cleanUrl } from '../sim/browser.js';
import { telVariant, telPbx, telPC, wazoSite, machines, wazoDeskCoach, openWazoObj, PATH_WAZO, WAZO, newMac } from './telephonie-common.js';
import { h, pick, rint } from '../ui.js';
import { de } from './common.js';

const webOk = (via, route) => (route === 'clic' ? via === 'bar' : via === 'run');

export default mission({
  id: 'telephonie-z3-yealink',
  island: 'telephonie', zone: 4, n: 1, minutes: 10,
  title: 'Configurer le téléphone à la main',
  words: ['sip', 'enregistrement', 'ipbx'],

  variant() {
    const t = telVariant();
    const u = pick(t.users.filter((x) => x.service !== 'Direction'));
    const col = pick(t.users.filter((x) => x.service === u.service && x !== u));
    return { ...t, u, col, phoneIp: `192.168.20.${rint(30, 90)}` };
  },
  ticket: (v) => ({
    from: `${v.u.first} ${v.u.last}`, service: v.u.service, category: 'Téléphonie › Poste à configurer',
    subject: 'Mon téléphone a tout oublié',
    message: [`Bonjour, j’ai appuyé trop longtemps sur un bouton et mon téléphone s’est « remis à zéro ». Il affiche « Pas de service ». Le prestataire dit qu’il faut le reconfigurer à la main, il n’est plus géré automatiquement. Tu peux m’aider ?`, fiche(v)],
    short: 'Remets le compte SIP dans le téléphone, par sa page web.',
    solved: `Le téléphone ${de(v.u.first)} est de nouveau enregistré sur Wazo.`,
  }),
  intro: () => '🧭 Il te faudra : l’adresse du téléphone (sur son écran), ses identifiants SIP (dans Wazo), puis sa page web. Sur ton PC, tu pars du bureau.',
  schema: (v, st) => callSchema({
    phones: [{ name: `Poste ${de(v.u.first)}`, l1: v.u.ext, state: st.reg ? 'ok' : 'bad', link: st.reg ? 'ok' : 'bad' }, { name: `Poste ${de(v.col.first)}`, l1: v.col.ext, state: 'ok', link: 'ok' }],
    wazo: { l1: WAZO, l2: st.reg ? `${v.u.ext} enregistré ✓` : `${v.u.ext} absent`, state: 'ok' },
    trunk: 'ok', ext: { name: 'Extérieur', l1: '', state: 'neutral' }, flow: st.called ? 'internal' : null,
  }),
  kid: () => 'Le téléphone a perdu sa clé. Il faut lui redonner : l’adresse du standard (le serveur), son nom d’utilisateur et son mot de passe. On les tape dans sa page web, comme pour une box.',
  compare: () => [
    ['🔑', 'Les identifiants SIP', 'Le badge d’entrée du téléphone : un identifiant et un mot de passe. Wazo les a créés ; on les recopie dans le téléphone.'],
    ['🏢', 'Le serveur SIP', 'L’adresse du bâtiment où se trouve le standard : ici, le serveur Wazo.'],
    ['✅', 'L’enregistrement', 'Le téléphone badge à l’entrée : si le badge est bon, le standard note « le 2xx est là ». Sinon, « Pas de service ».'],
    ['🌐', 'La page web du téléphone', 'Son tableau de bord : on tape son adresse IP dans le navigateur, comme pour l’imprimante.'],
  ],
  paths: () => [
    { goal: 'Lire l’adresse IP du téléphone', clic: ['touche « Menu »', 'État', 'OK'], raccourci: 'pas de raccourci : on lit son écran' },
    PATH_WAZO,
    { goal: 'Ouvrir la page web du téléphone', clic: ['⊞ Démarrer', 'Microsoft Edge', 'barre d’adresse : http://adresse', 'Entrée'], raccourci: ['⊞ Windows + R', 'taper http://adresse', 'OK'] },
  ],
  notes: (v) => [
    `Dans Wazo : Utilisateurs › ${v.u.first} › onglet Lignes : nom d’utilisateur, mot de passe (👁 pour le voir) et serveur.`,
    'La page web d’un Yealink demande un identifiant : ceux d’usine sont admin / admin (après une remise à zéro, ce sont ceux-là).',
    'Dans la page du téléphone : Account › Register. Le « Register Name » (nom d’enregistrement) ET le « User Name » (identifiant), c’est le même identifiant SIP.',
  ],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Bureau ${de(v.u.first)} · son téléphone, puis ton PC`,
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const pbx = telPbx(v);
    const me = pbx.users.find((x) => x.id === v.u.id);
    me.online = false; me.line.device = null;
    st.me = me;
    const phone = { model: 'T54W', mac: newMac(), sn: v.sn, ip: v.phoneIp, mask: '255.255.255.0', gw: '192.168.20.1', cable: 'internet', provisioned: false, account: { on: false, label: '', display: '', user: '', auth: '', pass: '', server: '', port: '5060' } };
    pbx.phones.push(phone);
    st.pbx = pbx; st.phone = phone;
    const tel = yealink({ S, phone, pbx });
    const yw = yealinkWeb({ S, phone, pbx });
    const wz = wazoPortal({ S, pbx, services: [] });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el), { id: 'yealink', title: `Yealink ${phone.model}`, url: `http://${phone.ip}`, el: yw.el, match: (u) => u === cleanUrl(phone.ip) }] });
    st.refresh = () => { tel.refresh(); wz.refresh(); };
    return machines(S, [{ id: 'tel', label: `☎️ Téléphone ${de(v.u.first)}`, el: tel.el }, { id: 'pc', label: '💻 Ton PC', el: pc.el }], 'tel').el;
  },
  react(e, v, st, S) {
    const r = v.route;
    if (e.type === 'ph-see' && e.key === 'ip' && !st.seenIp) { st.seenIp = true; S.coach('Voilà son adresse IP : il a bien le réseau. Mais « Compte 1 : Échec d’enregistrement » : il ne connaît plus ses identifiants. Passe sur « 💻 Ton PC ».'); }
    if (e.type === 'machine' && e.m === 'pc' && !st.seenIp) S.coach('Avant d’aller sur le PC, note l’adresse IP du téléphone : Menu › État.');
    if (wazoDeskCoach(e, v, st, S)) return;
    if (e.type === 'web-go' && e.ok && e.site === 'wazo' && st.wazoOpen && !st.creds) S.coach(`Va dans Utilisateurs › ${v.u.first} › onglet « Ligne » : tu y trouveras ses identifiants SIP.`);
    if (e.type === 'wz-line-see' && e.user === st.me) S.coach('Note le nom d’utilisateur, le serveur… et le mot de passe : touche 👁 pour le voir.');
    if (e.type === 'wz-secret-see' && e.user === st.me && !st.creds) { st.creds = true; S.coach(`Tu as tout ✓ Maintenant, ouvre la page web du téléphone (${r === 'clic' ? 'Edge › barre d’adresse : http://adresse-du-téléphone' : '⊞ Windows + R › http://adresse-du-téléphone'}).`); }
    if (e.type === 'sh-run-open' && st.wazoOpen && !st.webOpen) S.coach(r === 'clic' ? 'Aujourd’hui, on clique : la page du téléphone s’ouvre depuis la barre d’adresse d’Edge.' : 'Tape http:// suivi de l’adresse IP du téléphone, puis OK.');
    if (e.type === 'web-go' && !e.ok && /^\d/.test(e.url)) S.coach('Rien à cette adresse. Relis l’adresse IP sur l’écran du téléphone (Menu › État).');
    if (e.type === 'web-go' && e.ok && e.site === 'yealink' && !st.webOpen) {
      if (webOk(e.via, r)) { st.webOpen = true; S.coach('Voici la page du téléphone ✓ Connecte-toi avec les identifiants d’usine des Yealink (regarde l’étiquette à l’arrière, ou les notes).'); }
      else S.coach(r === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne en cliquant : barre d’adresse d’Edge.' : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R, puis http://adresse.');
    }
    if (e.type === 'yw-login') S.coach(e.ok ? 'Connecté ✓ Onglet « Account » (compte).' : 'Refusé. Les identifiants d’usine d’un Yealink : admin / admin (c’est aussi écrit sur son étiquette).');
    if (e.type === 'yw-tab' && e.tab === 'account' && !st.reg) S.coach('Line Active : Enabled, Label (ce qui s’affiche : son numéro), Display Name, Register Name + User Name (identifiant SIP), Password, Server Host (Wazo), port 5060.');
    if (e.type === 'yw-save' && e.ok) {
      if (e.reg) { st.reg = true; S.coach(`« Enregistré » ✓ Le téléphone a retrouvé sa ligne. Retourne au téléphone et appelle ${v.col.first} (${v.col.ext}).`); }
      else S.coach(problem(e.acc, st.me));
      st.refresh?.();
    }
    if (e.type === 'ph-call') {
      if (e.res.ok && e.res.kind === 'internal') { st.called = true; S.coach(`Ça sonne chez ${v.col.first} ✓ Le téléphone marche.`); }
      else if (!st.reg) S.coach('Pas encore : il faut d’abord remettre son compte SIP par sa page web.');
    }
    if (e.type === 'machine' && e.m === 'tel') st.refresh?.();
  },
  objectives: [
    {
      text: 'Lis l’adresse IP du téléphone sur son écran.',
      solution: '☎️ « Menu » › État › OK.',
      hints: ['Sous l’écran du téléphone, touche « Menu ».', '« État » › OK : la première ligne, c’est l’adresse IPv4.'],
      done: (e) => e.type === 'ph-see' && e.key === 'ip',
    },
    openWazoObj(),
    {
      text: 'Trouve les identifiants SIP de sa ligne dans Wazo.',
      solution: (v) => `Utilisateurs › ${v.u.first} ${v.u.last} › onglet Lignes › 👁 (mot de passe).`,
      hints: [(v) => `Dans « Utilisateurs », touche ${v.u.first} ${v.u.last}.`, 'Onglet « Ligne » : le mot de passe est caché, touche 👁 pour le voir.'],
      done: (e, v, st) => e.type === 'wz-secret-see' && !!st.creds,
    },
    {
      text: (v) => (v.route === 'clic' ? 'Ouvre la page web du téléphone en cliquant (Edge › barre d’adresse).' : 'Ouvre la page web du téléphone avec ⊞ Windows + R.'),
      solution: (v) => (v.route === 'clic' ? `Edge › barre d’adresse : http://${v.phoneIp} › Entrée.` : `⊞ Windows + R › http://${v.phoneIp} › OK.`),
      hints: [(v) => (v.route === 'clic' ? 'Edge est déjà ouvert (ou dans le menu Démarrer). Touche la barre d’adresse en haut.' : 'Touche « ⊞ Windows » puis « R ».'), 'L’adresse, c’est celle lue sur l’écran du téléphone, avec http:// devant.'],
      done: (e, v) => e.type === 'web-go' && e.ok && e.site === 'yealink' && webOk(e.via, v.route),
    },
    {
      text: 'Connecte-toi à la page du téléphone.',
      solution: 'Username : admin · Password : admin.',
      hints: ['Après une remise à zéro, ce sont les identifiants d’usine.', 'Ils sont écrits sur l’étiquette à l’arrière du téléphone.'],
      done: (e) => e.type === 'yw-login' && e.ok,
    },
    {
      text: 'Account : remplis le compte SIP et confirme (il doit être « Enregistré »).',
      solution: (v) => `Account › Line Active : Enabled · Label ${v.u.ext} · Display Name ${v.u.first} ${v.u.last} · Register Name et User Name = l’identifiant SIP · Password SIP · Server Host ${WAZO} · Port 5060 › Confirm.`,
      hints: ['Recopie ce que tu as lu dans Wazo (onglet Lignes). « Line Active » doit être sur « Enabled ».', `Le Server Host (serveur SIP), c’est le serveur Wazo : ${WAZO}.`],
      done: (e, v, st) => e.type === 'yw-save' && !!st.reg,
    },
    {
      text: (v) => `Teste : appelle ${v.col.first} (${v.col.ext}) depuis ce téléphone.`,
      solution: (v) => `Sur le téléphone : ${v.col.ext} › Envoyer.`,
      hints: ['Retourne sur l’onglet du téléphone.', (v) => `Tape ${v.col.ext} puis « Envoyer ».`],
      done: (e, v, st) => e.type === 'ph-call' && !!st.called,
    },
  ],
  quizzes: [
    {
      after: 2,
      q: () => 'Pourquoi le téléphone affiche « Pas de service » alors qu’il a une adresse IP ?',
      options: () => [
        { t: 'Il a le réseau, mais il ne s’est pas enregistré sur le serveur (il n’a plus ses identifiants)', ok: true, f: 'Oui : le réseau marche (il a une IP), mais le standard ne le connaît pas.' },
        { t: 'Le câble est débranché', f: 'Non : sans câble, il n’aurait pas d’adresse IP.' },
        { t: 'Le serveur Wazo est éteint', f: 'Non : les autres téléphones marchent. C’est ce téléphone-là qui a tout oublié.' },
      ],
    },
    {
      after: 5,
      q: () => 'Si tu te trompes d’une seule lettre dans le mot de passe SIP, que se passe-t-il ?',
      options: () => [
        { t: 'Le serveur refuse : le téléphone reste « Non enregistré »', ok: true, f: 'Exactement. C’est pour ça qu’on recopie lettre par lettre (et qu’on préfère le provisioning quand c’est possible).' },
        { t: 'Ça marche quand même', f: 'Non : c’est comme un mot de passe d’ordinateur, une lettre fausse et c’est refusé.' },
        { t: 'Le téléphone s’éteint', f: 'Non, il affiche juste « Pas de service ».' },
      ],
    },
  ],
  lesson: (v) => [
    'Menu › État sur le téléphone : son adresse IP et l’état du compte.',
    `Wazo › Utilisateurs › ${v.u.first} › Ligne : identifiant, mot de passe (👁), serveur.`,
    'Page web du téléphone : Edge › http://IP, ou ⊞ + R http://IP · admin / admin après une remise à zéro.',
    'Account › Register : identifiant SIP (2 fois), mot de passe, serveur Wazo, port 5060 › « Registered ».',
  ],
  flemme: () => 'Menu › État (IP) › Wazo (identifiants SIP) › http://IP › admin/admin › Account › Confirm › appel de test.',
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 À savoir'),
    [['Poste', `${v.u.first} ${v.u.last} · ${v.u.ext}`], ['Portail Wazo', `https://${WAZO}`], ['Un collègue', `${v.col.first} · ${v.col.ext}`]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'Adresse IP du téléphone'), h('code', {}, '? (son écran)')),
    h('div', { class: 'q' }, h('span', {}, 'Identifiant et mot de passe SIP'), h('code', {}, '? (dans Wazo)')),
    h('div', { class: 'q' }, h('span', {}, 'Accès à sa page web'), h('code', {}, '? (identifiants d’usine)')));
}
// Pourquoi le téléphone n'est pas enregistré (sans donner la réponse).
function problem(a, u) {
  if (!a.on) return 'Le compte est « Disabled » : passe « Line Active » sur « Enabled ».';
  const s = a.server.trim().toLowerCase();
  if (!s) return 'Il manque le serveur SIP : c’est l’adresse du serveur Wazo.';
  if (s !== WAZO && !/^\d/.test(s)) return `Le téléphone ne trouve pas le serveur « ${a.server} ». Le serveur SIP, c’est le serveur Wazo (regarde l’onglet Lignes).`;
  if (String(a.port) !== '5060') return 'Le port SIP habituel est 5060.';
  if (a.user.trim() !== u.line.user) return 'Le serveur ne connaît pas ce « Register Name ». Recopie l’identifiant SIP de l’onglet Lignes (pas le numéro, pas le prénom).';
  if (a.auth && a.auth.trim() !== u.line.user) return 'Le « User Name » doit être le même identifiant SIP que le « Register Name ».';
  if (a.pass !== u.line.secret) return 'Le serveur refuse le mot de passe. Recopie-le lettre par lettre (👁 dans Wazo).';
  return 'Le téléphone n’arrive pas à s’enregistrer. Vérifie l’adresse du serveur.';
}
