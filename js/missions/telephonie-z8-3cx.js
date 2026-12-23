// Île Téléphonie · Zone 8 · 3CX : la console, créer un poste, donner un téléphone, le trunk, les règles entrantes et
// sortantes, l'appli mobile (QR code), et le boss « migration Wazo → 3CX ». Mêmes idées que Wazo, autre interface.
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { wazoPortal, mobile } from '../sim/phone.js';
import { makeTcx, threecx } from '../sim/threecx.js';
import { telVariant, telPbx, telPC, wazoSite, machines, siteObj, siteCoach, exObj, fname, newMac, rangeOf, RANGES, WAZO, PATH_WAZO } from './telephonie-common.js';
import { de } from './common.js';
import { h, pick, shuffle, rint } from '../ui.js';

const TCX = 'entreprise.3cx.fr';
const OP_HOST = 'sip.telenuage.fr';
const PATH_3CX = { goal: 'Ouvrir la console 3CX', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori ★ 3CX'], raccourci: ['⊞ Windows + R', `taper https://${TCX}`, 'OK'] };
const tcxObj = siteObj('3cx', '3CX', `https://${TCX}`);
const tcxCoach = (e, v, st, S, hello) => siteCoach(e, v, st, S, '3cx', '3CX', hello);
const plain = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const mail = (u) => `${plain(u.first)}.${plain(u.last)}@entreprise.fr`;
const toExt = (u, o = {}) => ({ num: String(u.ext), first: u.first, last: u.last, email: mail(u), mac: o.mac === undefined ? u.line.device : o.mac });
const tsch = (v, st, l2 = '') => callSchema({ phones: [{ name: 'Postes', l1: '3CX', state: st.ok ? 'ok' : 'neutral', link: 'ok' }], wazo: { l1: TCX, l2, state: st.ok ? 'ok' : 'neutral' }, trunk: st.trunkOk === false ? 'bad' : 'ok', ext: { name: 'Un client', l1: v.dids[0], state: st.ok ? 'ok' : 'neutral' }, flow: 'incoming' });
const COMPARE = [['🏢', 'Wazo et 3CX', 'Deux marques de standard : les mêmes idées, des boutons rangés autrement.'], ['👤', 'Utilisateur = poste', 'Dans 3CX, chaque personne a un « poste » (son numéro interne).'], ['📥', 'Numéro SDA « assigné à »', 'Comme l’« appel entrant » de Wazo : le numéro est « assigné à » un poste ou un groupe.'], ['📤', 'Règle sortante', 'Quels numéros peuvent sortir, et par quel trunk.']];

function newTcx(v, o = {}) {
  const op = { host: OP_HOST, user: `0033184${rint(100000, 999999)}`, secret: Math.random().toString(36).slice(2, 12) };
  const tcx = makeTcx({ host: TCX, op, exts: (o.exts || v.users).map((u) => toExt(u)), phones: (o.exts || v.users).map((u) => ({ mac: u.line.device, model: 'Yealink T54W' })),
    trunk: o.noTrunk ? null : { name: 'TéléNuage', provider: 'telenuage', host: OP_HOST, user: op.user, secret: op.secret, dids: [...v.dids] }, ...o.extra });
  return tcx;
}
// PC (3CX, et Wazo si wazo) + onglets en plus (étiquette, mail, portable).
function tSim(v, S, tcx, { wazo = false, extra = [], mob = false, validate } = {}) {
  const st = S.st;
  st.tcx = tcx;
  const tc = threecx({ S, tcx, validate });
  const sites = [{ id: '3cx', title: '3CX', url: `https://${TCX}`, el: tc.el, match: (u) => u === TCX }];
  const favs = [{ label: '3CX', url: `https://${TCX}` }];
  if (wazo) { const pbx = telPbx(v); if (typeof wazo === 'function') wazo(pbx); st.pbx = pbx; sites.push(wazoSite(v, wazoPortal({ S, pbx }).el)); favs.push({ label: 'Wazo', url: `https://${WAZO}` }); }
  const pc = telPC({ S, v, sites, favorites: favs, world: { records: { [TCX]: '51.38.112.40' } } });
  const tabs = [{ id: 'pc', label: '💻 Ton PC', el: pc.el }, ...extra];
  if (mob) tabs.push({ id: 'mob', label: '📱 Ton portable', el: mobile({ S, pbx: tcx }).el });
  return tabs.length > 1 ? machines(S, tabs, 'pc').el : pc.el;
}
const card = (title, rows) => h('div', { class: 'wz', style: 'padding:12px' }, h('h3', {}, title), h('div', { class: 'wz-kv' }, rows.flatMap(([k, x]) => [h('span', {}, k), h('b', {}, x)])));

// ========== 1. Créer un poste ==========
const poste = mission({
  id: 'telephonie-z8-poste', island: 'telephonie', zone: 8, n: 1, minutes: 11,
  title: 'Bienvenue dans 3CX',
  words: ['threecx'],
  variant() {
    const t = telVariant(); const [svc] = pick(RANGES.filter(([s]) => s !== 'Direction'));
    const p = { first: pick(['Maël', 'Jade', 'Noah', 'Lina', 'Sacha', 'Rayan']), last: pick(['Colin', 'Perrin', 'Marchand', 'Gauthier', 'Barbier']) };
    return { ...t, svc, p };
  },
  ticket: (v) => ({ from: 'Ressources humaines', service: 'Ressources humaines', host: '3CX', category: 'Téléphonie › Nouvel arrivant', subject: `Arrivée ${de(v.p.first)} ${v.p.last}`, message: `Bonjour, ${v.p.first} ${v.p.last} arrive lundi au service ${v.svc}. Son e-mail : ${mail(v.p)}. Il lui faut un poste téléphonique (l’entreprise est maintenant sur 3CX).`, short: 'Créer le poste dans la bonne plage, envoyer le message de bienvenue.', solved: 'Le poste est créé, le message de bienvenue est parti.' }),
  intro: () => '🧭 3CX est un autre standard téléphonique, très répandu. On y retrouve tout ce que tu connais de Wazo, rangé autrement. On commence par créer un utilisateur (un « poste »).',
  schema: (v, st) => tsch(v, st),
  kid: () => '3CX est un autre logiciel de téléphonie d’entreprise. Les menus changent, mais les notions restent les mêmes que dans Wazo : utilisateurs, postes, trunk, groupes. Savoir passer de l’un à l’autre sert chez chaque nouveau client.',
  compare: () => COMPARE,
  paths: () => [PATH_3CX, { goal: 'Créer le poste', clic: ['Utilisateurs', '＋ Ajouter un utilisateur', 'extension, prénom, nom, e-mail', '💾 Sauvegarder'], raccourci: ['même chemin'] }],
  notes: () => ['Règle des numéros (la même que dans Wazo) : Accueil 1xx, Comptabilité 2xx, Commercial 3xx, Direction 4xx.', 'Choisis un numéro libre : regarde la liste des utilisateurs.', 'Le message de bienvenue (onglet Général) envoie à la personne ses identifiants et le lien de l’appli.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const tcx = newTcx(v);
    const b = rangeOf(v.svc);
    return tSim(v, S, tcx, { validate: { user: (u) => (+u.num < b || +u.num > b + 99 ? `Le service ${v.svc} utilise les numéros ${b} à ${b + 99}.` : null) } });
  },
  react(e, v, st, S) {
    if (tcxCoach(e, v, st, S, 'Voici la console 3CX. Menu « Utilisateurs » › ＋ Ajouter un utilisateur.')) return;
    if (e.type === 'tcx-user-bad') S.coach(e.err === 'taken' ? 'Ce numéro est déjà pris : regarde la liste.' : e.err);
    if (e.type === 'tcx-user-created') { if (e.ext.email === mail(v.p) && plain(e.ext.last) === plain(v.p.last)) { st.made = e.ext; S.coach('Poste créé ✓ Onglet « Général » : envoie le message de bienvenue.'); } else S.coach('Vérifie le nom et l’e-mail : ils sont dans le ticket.'); }
    if (e.type === 'tcx-welcome' && st.made && e.ext === st.made) { st.ok = true; S.coach('Message de bienvenue envoyé ✓'); }
  },
  objectives: [tcxObj,
    { type: 'cmd', text: (v) => `Crée le poste ${de(v.p.first)} (service ${v.svc}).`, solution: (v) => `Utilisateurs › ＋ Ajouter un utilisateur › numéro libre en ${RANGES.find(([s]) => s === v.svc)[1]} › ${v.p.first} › ${v.p.last} › ${mail(v.p)} › 💾 Sauvegarder`, hints: ['La règle des numéros est dans les notes.', 'L’e-mail est dans le ticket.'], done: (e, v, st) => e.type === 'tcx-user-created' && !!st.made },
    { type: 'cmd', text: 'Envoie le message de bienvenue.', solution: 'Onglet Général › ✉️ Envoyer le message de bienvenue', hints: ['Sur la fiche de la personne.'], done: (e, v, st) => e.type === 'tcx-welcome' && !!st.ok }],
  quizzes: [{ after: 3, q: () => 'Dans 3CX, un « poste », c’est…', options: () => [{ t: 'Un utilisateur avec son numéro interne', ok: true, f: 'Oui : comme un utilisateur + sa ligne dans Wazo.' }, { t: 'Un téléphone physique', f: 'Non : le téléphone, on le lui donne ensuite.' }] }],
  lesson: () => ['3CX : mêmes idées que Wazo.', 'Utilisateurs › ＋ : numéro, nom, e-mail.', 'Message de bienvenue.'],
  flemme: () => 'Utilisateurs › ＋, puis bienvenue.',
});

// ========== 2. Donner un téléphone ==========
const tel = mission({
  id: 'telephonie-z8-telephone', island: 'telephonie', zone: 8, n: 2, minutes: 9,
  title: 'Le téléphone dans son carton',
  words: ['threecx', 'mac'],
  variant() { const t = telVariant(); const me = pick(t.users); const mac = newMac(); const decoy = newMac(); return { ...t, me, mac, decoy }; },
  ticket: (v) => ({ from: fname(v.me), service: v.me.service, host: `TEL-${v.me.ext}`, category: 'Téléphonie › Téléphone', subject: 'Mon nouveau téléphone ne marche pas', message: 'Bonjour, j’ai reçu un nouveau Yealink (l’ancien était cassé). Je l’ai branché, mais l’écran dit « Pas de service ».', short: 'Donner le nouveau téléphone (par sa MAC) à son poste dans 3CX.', solved: 'Le téléphone est provisionné.' }),
  intro: () => '🧭 Un téléphone neuf se présente à 3CX avec son adresse MAC (écrite sous le téléphone). 3CX le liste comme « nouveau ». On le donne à la bonne personne : 3CX lui envoie sa configuration.',
  schema: (v, st) => tsch(v, st),
  kid: () => 'Comme dans Wazo, un téléphone neuf doit être associé à une personne. 3CX voit l’appareil sur le réseau et affiche son adresse MAC. On l’attribue depuis la fiche de l’utilisateur, et il reçoit sa configuration. Sans cela, il reste sans numéro.',
  compare: () => [
    ['🏷️', 'L’étiquette', 'Sous le téléphone : modèle et adresse MAC.'],
    ['☎️', 'Téléphones', 'La liste des téléphones vus par 3CX (« nouveau » = pas encore donné).'],
    ['👤', 'Le poste', 'Onglet « Téléphone IP » de la personne : « Configurer un téléphone », on tape la MAC.'],
  ],
  paths: () => [PATH_3CX, { goal: 'Donner le téléphone', clic: ['Utilisateurs', 'la personne', 'Téléphone IP', 'Configurer un téléphone', 'modèle + adresse MAC', 'Suivant'], raccourci: ['même chemin'] }],
  notes: () => ['Deux téléphones « nouveau » : compare bien la MAC de l’étiquette.'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le bureau ${de(v.me.first)}, et ton PC`,
  sim(v, S) {
    const tcx = newTcx(v);
    tcx.ext(v.me.ext).mac = null;
    tcx.phones.push({ mac: v.decoy, model: 'Yealink T54W' }, { mac: v.mac, model: 'Yealink T54W' });
    tcx.phones = shuffle(tcx.phones);
    return tSim(v, S, tcx, { extra: [{ id: 'lbl', label: '🏷️ Étiquette du téléphone', el: card('Sous le téléphone', [['Modèle', 'Yealink T54W'], ['MAC', v.mac], ['S/N', `${rint(100000, 999999)}${rint(100000, 999999)}`]]) }] });
  },
  react(e, v, st, S) {
    if (tcxCoach(e, v, st, S, `Utilisateurs › ${v.me.first} › onglet « Téléphone IP ».`)) return;
    if (e.type === 'tcx-phone-linked') { if (e.ext.num === v.me.ext && e.mac === v.mac) { st.ok = true; S.coach('Bonne MAC ✓ 3CX envoie la configuration : le téléphone affiche son nom.'); } else if (e.mac === v.decoy) S.coach('Ce n’est pas la MAC de l’étiquette : un autre téléphone neuf attend dans la pile !'); else S.coach('Vérifie la personne et la MAC.'); }
  },
  objectives: [tcxObj,
    { type: 'cmd', text: (v) => `Donne le nouveau téléphone au poste ${de(v.me.first)}.`, solution: (v) => `Utilisateurs › ${v.me.ext} › Téléphone IP › Configurer un téléphone › ${v.mac} › Suivant`, hints: ['La MAC est sur l’étiquette (onglet 🏷️).'], done: (e, v, st) => e.type === 'tcx-phone-linked' && !!st.ok }],
  quizzes: [{ after: 2, q: () => 'Pourquoi la MAC et pas le numéro de série ?', options: () => [{ t: 'C’est avec sa MAC que le téléphone se présente sur le réseau', ok: true, f: 'Oui : unique, et lue automatiquement.' }, { t: 'Au hasard', f: 'Non.' }] }],
  lesson: () => ['Étiquette → MAC.', 'Utilisateur › Téléphone IP › MAC.', 'Provisioning automatique.'],
  flemme: () => 'Utilisateur › Téléphone IP › MAC.',
});

// ========== 3. Le trunk SIP ==========
const trunk = mission({
  id: 'telephonie-z8-trunk', island: 'telephonie', zone: 8, n: 3, minutes: 12,
  title: 'Brancher l’opérateur',
  words: ['threecx', 'trunk', 'sda'],
  variant: () => telVariant(),
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: '3CX', category: 'Téléphonie › Trunk', subject: 'Le trunk TéléNuage du nouveau 3CX', message: 'Le nouveau 3CX n’a pas encore de ligne vers l’extérieur. TéléNuage nous a envoyé un e-mail avec les identifiants (je te l’ai transféré). Crée le trunk, avec nos trois numéros.', short: 'Créer le trunk TéléNuage avec les identifiants du mail, vérifier « Enregistré ».', solved: 'Le trunk est enregistré.' }),
  intro: () => '🧭 Le trunk relie 3CX à l’opérateur. 3CX a des « modèles » d’opérateurs (TéléNuage, LigneVerte…) qui remplissent la partie technique : il reste l’identifiant, le mot de passe et les numéros.',
  schema: (v, st) => tsch(v, { ...st, trunkOk: !!st.ok }),
  kid: () => 'Pour sortir vers l’extérieur, 3CX a besoin d’un trunk vers l’opérateur. Celui-ci fournit un identifiant, un mot de passe et des numéros. Un modèle d’opérateur remplit déjà l’adresse du serveur. L’état « 403 » indique des identifiants faux.',
  compare: () => [
    ['📧', 'Le mail de l’opérateur', 'Identifiant, mot de passe, numéros.'],
    ['🧩', 'Le modèle', 'TéléNuage : il remplit le serveur tout seul.'],
    ['✅', 'Enregistré', 'Le trunk marche. « 403 » = mauvais identifiants.'],
  ],
  paths: () => [PATH_3CX, { goal: 'Créer le trunk', clic: ['Voix & Chat', '＋ Ajouter un trunk SIP', 'modèle TéléNuage', 'identifiants du mail', '💾 Sauvegarder'], raccourci: ['même chemin'] }],
  notes: () => ['Copie les identifiants SANS espace en trop.', 'Les numéros : séparés par des virgules.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const tcx = newTcx(v, { noTrunk: true });
    const m = card('📧 De : TéléNuage · Votre ligne SIP', [['Serveur', OP_HOST], ['Identifiant', tcx.op.user], ['Mot de passe', tcx.op.secret], ['Numéros', v.dids.join(', ')]]);
    return tSim(v, S, tcx, { extra: [{ id: 'mail', label: '📧 Le mail de TéléNuage', el: m }] });
  },
  react(e, v, st, S) {
    if (tcxCoach(e, v, st, S, 'Menu « Voix & Chat » › ＋ Ajouter un trunk SIP. Le mail de TéléNuage est dans l’onglet 📧.')) return;
    if (e.type === 'tcx-trunk-saved') {
      if (!e.ok) S.coach(e.state === 'dns' ? `Serveur introuvable : le serveur de TéléNuage est ${OP_HOST} (le modèle TéléNuage le remplit).` : '403 Interdit : l’identifiant ou le mot de passe ne correspond pas au mail.');
      else if (v.dids.every((d) => e.trunk.dids.map((x) => x.replace(/\s/g, '')).includes(d.replace(/\s/g, '')))) { st.ok = true; S.coach('Enregistré ✓ avec les trois numéros.'); }
      else S.coach('Enregistré ✓ Mais il manque des numéros (il y en a trois dans le mail).');
    }
  },
  objectives: [tcxObj,
    { type: 'cmd', text: 'Crée le trunk TéléNuage (identifiants et numéros du mail).', solution: (v) => `Voix & Chat › ＋ Ajouter un trunk SIP › TéléNuage › TéléNuage › identifiant et mot de passe du mail › ${v.dids.join(', ')} › 💾 Sauvegarder`, hints: ['Onglet 📧 pour le mail.', 'Le modèle « TéléNuage » remplit le serveur.'], done: (e, v, st) => e.type === 'tcx-trunk-saved' && !!st.ok }],
  quizzes: [{ after: 2, q: () => 'Le trunk affiche « 403 Interdit ». Tu vérifies…', options: () => [{ t: 'L’identifiant et le mot de passe', ok: true, f: 'Oui : 403 = l’opérateur refuse les identifiants.' }, { t: 'Le câble du serveur', f: 'Non : l’opérateur a répondu, donc le réseau marche.' }] }],
  lesson: () => ['Voix & Chat › trunk SIP › modèle d’opérateur.', 'Identifiants du mail.', '« Enregistré » = ça marche ; 403 = identifiants.'],
  flemme: () => 'Voix & Chat › TéléNuage › identifiants.',
});

// ========== 4. Les règles entrantes et sortantes ==========
const regles = mission({
  id: 'telephonie-z8-regles', island: 'telephonie', zone: 8, n: 4, minutes: 13,
  title: 'Par où entrent et sortent les appels',
  words: ['threecx', 'sda'],
  variant: () => telVariant(),
  ticket: (v) => ({ from: 'Direction', service: 'Direction', host: '3CX', category: 'Téléphonie › Règles', subject: 'Le standard 3CX ne reçoit rien', message: `Le trunk est branché, mais : quand on appelle notre numéro principal (celui qui finit par 00, sur le trunk), rien ne sonne ; et personne ne peut appeler l’extérieur. Le numéro principal doit sonner au groupe de l’accueil.`, short: 'Numéro SDA assigné (numéro principal → groupe Accueil), règle sortante (0… → trunk), tester.', solved: 'Les appels entrent et sortent.' }),
  intro: () => '🧭 Sans règles, 3CX ne sait rien faire des appels. Le numéro SDA « Assigné à » : « ce numéro appelé va là » (onglet Numéros SDA du trunk). Règle SORTANTE : « les numéros qui commencent par… sortent par ce trunk ».',
  schema: (v, st) => tsch(v, st),
  kid: () => 'Une fois le trunk créé, il manque deux réglages. Pour les appels reçus, on dit où va chaque numéro public. Pour les appels émis, une règle dit par quel trunk sortir. Sans règle sortante, 3CX refuse l’appel alors que le trunk est vert.',
  compare: () => [
    ['📥', 'Numéro SDA « assigné à »', 'Numéro appelé → poste ou groupe.'],
    ['📤', 'Règle sortante', 'Commence par 0 → sort par le trunk TéléNuage.'],
    ['🚨', 'Les urgences', '15, 17, 18, 112 commencent par 1 : une règle à part.'],
  ],
  paths: () => [PATH_3CX, { goal: 'Assigner le numéro', clic: ['Voix & Chat', 'le trunk TéléNuage', 'Numéros SDA', 'le numéro', 'Nom + Assigné à', '💾 Sauvegarder'], raccourci: ['même chemin'] }, { goal: 'Règle sortante', clic: ['Règles sortantes', '＋ Ajouter', 'commençant avec 0', 'Route 1 : trunk TéléNuage', '💾 Sauvegarder'], raccourci: ['même chemin'] }],
  notes: () => ['Teste l’entrée avec ton portable, comme un client.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const tcx = newTcx(v);
    tcx.groups.push({ name: 'Accueil', num: '600', strategy: 'Sonner tous', members: v.users.filter((u) => u.service === 'Accueil').map((u) => String(u.ext)) });
    return tSim(v, S, tcx, { mob: true });
  },
  react(e, v, st, S) {
    if (tcxCoach(e, v, st, S, 'Menu « Voix & Chat » › le trunk › onglet « Numéros SDA ».')) return;
    if (e.type === 'tcx-in-saved') { if (e.rule.did === v.dids[0] && e.rule.dest === 'group:600') { st.inOk = true; S.coach('Numéro SDA assigné ✓ Maintenant la règle sortante (Règles sortantes).'); } else S.coach('Le numéro principal doit aller au groupe Accueil (600).'); }
    if (e.type === 'tcx-out-saved') { if (e.rule.prefix === '0') { st.outOk = true; S.coach('Règle sortante ✓ Teste l’entrée avec ton portable.'); } else S.coach('Les numéros français commencent par 0 : « commence par 0 ».'); }
    if (e.type === 'mob-call' && st.inOk && e.res?.rule && /Accueil/.test(e.res.steps.map((s) => s[1]).join(' '))) { st.ok = true; S.coach('Ça sonne à l’accueil ✓'); }
  },
  objectives: [tcxObj,
    { type: 'cmd', text: 'Assigne le numéro principal (onglet Numéros SDA du trunk).', solution: (v) => `Voix & Chat › TéléNuage › Numéros SDA › ${v.dids[0]} › Nom : Standard › Assigné à : Groupe d’appel Accueil (600) › 💾 Sauvegarder`, hints: ['Voix & Chat › le trunk › onglet Numéros SDA.'], done: (e, v, st) => e.type === 'tcx-in-saved' && !!st.inOk },
    { type: 'cmd', text: 'Crée la règle sortante (numéros en 0).', solution: 'Règles sortantes › ＋ Ajouter › France › commençant avec 0 › Route 1 : TéléNuage › 💾 Sauvegarder', hints: ['Les numéros français commencent par 0.'], done: (e, v, st) => e.type === 'tcx-out-saved' && !!st.outOk },
    { text: 'Teste : appelle le numéro principal depuis ton portable.', solution: (v) => `📱 ${v.dids[0]}`, hints: ['Onglet 📱.'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok }],
  quizzes: [{ after: 4, q: () => 'Avec seulement la règle « commence par 0 », peut-on appeler le 15 (SAMU) ?', options: () => [{ t: 'Non : il faut une règle pour les urgences (commence par 1)', ok: true, f: 'Oui : à ne jamais oublier !' }, { t: 'Oui', f: 'Non : 15 ne commence pas par 0.' }] }],
  lesson: () => ['Entrante : numéro → destination.', 'Sortante : préfixe → trunk.', 'Penser aux urgences.'],
  flemme: () => 'Numéros SDA du trunk, puis Règles sortantes.',
});

// ========== 5. L'appli mobile ==========
const appli = mission({
  id: 'telephonie-z8-appli', island: 'telephonie', zone: 8, n: 5, minutes: 9,
  title: 'Le bureau dans la poche',
  words: ['softphone', 'threecx'],
  variant() { const t = telVariant(); const me = pick(t.users.filter((u) => u.service === 'Commercial')); return { ...t, me }; },
  ticket: (v) => ({ from: fname(v.me), service: v.me.service, host: '3CX', category: 'Téléphonie › Appli', subject: 'Recevoir mes appels en déplacement', message: `Bonjour, je suis souvent chez les clients. Je voudrais recevoir les appels de mon poste sur mon portable, avec l’appli 3CX. Je suis à côté de toi, mon portable à la main !`, short: 'Afficher le QR code de son poste, puis la personne le scanne.', solved: 'L’appli est configurée.' }),
  intro: () => '🧭 L’appli 3CX (et le softphone sur PC) est un téléphone en logiciel. Pas besoin de taper des réglages : 3CX affiche un QR code personnel, la personne le scanne avec l’appli.',
  schema: (v, st) => tsch(v, st),
  kid: () => 'Un softphone est un téléphone sous forme d’application, sur mobile ou PC. 3CX le configure avec un QR code. Ce code contient l’accès complet au poste : quelqu’un d’autre qui le scanne peut appeler à la place de la personne.',
  compare: () => [
    ['📱', 'Softphone', 'Un téléphone en logiciel (appli, PC).'],
    ['▦', 'Le QR code', 'Contient les réglages ET le mot de passe du poste.'],
    ['🔐', 'Personnel', 'Ne jamais l’envoyer à quelqu’un d’autre, ni le publier.'],
  ],
  paths: () => [PATH_3CX, { goal: 'Le QR code', clic: ['Utilisateurs', 'la personne', 'Général', '▦ Afficher le QR code'], raccourci: ['même chemin'] }],
  notes: () => ['Le message de bienvenue contient aussi le lien de l’appli : pratique si la personne n’est pas à côté de toi.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const el = tSim(v, S, newTcx(v));
    const ex = exercises(S, [{ id: 'safe', kind: 'choose', title: '🔐 Le QR code', questions: [
      { q: 'Un collègue te demande d’envoyer « son QR code » par la messagerie du service. Tu…', options: [{ t: 'Refuses : tu le montres en personne, ou tu renvoies le message de bienvenue', ok: true, f: 'Oui : sinon tout le service pourrait se connecter à son poste.' }, { t: 'L’envoies, c’est plus rapide', f: 'Non : n’importe qui pourrait passer des appels à son nom.' }] }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (tcxCoach(e, v, st, S, `Utilisateurs › ${v.me.first} › onglet « Général » (partie Application 3CX).`)) return;
    if (e.type === 'tcx-qr') { if (e.ext.num === v.me.ext) { st.ok = true; S.coach(`QR code affiché ✓ ${v.me.first} le scanne avec l’appli : le poste ${v.me.ext} sonne aussi sur son portable.`); } else S.coach('Attention : ce n’est pas le poste de la personne ! Ce QR code donne accès à un autre poste.'); }
  },
  objectives: [tcxObj,
    { type: 'cmd', text: (v) => `Affiche le QR code du poste ${de(v.me.first)}.`, solution: (v) => `Utilisateurs › ${v.me.ext} › Général › ▦ Afficher le QR code`, hints: ['Onglet « Général », partie Application 3CX.'], done: (e, v, st) => e.type === 'tcx-qr' && !!st.ok },
    exObj('safe', 'Réponds à la question de sécurité.', 'On ne l’envoie pas.')],
  quizzes: [{ after: 3, q: () => 'Avec l’appli, les appels du poste sonnent…', options: () => [{ t: 'Sur le téléphone du bureau ET sur le portable', ok: true, f: 'Oui : le premier qui décroche répond.' }, { t: 'Seulement sur le portable', f: 'Non : les deux sonnent.' }] }],
  lesson: () => ['Softphone = téléphone logiciel.', 'Général › QR code.', 'QR = personnel.'],
  flemme: () => 'Utilisateur › Appli › QR.',
});

// ========== 6. 👑 Boss : migration Wazo → 3CX ==========
const boss = mission({
  id: 'telephonie-z8-boss', island: 'telephonie', zone: 8, n: 9, boss: true, minutes: 20,
  title: 'Déménagement : de Wazo à 3CX',
  words: ['threecx', 'ipbx'],
  variant() { const t = telVariant(); const dir = t.users.filter((u) => u.service === 'Direction'); return { ...t, dir }; },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: 'Wazo / 3CX', category: 'Téléphonie › Migration', subject: 'Migration : on commence par la Direction', message: `On passe de Wazo à 3CX, service par service. Aujourd’hui, la Direction (2 personnes). Dans 3CX : mêmes numéros de poste que dans Wazo, mêmes téléphones (les MAC sont dans Wazo, menu Périphériques), le même groupe « Direction » avec les deux, et le même numéro direct qui arrive sur ce groupe (regarde dans Wazo : Groupes d’appel et Appels entrants). Teste avec ton portable.`, short: 'Recopier 2 postes, leurs téléphones, le groupe, le numéro SDA : puis tester.', solved: 'La Direction est passée sur 3CX.' }),
  intro: () => '👑 Le boss de l’île : tu lis dans Wazo, tu recopies dans 3CX. Deux portails ouverts, côte à côte. Tout ce que tu as appris sert.',
  schema: (v, st) => tsch(v, st, 'migration'),
  kid: () => 'Passer d’un système à un autre demande de tout reporter : postes, téléphones, groupes, numéros. On garde les mêmes numéros internes pour ne pas changer les habitudes. On teste ensuite un appel reçu et un appel émis avant d’annoncer la bascule.',
  compare: () => [
    ['👤', 'Postes', 'Wazo › Utilisateurs → 3CX › Utilisateurs (mêmes numéros).'],
    ['☎️', 'Téléphones', 'Wazo › Périphériques (MAC) → 3CX › onglet Téléphone IP.'],
    ['👥', 'Groupe', '3CX › Traitement des appels : groupe d’appel Direction 640.'],
    ['📥', 'Règle', 'Numéro direct → groupe.'],
  ],
  paths: () => [PATH_WAZO, PATH_3CX],
  notes: () => ['E-mails : prenom.nom@entreprise.fr (sans accent).', 'Ouvre Wazo et 3CX dans Edge : les deux favoris sont là.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const others = v.users.filter((u) => u.service !== 'Direction');
    const tcx = newTcx(v, { exts: others });
    tcx.phones.push(...v.dir.map((u) => ({ mac: u.line.device, model: 'Yealink T54W' })), { mac: newMac(), model: 'Yealink T54W' });
    S.st.check = () => {
      const ok = v.dir.every((u) => { const x = tcx.ext(u.ext); return x && plain(x.last) === plain(u.last) && x.mac === u.line.device; });
      const g = tcx.group('640');
      return ok && g && v.dir.every((u) => g.members.includes(String(u.ext))) && tcx.inbound.some((r) => r.did === v.dids[2] && r.dest === 'group:640');
    };
    return tSim(v, S, tcx, { mob: true, wazo: (pbx) => { pbx.groups.push({ name: 'Direction', ext: '640', strategy: 'Sonner tous en même temps', ring: 20, members: pbx.users.filter((u) => u.service === 'Direction').map((u) => u.id), fallback: '' }); pbx.incalls.push({ did: v.dids[2], dest: 'group:640' }); } });
  },
  react(e, v, st, S) {
    if (e.type === 'web-go' && e.ok && e.site === 'wazo' && !st.w) { st.w = true; S.coach('Wazo : Utilisateurs (service Direction) et Périphériques (leurs MAC). Note-les, puis ouvre 3CX.'); }
    if (e.type === 'web-go' && e.ok && e.site === '3cx' && !st.t) { st.t = true; S.coach('3CX : crée les postes, donne-leur leurs téléphones, puis le groupe et le numéro SDA.'); }
    if (e.type === 'tcx-user-created') S.coach(v.dir.some((u) => u.ext === e.ext.num) ? 'Poste créé ✓ Onglet « Téléphone IP » : sa MAC (Wazo › Périphériques).' : 'Ce numéro n’est pas celui d’une personne de la Direction dans Wazo.');
    if (e.type === 'tcx-phone-linked') S.coach(v.dir.some((u) => u.ext === e.ext.num && u.line.device === e.mac) ? 'Bon téléphone ✓' : 'Ce n’est pas la MAC de son téléphone dans Wazo.');
    if (e.type === 'tcx-group-saved') S.coach(e.group.num === '640' ? 'Groupe ✓ Maintenant : Voix & Chat › le trunk › Numéros SDA, le numéro direct « assigné à » ce groupe.' : 'Le groupe de la Direction doit garder le même numéro que dans Wazo (Groupes d’appel).');
    if (['tcx-user-created', 'tcx-phone-linked', 'tcx-group-saved', 'tcx-in-saved'].includes(e.type)) { st.fixed = st.check(); if (st.fixed) S.coach('Tout est recopié ✓ Teste : appelle le numéro direct depuis ton portable.'); }
    if (e.type === 'mob-call' && st.fixed && e.res?.reached !== undefined && /640/.test(e.res.steps.map((s) => s[1]).join(' ')) && /sonne chez/.test(e.res.steps.map((s) => s[1]).join(' '))) { st.ok = true; S.coach('La Direction répond sur 3CX ✓ Migration réussie !'); }
  },
  objectives: [
    { type: 'cmd', text: 'Recopie les 2 postes de la Direction, avec leurs téléphones.', solution: (v) => v.dir.map((u) => `${u.ext} ${fname(u)} (${mail(u)}) › Téléphone IP : ${u.line.device}`).join(' ; '), hints: ['Wazo › Utilisateurs : les numéros. Wazo › Périphériques : les MAC.', '3CX › Utilisateurs › ＋, puis onglet Téléphones.'], done: (e, v, st) => ['tcx-user-created', 'tcx-phone-linked'].includes(e.type) && v.dir.every((u) => st.tcx.ext(u.ext)?.mac === u.line.device) },
    { type: 'cmd', text: 'Crée le groupe Direction (même numéro que dans Wazo) et le numéro SDA.', solution: (v) => `Traitement des appels › ＋ Ajouter un groupe d’appel › Direction › 640 › ☑ ${v.dir.map((u) => u.ext).join(', ')} ; Voix & Chat › TéléNuage › Numéros SDA › ${v.dids[2]} › Assigné à : Groupe d’appel Direction`, hints: ['Traitement des appels, puis l’onglet Numéros SDA du trunk.'], done: (e, v, st) => ['tcx-user-created', 'tcx-phone-linked', 'tcx-group-saved', 'tcx-in-saved'].includes(e.type) && !!st.fixed },
    { text: 'Teste : appelle le numéro direct depuis ton portable.', solution: (v) => `📱 ${v.dids[2]}`, hints: ['Onglet 📱.'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok }],
  quizzes: [{ after: 3, q: () => 'Pourquoi migrer service par service, et pas tout d’un coup ?', options: () => [{ t: 'Si ça se passe mal, seul un service est touché', ok: true, f: 'Oui : on teste en petit, puis on continue.' }, { t: 'Parce que 3CX l’impose', f: 'Non : c’est une question de prudence.' }] }],
  lesson: () => ['Lire dans l’ancien, recopier dans le nouveau.', 'Postes, téléphones (MAC), groupes, règles.', 'Tester, puis continuer service par service.'],
  flemme: () => 'Postes + MAC + groupe + règle.',
});

export const TEL_Z8 = [poste, tel, trunk, regles, appli, boss];
