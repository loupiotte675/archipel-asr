// Île Téléphonie · Zone 7 · Qualité des appels : les codecs (488), la voix hachée (journal des appels : gigue, perte),
// le son à sens unique (SIP ALG du routeur), et le boss « l'agence n'entend rien ».
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { yealink, wazoPortal } from '../sim/phone.js';
import { cleanUrl } from '../sim/browser.js';
import { telVariant, telPbx, telPC, wazoSite, machines, siteObj, siteCoach, exObj, fname, deskPhone, WAZO, PATH_WAZO } from './telephonie-common.js';
import { de } from './common.js';
import { h, pick, shuffle, rint } from '../ui.js';

const wzObj = siteObj('wazo', 'Wazo', `https://${WAZO}`);
const wzCoach = (e, v, st, S, hello) => siteCoach(e, v, st, S, 'wazo', 'Wazo', hello);
const G711 = 'G.711 (alaw)';
const EXT = '04 72 18 33 50';
const gwOf = (v) => v.gw || `${v.net}.1`;
const qsch = (v, st, l2 = '') => callSchema({ phones: [{ name: v.me ? v.me.first : 'Poste', l1: v.me?.ext || '', state: st.ok ? 'ok' : 'bad', link: 'ok' }], wazo: { l1: WAZO, l2, state: st.ok ? 'ok' : 'neutral' }, trunk: st.ok ? 'ok' : 'bad', ext: { name: 'Un client', l1: EXT, state: st.ok ? 'ok' : 'neutral' }, flow: 'outgoing' });

// Une ligne du journal des appels (CDR).
const cdrRow = (o) => ({ time: o.time, from: o.from, to: o.to, dur: o.dur || `${rint(1, 9)} min ${rint(10, 59)} s`, codec: o.codec || G711, loss: o.loss ?? (rint(0, 4) / 10), jitter: o.jitter ?? rint(3, 12), rtt: o.rtt ?? rint(20, 60), oneWay: o.oneWay || null, mos: o.mos ?? +(4.1 + rint(0, 3) / 10).toFixed(1) });
const TIMES = ['09:12', '09:47', '10:05', '10:31', '11:02', '11:40', '14:15', '14:58', '15:26', '16:09'];

// Petite page d'administration du routeur (le SIP ALG).
function routerSite(v, S, st) {
  const gw = gwOf(v);
  const el = h('div', { class: 'wz' });
  const draw = () => {
    const box = h('input', { type: 'checkbox', checked: st.alg });
    el.replaceChildren(h('div', { class: 'wz-top' }, h('span', { class: 'wz-logo' }, '⇄'), h('b', {}, 'Routeur · administration'), h('span', { class: 'wz-mut' }, gw)),
      h('div', { class: 'wz-page' }, h('h2', {}, 'Pare-feu › Options avancées'),
        h('div', { class: 'wz-kv' }, h('span', {}, 'NAT'), h('b', {}, 'activé'), h('span', {}, 'Adresse publique'), h('b', {}, '82.65.140.21')),
        h('label', { class: 'wcheck' }, box, ' SIP ALG (« aide » SIP : réécrit les adresses dans les messages SIP)'),
        h('p', { class: 'wz-mut' }, 'Les autres options ne concernent pas la téléphonie.'),
        h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { st.alg = box.checked; S.emit('rt-saved', { alg: st.alg }); el.querySelector('.wz-page').append(h('p', { class: 'wz-ok' }, '✔ Enregistré.')); } }, 'ENREGISTRER'))));
  };
  draw();
  return { id: 'routeur', title: 'Routeur', url: `http://${gw}`, el, match: (u) => u === cleanUrl(gw) };
}

