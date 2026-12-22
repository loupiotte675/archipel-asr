// Les pages « sécurité » de l'application UniFi Network : règles de pare-feu (Policy Table › Firewall),
// serveur VPN WireGuard, CyberSecure (IPS / IDS, filtrage de contenu, journal des menaces).
// Branchées dans unifi.js quand le modèle contient model.fw, model.vpn ou model.cyber. Tout est inventé.
import { h } from '../ui.js';
import { validIp } from './win.js';

const toInt = (ip) => ip.split('.').reduce((a, b) => ((a << 8) >>> 0) + +b, 0) >>> 0;
const p3 = (ip) => ip.split('.').slice(0, 3).join('.');
export const isPrivateIp = (ip) => /^10\./.test(ip) || /^192\.168\./.test(ip) || /^172\.(1[6-9]|2\d|3[01])\./.test(ip);
// « 192.168.50.1/24 » → { gw, prefix, net } ; null si invalide.
export function parseCidr(t) {
  const m = String(t || '').trim().match(/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/);
  if (!m || !validIp(m[1]) || +m[2] < 8 || +m[2] > 30) return null;
  const mask = (0xffffffff << (32 - +m[2])) >>> 0;
  return { gw: m[1], prefix: +m[2], net: (toInt(m[1]) & mask) >>> 0, mask };
}
export const overlaps = (a, b) => { const m = Math.min(a.mask, b.mask) >>> 0; return ((a.net & m) >>> 0) === ((b.net & m) >>> 0); };

// Le réseau (nom UniFi) d'une adresse IP, ou 'External' pour Internet.
export function zoneOf(model, ip) {
  if (!isPrivateIp(ip)) return 'External';
  const n = model.networks.find((x) => p3(x.gw) === p3(ip));
  if (n) return n.name;
  if (model.vpn?.server && p3(model.vpn.server.gw) === p3(ip)) return 'VPN';
  return 'Unknown';
}
const matchEnd = (model, want, ip, port, rulePort) => {
  if (want === 'Any') return true;
  if (want === 'Internet' || want === 'External') return !isPrivateIp(ip);
  if (validIp(want)) return want === ip;
  return zoneOf(model, ip) === want;
};
// Qui gagne ? La première règle active qui correspond (de haut en bas), sinon le comportement par défaut :
// Internet → interne bloqué, réseau « isolé » (invités) → interne bloqué, le reste autorisé.
export function fwVerdict(model, src, dst, port = 'Any') {
  for (const r of model.fw || []) {
    if (!r.on) continue;
    if (!matchEnd(model, r.src, src)) continue;
    if (!matchEnd(model, r.dst, dst)) continue;
    if (r.port !== 'Any' && port !== 'Any' && String(r.port) !== String(port)) continue;
    if (r.port !== 'Any' && port === 'Any') continue;
    return { action: r.action, rule: r.name };
  }
  const zs = zoneOf(model, src), zd = zoneOf(model, dst);
  if (zs === 'External' && zd !== 'External') return { action: 'Block', rule: 'Block External to Internal (par défaut)' };
  const ns = model.networks.find((n) => n.name === zs);
  if (ns?.isolated && zd !== 'External') return { action: 'Block', rule: 'Isolation du réseau (par défaut)' };
  return { action: 'Allow', rule: 'Allow All (par défaut)' };
}

