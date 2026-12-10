// Simulateur de la console web 3CX (version 20, en français) : utilisateurs (postes), téléphones, groupes d'appels,
// trunks SIP, règles entrantes et sortantes, application mobile. Même idée que Wazo, autre interface.
// tcx = { host, exts: [{ num, first, last, email, mac, welcome, app }], phones: [{ mac, model }], groups: [{ name, num, strategy, members: [num] }],
//         trunk: { name, provider, host, user, secret, dids: [] } | null, op: { host, user, secret }, inbound: [{ name, did, dest }], outbound: [{ name, prefix, trunk }] }
// Évènements : tcx-page, tcx-user-created, tcx-user-open, tcx-phone-linked, tcx-welcome, tcx-qr, tcx-group-saved, tcx-trunk-saved, tcx-in-saved, tcx-out-saved
import { h, wait } from '../ui.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const input = (value = '', o = {}) => h('input', { class: 'win-in', value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...o });
const sel = (opts, val) => h('select', { class: 'win-in' }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(val) }, t)));
const num = (t) => String(t || '').replace(/[\s.\-]/g, '');
const fullName = (u) => `${u.first} ${u.last}`;
const PROVIDERS = [['generic', 'Opérateur SIP générique'], ['ovh', 'OVHcloud (France)'], ['orange', 'Orange Business (France)']];
const STRATS = ['Sonner tous', 'Chasse (dans l’ordre)', 'Au hasard'];

