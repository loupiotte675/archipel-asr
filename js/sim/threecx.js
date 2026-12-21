// Simulateur de la console web 3CX (version 20, en français) : utilisateurs (postes), téléphones, groupes d'appels,
// trunks SIP (Voix & Chat) avec leurs numéros SDA, règles sortantes, application mobile. Même idée que Wazo, autre interface.
// tcx = { host, exts: [{ num, first, last, email, mac, welcome, app }], phones: [{ mac, model }], groups: [{ name, num, strategy, members: [num] }],
//         trunk: { name, provider, host, user, secret, dids: [] } | null, op: { host, user, secret }, inbound: [{ name, did, dest }], outbound: [{ name, prefix, trunk }] }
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
  const t = { exts: [], phones: [], groups: [], inbound: [], outbound: [], trunk: null, ...o };
  t.trunkState = () => (!t.trunk ? 'none' : t.trunk.host.toLowerCase() !== t.op.host.toLowerCase() ? 'dns' : t.trunk.user === t.op.user && t.trunk.secret === t.op.secret ? 'ok' : 'auth');
  t.trunkOk = () => t.trunkState() === 'ok';
  t.ext = (n) => t.exts.find((x) => String(x.num) === num(n));
  t.group = (n) => t.groups.find((x) => String(x.num) === num(n));
  t.destLabel = (d) => { const [k, n] = String(d || '').split(':'); if (k === 'ext') { const u = t.ext(n); return u ? `Utilisateur ${n} (${fullName(u)})` : `Utilisateur ${n} (n’existe pas)`; } if (k === 'group') { const g = t.group(n); return g ? `Groupe d’appel ${g.name} (${n})` : `Groupe d’appel ${n} (n’existe pas)`; } if (k === 'vm') return `Messagerie vocale du ${n}`; return 'Terminer l’appel'; };
  Object.defineProperty(t, 'dids', { get: () => t.trunk?.dids || [] });
  // Même forme que Wazo (pour le portable de test).
  t.incoming = (raw, answer) => {
    const n = num(raw), steps = [];
    if (!t.dids.map(num).includes(n)) return { ok: false, steps: [['📵', 'Ce numéro n’arrive sur aucun trunk du 3CX.']] };
    if (!t.trunkOk()) return { ok: false, steps: [['📵', 'Ça ne sonne pas : le trunk SIP n’est pas enregistré.']] };
    steps.push(['☁️', 'L’opérateur fait passer l’appel au 3CX.']);
    const r = t.inbound.find((x) => num(x.did) === n);
    if (!r) return { ok: false, steps: [...steps, ['🤷', 'Ce numéro SDA n’est assigné à rien (Voix & Chat › trunk › Numéros SDA) : 3CX ne sait pas où l’envoyer.']] };
    steps.push(['📋', `Numéro SDA « ${r.name} » assigné à : ${t.destLabel(r.dest)}.`]);
    const [k, d] = r.dest.split(':');
    if (k === 'ext') { const u = t.ext(d); if (!u) return { ok: true, reached: 'none', rule: r, steps: [...steps, ['🤷', 'Ce poste n’existe pas.']] }; steps.push(['☎️', `Ça sonne chez ${fullName(u)}.`]); return answer && u.mac ? { ok: true, reached: 'ext', ext: u, rule: r, steps: [...steps, ['✅', `${u.first} décroche.`]] } : { ok: true, reached: 'vm', ext: u, rule: r, steps: [...steps, ['📼', `Messagerie de ${fullName(u)}.`]] }; }
    if (k === 'group') { const g = t.group(d); if (!g) return { ok: true, reached: 'none', rule: r, steps: [...steps, ['🤷', 'Ce groupe n’existe pas.']] }; const on = g.members.map((m) => t.ext(m)).filter((u) => u?.mac); steps.push(['🔔', on.length ? `Groupe « ${g.name} » (${g.strategy}) : ça sonne chez ${on.map((u) => u.first).join(', ')}.` : `Groupe « ${g.name} » : aucun téléphone.`]); return answer && on.length ? { ok: true, reached: 'group', group: g, rule: r, steps: [...steps, ['✅', `${on[0].first} décroche.`]] } : { ok: true, reached: 'none', group: g, rule: r, steps: [...steps, ['📵', 'Personne ne décroche.']] }; }
    return { ok: true, reached: 'none', rule: r, steps: [...steps, ['📵', 'L’appel s’arrête.']] };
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
const MODELS = ['Yealink T54W (Testé par 3CX)', 'Yealink T46U (Testé par 3CX)', 'Fanvil X4U (Testé par 3CX)'];
const macKey = (m) => String(m || '').replace(/[^0-9a-f]/gi, '').toUpperCase();

export function threecx({ S, tcx, validate = {} }) {
  const el = h('div', { class: 'wz tcx' });
  const main = h('div', { class: 'tx-page' });
  const navEl = h('div', { class: 'tx-nav' });
  let page = 'dash', form = null, cur = null, utab = 'gen', ttab = 'gen', note = null;
  const row = (cls, cells, onclick) => h(onclick ? 'button' : 'div', { class: 'wz-row ' + cls, type: onclick ? 'button' : null, onclick }, cells.map((c) => h('span', {}, c)));
  const field = (t, x, sub) => h('label', { class: 'wz-f' }, h('span', {}, t), x, sub ? h('small', {}, sub) : null);
  const err = () => h('p', { class: 'wz-err' });
  const go = (p) => { page = p; form = null; cur = null; note = null; S.emit('tcx-page', { page: p }); draw(); };
  const gold = (t, onclick, o = {}) => h('button', { class: 'tx-btn' + (o.dim ? ' dim' : ''), type: 'button', onclick }, t);
  // En-tête d'une page de la console : titre (avec « ← » pour revenir) + « Aide ⓘ ».
  const head = (title, back, save) => h('div', { class: 'tx-head' }, back ? h('button', { class: 'tx-back', type: 'button', title: 'Retour', onclick: back }, '←') : null, h('h2', {}, title), save ? h('button', { class: 'tx-btn', type: 'button', onclick: save }, '💾 Sauvegarder') : null, h('span', { class: 'tx-help' }, 'Aide ⓘ'));
  const search = (list) => { const q = input('', { placeholder: 'Rechercher…', 'aria-label': 'Rechercher' }); q.addEventListener('input', () => { const t = q.value.toLowerCase(); list.querySelectorAll('.wz-row:not(.head)').forEach((r) => { r.style.display = r.textContent.toLowerCase().includes(t) ? '' : 'none'; }); }); return h('label', { class: 'tx-search' }, '🔍', q); };
  const table = (cls, cols, rows, empty) => h('div', { class: 'wz-list tx-list' }, row('head ' + cls, cols), rows.length ? rows : h('div', { class: 'wz-empty' }, empty));
  const dot = (c) => h('i', { class: 'tx-dot ' + c });
  const STATE = { ok: h('span', { class: 'wz-ok' }, '● Enregistré'), dns: h('span', { class: 'wz-bad' }, '● Échec d’enregistrement : hôte introuvable (DNS)'), auth: h('span', { class: 'wz-bad' }, '● Échec d’enregistrement : 403 Forbidden'), none: h('span', { class: 'wz-mut' }, '— aucun trunk') };
  const st = () => STATE[tcx.trunkState()].cloneNode(true);
  const destOpts = () => [['', 'Non assigné (terminer l’appel)'], ...tcx.groups.map((g) => [`group:${g.num}`, `Groupe d’appel ${g.name} (${g.num})`]), ...tcx.exts.map((u) => [`ext:${u.num}`, `Utilisateur ${u.num} (${fullName(u)})`]), ...tcx.exts.map((u) => [`vm:${u.num}`, `Messagerie vocale du ${u.num}`])];

  function dash() {
    const kv = (list) => h('div', { class: 'tx-kv' }, list.flatMap(([k, x]) => [h('span', {}, k), h('b', {}, x)]));
    return [head('Dashboard'), h('div', { class: 'tx-card' }, h('h3', {}, 'ⓘ Informations système'), kv([['Édition', 'PRO · 8 appels simultanés'], ['Version', '20.0 Update 10'], ['3CX FQDN', tcx.host], ['Ports', 'SIP 5060 · SIPS 5061 · Tunnel 5090 · Média 9000-10999'], ['Appels actifs', '0 / 8'], ['Utilisateur/Ext', `${tcx.exts.length} / 20`], ['Trunk SIP', st()]])),
      h('div', { class: 'tx-card' }, h('h3', {}, '⚙️ Maintenance du système'), kv([['Mises à jour disponibles', h('span', { class: 'tx-tag' }, 'À JOUR')], ['Firmware de téléphone IP', h('span', { class: 'tx-tag' }, 'À JOUR')], ['Sauvegarde automatique', h('span', { class: 'tx-tag ok' }, 'ACTIVÉ')]]))];
  }
  function users() {
    if (form === 'add') return addUser();
    if (cur) return user();
    const list = table('t4', ['Utilisateur', 'Email', 'Extension', 'Téléphone IP'], tcx.exts.slice().sort((a, b) => a.num - b.num).map((u) => row('t4', [h('span', {}, dot(u.mac ? 'on' : 'off'), ` ${u.last.toUpperCase()}, ${u.first} `, h('small', { class: 'wz-mut' }, '(Utilisateur)')), u.email || '—', String(u.num), u.mac ? h('code', {}, u.mac) : h('span', { class: 'wz-mut' }, '—')], () => { cur = u; utab = 'gen'; S.emit('tcx-user-open', { ext: u }); draw(); })), 'Aucun utilisateur.');
    return [head('Utilisateurs'), h('div', { class: 'tx-bar' }, gold('＋ Ajouter un utilisateur', () => { form = 'add'; S.emit('tcx-user-add'); draw(); }), gold('✎ Modifier', null, { dim: true }), gold('🗑 Supprimer', null, { dim: true }), gold('⬆ Importer', null, { dim: true }), gold(`⬇ Exporter (${tcx.exts.length})`, null, { dim: true })),
      search(list), list, h('p', { class: 'wz-mut small' }, 'La couleur devant le nom : vert = téléphone enregistré, gris = non enregistré.')];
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
    const tabs = h('div', { class: 'tx-tabs' }, UTABS.map(([k, t]) => h('button', { type: 'button', class: k === utab ? 'on' : '', onclick: () => { utab = k; S.emit('tcx-utab', { tab: k }); draw(); } }, t)));
    let body;
    if (utab === 'gen') {
      body = [h('div', { class: 'tx-kv' }, ...[['Extension', u.num], ['Prénom', u.first], ['Nom', u.last], ['Adresse e-mail', u.email || '—'], ['Rôle', 'Utilisateur']].flatMap(([k, x]) => [h('span', {}, k), h('b', {}, String(x))])),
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
    } else body = h('p', { class: 'wz-mut' }, 'Rien à régler dans cet onglet pour cette mission.');
    return [head(`Modifier l’utilisateur ${u.num}`, () => go('users'), () => { note = '✔ Sauvegardé.'; draw(); }), tabs, note ? h('p', { class: 'wz-ok' }, note) : null, h('div', { class: 'wz-sec' }, body)];
  }
  function phones() {
    const mine = tcx.phones.map((p) => ({ p, u: tcx.exts.find((x) => x.mac === p.mac) }));
    const list = table('t4', ['Utilisateur', 'Adresse MAC', 'Modèle', 'Firmware actuel'], mine.filter((x) => x.u).map(({ p, u }) => row('t4', [h('span', {}, dot('on'), ` ${fullName(u)} `, h('small', { class: 'wz-mut' }, `${u.num}`)), h('code', {}, p.mac), p.model, '96.86.0.70'])), 'Aucun téléphone attribué.');
    const pnp = mine.filter((x) => !x.u);
    return [head('Téléphones'), h('div', { class: 'tx-bar' }, gold('⚙ Options', null, { dim: true }), gold('Firmware', null, { dim: true }), gold(`Téléphones PnP (${pnp.length})`, null, { dim: true })), search(list), list,
      h('h3', {}, 'Téléphones PnP (vus sur le réseau, pas encore attribués)'), table('t3', ['Adresse MAC', 'Modèle', 'État'], pnp.map(({ p }) => row('t3', [h('code', {}, p.mac), p.model, h('span', { class: 'wz-mut' }, 'Nouveau')])), 'Aucun nouveau téléphone.')];
  }
  // ----- Voix & Chat : les trunks SIP, et leurs numéros SDA -----
  function voice() {
    if (form?.sda) return trunkForm(form.trunk);
    if (form) return trunkForm(form === 'add' ? null : form);
    const t = tcx.trunk;
    const list = table('t4', ['Nom', 'Hôte', 'Numéros SDA', 'État'], t ? [row('t4', [t.name, t.host, String(t.dids.length), st()], () => { form = t; ttab = 'gen'; S.emit('tcx-trunk-open'); draw(); })] : [], 'Aucun trunk SIP.');
    return [head('Voix & Chat'), h('div', { class: 'tx-bar' }, t ? null : gold('＋ Ajouter un trunk SIP', () => { form = 'add'; ttab = 'gen'; S.emit('tcx-trunk-add'); draw(); })), list, h('p', { class: 'wz-mut small' }, 'Le trunk SIP relie 3CX à l’opérateur (dans Wazo : les « Interconnexions »).')];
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
    return [head(t ? t.name : 'Ajouter un trunk SIP', () => go('voice'), save), t ? h('div', { class: 'tx-bar' }, gold('Contrôler le trunk SIP', () => { note = tcx.trunkOk() ? '✔ Le trunk est enregistré chez l’opérateur.' : tcx.trunkState() === 'dns' ? `✖ Registration failed : l’hôte « ${t.host} » est introuvable (DNS).` : '✖ Registration failed : 403 Forbidden (identifiant ou mot de passe refusé).'; S.emit('tcx-trunk-check', { state: tcx.trunkState() }); draw(); })) : null, tabs,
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
    if (form) return groupForm(form === 'add' ? null : form);
    const list = table('t4', ['Nom', 'Extension', 'Stratégie', 'Membres'], tcx.groups.map((g) => row('t4', [h('span', {}, dot('on'), ` ${g.name} `, h('small', { class: 'wz-mut' }, '(Groupe d’appel)')), String(g.num), g.strategy, g.members.join(', ') || '—'], () => { form = g; draw(); })), 'Aucun groupe d’appel.');
    return [head('Traitement des appels'), h('div', { class: 'tx-bar' }, gold('＋ Ajouter un groupe d’appel', () => { form = 'add'; S.emit('tcx-group-add'); draw(); }), gold('＋ Ajouter une file d’attente', null, { dim: true }), gold('＋ Ajouter un répondeur numérique', null, { dim: true })), search(list), list];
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
    return [head('Départements'), h('div', { class: 'tx-bar' }, gold('＋ Ajouter', null, { dim: true })), table('t3', ['Nom', 'Heures de bureau', 'SDA'], [row('t3', ['Entreprise (Def)', 'Configuré', tcx.dids[0] || '—'])], '')];
  }
  function hours() {
    return [head('Heures de bureau'), h('div', { class: 'tx-tabs' }, h('button', { type: 'button', class: 'on' }, 'Heures de bureau'), h('button', { type: 'button' }, 'Jours fériés du bureau')),
      h('h3', {}, 'Configurez vos heures de bureau et de pause'), table('t3', ['Jour', 'Heures de bureau', 'Heures de pause'], ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'].map((d) => row('t3', [d, '09:00 - 18:00', '12:30 - 14:00'])), ''), h('p', { class: 'wz-mut small' }, 'Samedi, dimanche : fermé.')];
  }
  function events() {
    const lines = [['Info', 'Service 3CX démarré.', 'Système']];
    if (tcx.trunk && !tcx.trunkOk()) lines.unshift(['Erreur', tcx.trunkState() === 'dns' ? `Registration failed for trunk « ${tcx.trunk.name} » : host « ${tcx.trunk.host} » not resolved.` : `Registration failed for trunk « ${tcx.trunk.name} » : 403 Forbidden.`, 'Trunk']);
    return [head('Journal des événements'), h('div', { class: 'tx-bar' }, gold('Purger', null, { dim: true }), gold('⬇ Télécharger', null, { dim: true })), table('t3', ['Sévérité', 'Détails', 'Source'], lines.map(([s, d, src]) => row('t3', [h('span', { class: s === 'Erreur' ? 'wz-bad' : 'wz-info' }, `ⓘ ${s}`), d, src])), '')];
  }
  const empty = (t) => () => [head(t), h('p', { class: 'wz-mut' }, 'Rien à régler ici pour cette mission.')];
  function draw() {
    put(navEl, NAV.map(([k, ic, t]) => h('button', { type: 'button', class: page === k ? 'on' : '', onclick: () => go(k) }, h('span', {}, ic), h('small', {}, t))));
    put(main, { dash, users, phones, voice, calls, out: outbound, depts, hours, events, reports: empty('Rapports'), rec: empty('Enregistrements'), backup: empty('Sauvegarde'), integ: empty('Intégrations'), adv: empty('Avancé'), sys: empty('Système') }[page]());
  }
  el.append(h('div', { class: 'tx-top' }, h('span', { class: 'tx-logo' }, '3CX'), h('span', { class: 'wz-mut' }, tcx.host), h('span', { class: 'tx-avatar' }, 'A')),
    h('div', { class: 'tx-main' }, h('div', { class: 'tx-bar-l' }, BAR.map(([ic, t]) => h('span', { title: t }, h('b', {}, ic), h('small', {}, t))), h('span', { class: 'on', title: 'Admin' }, h('b', {}, '⊙'), h('small', {}, 'Admin')), h('span', { title: 'Apps' }, h('b', {}, '▭'), h('small', {}, 'Apps'))), navEl, main));
  draw();
  return { el, refresh: draw, go };
}