// PC (Wazo, et le routeur si router) + téléphone de v.me. Les appels vers l'extérieur passent par checkOut.
function qSim(v, S, { router = false, setup, cdr = [] } = {}) {
  const st = S.st;
  const pbx = telPbx(v);
  pbx.cdr = cdr;
  setup?.(pbx, st);
  st.pbx = pbx;
  const call = pbx.call;
  pbx.call = (p, raw) => {
    const r = call(p, raw);
    if (!r.ok || r.kind !== 'external') return r;
    const codecs = pbx.trunk.codecs || [G711, 'G.729'];
    if (st.opCodecs && !codecs.some((c) => st.opCodecs.includes(c))) return { ok: false, kind: 'external', reason: 'codec', text: 'Échec : 488 Not Acceptable Here (aucun codec en commun avec l’opérateur)' };
    if (router && st.alg) return { ok: false, kind: 'external', reason: 'oneway', text: `Connecté avec ${raw.trim()}… mais tu n’entends RIEN (le client t’entend, toi non)` };
    return r;
  };
  const wz = wazoPortal({ S, pbx });
  const sites = [wazoSite(v, wz.el)];
  const favs = [{ label: 'Wazo', url: `https://${WAZO}` }];
  if (router) { sites.push(routerSite(v, S, st)); favs.push({ label: 'Routeur', url: `http://${gwOf(v)}` }); }
  const pc = telPC({ S, v, sites, favorites: favs });
  const tabs = [{ id: 'pc', label: '💻 Ton PC', el: pc.el }];
  if (v.me) { const p = deskPhone(v.me); pbx.phones.push(p); const y = yealink({ S, phone: p, pbx }); tabs.push({ id: 'tel', label: `☎️ Poste ${de(v.me.first)}`, el: y.el }); }
  return machines(S, tabs, 'pc').el;
}
const extCall = (e) => e.type === 'ph-call' && /^0\d{9}$/.test(String(e.num || '').replace(/\s/g, ''));

