// Île Téléphonie · Zone 1 · « Le chemin d'un appel » : un téléphone ne marche plus, on suit le chemin de l'appel.
// 2 causes selon la partie (`?cause=cable|trunk`) :
//   cable : le câble du mur est branché dans la prise « PC » du téléphone → le remettre dans « Internet » ;
//   trunk : l'opérateur a changé le mot de passe de la ligne → le corriger dans Wazo (Lignes opérateur).
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { yealink, wazoPortal } from '../sim/phone.js';
import { telVariant, telPbx, telPC, wazoSite, machines, wazoDeskCoach, openWazoObj, PATH_WAZO, WAZO } from './telephonie-common.js';
import { h, pick, rint } from '../ui.js';
import { de } from './common.js';

const CAUSES = { cable: 'le câble branché dans la mauvaise prise du téléphone', trunk: 'le mot de passe de la ligne opérateur changé' };
const forcedCause = () => { const k = new URLSearchParams(location.search).get('cause'); return CAUSES[k] ? k : null; };
const secret = () => `${'ABCDEFGHJKLMNPQRSTUVWXYZ'[rint(0, 23)]}${'abcdefghjkmnpqrstuvwxyz'[rint(0, 22)]}${rint(10, 99)}-${'ABCDEFGHJKLMNPQRSTUVWXYZ'[rint(0, 23)]}${rint(100, 999)}`;

