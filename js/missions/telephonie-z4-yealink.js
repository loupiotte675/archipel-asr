// Île Téléphonie · Zone 4 · Yealink en détail : la page web, le provisioning, le firmware, les touches BLF,
// la remise à zéro, et le boss « le téléphone d'occasion ». (La mission 1 est telephonie-yealink.js.)
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { yealink, yealinkWeb, wazoPortal } from '../sim/phone.js';
import { cleanUrl } from '../sim/browser.js';
import { telVariant, telPbx, telPC, wazoSite, machines, siteObj, siteCoach, exObj, fname, deskPhone, WAZO, PATH_WAZO } from './telephonie-common.js';
import { de } from './common.js';
import { h, pick, shuffle } from '../ui.js';

const SAM = 'Sam Durand (ton chef d’équipe)';
const PROV = `http://${WAZO}:8667`;
const NEWFW = '96.86.0.100';
const wzObj = siteObj('wazo', 'Wazo', `https://${WAZO}`);
const PATH_IP = { goal: 'Lire l’IP du téléphone', clic: ['Menu', 'État', 'OK'], raccourci: ['OK (depuis l’accueil)'] };
const PATH_WEB = { goal: 'Ouvrir la page web du téléphone', clic: ['⊞ Démarrer', 'Microsoft Edge', 'barre d’adresse : l’IP du téléphone'], raccourci: ['⊞ Windows + R', 'http://IP-du-téléphone', 'OK'] };
const webOk = (via, route) => (route === 'clic' ? via === 'bar' : via === 'run');
const webObj = {
  text: (v) => (v.route === 'clic' ? 'Ouvre la page web du téléphone : Edge, son IP dans la barre d’adresse.' : 'Ouvre la page web du téléphone avec ⊞ Windows + R et son IP.'),
  solution: (v) => (v.route === 'clic' ? 'Edge › barre d’adresse › IP du téléphone' : '⊞ + R › http://IP-du-téléphone › OK'),
  hints: ['L’IP est dans l’État du téléphone.', 'Connexion : admin / admin.'],
  done: (e, v) => e.type === 'web-go' && e.ok && e.site === 'yealink' && webOk(e.via, v.route),
};
const vY = () => { const t = telVariant(); const me = pick(t.users.filter((u) => u.service !== 'Direction')); return { ...t, me }; };
const ysch = (v, st) => callSchema({ phones: [{ name: `Poste ${de(v.me.first)}`, l1: v.me.ext, state: st.ok ? 'ok' : 'neutral', link: 'ok' }], wazo: { l1: WAZO, l2: '', state: 'ok' }, trunk: 'ok', ext: { name: 'Extérieur', l1: '', state: 'neutral' } });

// Le téléphone de v.me, sa page web, le PC (Edge : Wazo + page du téléphone). o = réglages du téléphone.
function ySim(v, S, o = {}, { first = 'tel', pbxSetup } = {}) {
  const st = S.st;
  const pbx = telPbx(v);
  pbx.provUrl = PROV;
  pbxSetup?.(pbx);
  const phone = Object.assign(deskPhone(v.me), o);
  pbx.phones.push(phone);
  const tel = yealink({ S, phone, pbx });
  const yw = yealinkWeb({ S, phone, pbx });
  yw.onPhone(() => tel.refresh());
  const wz = wazoPortal({ S, pbx });
  const pc = telPC({ S, v, sites: [wazoSite(v, wz.el), { id: 'yealink', title: `Yealink ${phone.model}`, url: `http://${phone.ip}`, el: yw.el, match: (u) => u === cleanUrl(phone.ip) }] });
  Object.assign(st, { pbx, phone, tel, yw });
  const m = machines(S, [{ id: 'tel', label: `☎️ Poste ${de(v.me.first)}`, el: tel.el }, { id: 'pc', label: '💻 Ton PC', el: pc.el }], first);
  return m.el;
}
const reg = (st) => !!st.pbx?.regOf(st.phone);
const ywCoach = (e, v, st, S) => {
  if (e.type === 'web-go' && e.ok && e.site === 'yealink' && !webOk(e.via, v.route)) { S.coach(v.route === 'clic' ? 'Ça marche aussi ! Aujourd’hui, on passe par Edge et la barre d’adresse.' : 'Ça marche aussi ! Aujourd’hui, on passe par ⊞ + R.'); return true; }
  if (e.type === 'web-go' && !e.ok && /^\d/.test(e.url)) { S.coach('Rien à cette adresse : relis l’IP sur le téléphone (État).'); return true; }
  if (e.type === 'yw-login' && !e.ok) { S.coach('Identifiants de la page web : admin / admin.'); return true; }
  return false;
};

