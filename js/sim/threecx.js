// Simulateur de la console web 3CX (version 20, en français) : utilisateurs (postes), téléphones, groupes d'appels,
// trunks SIP (Voix & Chat) avec leurs numéros SDA, règles sortantes, application mobile. Même idée que Wazo, autre interface.
// tcx = { host, exts: [{ num, first, last, email, mac, welcome, app }], phones: [{ mac, model }], groups: [{ name, num, strategy, members: [num] }],
//         trunk: { name, provider, host, user, secret, dids: [] } | null, op: { host, user, secret }, inbound: [{ name, did, dest }], outbound: [{ name, prefix, trunk }] }
// Et aussi : sbcs [{ name, ip, pub, up, latency }], dects [{ name, model, mac, ip, sbc, up, slots: [num…] }], queues [{ num, name, dept, strategy, ring, max, members, dests: { none, closed, pause, holiday } }],
//         ivrs [{ num, name, dept, sound, next }], depts [{ name, hours: ['09:00', '18:00'], pause: ['12:30', '14:00'], holidays: [{ name, kind, date, end, yearly, all, from, to, prompt }] }], allow [{ ip, name }], cdr
//         un poste peut avoir : status, fwd { delay, noans: { ext, int }, busy: { ext, int } }, off (téléphone éteint), sbc, dept, dect.
// Destinations : ext:201, group:600, queue:801, ivr:804, vm:201, out:0612345678, '' = terminer l'appel.
// Évènements en plus : tcx-queue-saved, tcx-hol-saved, tcx-hol-del, tcx-fwd-saved, tcx-status, tcx-sbc-open, tcx-dect-open, tcx-dect-saved, tcx-phone-act, tcx-allow-saved, tcx-ivr-saved
// Évènements : tcx-page, tcx-user-created, tcx-user-open, tcx-phone-linked, tcx-welcome, tcx-qr, tcx-group-saved, tcx-trunk-saved, tcx-in-saved, tcx-out-saved
import { h, wait } from '../ui.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const input = (value = '', o = {}) => h('input', { class: 'win-in', value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...o });
const sel = (opts, val) => h('select', { class: 'win-in' }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(val) }, t)));
const num = (t) => String(t || '').replace(/[\s.\-]/g, '');
const fullName = (u) => `${u.first} ${u.last}`;
const PROVIDERS = [['generic', 'Opérateur SIP générique'], ['telenuage', 'TéléNuage (France)'], ['ligneverte', 'LigneVerte Pro (France)']];
const STRATS = ['Sonner tous', 'Chasse (dans l’ordre)', 'Au hasard'];

export function makeTcx(o) {
  const t = { exts: [], phones: [], groups: [], inbound: [], outbound: [], trunk: null, sbcs: [], dects: [], queues: [], ivrs: [], depts: [], allow: [], cdr: [], ...o };
  if (!t.depts.length) t.depts.push({ name: 'Entreprise', hours: ['09:00', '18:00'], pause: ['12:30', '14:00'], holidays: [] });
  t.trunkState = () => (!t.trunk ? 'none' : t.trunk.host.toLowerCase() !== t.op.host.toLowerCase() ? 'dns' : t.trunk.user === t.op.user && t.trunk.secret === t.op.secret ? 'ok' : 'auth');
  t.trunkOk = () => t.trunkState() === 'ok';
  t.ext = (n) => t.exts.find((x) => String(x.num) === num(n));
  t.queue = (n) => t.queues.find((x) => String(x.num) === num(n));
  t.ivr = (n) => t.ivrs.find((x) => String(x.num) === num(n));
  t.dept = (n) => t.depts.find((x) => x.name === n) || t.depts[0];
  t.sbc = (n) => t.sbcs.find((x) => x.name === n);
  t.dectOf = (u) => t.dects.find((d) => d.slots.map(String).includes(String(u.num)));
  // Un téléphone est vert s'il est allumé, et si le SBC de son site (et sa base DECT) sont en marche.
  t.up = (u) => { if (!u || u.off) return false; if (u.sbc && t.sbc(u.sbc)?.up === false) return false; const d = t.dectOf(u); if (d) return d.up !== false && t.sbc(d.sbc)?.up !== false && !u.lost; return !!u.mac || !!u.app; };
  t.fwd = (u) => (u.fwd ||= { delay: 30, noans: { ext: `vm:${u.num}`, int: `vm:${u.num}` }, busy: { ext: `vm:${u.num}`, int: `vm:${u.num}` } });
  t.state = (d, when) => {
    if (!d || !when) return 'open';
    const iso = when.iso || '', md = iso.slice(5);
    const f = (d.holidays || []).find((x) => { const ok = x.kind === 'period' ? iso >= x.date && iso <= x.end : x.yearly ? md === x.date.slice(5) : iso === x.date; return ok && (x.all || (when.time >= x.from && when.time < x.to)); });
    if (f) return 'holiday';
    if (['sam', 'dim'].includes(when.day) || when.time < d.hours[0] || when.time >= d.hours[1]) return 'closed';
    return d.pause && when.time >= d.pause[0] && when.time < d.pause[1] ? 'pause' : 'open';
  };
  t.group = (n) => t.groups.find((x) => String(x.num) === num(n));
  t.destLabel = (d) => { const [k, n] = String(d || '').split(':'); if (k === 'ext') { const u = t.ext(n); return u ? `Utilisateur ${n} (${fullName(u)})` : `Utilisateur ${n} (n’existe pas)`; } if (k === 'group') { const g = t.group(n); return g ? `Groupe d’appel ${g.name} (${n})` : `Groupe d’appel ${n} (n’existe pas)`; } if (k === 'queue') { const q = t.queue(n); return q ? `File d’attente ${q.name} (${n})` : `File d’attente ${n} (n’existe pas)`; } if (k === 'ivr') { const q = t.ivr(n); return q ? `Répondeur numérique ${q.name} (${n})` : `Répondeur ${n} (n’existe pas)`; } if (k === 'out') return `Numéro externe ${n}`; if (k === 'busy') return 'Envoyer occupé'; if (k === 'vm') return `Messagerie vocale du ${n}`; return 'Terminer l’appel'; };
  Object.defineProperty(t, 'dids', { get: () => t.trunk?.dids || [] });
  // Même forme que Wazo (pour le portable de test).
  t.incoming = (raw, answer, opts = {}) => {
    const n = num(raw), steps = [];
    if (!t.dids.map(num).includes(n)) return { ok: false, steps: [['📵', 'Ce numéro n’arrive sur aucun trunk du 3CX.']] };
    if (!t.trunkOk()) return { ok: false, steps: [['📵', 'Ça ne sonne pas : le trunk SIP n’est pas enregistré.']] };
    steps.push(['☁️', 'L’opérateur fait passer l’appel au 3CX.']);
    const r = t.inbound.find((x) => num(x.did) === n);
    if (!r) return { ok: false, steps: [...steps, ['🤷', 'Ce numéro SDA n’est assigné à rien (Voix & Chat › trunk › Numéros SDA) : 3CX ne sait pas où l’envoyer.']] };
    steps.push(['📋', `Numéro SDA « ${r.name} » assigné à : ${t.destLabel(r.dest)}.`]);
    const res = { ok: true, rule: r, ...t.route(r.dest, answer, opts, steps, 0), steps };
    t.cdr.unshift({ did: raw, when: opts.when, steps, reached: res.reached });
    return res;
  };
  t.route = (dest, answer, opts, steps, depth) => {
    const [k, d] = String(dest || '').split(':');
    if (depth > 6) { steps.push(['🔁', 'L’appel tourne en rond, puis il est coupé.']); return { reached: 'loop' }; }
    const suite = (x) => t.route(x, answer, opts, steps, depth + 1);
    if (k === 'vm') { const u = t.ext(d); steps.push(['📼', `Messagerie de ${u ? fullName(u) : d}.`]); return { reached: 'vm', ext: u }; }
    if (k === 'out') { steps.push(['📲', `Renvoi vers le numéro externe ${d}.`]); return { reached: 'external', to: d }; }
    if (k === 'busy') { steps.push(['📵', 'L’appelant entend « occupé ».']); return { reached: 'busy' }; }
    if (k === 'ivr') { const i = t.ivr(d); if (!i) { steps.push(['🤷', 'Ce répondeur n’existe pas.']); return { reached: 'none' }; } steps.push(['🎙️', `Répondeur « ${i.name} » : message ${i.sound}.`]); return i.next ? suite(i.next) : { reached: 'ivr', ivr: i }; }
    if (k === 'ext') {
      const u = t.ext(d); if (!u) { steps.push(['🤷', 'Ce poste n’existe pas.']); return { reached: 'none' }; }
      if (!t.up(u) || u.status === 'dnd') { steps.push(['📴', u.status === 'dnd' ? `${fullName(u)} est en « Ne pas déranger ».` : `${fullName(u)} : téléphone non enregistré.`]); return suite(t.fwd(u).busy.ext); }
      steps.push(['☎️', `Ça sonne chez ${fullName(u)}.`]);
      if (answer) { steps.push(['✅', `${u.first} décroche.`]); return { reached: 'ext', ext: u }; }
      return suite(t.fwd(u).noans.ext);
    }
    if (k === 'group') {
      const g = t.group(d); if (!g) { steps.push(['🤷', 'Ce groupe n’existe pas.']); return { reached: 'none' }; }
      const on = g.members.map((m) => t.ext(m)).filter((u) => t.up(u));
      steps.push(['🔔', on.length ? `Groupe « ${g.name} » (${g.strategy}) : ça sonne chez ${on.map((u) => u.first).join(', ')}.` : `Groupe « ${g.name} » : aucun téléphone.`]);
      if (answer && on.length) { steps.push(['✅', `${on[0].first} décroche.`]); return { reached: 'group', group: g }; }
      steps.push(['📵', 'Personne ne décroche.']); return { reached: 'none', group: g };
    }
    if (k === 'queue') {
      const q = t.queue(d); if (!q) { steps.push(['🤷', 'Cette file n’existe pas.']); return { reached: 'none' }; }
      const e = t.state(t.dept(q.dept), opts.when), mot = { closed: 'bureau fermé', pause: 'pause', holiday: 'jour férié' }[e];
      if (e !== 'open') { steps.push(['🕘', `File « ${q.name} » : ${mot}.`]); return suite(q.dests[e]); }
      const on = q.members.map((m) => t.ext(m)).filter((u) => t.up(u) && !['absent', 'dnd'].includes(u.status));
      steps.push(['🎵', on.length ? `File « ${q.name} » : musique, et ça sonne chez ${on.map((u) => u.first).join(', ')}.` : `File « ${q.name} » : aucun agent joignable.`]);
      if (answer && on.length) { steps.push(['✅', `${on[0].first} décroche.`]); return { reached: 'queue', queue: q }; }
      return suite(q.dests.none);
    }
    steps.push(['📵', 'L’appel s’arrête.']); return { reached: 'none' };
  };
  // Appel sortant depuis un poste : quelle règle sortante s'applique ?
  t.outgoing = (to) => {
    const n = num(to);
    if (!t.trunkOk()) return { ok: false, text: 'Le trunk n’est pas enregistré.' };
    const r = t.outbound.find((x) => n.startsWith(x.prefix));
    return r ? { ok: true, rule: r, text: `Règle « ${r.name} » › sort par ${t.trunk.name}.` } : { ok: false, text: 'Aucune règle sortante ne correspond : l’appel est refusé.' };
  };
  return t;
}

