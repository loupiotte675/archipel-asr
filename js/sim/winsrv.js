// Les consoles de l'île Windows Server : Serveur local, Windows Update, DHCP, DNS, Services de fichiers (partages,
// clichés instantanés), Gestionnaire de ressources du serveur de fichiers (quotas, filtres), DFS, Sites et services AD
// (contrôleurs, maîtres d'opérations, réplication), l'assistant de promotion en contrôleur de domaine, et les cmdlets
// PowerShell qui vont avec (srvCmds, pour psengine). Tout est inventé.
//
// W = srvWorld(o) : { host, ip, mask, gw, dnsIp, domain, os, edition, roles:Set, tz, dhcp, dns, dcs, fs, updates, events }
// Évènements (via = 'gui' | 'ps') :
//   srv-local {}  srv-rename { name }  role-add (roles.js)
//   wu-check {}  wu-install { kbs }  wu-restart {}  wu-hours { start, end }
//   dhcp-auth { ok }  dhcp-scope { action: 'new'|'state'|'range', id, active }  dhcp-excl { id, start, end }
//   dhcp-opt { id, code, value }  dhcp-resv { id, ip, mac, name }  dhcp-view { id, part }
//   dns-rec { action: 'add'|'del'|'set', zone, name, type, data, ptr }  dns-zone { name, reverse }  dns-fwd { ips }  dns-cache {}  dns-view { zone }
//   fs-share { name, path, group }  fs-shadow { action: 'enable'|'create', vol }  fsrm-quota { path, limit, hard }  fsrm-screen { path, group }
//   dfs-link { name, target }  ad-repl { from, to, ok }  ad-dcs {}  ad-fsmo {}  ad-promote { name, domain, dns, gc }  w32-resync { ok }
import { h } from '../ui.js';
import { winFrame, btn } from './win.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const inp = (value = '', o = {}) => h('input', { class: 'win-in', value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...o });
const fld = (label, el) => h('label', { class: 'ad-f' }, h('span', {}, label), el);
const chk = (label, checked = false, aria) => { const box = h('input', { type: 'checkbox', checked, 'aria-label': aria || label }); return { el: h('label', { class: 'wcheck' }, box, ' ', label), box }; };
const low = (t) => String(t ?? '').toLowerCase().trim();
const ICON = (c) => `<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" rx="2" fill="${c}"/><rect x="4.5" y="5" width="7" height="1.6" fill="#fff"/><rect x="4.5" y="8" width="7" height="1.6" fill="#fff"/><rect x="4.5" y="11" width="4" height="1.6" fill="#fff"/></svg>`;
export const ipNum = (ip) => String(ip).split('.').reduce((a, b) => a * 256 + (+b), 0);
export const numIp = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
export const validIp = (t) => /^(\d{1,3})(\.\d{1,3}){3}$/.test(String(t).trim()) && String(t).trim().split('.').every((x) => +x <= 255);
export const normMac = (m) => String(m).toUpperCase().replace(/[^0-9A-F]/g, '').replace(/(..)(?!$)/g, '$1-');
const net24 = (ip) => String(ip).split('.').slice(0, 3).join('.');
const revName = (ip) => `${String(ip).split('.').slice(0, 3).reverse().join('.')}.in-addr.arpa`;

// ---------- Le monde du serveur ----------
export function srvWorld(o = {}) {
  const W = {
    host: 'SRV-DC01', ip: '192.168.10.10', mask: '255.255.255.0', gw: '192.168.10.1', dnsIp: '127.0.0.1', domain: 'entreprise.local',
    os: 'Microsoft Windows Server 2022', edition: 'Standard', tz: '(UTC+01:00) Bruxelles, Copenhague, Madrid, Paris', dhcpClient: false,
    roles: new Set(['ad-ds', 'dns', 'fs']), lastCheck: 'il y a 9 jours', lastInstall: 'il y a 32 jours', hours: [8, 18], rebootPending: false,
    dhcp: { installed: false, authorized: false, scopes: [] },
    dns: { zones: [{ name: 'entreprise.local', reverse: false, ad: true, recs: [] }], forwarders: [], cache: 0 },
    dcs: [], fsmo: {}, timeOk: true,
    fs: { shares: [{ name: 'Commun', path: 'D:\\Partages\\Commun', group: 'Utilisateurs du domaine' }], quotas: [], screens: [], dfs: { ns: '\\\\entreprise.local\\Partages', links: [] }, shadow: { vol: 'D:', on: false, copies: [] } },
    updates: [], hotfix: [], events: [], subs: new Set(), ...o,
  };
  if (!W.dcs.length) W.dcs = [{ name: 'SRV-DC01', ip: '192.168.10.10', site: 'Siege', gc: true, ok: true, last: 'il y a 4 min' }];
  if (!Object.keys(W.fsmo).length) W.fsmo = { pdc: W.dcs[0].name, rid: W.dcs[0].name, infra: W.dcs[0].name, schema: W.dcs[0].name, naming: W.dcs[0].name };
  W.refresh = () => W.subs.forEach((f) => f());
  return W;
}
// Une étendue DHCP.
export const scope = (o) => ({ name: 'LAN', start: '192.168.10.100', end: '192.168.10.199', mask: '255.255.255.0', lease: 8, active: true, excl: [], opts: {}, resv: [], leases: [], ...o, get id() { return net24(this.start) + '.0'; } });
export const rec = (name, type, data) => ({ name, type, data });
export const findScope = (W, id) => W.dhcp.scopes.find((s) => s.id === String(id).trim() || net24(s.start) === net24(id));
export const findZone = (W, n) => W.dns.zones.find((z) => low(z.name) === low(n));
export const scopeSize = (s) => ipNum(s.end) - ipNum(s.start) + 1 - s.excl.reduce((a, [x, y]) => a + ipNum(y) - ipNum(x) + 1, 0);
export const scopeUsed = (s) => s.leases.length + s.resv.length;

// ---------- Une console « MMC » : arbre à gauche, contenu à droite ----------
function mmc({ title, icon, nodes, view }) {
  let cur = null;
  const tree = h('div', { class: 'ad-tree ws-tree' }), main = h('div', { class: 'ad-list ws-main' });
  const draw = () => {
    const ns = nodes();
    if (!cur || !ns.some((n) => n.id === cur)) cur = ns[0]?.id;
    put(tree, ns.map((n) => h('div', { class: 'ad-node' + (n.id === cur ? ' sel' : ''), style: `padding-left:${4 + n.depth * 12}px` }, h('span', { class: 'tw' }, n.leaf ? '' : '⌄'), h('span', { class: 'ad-lbl', 'data-node': n.label, onclick: () => go(n.id) }, n.icon ? h('span', {}, n.icon + ' ') : null, h('span', {}, n.label)))));
    put(main, view(cur, draw));
  };
  const go = (id) => { cur = id; draw(); };
  const el = winFrame({ title, icon, cls: 'ad-win', body: h('div', { class: 'win-body' }, h('div', { class: 'ad-panes ws-panes' }, tree, main)) });
  return { el, draw, go, get cur() { return cur; } };
}
const table = (cols, rows, onRow) => h('div', { class: 'ws-table' }, h('div', { class: 'ad-row head ws-row', style: `grid-template-columns:repeat(${cols.length}, minmax(0,1fr))` }, cols.map((c) => h('span', {}, c))),
  rows.length ? rows.map((r, i) => h('div', { class: 'ad-row ws-row', style: `grid-template-columns:repeat(${cols.length}, minmax(0,1fr))`, onclick: onRow ? () => onRow(i) : null }, r.map((c) => h('span', {}, String(c ?? ''))))) : h('div', { class: 'ad-empty' }, 'Aucun élément.'));
const bar = (...xs) => h('div', { class: 'ev-bar ws-bar' }, ...xs.filter(Boolean));
// Une boîte de dialogue simple : champs + OK. ok(values) renvoie un message d'erreur (texte) ou rien.
function dialog(host, title, fields, ok, okLabel = 'OK') {
  const els = fields.map((f) => (f.check ? chk(f.label, !!f.value, f.label) : { el: fld(f.label, f.select ? h('select', { class: 'win-in', 'aria-label': f.label }, f.select.map((o) => h('option', { value: o, selected: o === f.value }, o))) : inp(f.value || '', { 'aria-label': f.label, placeholder: f.ph || '' })) }));
  const msg = h('p', { class: 'bad ws-msg' });
  const get = () => fields.map((f, i) => (f.check ? els[i].box.checked : els[i].el.querySelector('input,select').value.trim()));
  const close = host.openDialog(winFrame({ title, dialog: true, onClose: () => close(), body: h('div', { class: 'win-body dlg-body ws-dlg' }, ...els.map((x) => x.el), msg, h('div', { class: 'brow end' }, btn(okLabel, () => { const e = ok(get()); if (e) msg.textContent = e; else close(); }, { primary: true }), btn('Annuler', () => close()))) }));
  return close;
}

