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
  let page = start, settingsPage = 'networks', fr = false, selDevice = null, devTab = 'overview', selPorts = new Set();
  const root = h('div', { class: 'uf' });
  const L = (en, frTxt) => [en, frTxt ? h('span', { class: 'tr' }, ` (${frTxt})`) : null];
  const netOf = (name) => model.networks.find((n) => n.name === name) || model.networks[0];
  const colorOf = (name) => NET_COLORS[model.networks.findIndex((n) => n.name === name) % NET_COLORS.length];
  const prefix3 = (ip) => ip.split('.').slice(0, 3).join('.');
  const clientIp = (cl) => `${prefix3(netOf(model.ports[cl.port]?.network).gw)}.${cl.host}`;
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
  function go(id) { page = id; selDevice = null; selPorts.clear(); render(); S.emit('uf-page', { page: id }); }

  const btn = (label, onclick, cls = '') => h('button', { class: 'uf-btn ' + cls, type: 'button', onclick }, label);
  const field = (label, ctrl, help) => h('label', { class: 'uf-field' }, h('span', { class: 'uf-lbl' }, label), ctrl, help ? h('small', { class: 'uf-help' }, help) : null);

  const PAGES = {
    dashboard: () => h('div', { class: 'uf-cards' },
      card('Internet', h('b', { class: 'ok' }, '● Online'), 'Fournisseur d’accès connecté'),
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
      S.emit('uf-clients', { list: model.clients.map((cl) => ({ name: cl.name, kind: cl.kind, network: model.ports[cl.port]?.network, ip: clientIp(cl) })) });
      return h('div', { class: 'uf-list' },
        h('div', { class: 'uf-row head c4' }, h('span', {}, L('Name', 'nom')), h('span', {}, L('Network', 'réseau')), h('span', {}, L('IP Address', 'adresse IP')), h('span', {}, L('Uplink', 'branché sur'))),
        model.clients.map((cl) => {
          const n = model.ports[cl.port]?.network;
          return h('div', { class: 'uf-row c4' }, h('span', { class: 'cl' }, h('span', { html: ICON[cl.kind === 'phone' ? 'phone' : 'pc'] }), h('b', {}, cl.name)),
            h('span', {}, h('i', { class: 'dot', style: `background:${colorOf(n)}` }), n), h('span', { class: 'mono' }, clientIp(cl)), h('span', {}, `Port ${cl.port}`));
        }));
    },

    settings: () => {
      const sub = [['wifi', 'WiFi'], ['networks', 'Networks', 'Réseaux'], ['internet', 'Internet'], ['vpn', 'VPN'], ['security', 'Security', 'Sécurité'], ['routing', 'Routing', 'Routage'], ['profiles', 'Profiles', 'Profils'], ['system', 'System', 'Système']];
      return h('div', { class: 'uf-settings' },
        h('div', { class: 'uf-sub' }, sub.map(([id, en, f]) => h('button', { class: settingsPage === id ? 'on' : '', onclick: () => { settingsPage = id; render(); } }, L(en, f)))),
        h('div', { class: 'uf-subpage' }, settingsPage === 'networks' ? networksPage() : settingsPage === 'new-network' ? newNetworkForm() : h('p', { class: 'uf-empty' }, 'Cette rubrique n’est pas utile pour cette mission.')));
    },
  };

  function card(title, value, sub) { return h('div', { class: 'uf-card' }, h('span', { class: 'uf-lbl' }, title), value, h('small', {}, sub)); }

  // ---------- Settings › Networks ----------
  function networksPage() {
    return [
      h('div', { class: 'uf-bar' }, h('b', {}, L('Networks', 'réseaux')), btn(L('Create New', 'créer'), () => { settingsPage = 'new-network'; render(); S.emit('uf-new-network'); }, 'primary')),
      h('div', { class: 'uf-list' },
        h('div', { class: 'uf-row head' }, h('span', {}, L('Name', 'nom')), h('span', {}, 'VLAN ID'), h('span', {}, L('Subnet', 'sous-réseau')), h('span', {}, 'DHCP')),
        model.networks.map((n, i) => h('div', { class: 'uf-row' },
          h('span', {}, h('i', { class: 'dot', style: `background:${colorOf(n.name)}` }), h('b', {}, n.name)),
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
    const adv = h('div', { class: 'uf-adv', hidden: true },
      field(L('VLAN ID', 'numéro du VLAN'), vlan, 'Entre 2 et 4009.'),
      field(L('DHCP Mode', 'mode DHCP'), dhcp));
    const seg = h('div', { class: 'uf-seg' });
    const drawSeg = () => seg.replaceChildren(
      h('button', { type: 'button', class: manual ? '' : 'on', onclick: () => { manual = false; adv.hidden = true; drawSeg(); } }, 'Auto'),
      h('button', { type: 'button', class: manual ? 'on' : '', onclick: () => { manual = true; adv.hidden = false; drawSeg(); S.emit('uf-advanced'); } }, 'Manual'));
    drawSeg();
    const err = h('p', { class: 'uf-err' });
    function add() {
      const n = { name: name.value.trim(), gw: gw.value.trim(), prefix: +pfx.value, vlan: manual ? parseInt(vlan.value, 10) : nextAutoVlan(), dhcp: !manual || dhcp.value === 'server' };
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
  const nextAutoVlan = () => Math.max(1, ...model.networks.map((n) => n.vlan)) + 1;

  // ---------- Fiche d'un appareil + gestion des ports ----------
  function devicePanel(d) {
    const tabs = d.type === 'switch' ? [['overview', 'Overview'], ['ports', 'Port Manager']] : [['overview', 'Overview']];
    return h('div', { class: 'uf-panel' },
      h('div', { class: 'uf-panel-head' }, h('b', {}, d.name), h('span', {}, d.model)),
      h('div', { class: 'uf-tabs' }, tabs.map(([id, t]) => h('button', { class: devTab === id ? 'on' : '', onclick: () => { devTab = id; selPorts.clear(); render(); if (id === 'ports') S.emit('uf-ports'); } }, t))),
      devTab === 'overview'
        ? h('dl', { class: 'uf-dl' }, h('dt', {}, 'IP Address'), h('dd', { class: 'mono' }, d.ip), h('dt', {}, 'Uptime'), h('dd', {}, '12d 4h 17m'), h('dt', {}, 'Version'), h('dd', {}, d.type === 'switch' ? '7.1.26' : '4.1.13'), d.ports ? [h('dt', {}, 'Ports'), h('dd', {}, `${d.ports} × GbE (PoE+)`)] : null)
        : portManager(d));
  }

  function portManager(d) {
    const grid = h('div', { class: 'uf-ports' });
    for (let p = 1; p <= d.ports; p++) {
      const cfg = model.ports[p], cl = model.clients.find((x) => x.port === p);
      grid.append(h('button', {
        class: 'uf-port' + (selPorts.has(p) ? ' sel' : '') + (cl ? ' up' : ''), style: `--net:${colorOf(cfg.network)}`,
        onclick: () => { selPorts.has(p) ? selPorts.delete(p) : selPorts.add(p); render(); },
      }, h('span', { class: 'pn' }, String(p)), cl ? h('span', { class: 'pi', html: ICON[cl.kind === 'phone' ? 'phone' : 'pc'] }) : h('span', { class: 'pi' }, '—')));
    }
    const legend = h('div', { class: 'uf-legend' }, model.networks.map((n) => h('span', {}, h('i', { class: 'dot', style: `background:${colorOf(n.name)}` }), `${n.name} (VLAN ${n.vlan})`)));
    const ports = [...selPorts].sort((a, b) => a - b);
    let form = h('p', { class: 'uf-empty' }, 'Touche un ou plusieurs ports pour les régler.');
    if (ports.length) {
      const first = model.ports[ports[0]];
      const native = h('select', { class: 'uf-in' }, model.networks.map((n) => h('option', { value: n.name, selected: n.name === first.network }, `${n.name} (${n.vlan})`)));
      const tagged = h('select', { class: 'uf-in' }, ['Allow All', 'Block All', 'Custom'].map((t) => h('option', {}, t)));
      form = h('div', { class: 'uf-form' },
        h('div', { class: 'uf-bar' }, h('b', {}, ports.length === 1 ? `Port ${ports[0]}` : `${ports.length} ports selected (${ports.join(', ')})`)),
        field(L('Primary Network (Native VLAN)', 'réseau principal du port'), native, 'Le réseau dans lequel arrive l’appareil branché sur ce port.'),
        field(L('Tagged VLAN Management', 'VLAN étiquetés'), tagged, 'Pour les cas avancés. On n’y touche pas ici.'),
        field('PoE', h('span', { class: 'uf-toggle on' }, 'PoE+'), 'Le port donne aussi le courant (les téléphones n’ont pas besoin de prise).'),
        h('div', { class: 'uf-actions' }, btn(L('Apply Changes', 'appliquer'), () => {
          for (const p of ports) model.ports[p].network = native.value;
          selPorts.clear(); render();
          S.emit('uf-ports-applied', { ports, network: native.value });
        }, 'primary')));
    }
    return h('div', {}, grid, legend, form);
  }

  render();
  return { el: root, model, rerender: render, clientIp };
}
