// L'île Imprimantes : le panneau de l'imprimante, sa page web (EWS), le serveur d'impression
// (console « Gestion de l'impression », file d'attente, Services) et « Périphériques et imprimantes » sur le PC.
import { h } from '../ui.js';
import { winFrame, btn, msgBox, validIp } from './win.js';
import { shell } from './shell.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const input = (value = '', o = {}) => h('input', { class: 'win-in', value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...o });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const PI = {
  printer: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="4" y="1" width="8" height="5" fill="#fff" stroke="#7d8790"/><rect x="1" y="5" width="14" height="7" rx="1" fill="#5b6770"/><rect x="4" y="10" width="8" height="5" fill="#fff" stroke="#7d8790"/><circle cx="12.5" cy="7.5" r="1" fill="#3ddc72"/></svg>',
  pm: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="9" height="12" rx="1" fill="#5b6770"/><rect x="2.5" y="4" width="6" height="1.6" fill="#cfd6dc"/><rect x="2.5" y="7" width="6" height="1.6" fill="#cfd6dc"/><rect x="8" y="8" width="7" height="5" rx="1" fill="#2d7dd2"/><rect x="9.5" y="6.5" width="4" height="2" fill="#fff" stroke="#2d7dd2" stroke-width=".6"/></svg>',
  svc: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5" fill="none" stroke="#5b6770" stroke-width="2.4" stroke-dasharray="2.4 1.6"/><circle cx="8" cy="8" r="2.2" fill="#5b6770"/></svg>',
  folder: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V14H1z" fill="#f2c94c"/><path d="M1 6h14v8H1z" fill="#f7d774"/></svg>',
  server: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="3" y="1" width="10" height="14" rx="1" fill="#5b6770"/><rect x="5" y="3" width="6" height="1.6" fill="#cfd6dc"/><rect x="5" y="6" width="6" height="1.6" fill="#cfd6dc"/><circle cx="8" cy="12" r="1.2" fill="#3ddc72"/></svg>',
  doc: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 1h7l3 3v11H3z" fill="#fff" stroke="#7d8790"/><path d="M5 7h6M5 9h6M5 11h4" stroke="#9aa5ae"/></svg>',
};
const BIG_PRINTER = '<svg width="44" height="44" viewBox="0 0 44 44"><rect x="11" y="3" width="22" height="12" fill="#fff" stroke="#7d8790"/><rect x="3" y="14" width="38" height="18" rx="3" fill="#5b6770"/><rect x="11" y="27" width="22" height="13" fill="#fff" stroke="#7d8790"/><path d="M15 32h14M15 35h10" stroke="#9aa5ae"/><circle cx="35" cy="19" r="1.8" fill="#3ddc72"/></svg>';

// ===================================================================================
// 1. Le panneau de commande de l'imprimante (écran + flèches), et l'étiquette collée dessus.
//    printer = { brand, model, serial, ip, mask, gw, dns, mode: 'dhcp'|'manual', host, pages }
//    Évènements : pp-see { key } quand une info s'affiche (ip, mask, gw, mode, model, serial)
// ===================================================================================
export function printerPanel({ S, printer }) {
  const MENU = [
    { label: 'Infos réseau', lines: () => [['ip', `Adresse IP : ${printer.ip}`], ['mask', `Masque : ${printer.mask}`], ['gw', `Passerelle : ${printer.gw}`], ['mode', `Méthode : ${printer.mode === 'dhcp' ? 'DHCP (auto)' : 'Manuelle'}`], ['host', `Nom d’hôte : ${printer.host}`]] },
    { label: 'Infos imprimante', lines: () => [['model', `Modèle : ${printer.model}`], ['serial', `N° de série : ${printer.serial}`], ['pages', `Pages imprimées : ${printer.pages}`]] },
    { label: 'Toner', lines: () => [['toner', 'Noir : ███████░░ 75 %']] },
  ];
  let level = 'home', idx = 0, scroll = 0;
  const lcd = h('div', { class: 'pp-lcd' });
  function draw() {
    if (level === 'home') {
      put(lcd, h('div', { class: 'pp-l1' }, `${printer.brand} · Prêt`), h('div', { class: 'pp-l2' }, '▸ Appuie sur ☰ Menu'));
    } else if (level === 'menu') {
      put(lcd, h('div', { class: 'pp-l1' }, '☰ Menu'), MENU.map((m, i) => h('div', { class: 'pp-it' + (i === idx ? ' on' : '') }, (i === idx ? '▸ ' : '  ') + m.label)));
    } else {
      const lines = MENU[idx].lines();
      const shown = lines.slice(scroll, scroll + 3);
      put(lcd, h('div', { class: 'pp-l1' }, MENU[idx].label + (lines.length > 3 ? `  ${scroll + 1}/${lines.length - 2}` : '')), shown.map(([, t]) => h('div', { class: 'pp-it' }, t)));
      for (const [key] of shown) S.emit('pp-see', { key });
    }
  }
  const key = (lbl, cls, fn) => h('button', { class: 'pp-key ' + cls, type: 'button', onclick: () => { fn(); draw(); } }, lbl);
  const keys = h('div', { class: 'pp-keys' },
    key('☰ Menu', 'menu', () => { level = 'menu'; idx = 0; }),
    key('▲', 'up', () => { if (level === 'menu') idx = (idx + MENU.length - 1) % MENU.length; else if (level === 'info') scroll = Math.max(0, scroll - 1); }),
    key('▼', 'down', () => { if (level === 'menu') idx = (idx + 1) % MENU.length; else if (level === 'info') scroll = Math.min(Math.max(0, MENU[idx].lines().length - 3), scroll + 1); }),
    key('OK', 'ok', () => { if (level === 'menu') { level = 'info'; scroll = 0; S.emit('pp-open', { menu: MENU[idx].label }); } else if (level === 'home') { level = 'menu'; idx = 0; } }),
    key('↩ Retour', 'back', () => { level = level === 'info' ? 'menu' : 'home'; }));
  draw();
  const el = h('div', { class: 'pp' },
    h('div', { class: 'pp-body' },
      h('div', { class: 'pp-top' }, h('span', { class: 'pp-brand' }, printer.brand), h('span', { class: 'pp-model' }, printer.model)),
      h('div', { class: 'pp-front' }, lcd, keys),
      h('div', { class: 'pp-tray' }, h('span', {}, 'Bac 1 · A4'))),
    h('div', { class: 'pp-sticker' }, h('b', {}, '🏷️ Étiquette collée à l’arrière'), h('div', {}, 'Mot de passe administrateur par défaut :'), h('div', {}, 'le numéro de série (S/N) de l’imprimante.')),
    h('p', { class: 'pp-tip' }, 'C’est le vrai panneau de l’imprimante : touche les boutons. ☰ Menu, puis ▲ ▼ pour choisir, OK pour ouvrir, ↩ pour revenir.'));
  return { el, refresh: draw };
}

