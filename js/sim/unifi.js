// Simulateur de l'application UniFi Network (contrôleur web des switchs, bornes Wi-Fi et passerelles UniFi).
// Interface en anglais comme la vraie, avec un bouton « Traduire » qui affiche le français sous chaque libellé.
import { plusPages } from './unifiplus.js';
import { h } from '../ui.js';
import { validIp } from './win.js';
import { secPages } from './unifisec.js';
import { monPages } from './unifimon.js';
import { chart } from './monitor.js';

const svg = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  dashboard: svg('<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>'),
  devices: svg('<rect x="3" y="5" width="18" height="6" rx="1"/><rect x="3" y="13" width="18" height="6" rx="1"/><circle cx="7" cy="8" r=".8"/><circle cx="7" cy="16" r=".8"/>'),
  clients: svg('<rect x="3" y="4" width="14" height="10" rx="1"/><path d="M7 18h6M10 14v4"/><rect x="17" y="9" width="4" height="9" rx="1"/>'),
  topology: svg('<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M12 12l-6 5M12 12l6 5"/>'),
  ports: svg('<rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="M5.500 7.500h2M16.500 7.500h2M5.500 17.500h2M16.500 17.500h2"/>'),
  stats: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  alarms: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>'),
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
  let page = start, settingsPage = 'networks', fr = true, selDevice = null, selClient = null, devTab = 'overview', selPorts = new Set(), advPort = false;
  const root = h('div', { class: 'uf' });
  const L = (en, frTxt) => [en, frTxt ? h('span', { class: 'tr' }, ` (${frTxt})`) : null];
  const netOf = (name) => model.networks.find((n) => n.name === name) || model.networks[0];
  const colorOf = (name) => NET_COLORS[model.networks.findIndex((n) => n.name === name) % NET_COLORS.length];
  const prefix3 = (ip) => ip.split('.').slice(0, 3).join('.');
  const cnet = (cl) => (typeof cl.net === 'function' ? cl.net() : cl.net) || model.ports[cl.port]?.network; // un téléphone peut être dans le VLAN voix du port
  const clientIp = (cl) => (typeof cl.ip === 'function' ? cl.ip() : cl.ip) || `${prefix3(netOf(cnet(cl)).gw)}.${cl.host}`;
  const subnetOf = (n) => `${prefix3(n.gw)}.0/${n.prefix}`;

  function render() {
    const nav = [['dashboard', 'Dashboard', 'Tableau de bord'], ['topology', 'Topology', 'Plan du réseau'], ['devices', 'UniFi Devices', 'Appareils UniFi'], ['clients', 'Client Devices', 'Clients (appareils connectés)'], ['ports', 'Ports', 'Tous les ports'], ['stats', 'Insights', 'Statistiques'], ['alarms', 'Alarm Manager', 'Alarmes'], ['settings', 'Settings', 'Paramètres']];
    root.className = 'uf' + (fr ? ' fr' : '');
    root.replaceChildren(
      h('div', { class: 'uf-top' },
        h('span', { class: 'uf-logo' }, 'U'), h('b', {}, 'Network'), h('span', { class: 'uf-site' }, model.site),
        h('button', { class: 'uf-tr', onclick: () => { fr = !fr; render(); } }, fr ? '🇬🇧 English only' : '🇫🇷 Traduire et expliquer')),
      h('div', { class: 'uf-main' },
        h('nav', { class: 'uf-nav' }, nav.map(([id, en, f]) => h('button', { class: page === id ? 'on' : '', title: `${en} — ${f}`, onclick: () => go(id), html: ICON[id] }))),
        h('div', { class: 'uf-page' }, h('h2', { class: 'uf-h' }, L(...nav.find((n) => n[0] === page).slice(1))), PAGES[page]())));
  }
  function go(id) { page = id; MON?.reset(); selDevice = null; selClient = null; selPorts.clear(); render(); S.emit('uf-page', { page: id }); }

  const btn = (label, onclick, cls = '') => h('button', { class: 'uf-btn ' + cls, type: 'button', onclick }, label);
  const field = (label, ctrl, help) => h('label', { class: 'uf-field' }, h('span', { class: 'uf-lbl' }, label), ctrl, help ? h('small', { class: 'uf-help tip' }, help) : null);
  const SEC = secPages({ S, model, L, btn, field, render: () => render() });
  const MON = model.mon ? monPages({ S, model, L, btn, field, render: () => render(), chart }) : null;

  const PLUS = plusPages({ S, model, L, btn, netOf, colorOf, subnetOf, cnet, powered: (c) => powered(c), go, ouvrir: (d) => { if (!d) return; page = 'devices'; selDevice = d.id; devTab = 'ports'; selPorts.clear(); render(); S.emit('uf-page', { page: 'devices' }); S.emit('uf-device', { id: d.id, state: d.state || 'online' }); S.emit('uf-ports'); } });

  const PAGES = {
    ports: () => PLUS.ports(),
    dashboard: () => h('div', {}, h('div', { class: 'uf-cards' },
      card('Internet', h('b', { class: 'ok' }, '● Online'), model.wanIp ? `WAN IP ${model.wanIp}` : 'Fournisseur d’accès connecté'),
      card(L('UniFi Devices', 'appareils UniFi'), h('b', {}, String(model.devices.length)), model.devices.every((d) => !d.state || d.state === 'online') ? 'tous en ligne' : `${model.devices.filter((d) => d.state && d.state !== 'online').length} à regarder`),
      card(L('Clients', 'appareils connectés'), h('b', {}, String(model.clients.length)), 'branchés au switch'), MON ? MON.isp() : null), PLUS.tableau()),
    topology: () => topologyPage(),
    stats: () => (MON ? MON.log() : insightsPage()),
    alarms: () => MON ? MON.alarms() : h('div', {},
      h('div', { class: 'uf-bar' }, h('b', {}, L('Alarms', 'alarmes : un déclencheur + une portée + une action')), btn(L('Create Alarm', 'créer une alarme'), () => S.emit('uf-alarm-new'), 'dim')),
      h('div', { class: 'uf-list' }, h('div', { class: 'uf-row head' }, h('span', {}, L('Trigger', 'déclencheur')), h('span', {}, L('Scope', 'portée')), h('span', {}, L('Action', 'action')), h('span', {}, '')),
        [['Internet Disconnected', 'WAN1', 'Notify'], ['Device Disconnected', 'All Devices', 'Notify'], ['STP Port Blocked', 'All Switches', 'Notify'], ['Threat Detected', 'All', 'Notify']].map(([t, s, a]) => h('div', { class: 'uf-row' }, h('b', {}, t), h('span', {}, s), h('span', {}, a), h('span', { class: 'ok' }, '● On'))))),

    devices: () => {
      const list = h('div', { class: 'uf-list' },
        h('div', { class: 'uf-row head' }, h('span', {}, L('Name', 'nom')), h('span', {}, 'Model'), h('span', {}, L('IP Address', 'adresse IP')), h('span', {}, 'Status')),
        model.devices.map((d) => h('button', { class: 'uf-row' + (selDevice === d.id ? ' sel' : ''), onclick: () => { selDevice = d.id; devTab = 'overview'; selPorts.clear(); render(); S.emit('uf-device', { id: d.id, state: d.state || 'online' }); } },
          h('span', {}, h('b', {}, d.name)), h('span', {}, d.model), h('span', { class: 'mono' }, d.ip || '—'), devState(d))));
      return [PLUS.filtre(list), list, selDevice ? devicePanel(model.devices.find((d) => d.id === selDevice)) : h('p', { class: 'uf-empty' }, 'Touche un appareil pour l’ouvrir.')];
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
      return [PLUS.filtre(list, true), list, selClient ? clientPanel(selClient) : h('p', { class: 'uf-empty' }, 'Touche un appareil pour voir sa fiche.')];
    },

    settings: () => {
      const sub = [['overview', 'Overview', 'vue d’ensemble'], ['wifi', 'WiFi'], ['networks', 'Networks', 'Réseaux'], ['internet', 'Internet'], ['vpn', 'VPN'], ['cybersecure', 'CyberSecure', 'sécurité : IPS, filtrage'], ['policy', 'Policy Table', 'règles : pare-feu, redirections, DNS, QoS'], ['routing', 'Routing', 'Routage'], ['updates', 'Updates', 'mises à jour'], ['control', 'Control Plane', 'gestion : sauvegardes']];
      const cur = settingsPage === 'new-network' || settingsPage.startsWith('edit:') || settingsPage === 'leases' ? 'networks' : settingsPage;
      return h('div', { class: 'uf-settings' },
        h('div', { class: 'uf-sub' }, sub.map(([id, en, f]) => h('button', { class: cur === id ? 'on' : '', onclick: () => { settingsPage = id; routingEdit = null; policyEdit = null; wifiEdit = null; SEC.reset(); render(); S.emit('uf-settings', { page: id }); } }, L(en, f)))),
        h('div', { class: 'uf-subpage' }, settingsPage === 'networks' ? [networksPage(), PLUS.networksPlus()] : settingsPage === 'leases' ? networksPage() : settingsPage === 'new-network' ? newNetworkForm() : settingsPage.startsWith('edit:') ? networkEdit(netOf(settingsPage.slice(5))) : settingsPage === 'policy' && (model.forwards || model.fw) ? policyPage() : settingsPage === 'vpn' && model.vpn ? SEC.vpnPage() : settingsPage === 'cybersecure' && model.cyber ? SEC.cyberPage() : settingsPage === 'routing' && model.routes ? routingPage() : settingsPage === 'control' && MON ? MON.control() : settingsPage === 'internet' && model.wanIp ? internetPage() : settingsPage === 'wifi' && model.wifis ? wifiPage() : PLUS[settingsPage]()));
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
    const aps = model.devices.filter((x) => x.type === 'ap');
    const bcast = h('select', { class: 'uf-in' }, h('option', { value: 'all', selected: !wf?.aps || wf.aps === 'all' }, 'All APs'), aps.map((a) => h('option', { value: a.name, selected: wf?.aps === a.name }, `Specific : ${a.name}`)));
    const chk = (on) => h('input', { type: 'checkbox', checked: on });
    const iso = chk(!!wf?.isolation), bss = chk(wf?.bss !== false), roam = chk(!!wf?.fastRoaming);
    const err = h('p', { class: 'uf-err' });
    function save() {
      const e = { name: name.value.trim(), pass: pass.value, network: net.value, security: sec.value, aps: bcast.value, isolation: iso.checked, bss: bss.checked, fastRoaming: roam.checked };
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
      field(L('Broadcasting APs', 'bornes qui diffusent ce Wi-Fi'), bcast, 'All : toutes les bornes. Specific : une seule (ex. le Wi-Fi invités dans la salle d’attente).'),
      field(L('Security Protocol', 'sécurité'), sec, 'WPA2/WPA3 : le bon choix aujourd’hui. « Open » : sans mot de passe (à éviter).'),
      h('label', { class: 'uf-field uf-check' }, iso, ' ', L('Client Device Isolation', 'les appareils de ce Wi-Fi ne se voient pas entre eux (invités)')),
      h('label', { class: 'uf-field uf-check' }, bss, ' ', L('BSS Transition', 'aide les appareils à changer de borne')),
      h('label', { class: 'uf-field uf-check' }, roam, ' ', L('Fast Roaming (802.11r)', 'passage d’une borne à l’autre sans coupure')),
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
      h('dl', { class: 'uf-dl' }, h('dt', {}, L('ISP', 'opérateur')), h('dd', {}, model.isp || 'Orange Business'), h('dt', {}, L('WAN IP Address', 'adresse publique')), h('dd', { class: 'mono' }, model.wanIp), h('dt', {}, 'Status'), h('dd', { class: 'ok' }, '● Online'),
        h('dt', {}, L('Connection', 'type de connexion')), h('dd', {}, 'DHCP'), h('dt', {}, L('WAN Mode', 'plusieurs accès Internet')), h('dd', {}, 'Failover Only'), h('dt', {}, 'Smart Queues'), h('dd', {}, 'Off (utile seulement sous 300 Mbit/s)')));
  }

  // ---------- Policy Table (Network 10) : pare-feu, redirections de port, DNS, QoS ----------
  let policyEdit = null; // null | 'type' | 'fwd:new' | 'fwd:<i>'
  function policyPage() {
    const fw = model.forwards || [];
    if (SEC.fwOpen() != null) return SEC.fwView();
    if (policyEdit?.startsWith('fwd:')) return fwdForm(policyEdit === 'fwd:new' ? null : fw[+policyEdit.slice(4)]);
    if (policyEdit === 'type') return h('div', { class: 'uf-form' },
      h('div', { class: 'uf-bar' }, h('b', {}, L('Create New Policy', 'nouvelle règle : quel type ?'))),
      h('div', { class: 'uf-types' }, [['Firewall', 'pare-feu', !!model.fw], ['Port Forwarding', 'redirection de port', !!model.forwards], ['DNS', 'nom local', false], ['QoS', 'priorité', false], ['Route', 'route par règle', false]].map(([t, f, ok]) => h('button', { class: 'uf-btn' + (ok ? '' : ' dim'), type: 'button', onclick: () => { if (!ok) { S.coach?.('Ce type de règle n’est pas utile pour cette mission.'); return; } policyEdit = null; if (t === 'Firewall') return SEC.fwStart(); policyEdit = 'fwd:new'; render(); S.emit('uf-fwd-new'); } }, L(t, f)))),
      h('div', { class: 'uf-actions' }, btn(L('Cancel', 'annuler'), () => { policyEdit = null; render(); })));
    const rows = [...SEC.fwRows(), ...fw.flatMap((f, i) => [
      h('button', { class: 'uf-row c4', type: 'button', onclick: () => { policyEdit = 'fwd:' + i; render(); S.emit('uf-fwd-open', { name: f.name }); } }, h('b', {}, f.name), h('span', {}, 'Port Forwarding'), h('span', { class: 'mono' }, `WAN :${f.wanPort} → ${f.ip}:${f.port}`), h('span', { class: 'ok' }, '● On')),
      h('div', { class: 'uf-row c4 ro' }, h('span', {}, `Allow Port Forward (${f.name})`), h('span', {}, 'Firewall'), h('span', { class: 'mono' }, `External → ${f.ip}:${f.port}`), h('span', { class: 'uf-help' }, '🔒 auto'))])];
    return h('div', {},
      h('div', { class: 'uf-bar' }, h('b', {}, L('Policy Table', 'toutes les règles')), btn(L('Create New Policy', 'nouvelle règle'), () => { policyEdit = 'type'; render(); }, 'primary')),
      h('div', { class: 'uf-list' }, h('div', { class: 'uf-row head c4' }, h('span', {}, L('Name', 'nom')), h('span', {}, L('Type', 'type')), h('span', {}, L('Details', 'détail')), h('span', {}, 'Status')),
        rows.length ? rows : h('p', { class: 'uf-empty' }, 'Aucune règle personnalisée.')),
      h('p', { class: 'uf-help' }, '🔒 « Allow Port Forward » : règle de pare-feu créée toute seule avec chaque redirection (lecture seule).'));
  }
  // ---------- Routing : routes statiques ----------
  let routingEdit = null; // null | 'route:new'
  function routingPage() {
    const rt = model.routes || [];
    if (routingEdit === 'route:new') return routeForm();
    return h('div', {},
      h('div', { class: 'uf-bar' }, h('b', {}, L('Static Routes', 'routes statiques')), btn(L('Create Entry', 'ajouter'), () => { routingEdit = 'route:new'; render(); S.emit('uf-route-new'); })),
      h('div', { class: 'uf-list' }, h('div', { class: 'uf-row head' }, h('span', {}, L('Name', 'nom')), h('span', {}, L('Destination Network', 'réseau à joindre')), h('span', {}, L('Next Hop', 'routeur à qui donner')), h('span', {}, '')),
        rt.length ? rt.map((r) => h('div', { class: 'uf-row' }, h('b', {}, r.name), h('span', { class: 'mono' }, r.dest), h('span', { class: 'mono' }, r.nextHop), h('span', {}))) : h('p', { class: 'uf-empty' }, 'Aucune route statique.')),
      h('p', { class: 'uf-help' }, 'BGP et OSPF (routage dynamique entre gros sites) : pas utiles ici.'));
  }
  function fwdForm(f) {
    const name = h('input', { class: 'uf-in', value: f?.name || '' });
    const wanIf = h('select', { class: 'uf-in' }, h('option', {}, 'Primary (WAN1)'));
    const wan = h('input', { class: 'uf-in mono', value: f?.wanPort || '', inputmode: 'numeric' });
    const from = h('select', { class: 'uf-in' }, [['any', 'Any'], ['limited', 'Limited']].map(([v, t]) => h('option', { value: v, selected: (f?.from || 'any') === v }, t)));
    const srcIp = h('input', { class: 'uf-in mono', value: f?.src || '', placeholder: 'ex. 203.0.113.10', inputmode: 'decimal', hidden: (f?.from || 'any') !== 'limited' });
    from.onchange = () => { srcIp.hidden = from.value !== 'limited'; };
    const ip = h('input', { class: 'uf-in mono', value: f?.ip || '', inputmode: 'decimal' });
    const port = h('input', { class: 'uf-in mono', value: f?.port || '', inputmode: 'numeric' });
    const proto = h('select', { class: 'uf-in' }, ['TCP', 'UDP', 'TCP/UDP'].map((p) => h('option', { selected: (f?.proto || 'TCP') === p }, p)));
    const syslog = h('input', { type: 'checkbox', checked: !!f?.syslog });
    const err = h('p', { class: 'uf-err' });
    const lan = model.networks[0];
    function save() {
      const w = +wan.value, p = +port.value, i = ip.value.trim(), lim = from.value === 'limited', src = srcIp.value.trim();
      const problem = !name.value.trim() ? 'Name is required. (Donne un nom.)' : !(w > 0 && w < 65536) || !(p > 0 && p < 65536) ? 'Port must be between 1 and 65535.'
        : lim && !validIp(src) ? 'Source IP is invalid. (« Limited » : donne l’adresse autorisée.)'
          : !validIp(i) || prefix3(i) !== prefix3(lan.gw) ? `Forward IP Address must be in ${subnetOf(lan)}. (L’appareil doit être dans le réseau interne.)` : null;
      if (problem) { err.textContent = problem; S.emit('uf-fwd-save', { ok: false }); return; }
      const entry = { name: name.value.trim(), wanPort: w, ip: i, port: p, proto: proto.value, from: from.value, src: lim ? src : '', syslog: syslog.checked };
      if (f) Object.assign(f, entry); else model.forwards.push(entry);
      policyEdit = null; render();
      S.emit('uf-fwd-save', { ok: true, ...entry });
    }
    return h('div', { class: 'uf-form' },
      h('div', { class: 'uf-bar' }, h('b', {}, f ? `Port Forwarding · ${f.name}` : L('Create New Policy · Port Forwarding', 'nouvelle redirection de port'))),
      field(L('Name', 'nom'), name),
      field(L('WAN Interface', 'quelle connexion Internet'), wanIf),
      field(L('WAN Port', 'porte ouverte côté Internet'), wan, 'Le numéro de porte que l’on tape depuis l’extérieur.'),
      field(L('From', 'qui a le droit de venir'), h('div', { class: 'uf-inline' }, from, srcIp), 'Any : tout Internet. Limited : seulement l’adresse donnée (plus sûr, dès que possible).'),
      field(L('Forward IP Address', 'appareil interne qui reçoit'), ip, 'L’adresse privée de l’appareil dans le bureau.'),
      field(L('Forward Port', 'porte de l’appareil'), port, 'La porte sur laquelle l’appareil écoute vraiment.'),
      field(L('Protocol', 'protocole'), proto),
      h('label', { class: 'uf-field uf-check' }, syslog, ' ', L('Syslog Logging', 'noter chaque connexion dans le journal')),
      err,
      h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), save, 'primary'), btn(L('Cancel', 'annuler'), () => { policyEdit = null; render(); }), f ? btn(L('Delete', 'supprimer'), () => { model.forwards.splice(model.forwards.indexOf(f), 1); policyEdit = null; render(); S.emit('uf-fwd-del', { name: f.name, wanPort: f.wanPort, port: f.port, ip: f.ip }); }, 'danger') : null));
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

  // ---------- Settings › Networks (et l'onglet IP Leases : qui a reçu quelle adresse) ----------
  function networksPage() {
    const leases = settingsPage === 'leases';
    const tabs = h('div', { class: 'uf-tabs' }, [['networks', 'Networks'], ['leases', 'IP Leases']].map(([id, t]) => h('button', { class: (leases ? 'leases' : 'networks') === id ? 'on' : '', type: 'button', onclick: () => { settingsPage = id; render(); if (id === 'leases') S.emit('uf-leases'); } }, t)));
    if (leases) return [tabs, h('div', { class: 'uf-list' },
      h('div', { class: 'uf-row head' }, h('span', {}, L('Name', 'nom')), h('span', {}, L('Network', 'réseau')), h('span', {}, L('IP Address', 'adresse donnée')), h('span', {}, L('Type', 'type'))),
      model.clients.filter((c) => powered(c)).map((cl) => h('div', { class: 'uf-row' }, h('span', {}, h('b', {}, cl.name || cl.mac), cl.mac ? h('small', { class: 'mono uf-mac' }, cl.mac) : null), h('span', {}, cnet(cl)), h('span', { class: 'mono' }, clientIp(cl)), h('span', {}, cl.fixed ? 'Fixed IP' : 'DHCP'))))];
    return [tabs,
      h('div', { class: 'uf-bar' }, h('b', {}, L('Networks', 'réseaux')), btn(L('New Virtual Network', 'nouveau réseau (VLAN)'), () => { settingsPage = 'new-network'; render(); S.emit('uf-new-network'); }, 'primary')),
      h('div', { class: 'uf-list' },
        h('div', { class: 'uf-row head' }, h('span', {}, L('Name', 'nom')), h('span', {}, 'VLAN ID'), h('span', {}, L('Subnet', 'sous-réseau')), h('span', {}, 'DHCP')),
        model.networks.map((n, i) => h('div', { class: 'uf-row' },
          h('span', {}, h('i', { class: 'dot', style: `background:${colorOf(n.name)}` }), n.dhcpStart ? h('button', { class: 'uf-link', type: 'button', onclick: () => { settingsPage = 'edit:' + n.name; render(); S.emit('uf-net-open', { name: n.name }); } }, n.name) : h('b', {}, n.name)),
          h('span', {}, String(n.vlan)), h('span', { class: 'mono' }, subnetOf(n)),
          h('span', { class: 'uf-rowend' }, n.dhcp ? 'Server' : 'None', i ? h('button', { class: 'uf-del', title: 'Delete (supprimer)', onclick: () => delNet(n) }, '🗑') : null)))),
      h('p', { class: 'uf-help' }, 'Réglages globaux : DHCP Guarding (bloque les faux serveurs DHCP) et Spanning Tree (RSTP) sont actifs : on les laisse.'),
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
    const router = h('select', { class: 'uf-in' }, h('option', { value: 'unifi' }, `UniFi Gateway (${model.gatewayName})`), h('option', { value: 'third' }, 'Third-party Gateway'));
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
      const n = { name: name.value.trim(), gw: gw.value.trim(), prefix: +pfx.value, vlan: manual ? parseInt(vlan.value, 10) : nextAutoVlan(), dhcp: router.value === 'unifi' && (!manual || dhcp.value === 'server'), isolate: manual && isolate.checked, router: router.value };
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
      h('div', { class: 'uf-bar' }, h('b', {}, L('New Virtual Network', 'nouveau réseau (VLAN)'))),
      field(L('Network Name', 'nom du réseau'), name),
      field(L('Router', 'qui route ce réseau'), router, 'UniFi Gateway : la passerelle UniFi route et donne les adresses. Third-party Gateway : un autre routeur le fait, le switch ne fait que poser l’étiquette du VLAN.'),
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
    const dnsOn = h('input', { type: 'checkbox', checked: !!cl.dnsName });
    const dnsName = h('input', { class: 'uf-in mono', value: cl.dnsName || '', placeholder: 'ex. imprimante-accueil', disabled: !cl.dnsName });
    dnsOn.onchange = () => { dnsName.disabled = !dnsOn.checked; };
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
      cl.dnsName = dnsOn.checked && dnsName.value.trim() ? dnsName.value.trim().toLowerCase() : null;
      if (cl.fixed) cl.ip = cl.fixed;
      render();
      S.emit('uf-client-save', { mac: cl.mac, ok: true, name: cl.name, fixed: cl.fixed, ip: clientIp(cl), dns: cl.dnsName });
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
        h('label', { class: 'uf-field uf-check' }, dnsOn, ' ', L('Local DNS Record', 'un nom pour le joindre sans retenir son adresse')),
        field(L('Hostname', 'nom'), dnsName, 'Les PC du bureau pourront taper ce nom au lieu de l’adresse IP.'),
        err,
        h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), save, 'primary'))));
  }

  // ---------- État d'un appareil UniFi : Online, Offline, Pending Adoption, Managed by Other, Adopting ----------
  const STATES = { online: ['● Online', 'ok', 'en ligne'], offline: ['● Offline', 'bad', 'hors ligne'], pending: ['Pending Adoption', 'warn', 'en attente : à adopter'], other: ['Managed by Other', 'warn', 'appartient à une autre console'], adopting: ['Adopting…', 'warn', 'adoption en cours'], provisioning: ['Provisioning…', 'warn', 'reçoit sa configuration'] };
  function devState(d) { const [t, c, f] = STATES[d.state || 'online']; return h('span', { class: c }, L(t, d.state && d.state !== 'online' ? f : null)); }
  function adopt(d) {
    d.state = 'adopting'; render(); S.emit('uf-adopt', { id: d.id, name: d.name });
    setTimeout(() => { d.state = 'provisioning'; render(); }, 900);
    setTimeout(() => { d.state = 'online'; if (!d.ip && d.futureIp) d.ip = d.futureIp; render(); S.emit('uf-adopted', { id: d.id, name: d.name }); }, 1900);
  }

  // ---------- Fiche d'un appareil + gestion des ports ----------
  function devicePanel(d) {
    const st = d.state || 'online';
    const head = h('div', { class: 'uf-panel-head' }, h('b', {}, d.name), h('span', {}, d.model));
    if (st === 'pending') return h('div', { class: 'uf-panel' }, head, h('p', {}, devState(d)), h('p', { class: 'uf-help' }, 'Cet appareil est sur le réseau mais pas encore rattaché à cette console.'), h('div', { class: 'uf-actions' }, btn(L('Adopt', 'adopter : le rattacher à cette console'), () => adopt(d), 'primary')));
    if (st === 'other') return h('div', { class: 'uf-panel' }, head, h('p', {}, devState(d)), h('p', { class: 'uf-help' }, 'Il est encore rattaché à une autre console. Sur l’ancienne console : Forget (oublier). Sinon : réinitialisation (bouton reset 10 s), puis il repasse en « Pending Adoption ».'));
    if (st === 'offline') return h('div', { class: 'uf-panel' }, head, h('p', {}, devState(d)), h('p', { class: 'uf-help' }, 'La console ne l’entend plus : câble, courant (PoE), ou appareil éteint.'));
    if (st !== 'online') return h('div', { class: 'uf-panel' }, head, h('p', {}, devState(d)));
    const tabs = d.type === 'switch' ? [['overview', 'Overview'], ['ports', 'Port Manager'], ['settings', 'Settings']] : d.type === 'ap' ? [['overview', 'Overview'], ['radios', 'Radios']] : [['overview', 'Overview']];
    return h('div', { class: 'uf-panel' }, head,
      h('div', { class: 'uf-tabs' }, tabs.map(([id, t]) => h('button', { class: devTab === id ? 'on' : '', onclick: () => { devTab = id; selPorts.clear(); render(); if (id === 'ports') S.emit('uf-ports'); if (id === 'radios') S.emit('uf-radios', { id: d.id }); } }, t))),
      devTab === 'overview'
        ? h('dl', { class: 'uf-dl' }, h('dt', {}, 'IP Address'), h('dd', { class: 'mono' }, d.ip), h('dt', {}, 'Uptime'), h('dd', {}, '12d 4h 17m'), h('dt', {}, 'Version'), h('dd', {}, d.type === 'switch' ? '7.1.26' : '4.1.13'), d.ports ? [h('dt', {}, 'Ports'), h('dd', {}, `${d.ports} × GbE (PoE+)`)] : null,
          d.poeBudget ? [h('dt', {}, L('PoE Budget', 'courant disponible')), h('dd', {}, `${poeUsed()} W / ${d.poeBudget} W`)] : null)
        : devTab === 'radios' ? apRadios(d) : devTab === 'settings' ? switchSettings(d) : portManager(d));
  }
  // PoE : un appareil qui vit du câble (poeW) s'éteint si son port ne donne plus de courant. Un port « Disabled » coupe tout.
  const powered = (cl) => model.ports[cl.port]?.state !== 'disabled' && !cl.cycling && (!cl.poeW || model.ports[cl.port]?.poe !== false);
  const poeUsed = () => model.clients.filter((c) => c.poeW && powered(c)).reduce((s, c) => s + c.poeW, 0);

  // ---------- Réglages du switch (onglet Settings) ----------
  function switchSettings(d) {
    const c = (d.cfg ||= { ip: 'DHCP', net: model.networks[0].name, over: false, jumbo: false, flow: false, dot1x: false, stp: 'RSTP', prio: '32768', loc: '', contact: '' });
    const liste = (o, v) => h('select', { class: 'uf-in' }, o.map((x) => h('option', { value: x, selected: x === v }, x)));
    const box = (on, en, f) => { const i = h('input', { type: 'checkbox', checked: on }); return { i, el: h('label', { class: 'uf-field uf-check' }, i, h('span', {}, L(en, f))) }; };
    const name = h('input', { class: 'uf-in', value: d.name, disabled: true }), ip = liste(['DHCP', 'Static IP'], c.ip), net = liste(model.networks.map((n) => n.name), c.net), stp = liste(['RSTP', 'STP', 'Disabled'], c.stp), prio = liste(['0', '4096', '8192', '16384', '32768', '61440'], c.prio), loc = h('input', { class: 'uf-in', value: c.loc }), contact = h('input', { class: 'uf-in', value: c.contact });
    const over = box(c.over, 'Override Global Switch Settings', 'réglages propres à ce switch'), jumbo = box(c.jumbo, 'Jumbo Frames', 'trames de plus de 1500 octets'), flow = box(c.flow, 'Flow Control', 'contrôle de flux'), dot = box(c.dot1x, '802.1X Control', 'authentification sur les ports');
    const plus = h('div', { class: 'uf-adv', hidden: !c.over }, jumbo.el, flow.el, dot.el, field(L('Spanning Tree Protocol', 'évite les boucles'), stp)); over.i.onchange = () => { plus.hidden = !over.i.checked; };
    const out = h('p', { class: 'uf-help' });
    return h('div', { class: 'uf-form' },
      field(L('Name', 'nom'), name), field(L('IP Settings', 'adresse du switch'), ip), field(L('Network Override', 'VLAN d’administration'), net, 'Attention : une erreur ici peut couper l’accès au switch.'),
      over.el, plus, field(L('Priority', 'priorité Spanning Tree'), prio), h('b', {}, 'SNMP'), field('Location', loc), field('Contact', contact),
      h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), () => { Object.assign(c, { ip: ip.value, net: net.value, over: over.i.checked, jumbo: jumbo.i.checked, flow: flow.i.checked, dot1x: dot.i.checked, stp: stp.value, prio: prio.value, loc: loc.value, contact: contact.value }); out.textContent = 'Enregistré. Ces réglages ne changent rien à la mission.'; }, 'primary')),
      h('div', { class: 'uf-actions wrap' },
        btn(L('Locate', 'faire clignoter'), () => { out.textContent = 'La lumière du switch clignote.'; }),
        btn(L('Restart', 'redémarrer'), () => { out.textContent = 'Sur un vrai switch, tous les ports se coupent pendant quelques minutes. Ici, il ne redémarre pas.'; }),
        btn(L('Remove', 'retirer de la console'), () => { out.textContent = 'Sur un vrai réseau, le switch sortirait de la console. Ici, il reste.'; })), out);
  }

  // ---------- Topology et Insights ----------
  function topologyPage() {
    const gw = model.devices.filter((d) => d.type === 'gateway'), reste = model.devices.filter((d) => d.type !== 'gateway');
    const noeud = (d) => h('button', { class: 'uf-node', type: 'button', onclick: () => { page = 'devices'; selDevice = d.id; devTab = 'overview'; selPorts.clear(); render(); S.emit('uf-page', { page: 'devices' }); S.emit('uf-device', { id: d.id, state: d.state || 'online' }); } }, h('b', {}, d.name), h('small', {}, d.model), devState(d));
    const sw = reste.filter((d) => d.type === 'switch');
    const feuilles = (d) => model.clients.filter((c) => powered(c) && (c.sw === d.name || (!c.sw && d === sw[0]))).map((c) => h('li', {}, h('span', { class: 'uf-node leaf' }, h('span', { html: ICON[c.kind === 'phone' ? 'phone' : 'pc'] }), h('b', {}, c.name || c.mac), h('small', {}, `Port ${c.port}`))));
    return h('ul', { class: 'uf-topo' }, h('li', {}, h('span', { class: 'uf-node leaf' }, '🌐 ', h('b', {}, 'Internet')), h('ul', {}, (gw.length ? gw : [null]).map((g, i) => h('li', {}, g ? noeud(g) : null, i ? null : h('ul', {}, reste.map((d) => h('li', {}, noeud(d), d.type === 'switch' ? h('ul', {}, feuilles(d)) : null))))))));
  }
  function insightsPage() {
    const sw = model.devices.find((d) => d.type === 'switch');
    if (!sw?.ports) return h('p', { class: 'uf-empty' }, 'Aucun port à afficher.');
    return h('div', {}, h('div', { class: 'uf-bar' }, h('b', {}, L('Port Insights', 'état des ports')), h('span', { class: 'uf-help' }, sw.name)),
      h('div', { class: 'uf-scroll' }, h('table', { class: 'uf-tbl' }, h('thead', {}, h('tr', {}, ['Port', 'Status', 'PoE', 'Native VLAN', 'Tagged VLANs'].map((t) => h('th', {}, t)))),
        h('tbody', {}, Array.from({ length: sw.ports }, (_, i) => i + 1).map((p) => { const c = model.ports[p] || {}, cl = model.clients.find((x) => x.port === p), on = cl && powered(cl); return h('tr', {}, [String(p), c.state === 'disabled' ? 'Disabled' : on ? '1 GbE' : '—', c.poe === false ? 'Off' : on && cl.poeW ? `${cl.poeW} W` : '—', c.network || '—', c.tagged || 'Allow All'].map((t) => h('td', {}, t))); })))));
  }

  function portManager(d) {
    const grid = h('div', { class: 'uf-ports' });
    for (let p = 1; p <= d.ports; p++) {
      const cfg = model.ports[p], cl = model.clients.find((x) => x.port === p), on = cl && powered(cl), dis = cfg.state === 'disabled';
      grid.append(h('button', {
        class: 'uf-port' + (selPorts.has(p) ? ' sel' : '') + (on ? ' up' : '') + (dis ? ' dis' : ''), style: `--net:${colorOf(cfg.network)}`, title: cfg.name || '',
        onclick: () => { selPorts.has(p) ? selPorts.delete(p) : selPorts.add(p); render(); S.emit('uf-port-sel', { port: p }); },
      }, h('span', { class: 'pn' }, String(p)), cl ? h('span', { class: 'pi', html: ICON[cl.kind === 'phone' ? 'phone' : 'pc'] }) : h('span', { class: 'pi' }, '—'),
        cfg.poe !== false && on && cl.poeW ? h('span', { class: 'pw' }, '⚡') : null, cfg.tagged === 'Allow All' && cl?.trunk ? h('span', { class: 'pw' }, '⇅') : null));
    }
    const legend = h('div', { class: 'uf-legend' }, h('span', {}, h('i', { class: 'dot', style: 'background:#27b36a' }), 'actif'), h('span', {}, h('i', { class: 'dot', style: 'background:#9aa1ab' }), 'désactivé'), h('span', {}, '⚡ PoE'),
      model.networks.map((n) => h('span', {}, h('i', { class: 'dot sq', style: `background:${colorOf(n.name)}` }), `${n.name} (VLAN ${n.vlan})`)));
    const ports = [...selPorts].sort((a, b) => a - b);
    let form = h('p', { class: 'uf-empty' }, 'Touche un ou plusieurs ports pour les régler.');
    if (ports.length) {
      const first = model.ports[ports[0]];
      const one = ports.length === 1;
      const liste = (opts, val) => h('select', { class: 'uf-in' }, opts.map((o) => (Array.isArray(o) ? o : [o, o])).map(([v, t]) => h('option', { value: v, selected: v === val }, t)));
      const coche = (on, label, f) => { const i = h('input', { type: 'checkbox', checked: !!on }); return { i, el: h('label', { class: 'uf-field uf-check' }, i, h('span', {}, L(label, f))) }; };
      const pname = one ? h('input', { class: 'uf-in', value: first.name || '', placeholder: `Port ${ports[0]}` }) : null;
      const state = liste([['active', 'Active'], ['disabled', 'Disabled'], ['restricted', 'Restricted'], ['proav', 'Pro AV']], first.state || 'active');
      const native = liste(model.networks.map((n) => [n.name, `${n.name} (${n.vlan})`]), first.network);
      const tagged = liste(['Allow All', 'Block All', 'Custom'], first.tagged || 'Allow All');
      const autres = model.networks.filter((n) => n.vlan !== 1);
      const custom = h('div', { class: 'uf-checks', hidden: (first.tagged || 'Allow All') !== 'Custom' }, autres.map((n) => h('label', { class: 'uf-check' }, h('input', { type: 'checkbox', value: n.name, checked: (first.custom || []).includes(n.name) }), ` ${n.name} (${n.vlan})`)));
      tagged.onchange = () => { custom.hidden = tagged.value !== 'Custom'; };
      const poe = liste([['on', 'PoE+ (Auto)'], ['off', 'Off']], first.poe === false ? 'off' : 'on');
      const mcast = coche(first.mcast, 'Multicast Router Port', 'port vers un routeur multicast');
      // Advanced Options : les réglages sont rangés comme dans la vraie console (doc « UniFi Switch Settings »).
      const op = liste(['Switching', 'Mirroring', 'Aggregating'], first.op || 'Switching');
      const speed = liste(['Auto', '1 Gbps FDX', '100 Mbps FDX', '100 Mbps HDX', '10 Mbps FDX', '10 Mbps HDX'], first.speed || 'Auto');
      const profile = liste(['None'], 'None');
      const flow = coche(first.flow, 'Flow Control', 'contrôle de flux');
      const isol = coche(first.isolation, 'Port Isolation', 'isoler ce port des autres ports du switch');
      const storm = coche(first.storm, 'Storm Control', 'limiter les tempêtes de paquets');
      const pps = h('input', { class: 'uf-in narrow', inputmode: 'numeric', value: first.stormPps || '100', 'aria-label': 'Paquets par seconde' });
      const pbox = h('div', { class: 'uf-inline', hidden: !first.storm }, pps, h('span', {}, 'pps')); storm.i.onchange = () => { pbox.hidden = !storm.i.checked; };
      const loop = coche(first.loop, 'Loop Protection', 'couper le port si une boucle est détectée');
      const stp = coche(first.stp !== false, 'Spanning Tree Protocol', 'évite les boucles');
      const egress = coche(first.egress, 'Egress Rate Limit', 'limiter le débit de sortie');
      const kbps = h('input', { class: 'uf-in narrow', inputmode: 'numeric', value: first.egressKbps || '100000', 'aria-label': 'Débit maximum' });
      const ebox = h('div', { class: 'uf-inline', hidden: !first.egress }, kbps, h('span', {}, 'Kbps')); egress.i.onchange = () => { ebox.hidden = !egress.i.checked; };
      const med = coche(first.med !== false, 'LLDP-MED', 'le switch parle aux téléphones');
      const voice = liste([['', 'None'], ...autres.map((n) => [n.name, `${n.name} (${n.vlan})`])], first.voice || '');
      const qos = liste(['Auto', 'Manual'], first.qos || 'Auto');
      const adv = h('details', { class: 'uf-advopt', open: advPort, ontoggle: (e) => { advPort = e.target.open; } }, h('summary', {}, L('Advanced Options', 'options avancées')),
        h('div', { class: 'uf-adv' },
          field(L('Operation', 'rôle du port'), op, 'Switching : normal. Mirroring : copie le trafic d’un autre port. Aggregating : plusieurs ports réunis en un seul lien.'),
          field(L('Link Speed', 'vitesse du lien'), speed, 'Auto : le switch et l’appareil se mettent d’accord tout seuls.'),
          field(L('Ethernet Port Profile', 'profil de port'), profile, 'Un modèle de réglages à réutiliser sur plusieurs ports.'),
          flow.el, isol.el, storm.el, pbox, loop.el, stp.el, egress.el, ebox, med.el,
          field(L('Voice VLAN', 'réseau voix'), voice, 'Le réseau annoncé aux téléphones par LLDP-MED : le téléphone se met tout seul dans ce VLAN (étiqueté), le PC branché derrière reste dans le réseau du port.'),
          field(L('QoS', 'priorité du trafic'), qos)));
      const cl1 = one ? model.clients.find((x) => x.port === ports[0]) : null;
      const out = h('p', { class: 'uf-help mono' }), err = h('p', { class: 'uf-err' });
      const tools = one ? h('div', { class: 'uf-actions' },
        btn(L('Run Cable Test', 'tester le câble'), () => { out.textContent = 'Test en cours…'; setTimeout(() => { out.textContent = cl1 ? `Cable Test : OK · ${12 + (ports[0] * 7) % 30} m · 1 Gbps` : 'Cable Test : Open (aucun câble branché)'; S.emit('uf-cable-test', { port: ports[0], ok: !!cl1 }); }, 700); }),
        btn(L('Power Cycle', 'couper puis rendre le courant'), () => {
          if (!cl1?.poeW || !powered(cl1)) { out.textContent = 'Power Cycle : rien d’alimenté en PoE sur ce port.'; return; }
          cl1.cycling = true; render(); S.emit('uf-power-cycle', { port: ports[0], name: cl1.name });
          setTimeout(() => { cl1.cycling = false; render(); S.emit('uf-power-back', { port: ports[0], name: cl1.name }); }, 1500);
        })) : null;
      form = h('div', { class: 'uf-form uf-portform' },
        h('div', { class: 'uf-bar' }, h('b', {}, one ? `Port ${ports[0]}` : `${ports.length} ports selected (${ports.join(', ')})`), h('button', { class: 'uf-del', type: 'button', title: 'Fermer', onclick: () => { selPorts.clear(); render(); } }, '✕')),
        one ? h('p', { class: 'uf-help' }, cl1 ? `Branché : ${cl1.name}${cl1.poeW ? ` · PoE : ${powered(cl1) ? cl1.poeW + ' W' : '0 W (éteint ⚠️)'}` : ''}` : 'Rien n’est branché sur ce port.') : null,
        one ? field(L('Name', 'nom du port'), pname) : null,
        field(L('State', 'état du port'), state, 'Disabled : le port est coupé, plus rien ne passe.'),
        field(L('Native VLAN / Network', 'réseau du port, sans étiquette'), native, 'Le réseau dans lequel arrive l’appareil branché sur ce port (le PC).'),
        field(L('Tagged VLAN Management', 'VLAN étiquetés'), h('div', {}, tagged, custom), '« Allow All » : le port transporte AUSSI les autres VLAN, avec une étiquette (borne Wi-Fi, autre switch). « Block All » : seulement le réseau du port. « Custom » : seulement ceux cochés.'),
        field('PoE', poe, 'PoE+ (Auto) : le port donne aussi le courant (téléphones, bornes Wi-Fi). Off : pas de courant.'),
        mcast.el, adv, err,
        h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), () => {
          const nombre = (x) => /^\d+$/.test(x.value.trim()) && +x.value > 0;
          if ((storm.i.checked && !nombre(pps)) || (egress.i.checked && !nombre(kbps))) { err.textContent = 'Écris un nombre plus grand que 0.'; return; }
          const cust = [...custom.querySelectorAll('input:checked')].map((x) => x.value);
          for (const p of ports) Object.assign(model.ports[p], { network: native.value, tagged: tagged.value, custom: cust, poe: poe.value === 'on', state: state.value, voice: voice.value, med: med.i.checked, mcast: mcast.i.checked, op: op.value, speed: speed.value, flow: flow.i.checked, isolation: isol.i.checked, storm: storm.i.checked, stormPps: pps.value, loop: loop.i.checked, stp: stp.i.checked, egress: egress.i.checked, egressKbps: kbps.value, qos: qos.value, ...(one ? { name: pname.value.trim() } : {}) });
          selPorts.clear(); render();
          S.emit('uf-ports-applied', { ports, network: native.value, tagged: tagged.value, custom: cust, poe: poe.value === 'on', state: state.value, voice: voice.value, med: med.i.checked });
        }, 'primary'), btn(L('Cancel', 'annuler'), () => { selPorts.clear(); render(); })),
        tools, out);
    }
    return h('div', {}, grid, legend, form);
  }

  render();
  return { el: root, model, rerender: render, clientIp };
}