// Menu « Admin » de 3CX V20 : les vrais noms, dans le vrai ordre.
const NAV = [['dash', '📊', 'Dashboard'], ['users', '👤', 'Utilisateurs'], ['voice', '🌐', 'Voix & Chat'], ['phones', '☎️', 'Téléphones'], ['out', '⬆️', 'Règles sortantes'], ['depts', '🏢', 'Départements'], ['hours', '🕘', 'Heures de bureau'], ['calls', '📞', 'Traitement des appels'],
  ['reports', '📄', 'Rapports'], ['events', '🕓', 'Journal des événements'], ['rec', '⏺️', 'Enregistrements'], ['backup', '💾', 'Sauvegarde'], ['integ', '🧩', 'Intégrations'], ['adv', '⚙️', 'Avancé'], ['sys', '🔧', 'Système']];
// La barre noire de gauche (partie « utilisateur » du client web).
const BAR = [['👥', 'Équipe'], ['📞', 'Appels'], ['💬', 'Chat'], ['▦', 'Panneau'], ['📇', 'Contacts'], ['📼', 'Messagerie vocale'], ['🎥', 'Réunion'], ['⚙️', 'Réglages']];
const UTABS = [['gen', 'Général'], ['talk', '3CX Talk'], ['fwd', 'Transfert d’appels'], ['plan', 'Planifier'], ['phone', 'Téléphone IP'], ['blf', 'BLF'], ['vm', 'Messagerie vocale'], ['view', 'Visualiser'], ['opt', 'Options']];
const MODELS = ['Yealink T54W (Testé par 3CX)', 'Yealink T46U (Testé par 3CX)', 'Yealink T46S (Obsolète)', 'Fanvil X4U (Testé par 3CX)'];
const STATUTS = [['dispo', 'Disponible'], ['absent', 'Absent'], ['dnd', 'Ne pas déranger'], ['c1', 'Custom 1'], ['c2', 'Custom 2']];
const QSTRATS = ['1 à 1 dans l’ordre', 'Sonne tous', '1 à 1 au hasard', 'Round-robin', 'Temps d’attente le plus long', 'Temps de parole le plus court', 'Agent avec le moins d’appels répondus', 'Trois agents au hasard', 'Trois agents dans l’ordre'];
const dateFr = (iso) => { const [a, m, j] = iso.split('-'); return `${+j} ${['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][m - 1]} ${a}`; };
const macKey = (m) => String(m || '').replace(/[^0-9a-f]/gi, '').toUpperCase();

