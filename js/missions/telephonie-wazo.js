// Île Téléphonie · Zone 2 · « Un poste pour le nouvel arrivant » : dans le portail Wazo, créer l'utilisateur
// (numéro libre dans la plage du service), sa ligne SIP, puis associer son téléphone par l'adresse MAC (provisioning).
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { yealink, wazoPortal } from '../sim/phone.js';
import { telVariant, telPbx, telPC, wazoSite, machines, wazoDeskCoach, openWazoObj, PATH_WAZO, WAZO, RANGES, rangeOf, newMac } from './telephonie-common.js';
import { people, plain } from './common.js';
import { h, pick, rint } from '../ui.js';
import { de } from './common.js';

const inRange = (ext, svc) => { const b = rangeOf(svc); return +ext >= b && +ext <= b + 99; };

export default mission({
  id: 'telephonie-z2-wazo',
  island: 'telephonie', zone: 2, n: 1, minutes: 9,
  title: 'Un poste pour le nouvel arrivant',
  words: ['ipbx', 'poste', 'sip', 'mac', 'provisioning'],

  variant() {
    const t = telVariant();
    const taken = new Set(t.users.map((u) => u.first + u.last));
    const nu = people(12).find((p) => !taken.has(p.first + p.last));
    const service = pick(['Accueil', 'Comptabilité', 'Commercial']);
    const boss = pick(t.users.filter((u) => u.service === service));
    const col = pick(t.users.filter((u) => u.service === service && u !== boss)) || boss;
    return { ...t, nu, service, boss, col, newMac: newMac(), spare: [newMac(), newMac()] };
  },
  ticket: (v) => ({
    from: `${v.boss.first} ${v.boss.last}`, service: v.service, category: 'Téléphonie › Nouvel arrivant',
    subject: `Un téléphone pour ${v.nu.first}`,
    message: [`Bonjour, ${v.nu.first} ${v.nu.last} arrive lundi dans notre service (${v.service}). Son téléphone est déjà sur son bureau, branché, mais il affiche « Pas de service ». Tu peux lui créer son numéro ? Merci !`, fiche(v)],
    short: 'Crée l’utilisateur dans Wazo, avec un numéro libre du service, et associe son téléphone.',
    solved: `${v.nu.first} a son numéro et son téléphone marche.`,
  }),
  intro: () => '🧭 Le téléphone est déjà branché. Tout se passe dans le portail Wazo, sur ton PC (tu pars du bureau). Mais il te faudra une info écrite sur le téléphone.',
  schema: (v, st) => callSchema({
    phones: [{ name: `Poste ${de(v.nu.first)}`, l1: st.ext || '?', state: st.reg ? 'ok' : 'bad', link: 'ok' }, { name: `Poste ${de(v.col.first)}`, l1: v.col.ext, state: 'ok', link: 'ok' }],
    wazo: { l1: WAZO, l2: st.created ? `${v.nu.first} créé ✓` : `${v.nu.first} inconnu`, state: st.created ? 'ok' : 'bad' },
    trunk: 'ok', ext: { name: 'Extérieur', l1: '', state: 'neutral' }, flow: st.called ? 'internal' : null,
  }),
  kid: () => 'Le téléphone est comme une boîte aux lettres neuve : tant que le standard (Wazo) ne lui a pas donné un nom et un numéro, personne ne peut lui écrire.',
  compare: () => [
    ['👤', 'L’utilisateur Wazo', 'La fiche de la personne au standard : son nom et son numéro court.'],
    ['🔢', 'La plage de numéros du service', 'Comme les numéros de chambre d’un hôtel : au 2ᵉ étage, toutes les chambres commencent par 2. Ici, chaque service a sa centaine.'],
    ['🔑', 'La ligne SIP', 'La clé de la boîte aux lettres : un identifiant et un mot de passe que seul son téléphone connaît.'],
    ['🏷️', 'L’adresse MAC', 'Le numéro de série réseau du téléphone, écrit sur son étiquette. Il n’y en a pas deux pareils au monde.'],
    ['📦', 'Le provisioning', 'Le colis livré tout seul : Wazo reconnaît le téléphone à sa MAC et lui envoie sa configuration, sans rien taper dessus.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Lire l’adresse MAC du téléphone', clic: ['« Voir l’arrière du téléphone »', 'étiquette'], raccourci: ['Menu', 'État', 'ligne « MAC »'] }],
  notes: () => [
    `Règle de numérotation : ${RANGES.map(([s, b]) => `${s} ${String(b)[0]}xx`).join(' · ')}. Le numéro doit être LIBRE : regarde la liste des utilisateurs.`,
    'En créant l’utilisateur, Wazo crée aussi sa ligne SIP (identifiant + mot de passe).',
    'Puis on associe le téléphone à la ligne, grâce à son adresse MAC (sur son étiquette). Attention : plusieurs téléphones neufs attendent dans Wazo !',
  ],
  start: () => 'Aller sur mon PC →',
  where: (v) => `Bureau ${de(v.nu.first)} (service ${v.service}) · son téléphone, et ton PC`,
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const pbx = telPbx(v);
    pbx.devices.push(...[v.newMac, ...v.spare].sort().map((mac) => ({ mac, model: 'Yealink T54W' })));
    const phone = { model: 'T54W', mac: v.newMac, sn: v.sn, ip: `192.168.20.${rint(30, 90)}`, mask: '255.255.255.0', gw: '192.168.20.1', cable: 'internet', provisioned: true, account: {} };
    pbx.phones.push(phone);
    st.pbx = pbx; st.phone = phone;
    const tel = yealink({ S, phone, pbx });
    const validate = {
      user: (u) => {
        if (plain(u.first) !== plain(v.nu.first) || plain(u.last) !== plain(v.nu.last)) return 'Vérifie le prénom et le nom : ils doivent être écrits comme dans le ticket.';
        if (u.service !== v.service) return `Ce n’est pas son service. ${v.nu.first} arrive au service indiqué dans le ticket.`;
        if (!inRange(u.ext, u.service)) return `Le numéro ${u.ext} n’est pas dans la plage du service ${u.service}. Regarde la règle de numérotation (fiche).`;
        return null;
      },
    };
    const wz = wazoPortal({ S, pbx, validate, services: RANGES.map((r) => r[0]) });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)] });
    st.refresh = () => { tel.refresh(); wz.refresh(); };
    return machines(S, [{ id: 'pc', label: '💻 Ton PC', el: pc.el }, { id: 'tel', label: `☎️ Téléphone ${de(v.nu.first)}`, el: tel.el }], 'pc').el;
  },
  react(e, v, st, S) {
    if (e.type === 'ph-see' && e.key === 'mac' && !st.mac) { st.mac = true; S.coach('Note bien cette adresse MAC : c’est elle qui dira à Wazo « ce téléphone-là, c’est celui de ' + v.nu.first + ' ».'); }
    if (wazoDeskCoach(e, v, st, S)) return;
    if (e.type === 'web-go' && e.ok && e.site === 'wazo' && st.wazoOpen && !st.created) S.coach(`Voici le portail Wazo. Va dans « Utilisateurs » : regarde quels numéros du service ${v.service} sont déjà pris.`);
    if (e.type === 'wz-page' && e.page === 'users' && !st.created) S.coach(`Les numéros du service ${v.service} commencent par ${String(rangeOf(v.service))[0]}. Lesquels sont pris ? Choisis-en un libre, puis « ＋ Ajouter ».`);
    if (e.type === 'wz-user-add') S.coach('Prénom, nom, service, et un numéro libre de la plage du service. Laisse cochée « Créer une ligne SIP ».');
    if (e.type === 'wz-user-bad' && e.err === 'taken') S.coach('Ce numéro est déjà pris par quelqu’un. Regarde la liste des utilisateurs : choisis un trou dans la plage.');
    if (e.type === 'wz-user-created') {
      st.created = e.user; st.ext = e.user.ext;
      S.coach(e.user.line ? `${v.nu.first} est créé, avec sa ligne SIP ✓ Maintenant, l’appareil : choisis l’adresse MAC de SON téléphone (lis-la sur le téléphone).` : 'Il manque la ligne SIP ! Sans ligne, pas de téléphone. Supprime… ou plutôt : recrée-le avec la case « Créer une ligne SIP » cochée.');
    }
    if (e.type === 'wz-device-linked') {
      if (e.user !== st.created) S.coach('Attention, ce n’est pas l’utilisateur que tu viens de créer !');
      else if (!e.mac) S.coach('Aucun appareil choisi. Choisis l’adresse MAC lue sur le téléphone.');
      else if (e.mac !== v.newMac) S.coach('Ce n’est pas la bonne adresse MAC : c’est un autre téléphone neuf, encore dans son carton. Compare avec l’étiquette du téléphone de ' + v.nu.first + '.');
      else { st.reg = true; S.coach(`Associé ✓ Wazo envoie la configuration au téléphone (provisioning). Va voir le téléphone ${de(v.nu.first)} : il doit afficher son numéro. Puis appelle ${v.col.first} (${v.col.ext}).`); }
    }
    if (e.type === 'ph-call') {
      if (e.res.ok && e.res.kind === 'internal') { st.called = true; S.coach(`Ça sonne chez ${v.col.first} ✓ Le nouveau poste marche.`); }
      else if (!st.reg) S.coach('Le téléphone n’est pas encore enregistré : il faut d’abord l’utilisateur ET l’association de son adresse MAC dans Wazo.');
    }
    if (e.type === 'machine' && e.m === 'tel') st.refresh?.();
  },
  objectives: [
    openWazoObj(),
    {
      text: 'Crée l’utilisateur : son service, et un numéro LIBRE dans la plage du service.',
      solution: (v) => { const b = rangeOf(v.service); let x = b; while (v.users.some((u) => +u.ext === x)) x++; return `Utilisateurs › ＋ Ajouter › ${v.nu.first} / ${v.nu.last} / ${v.service} / ${x} › ☑ ligne SIP › Enregistrer.`; },
      hints: [(v) => `La plage du service ${v.service} : de ${rangeOf(v.service)} à ${rangeOf(v.service) + 99}. Regarde les numéros déjà pris dans « Utilisateurs ».`, 'Prends un numéro qui n’apparaît pas dans la liste (un « trou »), puis « ＋ Ajouter ».'],
      done: (e, v, st) => e.type === 'wz-user-created' && !!st.created?.line,
    },
    {
      text: 'Lis l’adresse MAC du téléphone.',
      solution: '☎️ « Voir l’arrière du téléphone » : étiquette, ligne MAC. (Ou Menu › État.)',
      hints: ['Passe sur l’onglet du téléphone.', 'Elle est sur l’étiquette, à l’arrière (bouton « 🔄 Voir l’arrière du téléphone »), ou dans Menu › État.'],
      done: (e) => e.type === 'ph-see' && e.key === 'mac',
    },
    {
      text: 'Associe son téléphone à sa ligne (par l’adresse MAC).',
      solution: (v) => `Utilisateur ${v.nu.first} › onglet Ligne › Appareil : ${v.newMac} › Enregistrer.`,
      hints: [(v) => `Ouvre l’utilisateur ${v.nu.first} › onglet « Ligne ».`, 'Dans « Appareil », choisis l’adresse MAC lue sur l’étiquette du téléphone (pas une autre !).'],
      done: (e, v, st) => e.type === 'wz-device-linked' && !!st.reg,
    },
    {
      text: (v) => `Teste : depuis le nouveau téléphone, appelle ${v.col.first} (${v.col.ext}).`,
      solution: (v) => `Sur le téléphone : ${v.col.ext} › Envoyer.`,
      hints: ['Passe sur l’onglet du téléphone (avant).', (v) => `Tape ${v.col.ext} puis « Envoyer ».`],
      done: (e, v, st) => e.type === 'ph-call' && !!st.called,
    },
  ],
  quizzes: [
    {
      after: 1,
      q: () => 'Pourquoi chaque service a-t-il sa « centaine » de numéros ?',
      options: () => [
        { t: 'Pour savoir tout de suite de quel service est un numéro, et ne jamais en donner deux fois le même', ok: true, f: 'Oui : 2xx = Comptabilité, par exemple. Rangé = facile à retrouver.' },
        { t: 'Parce que les téléphones ne savent pas compter plus loin', f: 'Non : c’est juste une règle d’organisation.' },
        { t: 'Pour que les appels coûtent moins cher', f: 'Non : les appels internes sont gratuits de toute façon.' },
      ],
    },
    {
      after: 3,
      q: () => 'Pourquoi associer le téléphone par son adresse MAC ?',
      options: () => [
        { t: 'C’est son identifiant unique : Wazo sait exactement quel téléphone configurer', ok: true, f: 'Exactement. C’est pour ça qu’il faut lire la MAC sur le bon téléphone, pas sur un autre.' },
        { t: 'Pour lui donner son adresse IP', f: 'Non : l’adresse IP vient du DHCP. La MAC sert à le reconnaître.' },
        { t: 'Pour choisir la sonnerie', f: 'Non, c’est pour savoir quel téléphone reçoit quelle ligne.' },
      ],
    },
  ],
  lesson: (v) => [
    'Portail Wazo : Edge › favori ★ Wazo, ou ⊞ + R › https://' + WAZO + '.',
    `Utilisateurs › ＋ Ajouter : nom, service, numéro libre de la plage (${String(rangeOf(v.service))[0]}xx pour ${v.service}), ligne SIP.`,
    'Onglet Ligne › Appareil : l’adresse MAC lue sur l’étiquette → le téléphone se configure tout seul (provisioning).',
    'Toujours finir par un appel de test.',
  ],
  flemme: () => 'Wazo › Utilisateurs › Ajouter (numéro libre de la plage) › Ligne › Appareil = MAC de l’étiquette › appel de test.',
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 À savoir'),
    [['Nouvel arrivant', `${v.nu.first} ${v.nu.last}`], ['Service', v.service], ['Règle des numéros', RANGES.map(([s, b]) => `${s} ${String(b)[0]}xx`).join(' · ')], ['Portail Wazo', `https://${WAZO}`]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'Son numéro'), h('code', {}, '? (un numéro libre de la plage)')),
    h('div', { class: 'q' }, h('span', {}, 'MAC de son téléphone'), h('code', {}, '? (sur le téléphone)')));
}