// ========== 2. La page web du téléphone ==========
const web = mission({
  id: 'telephonie-z4-web', island: 'telephonie', zone: 4, n: 2, minutes: 9,
  title: 'La fiche d’identité du téléphone',
  words: ['firmware', 'mac'],
  variant: () => vY(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: `TEL-${v.me.ext}`, category: 'Téléphonie › Inventaire', subject: 'Inventaire des téléphones', message: `Pour l’inventaire, j’ai besoin de la version du firmware et de l’adresse MAC du téléphone ${de(v.me.first)}. Sans aller dans son bureau : passe par la page web du téléphone.`, short: 'Ouvrir la page web du téléphone, lire firmware et MAC.', solved: 'L’inventaire est rempli.' }),
  intro: () => '🧭 Chaque téléphone Yealink a un petit site web, comme une box Internet. On l’ouvre avec son adresse IP. On y voit (et règle) tout : compte, réseau, touches, firmware.',
  schema: (v, st) => ysch(v, st),
  kid: () => 'Chaque téléphone Yealink a une page web de réglages. On y accède avec son adresse IP, depuis son PC. On y lit le modèle, la version du logiciel et l’adresse MAC, utiles avant toute intervention. Le mot de passe d’usine doit être changé.',
  compare: () => [
    ['🌐', 'La page web', 'http://IP-du-téléphone, compte admin.'],
    ['💾', 'Le firmware', 'Le logiciel interne du téléphone, avec un numéro de version.'],
    ['🏷️', 'La MAC', 'Son identifiant unique.'],
  ],
  paths: () => [PATH_IP, PATH_WEB],
  notes: () => ['Compte par défaut : admin / admin. Dans une vraie entreprise, on le change (Wazo le fait par provisioning).'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le téléphone ${de(v.me.first)}, et ton PC`,
  sim(v, S) {
    const el = ySim(v, S);
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '📋 L’inventaire', questions: [{ q: 'Version du firmware :', a: [S.st.phone.fw], ph: '96.…', why: 'Page web › Status › Firmware.', ok: 'Oui.' }, { q: 'Adresse MAC :', a: [S.st.phone.mac, S.st.phone.mac.toLowerCase()], ph: '80:5E:…', why: 'Page web › Status.', ok: 'Oui.' }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (ywCoach(e, v, st, S)) return;
    if (e.type === 'ph-see' && e.key === 'ip' && !st.ip) { st.ip = true; S.coach('Note l’IP, puis passe sur « 💻 Ton PC ».'); }
    if (e.type === 'web-go' && e.ok && e.site === 'yealink') S.coach('Connecte-toi : admin / admin.');
    if (e.type === 'yw-login' && e.ok) { st.ok = true; S.coach('L’onglet « Status » (état) montre le firmware et la MAC.'); }
  },
  objectives: [{ text: 'Lis l’adresse IP du téléphone.', solution: (v) => (v.route === 'clic' ? 'Menu › État' : 'OK'), hints: ['Sur l’écran du téléphone.'], done: (e) => e.type === 'ph-see' && e.key === 'ip' }, webObj,
    { text: 'Connecte-toi à la page web.', solution: 'admin / admin', hints: ['admin / admin'], done: (e) => e.type === 'yw-login' && e.ok }, exObj('ask', 'Note le firmware et la MAC.', 'Page web › Status.')],
  quizzes: [{ after: 4, q: () => 'Pourquoi changer le mot de passe admin des téléphones ?', options: () => [{ t: 'N’importe qui du réseau pourrait changer le compte ou écouter', ok: true, f: 'Oui : admin/admin, tout le monde le connaît.' }, { t: 'Pour faire joli', f: 'Non : c’est la sécurité.' }] }],
  lesson: () => ['Page web : http://IP du téléphone.', 'admin / admin par défaut (à changer !).', 'Status : modèle, MAC, firmware.'],
  flemme: () => 'IP sur le téléphone → page web → Status.',
});

// ========== 3. Le provisioning ==========
const prov = mission({
  id: 'telephonie-z4-prov', island: 'telephonie', zone: 4, n: 3, minutes: 11,
  title: 'Le téléphone qui se configure tout seul',
  words: ['provisioning', 'mac'],
  variant: () => vY(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: `TEL-${v.me.ext}`, category: 'Téléphonie › Provisioning', subject: 'Il ne va pas chercher sa configuration', message: `Le téléphone ${de(v.me.first)} vient d’un autre site : il ne connaît pas l’adresse de NOTRE serveur de provisioning. Sa MAC est déjà associée à sa ligne dans Wazo. Donne-lui l’URL de provisioning (Wazo la montre dans « Périphériques »).`, short: 'Mettre l’URL de provisioning de Wazo dans la page web du téléphone.', solved: 'Le téléphone s’est configuré tout seul.' }),
  intro: () => '🧭 Le provisioning : le téléphone va chercher sa configuration sur un serveur (Wazo), en donnant sa MAC. Encore faut-il qu’il connaisse l’adresse du serveur : l’URL de provisioning.',
  schema: (v, st) => ysch(v, st),
  kid: () => 'Le provisioning permet à un téléphone de se configurer seul. Il contacte une adresse de serveur, donne sa MAC, et reçoit ses réglages. Si l’URL (l’adresse web) est celle d’un ancien site, le téléphone démarre mais n’a pas de numéro.',
  compare: (v) => [
    ['📦', 'Provisioning', 'Le téléphone télécharge sa configuration tout seul.'],
    ['📍', 'L’URL', `L’adresse du serveur : ${PROV}.`],
    ['🏷️', 'La MAC', 'Wazo sait quelle configuration donner à quelle MAC.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Lire l’URL', clic: ['Wazo › Périphériques'], raccourci: ['même chemin'] }, PATH_IP, PATH_WEB, { goal: 'Provisionner', clic: ['Settings › Auto Provision', 'Server URL', 'Auto Provision Now'], raccourci: ['même chemin'] }],
  notes: () => ['En vrai, le DHCP peut donner cette URL tout seul (option 66). Ici, on la tape.'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le téléphone ${de(v.me.first)}, et ton PC`,
  sim(v, S) { return ySim(v, S, { provisioned: false, provUrl: 'http://prov.ancien-site.local' }); },
  react(e, v, st, S) {
    if (ywCoach(e, v, st, S)) return;
    if (siteCoach(e, v, st, S, 'wazo', 'Wazo', 'Va dans « Périphériques » : l’URL de provisioning est écrite en haut.')) return;
    if (e.type === 'yw-login' && e.ok) S.coach('Onglet « Settings » › Auto Provision : la « Server URL » (adresse du serveur de provisioning).');
    if (e.type === 'yw-prov') { if (e.ok) { st.ok = true; S.coach('Configuration reçue ✓ Regarde le téléphone : il affiche son numéro.'); } else S.coach('Le serveur ne répond pas à cette adresse : recopie l’URL de Wazo exactement.'); }
  },
  objectives: [wzObj, { text: 'Trouve l’URL de provisioning dans Wazo.', solution: 'Wazo › Périphériques', hints: ['Page « Périphériques ».'], done: (e) => e.type === 'wz-page' && e.page === 'devices' }, webObj,
    { type: 'cmd', text: 'Mets l’URL de Wazo dans le téléphone et provisionne.', solution: `Settings › Auto Provision › Server URL : ${PROV} › Auto Provision Now`, hints: ['Onglet Settings › Auto Provision.'], done: (e, v, st) => e.type === 'yw-prov' && !!st.ok },
    { text: 'Vérifie sur le téléphone : il est enregistré.', solution: 'Onglet du téléphone', hints: ['Il affiche son numéro.'], done: (e, v, st) => e.type === 'machine' && e.m === 'tel' && reg(st) }],
  quizzes: [{ after: 4, q: () => 'Avec le provisioning, pour 50 nouveaux téléphones, on…', options: () => [{ t: 'Associe 50 MAC dans Wazo : les téléphones font le reste', ok: true, f: 'Oui : aucun réglage à la main sur les téléphones.' }, { t: 'Configure les 50 à la main', f: 'Non : c’est justement ce qu’on évite.' }] }],
  lesson: () => ['Provisioning = configuration automatique.', 'URL du serveur + MAC associée dans Wazo.', 'Page web › Settings › Auto Provision.'],
  flemme: () => `Settings › Auto Provision › ${PROV}.`,
});