export function secPages(ctx) {
  const { S, model, L, btn, field, render } = ctx;
  const sel = (opts, cur) => h('select', { class: 'uf-in' }, opts.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, selected: v === cur }, t); }));
  const nets = () => model.networks.map((n) => n.name);

  // ---------- Pare-feu ----------
  let fwEdit = null; // null | 'new' | index
  function endPick(cur, kind) {
    const opts = kind === 'src' ? [['Any', 'Any (tout)'], ['External', 'External (Internet)'], ...nets().map((n) => [n, `Network · ${n}`]), ['ip', 'IP Address…']]
      : [['Any', 'Any (tout)'], ['Internet', 'Internet'], ...nets().map((n) => [n, `Network · ${n}`]), ['ip', 'IP Address…']];
    const isIp = cur && validIp(cur);
    const s = sel(opts, isIp ? 'ip' : cur || 'Any');
    const ip = h('input', { class: 'uf-in mono', value: isIp ? cur : '', placeholder: 'ex. 192.168.10.20', inputmode: 'decimal', hidden: !isIp });
    s.onchange = () => { ip.hidden = s.value !== 'ip'; };
    return { el: h('div', { class: 'uf-inline' }, s, ip), get: () => (s.value === 'ip' ? ip.value.trim() : s.value), isIp: () => s.value === 'ip' };
  }
  function fwForm(r) {
    const name = h('input', { class: 'uf-in', value: r?.name || '' });
    const action = sel([['Allow', 'Allow (autoriser)'], ['Block', 'Block (bloquer)']], r?.action || 'Block');
    const src = endPick(r?.src, 'src'), dst = endPick(r?.dst, 'dst');
    const port = h('input', { class: 'uf-in mono', value: r ? String(r.port) : 'Any', inputmode: 'numeric' });
    const proto = sel(['All', 'TCP', 'UDP', 'ICMP'], r?.proto || 'All');
    const err = h('p', { class: 'uf-err' });
    function save() {
      const e = { name: name.value.trim(), action: action.value, src: src.get(), dst: dst.get(), port: port.value.trim() || 'Any', proto: proto.value, on: r ? r.on : true };
      if (/^any$/i.test(e.port)) e.port = 'Any';
      const problem = !e.name ? 'Name is required. (Donne un nom.)'
        : src.isIp() && !validIp(e.src) ? 'Source IP is invalid.' : dst.isIp() && !validIp(e.dst) ? 'Destination IP is invalid.'
          : e.port !== 'Any' && !(+e.port > 0 && +e.port < 65536) ? 'Port must be Any or between 1 and 65535.'
            : e.src === e.dst && e.src !== 'Any' ? 'Source and destination are the same. (La source et la destination sont identiques.)' : null;
      if (problem) { err.textContent = problem; S.emit('uf-fw-save', { ok: false }); return; }
      if (e.port !== 'Any') e.port = +e.port;
      let pos;
      if (r) { Object.assign(r, e); pos = model.fw.indexOf(r); } else { model.fw.push(e); pos = model.fw.length - 1; }
      fwEdit = null; render();
      S.emit('uf-fw-save', { ok: true, isNew: !r, pos, ...e });
    }
    const del = r ? btn(L('Delete', 'supprimer'), () => { model.fw.splice(model.fw.indexOf(r), 1); fwEdit = null; render(); S.emit('uf-fw-del', { name: r.name, rule: r }); }, 'danger') : null;
    return h('div', { class: 'uf-form' },
      h('div', { class: 'uf-bar' }, h('b', {}, r ? `Firewall · ${r.name}` : L('Create New Policy · Firewall', 'nouvelle règle de pare-feu'))),
      field(L('Name', 'nom'), name),
      field(L('Action', 'que faire'), action, 'Allow laisse passer, Block jette le trafic.'),
      field(L('Source', 'qui envoie'), src.el, 'External = n’importe où sur Internet. Network = tout un réseau (VLAN) du bureau.'),
      field(L('Destination', 'vers où'), dst.el),
      field(L('Port', 'porte'), port, 'Any = toutes les portes. Sinon un numéro : 443 (HTTPS), 3389 (bureau à distance), 9100 (impression)…'),
      field(L('Protocol', 'protocole'), proto),
      err,
      h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), save, 'primary'), btn(L('Cancel', 'annuler'), () => { fwEdit = null; render(); }), del));
  }
  const show = (v) => (v === 'Any' ? 'Any' : v);
  function fwRows() {
    return (model.fw || []).map((r, i) => h('div', { class: 'uf-row c4 uf-fwrow' + (r.on ? '' : ' off') },
      h('button', { class: 'uf-link', type: 'button', onclick: () => { fwEdit = i; render(); S.emit('uf-fw-open', { name: r.name }); } }, h('b', {}, `${i + 1}. ${r.name}`)),
      h('span', { class: r.action === 'Block' ? 'uf-block' : 'ok' }, r.action === 'Block' ? '⛔ Block' : '✔ Allow'),
      h('span', { class: 'mono' }, `${show(r.src)} → ${show(r.dst)}${r.port !== 'Any' ? ' :' + r.port : ''}`),
      h('span', { class: 'uf-fwbtns' },
        h('button', { class: 'uf-mini', type: 'button', title: 'Monter', disabled: i === 0, onclick: () => { model.fw.splice(i - 1, 0, model.fw.splice(i, 1)[0]); render(); S.emit('uf-fw-move', { name: r.name, pos: i - 1 }); } }, '↑'),
        h('label', { class: 'uf-sw' }, h('input', { type: 'checkbox', checked: r.on, onchange: (e) => { r.on = e.target.checked; render(); S.emit('uf-fw-toggle', { name: r.name, on: r.on }); } }), r.on ? 'On' : 'Off'))));
  }
  const fwOpen = () => fwEdit;
  const fwStart = () => { fwEdit = 'new'; render(); S.emit('uf-fw-new'); };
  const fwView = () => fwForm(fwEdit === 'new' ? null : model.fw[fwEdit]);

  // ---------- VPN (serveur WireGuard) ----------
  let vpnEdit = null; // null | 'server' | 'client'
  function vpnPage() {
    const V = model.vpn;
    if (vpnEdit === 'server') {
      const name = h('input', { class: 'uf-in', value: 'VPN Entreprise' });
      const type = sel(['WireGuard', 'OpenVPN', 'L2TP'], 'WireGuard');
      const port = h('input', { class: 'uf-in mono', value: '51820', inputmode: 'numeric' });
      const net = h('input', { class: 'uf-in mono', value: '', placeholder: 'ex. 192.168.50.1/24' });
      const err = h('p', { class: 'uf-err' });
      const save = () => {
        const c = parseCidr(net.value);
        const clash = c && model.networks.find((n) => overlaps(c, parseCidr(`${n.gw}/${n.prefix || 24}`)));
        const problem = !name.value.trim() ? 'Name is required.' : !(+port.value > 0 && +port.value < 65536) ? 'Port must be between 1 and 65535.'
          : !c ? 'Gateway IP/Subnet is invalid. (Écris l’adresse de la passerelle du VPN et le masque, ex. 192.168.50.1/24.)'
            : !isPrivateIp(c.gw) ? 'Use a private range. (Une plage privée : 10.x, 172.16-31.x ou 192.168.x.)'
              : clash ? `Subnet overlaps with network « ${clash.name} ». (Cette plage est déjà utilisée au bureau.)` : null;
        if (problem) { err.textContent = problem; S.emit('uf-vpn-server', { ok: false, why: problem }); return; }
        V.server = { name: name.value.trim(), type: type.value, port: +port.value, gw: c.gw, prefix: c.prefix, on: true };
        vpnEdit = null; render();
        { const { type: kind, ...rest } = V.server; S.emit('uf-vpn-server', { ok: true, kind, ...rest }); }
      };
      return h('div', { class: 'uf-form' }, h('div', { class: 'uf-bar' }, h('b', {}, L('Create New · VPN Server', 'nouveau serveur VPN'))),
        field(L('Name', 'nom'), name), field(L('VPN Type', 'type de VPN'), type, 'WireGuard : moderne, rapide, une appli gratuite sur chaque PC ou téléphone.'),
        field(L('Port', 'porte côté Internet'), port, 'WireGuard écoute en UDP, 51820 par défaut. La règle de pare-feu est créée toute seule.'),
        field(L('Gateway IP/Subnet', 'plage d’adresses des PC connectés au VPN'), net, 'Une plage à part, qui n’existe ni au bureau ni dans les box des maisons (évite 192.168.0.x et 192.168.1.x).'),
        err, h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), save, 'primary'), btn(L('Cancel', 'annuler'), () => { vpnEdit = null; render(); })));
    }
    if (vpnEdit === 'client') {
      const name = h('input', { class: 'uf-in', placeholder: 'ex. sophie.martin' });
      const err = h('p', { class: 'uf-err' });
      const save = () => {
        const n = name.value.trim();
        const problem = !n ? 'Name is required.' : V.clients.some((c) => c.name.toLowerCase() === n.toLowerCase()) ? 'A client with this name already exists.' : null;
        if (problem) { err.textContent = problem; S.emit('uf-vpn-client', { ok: false }); return; }
        const used = new Set(V.clients.map((c) => c.ip));
        let k = 2; while (used.has(`${p3(V.server.gw)}.${k}`)) k++;
        const cl = { name: n, ip: `${p3(V.server.gw)}.${k}`, on: true };
        V.clients.push(cl); vpnEdit = null; render();
        S.emit('uf-vpn-client', { ok: true, ...cl });
      };
      return h('div', { class: 'uf-form' }, h('div', { class: 'uf-bar' }, h('b', {}, L('Add Client', 'ajouter une personne'))),
        field(L('Client Name', 'nom (une personne = un client)'), name, 'Un client par personne et par appareil : on pourra en couper un seul le jour où il part.'),
        err, h('div', { class: 'uf-actions' }, btn(L('Create', 'créer'), save, 'primary'), btn(L('Cancel', 'annuler'), () => { vpnEdit = null; render(); })));
    }
    if (!V.server) return h('div', {}, h('div', { class: 'uf-bar' }, h('b', {}, L('VPN Server', 'serveur VPN')), btn(L('Create New', 'créer'), () => { vpnEdit = 'server'; render(); S.emit('uf-vpn-new'); }, 'primary')),
      h('p', { class: 'uf-empty' }, 'Aucun serveur VPN. Un VPN = un tunnel chiffré entre la maison et le bureau.'));
    const s = V.server;
    return h('div', { class: 'uf-form' },
      h('div', { class: 'uf-bar' }, h('b', {}, `${s.name} · ${s.type}`), h('label', { class: 'uf-sw' }, h('input', { type: 'checkbox', checked: s.on, onchange: (e) => { s.on = e.target.checked; render(); S.emit('uf-vpn-toggle', { on: s.on }); } }), s.on ? 'On' : 'Off')),
      h('dl', { class: 'uf-dl' }, h('dt', {}, L('Server Address', 'adresse publique')), h('dd', { class: 'mono' }, `${model.wanIp || '203.0.113.10'}:${s.port}`), h('dt', {}, L('Subnet', 'plage VPN')), h('dd', { class: 'mono' }, `${s.gw}/${s.prefix}`)),
      h('div', { class: 'uf-bar' }, h('b', {}, L('Clients', 'personnes autorisées')), btn(L('Add Client', 'ajouter'), () => { vpnEdit = 'client'; render(); S.emit('uf-vpn-addclient'); }, 'primary')),
      h('div', { class: 'uf-list' }, V.clients.length ? V.clients.map((c) => h('div', { class: 'uf-row c4' }, h('b', {}, c.name), h('span', { class: 'mono' }, c.ip), h('span', {}, c.on ? '● Active' : '○ Revoked'),
        h('span', { class: 'uf-fwbtns' },
          btn('⬇ .conf', () => { (S.st.downloads ||= []); const f = `${c.name}.conf`; if (!S.st.downloads.includes(f)) S.st.downloads.push(f); S.emit('uf-vpn-dl', { name: c.name, file: f }); render(); }, 'mini'),
          btn(c.on ? L('Revoke', 'couper') : L('Restore', 'remettre'), () => { c.on = !c.on; render(); S.emit('uf-vpn-revoke', { name: c.name, on: c.on }); }, 'mini')))) : h('p', { class: 'uf-empty' }, 'Aucun client.')),
      S.st.downloads?.length ? h('p', { class: 'uf-help' }, `⬇ Téléchargé dans « Téléchargements » : ${S.st.downloads.join(', ')}`) : null);
  }

  // ---------- CyberSecure : IPS / IDS, filtrage, journal des menaces ----------
  let threatSel = null;
  const CATS = ['Malware', 'Phishing', 'Adult', 'Gambling', 'Social Networks', 'Streaming', 'Advertising'];
  function cyberPage() {
    const C = model.cyber;
    const mode = sel([['Off', 'Off'], ['Notify', 'Notify (IDS : prévenir)'], ['Notify and Block', 'Notify and Block (IPS : prévenir et bloquer)']], C.ips);
    const boxes = nets().map((n) => h('label', { class: 'uf-check' }, h('input', { type: 'checkbox', value: n, checked: C.nets.includes(n) }), ' ', n));
    const fnet = sel(nets(), C.fnet || nets()[0]);
    const cats = h('div', { class: 'uf-cats' });
    const drawCats = () => cats.replaceChildren(...CATS.map((c) => h('label', { class: 'uf-check' }, h('input', { type: 'checkbox', value: c, checked: (C.filter[fnet.value] || []).includes(c), onchange: (e) => { const a = (C.filter[fnet.value] ||= []); if (e.target.checked) { if (!a.includes(c)) a.push(c); } else a.splice(a.indexOf(c), 1); } }), ' ', c)));
    fnet.onchange = () => { C.fnet = fnet.value; drawCats(); };
    drawCats();
    const save = () => {
      C.ips = mode.value; C.nets = boxes.map((b) => b.firstChild).filter((x) => x.checked).map((x) => x.value);
      render(); S.emit('uf-cyber-save', { ips: C.ips, nets: [...C.nets], filter: JSON.parse(JSON.stringify(C.filter)) });
    };
    const t = threatSel != null ? C.threats[threatSel] : null;
    return h('div', { class: 'uf-settings' },
      h('div', { class: 'uf-form' }, h('div', { class: 'uf-bar' }, h('b', {}, L('Intrusion Prevention', 'détection / blocage des attaques'))),
        field(L('Mode', 'mode'), mode, 'IDS = l’alarme qui sonne. IPS = l’alarme qui sonne ET la porte qui se ferme.'),
        field(L('Networks', 'réseaux surveillés'), h('div', { class: 'uf-cats' }, boxes)),
        h('div', { class: 'uf-bar' }, h('b', {}, L('Content Filtering', 'filtrage des sites'))),
        field(L('Network', 'réseau'), fnet), field(L('Blocked categories', 'catégories bloquées'), cats),
        h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), save, 'primary'))),
      h('div', {}, h('div', { class: 'uf-bar' }, h('b', {}, L('Threat Log', 'journal des menaces'))),
        h('div', { class: 'uf-list' }, h('div', { class: 'uf-row head c4' }, h('span', {}, 'Signature'), h('span', {}, L('Source', 'source')), h('span', {}, L('Destination', 'destination')), h('span', {}, 'Action')),
          C.threats.length ? C.threats.map((x, i) => h('button', { class: 'uf-row c4' + (threatSel === i ? ' sel' : ''), type: 'button', onclick: () => { threatSel = i; render(); S.emit('uf-threat-open', { ...x }); } },
            h('span', {}, h('b', {}, x.sig), h('small', { class: 'uf-help' }, ` ${x.time}`)), h('span', { class: 'mono' }, x.src), h('span', { class: 'mono' }, `${x.dst}:${x.port}`), h('span', { class: x.action === 'Blocked' ? 'uf-block' : '' }, x.action))) : h('p', { class: 'uf-empty' }, 'Aucune menace.')),
        t ? h('div', { class: 'uf-form' },
          h('dl', { class: 'uf-dl' }, h('dt', {}, 'Signature'), h('dd', {}, t.sig), h('dt', {}, L('Category', 'catégorie')), h('dd', {}, t.cat), h('dt', {}, L('Source', 'source')), h('dd', { class: 'mono' }, `${t.src} (${t.country || '?'})`), h('dt', {}, L('Destination', 'destination')), h('dd', { class: 'mono' }, `${t.dst}:${t.port}`), h('dt', {}, L('Count', 'nombre')), h('dd', {}, String(t.count || 1)), h('dt', {}, 'Action'), h('dd', {}, t.action)),
          h('div', { class: 'uf-actions' }, btn(L('Block Source IP', 'bloquer cette adresse'), () => {
            (model.fw ||= []);
            if (!model.fw.some((r) => r.src === t.src && r.action === 'Block')) model.fw.unshift({ name: `Block ${t.src}`, action: 'Block', src: t.src, dst: 'Any', port: 'Any', proto: 'All', on: true });
            S.emit('uf-threat-block', { src: t.src }); render();
          }, 'primary'))) : null));
  }

  return { fwRows, fwOpen, fwStart, fwView, vpnPage, cyberPage, reset: () => { fwEdit = null; vpnEdit = null; threatSel = null; } };
}
