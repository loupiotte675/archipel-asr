// Simulateur de l'application UniFi Network (contrôleur web des switchs, bornes Wi-Fi et passerelles UniFi).
// Interface en anglais comme la vraie, avec un bouton « Traduire » qui affiche le français sous chaque libellé.
import { h } from '../ui.js';
import { validIp } from './win.js';

const svg = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  dashboard: svg('<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>'),
  devices: svg('<rect x="3" y="5" width="18" height="6" rx="1"/><rect x="3" y="13" width="18" height="6" rx="1"/><circle cx="7" cy="8" r=".8"/><circle cx="7" cy="16" r=".8"/>'),
  clients: svg('<rect x="3" y="4" width="14" height="10" rx="1"/><path d="M7 18h6M10 14v4"/><rect x="17" y="9" width="4" height="9" rx="1"/>'),
  topology: svg('<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M12 12l-6 5M12 12l6 5"/>'),
  stats: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  settings: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  phone: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><rect x="8" y="6" width="8" height="5" rx="1"/><path d="M9 15h.01M12 15h.01M15 15h.01M9 18h.01M12 18h.01M15 18h.01"/>'),
  pc: svg('<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>'),
};
const NET_COLORS = ['#27b36a', '#006fff', '#f08a24', '#9b59d0', '#e5484d', '#14a3a3'];