// ---------- Serveur local (Gestionnaire de serveur › Serveur local) ----------
export function localApp({ S, W, host }) {
  const body = h('div', { class: 'win-body ws-local' });
  const row = (k, v, on) => h('div', { class: 'ws-prop' }, h('span', {}, k), on ? h('button', { class: 'ws-link', onclick: on }, v) : h('b', {}, v));
  const draw = () => put(body, h('h3', {}, 'PROPRIÉTÉS', h('small', {}, ` Pour ${W.host}`)),
    row('Nom de l’ordinateur', W.host, () => rename()), row('Domaine', W.domain || 'WORKGROUP'),
    row('Ethernet0', W.dhcpClient ? 'Adresse IPv4 attribuée par DHCP' : `${W.ip}, IPv6 activé`), row('Serveur DNS (carte)', W.dnsIp),
    row('Système d’exploitation', `${W.os} ${W.edition}`), row('Fuseau horaire', W.tz),
    row('Rôles installés', [...W.roles].length ? [...W.roles].join(', ') : 'aucun'),
    row('Dernière recherche de mises à jour', W.lastCheck, () => host.show('wu', 'menu')), row('Dernière installation des mises à jour', W.lastInstall, () => host.show('wu', 'menu')),
    W.rebootPending ? h('p', { class: 'bad' }, '⚠️ Redémarrage requis.', ' ', btn('Redémarrer maintenant', () => { doRestart(S, W, 'gui'); draw(); })) : null);
  function rename() {
    dialog(host, 'Modifications du nom ou du domaine de l’ordinateur', [{ label: 'Nom de l’ordinateur', value: W.host }], ([n]) => {
      if (!/^[A-Za-z0-9-]{1,15}$/.test(n) || /^\d+$/.test(n)) return 'Nom invalide : 15 caractères au plus, lettres, chiffres et tirets.';
      W.newName = n.toUpperCase(); W.rebootPending = true; S.emit('srv-rename', { name: W.newName, via: 'gui' }); draw(); S.coach('Il faut redémarrer pour appliquer le nouveau nom.');
    });
  }
  W.subs.add(draw); draw();
  return { id: 'local', title: 'Serveur local', short: 'Serveur local', icon: ICON('#5b6770'), el: winFrame({ title: 'Gestionnaire de serveur › Serveur local', icon: ICON('#5b6770'), body }), onOpen: () => { draw(); S.emit('srv-local', {}); } };
}

// ---------- Windows Update (Paramètres) ----------
export function updateApp({ S, W, host }) {
  const body = h('div', { class: 'win-body ws-wu' });
  const draw = () => {
    const pend = W.updates.filter((u) => u.state === 'pending');
    put(body, h('h3', {}, 'Windows Update'),
      W.rebootPending ? h('div', { class: 'ws-wu-state bad' }, '🔄 Redémarrage requis', h('div', {}, btn('Redémarrer maintenant', () => restart(), { primary: true })))
        : pend.length ? h('div', { class: 'ws-wu-state' }, `📥 ${pend.length} mise(s) à jour disponible(s)`, h('div', {}, btn('Installer maintenant', () => install(), { primary: true })))
        : h('div', { class: 'ws-wu-state ok' }, '✅ Vous êtes à jour', h('small', {}, ` · Dernière recherche : ${W.lastCheck}`)),
      h('div', {}, btn('Rechercher des mises à jour', () => check())),
      pend.length ? table(['Mise à jour', 'KB', 'Taille'], pend.map((u) => [u.title, u.kb, u.size])) : null,
      h('div', { class: 'ws-prop' }, h('span', {}, 'Heures d’activité'), h('button', { class: 'ws-link', onclick: () => hours() }, `${W.hours[0]} h – ${W.hours[1]} h`)),
      h('details', { ontoggle: (e) => { if (e.target.open) S.emit('wu-history', { via: 'gui' }); } }, h('summary', {}, 'Historique des mises à jour'), table(['KB', 'Installée le'], W.hotfix.map((x) => [x.kb, x.date]))));
  };
  function check() { W.lastCheck = 'à l’instant'; W.updates.forEach((u) => { if (u.state === 'hidden') u.state = 'pending'; }); S.emit('wu-check', { via: 'gui' }); W.refresh(); draw(); }
  function install() { const kbs = W.updates.filter((u) => u.state === 'pending').map((u) => u.kb); W.updates.forEach((u) => { if (u.state === 'pending') u.state = 'installed'; }); W.rebootPending = true; W.lastInstall = 'à l’instant'; S.emit('wu-install', { kbs, via: 'gui' }); W.refresh(); draw(); }
  function restart() { doRestart(S, W, 'gui'); draw(); }
  function hours() { dialog(host, 'Modifier les heures d’activité', [{ label: 'Heure de début', value: String(W.hours[0]) }, { label: 'Heure de fin', value: String(W.hours[1]) }], ([a, b]) => { const x = parseInt(a, 10), y = parseInt(b, 10); if (!(x >= 0 && x <= 23 && y >= 0 && y <= 23)) return 'Heures entre 0 et 23.'; if (((y - x + 24) % 24) > 18) return 'Au plus 18 heures d’activité.'; W.hours = [x, y]; S.emit('wu-hours', { start: x, end: y, via: 'gui' }); draw(); }); }
  W.subs.add(draw); draw();
  return { id: 'wu', title: 'Windows Update', short: 'Windows Update', icon: ICON('#0067c0'), el: winFrame({ title: 'Paramètres › Windows Update', icon: ICON('#0067c0'), body }), search: ['windows update', 'mises à jour', 'mise a jour', 'update'], onOpen: () => draw() };
}
export function doRestart(S, W, via) {
  for (const u of W.updates) if (u.state === 'installed' && !W.hotfix.some((x) => x.kb === u.kb)) W.hotfix.push({ kb: u.kb, date: '22/12/2026' });
  if (W.newName) { W.host = W.newName; W.newName = null; }
  W.rebootPending = false; W.booted = true;
  for (const s of W.svcAfterBoot || []) s.Status = 'Running';
  S.emit('wu-restart', { via }); W.refresh();
}