// ===================================================================================
// 2. La page web de l'imprimante (EWS), à ouvrir dans Edge.
//    validate(cfg) → texte d'erreur (rien n'est appliqué) ou null. Évènements : ews-login { ok }, ews-tab { tab },
//    ews-apply { cfg, ok }, ews-lost (l'adresse a changé : la page ne répond plus)
// ===================================================================================
export function ews({ S, printer, validate = () => null }) {
  const el = h('div', { class: 'ews' });
  let tab = 'home', logged = false, lost = false;
  const head = () => h('div', { class: 'ews-head' }, h('span', { class: 'ews-logo' }, printer.brand), h('span', {}, h('b', {}, printer.model), h('br'), h('small', {}, `${printer.host} · ${printer.ip}`)));
  const nav = () => h('div', { class: 'ews-nav' }, [['home', 'Accueil'], ['net', 'Réseau'], ['sys', 'Système']].map(([k, t]) => h('button', { class: k === tab ? 'on' : '', type: 'button', onclick: () => { tab = k; S.emit('ews-tab', { tab: k }); draw(); } }, t)),
    h('span', { class: 'grow' }), logged ? h('button', { type: 'button', onclick: () => { logged = false; draw(); } }, 'Déconnexion') : h('span', { class: 'ews-anon' }, '🔒 Non connecté'));
  function login() {
    const pw = input('', { type: 'password', 'aria-label': 'Mot de passe' });
    const msg = h('p', { class: 'ews-err' });
    return h('form', { class: 'ews-login', onsubmit: (e) => {
      e.preventDefault();
      const ok = pw.value.trim().toUpperCase() === printer.serial.toUpperCase();
      S.emit('ews-login', { ok });
      if (ok) { logged = true; draw(); } else { msg.textContent = 'Mot de passe incorrect.'; pw.value = ''; }
    } }, h('h3', {}, 'Connexion administrateur'), h('p', {}, 'Ces réglages sont protégés. Entrez le mot de passe de l’administrateur.'),
    h('label', { class: 'ad-f' }, h('span', {}, 'Mot de passe :'), pw), msg, h('button', { class: 'ews-btn', type: 'submit' }, 'Connexion'));
  }
  function netPage() {
    if (!logged) return login();
    let mode = printer.mode;
    const f = { ip: input(printer.ip), mask: input(printer.mask), gw: input(printer.gw), dns: input(printer.dns || '') };
    const msg = h('p', { class: 'ews-err' });
    const fields = h('div', { class: 'ews-fields' });
    const radio = (m, label) => h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'ews-mode', checked: mode === m, onchange: () => { mode = m; if (m === 'manual' && printer.mode === 'dhcp') Object.values(f).forEach((x) => { x.value = ''; }); drawFields(); } }), ' ' + label);
    function drawFields() {
      Object.values(f).forEach((x) => { x.disabled = mode === 'dhcp'; });
      put(fields, [['Adresse IP', f.ip], ['Masque de sous-réseau', f.mask], ['Passerelle par défaut', f.gw], ['Serveur DNS', f.dns]].map(([t, x]) => h('label', { class: 'ad-f' }, h('span', {}, t + ' :'), x)));
    }
    drawFields();
    async function apply() {
      const cfg = { mode, ip: f.ip.value.trim(), mask: f.mask.value.trim(), gw: f.gw.value.trim(), dns: f.dns.value.trim() };
      if (mode === 'manual') {
        const bad = [['Adresse IP', cfg.ip], ['Masque', cfg.mask], ['Passerelle', cfg.gw]].find(([, x]) => !validIp(x));
        if (bad) { msg.textContent = `« ${bad[0]} » : ce n’est pas une adresse valide (4 nombres de 0 à 255, séparés par des points).`; S.emit('ews-apply', { cfg, ok: false }); return; }
      }
      const err = validate(cfg);
      S.emit('ews-apply', { cfg, ok: !err, err });
      if (err) { msg.textContent = 'Les réglages n’ont pas été appliqués.'; return; }
      const old = printer.ip;
      Object.assign(printer, mode === 'manual' ? cfg : { mode });
      msg.textContent = '';
      put(el, head(), h('div', { class: 'ews-wait' }, '⏳ Application des réglages… L’imprimante redémarre sa carte réseau.'));
      await wait(1200);
      if (printer.ip !== old) { lost = true; S.emit('ews-lost', { old, ip: printer.ip }); }
      draw();
    }
    return h('div', { class: 'ews-sec' }, h('h3', {}, 'Réseau › TCP/IP › Configuration IPv4'),
      h('div', { class: 'ews-radios' }, radio('dhcp', 'Automatique (DHCP)'), radio('manual', 'Manuelle (adresse fixe)')), fields, msg,
      h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: apply }, 'Appliquer'), h('button', { class: 'ews-btn sec', type: 'button', onclick: () => draw() }, 'Annuler')));
  }
  function draw() {
    if (lost) return put(el, h('div', { class: 'edge-err' }, h('div', { class: 'edge-err-ico' }, '😕'), h('h3', {}, 'Hmmm… impossible d’atteindre cette page'), h('p', {}, 'La page ne répond plus. (L’imprimante a changé d’adresse : il faut ouvrir la nouvelle.)')));
    const body = tab === 'home'
      ? h('div', { class: 'ews-sec' }, h('h3', {}, 'État du périphérique'), h('p', { class: 'ews-ok' }, '● Prêt'),
        h('div', { class: 'ews-kv' }, h('span', {}, 'Modèle'), h('span', {}, printer.model), h('span', {}, 'Nom d’hôte'), h('span', {}, printer.host), h('span', {}, 'Adresse IP'), h('span', {}, printer.ip), h('span', {}, 'Méthode'), h('span', {}, printer.mode === 'dhcp' ? 'DHCP' : 'Manuelle')),
        h('p', {}, 'Toner noir : 75 %'))
      : tab === 'net' ? netPage()
        : h('div', { class: 'ews-sec' }, logged ? [h('h3', {}, 'Système'), h('p', {}, 'Rien à régler ici pour cette mission.')] : login());
    put(el, head(), nav(), body);
  }
  draw();
  return { el, isLost: () => lost, reopen() { lost = false; logged = false; tab = 'home'; draw(); } };
}

// ===================================================================================
// 3. Le serveur d'impression : console « Gestion de l'impression » + Services, sur le bureau du serveur.
//    model = { server, printers: [{ name, share, shared, driver, port, location, queue: [{ doc, owner, pages, stuck }] }],
//              drivers: [...], spooler: { name, state }, services: [...], reach(ip) → { model } | null }
//    Évènements : pm-select { node }, pm-spooler-down, pm-wizard { page }, pm-ip-bad { ip }, pm-printer-added { printer },
//    pm-test { printer }, pm-share-saved { printer }, pm-renamed, pm-deleted, pm-queue { printer },
//    q-cancel { doc, all }, q-printed { doc }, q-empty { printer }, svc-action { svc, action }
// ===================================================================================
const DRIVER_CATALOG = {
  Brother: ['Brother HL-L5100DN series', 'Brother MFC-L8900CDW series', 'Brother MFC-L2750DW series'],
  HP: ['HP LaserJet Pro M404-M405 PCL 6', 'HP Color LaserJet Pro M479 PCL 6', 'HP OfficeJet Pro 9020 series'],
  Kyocera: ['Kyocera ECOSYS M2540dn KX', 'Kyocera ECOSYS P3145dn KX', 'Kyocera TASKalfa 2553ci KX'],
  Microsoft: ['Microsoft Print To PDF', 'Generic / Text Only'],
};
export const ALL_DRIVERS = Object.values(DRIVER_CATALOG).flat();