export default mission({
  id: 'telephonie-z1-appel',
  island: 'telephonie', zone: 0, n: 1, minutes: 9,
  title: 'Le téléphone ne marche plus',
  words: ['ipbx', 'sip', 'trunk', 'poste'],

  variant() {
    const t = telVariant();
    const boss = pick(t.users.filter((u) => u.service !== 'Direction'));
    const col = pick(t.users.filter((u) => u.service === boss.service && u !== boss));
    const cause = forcedCause() || pick(Object.keys(CAUSES));
    return { ...t, boss, col, cause, mobile: `06 ${rint(10, 99)} ${rint(10, 99)} ${rint(10, 99)} ${rint(10, 99)}`, newSecret: secret(), opUser: `ent-${t.dids[0].replace(/\s/g, '').slice(2, 8)}` };
  },
  ticket: (v) => ({
    from: `${v.boss.first} ${v.boss.last}`, service: v.boss.service, category: 'Téléphonie › Poste en panne',
    subject: 'Mon téléphone ne marche plus',
    message: [v.cause === 'cable' ? `Bonjour, depuis que le ménage est passé ce matin, mon téléphone affiche un message bizarre et je ne peux plus appeler personne. Tu peux venir voir ?` : `Bonjour, ce matin je n’arrive plus à appeler mes clients ! Par contre, appeler ${v.col.first} (poste ${v.col.ext}) marche. Bizarre, non ?`, fiche(v)],
    short: 'Suis le chemin de l’appel pour trouver où il est coupé, puis répare.',
    solved: v.cause === 'cable' ? 'Le câble est dans la bonne prise : le téléphone est revenu sur le réseau.' : 'La ligne opérateur est de nouveau en service : les appels vers l’extérieur passent.',
  }),
  intro: () => '🧭 Deux choses à regarder : le téléphone lui-même, et le portail du serveur Wazo sur ton PC (tu pars du bureau).',
  schema: (v, st) => {
    const cableBad = v.cause === 'cable' && !st.fixed, trunkBad = v.cause === 'trunk' && !st.fixed;
    return callSchema({
      phones: [{ name: `Poste ${de(v.boss.first)}`, l1: v.boss.ext, state: cableBad ? 'bad' : 'ok', link: cableBad && st.found ? 'bad' : 'ok' }, { name: `Poste ${de(v.col.first)}`, l1: v.col.ext, state: 'ok', link: 'ok' }],
      wazo: { l1: WAZO, l2: 'le standard', state: 'ok' },
      trunk: trunkBad && st.found ? 'bad' : 'ok',
      ext: { name: 'Un client', l1: 'extérieur', state: trunkBad ? 'bad' : 'neutral' },
      flow: st.done ? 'external' : null,
    });
  },
  kid: () => 'Un appel, c’est comme une lettre : elle part du téléphone, passe par le switch, arrive au serveur Wazo (le standard), qui la donne soit à un collègue, soit à l’opérateur pour l’extérieur. Si ça bloque, on cherche à quelle étape.',
  compare: () => [
    ['🏤', 'Le serveur Wazo (l’IPBX)', 'Le standard téléphonique de l’entreprise : il sait qui a quel numéro et fait passer chaque appel au bon endroit.'],
    ['☎️', 'Le poste (le téléphone de bureau)', 'Une boîte aux lettres reliée au standard. Elle doit d’abord s’« enregistrer » : dire au standard « je suis là, c’est moi le 2xx ».'],
    ['☁️', 'La ligne opérateur (le trunk)', 'Le pont entre le standard et le reste du monde. S’il est coupé, on s’appelle entre collègues, mais plus vers l’extérieur.'],
    ['🔍', 'Suivre le chemin', 'Comme une fuite d’eau : on regarde chaque tuyau, du robinet jusqu’au compteur, pour trouver où ça coule.'],
  ],
  paths: () => [
    { goal: 'Voir l’état du téléphone', clic: ['touche « Menu » (sous l’écran)', 'État', 'OK'], raccourci: 'pas de raccourci : on lit son écran' },
    PATH_WAZO,
  ],
  notes: (v) => [
    `Pour tester : appelle un collègue (numéro interne à 3 chiffres, par exemple ${v.col.first} au ${v.col.ext}), puis un numéro extérieur (ton portable : ${v.mobile}).`,
    'Si rien ne marche : le problème est près du téléphone. Si l’interne marche mais pas l’extérieur : le problème est après le serveur, vers l’opérateur.',
    `Le portail du serveur Wazo : https://${WAZO}`,
  ],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Bureau ${de(v.boss.first)} · son téléphone, puis ton PC`,
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const pbx = telPbx(v, v.cause === 'trunk' ? { trunk: { name: 'Opérateur SIP', host: 'sip.operateur.fr', user: v.opUser, opUser: v.opUser, secret: 'ancienMotDePasse' }, opSecret: v.newSecret } : { trunk: { name: 'Opérateur SIP', host: 'sip.operateur.fr', user: v.opUser, opUser: v.opUser, secret: v.newSecret }, opSecret: v.newSecret });
    const me = pbx.users.find((u) => u.id === v.boss.id);
    me.online = false;
    const phone = { model: 'T54W', mac: me.line.device, sn: v.sn, ip: `192.168.20.${rint(30, 90)}`, mask: '255.255.255.0', gw: '192.168.20.1', cable: v.cause === 'cable' ? 'pc' : 'internet', provisioned: true, account: {} };
    pbx.phones.push(phone);
    st.pbx = pbx;
    const tel = yealink({ S, phone, pbx });
    const wz = wazoPortal({ S, pbx, services: [] });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)] });
    st.refresh = () => { tel.refresh(); wz.refresh(); };
    return machines(S, [{ id: 'tel', label: `☎️ Téléphone ${de(v.boss.first)}`, el: tel.el }, { id: 'pc', label: '💻 Ton PC', el: pc.el }], 'tel').el;
  },
  react(e, v, st, S) {
    const cable = v.cause === 'cable';
    if (e.type === 'ph-see' && e.key === 'reg' && !st.seen) { st.seen = true; S.coach(cable ? '« Réseau indisponible », et pas d’adresse IP : le téléphone n’arrive même pas sur le réseau. Fais quand même tes appels de test.' : '« Compte 1 : Enregistré » : le téléphone parle bien au serveur Wazo. Fais tes appels de test : un collègue, puis l’extérieur.'); }
    if (e.type === 'ph-call') {
      const k = e.res.kind;
      if (k === 'internal' || k === 'group') st.tIn = true;
      if (k === 'external') st.tOut = true;
      if (k === 'none' && !e.res.ok && e.res.text.startsWith('Réseau')) { st.tIn = st.tOut = true; }
      if (st.fixed && e.res.ok && k === 'external') { st.done = true; S.coach('L’appel vers l’extérieur passe ✓ Tout le chemin marche, du téléphone jusqu’à l’opérateur.'); }
      else if (!st.fixed) {
        if (cable) S.coach('Rien ne passe, ni vers un collègue, ni vers l’extérieur : la coupure est tout près du téléphone. Regarde sur ton PC si Wazo voit ce poste.');
        else if (k === 'internal' && e.res.ok) S.coach(`L’appel interne marche ✓ Donc le téléphone, le switch et Wazo vont bien. Essaie l’extérieur (${v.mobile}).`);
        else if (k === 'external') S.coach('L’extérieur ne passe pas, alors que l’interne marche : la coupure est APRÈS Wazo, entre Wazo et l’opérateur. Va voir sur ton PC, dans le portail Wazo.');
        else if (k === 'unknown') S.coach('Ce numéro n’existe pas. Un collègue : 3 chiffres. L’extérieur : 10 chiffres commençant par 0.');
      }
    }
    if (wazoDeskCoach(e, v, st, S)) return;
    if (e.type === 'web-go' && e.ok && e.site === 'wazo' && st.wazoOpen && !st.found) S.coach(cable ? 'Voici le portail Wazo. Regarde « Utilisateurs » : la ligne de chacun est-elle connectée ?' : 'Voici le portail Wazo. Où se trouve le « pont » vers l’extérieur ? Regarde les lignes opérateur (☁️).');
    if (e.type === 'wz-page' && e.page === 'users' && cable && !st.fixed) S.coach(`La ligne ${de(v.boss.first)} est « Non connecté » : Wazo ne voit pas son téléphone. Le serveur va bien (les autres sont connectés). Va voir le téléphone lui-même… et son câble !`);
    if (e.type === 'wz-page' && e.page === 'trunks') {
      if (cable) S.coach('La ligne opérateur est « Enregistré » : pas de coupure de ce côté.');
      else if (!st.fixed) { st.found = true; S.coach('Trouvé : « Échec : authentification refusée ». L’opérateur ne reconnaît plus le mot de passe de Wazo. Le nouveau est dans son mail (sur la fiche). Touche la ligne pour la modifier.'); }
    }
    if (e.type === 'ph-back' && e.side === 'back' && cable && !st.fixed) { st.found = true; S.coach('Regarde : le câble du mur est dans la prise « PC ». Cette prise sert à brancher un ordinateur DERRIÈRE le téléphone. Le câble qui vient du mur doit aller dans « Internet ».'); }
    if (e.type === 'ph-cable') S.coach(e.port === 'internet' ? '⏳ Le téléphone redémarre et cherche le réseau…' : 'Dans la prise « PC », le téléphone ne reçoit pas le réseau. Le câble du mur va dans « Internet ».');
    if (e.type === 'ph-boot') { if (e.reg) { st.fixed = true; S.coach('Le téléphone a son adresse et s’est enregistré ✓ Retourne-le (avant) et refais un appel vers l’extérieur.'); } }
    if (e.type === 'wz-trunk-saved') {
      if (e.ok) { st.fixed = true; S.coach('Ligne opérateur : « Enregistré » ✓ Retourne au téléphone et refais un appel vers l’extérieur.'); }
      else S.coach('Toujours refusé. Recopie le mot de passe du mail lettre par lettre (majuscules, chiffres, tiret), et ne touche pas à l’identifiant ni au serveur.');
    }
    if (['wz-trunk-saved', 'ph-boot', 'ph-cable'].includes(e.type)) st.refresh?.();
  },
  objectives: [
    {
      text: 'Regarde l’état du téléphone sur son écran.',
      solution: '☎️ « Menu » › État › OK : lis « Compte 1 ».',
      hints: ['Sous l’écran, touche « Menu ».', '« État » est le premier choix : OK. Lis la ligne « Compte 1 » (▼ pour descendre).'],
      done: (e) => e.type === 'ph-see' && e.key === 'reg',
    },
    {
      text: 'Fais deux appels de test : un collègue (interne), puis l’extérieur.',
      solution: (v) => `Tape ${v.col.ext} › Envoyer, puis ${v.mobile.replace(/\s/g, '')} › Envoyer.`,
      hints: [(v) => `Sur le clavier du téléphone, tape ${v.col.ext} (le poste ${de(v.col.first)}), puis « Envoyer ».`, (v) => `Puis l’extérieur : ton portable, ${v.mobile}.`],
      done: (e, v, st) => e.type === 'ph-call' && st.tIn && st.tOut,
    },
    openWazoObj(),
    {
      text: 'Trouve à quel endroit le chemin de l’appel est coupé.',
      solution: (v) => (v.cause === 'cable' ? 'Wazo › Utilisateurs : la ligne est « Non connecté » › sur le téléphone : « Voir l’arrière » : le câble est dans la prise « PC ».' : 'Wazo › ☁️ Lignes opérateur : « Échec : authentification refusée ».'),
      hints: [(v) => (v.cause === 'cable' ? 'Rien ne passe : regarde dans Wazo si la ligne du poste est connectée.' : 'L’interne marche, l’extérieur non : regarde le « pont » vers l’opérateur dans Wazo.'), (v) => (v.cause === 'cable' ? 'Sur le téléphone, touche « 🔄 Voir l’arrière du téléphone » et regarde où est branché le câble.' : 'Dans Wazo, menu ☁️ « Lignes opérateur (trunks) ».')],
      done: (e, v, st) => ['ph-back', 'wz-page'].includes(e.type) && !!st.found,
    },
    {
      text: 'Répare.',
      solution: (v) => (v.cause === 'cable' ? 'Arrière du téléphone : touche la prise « PC » (le câble se débranche), puis la prise « Internet ».' : `Lignes opérateur › Opérateur SIP › Mot de passe : ${v.newSecret} › Enregistrer.`),
      hints: [(v) => (v.cause === 'cable' ? 'Le câble du mur doit aller dans la prise « Internet ».' : 'Le nouveau mot de passe est dans le mail de l’opérateur (fiche).'), (v) => (v.cause === 'cable' ? 'Touche la prise où il est, puis la prise « Internet ».' : 'Touche la ligne « Opérateur SIP » pour la modifier. Change seulement le mot de passe.')],
      done: (e, v, st) => ['ph-boot', 'wz-trunk-saved'].includes(e.type) && !!st.fixed,
    },
    {
      text: 'Vérifie : refais un appel vers l’extérieur.',
      solution: (v) => `Sur le téléphone : ${v.mobile.replace(/\s/g, '')} › Envoyer.`,
      hints: ['Retourne sur le téléphone (onglet en haut), côté avant.', (v) => `Tape ${v.mobile} puis « Envoyer ».`],
      done: (e, v, st) => e.type === 'ph-call' && !!st.done,
    },
  ],
  quizzes: [
    {
      after: 1,
      q: () => 'L’appel vers un collègue marche, mais pas vers l’extérieur. Où est le problème le plus probable ?',
      options: () => [
        { t: 'Entre le serveur Wazo et l’opérateur (le trunk)', ok: true, f: 'Oui : le téléphone et Wazo marchent (l’interne passe). Il ne reste que le pont vers l’extérieur.' },
        { t: 'Dans le câble du téléphone', f: 'Si le câble était débranché, même l’appel interne ne passerait pas.' },
        { t: 'Chez le collègue', f: 'L’appel vers le collègue marche justement !' },
      ],
    },
    {
      after: 4,
      q: () => 'À quoi sert la prise « PC » à l’arrière d’un téléphone IP ?',
      options: () => [
        { t: 'À brancher l’ordinateur derrière le téléphone, pour n’utiliser qu’une seule prise murale', ok: true, f: 'Exactement : le mur → « Internet » du téléphone, et « PC » → l’ordinateur. Un seul câble au mur pour les deux.' },
        { t: 'À recevoir le réseau', f: 'Non : le réseau arrive par la prise « Internet ».' },
        { t: 'À recharger le téléphone', f: 'Non : un téléphone IP est souvent alimenté par le câble réseau lui-même (PoE).' },
      ],
    },
  ],
  lesson: (v) => [
    'Le chemin d’un appel : téléphone → switch → serveur Wazo → (collègue) ou → opérateur → extérieur.',
    'État du téléphone : Menu › État (« Compte 1 : Enregistré » = il parle bien au serveur).',
    'Interne OK mais pas l’extérieur → regarder la ligne opérateur (trunk) dans Wazo. Rien ne marche → regarder le téléphone et son câble.',
    `Aujourd’hui, c’était : ${CAUSES[v.cause]}.`,
  ],
  flemme: (v) => (v.cause === 'cable' ? 'Menu › État › appels de test › Wazo › arrière du téléphone › câble dans « Internet ».' : 'Menu › État › appels de test › Wazo › Lignes opérateur › nouveau mot de passe.'),
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 À savoir'),
    [['Poste', `${v.boss.first} ${v.boss.last} · ${v.boss.ext}`], ['Un collègue', `${v.col.first} · ${v.col.ext}`], ['Ton portable', v.mobile], ['Portail Wazo', `https://${WAZO}`]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    v.cause === 'trunk' ? h('div', {}, h('span', {}, '✉️ Mail de l’opérateur (hier)'), h('code', {}, `Nouveau mot de passe SIP : ${v.newSecret}`)) : null,
    h('div', { class: 'q' }, h('span', {}, 'Où est la coupure ?'), h('code', {}, '? (suis le chemin)')));
}