// ---------- DHCP ----------
export function dhcpApp({ S, W, host }) {
  const nodes = () => { const n = [{ id: 'srv', label: `${W.host.toLowerCase()}.${W.domain}`, depth: 0 }, { id: 'v4', label: 'IPv4', depth: 1 }]; for (const s of W.dhcp.scopes) { n.push({ id: `s:${s.id}`, label: `Étendue [${s.id}] ${s.name}${s.active ? '' : ' (inactive)'}`, depth: 2 }); for (const [p, l] of [['pool', 'Pool d’adresses'], ['leases', 'Baux d’adresses'], ['resv', 'Réservations'], ['opts', 'Options d’étendue']]) n.push({ id: `${p}:${s.id}`, label: l, depth: 3, leaf: true }); } return n; };
  const view = (cur) => {
    if (!W.dhcp.installed) return h('div', { class: 'ad-empty' }, 'Le rôle Serveur DHCP n’est pas installé sur ce serveur.');
    const [kind, id] = String(cur).split(':'); const s = id ? findScope(W, id) : null;
    if (kind === 'srv') return [bar(h('b', {}, W.host), ' · ', W.dhcp.authorized ? '✅ autorisé dans Active Directory' : '⛔ non autorisé', h('span', { class: 'grow' }), W.dhcp.authorized ? null : btn('Autoriser', () => { W.dhcp.authorized = true; S.emit('dhcp-auth', { ok: true, via: 'gui' }); M.draw(); })), h('p', { class: 'small' }, W.dhcp.authorized ? 'Le serveur peut distribuer des adresses.' : 'Un serveur DHCP non autorisé (flèche rouge) ne distribue AUCUNE adresse dans un domaine. Clic droit › Autoriser.')];
    if (kind === 'v4') return [bar(h('b', {}, 'IPv4'), h('span', { class: 'grow' }), btn('Nouvelle étendue…', () => newScope())), table(['Étendue', 'Nom', 'État', 'Utilisation'], W.dhcp.scopes.map((x) => [x.id, x.name, x.active ? 'Active' : 'Inactive', `${scopeUsed(x)} / ${scopeSize(x)}`]), (i) => M.go(`s:${W.dhcp.scopes[i].id}`))];
    if (!s) return h('div', { class: 'ad-empty' }, 'Choisis une étendue.');
    S.emit('dhcp-view', { id: s.id, part: kind });
    if (kind === 's') return [bar(h('b', {}, `Étendue [${s.id}] ${s.name}`), h('span', { class: 'grow' }), btn(s.active ? 'Désactiver' : 'Activer', () => { s.active = !s.active; S.emit('dhcp-scope', { action: 'state', id: s.id, active: s.active, via: 'gui' }); M.draw(); }), btn('Propriétés…', () => props(s))), table(['Propriété', 'Valeur'], [['Adresse de début', s.start], ['Adresse de fin', s.end], ['Masque', s.mask], ['Durée du bail', `${s.lease} jour(s)`], ['Utilisation', `${scopeUsed(s)} / ${scopeSize(s)} (${Math.round((100 * scopeUsed(s)) / Math.max(1, scopeSize(s)))} %)`]])];
    if (kind === 'pool') return [bar(h('b', {}, 'Pool d’adresses'), h('span', { class: 'grow' }), btn('Nouvelle plage d’exclusion…', () => excl(s))), table(['Adresse IP de début', 'Adresse IP de fin', 'Description'], [[s.start, s.end, 'Plage d’adresses pour la distribution'], ...s.excl.map(([a, b]) => [a, b, 'Adresses exclues de la distribution'])])];
    if (kind === 'leases') return [bar(h('b', {}, 'Baux d’adresses'), ` · ${s.leases.length} bail(aux)`), table(['Adresse IP', 'Nom', 'Expiration', 'Adresse MAC'], s.leases.map((l) => [l.ip, l.name, l.exp, l.mac]))];
    if (kind === 'resv') return [bar(h('b', {}, 'Réservations'), h('span', { class: 'grow' }), btn('Nouvelle réservation…', () => resv(s))), table(['Nom', 'Adresse IP', 'Adresse MAC'], s.resv.map((r) => [r.name, r.ip, r.mac]))];
    if (kind === 'opts') return [bar(h('b', {}, 'Options d’étendue'), h('span', { class: 'grow' }), btn('Configurer les options…', () => opts(s))), table(['Option', 'Valeur'], Object.entries(s.opts).map(([k, v]) => [{ 3: '003 Routeur', 6: '006 Serveurs DNS', 15: '015 Nom de domaine DNS' }[k], [].concat(v).join(', ')]))];
    return null;
  };
  const M = mmc({ title: 'DHCP', icon: ICON('#2e7d32'), nodes, view });
  function newScope() {
    dialog(host, 'Assistant Nouvelle étendue', [{ label: 'Nom', ph: 'ex. LAN-Etage2' }, { label: 'Adresse IP de début', ph: '192.168.20.100' }, { label: 'Adresse IP de fin', ph: '192.168.20.199' }, { label: 'Masque de sous-réseau', value: '255.255.255.0' }, { label: 'Durée du bail (jours)', value: '8' }, { label: 'Routeur (passerelle par défaut)', ph: '192.168.20.1' }, { label: 'Serveur DNS', ph: 'adresse du serveur DNS' }, { label: 'Nom de domaine parent', value: W.domain }, { label: 'Activer cette étendue maintenant', check: true, value: true }], ([name, a, b, m, l, gw, dns, dom, act]) => {
      if (!name) return 'Donne un nom à l’étendue.';
      if (!validIp(a) || !validIp(b)) return 'Adresses de début et de fin invalides.';
      if (net24(a) !== net24(b) || ipNum(b) < ipNum(a)) return 'La fin doit être après le début, dans le même réseau.';
      if (gw && (!validIp(gw) || net24(gw) !== net24(a))) return 'Le routeur doit être une adresse du même réseau.';
      if (findScope(W, a)) return 'Une étendue existe déjà pour ce réseau.';
      const s = scope({ name, start: a, end: b, mask: m || '255.255.255.0', lease: parseInt(l, 10) || 8, active: !!act });
      if (gw) s.opts[3] = gw; if (dns) s.opts[6] = dns.split(/[,; ]+/).filter(Boolean); if (dom) s.opts[15] = dom;
      W.dhcp.scopes.push(s); S.emit('dhcp-scope', { action: 'new', id: s.id, active: s.active, via: 'gui' });
      for (const [c, v] of Object.entries(s.opts)) S.emit('dhcp-opt', { id: s.id, code: +c, value: v, via: 'gui' });
      M.go(`s:${s.id}`);
    }, 'Terminer');
  }
  function props(s) { dialog(host, `Propriétés de l’étendue [${s.id}]`, [{ label: 'Adresse IP de début', value: s.start }, { label: 'Adresse IP de fin', value: s.end }, { label: 'Durée du bail (jours)', value: String(s.lease) }], ([a, b, l]) => { if (!validIp(a) || !validIp(b) || net24(a) !== net24(s.start) || net24(b) !== net24(s.start) || ipNum(b) < ipNum(a)) return 'Plage invalide (même réseau, fin après début).'; s.start = a; s.end = b; s.lease = parseInt(l, 10) || s.lease; S.emit('dhcp-scope', { action: 'range', id: s.id, start: a, end: b, lease: s.lease, via: 'gui' }); M.draw(); }); }
  function excl(s) { dialog(host, 'Ajouter une exclusion', [{ label: 'Adresse IP de début' }, { label: 'Adresse IP de fin' }], ([a, b]) => { if (!validIp(a)) return 'Adresse de début invalide.'; b = b || a; if (!validIp(b) || ipNum(a) < ipNum(s.start) || ipNum(b) > ipNum(s.end) || ipNum(b) < ipNum(a)) return `L’exclusion doit être DANS la plage ${s.start} – ${s.end}.`; s.excl.push([a, b]); S.emit('dhcp-excl', { id: s.id, start: a, end: b, via: 'gui' }); M.draw(); }, 'Ajouter'); }
  function resv(s) { dialog(host, 'Nouvelle réservation', [{ label: 'Nom de réservation' }, { label: 'Adresse IP', value: net24(s.start) + '.' }, { label: 'Adresse MAC', ph: '00-15-5D-…' }], ([n, ip, mac]) => addResv(S, W, s, n, ip, mac, 'gui') || M.draw(), 'Ajouter'); }
  function opts(s) { dialog(host, `Options de l’étendue [${s.id}]`, [{ label: '003 Routeur', value: s.opts[3] || '' }, { label: '006 Serveurs DNS', value: [].concat(s.opts[6] || []).join(', ') }, { label: '015 Nom de domaine DNS', value: s.opts[15] || '' }], ([r, d, dom]) => { if (r && (!validIp(r) || net24(r) !== net24(s.start))) return 'Le routeur doit être une adresse du réseau de l’étendue.'; const dl = d.split(/[,; ]+/).filter(Boolean); if (dl.some((x) => !validIp(x))) return 'Adresse de serveur DNS invalide.'; for (const [c, v, old] of [[3, r, s.opts[3]], [6, dl, s.opts[6]], [15, dom, s.opts[15]]]) { if (JSON.stringify(v) === JSON.stringify(old ?? (c === 6 ? [] : ''))) continue; if (v && v.length) s.opts[c] = v; else delete s.opts[c]; S.emit('dhcp-opt', { id: s.id, code: c, value: v, via: 'gui' }); } M.draw(); }); }
  W.subs.add(() => M.draw()); M.draw();
  return { id: 'dhcp', title: 'DHCP', short: 'DHCP', icon: ICON('#2e7d32'), el: M.el, onOpen: () => M.draw() };
}
function addResv(S, W, s, n, ip, mac, via) {
  if (!n) return 'Donne un nom à la réservation.';
  if (!validIp(ip) || net24(ip) !== net24(s.start)) return `L’adresse doit être dans le réseau ${s.id}.`;
  const m = normMac(mac); if (m.replace(/-/g, '').length !== 12) return 'Adresse MAC invalide (12 caractères hexadécimaux).';
  if (s.resv.some((r) => r.ip === ip)) return 'Cette adresse est déjà réservée.';
  const holder = s.leases.find((l) => l.ip === ip && l.mac !== m); if (holder) return `L’adresse ${ip} est déjà louée à ${holder.name}. Choisis une adresse libre, hors bail.`;
  s.resv.push({ name: n, ip, mac: m }); S.emit('dhcp-resv', { id: s.id, ip, mac: m, name: n, via }); return null;
}

// ---------- DNS ----------
export function dnsApp({ S, W, host }) {
  const nodes = () => [{ id: 'srv', label: W.host, depth: 0 }, { id: 'fwd', label: 'Zones de recherche directes', depth: 1 }, ...W.dns.zones.filter((z) => !z.reverse).map((z) => ({ id: `z:${z.name}`, label: z.name, depth: 2, leaf: true })), { id: 'rev', label: 'Zones de recherche inversées', depth: 1 }, ...W.dns.zones.filter((z) => z.reverse).map((z) => ({ id: `z:${z.name}`, label: z.name, depth: 2, leaf: true })), { id: 'redir', label: 'Redirecteurs', depth: 1, leaf: true }];
  const view = (cur) => {
    if (cur === 'srv') return [bar(h('b', {}, W.host), h('span', { class: 'grow' }), btn('Effacer le cache', () => { W.dns.cache = 0; S.emit('dns-cache', { via: 'gui' }); M.draw(); })), h('p', { class: 'small' }, 'Le serveur DNS de l’entreprise : il traduit les noms (intranet, srv-fic01…) en adresses IP.')];
    if (cur === 'fwd' || cur === 'rev') return [bar(h('b', {}, cur === 'fwd' ? 'Zones de recherche directes' : 'Zones de recherche inversées'), h('span', { class: 'grow' }), btn('Nouvelle zone…', () => newZone(cur === 'rev'))), table(['Nom', 'Type', 'État'], W.dns.zones.filter((z) => z.reverse === (cur === 'rev')).map((z) => [z.name, z.ad ? 'Intégrée à Active Directory - Principale' : 'Principale', 'En cours d’exécution']), (i) => M.go(`z:${W.dns.zones.filter((z) => z.reverse === (cur === 'rev'))[i].name}`))];
    if (cur === 'redir') return [bar(h('b', {}, 'Redirecteurs'), h('span', { class: 'grow' }), btn('Modifier…', () => fwd())), h('p', { class: 'small' }, 'Quand le serveur ne connaît pas un nom (sur Internet), il demande à ces serveurs.'), table(['Adresse IP'], W.dns.forwarders.map((x) => [x]))];
    const z = findZone(W, String(cur).slice(2)); if (!z) return null;
    S.emit('dns-view', { zone: z.name });
    return [bar(h('b', {}, z.name), h('span', { class: 'grow' }), z.reverse ? btn('Nouveau pointeur (PTR)…', () => newPtr(z)) : [btn('Nouvel hôte (A)…', () => newA(z)), btn('Nouvel alias (CNAME)…', () => newCname(z))]),
      table(['Nom', 'Type', 'Données'], [['(identique au dossier parent)', 'Source de nom (SOA)', `${W.host.toLowerCase()}.${W.domain}`], ...z.recs.map((r) => [r.name, { A: 'Hôte (A)', CNAME: 'Alias (CNAME)', PTR: 'Pointeur (PTR)', MX: 'Serveur de messagerie (MX)' }[r.type] || r.type, r.data])], (i) => { if (i > 0) recMenu(z, z.recs[i - 1]); })];
  };
  const M = mmc({ title: 'Gestionnaire DNS', icon: ICON('#1565c0'), nodes, view });
  function newA(z) { dialog(host, 'Nouvel hôte', [{ label: 'Nom (utilise le domaine parent si vide)' }, { label: 'Adresse IP' }, { label: 'Créer un pointeur d’enregistrement PTR associé', check: true }], ([n, ip, ptr]) => addA(S, W, z, n, ip, ptr, 'gui') || M.draw(), 'Ajouter un hôte'); }
  function newCname(z) { dialog(host, 'Nouvel enregistrement de ressource (alias)', [{ label: 'Nom de l’alias' }, { label: 'Nom de domaine complet (FQDN) pour l’hôte de destination', ph: `srv-app01.${z.name}` }], ([n, t]) => addCname(S, W, z, n, t, 'gui') || M.draw()); }
  function newPtr(z) { dialog(host, 'Nouveau pointeur', [{ label: 'Adresse IP de l’hôte' }, { label: 'Nom de l’hôte', ph: `srv-x.${W.domain}` }], ([ip, n]) => { if (!validIp(ip) || revName(ip) !== z.name) return `L’adresse doit appartenir à cette zone (${z.name}).`; if (!n) return 'Indique le nom de l’hôte.'; z.recs.push(rec(ip.split('.')[3], 'PTR', n)); S.emit('dns-rec', { action: 'add', zone: z.name, name: ip.split('.')[3], rtype: 'PTR', data: n, via: 'gui' }); M.draw(); }); }
  function recMenu(z, r) { dialog(host, `Enregistrement ${r.name} (${r.type})`, [{ label: 'Action', select: ['Modifier', 'Supprimer'], value: 'Modifier' }, { label: 'Données', value: r.data }], ([act, d]) => { if (act === 'Supprimer') { z.recs.splice(z.recs.indexOf(r), 1); S.emit('dns-rec', { action: 'del', zone: z.name, name: r.name, rtype: r.type, data: r.data, via: 'gui' }); M.draw(); return; } if (r.type === 'A' && !validIp(d)) return 'Adresse IP invalide.'; const old = r.data; r.data = d; if (old !== d) S.emit('dns-rec', { action: 'set', zone: z.name, name: r.name, rtype: r.type, data: d, old, via: 'gui' }); M.draw(); }, 'Appliquer'); }
  function newZone(reverse) { dialog(host, 'Assistant Nouvelle zone', [{ label: 'Type de zone', select: ['Zone principale'], value: 'Zone principale' }, { label: 'Enregistrer la zone dans Active Directory', check: true, value: true }, reverse ? { label: 'ID réseau (3 premiers octets)', ph: '192.168.10' } : { label: 'Nom de la zone', ph: 'exemple.local' }], ([, ad, v]) => { const name = reverse ? (/^\d{1,3}(\.\d{1,3}){2}$/.test(v) ? revName(v + '.0') : null) : low(v); if (!name) return reverse ? 'ID réseau du type 192.168.10.' : 'Nom de zone requis.'; if (findZone(W, name)) return 'Cette zone existe déjà.'; W.dns.zones.push({ name, reverse, ad: !!ad, recs: [] }); S.emit('dns-zone', { name, reverse, ad: !!ad, via: 'gui' }); M.go(`z:${name}`); }, 'Terminer'); }
  function fwd() { dialog(host, 'Propriétés › Redirecteurs', [{ label: 'Adresses IP des redirecteurs (séparées par des virgules)', value: W.dns.forwarders.join(', ') }], ([v]) => { const ips = v.split(/[,; ]+/).filter(Boolean); if (ips.some((x) => !validIp(x))) return 'Adresse IP invalide.'; W.dns.forwarders = ips; S.emit('dns-fwd', { ips, via: 'gui' }); M.draw(); }); }
  W.subs.add(() => M.draw()); M.draw();
  return { id: 'dns', title: 'DNS', short: 'DNS', icon: ICON('#1565c0'), el: M.el, run: 'dnsmgmt.msc', onOpen: () => M.draw() };
}
function addA(S, W, z, n, ip, ptr, via) {
  if (!validIp(ip)) return 'Adresse IP invalide.';
  n = low(n) || '@';
  if (z.recs.some((r) => low(r.name) === n && r.type === 'A' && r.data === ip)) return 'Cet enregistrement existe déjà.';
  z.recs.push(rec(n, 'A', ip)); S.emit('dns-rec', { action: 'add', zone: z.name, name: n, rtype: 'A', data: ip, ptr: !!ptr, via });
  if (ptr) { const rz = findZone(W, revName(ip)); if (!rz) return S.coach('Le PTR n’a pas pu être créé : la zone inversée de ce réseau n’existe pas.'), null; rz.recs.push(rec(ip.split('.')[3], 'PTR', `${n}.${z.name}`)); S.emit('dns-rec', { action: 'add', zone: rz.name, name: ip.split('.')[3], rtype: 'PTR', data: `${n}.${z.name}`, via }); }
  return null;
}
function addCname(S, W, z, n, t, via) {
  n = low(n); t = low(t).replace(/\.$/, '');
  if (!n) return 'Nom de l’alias requis.';
  if (!t) return 'Indique l’hôte de destination.';
  if (z.recs.some((r) => low(r.name) === n)) return `Un enregistrement « ${n} » existe déjà : un alias ne peut pas avoir le même nom qu’un autre enregistrement.`;
  z.recs.push(rec(n, 'CNAME', t)); S.emit('dns-rec', { action: 'add', zone: z.name, name: n, rtype: 'CNAME', data: t, via }); return null;
}
// Résolution d'un nom avec les zones du serveur (suit les alias).
export function resolve(W, name) {
  let n = low(name).replace(/\.$/, '');
  for (let k = 0; k < 5; k++) {
    const z = W.dns.zones.filter((x) => !x.reverse).find((x) => n === x.name || n.endsWith('.' + x.name)) || W.dns.zones[0];
    const short = n === z.name ? '@' : n.endsWith('.' + z.name) ? n.slice(0, -z.name.length - 1) : n;
    const r = z.recs.find((x) => low(x.name) === short);
    if (!r) return null;
    if (r.type === 'A') return { name: n, ip: r.data, via: k ? 'alias' : 'A' };
    if (r.type === 'CNAME') { n = r.data; continue; }
    return null;
  }
  return null;
}