export function printServer({ S, model, desk: deskOpts = {} }) {
  let desk = null;
  const spoolerOn = () => model.spooler.state === 'En cours d’exécution';
  // ---------- Gestion de l'impression ----------
  const srvKey = 'srv';
  const K = {
    root: { label: 'Gestion de l’impression', icon: PI.pm, kids: ['filters', 'servers', 'deployed'] },
    filters: { label: 'Filtres personnalisés', icon: PI.folder, kids: [] },
    servers: { label: 'Serveurs d’impression', icon: PI.folder, kids: [srvKey] },
    [srvKey]: { label: `${model.server} (local)`, icon: PI.server, kids: ['drivers', 'forms', 'ports', 'printers'] },
    drivers: { label: 'Pilotes', icon: PI.folder, kids: [] },
    forms: { label: 'Formulaires', icon: PI.folder, kids: [] },
    ports: { label: 'Ports', icon: PI.folder, kids: [] },
    printers: { label: 'Imprimantes', icon: PI.printer, kids: [] },
    deployed: { label: 'Imprimantes déployées', icon: PI.folder, kids: [] },
  };
  const expanded = new Set(['root', 'servers', srvKey]);
  let cur = 'printers', sel = null;
  const ctx = h('div', { class: 'ctxmenu', hidden: true });
  const tree = h('div', { class: 'ad-tree' });
  const list = h('div', { class: 'ad-list' });
  const panes = h('div', { class: 'ad-panes', onclick: (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.sel')) ctx.hidden = true; } }, tree, list, ctx);
  const status = h('div', { class: 'ad-status' });
  function place(anchor) {
    const pr = panes.getBoundingClientRect(), ar = anchor ? anchor.getBoundingClientRect() : { left: pr.left + 10, bottom: pr.top + 4 };
    ctx.style.left = `${Math.max(0, Math.min(ar.left - pr.left + 20, pr.width - 214))}px`;
    ctx.style.top = `${Math.max(0, Math.min(ar.bottom - pr.top - 2, pr.height - ctx.offsetHeight - 2))}px`;
  }
  function showMenu(items, anchor) {
    put(ctx, items.map((it) => (it === '-' ? h('hr') : h('button', { class: it.bold ? 'bold' : '', onclick: (e) => { e.stopPropagation(); ctx.hidden = true; (it.run || (() => S.coach(`« ${it.label.replace('…', '')} » ne sert pas pour cette mission.`)))(); } }, it.label))));
    ctx.hidden = false; place(anchor);
  }
  function drawTree() {
    const row = (key, depth) => {
      const n = K[key], isOpen = expanded.has(key);
      return [h('div', { class: 'ad-node' + (key === cur ? ' sel' : ''), style: `padding-left:${2 + depth * 9}px` },
        h('span', { class: 'tw', onclick: (e) => { e.stopPropagation(); if (!n.kids.length) return; isOpen ? expanded.delete(key) : expanded.add(key); drawTree(); } }, n.kids.length ? (isOpen ? '⌄' : '›') : ''),
        h('span', { class: 'ad-lbl', onclick: () => pickNode(key) }, h('span', { html: n.icon }), h('span', {}, n.label))),
      isOpen ? n.kids.map((k) => row(k, depth + 1)) : null];
    };
    put(tree, row('root', 0));
  }
  function pickNode(key) {
    const again = cur === key;
    cur = key; sel = null; drawTree(); drawList();
    S.emit('pm-select', { node: key });
    if (!spoolerOn() && ['printers', srvKey, 'drivers', 'ports'].includes(key)) S.emit('pm-spooler-down', { where: key });
    if (again && key === 'root' && model.migrate) showMenu([{ label: 'Migrer des imprimantes…', run: () => migrateWizard(), bold: true }, { label: 'Ajouter/supprimer des serveurs…' }, '-', { label: 'Aide' }], tree.querySelector('.ad-node.sel .ad-lbl'));
    if (again && key === 'printers') showMenu([{ label: 'Ajouter une imprimante…', run: () => addWizard(), bold: true }, { label: 'Afficher les vues étendues' }, '-', { label: 'Actualiser', run: () => drawList() }, { label: 'Exporter la liste…' }, '-', { label: 'Aide' }], tree.querySelector('.ad-node.sel .ad-lbl'));
  }
  const down = () => h('div', { class: 'ad-empty pm-down' }, '⛔ Le service Spouleur d’impression n’est pas en cours d’exécution. Impossible d’afficher les imprimantes de ce serveur.');
  function drawList() {
    if (!spoolerOn() && ['printers', srvKey, 'drivers', 'ports'].includes(cur)) { put(list, down()); status.textContent = ''; return; }
    if (cur === 'printers') {
      put(list, h('div', { class: 'ad-row head pm4' }, h('span', {}, 'Nom de l’imprimante'), h('span', {}, 'État de la file'), h('span', {}, 'Tâches'), h('span', {}, 'Pilote')),
        model.printers.map((p) => h('div', { class: 'ad-row pm4' + (sel === p ? ' sel' : ''), onclick: () => { const again = sel === p; sel = p; drawList(); if (again) printerMenu(p, list.querySelector('.ad-row.sel')); }, ondblclick: () => openQueue(p) },
          h('span', { class: 'ad-name' }, h('span', { html: PI.printer }), p.name), h('span', { class: p.queue.some((d) => d.stuck) ? 'pm-err' : '' }, p.queue.some((d) => d.stuck) ? 'Erreur' : 'Prêt'), h('span', {}, String(p.queue.length)), h('span', {}, p.driver))),
        model.printers.length ? null : h('div', { class: 'ad-empty' }, 'Aucune imprimante. Touche encore « Imprimantes » (à gauche) pour ouvrir son menu.'));
      status.textContent = `${model.printers.length} imprimante(s)`;
    } else if (cur === 'drivers') {
      put(list, h('div', { class: 'ad-row head c1' }, h('span', {}, 'Nom du pilote')), model.drivers.map((d) => h('div', { class: 'ad-row c1' }, h('span', {}, d))));
    } else if (cur === 'ports') {
      put(list, h('div', { class: 'ad-row head c1' }, h('span', {}, 'Nom du port')), [...new Set(['LPT1:', 'COM1:', 'PORTPROMPT:', ...(model.ports || []), ...model.printers.flatMap((p) => p.ports || [p.port])])].map((d) => h('div', { class: 'ad-row c1' }, h('span', {}, d))));
    } else {
      const n = K[cur];
      put(list, h('div', { class: 'ad-row head c1' }, h('span', {}, 'Nom')), n.kids.map((k) => h('div', { class: 'ad-row c1', ondblclick: () => { expanded.add(cur); pickNode(k); } }, h('span', { class: 'ad-name' }, h('span', { html: K[k].icon }), K[k].label))),
        n.kids.length ? null : h('div', { class: 'ad-empty' }, 'Aucun élément à afficher dans cet affichage.'));
    }
  }
  function printerMenu(p, anchor) {
    showMenu([
      { label: 'Ouvrir la file d’attente…', run: () => openQueue(p), bold: true }, { label: 'Suspendre l’impression' }, '-',
      { label: 'Définir les valeurs par défaut…' }, { label: 'Gérer le partage…', run: () => shareDialog(p) }, { label: 'Imprimer une page de test', run: () => testPage(p) },
      { label: 'Activer la liste dans l’annuaire' }, { label: 'Déployer avec une stratégie de groupe…', run: () => S.coach('C’est une autre façon de déployer. Dans cette île, on déploie avec la console « Gestion de stratégie de groupe ».') }, '-',
      { label: 'Supprimer', run: async () => { if (await msgBox(desk, { title: 'Gestion de l’impression', icon: 'ask', text: `Voulez-vous vraiment supprimer l’imprimante ${p.name} ?`, buttons: ['Oui', 'Non'] }) === 'Oui') { model.printers = model.printers.filter((x) => x !== p); sel = null; drawList(); S.emit('pm-deleted', { printer: p }); } } },
      { label: 'Renommer', run: () => renameDialog(p) }, '-', { label: 'Propriétés…', run: () => shareDialog(p, 'Général') },
    ], anchor);
  }
  function testPage(p) {
    p.queue.push({ doc: 'Page de test', owner: 'Administrateur', pages: 1, test: true });
    drawList(); S.emit('pm-test', { printer: p }); process(p);
  }
  // Propriétés d'une file : Général, Partage, Ports (pool), Avancé (priorité, horaires), Sécurité (droits).
  function shareDialog(p, first = 'Partage') {
    p.priority ||= 1; p.hours ||= { always: true, from: '20:00', to: '06:00' }; p.perms ||= [{ who: 'Tout le monde', print: true, docs: false, manage: false }, { who: 'CREATEUR PROPRIETAIRE', print: false, docs: true, manage: false }, { who: 'Administrateurs', print: true, docs: true, manage: true }];
    p.ports ||= [p.port];
    const d = { shared: p.shared, share: p.share || p.name, pool: !!p.pool, ports: [...p.ports], priority: p.priority, hours: { ...p.hours }, perms: p.perms.map((x) => ({ ...x })) };
    let tab = first, who = d.perms[0]?.who;
    const body = h('div', { class: 'pl-pane' });
    const bar = h('div', { class: 'tabs wrap pl-tabs' });
    const allPorts = () => [...new Set(['LPT1:', 'COM1:', ...(model.ports || []), ...model.printers.flatMap((x) => x.ports || [x.port])])];
    const cb = (checked, on, label, o = {}) => h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', checked, onchange: (e) => on(e.target.checked), ...o }), ' ' + label);
    const T = {
      'Général': () => [h('label', { class: 'ad-f' }, h('span', {}, 'Nom :'), h('b', {}, p.name)), h('div', { class: 'ad-summary' }, `Pilote : ${p.driver}`, h('br'), `Emplacement : ${p.location || ''}`)],
      'Partage': () => { const nm = input(d.share, { oninput: (e) => { d.share = e.target.value; } }); return [h('p', { class: 'small' }, 'Si vous partagez cette imprimante, les utilisateurs du réseau peuvent l’installer depuis \\\\' + model.server + '.'), cb(d.shared, (x) => { d.shared = x; }, 'Partager cette imprimante'), h('label', { class: 'ad-f' }, h('span', {}, 'Nom du partage :'), nm)]; },
      'Ports': () => [h('p', { class: 'small' }, 'Imprimer sur le(s) port(s) suivant(s). Les documents seront imprimés sur le premier port libre coché.'),
        h('div', { class: 'ad-list pl-ports' }, allPorts().map((n) => h('label', { class: 'ad-row c1' }, h('span', {}, h('input', { type: d.pool ? 'checkbox' : 'radio', name: 'pm-port', checked: d.ports.includes(n), onchange: (e) => { if (d.pool) d.ports = e.target.checked ? [...d.ports, n] : d.ports.filter((x) => x !== n); else d.ports = [n]; } }), ' ', n)))),
        cb(d.pool, (x) => { d.pool = x; if (!x) d.ports = d.ports.slice(0, 1); draw(); }, 'Activer le pool d’imprimantes')],
      'Avancé': () => { const pr = input(String(d.priority), { inputmode: 'numeric', 'aria-label': 'Priorité', oninput: (e) => { d.priority = +e.target.value || 0; } });
        const fr = input(d.hours.from, { 'aria-label': 'De', oninput: (e) => { d.hours.from = e.target.value.trim(); } }), to = input(d.hours.to, { 'aria-label': 'À', oninput: (e) => { d.hours.to = e.target.value.trim(); } });
        const r = (always, label) => h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'pm-hours', checked: d.hours.always === always, onchange: () => { d.hours.always = always; draw(); } }), ' ' + label);
        return [r(true, 'Toujours disponible'), r(false, 'Disponible de'), d.hours.always ? null : h('div', { class: 'pl-cols' }, h('label', { class: 'ad-f' }, h('span', {}, 'De :'), fr), h('label', { class: 'ad-f' }, h('span', {}, 'À :'), to)),
          h('label', { class: 'ad-f' }, h('span', {}, 'Priorité (1 à 99) :'), pr), h('p', { class: 'small' }, 'Pilote : ' + p.driver)]; },
      'Sécurité': () => { const cur = d.perms.find((x) => x.who === who); const add = input('', { 'aria-label': 'Groupe ou utilisateur à ajouter', placeholder: 'ex. GG_Compta' });
        return [h('div', { class: 'ad-list' }, h('div', { class: 'ad-row head c1' }, h('span', {}, 'Noms de groupes ou d’utilisateurs')), d.perms.map((x) => h('div', { class: 'ad-row c1' + (x.who === who ? ' sel' : ''), onclick: () => { who = x.who; draw(); } }, h('span', {}, x.who)))),
          h('div', { class: 'brow' }, add, btn('Ajouter…', () => { const n = add.value.trim(); if (!n) return S.coach('Tape d’abord le nom du groupe.'); if (!/^(GG_|DL_|Tout le monde|Administrateurs|Utilisateurs)/i.test(n)) return msgBox(desk, { title: 'Sélectionnez des utilisateurs ou des groupes', icon: 'err', text: `Objet introuvable : « ${n} ». Vérifiez le nom.` }); if (!d.perms.some((x) => x.who.toLowerCase() === n.toLowerCase())) d.perms.push({ who: n, print: true, docs: false, manage: false }); who = d.perms.find((x) => x.who.toLowerCase() === n.toLowerCase()).who; draw(); }),
            btn('Supprimer', () => { if (!cur) return; d.perms = d.perms.filter((x) => x !== cur); who = d.perms[0]?.who; draw(); })),
          cur ? h('div', { class: 'pl-box' }, h('b', {}, `Autorisations pour ${cur.who}`), cb(cur.print, (x) => { cur.print = x; }, 'Imprimer'), cb(cur.docs, (x) => { cur.docs = x; }, 'Gérer les documents'), cb(cur.manage, (x) => { cur.manage = x; }, 'Gérer cette imprimante')) : null]; },
    };
    function draw() { put(bar, Object.keys(T).map((t) => h('span', { class: t === tab ? 'on' : '', onclick: () => { tab = t; S.emit('pm-props-tab', { printer: p, tab: t }); draw(); } }, t))); put(body, T[tab]()); }
    const save = () => {
      if (!(d.priority >= 1 && d.priority <= 99)) { msgBox(desk, { title: 'Propriétés', icon: 'err', text: 'La priorité doit être un nombre de 1 à 99.' }); return false; }
      if (!d.hours.always && ![d.hours.from, d.hours.to].every((x) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(x))) { msgBox(desk, { title: 'Propriétés', icon: 'err', text: 'Heures non valides (exemple : 20:00).' }); return false; }
      if (!d.ports.length) { msgBox(desk, { title: 'Propriétés', icon: 'err', text: 'Cochez au moins un port.' }); return false; }
      Object.assign(p, { shared: d.shared, share: d.share.trim(), pool: d.pool, ports: d.ports, port: d.ports[0], priority: d.priority, hours: d.hours, perms: d.perms });
      drawList(); S.emit('pm-share-saved', { printer: p }); S.emit('pm-props-saved', { printer: p }); return true;
    };
    const close = desk.openDialog(winFrame({ title: `Propriétés de ${p.name}`, dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body pl-dlg' }, bar, body, h('div', { class: 'brow end' }, btn('OK', () => { if (save()) close(); }, { primary: true }), btn('Annuler', () => close()), btn('Appliquer', save))) }));
    S.emit('pm-props-tab', { printer: p, tab });
    draw();
  }
  // Migration d'impression (comme PrintBrm) : exporter les files, pilotes et ports vers un fichier, puis importer sur un autre serveur.
  // model.migrate = { file: null } partagé entre les deux serveurs.
  function migrateWizard() {
    let mode = model.migrate.file && model.migrate.file.from !== model.server ? 'import' : 'export';
    const body = h('div', { class: 'win-body dlg-body pl-wiz' });
    const close = desk.openDialog(winFrame({ title: 'Migration d’imprimantes', dialog: true, onClose: () => close(), body }));
    const fname = input(`C:\\Migration\\${model.server}.printerExport`, { 'aria-label': 'Fichier' });
    function draw() {
      S.emit('pm-migrate', { page: 0 });
      const r = (k, t) => h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'pm-mig', checked: mode === k, onchange: () => { mode = k; draw(); } }), ' ' + t);
      put(body, h('h3', {}, 'Sélectionner une tâche de migration'), r('export', 'Exporter les files d’attente et les pilotes d’imprimante dans un fichier'), r('import', 'Importer les files d’attente et les pilotes d’imprimante depuis un fichier'),
        mode === 'export' ? h('label', { class: 'ad-f' }, h('span', {}, 'Fichier d’export :'), fname) : h('p', { class: 'small' }, model.migrate.file ? `Fichier trouvé : ${model.migrate.file.name} (depuis ${model.migrate.file.from})` : 'Aucun fichier d’export trouvé. Exporte d’abord depuis l’ancien serveur.'),
        h('div', { class: 'brow end' }, btn('Suivant >', async () => {
          if (mode === 'export') {
            if (!model.printers.length) return msgBox(desk, { title: 'Migration', icon: 'err', text: 'Ce serveur n’a aucune imprimante à exporter.' });
            put(body, h('p', {}, '⏳ Export des files d’attente, des pilotes et des ports…')); await wait(1200);
            model.migrate.file = { name: fname.value.trim() || 'export.printerExport', from: model.server, drivers: [...model.drivers], ports: [...(model.ports || [])], printers: model.printers.map((x) => JSON.parse(JSON.stringify({ ...x, queue: [] }))) };
            S.emit('pm-export', { file: model.migrate.file, server: model.server });
            put(body, h('h3', {}, 'Export terminé'), h('div', { class: 'ad-summary' }, `${model.migrate.file.printers.length} file(s) d’attente, ${model.migrate.file.drivers.length} pilote(s) exportés vers ${model.migrate.file.name}.`), h('div', { class: 'brow end' }, btn('Terminer', () => close(), { primary: true })));
          } else {
            const f = model.migrate.file;
            if (!f || f.from === model.server) return msgBox(desk, { title: 'Migration', icon: 'err', text: 'Aucun fichier d’export d’un autre serveur. Exporte d’abord depuis l’ancien serveur.' });
            put(body, h('p', {}, '⏳ Import des pilotes, des ports et des files d’attente…')); await wait(1400);
            f.drivers.forEach((x) => { if (!model.drivers.includes(x)) model.drivers.push(x); });
            model.ports = [...new Set([...(model.ports || []), ...f.ports])];
            let n = 0; f.printers.forEach((x) => { if (!model.printers.some((y) => y.name.toLowerCase() === x.name.toLowerCase())) { model.printers.push(JSON.parse(JSON.stringify(x))); n++; } });
            drawTree(); drawList();
            S.emit('pm-import', { count: n, from: f.from, server: model.server });
            put(body, h('h3', {}, 'Import terminé'), h('div', { class: 'ad-summary' }, `${n} file(s) d’attente importée(s) depuis ${f.from}, avec leurs pilotes, leurs ports et leurs autorisations.`), h('div', { class: 'brow end' }, btn('Terminer', () => close(), { primary: true })));
          }
        }, { primary: true }), btn('Annuler', () => close())));
    }
    draw();
  }
  function renameDialog(p) {
    const nm = input(p.name);
    const close = desk.openDialog(winFrame({ title: 'Renommer', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('label', { class: 'ad-f' }, h('span', {}, 'Nouveau nom :'), nm),
        h('div', { class: 'brow end' }, btn('OK', () => { const v = nm.value.trim(); if (v && model.printers.some((x) => x !== p && x.name.toLowerCase() === v.toLowerCase())) return msgBox(desk, { title: 'Renommer', icon: 'err', text: 'Une imprimante porte déjà ce nom.' }); if (v) { p.name = v; close(); drawList(); S.emit('pm-renamed', { printer: p }); } }, { primary: true }), btn('Annuler', () => close()))) }));
  }

  // ---------- Assistant « Ajouter une imprimante » ----------
  function addWizard() {
    let page = 0;
    const st = { method: 'ip', ip: '', port: '', driverMode: 'existing', driver: model.drivers[0], maker: 'Brother', newDriver: DRIVER_CATALOG.Brother[0], name: '', shared: true, share: '', location: '' };
    const body = h('div', { class: 'win-body dlg-body ad-wiz pm-wiz' });
    const close = desk.openDialog(winFrame({ title: 'Assistant Installation d’imprimante réseau', dialog: true, onClose: () => close(), body }));
    const radio = (group, val, label, extra) => h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'pmw-' + group, checked: st[group] === val, onchange: () => { st[group] = val; draw(); } }), ' ' + label, extra || null);
    const dd = (opts, val, onchange) => h('select', { class: 'win-in', onchange: (e) => onchange(e.target.value) }, opts.map((o) => h('option', { selected: o === val }, o)));
    const nav = (back, next, label = 'Suivant >') => h('div', { class: 'brow end' }, btn('< Précédent', back, { disabled: !back }), btn(label, next, { primary: true }), btn('Annuler', () => close()));
    async function nextFromIp() {
      if (!st.ip) return msgBox(desk, { title: 'Assistant Installation d’imprimante réseau', icon: 'err', text: 'Entrez un nom d’hôte ou une adresse IP.' });
      put(body, h('p', {}, '⏳ Détection du port TCP/IP…'), h('p', { class: 'small' }, `Communication avec ${st.ip}…`));
      await wait(900);
      const found = model.reach(st.ip);
      if (!found) {
        page = 1; draw();
        S.emit('pm-ip-bad', { ip: st.ip });
        return msgBox(desk, { title: 'Assistant Installation d’imprimante réseau', icon: 'err', text: `Aucune imprimante ne répond à l’adresse ${st.ip}. Vérifiez l’adresse IP de l’imprimante.` });
      }
      st.port = st.port || st.ip; st.found = found; page = 2; draw();
    }
    function draw() {
      S.emit('pm-wizard', { page });
      if (page === 0) {
        const ports = model.printers.map((p) => p.port);
        put(body, h('h3', {}, 'Méthode d’installation de l’imprimante'),
          radio('method', 'search', 'Rechercher les imprimantes réseau'),
          radio('method', 'ip', 'Ajouter une imprimante TCP/IP ou de services Web en entrant l’adresse IP ou le nom d’hôte'),
          radio('method', 'port', 'Ajouter une nouvelle imprimante à l’aide d’un port existant :', st.method === 'port' ? dd(ports.length ? ports : ['LPT1: (port imprimante)'], st.port, (v) => { st.port = v; }) : null),
          radio('method', 'new', 'Créer un port et ajouter une nouvelle imprimante'),
          nav(null, async () => {
            if (st.method === 'ip') { page = 1; return draw(); }
            if (st.method === 'search') { put(body, h('p', {}, '⏳ Recherche des imprimantes sur le réseau…')); await wait(1200); draw(); S.emit('pm-search-fail'); return msgBox(desk, { title: 'Recherche', icon: 'info', text: 'Aucune imprimante n’a été trouvée sur le réseau. (La recherche marche mal en entreprise : on passe plutôt par l’adresse IP.)' }); }
            S.coach(st.method === 'port' ? 'Ces ports-là sont ceux des autres imprimantes. Pour une nouvelle imprimante, entre son adresse IP (2ᵉ choix).' : 'Ça marche aussi, mais c’est plus long. Choisis plutôt le 2ᵉ choix : entrer l’adresse IP.');
          }));
      } else if (page === 1) {
        const ip = input(st.ip, { 'aria-label': 'Nom d’hôte ou adresse IP', oninput: (e) => { st.ip = e.target.value.trim(); portIn.value = st.ip; st.port = st.ip; } });
        const portIn = input(st.port || st.ip, { oninput: (e) => { st.port = e.target.value.trim(); } });
        put(body, h('h3', {}, 'Adresse de l’imprimante'), h('p', { class: 'small' }, 'Tapez le nom ou l’adresse IP de l’imprimante.'),
          h('label', { class: 'ad-f' }, h('span', {}, 'Type de périphérique :'), dd(['Détection automatique', 'Périphérique TCP/IP', 'Périphérique de services Web'], 'Périphérique TCP/IP', () => {})),
          h('label', { class: 'ad-f' }, h('span', {}, 'Nom d’hôte ou adresse IP :'), ip),
          h('label', { class: 'ad-f' }, h('span', {}, 'Nom du port :'), portIn),
          nav(() => { page = 0; draw(); }, nextFromIp));
        ip.focus({ preventScroll: true });
      } else if (page === 2) {
        put(body, h('h3', {}, 'Pilote d’imprimante'), h('p', { class: 'small' }, `Imprimante détectée à ${st.ip}. Choisissez un pilote pour cette imprimante.`),
          radio('driverMode', 'generic', 'Utiliser le pilote sélectionné par l’Assistant : Generic / Text Only'),
          radio('driverMode', 'existing', 'Utiliser un pilote d’imprimante existant sur l’ordinateur :', st.driverMode === 'existing' ? dd(model.drivers, st.driver, (v) => { st.driver = v; }) : null),
          radio('driverMode', 'new', 'Installer un nouveau pilote'),
          st.driverMode === 'new' ? h('div', { class: 'ad-grid2' },
            h('label', { class: 'ad-f' }, h('span', {}, 'Fabricant :'), dd(Object.keys(DRIVER_CATALOG), st.maker, (v) => { st.maker = v; st.newDriver = DRIVER_CATALOG[v][0]; draw(); })),
            h('label', { class: 'ad-f' }, h('span', {}, 'Imprimantes :'), dd(DRIVER_CATALOG[st.maker], st.newDriver, (v) => { st.newDriver = v; }))) : null,
          nav(() => { page = 1; draw(); }, () => {
            st.chosen = st.driverMode === 'generic' ? 'Generic / Text Only' : st.driverMode === 'existing' ? st.driver : st.newDriver;
            if (!st.name) st.name = st.chosen;
            page = 3; draw();
          }));
      } else if (page === 3) {
        const nm = input(st.name, { oninput: (e) => { st.name = e.target.value; if (!shareTouched) { st.share = st.name; shareIn.value = st.name; } } });
        let shareTouched = !!st.share && st.share !== st.name;
        const shareIn = input(st.share || st.name, { disabled: !st.shared, oninput: (e) => { st.share = e.target.value; shareTouched = true; } });
        const loc = input(st.location, { oninput: (e) => { st.location = e.target.value; } });
        put(body, h('h3', {}, 'Nom de l’imprimante et paramètres de partage'),
          h('label', { class: 'ad-f' }, h('span', {}, 'Nom de l’imprimante :'), nm),
          h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', checked: st.shared, onchange: (e) => { st.shared = e.target.checked; draw(); } }), ' Partager cette imprimante'),
          h('label', { class: 'ad-f' }, h('span', {}, 'Nom du partage :'), shareIn),
          h('label', { class: 'ad-f' }, h('span', {}, 'Emplacement :'), loc),
          nav(() => { page = 2; draw(); }, () => {
            st.name = st.name.trim(); st.share = (st.share || st.name).trim();
            if (!st.name) return msgBox(desk, { title: 'Assistant Installation d’imprimante réseau', icon: 'err', text: 'Entrez un nom pour l’imprimante.' });
            if (model.printers.some((p) => p.name.toLowerCase() === st.name.toLowerCase())) return msgBox(desk, { title: 'Assistant Installation d’imprimante réseau', icon: 'err', text: 'Une imprimante porte déjà ce nom.' });
            page = 4; draw();
          }));
      } else if (page === 4) {
        put(body, h('h3', {}, 'Imprimante trouvée'), h('p', { class: 'small' }, 'L’Assistant est prêt à installer l’imprimante :'),
          h('div', { class: 'ad-summary' }, `Nom : ${st.name}`, h('br'), `Pilote : ${st.chosen}`, h('br'), `Port : ${st.port}`, h('br'), `Partage : ${st.shared ? st.share : '(non partagée)'}`),
          nav(() => { page = 3; draw(); }, async () => {
            put(body, h('p', {}, '⏳ Installation du pilote…')); await wait(700);
            const p = { name: st.name, share: st.shared ? st.share : '', shared: st.shared, driver: st.chosen, port: st.port, ip: st.ip, location: st.location, queue: [] };
            model.printers.push(p);
            if (!model.drivers.includes(st.chosen)) model.drivers.push(st.chosen);
            sel = p; cur = 'printers'; drawTree(); drawList();
            S.emit('pm-printer-added', { printer: p });
            const test = h('input', { type: 'checkbox' });
            put(body, h('h3', {}, 'Fin de l’installation de l’imprimante'), h('div', { class: 'ad-summary' }, 'Installation du pilote : réussite', h('br'), 'Installation de l’imprimante : réussite'),
              h('label', { class: 'wcheck' }, test, ' Imprimer une page de test'),
              h('div', { class: 'brow end' }, btn('Terminer', () => { close(); if (test.checked) testPage(p); }, { primary: true })));
          }, 'Suivant >'));
      }
    }
    draw();
  }

  // ---------- File d'attente ----------
  const timers = new Map();
  function process(p) {
    if (timers.get(p) || !spoolerOn()) return;
    const step = () => {
      timers.delete(p);
      if (!spoolerOn() || !p.queue.length) return;
      if (p.queue[0].stuck) return;
      const d = p.queue.shift();
      S.emit('q-printed', { printer: p, doc: d });
      redrawQueues(); drawList();
      if (!p.queue.length) S.emit('q-empty', { printer: p }); else timers.set(p, setTimeout(step, 1300));
    };
    timers.set(p, setTimeout(step, 1300));
  }
  const queues = new Set();
  const redrawQueues = () => queues.forEach((f) => f());
  function openQueue(p) {
    if (!spoolerOn()) { S.emit('pm-spooler-down', { where: 'queue' }); return msgBox(desk, { title: 'Gestion de l’impression', icon: 'err', text: 'Impossible d’ouvrir la file d’attente : le service Spouleur d’impression n’est pas en cours d’exécution.' }); }
    S.emit('pm-queue', { printer: p });
    let qsel = null;
    const qctx = h('div', { class: 'ctxmenu', hidden: true });
    const rows = h('div', { class: 'ad-list q-list' });
    const title = h('span');
    const qbody = h('div', { class: 'win-body q-body', onclick: (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.sel')) qctx.hidden = true; } },
      h('div', { class: 'ad-menubar' }, h('span', { onclick: (e) => { e.stopPropagation(); qMenu([{ label: 'Annuler tous les documents', run: () => cancel(null) }, { label: 'Suspendre l’impression' }, { label: 'Propriétés' }], e.target); } }, 'Imprimante'),
        h('span', { onclick: (e) => { e.stopPropagation(); if (qsel) docMenu(qsel, e.target); else S.coach('Touche d’abord un document dans la liste.'); } }, 'Document'), h('span', {}, 'Affichage')),
      rows, qctx);
    function qMenu(items, anchor) {
      put(qctx, items.map((it) => h('button', { class: it.bold ? 'bold' : '', onclick: (e) => { e.stopPropagation(); qctx.hidden = true; (it.run || (() => S.coach(`« ${it.label} » ne sert pas ici.`)))(); } }, it.label)));
      qctx.hidden = false;
      const pr = qbody.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
      qctx.style.left = `${Math.max(0, Math.min(ar.left - pr.left + 10, pr.width - 200))}px`; qctx.style.top = `${ar.bottom - pr.top}px`;
    }
    const docMenu = (d, anchor) => qMenu([{ label: 'Suspendre' }, { label: 'Reprendre' }, { label: 'Redémarrer', run: () => S.coach('Redémarrer relance ce document… qui va rebloquer. Ce document est abîmé : il faut l’annuler.') }, { label: 'Annuler', run: () => cancel(d), bold: true }, { label: 'Propriétés' }], anchor);
    async function cancel(d) {
      const txt = d ? `Voulez-vous vraiment annuler le document « ${d.doc} » ?` : 'Voulez-vous vraiment annuler tous les documents ?';
      if (await msgBox(desk, { title: 'Imprimantes', icon: 'ask', text: txt, buttons: ['Oui', 'Non'] }) !== 'Oui') return;
      const gone = d ? [d] : [...p.queue];
      p.queue = p.queue.filter((x) => !gone.includes(x));
      qsel = null; draw(); drawList();
      S.emit('q-cancel', { printer: p, docs: gone, all: !d });
      if (!p.queue.length) S.emit('q-empty', { printer: p }); else process(p);
    }
    function draw() {
      title.textContent = `${p.name} - ${p.queue.some((x) => x.stuck) ? 'Erreur' : 'Prêt'}`;
      put(rows, h('div', { class: 'ad-row head q5' }, h('span', {}, 'Nom du document'), h('span', {}, 'État'), h('span', {}, 'Propriétaire'), h('span', {}, 'Pages')),
        p.queue.map((d, i) => h('div', { class: 'ad-row q5' + (qsel === d ? ' sel' : ''), onclick: (e) => { const again = qsel === d; qsel = d; draw(); if (again) docMenu(d, rows.querySelector('.ad-row.sel')); } },
          h('span', { class: 'ad-name' }, h('span', { html: PI.doc }), d.doc), h('span', { class: d.stuck ? 'pm-err' : '' }, d.stuck ? 'Erreur - Impression' : i === 0 && spoolerOn() ? 'Impression' : ''), h('span', {}, d.owner), h('span', {}, String(d.pages)))),
        p.queue.length ? null : h('div', { class: 'ad-empty' }, 'Aucun document en attente.'));
    }
    const close = desk.openDialog(winFrame({ title: '', icon: PI.printer, cls: 'q-win', onClose: () => { queues.delete(draw); close(); }, body: qbody }));
    qbody.closest('.win')?.querySelector('.ttl')?.replaceChildren(title);
    draw();
    queues.add(draw);
  }

  const pmWin = winFrame({ title: 'Gestion de l’impression', icon: PI.pm, cls: 'ad-win',
    body: h('div', { class: 'win-body' }, h('div', { class: 'ad-menubar' }, ['Fichier', 'Action', 'Affichage', '?'].map((t) => h('span', { onclick: () => S.coach(t === 'Action' ? 'Touche plutôt un élément, puis touche-le encore : son menu s’ouvre.' : `« ${t} » ne sert pas ici.`) }, t))),
      h('p', { class: 'ad-tip' }, 'Sur un vrai serveur, on fait un clic droit. Ici : touche un élément pour le choisir, puis touche-le encore pour ouvrir son menu.'), panes, status) });

  // ---------- Services (services.msc) ----------
  let ssel = null;
  const sctx = h('div', { class: 'ctxmenu', hidden: true });
  const srows = h('div', { class: 'ad-list svc-list' });
  const sside = h('div', { class: 'svc-side' });
  const spanes = h('div', { class: 'svc-panes', onclick: (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.sel')) sctx.hidden = true; } }, sside, srows, sctx);
  const running = (s) => s.state === 'En cours d’exécution';
  async function svcAction(s, action) {
    sctx.hidden = true;
    if (action === 'start' && running(s)) return S.coach('Ce service tourne déjà.');
    if (action === 'stop' && !running(s)) return S.coach('Ce service est déjà arrêté.');
    put(sside, h('p', {}, `⏳ Windows tente ${action === 'stop' ? 'd’arrêter' : action === 'restart' ? 'de redémarrer' : 'de démarrer'} le service suivant sur Ordinateur local :`), h('b', {}, s.name));
    await wait(1000);
    s.state = action === 'stop' ? '' : 'En cours d’exécution';
    drawSvc();
    S.emit('svc-action', { svc: s, action });
    if (s === model.spooler) { drawList(); model.printers.forEach(process); }
  }
  function svcMenu(s, anchor) {
    put(sctx, [['Démarrer', 'start'], ['Arrêter', 'stop'], ['Suspendre'], ['Reprendre'], ['Redémarrer', 'restart'], '-', ['Toutes les tâches'], '-', ['Actualiser'], '-', ['Propriétés']].map((x) => (x === '-' ? h('hr') : h('button', {
      disabled: (x[1] === 'start' && running(s)) || ((x[1] === 'stop' || x[1] === 'restart') && !running(s)),
      onclick: (e) => { e.stopPropagation(); if (x[1]) svcAction(s, x[1]); else { sctx.hidden = true; S.coach(`« ${x[0]} » ne sert pas ici.`); } } }, x[0]))));
    sctx.hidden = false;
    const pr = spanes.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
    sctx.style.left = `${Math.max(0, Math.min(ar.left - pr.left + 20, pr.width - 200))}px`; sctx.style.top = `${Math.max(0, Math.min(ar.bottom - pr.top, pr.height - sctx.offsetHeight - 2))}px`;
  }
  function drawSvc() {
    put(srows, h('div', { class: 'ad-row head svc4' }, h('span', {}, 'Nom'), h('span', {}, 'Description'), h('span', {}, 'État'), h('span', {}, 'Type de démarrage')),
      model.services.map((s) => h('div', { class: 'ad-row svc4' + (ssel === s ? ' sel' : ''), onclick: () => { const again = ssel === s; ssel = s; drawSvc(); S.emit('svc-select', { svc: s }); if (again) svcMenu(s, srows.querySelector('.ad-row.sel')); } },
        h('span', { class: 'ad-name' }, h('span', { html: PI.svc }), s.name), h('span', {}, s.desc), h('span', {}, s.state), h('span', {}, s.start))));
    const s = ssel;
    put(sside, s ? [h('b', {}, s.name), h('p', {}, running(s)
      ? [h('a', { onclick: () => svcAction(s, 'stop') }, 'Arrêter'), ' le service', h('br'), h('a', { onclick: () => svcAction(s, 'restart') }, 'Redémarrer'), ' le service']
      : [h('a', { onclick: () => svcAction(s, 'start') }, 'Démarrer'), ' le service']), h('p', { class: 'small' }, s.desc)]
      : h('p', { class: 'small' }, 'Sélectionnez un élément pour afficher sa description.'));
  }
  drawSvc();
  const svcWin = winFrame({ title: 'Services', icon: PI.svc, cls: 'ad-win svc-win', body: h('div', { class: 'win-body' }, h('div', { class: 'ad-menubar' }, ['Fichier', 'Action', 'Affichage', '?'].map((t) => h('span', {}, t))), h('p', { class: 'ad-tip' }, 'Touche un service pour le choisir, puis touche-le encore pour ouvrir son menu.'), spanes) });

  drawTree(); drawList();
  const apps = [
    { id: 'pm', title: 'Gestion de l’impression', short: 'Gestion de l’impression', icon: PI.pm, el: pmWin, menu: 'Outils d’administration Windows', search: ['impression', 'imprimante', 'printmanagement', 'gestion'], onOpen: () => { drawList(); if (!spoolerOn()) S.emit('pm-spooler-down', { where: 'open' }); } },
    { id: 'services', title: 'Services', short: 'Services', icon: PI.svc, el: svcWin, menu: 'Outils d’administration Windows', search: ['services', 'service', 'spouleur'], onOpen: () => drawSvc() },
  ];
  desk = shell({ S, apps, run: { 'printmanagement.msc': 'pm', 'services.msc': 'services' }, server: true, start: 'srvmgr', ...deskOpts });
  model.printers.forEach(process);
  return { el: desk.el, desk, refresh: () => { drawList(); drawSvc(); redrawQueues(); }, process };
}

// ===================================================================================
// 4. « Périphériques et imprimantes » sur le PC. pc.printers = [{ name, path, default }]
//    Évènements : dp-open { printers }, dp-default { printer }, dp-test { printer }
// ===================================================================================
export function devPrinters({ S, pc }) {
  const ctx = h('div', { class: 'ctxmenu', hidden: true });
  const body = h('div', { class: 'win-body dp', onclick: (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.dp-tile')) ctx.hidden = true; } });
  let sel = null;
  function menu(p, anchor) {
    put(ctx, [['Voir ce qui s’imprime'], ['Définir comme imprimante par défaut', () => { pc.printers.forEach((x) => { x.default = x === p; }); draw(); S.emit('dp-default', { printer: p }); }], ['Préférences d’impression'],
      ['Imprimer une page de test', () => { S.emit('dp-test', { printer: p }); S.coach(`Page de test envoyée à ${p.name} ✓`); }], ['Propriétés de l’imprimante'], ['Supprimer le périphérique']]
      .map(([t, run]) => h('button', { onclick: (e) => { e.stopPropagation(); ctx.hidden = true; (run || (() => S.coach(`« ${t} » ne sert pas ici.`)))(); } }, t)));
    ctx.hidden = false;
    const pr = body.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
    ctx.style.left = `${Math.max(0, Math.min(ar.left - pr.left, pr.width - 230))}px`; ctx.style.top = `${ar.bottom - pr.top}px`;
  }
  function draw() {
    const tile = (icon, title, sub, onclick, extra = '') => h('button', { class: 'dp-tile ' + extra, type: 'button', onclick }, h('span', { class: 'dp-ico', html: icon }), h('b', {}, title), sub ? h('small', {}, sub) : null);
    put(body,
      h('div', { class: 'addr' }, '🖨️  › Panneau de configuration › Matériel et audio › Périphériques et imprimantes'),
      h('div', { class: 'ex-sec' }, 'Périphériques (2)'),
      h('div', { class: 'dp-grid' }, tile('<svg width="44" height="44" viewBox="0 0 44 44"><rect x="5" y="7" width="34" height="22" rx="2" fill="#2a2f35"/><rect x="7" y="9" width="30" height="18" fill="#1e6fb8"/><rect x="18" y="30" width="8" height="5" fill="#9aa1a8"/><rect x="12" y="35" width="20" height="3" rx="1.5" fill="#9aa1a8"/></svg>', pc.host, null, () => S.coach('C’est le PC lui-même. Les imprimantes sont en dessous.')),
        tile('<svg width="44" height="44" viewBox="0 0 44 44"><rect x="6" y="14" width="32" height="14" rx="3" fill="#5b6770"/><path d="M12 18h20M12 22h14" stroke="#cfd6dc" stroke-width="2"/></svg>', 'Clavier USB', null, () => S.coach('Ce n’est pas une imprimante.'))),
      h('div', { class: 'ex-sec' }, `Imprimantes (${pc.printers.length + 1})`),
      h('div', { class: 'dp-grid' },
        pc.printers.map((p) => tile(BIG_PRINTER + (p.default ? '<span class="dp-def">✔</span>' : ''), p.name, p.server ? `sur ${p.server}` : null, (e) => { const again = sel === p; sel = p; if (again) menu(p, e.currentTarget); else S.coach(`${p.name}${p.default ? ' — c’est l’imprimante par défaut (coche verte)' : ''}. Touche encore pour son menu.`); }, (p.default ? 'def' : '') + (sel === p ? ' sel' : ''))),
        tile(BIG_PRINTER, 'Microsoft Print to PDF', null, () => S.coach('Celle-ci est « virtuelle » : elle fabrique un fichier PDF au lieu d’imprimer sur papier.'))),
      ctx);
  }
  draw();
  const el = winFrame({ title: 'Périphériques et imprimantes', icon: PI.printer, body });
  const app = { id: 'printers', title: 'Périphériques et imprimantes', short: 'Périph. et imprimantes', icon: PI.printer, el, search: ['imprimante', 'imprimantes', 'périphériques', 'peripheriques'], onOpen: () => { sel = null; draw(); S.emit('dp-open', { printers: pc.printers }); } };
  return { app, refresh: draw };
}