// ========== 1. Les codecs ==========
const codecs = mission({
  id: 'telephonie-z7-codecs', island: 'telephonie', zone: 7, n: 1, minutes: 12,
  title: 'Erreur 488',
  words: ['codec'],
  variant() { const t = telVariant(); return { ...t, me: pick(t.users), op: pick([[G711], [G711, 'G.722']]) }; },
  ticket: (v) => ({ from: fname(v.me), service: v.me.service, host: `TEL-${v.me.ext}`, category: 'Téléphonie › Appels sortants', subject: 'Impossible d’appeler l’extérieur', message: `Depuis le changement d’opérateur, impossible d’appeler un client : le téléphone affiche « 488 ». Les appels internes marchent. Un client à rappeler : ${EXT}.`, short: 'Comparer les codecs du trunk avec ceux de l’opérateur, corriger, tester.', solved: 'Les appels sortants marchent.' }),
  intro: (v) => `🧭 Un CODEC, c’est la « langue » dans laquelle la voix est transformée en données. Les deux côtés doivent en avoir au moins une en commun. Le nouvel opérateur a écrit : « Codecs acceptés : ${v.op.join(', ')} ».`,
  schema: (v, st) => qsch(v, st, 'codecs ?'),
  kid: () => 'Un codec est la méthode utilisée pour transformer la voix en données. Les deux côtés doivent en avoir au moins un en commun. Sinon, l’appel est refusé avec l’erreur 488. Cela arrive souvent après un changement d’opérateur.',
  compare: () => [
    ['🗣️', 'G.711', 'La voix « normale » du téléphone : 64 kbit/s, partout accepté.'],
    ['🗜️', 'G.729', 'Voix compressée : 8 kbit/s, pour les petites connexions.'],
    ['🎧', 'G.722', 'La voix HD (plus claire).'],
    ['❌', '488', '« Pas de codec en commun » : l’appel est refusé.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Les codecs du trunk', clic: ['Interconnexions', 'le trunk', 'Codecs', 'Codec préféré', 'ENREGISTRER'], raccourci: ['même chemin'] }],
  notes: () => ['Le message de l’opérateur est dans l’intro de la mission (relis-la).', 'Teste ensuite depuis son téléphone : le numéro du client.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC, et le téléphone du demandeur',
  sim(v, S) {
    const el = qSim(v, S, { setup: (pbx, st) => { pbx.trunk.codecs = ['G.729']; st.opCodecs = v.op; } });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🗣️ Quel codec ?', cats: [{ id: '711', label: '🗣️ G.711' }, { id: '729', label: '🗜️ G.729' }, { id: '722', label: '🎧 G.722' }], items: [
      { t: '64 kbit/s, accepté par tous les opérateurs', cat: '711', why: 'La référence du téléphone.' }, { t: 'Une agence avec une toute petite connexion', cat: '729', why: 'Compressé : 8 kbit/s.' }, { t: 'Voix HD entre deux postes internes', cat: '722', why: 'Plus clair, souvent en interne.' }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Interconnexions › le trunk : regarde ses codecs.')) return;
    if (e.type === 'wz-trunk-saved') { if (e.trunk.codecs.some((c) => v.op.includes(c))) { st.set = true; S.coach(`Codec commun ✓ (${e.trunk.codecs[0]} en préféré). Teste depuis son téléphone : ${EXT}.`); } else S.coach(`Toujours aucun codec en commun avec l’opérateur (${v.op.join(', ')}).`); }
    if (extCall(e)) { if (e.res.ok) { st.ok = true; S.coach('Ça sonne chez le client ✓'); } else if (e.res.reason === 'codec') S.coach('488 : toujours pas de codec en commun.'); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Ajoute au trunk un codec accepté par l’opérateur.', solution: (v) => `Interconnexions › trunk › ☑ ${v.op[0]} › Codec préféré : ${v.op[0]} › ENREGISTRER`, hints: ['Les codecs sont dans la fiche du trunk.', (v) => `L’opérateur accepte : ${v.op.join(', ')}.`], done: (e, v, st) => e.type === 'wz-trunk-saved' && !!st.set },
    { text: 'Teste : appelle le client depuis son téléphone.', solution: `☎️ ${EXT.replace(/\s/g, '')} › Envoyer`, hints: ['Onglet ☎️.'], done: (e, v, st) => extCall(e) && !!st.ok },
    exObj('sort', 'Range les codecs.', 'G.711 = partout ; G.729 = petite connexion ; G.722 = HD.')],
  quizzes: [{ after: 4, q: () => 'Les appels internes marchaient, pas les externes. Pourquoi ?', options: () => [{ t: 'Entre postes, Wazo trouve un codec commun ; avec l’opérateur, non', ok: true, f: 'Oui : le problème était seulement sur le trunk.' }, { t: 'Les téléphones étaient en panne', f: 'Non : l’interne marchait.' }] }],
  lesson: () => ['Codec = langue de la voix.', '488 = aucun codec commun.', 'Trunk › Codecs : au moins un en commun avec l’opérateur.'],
  flemme: () => 'Trunk › Codecs : celui de l’opérateur.',
});

// ========== 2. La voix hachée ==========
const hachee = mission({
  id: 'telephonie-z7-hachee', island: 'telephonie', zone: 7, n: 2, minutes: 12,
  title: 'Une voix de robot',
  words: ['gigue', 'qos'],
  variant() {
    const t = telVariant(); const [me, o1, o2] = shuffle(t.users); const jit = rint(55, 95); const loss = rint(4, 9);
    const rows = TIMES.slice(0, 7).map((time, i) => (i % 3 === 1 ? cdrRow({ time, from: me.ext, to: i === 4 ? EXT : o1.ext, jitter: jit + rint(-4, 4), loss, mos: +(2.9 + rint(0, 4) / 10).toFixed(1) }) : cdrRow({ time, from: (i % 2 ? o1 : o2).ext, to: i % 2 ? o2.ext : EXT })));
    return { ...t, me, rows, jit };
  },
  ticket: (v) => ({ from: fname(v.me), service: v.me.service, host: `TEL-${v.me.ext}`, category: 'Téléphonie › Qualité', subject: 'Ma voix est hachée', message: 'Bonjour, mes clients disent que ma voix est hachée, comme un robot, avec des mots qui manquent. Pas tout le temps : surtout l’après-midi, quand mon PC télécharge les mises à jour. Mon téléphone est branché derrière mon PC.', short: 'Lire le journal des appels, trouver la mesure mauvaise, et la cause.', solved: 'Cause trouvée : la voix n’est pas prioritaire.' }),
  intro: () => '🧭 Wazo garde un journal de chaque appel, avec sa qualité : paquets perdus, gigue (irrégularité), latence, et une note (MOS sur 5). On compare les mauvais appels aux bons.',
  schema: (v, st) => qsch({ ...v, me: v.me }, st, 'journal'),
  kid: () => 'Une voix hachée vient presque toujours du réseau, pas du téléphone. Des paquets se perdent, arrivent en retard ou de façon irrégulière. Le journal d’appels donne les chiffres. La solution passe par la priorité de la voix (QoS) ou une connexion moins chargée.',
  compare: () => [
    ['📦', 'Perte', 'Paquets de voix perdus : des mots qui manquent (bien : < 1 %).'],
    ['〰️', 'Gigue', 'Les paquets arrivent à intervalles irréguliers : voix métallique ou saccadée (bien : < 30 ms).'],
    ['⏱️', 'Latence', 'Le temps d’arrivée : on se coupe la parole (bien : < 150 ms).'],
    ['⭐', 'MOS', 'Note de qualité, de 1 à 5. Sous 3,6, les gens se plaignent.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Le journal', clic: ['Journaux d’appels', 'un appel en rouge'], raccourci: ['même chemin'] }],
  notes: () => ['Compare un appel mauvais (rouge) avec un bon : quelle mesure change ?'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const el = qSim({ ...v, me: null }, S, { cdr: v.rows });
    const ex = exercises(S, [
      { id: 'read', kind: 'ask', title: '🔎 Lis le journal', intro: 'Ouvre un appel en rouge dans le journal des appels de Wazo.', questions: [
        { q: 'Quel poste passe tous les appels mauvais ?', a: (t) => t.replace(/\D/g, '') === v.me.ext, sol: v.me.ext, ph: 'un numéro de poste', why: 'Regarde la colonne « De » des appels en rouge.', ok: 'C’est bien le demandeur.' },
        { q: 'Combien de millisecondes de gigue (à peu près) sur ces appels ?', a: (t) => Math.abs(+t.replace(/\D/g, '') - v.jit) <= 6, sol: `environ ${v.jit}`, ph: 'un nombre', why: 'Ouvre un appel rouge : ligne « Gigue ».', ok: 'Bien plus que 30 ms : c’est trop.' }] },
      { id: 'cause', kind: 'choose', title: '🧠 La cause', questions: [
        { q: 'Le téléphone est branché derrière le PC, qui télécharge l’après-midi. Que faire ?', options: [{ t: 'Donner la priorité à la voix : VLAN voix + QoS (DSCP 46) sur le switch', ok: true, f: 'Oui : la voix passe devant les téléchargements (île Téléphonie, zone 1).' }, { t: 'Changer le téléphone', f: 'Non : le téléphone n’y est pour rien.' }, { t: 'Changer de codec', f: 'Non : le problème, ce sont les paquets qui arrivent mal, pas la langue.' }] }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Menu « Journaux d’appels ».')) return;
    if (e.type === 'wz-cdr-open') { if (e.call.mos < 3.6) { st.seen = true; S.coach('Un appel rouge ✓ Regarde quelles lignes sont rouges, et qui appelait.'); } else S.coach('Celui-ci est bon (vert). Ouvre un appel en rouge pour comparer.'); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Ouvre un appel mauvais dans le journal.', solution: 'Journaux d’appels › un appel avec une note en rouge', hints: ['Menu « Journaux d’appels ».'], done: (e, v, st) => e.type === 'wz-cdr-open' && !!st.seen },
    exObj('read', 'Lis les mesures.', (v) => `Poste ${v.me.ext}, gigue ≈ ${v.jit} ms.`),
    exObj('cause', 'Trouve la cause.', 'VLAN voix + QoS.')],
  quizzes: [{ after: 4, q: () => 'Une gigue de 80 ms et 5 % de perte. Le MOS sera…', options: () => [{ t: 'Mauvais (moins de 3,6)', ok: true, f: 'Oui : les gens se plaignent.' }, { t: 'Très bon', f: 'Non : 30 ms et 1 % sont les limites.' }] }],
  lesson: () => ['Journaux d’appels : perte, gigue, latence, MOS.', 'Gigue/perte = réseau chargé.', 'Solution : VLAN voix + QoS.'],
  flemme: () => 'Journal › appel rouge › gigue.',
});

// ========== 3. Le son à sens unique ==========
const oneway = mission({
  id: 'telephonie-z7-sensunique', island: 'telephonie', zone: 7, n: 3, minutes: 13,
  title: 'Je ne l’entends pas',
  words: ['sipalg', 'nat'],
  variant() {
    const t = telVariant(); const me = pick(t.users);
    const rows = TIMES.slice(3, 8).map((time, i) => cdrRow({ time, from: (i % 2 ? me : t.users[0]).ext, to: EXT, oneWay: 'le client entend, le poste n’entend rien', mos: 1.0 }));
    return { ...t, me, rows };
  },
  ticket: (v) => ({ from: fname(v.me), service: v.me.service, host: `TEL-${v.me.ext}`, category: 'Téléphonie › Pas de son', subject: 'Je n’entends pas mes clients', message: `Depuis le remplacement du routeur hier, quand j’appelle un client (par exemple ${EXT}), il m’entend, mais moi je n’entends rien ! En interne, tout marche.`, short: 'Voir le « sens unique » dans le journal, couper le SIP ALG du routeur, tester.', solved: 'Le son passe dans les deux sens.' }),
  intro: () => '🧭 Son dans un seul sens = la voix (RTP) ne trouve pas le chemin du retour. Cause n°1 : le SIP ALG du routeur, une « aide » qui réécrit mal les adresses. On le désactive.',
  schema: (v, st) => qsch(v, st, 'sens unique'),
  kid: () => 'Entendre d’un seul côté veut dire que la voix (RTP) ne trouve pas le chemin du retour. Le routeur fait du NAT : l’extérieur ne voit qu’un seul numéro, comme avec un standard téléphonique. La fonction SIP ALG essaie d’adapter les messages SIP, mais elle les abîme souvent. On la désactive.',
  compare: () => [
    ['🔁', 'NAT', 'Le routeur remplace les adresses privées par une seule adresse publique.'],
    ['⚙️', 'SIP ALG', 'Une option du routeur qui modifie les messages SIP. Les fabricants de téléphonie conseillent souvent de la couper.'],
    ['🔇', 'Sens unique', 'Le symptôme typique : un seul côté entend.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Le routeur', clic: ['Edge', 'favori Routeur', 'Pare-feu', '☐ SIP ALG', 'ENREGISTRER'], raccourci: ['⊞ + R', 'http://(passerelle)', 'même page'] }],
  notes: () => ['L’adresse du routeur : la passerelle du réseau (ipconfig sur ton PC).', 'Recommandation de Wazo et de 3CX : SIP ALG désactivé.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC, et le téléphone du demandeur',
  sim(v, S) { S.st.alg = true; return qSim(v, S, { router: true, cdr: v.rows }); },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Journaux d’appels : ouvre un appel récent.')) return;
    if (e.type === 'wz-cdr-open' && e.call.oneWay) { st.seen = true; S.coach('« Seulement dans un sens » ✓ Le coupable classique : le SIP ALG du routeur. Ouvre la page du routeur.'); }
    if (e.type === 'web-go' && e.ok && e.site === 'routeur') S.coach('Voici le routeur. Il faut DÉSACTIVER le SIP ALG (décocher la case), puis ENREGISTRER.');
    if (e.type === 'rt-saved') S.coach(e.alg ? 'Le SIP ALG est toujours activé.' : 'SIP ALG désactivé ✓ Teste un appel vers l’extérieur depuis son téléphone.');
    if (extCall(e)) { if (e.res.ok) { st.ok = true; S.coach('On entend le client ✓'); } else if (e.res.reason === 'oneway') S.coach('Toujours rien à entendre : regarde le routeur.'); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Trouve l’appel « à sens unique » dans le journal.', solution: 'Journaux d’appels › un appel › Voix reçue : seulement dans un sens', hints: ['Menu « Journaux d’appels ».'], done: (e, v, st) => e.type === 'wz-cdr-open' && !!st.seen },
    { type: 'cmd', text: 'Désactive le SIP ALG du routeur.', solution: (v) => `Edge › http://${gwOf(v)} › ☐ SIP ALG › ENREGISTRER`, hints: ['L’adresse du routeur = la passerelle.', 'Un favori « Routeur » existe dans Edge.'], done: (e, v, st) => e.type === 'rt-saved' && !st.alg },
    { text: 'Teste : appelle le client depuis son téléphone.', solution: `☎️ ${EXT.replace(/\s/g, '')} › Envoyer`, hints: ['Onglet ☎️.'], done: (e, v, st) => extCall(e) && !!st.ok }],
  quizzes: [{ after: 4, q: () => 'Un seul côté entend. Ton premier suspect ?', options: () => [{ t: 'Le NAT / SIP ALG du routeur', ok: true, f: 'Oui : la voix ne trouve pas le chemin du retour.' }, { t: 'Le micro du téléphone', f: 'Non : le client, lui, entend bien.' }] }],
  lesson: () => ['Sens unique = RTP perdu au retour.', 'Coupable n°1 : SIP ALG.', 'Désactiver, puis tester.'],
  flemme: () => 'Routeur › SIP ALG : désactivé.',
});

// ========== 4. 👑 Boss : l'agence n'entend rien ==========
const boss = mission({
  id: 'telephonie-z7-boss', island: 'telephonie', zone: 7, n: 9, boss: true, minutes: 18,
  title: 'Le nouveau routeur, le nouvel opérateur',
  words: ['codec', 'sipalg', 'gigue'],
  variant() {
    const t = telVariant(); const me = pick(t.users); const op = [G711];
    const rows = [cdrRow({ time: '09:02', from: t.users[1].ext, to: t.users[2].ext }), cdrRow({ time: '09:30', from: me.ext, to: EXT, oneWay: 'le client entend, le poste n’entend rien', mos: 1.0 })];
    return { ...t, me, op, rows };
  },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: 'Wazo', category: 'Téléphonie › Qualité', subject: 'Le week-end de travaux', message: `Ce week-end on a changé le routeur ET l’opérateur (qui n’accepte que ${v.op.join(', ')}). Lundi matin, deux plaintes : « impossible d’appeler, ça affiche 488 », et « hier soir, j’appelais et je n’entendais rien ». Répare tout et teste un appel vers ${EXT} depuis le poste ${de(v.me.first)}.`, short: 'Codecs du trunk + SIP ALG : réparer, puis tester.', solved: 'Les appels sortants marchent, dans les deux sens.' }),
  intro: () => '👑 Le boss de la qualité : deux pannes en même temps. Un symptôme, une cause : 488 = codec, sens unique = SIP ALG.',
  schema: (v, st) => qsch(v, st),
  kid: () => 'Après un changement de routeur et d’opérateur, deux pannes apparaissent. L’erreur 488 vient des codecs du trunk. Le son dans un seul sens vient du routeur. Chaque symptôme désigne un équipement différent.',
  compare: () => [
    ['❌', '488', 'Codec : trunk.'],
    ['🔇', 'Sens unique', 'SIP ALG : routeur.'],
    ['🤖', 'Voix hachée', 'Gigue / perte : QoS.'],
    ['🔁', 'Écho', 'Souvent la latence, ou un haut-parleur trop fort.'],
  ],
  paths: () => [PATH_WAZO],
  notes: () => ['Il faut un appel qui passe ET où l’on entend : les deux pannes doivent être réparées.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC, et le téléphone du demandeur',
  sim(v, S) {
    S.st.alg = true;
    const el = qSim(v, S, { router: true, cdr: v.rows, setup: (pbx, st) => { pbx.trunk.codecs = ['G.729', 'Opus']; st.opCodecs = v.op; } });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🩺 Symptôme → cause', cats: [{ id: 'codec', label: '🗣️ Codec' }, { id: 'nat', label: '🔀 NAT / SIP ALG' }, { id: 'net', label: '📦 Réseau chargé (QoS)' }], items: [
      { t: 'Erreur 488 Not Acceptable Here', cat: 'codec', why: 'Aucune langue commune.' }, { t: 'Un seul côté entend', cat: 'nat', why: 'La voix ne retrouve pas le chemin.' }, { t: 'Voix de robot l’après-midi', cat: 'net', why: 'Gigue et perte quand le réseau est chargé.' }, { t: 'L’appel coupe après 30 secondes pile', cat: 'nat', why: 'Un classique du NAT : les messages SIP ne reviennent pas.' }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Deux pannes : le trunk (Wazo) et le routeur.')) return;
    if (e.type === 'wz-trunk-saved') S.coach(e.trunk.codecs.some((c) => v.op.includes(c)) ? 'Codec commun ✓' : 'Toujours aucun codec commun avec l’opérateur.');
    if (e.type === 'rt-saved') S.coach(e.alg ? 'Le SIP ALG est toujours activé.' : 'SIP ALG désactivé ✓');
    if (extCall(e)) { if (e.res.ok) { st.ok = true; S.coach('Ça sonne, et on s’entend ✓'); } else S.coach(e.res.reason === 'codec' ? '488 : le codec d’abord.' : e.res.reason === 'oneway' ? 'Ça passe, mais sans son : le routeur maintenant.' : e.res.text); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Répare le codec et le SIP ALG, puis teste un appel.', solution: (v) => `Wazo › trunk › ☑ ${G711} ; Routeur http://${gwOf(v)} › ☐ SIP ALG ; ☎️ ${EXT.replace(/\s/g, '')}`, hints: ['488 = codec du trunk.', 'Sens unique = SIP ALG du routeur.'], done: (e, v, st) => extCall(e) && !!st.ok },
    exObj('sort', 'Range les symptômes.', '488 = codec ; un seul côté / 30 s = NAT ; robot = réseau.')],
  quizzes: [{ after: 2, q: () => 'Un collègue entend de l’écho de sa propre voix. Première chose à vérifier ?', options: () => [{ t: 'Le volume du haut-parleur / du casque chez l’autre, et la latence', ok: true, f: 'Oui : l’écho vient souvent du son qui ressort dans le micro d’en face.' }, { t: 'Le SIP ALG', f: 'Non, ça c’est le sens unique.' }] }],
  lesson: () => ['488 = codec.', 'Sens unique = SIP ALG.', 'Haché = gigue/perte → QoS.', 'Écho = latence / haut-parleur.'],
  flemme: () => 'Codec + SIP ALG.',
});

export const TEL_Z7 = [codecs, hachee, oneway, boss];