export function threecx({ S, tcx, validate = {} }) {
  const el = h('div', { class: 'wz tcx' });
  const main = h('div', { class: 'tx-page' });
  const navEl = h('div', { class: 'tx-nav' });
  let page = 'dash', form = null, cur = null, utab = 'gen', ttab = 'gen', note = null;
  const row = (cls, cells, onclick) => h(onclick ? 'button' : 'div', { class: 'wz-row ' + cls, type: onclick ? 'button' : null, onclick }, cells.map((c) => h('span', {}, c)));
  const field = (t, x, sub) => h('label', { class: 'wz-f' }, h('span', {}, t), x, sub ? h('small', {}, sub) : null);
  const err = () => h('p', { class: 'wz-err' });
  const go = (p) => { page = p; form = null; cur = null; note = null; sbc = null; base = null; saveTab = null; dep = null; htab = 'h'; sub = null; ivrF = null; qF = null; S.emit('tcx-page', { page: p }); draw(); };
  const gold = (t, onclick, o = {}) => h('button', { class: 'tx-btn' + (o.dim ? ' dim' : ''), type: 'button', onclick }, t);
  // En-tête d'une page de la console : titre (avec « ← » pour revenir) + « Aide ⓘ ».
  const head = (title, back, save) => h('div', { class: 'tx-head' }, back ? h('button', { class: 'tx-back', type: 'button', title: 'Retour', onclick: back }, '←') : null, h('h2', {}, title), save ? h('button', { class: 'tx-btn', type: 'button', onclick: save }, '💾 Sauvegarder') : null, h('span', { class: 'tx-help' }, 'Aide ⓘ'));
  const search = (list) => { const q = input('', { placeholder: 'Rechercher…', 'aria-label': 'Rechercher' }); q.addEventListener('input', () => { const t = q.value.toLowerCase(); list.querySelectorAll('.wz-row:not(.head)').forEach((r) => { r.style.display = r.textContent.toLowerCase().includes(t) ? '' : 'none'; }); }); return h('label', { class: 'tx-search' }, '🔍', q); };
  const table = (cls, cols, rows, empty) => h('div', { class: 'wz-list tx-list' }, row('head ' + cls, cols), rows.length ? rows : h('div', { class: 'wz-empty' }, empty));
  const libre = (t) => h('p', { class: 'wz-mut small' }, t || 'Cette mission n’a pas besoin de ce réglage : tu peux regarder, il ne change rien.');
  const coche = (t, on, o = {}) => h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', checked: on, ...o }), ` ${t}`);
  const dotOf = (u) => dot(!tcx.up(u) ? 'off' : u.status === 'dnd' ? 'dnd' : u.status === 'absent' ? 'abs' : 'on');
  const dot = (c) => h('i', { class: 'tx-dot ' + c });
  const STATE = { ok: h('span', { class: 'wz-ok' }, '● Enregistré'), dns: h('span', { class: 'wz-bad' }, '● Échec d’enregistrement : hôte introuvable (DNS)'), auth: h('span', { class: 'wz-bad' }, '● Échec d’enregistrement : 403 Forbidden'), none: h('span', { class: 'wz-mut' }, '— aucun trunk') };
  const st = () => STATE[tcx.trunkState()].cloneNode(true);
  const destOpts = () => [['', 'Non assigné (terminer l’appel)'], ...tcx.queues.map((q) => [`queue:${q.num}`, `File d’attente ${q.name} (${q.num})`]), ...tcx.groups.map((g) => [`group:${g.num}`, `Groupe d’appel ${g.name} (${g.num})`]), ...tcx.ivrs.map((q) => [`ivr:${q.num}`, `Répondeur numérique ${q.name} (${q.num})`]), ...tcx.exts.map((u) => [`ext:${u.num}`, `Utilisateur ${u.num} (${fullName(u)})`]), ...tcx.exts.map((u) => [`vm:${u.num}`, `Messagerie vocale du ${u.num}`])];

  // Une destination, comme dans la console : une liste, et un champ en plus pour « Numéro externe ».
  function destCtl(val, label) {
    const ext = String(val || '').startsWith('out:');
    const s = sel([['', 'Terminer l’appel'], ['busy:', 'Envoyer occupé'], ['out', 'Numéro externe'], ...destOpts().slice(1)], ext ? 'out' : val || ''), n = input(ext ? val.slice(4) : '', { inputmode: 'tel', placeholder: '01 23 45 67 89', 'aria-label': `Numéro externe · ${label}` });
    const box = h('div', { class: 'tx-dest' }, s, n); n.hidden = !ext; s.setAttribute('aria-label', label); s.onchange = () => { n.hidden = s.value !== 'out'; };
    return { el: h('div', { class: 'wz-f' }, h('span', {}, label), box), get: () => (s.value === 'out' ? (/^0\d{9}$/.test(num(n.value)) ? `out:${num(n.value)}` : null) : s.value) };
  }
  function dash() {
    const kv = (list) => h('div', { class: 'tx-kv' }, list.flatMap(([k, x]) => [h('span', {}, k), h('b', {}, x)]));
    return [head('Dashboard'), h('div', { class: 'tx-card' }, h('h3', {}, 'ⓘ Informations système'), kv([['Édition', 'PRO · 8 appels simultanés'], ['Version', '20.0 Update 10'], ['3CX FQDN', tcx.host], ['Ports', 'SIP 5060 · SIPS 5061 · Tunnel 5090 · Média 9000-10999'], ['Appels actifs', '0 / 8'], ['Utilisateur/Ext', `${tcx.exts.length} / 60`], ['Trunk SIP', st()]])),
      h('div', { class: 'tx-card' }, h('h3', {}, '⚙️ Maintenance du système'), kv([['Mises à jour disponibles', h('span', { class: 'tx-tag' }, 'À JOUR')], ['Firmware de téléphone IP', h('span', { class: 'tx-tag' }, 'À JOUR')], ['Sauvegarde automatique', h('span', { class: 'tx-tag ok' }, 'ACTIVÉ')]]))];
  }
  function users() {
    if (form === 'add') return addUser();
    if (cur) return user();
    const list = table('t4', ['Utilisateur', 'Email', 'Extension', 'Téléphone IP'], tcx.exts.slice().sort((a, b) => a.num - b.num).map((u) => row('t4', [h('span', {}, dotOf(u), ` ${u.last.toUpperCase()}, ${u.first} `, h('small', { class: 'wz-mut' }, '(Utilisateur)')), u.email || '—', String(u.num), u.mac ? h('code', {}, u.mac) : h('span', { class: 'wz-mut' }, '—')], () => { cur = u; utab = 'gen'; S.emit('tcx-user-open', { ext: u }); draw(); })), 'Aucun utilisateur.');
    return [head('Utilisateurs'), h('div', { class: 'tx-bar' }, gold('＋ Ajouter un utilisateur', () => { form = 'add'; S.emit('tcx-user-add'); draw(); }), gold('✎ Modifier', null, { dim: true }), gold('🗑 Supprimer', null, { dim: true }), gold('⬆ Importer', null, { dim: true }), gold(`⬇ Exporter (${tcx.exts.length})`, null, { dim: true }), gold('🔐 2FA', null, { dim: true }), gold('M365', null, { dim: true }), gold('Google', null, { dim: true }), gold('⧉ Copier', null, { dim: true }), gold('↻ Réinitialiser', null, { dim: true })),
      search(list), list, h('p', { class: 'wz-mut small' }, 'La couleur devant le nom : vert = disponible, orange = absent, rouge = ne pas déranger, gris = non enregistré.')];
  }
  function addUser() {
    const f = { num: input('', { inputmode: 'numeric', 'aria-label': 'Extension' }), first: input('', { 'aria-label': 'Prénom' }), last: input('', { 'aria-label': 'Nom' }), email: input('', { inputmode: 'email', 'aria-label': 'Adresse e-mail' }) };
    const msg = err();
    const save = () => {
      const u = { num: num(f.num.value), first: f.first.value.trim(), last: f.last.value.trim(), email: f.email.value.trim().toLowerCase(), mac: null };
      if (!/^\d{3,4}$/.test(u.num)) { msg.textContent = 'Le numéro d’extension fait 3 ou 4 chiffres.'; return; }
      if (tcx.ext(u.num) || tcx.group(u.num)) { msg.textContent = `Le numéro ${u.num} est déjà utilisé.`; S.emit('tcx-user-bad', { err: 'taken' }); return; }
      if (!u.first || !u.last) { msg.textContent = 'Prénom et nom obligatoires.'; return; }
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(u.email)) { msg.textContent = 'Adresse e-mail invalide.'; return; }
      const bad = validate.user?.(u);
      if (bad) { msg.textContent = bad; S.emit('tcx-user-bad', { err: bad }); return; }
      tcx.exts.push(u); form = null; cur = u; utab = 'gen'; draw(); S.emit('tcx-user-created', { ext: u });
    };
    return [head('Ajouter un utilisateur', () => { form = null; draw(); }, save), h('div', { class: 'tx-tabs' }, h('button', { type: 'button', class: 'on' }, 'Général')),
      h('div', { class: 'wz-form tx-form' }, field('Extension *', f.num, 'Non modifiable après la création.'), field('Prénom *', f.first), field('Nom *', f.last), field('Adresse e-mail *', f.email, 'Le message de bienvenue (identifiants, appli) part à cette adresse.')), msg];
  }
  function user() {
    const u = cur;
    const tabs = h('div', { class: 'tx-tabs' }, UTABS.map(([k, t]) => h('button', { type: 'button', class: k === utab ? 'on' : '', onclick: () => { utab = k; saveTab = null; note = null; fst = cur.status || 'dispo'; S.emit('tcx-utab', { tab: k }); draw(); } }, t)));
    let body;
    if (utab === 'gen') {
      body = [h('div', { class: 'tx-kv' }, ...[['Extension', u.num], ['Prénom', u.first], ['Nom', u.last], ['Adresse e-mail', u.email || '—'], ['Mobile', u.mobile || '—'], ['Identifiant appelant sortant', u.cid || tcx.dids[0] || '—'], ['Rôle', u.role || 'Utilisateur'], ['Appartenance au département principal', u.dept || tcx.depts[0].name], ['Numéro(s) SDA assigné(s)', tcx.inbound.filter((x) => x.dest === `ext:${u.num}`).map((x) => x.did).join(', ') || '—']].flatMap(([k, x]) => [h('span', {}, k), h('b', {}, String(x))])),
        h('div', { class: 'brow' }, gold('✉️ Envoyer le message de bienvenue', () => { if (!u.email) return; u.welcome = true; S.emit('tcx-welcome', { ext: u }); note = `✉️ Message de bienvenue envoyé à ${u.email} (identifiants, lien du client web et de l’appli).`; draw(); })),
        h('h3', {}, '📱 Application 3CX (Android, iOS, Windows)'), h('p', { class: 'small' }, 'L’appli 3CX et le softphone sur PC : le poste dans la poche. Pas de réglages à taper : la personne scanne son QR code personnel.'),
        h('div', { class: 'brow' }, gold('▦ Afficher le QR code de configuration', () => { u.qr = true; S.emit('tcx-qr', { ext: u }); draw(); })),
        u.qr ? h('div', { class: 'tcx-qr' }, h('div', { class: 'qr' }), h('p', {}, `À scanner avec l’appli 3CX sur le portable de ${u.first} : le poste ${u.num} s’y configure tout seul. Ce code est personnel : ne l’envoie à personne d’autre.`)) : null];
    } else if (utab === 'phone') {
      const p = tcx.phones.find((x) => x.mac === u.mac);
      if (form === 'cfg') {
        const model = sel(MODELS.map((m) => [m, m]), MODELS[0]), mac = input('', { placeholder: '000000000ABC', 'aria-label': 'Adresse MAC' }), msg = err();
        body = h('div', { class: 'tx-dialog' }, h('div', { class: 'tx-dhead' }, h('b', {}, 'Configurer votre téléphone'), h('button', { type: 'button', onclick: () => { form = null; draw(); } }, '✕')),
          h('p', { class: 'small' }, 'Sélectionnez un téléphone et entrez l’adresse MAC. Si votre téléphone n’est pas listé ici, sélectionnez l’option pour configurer le téléphone manuellement.'),
          field('Modèle de téléphone', model), field('Adresse MAC ⓘ', mac), msg,
          h('div', { class: 'brow end' }, gold('Suivant', () => {
            const k = macKey(mac.value);
            if (k.length !== 12) { msg.textContent = 'Adresse MAC invalide : 12 caractères (0-9, A-F).'; return; }
            const ph = tcx.phones.find((x) => macKey(x.mac) === k);
            if (!ph) { msg.textContent = 'Aucun téléphone avec cette adresse MAC ne s’est présenté au 3CX (voir Téléphones). Vérifie l’étiquette.'; S.emit('tcx-phone-bad', { mac: mac.value }); return; }
            const other = tcx.exts.find((x) => x !== u && x.mac === ph.mac);
            if (other) { msg.textContent = `Ce téléphone est déjà attribué à l’extension ${other.num}.`; return; }
            u.mac = ph.mac; form = null; S.emit('tcx-phone-linked', { ext: u, mac: u.mac }); draw();
          })));
      } else body = [p ? h('div', { class: 'wz-list tx-list' }, row('head t3', ['Modèle', 'Adresse MAC', 'État']), row('t3', [p.model, h('code', {}, p.mac), h('span', { class: 'wz-ok' }, '● Provisionné')])) : h('p', { class: 'wz-mut' }, 'Aucun téléphone IP pour cet utilisateur.'),
        h('div', { class: 'brow' }, p ? gold('Retirer le téléphone', () => { u.mac = null; S.emit('tcx-phone-linked', { ext: u, mac: null }); draw(); }) : gold('Configurer un téléphone', () => { form = 'cfg'; draw(); })),
        h('p', { class: 'small' }, '3CX envoie la configuration au téléphone reconnu par son adresse MAC (provisioning).')];
    } else body = autreOnglet(u);
    return [head(`Modifier l’utilisateur ${u.num}`, () => go('users'), () => { const g = saveTab; if (g && g() === false) return; saveTab = null; note = '✔ Sauvegardé.'; draw(); }), tabs, note ? h('p', { class: 'wz-ok' }, note) : null, h('div', { class: 'wz-sec' }, body)];
  }
  let fst = 'dispo';
  function autreOnglet(u) {
    if (utab === 'fwd') {
      const f = tcx.fwd(u), cur2 = u.status || 'dispo', mine = fst === cur2 || (fst === 'dispo' && !['absent', 'dnd', 'c1', 'c2'].includes(cur2));
      const side = h('div', { class: 'tx-side' }, [...STATUTS, ['exc', 'Exceptions'], ['boss', 'Patron-Secrétaire']].map(([k, t]) => h('button', { type: 'button', class: k === fst ? 'on' : '', onclick: () => { fst = k; draw(); } }, t)));
      if (['exc', 'boss'].includes(fst)) return h('div', { class: 'tx-split' }, side, h('div', {}, h('p', { class: 'small' }, fst === 'exc' ? 'Une règle par numéro d’appelant. Elle passe avant les renvois du statut.' : 'Les appels passent d’abord par la personne choisie.'), libre()));
      const src = mine ? f : { delay: 20, noans: { ext: `vm:${u.num}`, int: `vm:${u.num}` }, busy: { ext: `vm:${u.num}`, int: `vm:${u.num}` } };
      const delay = input(String(src.delay), { inputmode: 'numeric', 'aria-label': 'Délai de non réponse' }), a = destCtl(src.noans.ext, 'Non répondu · transférer les appels externes à'), b = destCtl(src.noans.int, 'Non répondu · transférer les appels internes à'), c = destCtl(src.busy.ext, 'Occupé ou non enregistré · transférer les appels externes à'), d = destCtl(src.busy.int, 'Occupé ou non enregistré · transférer les appels internes à'), msg = err();
      saveTab = () => { const v = [a, b, c, d].map((x) => x.get()); if (v.includes(null)) { msg.textContent = 'Numéro externe : 10 chiffres, sans indicatif.'; return false; } if (!(+delay.value >= 5 && +delay.value <= 120)) { msg.textContent = 'Le délai va de 5 à 120 secondes.'; return false; } if (mine) Object.assign(f, { delay: +delay.value, noans: { ext: v[0], int: v[1] }, busy: { ext: v[2], int: v[3] } }); setTimeout(() => S.emit('tcx-fwd-saved', { ext: u, fwd: f, status: fst, active: mine })); return true; };
      return h('div', { class: 'tx-split' }, side, h('div', { class: 'wz-form tx-form' }, h('p', { class: 'small' }, `Statut actuel de ${u.first} : `, h('b', {}, STATUTS.find(([k]) => k === cur2)?.[1]), mine ? '' : ' (tu règles un autre statut)'),
        h('h3', {}, 'Appels non répondus'), field('Délai de non réponse (secondes)', delay), a.el, b.el, h('h3', {}, 'Occupé ou non enregistré'), c.el, d.el, h('h3', {}, 'Options générales'), coche('Faire sonner mon mobile simultanément', false), coche('Accepter plusieurs appels', true), coche('Se déconnecter des files d’attente', fst !== 'dispo'), coche('Acceptez les appels des groupes d’appels', true), coche('Accepter les notifications PUSH', u.push !== false), msg));
    }
    if (utab === 'blf') return [h('p', { class: 'small' }, 'Les touches programmables du téléphone. Glisser la poignée pour changer l’ordre.'), ...Array.from({ length: 5 }, (_, i) => h('div', { class: 'tx-blf' }, h('span', {}, `⠿ ${i + 1}`), sel(['Blanc', 'Ligne', 'BLF', 'Raccourcis d’appel', 'Raccourcis d’appel personnalisé', 'Parking partagé', 'Connexion/déconnexion de l’agent', 'Changer de statut'].map((x) => [x, x]), i < 2 ? 'Ligne' : 'Blanc'))), libre()];
    if (utab === 'vm') return [coche('Activer la messagerie vocale', true), field('Langue des annonces', sel([['fr', 'French Prompts Set']], 'fr')), field('Numéro PIN', input('••••', { disabled: true })), field('Lire date/heure', sel([['n', 'Ne pas lire'], ['o', 'Lire en 24 heures']], 'n')), field('Options d’email', sel([['0', 'Aucune notification'], ['1', 'Envoyer l’e-mail en notification uniquement'], ['2', 'Envoyer le message vocal en pièce jointe']], '0')), coche('Désactiver l’authentification par code PIN', false), h('h3', {}, 'Annonce d’accueil'), h('div', { class: 'brow' }, gold('● Enregistrer', null, { dim: true }), gold('⬆ Téléverser (WAV)', null, { dim: true })), libre()];
    if (utab === 'view') return [h('p', { class: 'small' }, 'Ce que cette personne voit des autres départements.'), ...tcx.depts.flatMap((d) => [h('h3', {}, d.name), ...['Afficher mes appels', 'Voir la présence', 'Voir les appels', 'Opérations d’appels', 'Enregistrements et rapports'].map((x, i) => coche(x, i < 2))]), libre()];
    if (utab === 'opt') return [h('h3', {}, 'Enregistrer les appels'), sel([['0', 'Désactivé'], ['1', 'Enregistrer tous les appels'], ['2', 'Enregistrer les appels externes']], '0'), h('h3', {}, 'Restrictions'), coche('Désactiver l’extension', !!u.disabled), coche('Désactiver les appels externes', false), coche('Interdire à quiconque d’enregistrer vos appels', false), h('h3', {}, 'Options'), coche('Interdire l’utilisation de l’extension hors du réseau local (connexions distantes)', false), coche('Activer le Hot Desking', false), h('h3', {}, 'Microsoft 365'), coche('Autoriser la connexion avec Microsoft 365 (SSO)', false), coche('Synchroniser la présence Teams', false), libre()];
    if (utab === 'talk') return [h('p', { class: 'small' }, 'Un lien web pour qu’un client appelle ou écrive depuis son navigateur.'), h('div', { class: 'tx-kv' }, h('span', {}, 'Lien 3CX Talk'), h('code', {}, `https://${tcx.host}/${String(u.first).toLowerCase()}`)), libre()];
    return [h('p', { class: 'small' }, 'Changer de statut tout seul selon l’heure.'), h('h3', {}, 'Changement automatique de statut'), sel([['0', 'Désactivé'], ['1', 'Selon les heures du département'], ['2', 'Heures personnalisées']], '0'), libre()];
  }
  let saveTab = null, selPh = null;
  function phones() {
    const mine = tcx.phones.map((p) => ({ p, u: tcx.exts.find((x) => x.mac === p.mac) }));
    const act = (t, id) => h('button', { type: 'button', class: 'tx-lnk' + (selPh ? '' : ' off'), onclick: () => { if (!selPh) { note = 'Choisis d’abord un téléphone dans la liste.'; draw(); return; } const u = selPh; note = id === 'reboot' ? `↻ Redémarrage envoyé au téléphone de ${fullName(u)}.` : id === 'reprov' ? `⇢ Configuration renvoyée au téléphone de ${fullName(u)}.` : `⬆ Mise à jour du firmware demandée (${fullName(u)}).`; draw(); S.emit('tcx-phone-act', { act: id, ext: u, up: tcx.up(u) }); } }, t);
    const rows = [...mine.filter((x) => x.u), ...tcx.dects.flatMap((d) => d.slots.filter(Boolean).map((n) => ({ p: { mac: d.mac, model: d.model, ip: d.ip, fw: '103.83.0.109' }, u: tcx.ext(n) })).filter((x) => x.u))];
    const list = table('t4', ['Utilisateur', 'IP', 'Modèle', 'Firmware actuel'], rows.map(({ p, u }) => { const el2 = row('t4', [h('span', {}, dot(tcx.up(u) ? 'on' : 'ko'), ` ${fullName(u)} `, h('small', { class: 'wz-mut' }, `${u.num}${u.dept ? ` - ${u.dept}` : ''}`), h('small', { class: 'wz-mut' }, ` · ${p.mac}`)), tcx.up(u) ? p.ip || '192.168.20.51' : '-', p.model, tcx.up(u) ? p.fw || '96.86.0.70' : '-'], () => { selPh = selPh === u ? null : u; note = null; draw(); }); if (selPh === u) el2.classList.add('sel'); return el2; }), 'Aucun téléphone attribué.');
    const pnp = mine.filter((x) => !x.u);
    return [head('Téléphones'), h('div', { class: 'tx-bar' }, gold('⚙ Options', null, { dim: true }), gold('Firmware', null, { dim: true }), gold(`Téléphones PnP (${pnp.length})`, null, { dim: true }), gold('Téléphones en Hot Desking', null, { dim: true })),
      h('div', { class: 'tx-acts' }, act('↻ Redémarrer', 'reboot'), act('⇢ Reprovisionner', 'reprov'), act('⬆ Mettre à jour le firmware', 'fw')), h('div', { class: 'tx-chips' }, h('span', {}, 'Département: N’importe lequel'), h('span', {}, 'SBC: N’importe lequel'), h('span', {}, 'Statut: N’importe lequel')), note ? h('p', { class: 'wz-ok' }, note) : null, search(list), list,
      h('h3', {}, 'Téléphones PnP (vus sur le réseau, pas encore attribués)'), table('t3', ['Adresse MAC', 'Modèle', 'État'], pnp.map(({ p }) => row('t3', [h('code', {}, p.mac), p.model, h('span', { class: 'wz-mut' }, 'Nouveau')])), 'Aucun nouveau téléphone.')];
  }
  // ----- Voix & Chat : les trunks SIP, et leurs numéros SDA -----
  function voice() {
    if (form?.sda) return trunkForm(form.trunk);
    if (form) return trunkForm(form === 'add' ? null : form);
    if (sbc) return sbcPage();
    if (base) return dectPage();
    const t = tcx.trunk;
    const lignes = [...(t ? [row('t3', [h('span', {}, dot(tcx.trunkOk() ? 'on' : 'ko'), ` ${t.name} `, h('small', { class: 'wz-mut' }, '(Trunk)')), `${t.host} · ${t.dids.length} SDA`, st()], () => { form = t; ttab = 'gen'; S.emit('tcx-trunk-open'); draw(); })] : []),
      ...tcx.sbcs.map((b) => row('t3', [h('span', {}, dot(b.up ? 'on' : 'ko'), ` ${b.name} `, h('small', { class: 'wz-mut' }, '(3CX SBC)')), b.ip, h('span', { class: b.up ? 'wz-ok' : 'wz-bad' }, b.up ? '● Connecté' : '● Déconnecté')], () => { sbc = b; stab = 'gen'; S.emit('tcx-sbc-open', { sbc: b }); draw(); })),
      ...tcx.dects.map((d) => { const ok = d.up !== false && tcx.sbc(d.sbc)?.up !== false; return row('t3', [h('span', {}, dot(ok ? 'on' : 'ko'), ` ${d.name} `, h('small', { class: 'wz-mut' }, '(DECT)')), d.ip, h('span', { class: ok ? 'wz-ok' : 'wz-bad' }, ok ? '● Enregistrée' : '● Non enregistrée')], () => { base = d; stab = 'gen'; S.emit('tcx-dect-open', { dect: d }); draw(); }); })];
    const list = table('t3', ['Nom', 'Adresse', 'État'], lignes, 'Aucun trunk, SBC ou base DECT.');
    return [head('Voix & Chat'), h('div', { class: 'tx-bar' }, gold('＋ Ajouter un trunk', t ? null : () => { form = 'add'; ttab = 'gen'; S.emit('tcx-trunk-add'); draw(); }, { dim: !!t }), gold('＋ Ajouter une passerelle', null, { dim: true }), gold('＋ Ajouter la messagerie', null, { dim: true }), gold('＋ Ajouter un pont', null, { dim: true }), gold('＋ Ajouter un SBC', null, { dim: true }), gold('＋ Ajouter DECT / FXS', null, { dim: true })), search(list), list, h('p', { class: 'wz-mut small' }, 'Trunk = la ligne de l’opérateur. SBC = le relais installé dans un site. DECT = la base des combinés sans fil.')];
  }
  let sbc = null, base = null, stab = 'gen';
  const ptabs = (l) => h('div', { class: 'tx-tabs' }, l.map(([k, t]) => h('button', { type: 'button', class: k === stab ? 'on' : '', onclick: () => { stab = k; S.emit('tcx-stab', { tab: k }); draw(); } }, t)));
  const kvl = (l) => h('div', { class: 'tx-kv' }, l.flatMap(([k, x]) => [h('span', {}, k), h('b', {}, x)]));
  function sbcPage() {
    const b = sbc, n = tcx.exts.filter((u) => u.sbc === b.name || tcx.dectOf(u)?.sbc === b.name);
    return [head('Session Border Controller', () => { sbc = null; draw(); }, () => { note = '✔ Sauvegardé.'; draw(); }), h('div', { class: 'tx-bar' }, gold('⇢ Configuration Push', () => { note = b.up ? '✔ Configuration envoyée au SBC.' : '✖ Le SBC ne répond pas : rien n’a été envoyé.'; S.emit('tcx-sbc-push', { sbc: b }); draw(); })), ptabs([['gen', 'Général'], ['stat', 'Statistiques'], ['set', 'Réglages']]), note ? h('p', { class: b.up ? 'wz-ok' : 'wz-bad' }, note) : null,
      stab === 'gen' ? [kvl([['Nom', b.name], ['Limiter à', 'Sur tout le système']]), h('h3', {}, 'Informations de provisioning'), kvl([['URL de provisioning', `https://${tcx.host}`], ['ID de la clé d’authentification', '••••••••••••']]), h('h3', {}, 'Informations de connexion'), kvl([['IP locale', b.ip], ['IP publique', b.pub], ['Version', '18.1.36']])]
        : stab === 'stat' ? kvl([['Statut', h('span', { class: b.up ? 'wz-ok' : 'wz-bad' }, b.up ? 'Monter' : 'Descendre')], ['Temps de fonctionnement', b.up ? b.uptime || '41 jours' : '—'], ['Dernière connexion', b.up ? 'maintenant' : b.last || 'aujourd’hui, 08:12'], ['Téléphones en ligne', `${b.up ? n.filter((u) => tcx.up(u)).length : 0} / ${n.length}`], ['Latence', b.up ? `${b.latency || 24} ms` : '—'], ['Processeur', b.up ? '6 %' : '—'], ['Mémoire', b.up ? '31 %' : '—']]) : [coche('Utiliser TLS', true), field('Premier port audio RTP', input('20000')), coche('Activer le failover', false), field('Niveau de journalisation', sel([['1', 'Faible'], ['2', 'Moyen'], ['3', 'Verbeux']], '1')), libre()]];
  }
  function dectPage() {
    const d = base, opts = (v) => [['', '—'], ...tcx.exts.map((u) => [String(u.num), `${u.num}  ${u.last.toUpperCase()}, ${u.first}`])];
    const lignes = d.slots.map((n) => sel(opts(), n || '')), msg = err();
    const save = () => { if (stab !== 'usr') { note = '✔ Sauvegardé.'; draw(); return; } const v = lignes.map((x) => x.value), dup = v.find((x, i) => x && v.indexOf(x) !== i); if (dup) { msg.textContent = `L’extension ${dup} est déjà sur un autre combiné.`; return; } d.slots = v; note = '✔ Sauvegardé : 3CX envoie la configuration à la base.'; draw(); S.emit('tcx-dect-saved', { dect: d }); };
    return [head('Modifier la base DECT', () => { base = null; draw(); }, save), ptabs([['gen', 'Général'], ['usr', 'Utilisateurs']]), note ? h('p', { class: 'wz-ok' }, note) : null,
      stab === 'gen' ? [kvl([['Nom', d.name]]), h('h3', {}, 'Options de l’appareil'), kvl([['Langue', 'French'], ['Fuseau horaire', 'GMT+1 France (Paris)']]), h('h3', {}, 'Avancé'), kvl([['Lien de provisioning', `https://${tcx.host}/provisioning/…`], ['Adresse MAC', h('code', {}, d.mac)], ['Appareil routeur', d.sbc || '—']]), h('h3', {}, 'Console web de l’appareil'), kvl([['Nom d’utilisateur de la console web', 'admin'], ['Mot de passe de la console web', '••••••••••••']])]
        : [h('p', { class: 'small' }, 'Une ligne = un combiné (dans l’ordre de leur enregistrement sur la base).'), ...lignes.map((x, i) => h('div', { class: 'tx-blf' }, h('span', {}, `Combiné ${i + 1}`), x)), msg]];
  }
  function trunkForm(t) {
    const tabs = t ? h('div', { class: 'tx-tabs' }, [['gen', 'Général'], ['sda', 'Numéros SDA'], ['opt', 'Options']].map(([k, x]) => h('button', { type: 'button', class: k === ttab ? 'on' : '', onclick: () => { ttab = k; S.emit('tcx-ttab', { tab: k }); draw(); } }, x))) : null;
    const msg = err();
    if (t && ttab === 'sda') return [head(t.name, () => go('voice')), tabs, sdaTab(t)];
    if (t && ttab === 'opt') return [head(t.name, () => go('voice')), tabs, h('div', { class: 'tx-kv' }, h('span', {}, 'Nombre d’appels simultanés par trunk'), h('b', {}, '8'), h('span', {}, 'Permettre les appels entrants'), h('b', {}, '☑'), h('span', {}, 'Autoriser les appels sortants'), h('b', {}, '☑'))];
    const f = { provider: sel(PROVIDERS, t?.provider || 'generic'), name: input(t?.name || '', { 'aria-label': 'Nom du trunk' }), host: input(t?.host || '', { 'aria-label': 'Serveur' }), user: input(t?.user || '', { 'aria-label': 'ID d’authentification' }), secret: input(t?.secret || '', { type: 'password', 'aria-label': 'Mot de passe' }), dids: input((t?.dids || []).join(', '), { placeholder: '01 23 45 67 89, …', 'aria-label': 'Numéros SDA' }) };
    f.provider.addEventListener('change', () => { if (f.provider.value === 'telenuage') f.host.value = 'sip.telenuage.fr'; if (f.provider.value === 'ligneverte') f.host.value = 'sip.ligneverte-pro.fr'; });
    const save = async () => {
      const val = { provider: f.provider.value, name: f.name.value.trim(), host: f.host.value.trim(), user: f.user.value.trim(), secret: f.secret.value, dids: f.dids.value.split(',').map((x) => x.trim()).filter(Boolean) };
      if (!val.name || !val.host) { msg.textContent = 'Le nom et le serveur sont obligatoires.'; return; }
      if (val.dids.some((d) => !/^0\d{9}$/.test(num(d)))) { msg.textContent = 'Chaque numéro SDA doit faire 10 chiffres et commencer par 0.'; return; }
      tcx.trunk = t ? Object.assign(t, val) : val;
      put(main, h('p', { class: 'wz-mut' }, '⏳ Enregistrement auprès de l’opérateur…')); await wait(1000);
      form = tcx.trunk; ttab = 'gen'; note = null; draw(); S.emit('tcx-trunk-saved', { ok: tcx.trunkOk(), state: tcx.trunkState(), trunk: tcx.trunk });
    };
    return [head(t ? t.name : 'Ajouter un trunk', () => go('voice'), save), t ? h('div', { class: 'tx-bar' }, gold('Contrôler le trunk SIP', () => { note = tcx.trunkOk() ? '✔ Le trunk est enregistré chez l’opérateur.' : tcx.trunkState() === 'dns' ? `✖ Registration failed : l’hôte « ${t.host} » est introuvable (DNS).` : '✖ Registration failed : 403 Forbidden (identifiant ou mot de passe refusé).'; S.emit('tcx-trunk-check', { state: tcx.trunkState() }); draw(); })) : null, tabs,
      note ? h('p', { class: tcx.trunkOk() ? 'wz-ok' : 'wz-bad' }, note) : null,
      t ? h('p', {}, 'État : ', st()) : null,
      h('div', { class: 'wz-form tx-form' }, field('Sélectionner le fournisseur (modèle d’opérateur)', f.provider, 'Le modèle remplit les réglages techniques de l’opérateur.'), field('Nom du trunk', f.name), field('Registrar/Serveur/Passerelle (IP ou FQDN)', f.host), field('ID d’authentification', f.user), field('Mot de passe d’authentification', f.secret), t ? null : field('Numéros SDA', f.dids, 'Les numéros donnés par l’opérateur, séparés par des virgules. Ensuite : onglet « Numéros SDA ».')), msg];
  }
  // Onglet « Numéros SDA » du trunk : chaque numéro est « Assigné à » un utilisateur, un groupe… (remplace les règles entrantes).
  function sdaTab(t) {
    if (form?.sda) return sdaForm(t, form.sda);
    const add = input('', { inputmode: 'tel', placeholder: '01 23 45 67 89', 'aria-label': 'Nouveau numéro SDA' }), msg = err();
    const list = table('t3', ['Numéro SDA', 'Nom', 'Assigné à'], t.dids.map((d) => { const r = tcx.inbound.find((x) => num(x.did) === num(d)); return row('t3', [d, r?.name || '—', r ? tcx.destLabel(r.dest) : h('span', { class: 'wz-mut' }, 'Non assigné')], () => { form = { sda: d, trunk: t }; draw(); }); }), 'Aucun numéro SDA.');
    return [h('div', { class: 'tx-bar' }, h('span', { class: 'tx-add' }, add, gold('＋ Ajouter', () => { const d = num(add.value); if (!/^0\d{9}$/.test(d)) { msg.textContent = 'Un numéro SDA fait 10 chiffres et commence par 0.'; return; } if (t.dids.some((x) => num(x) === d)) { msg.textContent = 'Ce numéro est déjà dans la liste.'; return; } t.dids.push(add.value.trim()); draw(); })), gold('⬆ Importer', null, { dim: true })), msg, search(list), list,
      h('p', { class: 'wz-mut small' }, 'Touche un numéro pour choisir où vont ses appels (« Assigné à »).')];
  }
  function sdaForm(t, did) {
    const r = tcx.inbound.find((x) => num(x.did) === num(did));
    const f = { name: input(r?.name || '', { 'aria-label': 'Nom' }), dest: sel(destOpts(), r?.dest || '') };
    const msg = err();
    const save = () => {
      const val = { name: f.name.value.trim(), did, dest: f.dest.value };
      if (!val.name) { msg.textContent = 'Donne un nom à ce numéro (ex. Standard).'; return; }
      const bad = validate.inbound?.(val); if (bad) { msg.textContent = bad; return; }
      if (!val.dest) { if (r) tcx.inbound.splice(tcx.inbound.indexOf(r), 1); } else if (r) Object.assign(r, val); else tcx.inbound.push(val);
      form = t; draw(); if (val.dest) S.emit('tcx-in-saved', { rule: r || val });
    };
    return [h('h3', {}, `Numéro SDA ${did}`), h('div', { class: 'wz-form tx-form' }, field('Nom', f.name), field('Assigné à', f.dest, 'Où sonne un appel vers ce numéro.')), msg,
      h('div', { class: 'brow' }, gold('💾 Sauvegarder', save), h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = t; draw(); } }, 'Annuler'))];
  }
  // ----- Traitement des appels : groupes d'appel (+ files, répondeurs) -----
  function calls() {
    if (qF) return queueForm(qF);
    if (ivrF) return ivrForm(ivrF);
    if (form) return groupForm(form === 'add' ? null : form);
    const list = table('t4', ['Nom', 'Extension', 'Stratégie', 'Membres'], [...tcx.queues.map((q) => row('t4', [h('span', {}, dot('on'), ` ${q.name} `, h('small', { class: 'wz-mut' }, '(File d’attente)')), String(q.num), q.strategy, q.members.join(', ') || '—'], () => { qF = q; qtab = 'gen'; S.emit('tcx-queue-open', { queue: q }); draw(); })), ...tcx.ivrs.map((q) => row('t4', [h('span', {}, dot('on'), ` ${q.name} `, h('small', { class: 'wz-mut' }, '(Répondeur numérique)')), String(q.num), '—', q.sound], () => { ivrF = q; draw(); })), ...tcx.groups.map((g) => row('t4', [h('span', {}, dot('on'), ` ${g.name} `, h('small', { class: 'wz-mut' }, '(Groupe d’appel)')), String(g.num), g.strategy, g.members.join(', ') || '—'], () => { form = g; draw(); }))], 'Aucun groupe d’appel.');
    return [head('Traitement des appels'), h('div', { class: 'tx-bar' }, gold('＋ Ajouter un groupe d’appel', () => { form = 'add'; S.emit('tcx-group-add'); draw(); }), gold('＋ Ajouter une file d’attente', null, { dim: true }), gold('＋ Ajouter un répondeur numérique', null, { dim: true })), search(list), list];
  }
  let qF = null, qtab = 'gen', ivrF = null;
  function queueForm(q) {
    const t2 = h('div', { class: 'tx-tabs' }, [['gen', 'Général'], ['usr', 'Utilisateurs'], ['not', 'Notifications'], ['opt', 'Options'], ['talk', '3CX Talk'], ['adv', 'Avancé']].map(([k, x]) => h('button', { type: 'button', class: k === qtab ? 'on' : '', onclick: () => { qtab = k; note = null; draw(); } }, x)));
    const retour = () => { qF = null; note = null; draw(); }, titre = `Modifier la file d’attente ${q.num}`, msg = err();
    if (qtab === 'usr') {
      const ajout = sel([['', 'Choisir un utilisateur…'], ...tcx.exts.filter((u) => !q.members.map(String).includes(String(u.num))).map((u) => [String(u.num), `${u.num} ${fullName(u)}`])], '');
      const move = (i, d) => { const m = q.members; [m[i], m[i + d]] = [m[i + d], m[i]]; draw(); };
      return [head(titre, retour, () => { note = '✔ Sauvegardé.'; draw(); S.emit('tcx-queue-saved', { queue: q }); }), t2, note ? h('p', { class: 'wz-ok' }, note) : null, h('div', { class: 'tx-bar' }, ajout, gold('＋ Ajouter un agent', () => { if (ajout.value) { q.members.push(ajout.value); draw(); } })), ...q.members.map((m, i) => { const u = tcx.ext(m); return h('div', { class: 'tx-blf' }, h('span', {}, `⠿ ${i + 1}`), h('span', { class: 'grow' }, dotOf(u), ` ${m} ${u ? fullName(u) : ''}`), h('button', { type: 'button', class: 'wz-btn', 'aria-label': 'Monter', disabled: !i, onclick: () => move(i, -1) }, '↑'), h('button', { type: 'button', class: 'wz-btn', 'aria-label': 'Descendre', disabled: i === q.members.length - 1, onclick: () => move(i, 1) }, '↓'), h('button', { type: 'button', class: 'wz-btn', 'aria-label': 'Retirer', onclick: () => { q.members.splice(i, 1); draw(); } }, '✕')); })];
    }
    if (qtab !== 'gen') return [head(titre, retour, () => { note = '✔ Sauvegardé.'; draw(); }), t2, note ? h('p', { class: 'wz-ok' }, note) : null, qtab === 'opt' ? [field('Musique d’attente', sel([['d', 'Musique par défaut']], 'd')), field('Directive d’introduction', sel([['', 'Aucune'], ['b', 'bienvenue.wav']], '')), coche('Annoncer la position dans la file', false)] : qtab === 'adv' ? [field('Rappels', sel([['0', 'Désactivé'], ['1', 'L’appelant appuie sur 2']], '0')), field('Durée de Wrap-up (secondes)', input('0')), field('Nombre d’appelants maximum', input('20')), field('Délai SLA (secondes)', input('60')), coche('File prioritaire', false), field('Enregistrer les appels', sel([['0', 'Désactivé']], '0'))] : null, libre()];
    const n = input(q.name, { 'aria-label': 'Nom de la file d’attente' }), max = input(String(q.max || 600), { inputmode: 'numeric' }), strat = sel(QSTRATS.map((x) => [x, x]), q.strategy), ring = input(String(q.ring || 20), { inputmode: 'numeric' });
    const D = { none: destCtl(q.dests.none, 'Destination de non réponse'), closed: destCtl(q.dests.closed, 'Quand le bureau est fermé, router vers'), pause: destCtl(q.dests.pause, 'Pendant les pauses, router vers'), holiday: destCtl(q.dests.holiday, 'Quand c’est un jour férié, router vers') };
    const save = () => { const v = Object.fromEntries(Object.entries(D).map(([k, x]) => [k, x.get()])); if (Object.values(v).includes(null)) { msg.textContent = 'Numéro externe : 10 chiffres.'; return; } if (Object.values(v).includes(`queue:${q.num}`)) { msg.textContent = 'La file ne peut pas renvoyer vers elle-même.'; return; } Object.assign(q, { name: n.value.trim() || q.name, max: +max.value || 600, strategy: strat.value, ring: +ring.value || 20, dests: v }); note = '✔ Sauvegardé.'; draw(); S.emit('tcx-queue-saved', { queue: q }); };
    return [head(titre, retour, save), t2, note ? h('p', { class: 'wz-ok' }, note) : null, h('div', { class: 'wz-form tx-form2' }, field('Numéro d’extension virtuelle', input(String(q.num), { disabled: true })), field('Numéro(s) SDA assigné(s)', input(tcx.inbound.filter((x) => x.dest === `queue:${q.num}`).map((x) => x.did).join(', ') || '—', { disabled: true })), field('Nom de la file d’attente *', n), field('Département *', input(q.dept || tcx.depts[0].name, { disabled: true })), field('Temps d’attente maximum (secondes) *', max)),
      h('h3', {}, 'Stratégie'), h('div', { class: 'wz-form tx-form2' }, field('Stratégie de scrutation', strat), field('Durée de sonnerie (secondes) *', ring)), h('h3', {}, 'Destinations'), h('div', { class: 'wz-form tx-form2' }, D.none.el, D.closed.el, D.pause.el, D.holiday.el), msg];
  }
  function ivrForm(i) {
    const snd = sel((tcx.sounds || [i.sound]).map((x) => [x, x]), i.sound), next = destCtl(i.next || '', 'Si pas de saisie, envoyer l’appel vers'), msg = err();
    return [head(`Modifier le répondeur numérique ${i.num}`, () => { ivrF = null; note = null; draw(); }, () => { const v = next.get(); if (v === null) { msg.textContent = 'Numéro externe : 10 chiffres.'; return; } i.sound = snd.value; i.next = v; note = '✔ Sauvegardé.'; draw(); S.emit('tcx-ivr-saved', { ivr: i }); }), h('div', { class: 'tx-tabs' }, h('button', { type: 'button', class: 'on' }, 'Général'), h('button', { type: 'button' }, 'Options')), note ? h('p', { class: 'wz-ok' }, note) : null,
      h('div', { class: 'wz-form tx-form2' }, field('Numéro d’extension virtuelle', input(String(i.num), { disabled: true })), field('Nom', input(i.name, { disabled: true })), field('Département *', input(i.dept || tcx.depts[0].name, { disabled: true })), field('Directive (le message joué)', snd), next.el), h('h3', {}, 'Menu'), ...[1, 2, 3].map((k) => h('div', { class: 'tx-blf' }, h('span', {}, `Touche ${k}`), sel([['', 'Rien']], ''))), msg];
  }
  function groupForm(g) {
    const f = { name: input(g?.name || '', { 'aria-label': 'Nom du groupe d’appel' }), num: input(g ? String(g.num) : '', { inputmode: 'numeric', 'aria-label': 'Numéro d’extension virtuelle' }), strategy: sel(STRATS.map((s) => [s, s]), g?.strategy || STRATS[0]) };
    const checks = tcx.exts.slice().sort((a, b) => a.num - b.num).map((u) => ({ u, c: h('input', { type: 'checkbox', checked: !!g?.members.includes(String(u.num)) }) }));
    const msg = err();
    const save = () => {
      const val = { name: f.name.value.trim(), num: num(f.num.value), strategy: f.strategy.value, members: checks.filter((x) => x.c.checked).map((x) => String(x.u.num)) };
      if (!val.name || !/^\d{3,4}$/.test(val.num)) { msg.textContent = 'Un nom, et un numéro d’extension virtuelle de 3 ou 4 chiffres.'; return; }
      if (tcx.ext(val.num) || tcx.groups.some((x) => x !== g && String(x.num) === val.num)) { msg.textContent = `Le numéro ${val.num} est déjà utilisé.`; return; }
      const bad = validate.group?.(val); if (bad) { msg.textContent = bad; return; }
      if (g) Object.assign(g, val); else tcx.groups.push(val);
      form = null; draw(); S.emit('tcx-group-saved', { group: g || val });
    };
    return [head(g ? `Modifier le groupe d’appel ${g.num}` : 'Ajouter un groupe d’appel', () => { form = null; draw(); }, save), h('div', { class: 'tx-tabs' }, h('button', { type: 'button', class: 'on' }, 'Général')),
      h('div', { class: 'wz-form tx-form' }, field('Numéro d’extension virtuelle *', f.num), field('Nom du groupe d’appel *', f.name), field('Stratégie de sonnerie', f.strategy)),
      h('h3', {}, 'Utilisateurs'), h('div', { class: 'wz-checks' }, checks.map(({ u, c }) => h('label', { class: 'wcheck' }, c, ` ${u.num} ${fullName(u)}`))), msg];
  }
  function outbound() {
    if (form) {
      const r = form === 'add' ? null : form;
      const f = { name: input(r?.name || '', { 'aria-label': 'Nom de la règle' }), prefix: input(r?.prefix ?? '', { inputmode: 'numeric', 'aria-label': 'Appels vers les numéros commençant avec' }), trunk: sel(tcx.trunk ? [['', 'Sélectionner un trunk'], [tcx.trunk.name, tcx.trunk.name]] : [['', 'Sélectionner un trunk']], r?.trunk || '') };
      const msg = err();
      const save = () => {
        const val = { name: f.name.value.trim(), prefix: num(f.prefix.value), trunk: f.trunk.value };
        if (!val.name || !val.trunk) { msg.textContent = 'Un nom de règle, et un trunk en Route 1.'; return; }
        if (r) Object.assign(r, val); else tcx.outbound.push(val);
        form = null; draw(); S.emit('tcx-out-saved', { rule: r || val });
      };
      const empty = () => sel([['', 'Sélectionner un trunk']], '');
      return [head(r ? `Modifier : ${r.name}` : 'Ajouter une règle sortante', () => { form = null; draw(); }, save),
        h('div', { class: 'wz-form tx-form' }, field('Nom de la règle *', f.name), field('Appels vers les numéros commençant avec (préfixe)', f.prefix, 'ex. 0 pour la France, 1 pour les urgences (15, 17, 18, 112). Laisser vide pour n’importe quel préfixe.'), field('Appels de ou des extensions', h('code', {}, 'toutes'))),
        h('h3', {}, 'Passer les appels sortants sur'), h('p', { class: 'small' }, 'Route 1 d’abord ; si elle échoue, Route 2, etc. Si aucune route ne marche, l’appel est abandonné.'),
        h('div', { class: 'tx-routes' }, h('span', {}, 'Route 1'), f.trunk, ...[2, 3, 4, 5].flatMap((i) => [h('span', {}, `Route ${i}`), empty()])), msg];
    }
    const list = table('t3', ['Nom de la règle', 'Commençant avec', 'Route 1'], tcx.outbound.map((r) => row('t3', [r.name, r.prefix || '(tout)', r.trunk], () => { form = r; draw(); })), 'Aucune règle sortante.');
    return [head('Règles sortantes'), h('div', { class: 'tx-bar' }, gold('＋ Ajouter', () => { form = 'add'; draw(); })), search(list), list, h('p', { class: 'wz-mut small' }, 'Lues de haut en bas : la première règle qui correspond choisit le trunk.')];
  }
  function depts() {
    return [head('Départements'), h('div', { class: 'tx-bar' }, gold('＋ Ajouter', null, { dim: true }), gold('✎ Modifier', null, { dim: true }), gold('🗑 Supprimer', null, { dim: true })), table('t3', ['Nom', 'Heures de bureau', 'Membres'], tcx.depts.map((d, i) => row('t3', [`${d.name}${i ? '' : ' (Def)'}`, `${d.hours[0]} - ${d.hours[1]}`, String(tcx.exts.filter((u) => (u.dept || tcx.depts[0].name) === d.name).length)])), '')];
  }
  let dep = null, htab = 'h', hol = null;
  function hours() {
    const d = tcx.depts.find((x) => x.name === dep) || tcx.depts[0];
    const col = h('div', { class: 'tx-side' }, tcx.depts.map((x, i) => h('button', { type: 'button', class: x === d ? 'on' : '', onclick: () => { dep = x.name; hol = null; note = null; draw(); } }, `${x.name}${i ? '' : ' (Def)'}`)));
    const t2 = h('div', { class: 'tx-tabs' }, [['h', 'Heures de bureau'], ['f', 'Jours fériés du bureau']].map(([k, x]) => h('button', { type: 'button', class: k === htab ? 'on' : '', onclick: () => { htab = k; hol = null; note = null; S.emit('tcx-htab', { tab: k }); draw(); } }, x)));
    let body;
    if (htab === 'h') { const f = [...d.hours, ...(d.pause || ['', ''])].map((x) => input(x, { type: 'time' })), msg = err();
      body = [h('h3', {}, 'Configurez vos heures de bureau et de pause'), table('t3', ['Jour', 'Heures de bureau', 'Heures de pause'], ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'].map((x) => row('t3', [x, `${d.hours[0]} - ${d.hours[1]}`, d.pause ? `${d.pause[0]} - ${d.pause[1]}` : '—'])), ''), h('p', { class: 'wz-mut small' }, 'Samedi, dimanche : fermé.'), h('h3', {}, 'Appliquer à toute la semaine'), h('div', { class: 'tx-times' }, h('span', {}, 'Bureau'), f[0], f[1], h('span', {}, 'Pause'), f[2], f[3]), msg, h('div', { class: 'brow' }, gold('💾 Sauvegarder', () => { const v = f.map((x) => x.value); if (!v[0] || !v[1] || v[0] >= v[1]) { msg.textContent = 'L’heure de fin doit être après l’heure de début.'; return; } d.hours = [v[0], v[1]]; d.pause = v[2] && v[3] ? [v[2], v[3]] : null; note = '✔ Sauvegardé.'; draw(); S.emit('tcx-hours-saved', { dept: d }); }))];
    } else body = [h('div', { class: 'tx-bar' }, gold('＋ Ajouter', () => { hol = {}; draw(); })), table('t4', ['Nom', 'Date', 'Heure', 'Se produit'], d.holidays.map((x) => row('t4', [h('span', {}, x.name, ' ', h('button', { type: 'button', class: 'tx-x', 'aria-label': `Supprimer ${x.name}`, onclick: (e) => { e.stopPropagation(); d.holidays.splice(d.holidays.indexOf(x), 1); draw(); S.emit('tcx-hol-del', { dept: d, hol: x }); } }, '🗑')), x.kind === 'period' ? `${dateFr(x.date)} → ${dateFr(x.end)}` : dateFr(x.date), x.all ? 'Toute la journée' : `${x.from} - ${x.to}`, x.yearly ? 'Annuellement' : 'Une fois'])), 'Aucun jour férié.'), hol ? holDialog(d) : null];
    return [head('Heures de bureau'), h('div', { class: 'tx-split' }, col, h('div', {}, t2, note ? h('p', { class: 'wz-ok' }, note) : null, body))];
  }
  function holDialog(d) {
    const n = input('', { 'aria-label': 'Nom' }), y = h('input', { type: 'checkbox' }), kind = sel([['day', 'Un seul jour'], ['period', 'Une période']], 'day'), a = input('', { type: 'date', 'aria-label': 'Date' }), b = input('', { type: 'date', 'aria-label': 'Jusqu’au' }), all = h('input', { type: 'checkbox', checked: true }), h1 = input('09:00', { type: 'time' }), h2 = input('18:00', { type: 'time' }), p = sel([['', 'Aucune'], ...(tcx.sounds || []).map((x) => [x, x])], ''), msg = err();
    b.hidden = true; h1.disabled = h2.disabled = true; kind.onchange = () => { b.hidden = kind.value !== 'period'; }; all.onchange = () => { h1.disabled = h2.disabled = all.checked; };
    return h('div', { class: 'tx-dialog' }, h('div', { class: 'tx-dhead' }, h('b', {}, 'Configurer les jours fériés'), h('button', { type: 'button', onclick: () => { hol = null; draw(); } }, '✕')), h('p', { class: 'small' }, 'Les jours fériés suivent par défaut les horaires hors du bureau.'),
      field('Nom *', n), h('label', { class: 'wcheck' }, y, ' Annuellement'), h('div', { class: 'tx-times' }, kind, a, b), h('div', { class: 'tx-times' }, h1, h2, h('label', { class: 'wcheck' }, all, ' Toute la journée')), field('Directive', p), msg,
      h('div', { class: 'brow end' }, gold('Sauvegarder', () => { if (!n.value.trim() || !a.value) { msg.textContent = 'Il faut un nom et une date.'; return; } if (kind.value === 'period' && (!b.value || b.value < a.value)) { msg.textContent = 'La fin de la période doit être après le début.'; return; } const x = { name: n.value.trim(), kind: kind.value, date: a.value, end: b.value || a.value, yearly: y.checked, all: all.checked, from: h1.value, to: h2.value, prompt: p.value }; d.holidays.push(x); hol = null; note = '✔ Jour férié ajouté.'; draw(); S.emit('tcx-hol-saved', { dept: d, hol: x }); }), h('button', { class: 'wz-btn', type: 'button', onclick: () => { hol = null; draw(); } }, 'Annuler')));
  }
  let sub = null;
  const menu = (t, list) => { const c = list.find((x) => x[0] === sub) || list[0]; return [head(t), h('div', { class: 'tx-split' }, h('div', { class: 'tx-side' }, list.map(([k]) => h('button', { type: 'button', class: k === c[0] ? 'on' : '', onclick: () => { sub = k; note = null; S.emit('tcx-sub', { page, sub: k }); draw(); } }, k))), h('div', {}, h('h3', {}, c[0]), note ? h('p', { class: 'wz-ok' }, note) : null, c[1]()))]; };
  const journal = () => { const l = tcx.cdr.slice(0, 12); return [h('p', { class: 'small' }, 'Chaque appel, étape par étape : c’est ici qu’on voit où il s’arrête.'), table('t3', ['Appelé', 'Étapes', 'Statut'], l.map((c) => row('t3', [c.did, c.steps.map((x) => x[1]).join(' › '), h('span', { class: ['none', 'loop', 'busy'].includes(c.reached) ? 'wz-bad' : 'wz-ok' }, ['none', 'loop', 'busy'].includes(c.reached) ? 'Unanswered' : 'Answered')])), 'Aucun appel aujourd’hui.')]; };
  function adv() {
    return menu('Avancé', [['Liste noire d’IP', () => { const ip = input('', { placeholder: '203.0.113.10', 'aria-label': 'Adresse IP' }), n = input('', { placeholder: 'Description', 'aria-label': 'Description' }), msg = err();
      return [h('div', { class: 'tx-times' }, ip, n, gold('＋ Permettre cette IP', () => { if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip.value.trim())) { msg.textContent = 'Adresse IP invalide.'; return; } const x = { ip: ip.value.trim(), name: n.value.trim() || '—' }; tcx.allow.push(x); note = '✔ Sauvegardé.'; draw(); S.emit('tcx-allow-saved', { ip: x.ip }); })), msg, table('t3', ['Adresse IP', 'Action', 'Description'], [...(tcx.blocked || []).map((x) => row('t3', [x.ip, h('span', { class: 'wz-bad' }, 'Refuser'), x.name])), ...tcx.allow.map((x) => row('t3', [x.ip, h('span', { class: 'wz-ok' }, 'Permettre'), x.name]))], 'Aucune adresse.')]; }],
      ['Anti-Hacking', () => [field('Tentatives d’authentification échouées', input('10')), field('Temps de blocage (secondes)', input('3600')), libre()]], ['Restrictions de la console', () => [coche('Limiter l’accès à certaines adresses IP', false), libre()]], ['Codes pays autorisés', () => [coche('France', true), coche('Belgique', false), coche('Suisse', false), libre()]], ['Codecs', () => [h('p', {}, 'G.711 A-law › G.722 › Opus › G.729'), libre()]], ['Secure SIP', () => libre()], ['E164', () => libre()], ['Paramètres', () => libre('Des réglages techniques : on n’y touche pas sans raison.')]]);
  }
  const sys = () => menu('Système', [['Licence', () => kvl([['Type', 'PRO'], ['Appels simultanés', '8'], ['Expire le', '02/11/2027'], ['Version', '20.0 Update 10']])], ['Mises à jour', () => [table('t3', ['Élément', 'Version', 'État'], [row('t3', ['3CX V20', 'Update 10', h('span', { class: 'wz-ok' }, 'À jour')]), row('t3', ['Sécurité Debian', '12', h('span', { class: 'wz-ok' }, 'À jour')]), ...tcx.sbcs.map((b) => row('t3', [b.name, '18.1.36', h('span', { class: 'wz-mut' }, 'Périmé')]))], ''), h('p', { class: 'small' }, 'Une mise à jour ne s’annule pas : sauvegarde d’abord, hors des heures d’ouverture.')]], ['Alertes', () => [coche('Prévenir par e-mail si un trunk tombe', true), coche('Prévenir si un SBC se déconnecte', true), libre()]],
    ['Codes de raccourci', () => kvl([['Parquer un appel', '*0'], ['Récupérer un appel parqué', '*1'], ['Répondre à un appel qui sonne ailleurs', '*20*'], ['Changer le statut de profil', '*3'], ['Messagerie vocale', '*4'], ['Se connecter aux files', '*62'], ['Se déconnecter des files', '*63'], ['Masquer son numéro', '*5'], ['Hot Desking', '*77*']])], ['Urgence', () => [table('t3', ['Nom', 'Numéro', 'Route 1'], ['15', '17', '18', '112'].map((x) => row('t3', ['Urgence', x, tcx.trunk?.name || '—'])), ''), libre()]], ['Email', () => libre()], ['Musique d’attente', () => libre()], ['Messagerie vocale', () => kvl([['Espace utilisé', '34 Mo sur 5 Go']])]]);
  const reports = () => menu('Rapports', [['Journal des appels', journal], ['Statistiques des files', () => libre('Les chiffres apparaissent après quelques jours d’appels.')], ['Journal des audits', () => libre('Qui a changé quoi, et quand.')]]);
  const backup = () => [head('Sauvegarde'), h('div', { class: 'tx-bar' }, gold('💾 Sauvegarder maintenant', () => { note = '✔ Sauvegarde lancée.'; draw(); S.emit('tcx-backup'); }), gold('↺ Restaurer', null, { dim: true }), gold('⬇ Télécharger', null, { dim: true }), gold('🗑 Supprimer', null, { dim: true }), gold('Failover', null, { dim: true })), note ? h('p', { class: 'wz-ok' }, note) : null, table('t3', ['Nom', 'Date', 'Taille'], [row('t3', ['3CXAutoBackup_1', 'dimanche, 05:00', '84 Mo']), row('t3', ['3CXAutoBackup_2', 'dimanche précédent, 05:00', '83 Mo'])], '')];
  function events() {
    const lines = [['Info', 'Service 3CX démarré.', 'Système']];
    for (const b of tcx.sbcs.filter((x) => !x.up)) lines.unshift(['Avertissement', `SBC « ${b.name} » (${b.pub}) : connexion au tunnel perdue.`, 'SBC']);
    if (tcx.trunk && !tcx.trunkOk()) lines.unshift(['Erreur', tcx.trunkState() === 'dns' ? `Registration failed for trunk « ${tcx.trunk.name} » : host « ${tcx.trunk.host} » not resolved.` : `Registration failed for trunk « ${tcx.trunk.name} » : 403 Forbidden.`, 'Trunk']);
    return [head('Journal des événements'), h('div', { class: 'tx-bar' }, gold('Purger', null, { dim: true }), gold('⬇ Télécharger', null, { dim: true })), table('t3', ['Sévérité', 'Détails', 'Source'], lines.map(([s, d, src]) => row('t3', [h('span', { class: s === 'Erreur' ? 'wz-bad' : 'wz-info' }, `ⓘ ${s}`), d, src])), '')];
  }
  const empty = (t) => () => [head(t), libre()];
  function draw() {
    put(navEl, NAV.map(([k, ic, t]) => h('button', { type: 'button', class: page === k ? 'on' : '', onclick: () => go(k) }, h('span', {}, ic), h('small', {}, t))));
    put(main, { dash, users, phones, voice, calls, out: outbound, depts, hours, events, reports, rec: empty('Enregistrements'), backup, integ: empty('Intégrations'), adv, sys }[page]());
  }
  el.append(h('div', { class: 'tx-top' }, h('span', { class: 'tx-logo' }, '3CX'), h('span', { class: 'wz-mut' }, tcx.host), h('span', { class: 'tx-avatar' }, 'A')),
    h('div', { class: 'tx-main' }, h('div', { class: 'tx-bar-l' }, BAR.map(([ic, t]) => h('span', { title: t }, h('b', {}, ic), h('small', {}, t))), h('span', { class: 'on', title: 'Admin' }, h('b', {}, '⊙'), h('small', {}, 'Admin')), h('span', { title: 'Apps' }, h('b', {}, '▭'), h('small', {}, 'Apps'))), navEl, main));
  draw();
  return { el, refresh: draw, go };
}