// ========== 4. Le firmware ==========
const fw = mission({
  id: 'telephonie-z4-firmware', island: 'telephonie', zone: 4, n: 4, minutes: 10,
  title: 'La mise à jour du téléphone',
  words: ['firmware'],
  variant: () => vY(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: `TEL-${v.me.ext}`, category: 'Téléphonie › Firmware', subject: 'Mise à jour de sécurité', message: `Yealink a publié un nouveau firmware (correction de sécurité). Mets à jour le téléphone ${de(v.me.first)} (un T54W). Les fichiers sont sur ton PC… attention, il y en a plusieurs !`, short: 'Choisir le bon fichier (bon modèle, version plus récente) et mettre à jour.', solved: `Le téléphone est en ${NEWFW}.` }),
  intro: () => '🧭 Le firmware, c’est le système du téléphone. Pour le mettre à jour : le fichier du BON modèle, et une version PLUS RÉCENTE. Et on ne débranche jamais pendant la mise à jour !',
  schema: (v, st) => ysch(v, st),
  kid: () => 'Le firmware est le logiciel interne du téléphone. On le met à jour pour corriger des bugs ou des failles. Le fichier doit être prévu pour le modèle exact. Couper le courant pendant l’opération peut rendre le téléphone inutilisable.',
  compare: () => [
    ['🏷️', 'Le modèle', 'Le nom du fichier commence par le modèle (T54W-…).'],
    ['🔢', 'La version', 'On compare bloc par bloc, comme des nombres : 96.86.0.9 est plus ANCIENNE que 96.86.0.10 (9 < 10).'],
    ['🔌', 'Ne pas débrancher', 'Un firmware coupé en plein milieu peut « tuer » le téléphone.'],
  ],
  paths: () => [PATH_IP, PATH_WEB, { goal: 'Mettre à jour', clic: ['Settings › Upgrade', 'le fichier', 'Upgrade'], raccourci: ['même chemin'] }],
  notes: () => ['Compare les versions bloc par bloc, de gauche à droite : le premier bloc différent décide.'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le téléphone ${de(v.me.first)}, et ton PC`,
  sim(v, S) {
    const el = ySim(v, S);
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '💾 Quel fichier ?', cats: [{ id: 'ok', label: '✅ À installer' }, { id: 'no', label: '⛔ Pas ce fichier' }], items: [
      { t: `T54W-${NEWFW}.rom`, cat: 'ok', why: 'Bon modèle, version plus récente.' }, { t: 'T46U-108.86.0.45.rom', cat: 'no', why: 'Autre modèle (T46U).' }, { t: 'T54W-96.85.0.5.rom', cat: 'no', why: 'Version plus ANCIENNE.' }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (ywCoach(e, v, st, S)) return;
    if (e.type === 'yw-login' && e.ok) S.coach('Onglet « Settings » › Upgrade (mise à jour du firmware). Regarde bien les noms des fichiers.');
    if (e.type === 'yw-upgrade') { if (!e.ok) S.coach('Refusé : mauvais modèle.'); else if (e.older) S.coach(`Oups : ${e.fw} est PLUS ANCIEN. Recommence avec le bon fichier.`); else if (e.fw === NEWFW) { st.ok = true; S.coach(`Firmware ${NEWFW} ✓`); } }
  },
  objectives: [webObj, { type: 'cmd', text: 'Mets à jour avec le firmware le plus récent pour son modèle.', solution: `Settings › Upgrade › T54W-${NEWFW}.rom › Upgrade`, hints: ['Le fichier doit commencer par T54W.', 'Et la version doit être plus grande.'], done: (e, v, st) => e.type === 'yw-upgrade' && !!st.ok }, exObj('sort', 'Range les fichiers.', 'Seul T54W-96.86.0.100 est bon.')],
  quizzes: [{ after: 2, q: () => 'Pendant la mise à jour, l’utilisateur débranche le téléphone. Risque ?', options: () => [{ t: 'Le téléphone peut ne plus démarrer', ok: true, f: 'Oui : c’est pour ça qu’on prévient avant, et qu’on fait ça le soir.' }, { t: 'Aucun', f: 'Si, un vrai risque.' }] }],
  lesson: () => ['Firmware : bon modèle + version plus récente.', 'Comparer bloc par bloc.', 'Ne jamais débrancher pendant la mise à jour.'],
  flemme: () => `Page web › Settings › Upgrade › T54W-${NEWFW}.rom.`,
});

// ========== 5. Les touches BLF ==========
const blf = mission({
  id: 'telephonie-z4-blf', island: 'telephonie', zone: 4, n: 5, minutes: 11,
  title: 'Les petites lampes de l’accueil',
  words: ['blf'],
  variant() { const t = telVariant(); const me = pick(t.users.filter((u) => u.service === 'Accueil')); const watch = shuffle(t.users.filter((u) => u.service === 'Direction')).slice(0, 2); return { ...t, me, watch }; },
  ticket: (v) => ({ from: fname(v.me), service: 'Accueil', host: `TEL-${v.me.ext}`, category: 'Téléphonie › Touches', subject: 'Voir si la Direction est en ligne', message: `Bonjour, avant de passer un appel à ${v.watch.map((u) => u.first).join(' ou ')} (Direction), j’aimerais voir sur mon téléphone s’ils sont déjà en ligne, et les appeler d’un seul appui. C’est possible ?`, short: 'Deux touches BLF sur le téléphone de l’accueil.', solved: 'Les lampes BLF marchent.' }),
  intro: () => '🧭 Une touche BLF (Busy Lamp Field) est un voyant sur le téléphone : vert = le collègue est libre, rouge = occupé. Un appui = on l’appelle. On les règle dans la page web › Touches.',
  schema: (v, st) => ysch(v, st),
  kid: () => 'Une touche BLF (Busy Lamp Field) surveille le poste d’un collègue. Son voyant dit s’il est libre ou en ligne, et un appui l’appelle. Très utile à l’accueil avant de transférer un appel. Si le voyant reste éteint, le numéro surveillé est faux ou le poste est hors service.',
  compare: () => [
    ['🟢', 'Voyant vert', 'Le collègue est libre.'],
    ['🔴', 'Voyant rouge', 'Il est en ligne, ou en « ne pas déranger ».'],
    ['⚙️', 'Le réglage', 'Type BLF, valeur = son numéro, libellé = son prénom.'],
  ],
  paths: () => [PATH_IP, PATH_WEB, { goal: 'Régler les touches', clic: ['Touches', 'Type BLF', 'Value : numéro', 'Label', 'Confirm'], raccourci: ['même chemin'] }],
  notes: () => ['Les numéros des collègues : dans Wazo, ou l’annuaire.'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le téléphone de l’accueil (${v.me.first}), et ton PC`,
  sim(v, S) { return ySim(v, S, {}, { pbxSetup: (pbx) => { const u = pbx.users.find((x) => x.id === v.watch[1].id); if (u) u.dnd = true; } }); },
  react(e, v, st, S) {
    if (ywCoach(e, v, st, S)) return;
    if (siteCoach(e, v, st, S, 'wazo', 'Wazo', 'Utilisateurs : note les numéros de la Direction.')) return;
    if (e.type === 'yw-login' && e.ok) S.coach('Onglet « DSSKey » (les touches).');
    if (e.type === 'yw-dss-saved') { const ok = v.watch.every((u) => e.dss.some((d) => d.type === 'BLF' && d.value === String(u.ext))); if (ok) { st.ok = true; S.coach('Touches enregistrées ✓ Regarde le téléphone : deux lampes. Une est rouge : ce collègue est en « ne pas déranger ».'); } else S.coach('Il faut une touche BLF par personne, avec son numéro comme valeur.'); }
  },
  objectives: [webObj, { type: 'cmd', text: (v) => `Crée deux touches BLF : ${v.watch.map((u) => u.first).join(' et ')}.`, solution: (v) => `DSSKey › Line Key › BLF ${v.watch.map((u) => `${u.ext} (${u.first})`).join(', ')} › Confirm`, hints: ['Type : BLF.', 'Value : le numéro interne.'], done: (e, v, st) => e.type === 'yw-dss-saved' && !!st.ok },
    { text: 'Regarde les lampes sur le téléphone.', solution: 'Onglet du téléphone', hints: ['Les touches s’affichent sur l’écran.'], done: (e, v, st) => e.type === 'machine' && e.m === 'tel' && !!st.ok }],
  quizzes: [{ after: 3, q: (v) => `La lampe de ${v.watch[1].first} est rouge. Pourquoi ?`, options: () => [{ t: 'Il est en « ne pas déranger » (ou en ligne)', ok: true, f: 'Oui.' }, { t: 'Sa ligne est cassée', f: 'Non : une ligne cassée = lampe éteinte.' }] }],
  lesson: () => ['BLF = lampe d’occupation d’un collègue.', 'Page web › DSSKey › BLF + numéro.', 'Vert libre, rouge occupé, éteint = hors ligne.'],
  flemme: () => 'DSSKey › BLF › numéro.',
});