// ---------- Services de fichiers et de stockage (partages + clichés instantanés) ----------
export function fsmApp({ S, W, host }) {
  const body = h('div', { class: 'win-body ws-fsm' });
  const draw = () => put(body, bar(h('b', {}, 'PARTAGES'), ` · ${W.fs.shares.length}`, h('span', { class: 'grow' }), btn('Nouveau partage…', () => newShare())), table(['Partage', 'Chemin local', 'Accès « Modifier »'], W.fs.shares.map((s) => [s.name, s.path, s.group])),
    bar(h('b', {}, `CLICHÉS INSTANTANÉS · ${W.fs.shadow.vol}`), ' · ', W.fs.shadow.on ? 'activés' : 'désactivés', h('span', { class: 'grow' }), W.fs.shadow.on ? btn('Créer maintenant', () => { W.fs.shadow.copies.push('22/12/2026 ' + String(9 + W.fs.shadow.copies.length).padStart(2, '0') + ':30'); S.emit('fs-shadow', { action: 'create', vol: W.fs.shadow.vol, via: 'gui' }); draw(); }) : btn('Activer', () => { W.fs.shadow.on = true; W.fs.shadow.copies.push('22/12/2026 09:30'); S.emit('fs-shadow', { action: 'enable', vol: W.fs.shadow.vol, via: 'gui' }); draw(); })),
    table(['Clichés existants'], W.fs.shadow.copies.map((c) => [c])), h('p', { class: 'small' }, 'Les clichés instantanés permettent aux utilisateurs de récupérer eux-mêmes une « version précédente » d’un fichier (clic droit › Propriétés › Versions précédentes).'));
  function newShare() { dialog(host, 'Assistant Nouveau partage (SMB rapide)', [{ label: 'Nom du partage' }, { label: 'Chemin local', ph: 'D:\\Partages\\…' }, { label: 'Groupe avec l’accès Modifier', ph: 'GG_…' }], ([n, p, g]) => addShare(S, W, n, p, g, 'gui') || draw(), 'Créer'); }
  W.subs.add(draw); draw();
  return { id: 'fsm', title: 'Services de fichiers et de stockage', short: 'Fichiers et stockage', icon: ICON('#8d6e63'), el: winFrame({ title: 'Gestionnaire de serveur › Services de fichiers et de stockage', icon: ICON('#8d6e63'), body }), onOpen: () => draw() };
}
function addShare(S, W, n, p, g, via) {
  if (!n || /[\\/:*?"<>|]/.test(n)) return 'Nom de partage invalide.';
  if (!/^[a-z]:\\/i.test(p || '')) return 'Chemin local du type D:\\Partages\\Nom.';
  if (W.fs.shares.some((s) => low(s.name) === low(n))) return 'Ce nom de partage existe déjà.';
  W.fs.shares.push({ name: n, path: p, group: g || '' }); S.emit('fs-share', { name: n, path: p, group: g || '', via }); return null;
}

// ---------- Gestionnaire de ressources du serveur de fichiers (quotas, filtres) ----------
export const SCREEN_GROUPS = ['Fichiers audio et vidéo', 'Fichiers exécutables', 'Fichiers image', 'Fichiers compressés'];
export function fsrmApp({ S, W, host }) {
  const nodes = () => [{ id: 'root', label: 'Gestionnaire de ressources du serveur de fichiers (Local)', depth: 0 }, { id: 'q', label: 'Gestion du quota › Quotas', depth: 1, leaf: true }, { id: 'f', label: 'Gestion du filtrage de fichiers › Filtres de fichiers', depth: 1, leaf: true }];
  const view = (cur) => cur === 'q' ? [bar(h('b', {}, 'Quotas'), h('span', { class: 'grow' }), btn('Créer un quota…', () => newQuota())), table(['Chemin', 'Limite', '% utilisé', 'Type'], W.fs.quotas.map((q) => [q.path, `${q.limit} Go`, `${Math.round((100 * q.used) / q.limit)} %`, q.hard ? 'Stricte' : 'Inconditionnelle']), (i) => editQuota(W.fs.quotas[i]))]
    : cur === 'f' ? [bar(h('b', {}, 'Filtres de fichiers'), h('span', { class: 'grow' }), btn('Créer un filtre de fichiers…', () => newScreen())), table(['Chemin', 'Groupes bloqués', 'Type'], W.fs.screens.map((s) => [s.path, s.group, 'Actif']))]
    : h('p', { class: 'small' }, 'Quotas = limiter la place d’un dossier. Filtres = interdire des types de fichiers (vidéos, exécutables…).');
  const M = mmc({ title: 'Gestionnaire de ressources du serveur de fichiers', icon: ICON('#6d4c41'), nodes, view });
  function newQuota() { dialog(host, 'Créer un quota', [{ label: 'Chemin d’accès du quota', ph: 'D:\\Partages\\…' }, { label: 'Limite (Go)' }, { label: 'Type', select: ['Quota inconditionnel (stricte)', 'Quota conditionnel (avertissement seulement)'], value: 'Quota inconditionnel (stricte)' }], ([p, l, t]) => addQuota(S, W, p, l, /incond/.test(t), 'gui') || M.draw(), 'Créer'); }
  function editQuota(q) { dialog(host, `Propriétés du quota ${q.path}`, [{ label: 'Limite (Go)', value: String(q.limit) }], ([l]) => { const n = parseFloat(String(l).replace(',', '.')); if (!(n > 0)) return 'Limite en Go, supérieure à 0.'; q.limit = n; S.emit('fsrm-quota', { path: q.path, limit: n, hard: q.hard, via: 'gui', edit: true }); M.draw(); }); }
  function newScreen() { dialog(host, 'Créer un filtre de fichiers', [{ label: 'Chemin d’accès du filtre', ph: 'D:\\Partages\\…' }, { label: 'Groupe de fichiers à bloquer', select: SCREEN_GROUPS, value: SCREEN_GROUPS[0] }], ([p, g]) => { if (!/^[a-z]:\\/i.test(p)) return 'Chemin du type D:\\Partages\\Nom.'; W.fs.screens.push({ path: p, group: g }); S.emit('fsrm-screen', { path: p, group: g, via: 'gui' }); M.draw(); }, 'Créer'); }
  W.subs.add(() => M.draw()); M.draw();
  return { id: 'fsrm', title: 'Gestionnaire de ressources du serveur de fichiers', short: 'FSRM', icon: ICON('#6d4c41'), el: M.el, onOpen: () => M.draw() };
}
function addQuota(S, W, p, l, hard, via) {
  if (!/^[a-z]:\\/i.test(p || '')) return 'Chemin du type D:\\Partages\\Nom.';
  const n = parseFloat(String(l).replace(',', '.')); if (!(n > 0)) return 'Limite en Go, supérieure à 0.';
  const old = W.fs.quotas.find((q) => low(q.path) === low(p));
  if (old) { old.limit = n; old.hard = hard; } else W.fs.quotas.push({ path: p, limit: n, used: (W.fs.used || {})[low(p)] || 0, hard });
  S.emit('fsrm-quota', { path: p, limit: n, hard, via }); return null;
}

// ---------- Gestion DFS ----------
export function dfsApp({ S, W, host }) {
  const nodes = () => [{ id: 'root', label: 'Espaces de noms', depth: 0 }, { id: 'ns', label: W.fs.dfs.ns, depth: 1, leaf: true }];
  const view = (cur) => cur === 'ns' ? [bar(h('b', {}, W.fs.dfs.ns), h('span', { class: 'grow' }), btn('Nouveau dossier…', () => newLink())), table(['Dossier', 'Cible'], W.fs.dfs.links.map((l) => [l.name, l.target])), h('p', { class: 'small' }, `Les utilisateurs ouvrent ${W.fs.dfs.ns}\\<dossier> sans savoir sur quel serveur sont les fichiers.`)] : h('p', { class: 'small' }, 'Un espace de noms DFS = une seule adresse pour tous les partages, même s’ils sont sur plusieurs serveurs.');
  const M = mmc({ title: 'Gestion du système de fichiers distribués DFS', icon: ICON('#00838f'), nodes, view });
  function newLink() { dialog(host, 'Nouveau dossier', [{ label: 'Nom' }, { label: 'Chemin d’accès à la cible du dossier', ph: '\\\\SRV-FIC01\\…' }], ([n, t]) => addLink(S, W, n, t, 'gui') || M.draw()); }
  W.subs.add(() => M.draw()); M.draw();
  return { id: 'dfs', title: 'Gestion du système de fichiers distribués DFS', short: 'DFS', icon: ICON('#00838f'), el: M.el, onOpen: () => M.draw() };
}
function addLink(S, W, n, t, via) {
  if (!n) return 'Nom du dossier requis.';
  if (!/^\\\\[^\\]+\\[^\\]+/.test(t || '')) return 'Cible du type \\\\SERVEUR\\Partage.';
  const srvN = t.split('\\')[2]; const share = t.split('\\')[3];
  if (W.fsTargets && !W.fsTargets.some((x) => low(x) === low(`${srvN}\\${share}`))) return `La cible ${t} n’existe pas (vérifie le serveur et le nom du partage).`;
  if (W.fs.dfs.links.some((l) => low(l.name) === low(n))) return 'Ce dossier existe déjà.';
  W.fs.dfs.links.push({ name: n, target: t }); S.emit('dfs-link', { name: n, target: t, via }); return null;
}

// ---------- Sites et services AD (contrôleurs, maîtres d'opérations, réplication) ----------
export function sitesApp({ S, W, host }) {
  const nodes = () => { const sites = [...new Set(W.dcs.map((d) => d.site))]; const n = [{ id: 'root', label: 'Sites', depth: 0 }]; for (const s of sites) { n.push({ id: `site:${s}`, label: s, depth: 1 }); for (const d of W.dcs.filter((x) => x.site === s)) n.push({ id: `dc:${d.name}`, label: `${d.name} › NTDS Settings`, depth: 2, leaf: true }); } n.push({ id: 'fsmo', label: 'Maîtres d’opérations', depth: 0, leaf: true }); return n; };
  const view = (cur) => {
    if (cur === 'fsmo') { S.emit('ad-fsmo', { via: 'gui' }); return [bar(h('b', {}, 'Maîtres d’opérations (FSMO)')), table(['Rôle', 'Détenu par'], [['Émulateur PDC (heure, mots de passe)', W.fsmo.pdc], ['Maître RID', W.fsmo.rid], ['Maître d’infrastructure', W.fsmo.infra], ['Maître de schéma', W.fsmo.schema], ['Maître d’attribution de noms', W.fsmo.naming]])]; }
    if (String(cur).startsWith('dc:')) { const d = W.dcs.find((x) => x.name === cur.slice(3)); const others = W.dcs.filter((x) => x !== d); return [bar(h('b', {}, `${d.name} › NTDS Settings`), ' · ', d.gc ? 'Catalogue global' : 'pas catalogue global'), table(['Connexion depuis', 'Dernière réplication', 'État'], others.map((o) => [o.name, d.last, d.ok ? 'Réussie' : `Échec : ${d.err || 'le serveur RPC n’est pas disponible'}`])), h('div', {}, others.map((o) => btn(`Répliquer maintenant depuis ${o.name}`, () => { replicate(S, W, o.name, d.name, 'gui'); M.draw(); })))]; }
    S.emit('ad-dcs', { via: 'gui' });
    return [bar(h('b', {}, 'Contrôleurs de domaine'), ` · ${W.dcs.length}`), table(['Serveur', 'Site', 'Adresse IP', 'Catalogue global', 'Réplication'], W.dcs.map((d) => [d.name, d.site, d.ip, d.gc ? 'Oui' : 'Non', d.ok ? 'OK' : 'ÉCHEC'])), h('p', { class: 'small' }, 'Chaque contrôleur de domaine a une copie de l’annuaire. La réplication recopie les changements entre eux.')];
  };
  const M = mmc({ title: 'Sites et services Active Directory', icon: ICON('#455a64'), nodes, view });
  W.subs.add(() => M.draw()); M.draw();
  return { id: 'sites', title: 'Sites et services Active Directory', short: 'Sites et services AD', icon: ICON('#455a64'), el: M.el, run: 'dssite.msc', onOpen: () => M.draw() };
}
export function replicate(S, W, from, to, via) {
  const a = W.dcs.find((x) => low(x.name) === low(from)), b = W.dcs.find((x) => low(x.name) === low(to));
  if (!a || !b) return false;
  const ok = a.online !== false && b.online !== false && !(W.replBlock && W.replBlock(a, b));
  if (ok) { b.ok = true; b.last = 'à l’instant'; b.err = null; a.ok = a.ok || !W.replBlock; }
  S.emit('ad-repl', { from: a.name, to: b.name, ok, via }); W.refresh(); return ok;
}

// ---------- Assistant de promotion en contrôleur de domaine ----------
export function promoteApp({ S, W, host }) {
  const body = h('div', { class: 'win-body ws-promo' });
  const draw = () => {
    if (!W.roles.has('ad-ds')) return put(body, h('p', { class: 'bad' }, 'Le rôle Services AD DS n’est pas installé : installe-le d’abord (Gérer › Ajouter des rôles et des fonctionnalités).'));
    if (W.promoted) return put(body, h('p', {}, `✅ ${W.host} est contrôleur de domaine de ${W.domain}.`));
    const op = h('select', { class: 'win-in', 'aria-label': 'Opération de déploiement' }, ['Ajouter un contrôleur de domaine à un domaine existant', 'Ajouter un nouveau domaine à une forêt existante', 'Ajouter une nouvelle forêt'].map((t) => h('option', {}, t)));
    const dom = inp(W.domain, { 'aria-label': 'Domaine' });
    const dns = chk('Serveur DNS (Domain Name System)', true), gc = chk('Catalogue global (GC)', true);
    const pw = inp('', { type: 'password', 'aria-label': 'Mot de passe DSRM' }), pw2 = inp('', { type: 'password', 'aria-label': 'Confirmer le mot de passe' });
    const msg = h('p', { class: 'bad' });
    put(body, h('h3', {}, 'Assistant Configuration des services de domaine Active Directory'), fld('Opération de déploiement', op), fld('Domaine', dom), dns.el, gc.el, fld('Mot de passe du mode de restauration (DSRM)', pw), fld('Confirmer le mot de passe', pw2), msg,
      btn('Installer', () => { if (op.selectedIndex !== 0) { msg.textContent = 'Ici on AJOUTE un contrôleur au domaine existant : choisis la 1re opération.'; return; } if (low(dom.value) !== low(W.domain)) { msg.textContent = `Le domaine de l’entreprise est ${W.domain}.`; return; } if (pw.value.length < 8 || !/[A-Z]/.test(pw.value) || !/[0-9]/.test(pw.value)) { msg.textContent = 'Mot de passe DSRM trop simple (8 caractères, une majuscule, un chiffre).'; return; } if (pw.value !== pw2.value) { msg.textContent = 'Les deux mots de passe ne sont pas identiques.'; return; } promote(S, W, { dns: dns.box.checked, gc: gc.box.checked, via: 'gui' }); draw(); }, { primary: true }));
  };
  W.subs.add(draw); draw();
  return { id: 'promo', title: 'Promouvoir ce serveur en contrôleur de domaine', short: 'Promotion DC', icon: ICON('#37474f'), el: winFrame({ title: 'Configuration des services de domaine Active Directory', icon: ICON('#37474f'), body }), onOpen: () => draw() };
}
function promote(S, W, { dns, gc, via }) {
  W.promoted = true; W.rebootPending = true; if (dns) W.roles.add('dns');
  if (!W.dcs.some((d) => d.name === W.host)) W.dcs.push({ name: W.host, ip: W.ip, site: W.dcs[0]?.site || 'Siege', gc, ok: true, last: 'à l’instant' });
  S.emit('ad-promote', { name: W.host, domain: W.domain, dns, gc, via }); W.refresh();
}

// ---------- L'Observateur d'événements : conversion depuis le format psengine ----------
export const evLogs = (W) => { const L = { Application: [], 'Sécurité': [], Installation: [], 'Système': [] }; const map = { System: 'Système', Security: 'Sécurité', Application: 'Application' }; for (const e of [...W.events].sort((a, b) => b.TimeCreated.v - a.TimeCreated.v)) { const k = map[e.LogName] || e.LogName; (L[k] = L[k] || []).push({ id: e.Id, level: { Erreur: 'err', Avertissement: 'warn', Critique: 'err', 'Échec de l’audit': 'ko', 'Succès de l’audit': 'ok' }[e.LevelDisplayName] || 'info', date: new Date(e.TimeCreated.v).toLocaleString('fr-FR'), source: e.ProviderName, cat: e.cat || '', text: e.Message }); } return L; };

// ---------- Les cmdlets PowerShell (extension de psengine) ----------
// srvCmds({ S, W, srv }) → ext(name, a, inp, io, tools) : renvoie un tableau (résultat) ou undefined (pas pour moi).
export function srvCmds({ S, W, srv, onRole = () => {} }) {
  const need = (role, what) => { if (!W.roles.has(role) && !(role === 'dhcp' && W.dhcp.installed)) throw new Error(`${what} : le terme n’est pas reconnu (le rôle ou ses outils de gestion ne sont pas installés sur ce serveur).`); };
  const scopeOf = (a, cmd) => { const id = a.g('scopeid'); if (id == null) throw new Error(`${cmd} : précise -ScopeId (ex. 192.168.20.0).`); const s = findScope(W, String(id)); if (!s) throw new Error(`${cmd} : l’étendue ${id} n’existe pas sur ce serveur.`); return s; };
  const zoneOf = (a, cmd) => { const n = a.g('zonename'); if (n == null) throw new Error(`${cmd} : précise -ZoneName.`); const z = findZone(W, String(n)); if (!z) throw new Error(`${cmd} : la zone ${n} n’existe pas sur le serveur ${W.host}.`); return z; };
  const fail = (m) => { if (m) throw new Error(m); };
  const str = (x) => (x == null ? '' : Array.isArray(x) ? x.join(',') : String(x));
  const ROLE_NAMES = { 'ad-domain-services': 'ad-ds', dhcp: 'dhcp', dns: 'dns', 'fs-fileserver': 'fs', 'fs-resource-manager': 'fsrm', 'fs-dfs-namespace': 'dfs', 'print-services': 'print', 'web-server': 'iis', updateservices: 'wsus', 'windows-server-backup': 'wsb', 'hyper-v': 'hyperv' };
  const FEATS = [['AD-Domain-Services', 'Services AD DS', 'ad-ds'], ['DHCP', 'Serveur DHCP', 'dhcp'], ['DNS', 'Serveur DNS', 'dns'], ['FS-FileServer', 'Serveur de fichiers', 'fs'], ['FS-Resource-Manager', 'Gestionnaire de ressources du serveur de fichiers', 'fsrm'], ['FS-DFS-Namespace', 'Espaces de noms DFS', 'dfs'], ['Print-Services', 'Services d’impression et de numérisation de document', 'print'], ['Web-Server', 'Serveur Web (IIS)', 'iis'], ['UpdateServices', 'Services WSUS', 'wsus'], ['Windows-Server-Backup', 'Sauvegarde Windows Server', 'wsb'], ['Hyper-V', 'Hyper-V', 'hyperv']];
  return async (name, a, inp, io) => {
    switch (name) {
      case 'get-windowsfeature': { const n = a.g('name', 0); return FEATS.filter(([nm]) => n == null || [].concat(n).some((p) => new RegExp('^' + String(p).replace(/\*/g, '.*') + '$', 'i').test(nm))).map(([Name, DisplayName, id]) => ({ __h: ['DisplayName', 'Name', 'InstallState'], DisplayName: `[${W.roles.has(id) ? 'X' : ' '}] ${DisplayName}`, Name, InstallState: W.roles.has(id) ? 'Installed' : 'Available', Installed: W.roles.has(id) })); }
      case 'install-windowsfeature': case 'add-windowsfeature': { const n = a.g('name', 0); if (n == null) fail('Install-WindowsFeature : précise -Name (ex. DHCP).'); const out = []; for (const x of [].concat(n)) { const id = ROLE_NAMES[low(x)]; if (!id) fail(`Install-WindowsFeature : la fonctionnalité « ${x} » est inconnue. Get-WindowsFeature donne les noms.`); W.noTools = W.noTools || new Set(); if (a.has('includemanagementtools')) W.noTools.delete(id); else if (!W.roles.has(id)) W.noTools.add(id); W.roles.add(id); if (id === 'dhcp') W.dhcp.installed = true; if (srv) srv.roles.add(id); S.emit('role-add', { role: id, tools: a.has('includemanagementtools'), restart: a.has('restart'), via: 'ps' }); onRole(id); out.push({ __h: ['Success', 'RestartNeeded', 'FeatureResult'], Success: true, RestartNeeded: 'No', FeatureResult: x }); } W.refresh(); return out; }
      case 'uninstall-windowsfeature': case 'remove-windowsfeature': { const n = a.g('name', 0); const id = ROLE_NAMES[low(n)]; if (!id) fail('Uninstall-WindowsFeature : nom inconnu.'); W.roles.delete(id); S.emit('role-remove', { role: id, via: 'ps' }); W.refresh(); return [{ __h: ['Success', 'RestartNeeded'], Success: true, RestartNeeded: 'Yes' }]; }
      case 'rename-computer': { const n = String(a.g('newname', 0) || ''); if (!/^[A-Za-z0-9-]{1,15}$/.test(n)) fail('Rename-Computer : nom invalide (15 caractères au plus).'); W.newName = n.toUpperCase(); W.rebootPending = true; S.emit('srv-rename', { name: W.newName, via: 'ps' }); if (a.has('restart')) doRestart(S, W, 'ps'); else io.print('AVERTISSEMENT : les modifications prendront effet après le redémarrage de l’ordinateur.\n'); W.refresh(); return []; }
      case 'restart-computer': { doRestart(S, W, 'ps'); io.print(`${W.host} redémarre… et revient.\n`); return []; }
      case 'get-netipaddress': return [{ __h: ['IPAddress', 'InterfaceAlias', 'PrefixLength', 'PrefixOrigin'], IPAddress: W.dhcpClient ? W.ip : W.ip, InterfaceAlias: 'Ethernet0', PrefixLength: 24, PrefixOrigin: W.dhcpClient ? 'Dhcp' : 'Manual' }];
      case 'get-netipconfiguration': case 'ipconfig': { if (name === 'ipconfig' && a.pos.some((p) => /flushdns/i.test(p))) { io.print('Configuration IP de Windows\n\nCache de résolution DNS vidé.\n'); return []; } return [{ __fmt: `\nInterfaceAlias       : Ethernet0\nIPv4Address          : ${W.ip}\nIPv4DefaultGateway   : ${W.gw}\nDNSServer            : ${W.dnsIp}\nDHCP                 : ${W.dhcpClient ? 'Activé' : 'Désactivé'}\n` }]; }
      case 'get-computerinfo': return [{ __h: ['CsName', 'CsDomain', 'OsName', 'WindowsEditionId'], CsName: W.host, CsDomain: W.domain, OsName: `${W.os} ${W.edition}`, WindowsEditionId: `Server${W.edition}` }];
      // DHCP
      case 'get-dhcpserverv4scope': need('dhcp', 'Get-DhcpServerv4Scope'); return W.dhcp.scopes.map((s) => ({ __h: ['ScopeId', 'SubnetMask', 'Name', 'State', 'StartRange', 'EndRange', 'LeaseDuration'], ScopeId: s.id, SubnetMask: s.mask, Name: s.name, State: s.active ? 'Active' : 'Inactive', StartRange: s.start, EndRange: s.end, LeaseDuration: `${s.lease}.00:00:00` }));
      case 'add-dhcpserverv4scope': { need('dhcp', 'Add-DhcpServerv4Scope'); const [n, st, en, m] = ['name', 'startrange', 'endrange', 'subnetmask'].map((k) => str(a.g(k))); if (!n || !validIp(st) || !validIp(en)) fail('Add-DhcpServerv4Scope : -Name, -StartRange, -EndRange et -SubnetMask sont obligatoires.'); if (net24(st) !== net24(en) || ipNum(en) < ipNum(st)) fail('Add-DhcpServerv4Scope : plage invalide.'); if (findScope(W, st)) fail('Add-DhcpServerv4Scope : une étendue existe déjà pour ce réseau.'); const ld = str(a.g('leaseduration')); const s = scope({ name: n, start: st, end: en, mask: m || '255.255.255.0', lease: ld ? parseInt(ld, 10) || 8 : 8, active: low(str(a.g('state')) || 'active') !== 'inactive' }); W.dhcp.scopes.push(s); S.emit('dhcp-scope', { action: 'new', id: s.id, active: s.active, via: 'ps' }); W.refresh(); return []; }
      case 'set-dhcpserverv4scope': { need('dhcp', 'Set-DhcpServerv4Scope'); const s = scopeOf(a, 'Set-DhcpServerv4Scope'); const stt = a.g('state'); if (stt != null) { s.active = low(stt) === 'active'; S.emit('dhcp-scope', { action: 'state', id: s.id, active: s.active, via: 'ps' }); } const st = a.g('startrange'), en = a.g('endrange'), ld = a.g('leaseduration'); if (st || en || ld) { if (st) s.start = str(st); if (en) s.end = str(en); if (ld) s.lease = parseInt(str(ld), 10) || s.lease; S.emit('dhcp-scope', { action: 'range', id: s.id, start: s.start, end: s.end, lease: s.lease, via: 'ps' }); } W.refresh(); return []; }
      case 'add-dhcpserverv4exclusionrange': { need('dhcp', 'Add-DhcpServerv4ExclusionRange'); const s = scopeOf(a, 'Add-DhcpServerv4ExclusionRange'); const st = str(a.g('startrange')), en = str(a.g('endrange')) || st; if (!validIp(st) || ipNum(st) < ipNum(s.start) || ipNum(en) > ipNum(s.end) || ipNum(en) < ipNum(st)) fail(`Add-DhcpServerv4ExclusionRange : l’exclusion doit être dans la plage ${s.start} – ${s.end}.`); s.excl.push([st, en]); S.emit('dhcp-excl', { id: s.id, start: st, end: en, via: 'ps' }); W.refresh(); return []; }
      case 'set-dhcpserverv4optionvalue': { need('dhcp', 'Set-DhcpServerv4OptionValue'); const s = scopeOf(a, 'Set-DhcpServerv4OptionValue'); const r = a.g('router'), d = a.g('dnsserver'), dom = a.g('dnsdomain'); if (r != null) { if (!validIp(str(r)) || net24(str(r)) !== net24(s.start)) fail('Set-DhcpServerv4OptionValue : le routeur doit être dans le réseau de l’étendue.'); s.opts[3] = str(r); S.emit('dhcp-opt', { id: s.id, code: 3, value: s.opts[3], via: 'ps' }); } if (d != null) { s.opts[6] = [].concat(d).map(str); S.emit('dhcp-opt', { id: s.id, code: 6, value: s.opts[6], via: 'ps' }); } if (dom != null) { s.opts[15] = str(dom); S.emit('dhcp-opt', { id: s.id, code: 15, value: s.opts[15], via: 'ps' }); } W.refresh(); return []; }
      case 'get-dhcpserverv4optionvalue': { need('dhcp', 'Get-DhcpServerv4OptionValue'); const s = scopeOf(a, 'Get-DhcpServerv4OptionValue'); return Object.entries(s.opts).map(([k, v]) => ({ __h: ['OptionId', 'Name', 'Value'], OptionId: +k, Name: { 3: 'Router', 6: 'DNS Servers', 15: 'DNS Domain Name' }[k], Value: [].concat(v).join(', ') })); }
      case 'add-dhcpserverv4reservation': { need('dhcp', 'Add-DhcpServerv4Reservation'); const s = scopeOf(a, 'Add-DhcpServerv4Reservation'); const e = addResv(S, W, s, str(a.g('name')), str(a.g('ipaddress')), str(a.g('clientid')), 'ps'); fail(e && 'Add-DhcpServerv4Reservation : ' + e); W.refresh(); return []; }
      case 'get-dhcpserverv4reservation': { need('dhcp', 'Get-DhcpServerv4Reservation'); const s = scopeOf(a, 'Get-DhcpServerv4Reservation'); return s.resv.map((r) => ({ __h: ['IPAddress', 'ClientId', 'Name'], IPAddress: r.ip, ClientId: r.mac, Name: r.name })); }
      case 'get-dhcpserverv4lease': { need('dhcp', 'Get-DhcpServerv4Lease'); const s = scopeOf(a, 'Get-DhcpServerv4Lease'); return s.leases.map((l) => ({ __h: ['IPAddress', 'ClientId', 'HostName', 'LeaseExpiryTime'], IPAddress: l.ip, ClientId: l.mac, HostName: l.name, LeaseExpiryTime: l.exp })); }
      case 'get-dhcpserverv4scopestatistics': { need('dhcp', 'Get-DhcpServerv4ScopeStatistics'); return W.dhcp.scopes.map((s) => ({ __h: ['ScopeId', 'Free', 'InUse', 'PercentageInUse'], ScopeId: s.id, Free: scopeSize(s) - scopeUsed(s), InUse: scopeUsed(s), PercentageInUse: Math.round((100 * scopeUsed(s)) / Math.max(1, scopeSize(s))) })); }
      case 'get-dhcpserverindc': return W.dhcp.authorized ? [{ __h: ['IPAddress', 'DnsName'], IPAddress: W.ip, DnsName: `${W.host.toLowerCase()}.${W.domain}` }] : [];
      case 'add-dhcpserverindc': { need('dhcp', 'Add-DhcpServerInDC'); W.dhcp.authorized = true; S.emit('dhcp-auth', { ok: true, via: 'ps' }); W.refresh(); return []; }
      // DNS
      case 'get-dnsserverzone': need('dns', 'Get-DnsServerZone'); return W.dns.zones.map((z) => ({ __h: ['ZoneName', 'ZoneType', 'IsAutoCreated', 'IsDsIntegrated', 'IsReverseLookupZone'], ZoneName: z.name, ZoneType: 'Primary', IsAutoCreated: false, IsDsIntegrated: z.ad, IsReverseLookupZone: z.reverse }));
      case 'get-dnsserverresourcerecord': { need('dns', 'Get-DnsServerResourceRecord'); const z = zoneOf(a, 'Get-DnsServerResourceRecord'); const n = a.g('name'), t = a.g('rrtype'); const r = z.recs.filter((x) => (n == null || low(x.name) === low(n)) && (t == null || low(x.type) === low(t))); if (n != null && !r.length) fail(`Get-DnsServerResourceRecord : aucun enregistrement « ${n} » dans la zone ${z.name}.`); return r.map((x) => ({ __h: ['HostName', 'RecordType', 'RecordData'], HostName: x.name, RecordType: x.type, RecordData: x.data })); }
      case 'add-dnsserverresourcerecorda': { need('dns', 'Add-DnsServerResourceRecordA'); const z = zoneOf(a, 'Add-DnsServerResourceRecordA'); const e = addA(S, W, z, str(a.g('name')), str(a.g('ipv4address')), a.has('createptr'), 'ps'); fail(e && 'Add-DnsServerResourceRecordA : ' + e); W.refresh(); return []; }
      case 'add-dnsserverresourcerecordcname': { need('dns', 'Add-DnsServerResourceRecordCName'); const z = zoneOf(a, 'Add-DnsServerResourceRecordCName'); const e = addCname(S, W, z, str(a.g('name')), str(a.g('hostnamealias')), 'ps'); fail(e && 'Add-DnsServerResourceRecordCName : ' + e); W.refresh(); return []; }
      case 'add-dnsserverresourcerecordptr': { need('dns', 'Add-DnsServerResourceRecordPtr'); const z = zoneOf(a, 'Add-DnsServerResourceRecordPtr'); const n = str(a.g('name')), d = str(a.g('ptrdomainname')); if (!n || !d) fail('Add-DnsServerResourceRecordPtr : -Name (dernier octet) et -PtrDomainName.'); z.recs.push(rec(n, 'PTR', d)); S.emit('dns-rec', { action: 'add', zone: z.name, name: n, rtype: 'PTR', data: d, via: 'ps' }); W.refresh(); return []; }
      case 'remove-dnsserverresourcerecord': { need('dns', 'Remove-DnsServerResourceRecord'); const z = zoneOf(a, 'Remove-DnsServerResourceRecord'); const n = low(a.g('name')), t = a.g('rrtype'), rd = a.g('recorddata'); const i = z.recs.findIndex((x) => low(x.name) === n && (t == null || low(x.type) === low(t)) && (rd == null || low(x.data) === low(str(rd)))); if (i < 0) fail(`Remove-DnsServerResourceRecord : enregistrement « ${n} » introuvable.`); const [r] = z.recs.splice(i, 1); S.emit('dns-rec', { action: 'del', zone: z.name, name: r.name, rtype: r.type, data: r.data, via: 'ps' }); W.refresh(); return []; }
      case 'add-dnsserverprimaryzone': { need('dns', 'Add-DnsServerPrimaryZone'); const nid = a.g('networkid'); const name = nid ? revName(str(nid).split('/')[0]) : low(a.g('name')); if (!name) fail('Add-DnsServerPrimaryZone : -Name ou -NetworkId (ex. "192.168.10.0/24").'); if (findZone(W, name)) fail('Add-DnsServerPrimaryZone : la zone existe déjà.'); W.dns.zones.push({ name, reverse: !!nid, ad: a.g('replicationscope') != null, recs: [] }); S.emit('dns-zone', { name, reverse: !!nid, ad: a.g('replicationscope') != null, via: 'ps' }); W.refresh(); return []; }
      case 'get-dnsserverforwarder': need('dns', 'Get-DnsServerForwarder'); return [{ __h: ['IPAddress', 'UseRootHint', 'Timeout'], IPAddress: W.dns.forwarders.join(', '), UseRootHint: true, Timeout: 3 }];
      case 'add-dnsserverforwarder': case 'set-dnsserverforwarder': { need('dns', 'Set-DnsServerForwarder'); const ips = [].concat(a.g('ipaddress', 0) || []).map(str).flatMap((x) => x.split(',')).map((x) => x.trim()).filter(Boolean); if (!ips.length || ips.some((x) => !validIp(x))) fail(`${name} : -IPAddress invalide.`); W.dns.forwarders = name === 'set-dnsserverforwarder' ? ips : [...new Set([...W.dns.forwarders, ...ips])]; S.emit('dns-fwd', { ips: W.dns.forwarders, via: 'ps' }); W.refresh(); return []; }
      case 'clear-dnsservercache': need('dns', 'Clear-DnsServerCache'); W.dns.cache = 0; S.emit('dns-cache', { via: 'ps' }); return [];
      case 'resolve-dnsname': case 'nslookup': { const n = str(a.g('name', 0)); const r = resolve(W, n.includes('.') ? n : `${n}.${W.domain}`); S.emit('dns-resolve', { name: n, ok: !!r, ip: r?.ip, via: 'ps' }); if (!r) fail(`${n} : le nom DNS n’existe pas (DNS_ERROR_RCODE_NAME_ERROR).`); return [{ __h: ['Name', 'Type', 'IPAddress'], Name: r.name, Type: 'A', IPAddress: r.ip }]; }
      // AD DS
      case 'get-addomaincontroller': return W.dcs.map((d) => ({ __h: ['Name', 'Site', 'IPv4Address', 'IsGlobalCatalog', 'OperationMasterRoles'], Name: d.name, Site: d.site, IPv4Address: d.ip, IsGlobalCatalog: d.gc, OperationMasterRoles: Object.entries(W.fsmo).filter(([, v]) => v === d.name).map(([k]) => ({ pdc: 'PDCEmulator', rid: 'RIDMaster', infra: 'InfrastructureMaster', schema: 'SchemaMaster', naming: 'DomainNamingMaster' })[k]).join(', ') }));
      case 'netdom': { if (!a.pos.some((p) => /fsmo/i.test(p))) fail('netdom : essaie « netdom query fsmo ».'); S.emit('ad-fsmo', { via: 'ps' }); return [{ __fmt: `\nContrôleur de schéma            ${W.fsmo.schema}.${W.domain}\nMaître d’attribution de noms    ${W.fsmo.naming}.${W.domain}\nContrôleur domaine principal    ${W.fsmo.pdc}.${W.domain}\nGestionnaire du pool RID        ${W.fsmo.rid}.${W.domain}\nMaître d’infrastructure         ${W.fsmo.infra}.${W.domain}\nLa commande s’est terminée correctement.\n` }]; }
      case 'repadmin': { const p = a.pos.map(low).join(' '); if (/syncall/.test(p)) { let all = true; for (const x of W.dcs) for (const y of W.dcs) if (x !== y) all = replicate(S, W, x.name, y.name, 'ps') && all; return [{ __fmt: all ? '\nSyncAll s’est terminé sans erreur.\n' : '\nSyncAll a rencontré des erreurs : lis les messages (serveur RPC indisponible ?).\n' }]; } if (/replsum/.test(p)) { S.emit('ad-dcs', { via: 'ps' }); return [{ __fmt: '\nRésumé de la réplication\n\nDSA de destination   plus grand delta   échecs/total   %%   erreur\n' + W.dcs.map((d) => ` ${d.name.padEnd(18)} ${d.ok ? '00h:04m' : '03j:02h'}            ${d.ok ? '0' : '5'} /  5        ${d.ok ? '0' : '100'}   ${d.ok ? '' : '(1722) ' + (d.err || 'Le serveur RPC n’est pas disponible.')}`).join('\n') + '\n' }]; } fail('repadmin : essaie « repadmin /replsummary » ou « repadmin /syncall /AdeP ».'); }
      case 'dcdiag': { S.emit('ad-dcs', { via: 'ps' }); const bad = W.dcs.filter((d) => !d.ok); return [{ __fmt: `\nDiagnostic du serveur d’annuaire\n\nTest du serveur : ${W.host}\n  Le test Connectivity a réussi.\n  Le test Replications ${bad.length ? 'a échoué : ' + bad.map((d) => d.name).join(', ') : 'a réussi'}.\n  Le test Services ${W.ntdsDown ? 'a échoué : NTDS est arrêté' : 'a réussi'}.\n  Le test SysVolCheck a réussi.\n` }]; }
      case 'w32tm': { const p = a.pos.map(low).join(' '); if (/resync/.test(p)) { const ok = W.timeFix ? W.timeFix() : true; W.timeOk = ok; S.emit('w32-resync', { ok, via: 'ps' }); return [{ __fmt: ok ? '\nEnvoi de la commande de resynchronisation à l’ordinateur local\nLa commande s’est terminée correctement.\n' : '\nL’ordinateur ne s’est pas resynchronisé, car aucune donnée de temps n’était disponible.\n' }]; } if (/source/.test(p)) return [{ __fmt: `\n${W.timeSrc || W.fsmo.pdc + '.' + W.domain}\n` }]; return [{ __fmt: `\nIndicateur de dérive : 0\nStrate : 3\nSource : ${W.timeSrc || W.fsmo.pdc + '.' + W.domain}\nDernière synchronisation réussie : ${W.timeOk ? 'il y a 12 min' : 'il y a 9 jours'}\nDécalage : ${W.timeOk ? '0.0012s' : (W.skew || '+00:07:43')}\n` }]; }
      case 'install-addsdomaincontroller': { if (!W.roles.has('ad-ds')) fail('Install-ADDSDomainController : installe d’abord le rôle AD-Domain-Services.'); if (low(a.g('domainname')) !== low(W.domain)) fail(`Install-ADDSDomainController : -DomainName doit être ${W.domain}.`); if (!a.g('safemodeadministratorpassword')) fail('Install-ADDSDomainController : -SafeModeAdministratorPassword est obligatoire (Read-Host -AsSecureString).'); promote(S, W, { dns: a.has('installdns'), gc: true, via: 'ps' }); io.print('Le serveur a été promu contrôleur de domaine. Il va redémarrer.\n'); return []; }
      // Fichiers
      case 'get-smbshare': return W.fs.shares.map((s) => ({ __h: ['Name', 'Path', 'Description'], Name: s.name, Path: s.path, Description: '' }));
      case 'new-smbshare': { const e = addShare(S, W, str(a.g('name', 0)), str(a.g('path')), str(a.g(['changeaccess', 'fullaccess'])), 'ps'); fail(e && 'New-SmbShare : ' + e); W.refresh(); return [{ __h: ['Name', 'ScopeName', 'Path'], Name: str(a.g('name', 0)), ScopeName: '*', Path: str(a.g('path')) }]; }
      case 'get-fsrmquota': return W.fs.quotas.map((q) => ({ __h: ['Path', 'Size', 'Usage', 'SoftLimit'], Path: q.path, Size: `${q.limit} Go`, Usage: `${q.used} Go`, SoftLimit: !q.hard }));
      case 'new-fsrmquota': case 'set-fsrmquota': { const sz = a.g('size'); const gb = typeof sz === 'number' ? sz / 1073741824 : parseFloat(str(sz)); const e = addQuota(S, W, str(a.g('path', 0)), gb, !a.has('softlimit'), 'ps'); fail(e && `${name} : ` + e); W.refresh(); return []; }
      case 'new-fsrmfilescreen': { const p = str(a.g('path', 0)); const g = str(a.g('includegroup')); if (!/^[a-z]:\\/i.test(p)) fail('New-FsrmFileScreen : -Path du type D:\\Partages\\Nom.'); const grp = SCREEN_GROUPS.find((x) => low(x) === low(g)); if (!grp) fail(`New-FsrmFileScreen : -IncludeGroup parmi ${SCREEN_GROUPS.map((x) => `"${x}"`).join(', ')}.`); W.fs.screens.push({ path: p, group: grp }); S.emit('fsrm-screen', { path: p, group: grp, via: 'ps' }); W.refresh(); return []; }
      case 'get-fsrmfilescreen': return W.fs.screens.map((s) => ({ __h: ['Path', 'IncludeGroup'], Path: s.path, IncludeGroup: s.group }));
      case 'new-dfsnfolder': { const p = str(a.g('path', 0)); const ns = low(W.fs.dfs.ns); if (!low(p).startsWith(ns + '\\')) fail(`New-DfsnFolder : -Path doit commencer par ${W.fs.dfs.ns}\\`); const e = addLink(S, W, p.slice(ns.length + 1), str(a.g('targetpath')), 'ps'); fail(e && 'New-DfsnFolder : ' + e); W.refresh(); return []; }
      case 'get-dfsnfolder': return W.fs.dfs.links.map((l) => ({ __h: ['Path', 'TargetPath'], Path: `${W.fs.dfs.ns}\\${l.name}`, TargetPath: l.target }));
      case 'vssadmin': { const p = a.pos.map(low).join(' '); if (/create shadow/.test(p)) { W.fs.shadow.on = true; W.fs.shadow.copies.push('22/12/2026 ' + String(9 + W.fs.shadow.copies.length).padStart(2, '0') + ':30'); S.emit('fs-shadow', { action: 'create', vol: W.fs.shadow.vol, via: 'ps' }); return [{ __fmt: `\nCliché instantané créé pour ${W.fs.shadow.vol}\\\n` }]; } if (/list shadows/.test(p)) return [{ __fmt: '\n' + (W.fs.shadow.copies.length ? W.fs.shadow.copies.map((c) => `Cliché instantané de ${W.fs.shadow.vol} créé le ${c}`).join('\n') : 'Aucun cliché instantané trouvé.') + '\n' }]; fail('vssadmin : « vssadmin list shadows » ou « vssadmin create shadow /for=D: ».'); }
      // Mises à jour (module PSWindowsUpdate, très utilisé chez les prestataires)
      case 'get-windowsupdate': { W.lastCheck = 'à l’instant'; W.updates.forEach((u) => { if (u.state === 'hidden') u.state = 'pending'; }); S.emit('wu-check', { via: 'ps' }); return W.updates.filter((u) => u.state === 'pending').map((u) => ({ __h: ['KB', 'Size', 'Title'], KB: u.kb, Size: u.size, Title: u.title })); }
      case 'install-windowsupdate': { if (!a.has('acceptall')) fail('Install-WindowsUpdate : ajoute -AcceptAll pour tout installer sans question.'); const kbs = W.updates.filter((u) => u.state !== 'installed').map((u) => u.kb); W.updates.forEach((u) => { u.state = 'installed'; }); W.rebootPending = true; W.lastInstall = 'à l’instant'; S.emit('wu-install', { kbs, via: 'ps' }); io.print(`${kbs.length} mise(s) à jour installée(s). Redémarrage requis.\n`); if (a.has('autoreboot')) doRestart(S, W, 'ps'); W.refresh(); return []; }
      case 'get-wurebootstatus': return [{ __h: ['ComputerName', 'RebootRequired'], ComputerName: W.host, RebootRequired: W.rebootPending }];
      case 'get-hotfix': return [...W.hotfix].reverse().map((x) => ({ __h: ['Source', 'Description', 'HotFixID', 'InstalledOn'], Source: W.host, Description: 'Security Update', HotFixID: x.kb, InstalledOn: x.date }));
    }
    return undefined;
  };
}