export function makeTcx(o) {
  const t = { exts: [], phones: [], groups: [], inbound: [], outbound: [], trunk: null, ...o };
  t.trunkState = () => (!t.trunk ? 'none' : t.trunk.host.toLowerCase() !== t.op.host.toLowerCase() ? 'dns' : t.trunk.user === t.op.user && t.trunk.secret === t.op.secret ? 'ok' : 'auth');
  t.trunkOk = () => t.trunkState() === 'ok';
  t.ext = (n) => t.exts.find((x) => String(x.num) === num(n));
  t.group = (n) => t.groups.find((x) => String(x.num) === num(n));
  t.destLabel = (d) => { const [k, n] = String(d || '').split(':'); if (k === 'ext') { const u = t.ext(n); return u ? `Poste ${n} (${fullName(u)})` : `Poste ${n} (n’existe pas)`; } if (k === 'group') { const g = t.group(n); return g ? `Groupe ${g.name} (${n})` : `Groupe ${n} (n’existe pas)`; } if (k === 'vm') return `Messagerie du ${n}`; return 'Raccrocher'; };
  Object.defineProperty(t, 'dids', { get: () => t.trunk?.dids || [] });
  // Même forme que Wazo (pour le portable de test).
  t.incoming = (raw, answer) => {
    const n = num(raw), steps = [];
    if (!t.dids.map(num).includes(n)) return { ok: false, steps: [['📵', 'Ce numéro n’arrive sur aucun trunk du 3CX.']] };
    if (!t.trunkOk()) return { ok: false, steps: [['📵', 'Ça ne sonne pas : le trunk SIP n’est pas enregistré.']] };
    steps.push(['☁️', 'L’opérateur fait passer l’appel au 3CX.']);
    const r = t.inbound.find((x) => num(x.did) === n);
    if (!r) return { ok: false, steps: [...steps, ['🤷', 'Aucune règle entrante pour ce numéro : 3CX ne sait pas où l’envoyer.']] };
    steps.push(['📋', `Règle entrante « ${r.name} » › ${t.destLabel(r.dest)}.`]);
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

const NAV = [['dash', '📊', 'Tableau de bord'], ['users', '👤', 'Utilisateurs'], ['phones', '☎️', 'Téléphones'], ['groups', '👥', 'Groupes d’appels'], ['trunks', '🔌', 'Trunks SIP'], ['in', '📥', 'Règles entrantes'], ['out', '📤', 'Règles sortantes']];

export function threecx({ S, tcx, validate = {} }) {
  const el = h('div', { class: 'wz tcx' });
  const main = h('div', { class: 'wz-page' });
  const navEl = h('div', { class: 'wz-nav' });
  let page = 'dash', form = null, cur = null, utab = 'gen';
  const row = (cls, cells, onclick) => h(onclick ? 'button' : 'div', { class: 'wz-row ' + cls, type: onclick ? 'button' : null, onclick }, cells.map((c) => h('span', {}, c)));
  const field = (t, x, sub) => h('label', { class: 'wz-f' }, h('span', {}, t), x, sub ? h('small', {}, sub) : null);
  const err = () => h('p', { class: 'wz-err' });
  const go = (p) => { page = p; form = null; cur = null; S.emit('tcx-page', { page: p }); draw(); };
  const bar = (title, add) => h('div', { class: 'wz-h' }, h('h2', {}, title), add ? h('button', { class: 'wz-btn primary', type: 'button', onclick: add }, '＋ Ajouter') : null);
  const btns = (save) => h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: save }, 'Enregistrer'), h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = null; cur = null; draw(); } }, 'Annuler'));
  const STATE = { ok: h('span', { class: 'wz-ok' }, '● Enregistré'), dns: h('span', { class: 'wz-bad' }, '● Hôte introuvable'), auth: h('span', { class: 'wz-bad' }, '● 403 Interdit (identifiants)'), none: h('span', { class: 'wz-mut' }, '— aucun trunk') };
  const destOpts = () => [...tcx.groups.map((g) => [`group:${g.num}`, `Groupe ${g.name} (${g.num})`]), ...tcx.exts.map((u) => [`ext:${u.num}`, `Poste ${u.num} (${fullName(u)})`]), ...tcx.exts.map((u) => [`vm:${u.num}`, `Messagerie du ${u.num}`]), ['', 'Raccrocher']];

  function dash() {
    return [h('h2', {}, 'Tableau de bord'), h('div', { class: 'wz-cards' },
      h('div', { class: 'wz-card' }, h('small', {}, 'Utilisateurs'), h('b', {}, String(tcx.exts.length))),
      h('div', { class: 'wz-card' }, h('small', {}, 'Téléphones'), h('b', {}, `${tcx.exts.filter((u) => u.mac).length} / ${tcx.exts.length}`)),
      h('div', { class: 'wz-card' }, h('small', {}, 'Trunk SIP'), STATE[tcx.trunkState()])),
      h('p', { class: 'wz-mut' }, `Système : ${tcx.host} · 3CX Version 20`)];
  }
  function users() {
    if (form === 'add') return addUser();
    if (cur) return user();
    return [bar('Utilisateurs', () => { form = 'add'; S.emit('tcx-user-add'); draw(); }),
      h('div', { class: 'wz-list' }, row('head u4', ['Poste', 'Nom', 'E-mail', 'Téléphone']),
        tcx.exts.slice().sort((a, b) => a.num - b.num).map((u) => row('u4', [String(u.num), fullName(u), u.email || '—', u.mac ? h('code', {}, u.mac) : h('span', { class: 'wz-mut' }, 'aucun')], () => { cur = u; utab = 'gen'; S.emit('tcx-user-open', { ext: u }); draw(); })))];
  }
  function addUser() {
    const f = { num: input('', { inputmode: 'numeric' }), first: input(''), last: input(''), email: input('', { inputmode: 'email' }) };
    const msg = err();
    return [h('h2', {}, 'Ajouter un utilisateur'), h('div', { class: 'wz-form' }, field('Numéro de poste', f.num), field('Prénom', f.first), field('Nom', f.last), field('E-mail', f.email, 'Le message de bienvenue (identifiants, appli) part à cette adresse.')), msg,
      btns(() => {
        const u = { num: num(f.num.value), first: f.first.value.trim(), last: f.last.value.trim(), email: f.email.value.trim().toLowerCase(), mac: null };
        if (!/^\d{3,4}$/.test(u.num)) { msg.textContent = 'Le numéro de poste fait 3 ou 4 chiffres.'; return; }
        if (tcx.ext(u.num) || tcx.group(u.num)) { msg.textContent = `Le numéro ${u.num} est déjà utilisé.`; S.emit('tcx-user-bad', { err: 'taken' }); return; }
        if (!u.first || !u.last) { msg.textContent = 'Prénom et nom obligatoires.'; return; }
        if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(u.email)) { msg.textContent = 'Adresse e-mail invalide.'; return; }
        const bad = validate.user?.(u);
        if (bad) { msg.textContent = bad; S.emit('tcx-user-bad', { err: bad }); return; }
        tcx.exts.push(u); form = null; cur = u; utab = 'gen'; draw(); S.emit('tcx-user-created', { ext: u });
      })];
  }
  function user() {
    const u = cur;
    const tabs = h('div', { class: 'wz-tabs' }, [['gen', 'Général'], ['phone', 'Téléphones'], ['app', 'Appli et softphone']].map(([k, t]) => h('button', { type: 'button', class: k === utab ? 'on' : '', onclick: () => { utab = k; S.emit('tcx-utab', { tab: k, ext: u }); draw(); } }, t)));
    let body;
    if (utab === 'gen') body = [h('div', { class: 'wz-kv' }, ...[['Poste', u.num], ['Nom', fullName(u)], ['E-mail', u.email || '—']].flatMap(([k, x]) => [h('span', {}, k), h('b', {}, String(x))])),
      h('div', { class: 'brow' }, h('button', { class: 'wz-btn', type: 'button', onclick: () => { if (!u.email) return; u.welcome = true; S.emit('tcx-welcome', { ext: u }); put(main, h('p', { class: 'wz-ok' }, `✉️ Message de bienvenue envoyé à ${u.email}.`)); setTimeout(draw, 900); } }, '✉️ Envoyer le message de bienvenue'))];
    else if (utab === 'phone') {
      const free = tcx.phones.filter((p) => !tcx.exts.some((x) => x !== u && x.mac === p.mac));
      const s = sel([['', '— aucun —'], ...free.map((p) => [p.mac, `${p.mac} (${p.model})`])], u.mac || '');
      body = [h('p', { class: 'wz-mut' }, 'Choisis le téléphone (par son adresse MAC) : 3CX lui envoie sa configuration (provisioning).'), field('Téléphone', s),
        h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { u.mac = s.value || null; S.emit('tcx-phone-linked', { ext: u, mac: u.mac }); draw(); } }, 'Enregistrer'))];
    } else {
      body = [h('p', {}, 'L’appli 3CX (Android, iPhone) et le softphone sur PC : le poste dans la poche.'),
        h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { u.qr = true; S.emit('tcx-qr', { ext: u }); draw(); } }, '▦ Afficher le QR code de configuration')),
        u.qr ? h('div', { class: 'tcx-qr' }, h('div', { class: 'qr' }), h('p', {}, `À scanner avec l’appli 3CX sur le portable de ${u.first} : le poste ${u.num} s’y configure tout seul. Ce code est personnel : ne l’envoie à personne d’autre.`)) : null];
    }
    return [h('div', { class: 'wz-h' }, h('button', { class: 'wz-btn', type: 'button', onclick: () => go('users') }, '‹ Utilisateurs'), h('h2', {}, `${u.num} · ${fullName(u)}`)), tabs, h('div', { class: 'wz-sec' }, body)];
  }
  function phones() {
    return [h('h2', {}, 'Téléphones'), h('p', { class: 'wz-mut' }, 'Les téléphones vus sur le réseau. Un téléphone « nouveau » attend d’être donné à un utilisateur.'),
      h('div', { class: 'wz-list' }, row('head u4', ['Adresse MAC', 'Modèle', 'Utilisateur', 'État']),
        tcx.phones.map((p) => { const u = tcx.exts.find((x) => x.mac === p.mac); return row('u4', [h('code', {}, p.mac), p.model, u ? `${u.num} ${fullName(u)}` : '—', u ? h('span', { class: 'wz-ok' }, '● Provisionné') : h('span', { class: 'wz-mut' }, 'nouveau')]); }))];
  }
  function groups() {
    if (form) return groupForm(form === 'add' ? null : form);
    return [bar('Groupes d’appels', () => { form = 'add'; draw(); }),
      h('div', { class: 'wz-list' }, row('head u4', ['Nom', 'Numéro', 'Stratégie', 'Membres']),
        tcx.groups.length ? tcx.groups.map((g) => row('u4', [g.name, String(g.num), g.strategy, g.members.join(', ') || '—'], () => { form = g; draw(); })) : h('div', { class: 'wz-empty' }, 'Aucun groupe.'))];
  }
  function groupForm(g) {
    const f = { name: input(g?.name || ''), num: input(g ? String(g.num) : '', { inputmode: 'numeric' }), strategy: sel(STRATS.map((s) => [s, s]), g?.strategy || STRATS[0]) };
    const checks = tcx.exts.slice().sort((a, b) => a.num - b.num).map((u) => ({ u, c: h('input', { type: 'checkbox', checked: !!g?.members.includes(String(u.num)) }) }));
    const msg = err();
    return [h('h2', {}, g ? `Groupe « ${g.name} »` : 'Ajouter un groupe d’appels'), h('div', { class: 'wz-form' }, field('Nom', f.name), field('Numéro', f.num), field('Stratégie de sonnerie', f.strategy)),
      h('h3', {}, 'Membres'), h('div', { class: 'wz-checks' }, checks.map(({ u, c }) => h('label', { class: 'wcheck' }, c, ` ${u.num} ${fullName(u)}`))), msg,
      btns(() => {
        const val = { name: f.name.value.trim(), num: num(f.num.value), strategy: f.strategy.value, members: checks.filter((x) => x.c.checked).map((x) => String(x.u.num)) };
        if (!val.name || !/^\d{3,4}$/.test(val.num)) { msg.textContent = 'Un nom, et un numéro de 3 ou 4 chiffres.'; return; }
        if (tcx.ext(val.num) || tcx.groups.some((x) => x !== g && String(x.num) === val.num)) { msg.textContent = `Le numéro ${val.num} est déjà utilisé.`; return; }
        const bad = validate.group?.(val); if (bad) { msg.textContent = bad; return; }
        if (g) Object.assign(g, val); else tcx.groups.push(val);
        form = null; draw(); S.emit('tcx-group-saved', { group: g || val });
      })];
  }
  function trunks() {
    if (form) {
      const t = form === 'add' ? null : form;
      const f = { provider: sel(PROVIDERS, t?.provider || 'generic'), name: input(t?.name || ''), host: input(t?.host || ''), user: input(t?.user || ''), secret: input(t?.secret || '', { type: 'password' }), dids: input((t?.dids || []).join(', '), { placeholder: '01 84 …, 01 84 …' }) };
      f.provider.addEventListener('change', () => { if (f.provider.value === 'ovh') f.host.value = 'sip.ovh.fr'; if (f.provider.value === 'orange') f.host.value = 'sip.orange-business.com'; });
      const msg = err();
      return [h('h2', {}, t ? `Trunk « ${t.name} »` : 'Ajouter un trunk SIP'), h('div', { class: 'wz-form' }, field('Modèle d’opérateur', f.provider, 'Le modèle remplit les réglages techniques de l’opérateur.'), field('Nom', f.name), field('Serveur (registrar)', f.host), field('Identifiant d’authentification', f.user), field('Mot de passe', f.secret), field('Numéros (SDA) de ce trunk', f.dids, 'Séparés par des virgules.')), msg,
        btns(async () => {
          const val = { provider: f.provider.value, name: f.name.value.trim(), host: f.host.value.trim(), user: f.user.value.trim(), secret: f.secret.value, dids: f.dids.value.split(',').map((x) => x.trim()).filter(Boolean) };
          if (!val.name || !val.host) { msg.textContent = 'Le nom et le serveur sont obligatoires.'; return; }
          if (val.dids.some((d) => !/^0\d{9}$/.test(num(d)))) { msg.textContent = 'Chaque numéro doit faire 10 chiffres et commencer par 0.'; return; }
          tcx.trunk = t ? Object.assign(t, val) : val;
          put(main, h('p', { class: 'wz-mut' }, '⏳ Enregistrement auprès de l’opérateur…')); await wait(1000);
          form = null; draw(); S.emit('tcx-trunk-saved', { ok: tcx.trunkOk(), state: tcx.trunkState(), trunk: tcx.trunk });
        })];
    }
    const t = tcx.trunk;
    return [bar('Trunks SIP', t ? null : () => { form = 'add'; S.emit('tcx-trunk-add'); draw(); }), h('p', { class: 'wz-mut' }, 'La ligne vers l’opérateur (comme dans Wazo).'),
      h('div', { class: 'wz-list' }, row('head u4', ['Nom', 'Serveur', 'Numéros', 'État']), t ? row('u4', [t.name, t.host, t.dids.join(', ') || '—', STATE[tcx.trunkState()]], () => { form = t; S.emit('tcx-trunk-open'); draw(); }) : h('div', { class: 'wz-empty' }, 'Aucun trunk.'))];
  }
  function inbound() {
    if (form) {
      const r = form === 'add' ? null : form;
      const f = { name: input(r?.name || ''), did: sel([['', '— choisir —'], ...tcx.dids.map((d) => [d, d])], r?.did || ''), dest: sel(destOpts(), r?.dest || '') };
      const msg = err();
      return [h('h2', {}, r ? `Règle « ${r.name} »` : 'Ajouter une règle entrante'), h('div', { class: 'wz-form' }, field('Nom', f.name), field('Numéro appelé (SDA)', f.did, 'Les numéros du trunk.'), field('Envoyer l’appel vers', f.dest)), msg,
        btns(() => {
          const val = { name: f.name.value.trim(), did: f.did.value, dest: f.dest.value };
          if (!val.name || !val.did) { msg.textContent = 'Un nom et un numéro.'; return; }
          if (tcx.inbound.some((x) => x !== r && num(x.did) === num(val.did))) { msg.textContent = 'Ce numéro a déjà une règle.'; return; }
          const bad = validate.inbound?.(val); if (bad) { msg.textContent = bad; return; }
          if (r) Object.assign(r, val); else tcx.inbound.push(val);
          form = null; draw(); S.emit('tcx-in-saved', { rule: r || val });
        })];
    }
    return [bar('Règles entrantes', () => { form = 'add'; draw(); }), h('p', { class: 'wz-mut' }, 'Pour chaque numéro appelé de l’extérieur : où va l’appel.'),
      h('div', { class: 'wz-list' }, row('head u3', ['Nom', 'Numéro appelé', 'Destination']), tcx.inbound.length ? tcx.inbound.map((r) => row('u3', [r.name, r.did, tcx.destLabel(r.dest)], () => { form = r; draw(); })) : h('div', { class: 'wz-empty' }, 'Aucune règle.'))];
  }
  function outbound() {
    if (form) {
      const r = form === 'add' ? null : form;
      const f = { name: input(r?.name || ''), prefix: input(r?.prefix ?? '', { inputmode: 'numeric' }), trunk: sel(tcx.trunk ? [[tcx.trunk.name, tcx.trunk.name]] : [['', '— aucun trunk —']], r?.trunk || '') };
      const msg = err();
      return [h('h2', {}, r ? `Règle « ${r.name} »` : 'Ajouter une règle sortante'), h('div', { class: 'wz-form' }, field('Nom', f.name), field('Appels vers les numéros commençant par', f.prefix, 'Ex. 0 pour la France, 1 pour les urgences (15, 17, 18, 112).'), field('Faire sortir par', f.trunk)), msg,
        btns(() => {
          const val = { name: f.name.value.trim(), prefix: num(f.prefix.value), trunk: f.trunk.value };
          if (!val.name || !val.trunk) { msg.textContent = 'Un nom et un trunk.'; return; }
          if (r) Object.assign(r, val); else tcx.outbound.push(val);
          form = null; draw(); S.emit('tcx-out-saved', { rule: r || val });
        })];
    }
    return [bar('Règles sortantes', () => { form = 'add'; draw(); }), h('p', { class: 'wz-mut' }, 'Quels numéros peuvent sortir, et par quel trunk. Lues de haut en bas.'),
      h('div', { class: 'wz-list' }, row('head u3', ['Nom', 'Commence par', 'Trunk']), tcx.outbound.length ? tcx.outbound.map((r) => row('u3', [r.name, r.prefix || '(tout)', r.trunk], () => { form = r; draw(); })) : h('div', { class: 'wz-empty' }, 'Aucune règle : aucun appel ne peut sortir.'))];
  }
  function draw() {
    put(navEl, NAV.map(([k, ic, t]) => h('button', { type: 'button', class: page === k ? 'on' : '', onclick: () => go(k) }, h('span', {}, ic), h('small', {}, t))));
    put(main, { dash, users, phones, groups, trunks, in: inbound, out: outbound }[page]());
  }
  el.append(h('div', { class: 'wz-top tcx-top' }, h('span', { class: 'wz-logo tcx-logo' }, '3CX'), h('b', {}, 'Console d’administration'), h('span', { class: 'wz-mut' }, tcx.host), h('span', { class: 'wz-who' }, '👤 admin')), h('div', { class: 'wz-main' }, navEl, main));
  draw();
  return { el, refresh: draw, go };
}