// ========== 6. La remise à zéro ==========
const reset = mission({
  id: 'telephonie-z4-reset', island: 'telephonie', zone: 4, n: 6, minutes: 9,
  title: 'Tout effacer avant de donner',
  words: ['provisioning'],
  variant: () => vY(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: `TEL-${v.me.ext}`, category: 'Téléphonie › Réinitialisation', subject: 'Un téléphone à réutiliser', message: `Le téléphone ${de(v.me.first)} part dans un autre service (son ancien propriétaire a changé de bureau). Remets-le aux paramètres d’usine, pour effacer son compte et ses touches.`, short: 'Réinitialiser le téléphone aux paramètres d’usine.', solved: 'Le téléphone est comme neuf.' }),
  intro: () => '🧭 La réinitialisation d’usine efface tout : compte SIP, touches, URL de provisioning, mot de passe admin. On la fait avant de donner un téléphone à quelqu’un d’autre (ou quand on a perdu le mot de passe admin).',
  schema: (v, st) => ysch(v, st),
  kid: () => 'Avant de donner un téléphone à une autre personne, on le remet aux réglages d’usine. Sinon, il garde l’ancien numéro, le répertoire et l’historique des appels. Il se comporte ensuite comme un téléphone neuf, à configurer.',
  compare: () => [
    ['🧽', 'Réinitialiser', 'Efface tous les réglages et les données.'],
    ['📱', 'Par le téléphone', 'Menu › Paramètres › Paramètres avancés › Réinitialiser.'],
    ['🌐', 'Par la page web', 'Settings › Configuration › Reset to Factory Settings.'],
  ],
  paths: () => [{ goal: 'Réinitialiser', clic: ['sur le téléphone : Menu', 'Paramètres', 'Paramètres avancés › Réinitialiser', 'OK', 'Oui'], raccourci: ['page web du téléphone', 'Settings', 'Reset to Factory Settings'] }],
  notes: () => ['Sur les vrais Yealink, on peut aussi rester appuyé 10 s sur OK (attention : pas un appui court !).'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le téléphone ${de(v.me.first)}, et ton PC`,
  sim(v, S) {
    const el = ySim(v, S, { dss: [{ type: 'BLF', value: v.users[0].ext, label: v.users[0].first }] });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🧽 Effacé ou pas ?', cats: [{ id: 'del', label: '🧽 Effacé par la réinitialisation' }, { id: 'keep', label: '📌 Reste pareil' }], items: [
      { t: 'Le compte SIP', cat: 'del', why: 'Tout le paramétrage est effacé.' }, { t: 'Les touches BLF', cat: 'del', why: 'Effacées aussi.' }, { t: 'Le mot de passe admin', cat: 'del', why: 'Il revient à admin / admin.' }, { t: 'L’adresse MAC', cat: 'keep', why: 'Elle est gravée dans le téléphone.' }, { t: 'Le modèle (T54W)', cat: 'keep', why: 'Évidemment !' }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (ywCoach(e, v, st, S)) return;
    if (e.type === 'ph-settings') S.coach('Descends sur « Paramètres avancés › Réinitialiser », puis OK.');
    if (e.type === 'ph-resetq') S.coach('Le téléphone demande confirmation : touche « Oui » (sous l’écran).');
    if (e.type === 'ph-reset' || e.type === 'yw-reset') { st.ok = true; st.via = e.type === 'ph-reset' ? 'phone' : 'web'; S.coach('Réinitialisé ✓ Le téléphone redémarre, sans compte.'); }
  },
  objectives: [{ type: 'cmd', text: (v) => (v.route === 'clic' ? 'Réinitialise le téléphone par son menu.' : 'Réinitialise le téléphone par sa page web.'), solution: (v) => (v.route === 'clic' ? 'Menu › Paramètres › Paramètres avancés › Réinitialiser › OK › Oui' : 'Page web › Settings › Reset to Factory Settings'), hints: [(v) => (v.route === 'clic' ? 'Touche Menu, puis descends jusqu’à Paramètres.' : 'IP du téléphone, admin / admin, onglet Paramètres.')], done: (e, v) => (v.route === 'clic' ? e.type === 'ph-reset' : e.type === 'yw-reset') }, exObj('sort', 'Range : effacé ou pas ?', 'Compte, touches, mot de passe : effacés ; MAC et modèle : restent.')],
  quizzes: [{ after: 2, q: () => 'Le téléphone est associé (MAC) à une ligne dans Wazo. Après la réinitialisation…', options: () => [{ t: 'Il peut se reconfigurer par provisioning si on lui redonne l’URL (ou par DHCP)', ok: true, f: 'Oui : sa MAC n’a pas changé. Pense à changer l’association dans Wazo pour le nouveau propriétaire !' }, { t: 'Il est cassé', f: 'Non.' }] }],
  lesson: () => ['Réinitialiser avant de réutiliser.', 'Par le menu, ou par la page web.', 'La MAC ne change pas.'],
  flemme: () => 'Menu › Paramètres › Réinitialiser.',
});

// ========== 7. 👑 Boss : le téléphone d'occasion ==========
const boss = mission({
  id: 'telephonie-z4-boss', island: 'telephonie', zone: 4, n: 9, boss: true, minutes: 18,
  title: 'Le téléphone d’occasion',
  words: ['provisioning', 'firmware'],
  variant: () => vY(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: `TEL-${v.me.ext}`, category: 'Téléphonie › Occasion', subject: 'Un T54W racheté d’occasion', message: `On a racheté un T54W d’occasion pour ${v.me.first} ${v.me.last}. Sa MAC est déjà associée dans Wazo. Mais : le mot de passe admin de sa page web a été changé par l’ancien propriétaire, il pointe vers un autre serveur, et son firmware est vieux. Rends-le utilisable, et à jour (le firmware le plus récent est sur ton PC).`, short: 'Réinitialiser (par le téléphone), provisionner, mettre à jour.', solved: 'Le téléphone d’occasion marche comme un neuf.' }),
  intro: () => '👑 Le boss Yealink : le mot de passe admin est inconnu… Par où commencer ? Il y a UN réglage qu’on peut faire sans mot de passe.',
  schema: (v, st) => ysch(v, st),
  kid: () => 'Un téléphone récupéré d’un autre site a un mot de passe inconnu et une ancienne configuration. On le réinitialise depuis son menu, on lui donne l’adresse du serveur de configuration, puis on met son logiciel à jour.',
  compare: () => [
    ['🔒', 'Mot de passe inconnu', 'On réinitialise par le téléphone (pas besoin de mot de passe).'],
    ['📦', 'Provisioning', 'L’URL est dans Wazo › Périphériques.'],
    ['💾', 'Firmware', 'Le plus récent, pour le bon modèle.'],
  ],
  paths: () => [{ goal: 'Réinitialiser', clic: ['Menu', 'Paramètres', 'Paramètres avancés › Réinitialiser'], raccourci: ['même chemin (la page web est verrouillée)'] }, PATH_WEB],
  notes: () => ['Après la réinitialisation : admin / admin.'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le téléphone ${de(v.me.first)}, et ton PC`,
  sim(v, S) { return ySim(v, S, { provisioned: false, provUrl: 'http://prov.autre-entreprise.fr', adminPass: 'Zx!82kq', fw: '96.84.0.30' }); },
  react(e, v, st, S) {
    if (e.type === 'yw-login' && !e.ok) { S.coach('Mot de passe inconnu… Que peut-on faire SANS mot de passe, directement sur le téléphone ?'); return; }
    if (ywCoach(e, v, st, S)) return;
    if (e.type === 'ph-reset') S.coach('Réinitialisé ✓ Maintenant la page web accepte admin / admin.');
    if (e.type === 'yw-prov' && e.ok) S.coach('Provisionné ✓' + (st.phone.fw === NEWFW ? '' : ' Reste le firmware.'));
    if (e.type === 'yw-upgrade' && e.ok && e.older) S.coach('C’est une version plus ancienne !');
    if (['yw-prov', 'yw-upgrade', 'ph-boot'].includes(e.type)) { st.ok = reg(st) && st.phone.fw === NEWFW; if (st.ok) S.coach('Enregistré et à jour ✓'); }
  },
  objectives: [{ type: 'cmd', text: 'Rends la page web accessible.', solution: 'Menu › Paramètres › Paramètres avancés › Réinitialiser', hints: ['Le menu du téléphone ne demande pas de mot de passe.'], done: (e) => e.type === 'ph-reset' },
    { type: 'cmd', text: 'Enregistre le téléphone et mets-le à jour.', solution: `Page web : Settings › Auto Provision › ${PROV} › Auto Provision Now ; Settings › Upgrade › T54W-${NEWFW}.rom › Upgrade`, hints: ['Settings : Auto Provision, puis firmware.'], done: (e, v, st) => ['yw-prov', 'yw-upgrade'].includes(e.type) && !!st.ok }],
  quizzes: [{ after: 2, q: () => 'Pourquoi réinitialiser un téléphone d’occasion, même s’il « marche » ?', options: () => [{ t: 'On ne sait pas ce que l’ancien propriétaire a réglé (mots de passe, serveurs…)', ok: true, f: 'Oui : on repart d’une base propre.' }, { t: 'Ce n’est pas utile', f: 'Si : c’est une question de sécurité.' }] }],
  lesson: () => ['Occasion : réinitialiser d’abord.', 'Puis provisioning et firmware.', 'Menu du téléphone = pas de mot de passe.'],
  flemme: () => 'Réinitialiser, provisionner, firmware.',
});

export const TEL_Z4 = [web, prov, fw, blf, reset, boss];