/*
model = {
  site, gatewayName,
  networks: [{ name, vlan, gw, prefix: 24, dhcp: true }],   // le premier est « Default » (VLAN 1)
  devices: [{ id, name, model, ip, type: 'gateway'|'switch'|'ap', ports? }],
  ports: { 1: { network: 'Default', poe: true, name: '' }, … },          // ports du switch
  clients: [{ name, kind: 'pc'|'phone'|'printer', port, host, mac }],
}
*/
export function unifi({ S, model, start = 'devices' }) {
  let page = start, settingsPage = 'networks', fr = false, selDevice = null, selClient = null, devTab = 'overview', selPorts = new Set();
  const root = h('div', { class: 'uf' });
  const L = (en, frTxt) => [en, frTxt ? h('span', { class: 'tr' }, ` (${frTxt})`) : null];
  const netOf = (name) => model.networks.find((n) => n.name === name) || model.networks[0];
  const colorOf = (name) => NET_COLORS[model.networks.findIndex((n) => n.name === name) % NET_COLORS.length];
  const prefix3 = (ip) => ip.split('.').slice(0, 3).join('.');
  const cnet = (cl) => (typeof cl.net === 'function' ? cl.net() : cl.net) || model.ports[cl.port]?.network; // un téléphone peut être dans le VLAN voix du port
  const clientIp = (cl) => (typeof cl.ip === 'function' ? cl.ip() : cl.ip) || `${prefix3(netOf(cnet(cl)).gw)}.${cl.host}`;
  const subnetOf = (n) => `${prefix3(n.gw)}.0/${n.prefix}`;

  function render() {
    const nav = [['dashboard', 'Dashboard', 'Tableau de bord'], ['devices', 'UniFi Devices', 'Appareils UniFi'], ['clients', 'Client Devices', 'Clients (appareils connectés)'], ['topology', 'Topology', 'Plan du réseau'], ['stats', 'Insights', 'Statistiques'], ['settings', 'Settings', 'Paramètres']];
    root.className = 'uf' + (fr ? ' fr' : '');
    root.replaceChildren(
      h('div', { class: 'uf-top' },
        h('span', { class: 'uf-logo' }, 'U'), h('b', {}, 'Network'), h('span', { class: 'uf-site' }, model.site),
        h('button', { class: 'uf-tr', onclick: () => { fr = !fr; render(); } }, fr ? '🇬🇧 English only' : '🇫🇷 Traduire')),
      h('div', { class: 'uf-main' },
        h('nav', { class: 'uf-nav' }, nav.map(([id, en, f]) => h('button', { class: page === id ? 'on' : '', title: `${en} — ${f}`, onclick: () => go(id), html: ICON[id] }))),
        h('div', { class: 'uf-page' }, h('h2', { class: 'uf-h' }, L(...nav.find((n) => n[0] === page).slice(1))), PAGES[page]())));
  }
  function go(id) { page = id; selDevice = null; selClient = null; selPorts.clear(); render(); S.emit('uf-page', { page: id }); }

  const btn = (label, onclick, cls = '') => h('button', { class: 'uf-btn ' + cls, type: 'button', onclick }, label);
  const field = (label, ctrl, help) => h('label', { class: 'uf-field' }, h('span', { class: 'uf-lbl' }, label), ctrl, help ? h('small', { class: 'uf-help' }, help) : null);

  const PAGES = {
    dashboard: () => h('div', { class: 'uf-cards' },
      card('Internet', h('b', { class: 'ok' }, '● Online'), model.wanIp ? `WAN IP ${model.wanIp}` : 'Fournisseur d’accès connecté'),
      card(L('UniFi Devices', 'appareils UniFi'), h('b', {}, String(model.devices.length)), 'tous en ligne'),
      card(L('Clients', 'appareils connectés'), h('b', {}, String(model.clients.length)), 'branchés au switch')),
    topology: () => h('p', { class: 'uf-empty' }, 'Le plan du réseau n’est pas utile pour cette mission. Va dans « UniFi Devices » ou « Settings ».'),
    stats: () => h('p', { class: 'uf-empty' }, 'Les statistiques ne sont pas utiles pour cette mission.'),

    devices: () => {
      const list = h('div', { class: 'uf-list' },
        h('div', { class: 'uf-row head' }, h('span', {}, L('Name', 'nom')), h('span', {}, 'Model'), h('span', {}, L('IP Address', 'adresse IP')), h('span', {}, 'Status')),
        model.devices.map((d) => h('button', { class: 'uf-row' + (selDevice === d.id ? ' sel' : ''), onclick: () => { selDevice = d.id; devTab = 'overview'; selPorts.clear(); render(); S.emit('uf-device', { id: d.id }); } },
          h('span', {}, h('b', {}, d.name)), h('span', {}, d.model), h('span', { class: 'mono' }, d.ip), h('span', { class: 'ok' }, '● Online'))));
      return [list, selDevice ? devicePanel(model.devices.find((d) => d.id === selDevice)) : h('p', { class: 'uf-empty' }, 'Touche un appareil pour l’ouvrir.')];
    },

    clients: () => {
      S.emit('uf-clients', { list: model.clients.filter((c) => powered(c)).map((cl) => ({ name: cl.name, mac: cl.mac, port: cl.port, sw: cl.sw, kind: cl.kind, network: cnet(cl), ip: clientIp(cl) })) });
      const list = h('div', { class: 'uf-list' },
        h('div', { class: 'uf-row head c4' }, h('span', {}, L('Name', 'nom')), h('span', {}, L('Network', 'réseau')), h('span', {}, L('IP Address', 'adresse IP')), h('span', {}, L('Uplink', 'branché sur'))),
        model.clients.filter((c) => powered(c)).map((cl) => {
          const n = cnet(cl);
          return h('button', { class: 'uf-row c4' + (selClient === cl ? ' sel' : ''), type: 'button', onclick: () => { selClient = cl; render(); S.emit('uf-client-open', { mac: cl.mac, name: cl.name }); } },
            h('span', { class: 'cl' }, h('span', { html: ICON[cl.kind === 'phone' ? 'phone' : 'pc'] }), h('span', {}, h('b', {}, cl.name || cl.mac), cl.mac ? h('small', { class: 'mono uf-mac' }, cl.mac) : null)),
            h('span', {}, h('i', { class: 'dot', style: `background:${colorOf(n)}` }), n), h('span', { class: 'mono' }, clientIp(cl)), h('span', {}, `${cl.sw ? cl.sw + ' · ' : ''}Port ${cl.port}`));
        }));
      return [list, selClient ? clientPanel(selClient) : h('p', { class: 'uf-empty' }, 'Touche un appareil pour voir sa fiche.')];
    },

    settings: () => {
      const sub = [['wifi', 'WiFi'], ['networks', 'Networks', 'Réseaux'], ['internet', 'Internet'], ['vpn', 'VPN'], ['security', 'Security', 'Sécurité'], ['routing', 'Routing', 'Routage'], ['profiles', 'Profiles', 'Profils'], ['system', 'System', 'Système']];
      return h('div', { class: 'uf-settings' },
        h('div', { class: 'uf-sub' }, sub.map(([id, en, f]) => h('button', { class: settingsPage === id ? 'on' : '', onclick: () => { settingsPage = id; routingEdit = null; wifiEdit = null; render(); S.emit('uf-settings', { page: id }); } }, L(en, f)))),
        h('div', { class: 'uf-subpage' }, settingsPage === 'networks' ? networksPage() : settingsPage === 'new-network' ? newNetworkForm() : settingsPage.startsWith('edit:') ? networkEdit(netOf(settingsPage.slice(5))) : settingsPage === 'routing' && (model.forwards || model.routes) ? routingPage() : settingsPage === 'internet' && model.wanIp ? internetPage() : settingsPage === 'wifi' && model.wifis ? wifiPage() : h('p', { class: 'uf-empty' }, 'Cette rubrique n’est pas utile pour cette mission.')));
    },
  };

  // ---------- WiFi : les réseaux Wi-Fi diffusés par les bornes ----------
  let wifiEdit = null; // null | 'new' | index
  function wifiPage() {
    if (wifiEdit !== null) return wifiForm(wifiEdit === 'new' ? null : model.wifis[wifiEdit]);
    return h('div', {},
      h('div', { class: 'uf-bar' }, h('b', {}, 'WiFi'), btn(L('Create New', 'créer'), () => { wifiEdit = 'new'; render(); S.emit('uf-wifi-new'); }, 'primary')),
      h('div', { class: 'uf-list' }, h('div', { class: 'uf-row head' }, h('span', {}, L('Name', 'nom du Wi-Fi')), h('span', {}, L('Network', 'réseau')), h('span', {}, L('Security', 'sécurité')), h('span', {}, 'Band')),
        model.wifis.map((wf, i) => h('button', { class: 'uf-row', type: 'button', onclick: () => { wifiEdit = i; render(); S.emit('uf-wifi-open', { name: wf.name }); } },
          h('b', {}, wf.name), h('span', {}, h('i', { class: 'dot', style: `background:${colorOf(wf.network)}` }), wf.network), h('span', {}, wf.security), h('span', {}, wf.band || '2.4 GHz, 5 GHz')))));
  }
  function wifiForm(wf) {
    const name = h('input', { class: 'uf-in', value: wf?.name || '' });
    const pass = h('input', { class: 'uf-in mono', type: 'password', value: wf?.pass || '', autocomplete: 'off' });
    const eye = h('button', { class: 'uf-btn', type: 'button', onclick: () => { pass.type = pass.type === 'password' ? 'text' : 'password'; S.emit('uf-wifi-reveal', { name: wf?.name }); } }, '👁');
    const net = h('select', { class: 'uf-in' }, model.networks.map((n) => h('option', { value: n.name, selected: (wf?.network || 'Default') === n.name }, `${n.name} (${n.vlan})`)));
    const sec = h('select', { class: 'uf-in' }, ['WPA2', 'WPA2/WPA3', 'WPA3', 'Open'].map((s) => h('option', { selected: (wf?.security || 'WPA2/WPA3') === s }, s)));
    const err = h('p', { class: 'uf-err' });
    function save() {
      const e = { name: name.value.trim(), pass: pass.value, network: net.value, security: sec.value };
      const problem = !e.name ? 'Name is required. (Il faut un nom de Wi-Fi.)' : e.security !== 'Open' && e.pass.length < 8 ? 'Password must be at least 8 characters. (8 caractères minimum.)'
        : model.wifis.some((x) => x !== wf && x.name.toLowerCase() === e.name.toLowerCase()) ? 'This name is already used. (Ce nom existe déjà.)' : null;
      if (problem) { err.textContent = problem; S.emit('uf-wifi-save', { ok: false }); return; }
      const isNew = !wf, oldName = wf?.name;
      if (wf) Object.assign(wf, e); else model.wifis.push({ ...e, band: '2.4 GHz, 5 GHz' });
      wifiEdit = null; render();
      S.emit('uf-wifi-save', { ok: true, isNew, old: wf ? oldName : null, ...e });
    }
    return h('div', { class: 'uf-form' },
      h('div', { class: 'uf-bar' }, h('b', {}, wf ? `WiFi · ${wf.name}` : L('Create New WiFi', 'nouveau Wi-Fi'))),
      field(L('Name', 'nom du Wi-Fi (SSID), celui que les gens voient'), name),
      field(L('Password', 'mot de passe (clé)'), h('div', { class: 'uf-inline' }, pass, eye), '8 caractères minimum. 👁 pour l’afficher.'),
      field(L('Network', 'réseau (VLAN) où arrivent les appareils'), net),
      field(L('Security Protocol', 'sécurité'), sec, 'WPA2/WPA3 : le bon choix aujourd’hui. « Open » : sans mot de passe (à éviter).'),
      err,
      h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), save, 'primary'), btn(L('Cancel', 'annuler'), () => { wifiEdit = null; render(); })));
  }
  // Une borne Wi-Fi : ses canaux radio.
  function apRadios(d) {
    const ch24 = h('select', { class: 'uf-in' }, ['Auto', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((c) => h('option', { value: c, selected: String(d.ch24) === String(c) }, String(c))));
    const ch5 = h('select', { class: 'uf-in' }, [36, 40, 44, 48, 52, 100, 149].map((c) => h('option', { value: c, selected: d.ch5 === c }, String(c))));
    const others = model.devices.filter((x) => x.type === 'ap');
    return h('div', { class: 'uf-form' },
      h('table', { class: 'uf-tbl' }, h('tr', {}, h('th', {}, L('AP', 'borne')), h('th', {}, '2.4 GHz'), h('th', {}, '5 GHz'), h('th', {}, L('Clients', 'appareils'))),
        others.map((x) => h('tr', { class: x === d ? 'sel' : '' }, h('td', {}, x.name), h('td', {}, `ch ${x.ch24}${x.util24 ? ` · ${x.util24()}%` : ''}`), h('td', {}, x.ch5 == null ? '—' : `ch ${x.ch5}`), h('td', {}, String(x.clients || 0))))),
      h('small', { class: 'uf-help' }, 'En 2.4 GHz, seuls 1, 6 et 11 ne se chevauchent pas. Le % = utilisation du canal (plus c’est haut, plus c’est encombré).'),
      field(L('2.4 GHz Channel', 'canal 2,4 GHz'), ch24),
      d.ch5 == null ? null : field(L('5 GHz Channel', 'canal 5 GHz'), ch5),
      h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), () => {
        d.ch24 = ch24.value === 'Auto' ? 'Auto' : +ch24.value; if (d.ch5 != null) d.ch5 = +ch5.value;
        S.emit('uf-ap-save', { id: d.id, name: d.name, ch24: d.ch24, ch5: d.ch5 }); render();
      }, 'primary')));
  }

  // ---------- Internet (WAN) : l'adresse publique de l'entreprise ----------
  function internetPage() {
    S.emit('uf-internet', { wanIp: model.wanIp });
    return h('div', { class: 'uf-form' }, h('div', { class: 'uf-bar' }, h('b', {}, L('Primary (WAN1)', 'connexion Internet principale'))),
      h('dl', { class: 'uf-dl' }, h('dt', {}, L('ISP', 'opérateur')), h('dd', {}, model.isp || 'Orange Business'), h('dt', {}, L('WAN IP Address', 'adresse publique')), h('dd', { class: 'mono' }, model.wanIp), h('dt', {}, 'Status'), h('dd', { class: 'ok' }, '● Online')));
  }

  // ---------- Routing : redirections de port (Port Forwarding) et routes statiques ----------
  let routingEdit = null; // 'fwd:new' | 'fwd:<i>' | 'route:new'
  function routingPage() {
    const fw = model.forwards || [], rt = model.routes || [];
    if (routingEdit?.startsWith('fwd:')) return fwdForm(routingEdit === 'fwd:new' ? null : fw[+routingEdit.slice(4)]);
    if (routingEdit === 'route:new') return routeForm();
    return h('div', {},
      model.forwards ? [h('div', { class: 'uf-bar' }, h('b', {}, L('Port Forwarding', 'redirection de port')), btn(L('Create Entry', 'ajouter'), () => { routingEdit = 'fwd:new'; render(); S.emit('uf-fwd-new'); })),
        h('div', { class: 'uf-list' }, h('div', { class: 'uf-row head c4' }, h('span', {}, L('Name', 'nom')), h('span', {}, L('WAN Port', 'porte côté Internet')), h('span', {}, L('Forward IP', 'appareil interne')), h('span', {}, L('Forward Port', 'sa porte'))),
          fw.length ? fw.map((f, i) => h('button', { class: 'uf-row c4', type: 'button', onclick: () => { routingEdit = 'fwd:' + i; render(); S.emit('uf-fwd-open', { name: f.name }); } }, h('b', {}, f.name), h('span', { class: 'mono' }, String(f.wanPort)), h('span', { class: 'mono' }, f.ip), h('span', { class: 'mono' }, String(f.port)))) : h('p', { class: 'uf-empty' }, 'Aucune redirection.'))] : null,
      model.routes ? [h('div', { class: 'uf-bar' }, h('b', {}, L('Static Routes', 'routes statiques')), btn(L('Create Entry', 'ajouter'), () => { routingEdit = 'route:new'; render(); S.emit('uf-route-new'); })),
        h('div', { class: 'uf-list' }, h('div', { class: 'uf-row head' }, h('span', {}, L('Name', 'nom')), h('span', {}, L('Destination Network', 'réseau à joindre')), h('span', {}, L('Next Hop', 'routeur à qui donner')), h('span', {}, '')),
          rt.length ? rt.map((r) => h('div', { class: 'uf-row' }, h('b', {}, r.name), h('span', { class: 'mono' }, r.dest), h('span', { class: 'mono' }, r.nextHop), h('span', {}))) : h('p', { class: 'uf-empty' }, 'Aucune route statique.'))] : null);
  }
  function fwdForm(f) {
    const name = h('input', { class: 'uf-in', value: f?.name || '' });
    const wan = h('input', { class: 'uf-in mono', value: f?.wanPort || '', inputmode: 'numeric' });
    const ip = h('input', { class: 'uf-in mono', value: f?.ip || '', inputmode: 'decimal' });
    const port = h('input', { class: 'uf-in mono', value: f?.port || '', inputmode: 'numeric' });
    const proto = h('select', { class: 'uf-in' }, ['TCP', 'UDP', 'TCP/UDP'].map((p) => h('option', { selected: (f?.proto || 'TCP') === p }, p)));
    const err = h('p', { class: 'uf-err' });
    const lan = model.networks[0];
    function save() {
      const w = +wan.value, p = +port.value, i = ip.value.trim();
      const problem = !name.value.trim() ? 'Name is required. (Donne un nom.)' : !(w > 0 && w < 65536) || !(p > 0 && p < 65536) ? 'Port must be between 1 and 65535.' : !validIp(i) || prefix3(i) !== prefix3(lan.gw) ? `Forward IP must be in ${subnetOf(lan)}. (L’appareil doit être dans le réseau interne.)` : null;
      if (problem) { err.textContent = problem; S.emit('uf-fwd-save', { ok: false }); return; }
      const entry = { name: name.value.trim(), wanPort: w, ip: i, port: p, proto: proto.value };
      if (f) Object.assign(f, entry); else model.forwards.push(entry);
      routingEdit = null; render();
      S.emit('uf-fwd-save', { ok: true, ...entry });
    }
    return h('div', { class: 'uf-form' },
      h('div', { class: 'uf-bar' }, h('b', {}, f ? `Port Forwarding · ${f.name}` : L('New Port Forwarding', 'nouvelle redirection'))),
      field(L('Name', 'nom'), name),
      field(L('WAN Port', 'porte ouverte côté Internet'), wan, 'Le numéro de porte que l’on tape depuis l’extérieur.'),
      field(L('Forward IP', 'appareil interne qui reçoit'), ip, 'L’adresse privée de l’appareil dans le bureau.'),
      field(L('Forward Port', 'porte de l’appareil'), port, 'La porte sur laquelle l’appareil écoute vraiment.'),
      field(L('Protocol', 'protocole'), proto),
      err,
      h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), save, 'primary'), btn(L('Cancel', 'annuler'), () => { routingEdit = null; render(); })));
  }
  function routeForm() {
    const name = h('input', { class: 'uf-in' });
    const dest = h('input', { class: 'uf-in mono', placeholder: 'ex. 192.168.20.0/24' });
    const hopI = h('input', { class: 'uf-in mono', inputmode: 'decimal' });
    const err = h('p', { class: 'uf-err' });
    function save() {
      const d = dest.value.trim().replace(/\s/g, ''), n = hopI.value.trim(), lan = model.networks[0];
      const m = d.match(/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/);
      const problem = !name.value.trim() ? 'Name is required. (Donne un nom.)' : !m || !validIp(m[1]) ? 'Destination Network must look like 192.168.20.0/24.' : !validIp(n) || prefix3(n) !== prefix3(lan.gw) ? `Next Hop must be in ${subnetOf(lan)}. (Le routeur à qui donner doit être dans notre réseau.)` : null;
      if (problem) { err.textContent = problem; S.emit('uf-route-save', { ok: false }); return; }
      const r = { name: name.value.trim(), dest: d, nextHop: n };
      model.routes.push(r); routingEdit = null; render();
      S.emit('uf-route-save', { ok: true, ...r });
    }
    return h('div', { class: 'uf-form' },
      h('div', { class: 'uf-bar' }, h('b', {}, L('New Static Route', 'nouvelle route'))),
      field(L('Name', 'nom'), name),
      field(L('Destination Network', 'réseau à joindre'), dest, 'Le réseau de l’autre site, avec son /masque.'),
      field(L('Next Hop', 'routeur à qui donner les paquets'), hopI, 'Le routeur (dans NOTRE réseau) qui sait aller là-bas.'),
      err,
      h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), save, 'primary'), btn(L('Cancel', 'annuler'), () => { routingEdit = null; render(); })));
  }

  function card(title, value, sub) { return h('div', { class: 'uf-card' }, h('span', { class: 'uf-lbl' }, title), value, h('small', {}, sub)); }

  // ---------- Settings › Networks ----------
  function networksPage() {
    return [
      h('div', { class: 'uf-bar' }, h('b', {}, L('Networks', 'réseaux')), btn(L('Create New', 'créer'), () => { settingsPage = 'new-network'; render(); S.emit('uf-new-network'); }, 'primary')),
      h('div', { class: 'uf-list' },
        h('div', { class: 'uf-row head' }, h('span', {}, L('Name', 'nom')), h('span', {}, 'VLAN ID'), h('span', {}, L('Subnet', 'sous-réseau')), h('span', {}, 'DHCP')),
        model.networks.map((n, i) => h('div', { class: 'uf-row' },
          h('span', {}, h('i', { class: 'dot', style: `background:${colorOf(n.name)}` }), n.dhcpStart ? h('button', { class: 'uf-link', type: 'button', onclick: () => { settingsPage = 'edit:' + n.name; render(); S.emit('uf-net-open', { name: n.name }); } }, n.name) : h('b', {}, n.name)),
          h('span', {}, String(n.vlan)), h('span', { class: 'mono' }, subnetOf(n)),
          h('span', { class: 'uf-rowend' }, n.dhcp ? 'Server' : 'None', i ? h('button', { class: 'uf-del', title: 'Delete (supprimer)', onclick: () => delNet(n) }, '🗑') : null)))),
    ];
  }
  function delNet(n) {
    model.networks = model.networks.filter((x) => x !== n);
    for (const p of Object.values(model.ports)) if (p.network === n.name) p.network = model.networks[0].name;
    render();
    S.emit('uf-net-deleted', { name: n.name });
  }

  function newNetworkForm() {
    const name = h('input', { class: 'uf-in', placeholder: 'ex. : Voix' });
    const gw = h('input', { class: 'uf-in mono', placeholder: '192.168.20.1', inputmode: 'decimal' });
    const pfx = h('select', { class: 'uf-in narrow' }, [24, 16, 8].map((p) => h('option', { value: p }, `/${p}`)));
    const vlan = h('input', { class: 'uf-in narrow', inputmode: 'numeric', placeholder: '20' });
    const dhcp = h('select', { class: 'uf-in' }, h('option', { value: 'server' }, 'DHCP Server'), h('option', { value: 'none' }, 'None'), h('option', { value: 'relay' }, 'DHCP Relay'));
    let manual = false;
    const isolate = h('input', { type: 'checkbox' });
    const adv = h('div', { class: 'uf-adv', hidden: true },
      field(L('VLAN ID', 'numéro du VLAN'), vlan, 'Entre 2 et 4009.'),
      field(L('DHCP Mode', 'mode DHCP'), dhcp),
      h('label', { class: 'uf-field uf-check' }, isolate, ' ', L('Isolate Network', 'isoler ce réseau : il a Internet, mais ne voit pas les autres réseaux')));
    const seg = h('div', { class: 'uf-seg' });
    const drawSeg = () => seg.replaceChildren(
      h('button', { type: 'button', class: manual ? '' : 'on', onclick: () => { manual = false; adv.hidden = true; drawSeg(); } }, 'Auto'),
      h('button', { type: 'button', class: manual ? 'on' : '', onclick: () => { manual = true; adv.hidden = false; drawSeg(); S.emit('uf-advanced'); } }, 'Manual'));
    drawSeg();
    const err = h('p', { class: 'uf-err' });
    function add() {
      const n = { name: name.value.trim(), gw: gw.value.trim(), prefix: +pfx.value, vlan: manual ? parseInt(vlan.value, 10) : nextAutoVlan(), dhcp: !manual || dhcp.value === 'server', isolate: manual && isolate.checked };
      const problem = !n.name ? 'Network Name is required. (Il faut un nom.)'
        : model.networks.some((x) => x.name.toLowerCase() === n.name.toLowerCase()) ? 'This name is already used. (Ce nom existe déjà.)'
          : !validIp(n.gw) ? 'Gateway IP is invalid. (L’adresse de la passerelle n’est pas valide.)'
            : model.networks.some((x) => prefix3(x.gw) === prefix3(n.gw)) ? 'This subnet overlaps with another network. (Ce sous-réseau est déjà utilisé.)'
              : manual && !(n.vlan >= 2 && n.vlan <= 4009) ? 'VLAN ID must be between 2 and 4009. (Le VLAN doit être entre 2 et 4009.)'
                : model.networks.some((x) => x.vlan === n.vlan) ? 'This VLAN ID is already used. (Ce numéro de VLAN existe déjà.)' : null;
      if (problem) { err.textContent = problem; return; }
      model.networks.push(n);
      settingsPage = 'networks'; render();
      S.emit('uf-net-created', { ...n, manual });
    }
    return h('div', { class: 'uf-form' },
      h('div', { class: 'uf-bar' }, h('b', {}, L('Create New Network', 'nouveau réseau'))),
      field(L('Network Name', 'nom du réseau'), name),
      field(L('Router', 'routeur'), h('select', { class: 'uf-in' }, h('option', {}, model.gatewayName))),
      field(L('Gateway IP/Subnet', 'adresse de la passerelle / taille du réseau'), h('div', { class: 'uf-inline' }, gw, pfx), 'L’adresse de la passerelle de ce réseau, par exemple 192.168.20.1.'),
      field(L('Advanced', 'avancé'), seg, 'En « Auto », UniFi choisit le VLAN tout seul. En « Manual », on le choisit.'),
      adv, err,
      h('div', { class: 'uf-actions' }, btn(L('Add Network', 'ajouter le réseau'), add, 'primary'), btn(L('Cancel', 'annuler'), () => { settingsPage = 'networks'; render(); })));
  }
  // ---------- Modifier un réseau : le serveur DHCP (plage, durée du bail, DNS donné aux PC) ----------
  const LEASES = [[3600, '1 heure'], [28800, '8 heures'], [86400, '1 jour'], [604800, '7 jours']];
  function networkEdit(n) {
    const mode = h('select', { class: 'uf-in' }, [['server', 'DHCP Server'], ['none', 'None']].map(([v, t]) => h('option', { value: v, selected: (n.dhcp ? 'server' : 'none') === v }, t)));
    const start = h('input', { class: 'uf-in mono', value: n.dhcpStart, inputmode: 'decimal' });
    const stop = h('input', { class: 'uf-in mono', value: n.dhcpStop, inputmode: 'decimal' });
    const lease = h('select', { class: 'uf-in' }, LEASES.map(([s, t]) => h('option', { value: s, selected: +n.lease === s }, `${s} s (${t})`)));
    const dnsAuto = h('input', { type: 'checkbox', checked: !n.dns });
    const dns = h('input', { class: 'uf-in mono', value: n.dns || '', inputmode: 'decimal', disabled: !n.dns, placeholder: 'ex. 192.168.1.10' });
    dnsAuto.onchange = () => { dns.disabled = dnsAuto.checked; };
    const used = model.clients.filter((c) => (model.ports[c.port]?.network || model.networks[0].name) === n.name).length + (n.extraLeases || 0);
    const size = () => { const a = +String(start.value).split('.')[3], b = +String(stop.value).split('.')[3]; return b >= a ? b - a + 1 : 0; };
    const sizeEl = h('small', { class: 'uf-help' });
    const upd = () => { sizeEl.textContent = `Plage : ${size()} adresses · utilisées : ${used}${used >= size() ? ' ⚠️ plage pleine' : ''}`; };
    start.oninput = stop.oninput = upd; upd();
    const err = h('p', { class: 'uf-err' });
    function save() {
      const s = start.value.trim(), e = stop.value.trim(), d = dns.value.trim();
      const problem = mode.value === 'server' && (!validIp(s) || !validIp(e) || prefix3(s) !== prefix3(n.gw) || prefix3(e) !== prefix3(n.gw)) ? `DHCP Range must be in ${subnetOf(n)}. (La plage doit être dans le réseau.)`
        : mode.value === 'server' && size() < 1 ? 'Range Start must be before Range Stop. (Le début doit être avant la fin.)'
          : mode.value === 'server' && [s, e].includes(n.gw) ? 'The gateway IP cannot be in the range. (La passerelle ne doit pas être dans la plage.)'
            : !dnsAuto.checked && !validIp(d) ? 'DNS Server is invalid. (Adresse du serveur DNS non valide.)' : null;
      if (problem) { err.textContent = problem; S.emit('uf-net-save', { name: n.name, ok: false }); return; }
      Object.assign(n, { dhcp: mode.value === 'server', dhcpStart: s, dhcpStop: e, lease: +lease.value, dns: dnsAuto.checked ? null : d });
      settingsPage = 'networks'; render();
      S.emit('uf-net-save', { name: n.name, ok: true, dhcp: n.dhcp, start: s, stop: e, size: size(), used, lease: n.lease, dns: n.dns });
    }
    return h('div', { class: 'uf-form' },
      h('div', { class: 'uf-bar' }, h('b', {}, `${n.name} · ${subnetOf(n)}`)),
      field(L('Gateway IP', 'passerelle'), h('span', { class: 'mono' }, n.gw)),
      field(L('DHCP Mode', 'serveur DHCP'), mode, '« DHCP Server » : la passerelle distribue les adresses. « None » : personne ne les distribue !'),
      field(L('DHCP Range', 'plage distribuée'), h('div', { class: 'uf-inline' }, start, h('span', {}, '→'), stop), null), sizeEl,
      field(L('Lease Time', 'durée du bail'), lease, 'Combien de temps un appareil garde son adresse avant de la redemander.'),
      h('label', { class: 'uf-field uf-check' }, dnsAuto, ' ', L('DNS Server: Auto', 'DNS automatique : la passerelle elle-même')),
      field(L('DNS Server', 'serveur DNS donné aux appareils'), dns, 'En entreprise : le contrôleur de domaine, pour que les noms internes marchent.'),
      err,
      h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), save, 'primary'), btn(L('Cancel', 'annuler'), () => { settingsPage = 'networks'; render(); })));
  }
  const nextAutoVlan = () => Math.max(1, ...model.networks.map((n) => n.vlan)) + 1;

  // ---------- Fiche d'un client : nom (alias) et adresse fixe (réservation DHCP) ----------
  function clientPanel(cl) {
    const net = netOf(model.ports[cl.port]?.network);
    const alias = h('input', { class: 'uf-in', value: cl.name || '', placeholder: cl.mac });
    const fixed = h('input', { type: 'checkbox', checked: !!cl.fixed });
    const ip = h('input', { class: 'uf-in mono', value: cl.fixed || clientIp(cl), inputmode: 'decimal', disabled: !cl.fixed });
    fixed.onchange = () => { ip.disabled = !fixed.checked; S.emit('uf-fixed-toggle', { mac: cl.mac, on: fixed.checked }); };
    const err = h('p', { class: 'uf-err' });
    function save() {
      const want = ip.value.trim(), name = alias.value.trim();
      if (fixed.checked) {
        const problem = !validIp(want) ? 'IP Address is invalid. (Adresse IP non valide.)'
          : prefix3(want) !== prefix3(net.gw) ? `IP must be in ${subnetOf(net)}. (L’adresse doit être dans le réseau ${subnetOf(net)}.)`
            : want === net.gw || /\.(0|255)$/.test(want) ? 'This IP is reserved. (Adresse réservée : passerelle, réseau ou diffusion.)'
              : model.clients.some((x) => x !== cl && clientIp(x) === want) ? 'This IP is already used by another client. (Adresse déjà prise par un autre appareil.)'
                : (model.taken || []).includes(want) ? 'This IP is already used on the network. (Adresse déjà utilisée sur le réseau.)' : null;
        if (problem) { err.textContent = problem; S.emit('uf-client-save', { mac: cl.mac, ok: false, ip: want }); return; }
      }
      cl.name = name || cl.name;
      cl.fixed = fixed.checked ? want : null;
      if (cl.fixed) cl.ip = cl.fixed;
      render();
      S.emit('uf-client-save', { mac: cl.mac, ok: true, name: cl.name, fixed: cl.fixed, ip: clientIp(cl) });
    }
    return h('div', { class: 'uf-panel' },
      h('div', { class: 'uf-panel-head' }, h('b', {}, cl.name || cl.mac), h('span', {}, cl.vendor || 'Unknown'), h('button', { class: 'uf-del', type: 'button', title: 'Fermer', onclick: () => { selClient = null; render(); } }, '✕')),
      h('dl', { class: 'uf-dl' },
        h('dt', {}, L('Manufacturer', 'fabricant')), h('dd', {}, cl.vendor || 'Unknown'),
        h('dt', {}, L('MAC Address', 'adresse MAC')), h('dd', { class: 'mono' }, cl.mac),
        h('dt', {}, L('IP Address', 'adresse IP')), h('dd', { class: 'mono' }, clientIp(cl)),
        h('dt', {}, 'Uplink'), h('dd', {}, `${cl.sw ? cl.sw + ' · ' : ''}Port ${cl.port}`)),
      h('div', { class: 'uf-form' },
        h('div', { class: 'uf-bar' }, h('b', {}, L('Settings', 'réglages'))),
        field(L('Alias', 'nom affiché'), alias, 'Un nom clair pour reconnaître l’appareil dans la liste.'),
        h('label', { class: 'uf-field uf-check' }, fixed, ' ', L('Fixed IP Address', 'adresse IP fixe : le DHCP donnera toujours la même')),
        field(L('IP Address', 'adresse réservée'), ip, `Dans le réseau ${subnetOf(net)}.`),
        err,
        h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), save, 'primary'))));
  }

  // ---------- Fiche d'un appareil + gestion des ports ----------
  function devicePanel(d) {
    const tabs = d.type === 'switch' ? [['overview', 'Overview'], ['ports', 'Port Manager']] : d.type === 'ap' ? [['overview', 'Overview'], ['radios', 'Radios']] : [['overview', 'Overview']];
    return h('div', { class: 'uf-panel' },
      h('div', { class: 'uf-panel-head' }, h('b', {}, d.name), h('span', {}, d.model)),
      h('div', { class: 'uf-tabs' }, tabs.map(([id, t]) => h('button', { class: devTab === id ? 'on' : '', onclick: () => { devTab = id; selPorts.clear(); render(); if (id === 'ports') S.emit('uf-ports'); if (id === 'radios') S.emit('uf-radios', { id: d.id }); } }, t))),
      devTab === 'overview'
        ? h('dl', { class: 'uf-dl' }, h('dt', {}, 'IP Address'), h('dd', { class: 'mono' }, d.ip), h('dt', {}, 'Uptime'), h('dd', {}, '12d 4h 17m'), h('dt', {}, 'Version'), h('dd', {}, d.type === 'switch' ? '7.1.26' : '4.1.13'), d.ports ? [h('dt', {}, 'Ports'), h('dd', {}, `${d.ports} × GbE (PoE+)`)] : null,
          d.poeBudget ? [h('dt', {}, L('PoE Budget', 'courant disponible')), h('dd', {}, `${poeUsed()} W / ${d.poeBudget} W`)] : null)
        : devTab === 'radios' ? apRadios(d) : portManager(d));
  }
  // PoE : un appareil qui vit du câble (poeW) s'éteint si son port ne donne plus de courant.
  const powered = (cl) => !cl.poeW || model.ports[cl.port]?.poe !== false;
  const poeUsed = () => model.clients.filter((c) => c.poeW && powered(c)).reduce((s, c) => s + c.poeW, 0);

  function portManager(d) {
    const grid = h('div', { class: 'uf-ports' });
    for (let p = 1; p <= d.ports; p++) {
      const cfg = model.ports[p], cl = model.clients.find((x) => x.port === p), on = cl && powered(cl);
      grid.append(h('button', {
        class: 'uf-port' + (selPorts.has(p) ? ' sel' : '') + (on ? ' up' : ''), style: `--net:${colorOf(cfg.network)}`,
        onclick: () => { selPorts.has(p) ? selPorts.delete(p) : selPorts.add(p); render(); S.emit('uf-port-sel', { port: p }); },
      }, h('span', { class: 'pn' }, String(p)), cl ? h('span', { class: 'pi', html: ICON[cl.kind === 'phone' ? 'phone' : 'pc'] }) : h('span', { class: 'pi' }, '—'),
        cfg.poe !== false && on && cl.poeW ? h('span', { class: 'pw' }, '⚡') : null, cfg.tagged === 'Allow All' && cl?.trunk ? h('span', { class: 'pw' }, '⇅') : null));
    }
    const legend = h('div', { class: 'uf-legend' }, model.networks.map((n) => h('span', {}, h('i', { class: 'dot', style: `background:${colorOf(n.name)}` }), `${n.name} (VLAN ${n.vlan})`)));
    const ports = [...selPorts].sort((a, b) => a - b);
    let form = h('p', { class: 'uf-empty' }, 'Touche un ou plusieurs ports pour les régler.');
    if (ports.length) {
      const first = model.ports[ports[0]];
      const native = h('select', { class: 'uf-in' }, model.networks.map((n) => h('option', { value: n.name, selected: n.name === first.network }, `${n.name} (${n.vlan})`)));
      const tagged = h('select', { class: 'uf-in' }, ['Allow All', 'Block All'].map((t) => h('option', { selected: (first.tagged || 'Allow All') === t }, t)));
      const poe = h('select', { class: 'uf-in' }, [['on', 'PoE+'], ['off', 'Off']].map(([val, t]) => h('option', { value: val, selected: (first.poe === false ? 'off' : 'on') === val }, t)));
      const voice = model.voice ? h('select', { class: 'uf-in' }, [['', 'None'], ...model.networks.filter((n) => n.vlan !== 1).map((n) => [n.name, `${n.name} (${n.vlan})`])].map(([val, t]) => h('option', { value: val, selected: (first.voice || '') === val }, t))) : null;
      const cl1 = ports.length === 1 ? model.clients.find((x) => x.port === ports[0]) : null;
      form = h('div', { class: 'uf-form' },
        h('div', { class: 'uf-bar' }, h('b', {}, ports.length === 1 ? `Port ${ports[0]}` : `${ports.length} ports selected (${ports.join(', ')})`)),
        ports.length === 1 ? h('p', { class: 'uf-help' }, cl1 ? `Branché : ${cl1.name}${cl1.poeW ? ` · PoE : ${powered(cl1) ? cl1.poeW + ' W' : '0 W (éteint ⚠️)'}` : ''}` : 'Rien n’est branché sur ce port.') : null,
        field(L('Primary Network (Native VLAN)', 'réseau principal du port'), native, 'Le réseau dans lequel arrive l’appareil branché sur ce port (sans étiquette).'),
        field(L('Tagged VLAN Management', 'VLAN étiquetés'), tagged, '« Allow All » : le port transporte AUSSI les autres VLAN, avec une étiquette (pour une borne Wi-Fi ou un autre switch). « Block All » : seulement le réseau principal.'),
        voice ? field(L('Voice Network', 'réseau voix'), voice, 'Le réseau annoncé aux téléphones par LLDP : le téléphone se met tout seul dans ce VLAN (étiqueté), le PC branché derrière reste dans le réseau principal.') : null,
        field('PoE', poe, 'PoE+ : le port donne aussi le courant (téléphones, bornes Wi-Fi). Off : pas de courant.'),
        h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), () => {
          for (const p of ports) Object.assign(model.ports[p], { network: native.value, tagged: tagged.value, poe: poe.value === 'on', ...(voice ? { voice: voice.value } : {}) });
          selPorts.clear(); render();
          S.emit('uf-ports-applied', { ports, network: native.value, tagged: tagged.value, poe: poe.value === 'on', voice: voice?.value });
        }, 'primary')));
    }
    return h('div', {}, grid, legend, form);
  }

  render();
  return { el: root, model, rerender: render, clientIp };
}
