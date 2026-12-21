// Île Imprimantes agrandie : les pilotes, le PC (« Périphériques et imprimantes » complet, assistant d'ajout,
// propriétés, préférences, file d'attente, propriétés du serveur d'impression), les commandes PowerShell,
// le copieur Kyocera (écran tactile + page web « Command Center ») et l'envoi des scans (dossier SMB, e-mail SMTP).
import { h } from '../ui.js';
import { winFrame, btn, msgBox, validIp } from './win.js';
import { PI } from './printing.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const input = (value = '', o = {}) => h('input', { class: 'win-in', value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...o });
const sel = (opts, val, onchange, o = {}) => h('select', { class: 'win-in', onchange: (e) => onchange(e.target.value), ...o }, opts.map((x) => { const [v, t] = Array.isArray(x) ? x : [x, x]; return h('option', { value: v, selected: v === val }, t); }));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const same = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

// ===================================================================================
// 1. Les appareils et les pilotes
// ===================================================================================
// Un appareil (imprimante ou copieur) sur le réseau.
//   dev = { id, brand, model, color, ps, mfp, serial, ip, mask, gw, dns, mode, host, online, wsd, snmp,
//           proto: { raw, lpd, ipp, ipps, wsd, snmp, smb, smtp }, smbMax: 2|1, toner: { K, C, M, Y }, counters: { bw, color },
//           alert: { code, text, steps: [..], done: 0 } | null, acct: { on, unknown: 'allow'|'deny', list: [{ id, name, colorLimit, bw, color }] },
//           book: [{ name, mail, smb: { host, path, port, user, pass } }], smtp: { host, port, sec, auth, user, pass, from },
//           copyColor: 'auto'|'color'|'bw', log: [], admin: { user, pass } }
export const MODELS = {
  m2540: { brand: 'Kyocera', model: 'ECOSYS M2540dn', color: false, ps: true, mfp: true, host: 'KM', driver: 'Kyocera ECOSYS M2540dn KX', toner: 'TK-1170' },
  p3145: { brand: 'Kyocera', model: 'ECOSYS P3145dn', color: false, ps: true, mfp: false, host: 'KM', driver: 'Kyocera ECOSYS P3145dn KX', toner: 'TK-3160' },
  ta2553: { brand: 'Kyocera', model: 'TASKalfa 2553ci', color: true, ps: true, mfp: true, host: 'KM', driver: 'Kyocera TASKalfa 2553ci KX', toner: 'TK-8345' },
  m404: { brand: 'HP', model: 'LaserJet Pro M404dn', color: false, ps: true, mfp: false, host: 'NPI', driver: 'HP LaserJet Pro M404-M405 PCL 6', toner: 'CF259A' },
  m479: { brand: 'HP', model: 'Color LaserJet Pro M479fdw', color: true, ps: true, mfp: true, host: 'NPI', driver: 'HP Color LaserJet Pro M479 PCL 6', toner: 'W2030A' },
  p2035: { brand: 'HP', model: 'LaserJet P2035', color: false, ps: false, mfp: false, host: 'NPI', driver: 'HP LaserJet P2030 Series PCL 5', toner: 'CE505A' },
};
// lang : PCL, PS (PostScript ; KPDL chez Kyocera) ou TXT. fits : les modèles servis. uni : pilote universel d'une marque.
export const DRIVERS = [
  { name: 'Kyocera ECOSYS M2540dn KX', maker: 'Kyocera', lang: 'PCL', fits: ['ECOSYS M2540dn'] },
  { name: 'Kyocera ECOSYS P3145dn KX', maker: 'Kyocera', lang: 'PCL', fits: ['ECOSYS P3145dn'] },
  { name: 'Kyocera TASKalfa 2553ci KX', maker: 'Kyocera', lang: 'PCL', fits: ['TASKalfa 2553ci'] },
  { name: 'Kyocera Classic Universaldriver PCL6', maker: 'Kyocera', lang: 'PCL', uni: 'Kyocera' },
  { name: 'Kyocera Classic Universaldriver KPDL', maker: 'Kyocera', lang: 'PS', uni: 'Kyocera' },
  { name: 'HP LaserJet Pro M404-M405 PCL 6', maker: 'HP', lang: 'PCL', fits: ['LaserJet Pro M404dn'] },
  { name: 'HP Color LaserJet Pro M479 PCL 6', maker: 'HP', lang: 'PCL', fits: ['Color LaserJet Pro M479fdw'] },
  { name: 'HP LaserJet P2030 Series PCL 5', maker: 'HP', lang: 'PCL', fits: ['LaserJet P2035'] },
  { name: 'HP Universal Printing PCL 6', maker: 'HP', lang: 'PCL', uni: 'HP' },
  { name: 'HP Universal Printing PS', maker: 'HP', lang: 'PS', uni: 'HP' },
  { name: 'Microsoft PCL6 Class Driver', maker: 'Microsoft', lang: 'PCL', basic: true },
  { name: 'Generic / Text Only', maker: 'Microsoft', lang: 'TXT' },
  { name: 'Microsoft Print To PDF', maker: 'Microsoft', lang: 'PDF' },
  { name: 'Kyocera FS-Series GX (ancien)', maker: 'Kyocera', lang: 'PCL', crash: 'KXGXMON.DLL', hide: true },
];
export const driverOf = (name) => DRIVERS.find((d) => d.name === name);
// Ce que sort l'imprimante avec ce pilote : ok, basic (marche, mais sans les options), text (texte brut), garbage (symboles).
export function pageKind(dev, driverName) {
  const d = driverOf(driverName);
  if (!d || !dev) return 'garbage';
  if (d.lang === 'TXT') return 'text';
  if (d.lang === 'PS' && !dev.ps) return 'garbage';
  if (d.basic) return 'basic';
  if (d.fits?.includes(dev.model)) return 'ok';
  if (d.uni && d.uni === dev.brand) return 'ok';
  return 'garbage';
}
export function newDevice(key, o = {}) {
  const M = MODELS[key];
  return {
    id: o.id || `${key}-${Math.random().toString(36).slice(2, 7)}`, key, ...M, serial: o.serial || 'VCF' + Math.floor(1e6 + Math.random() * 9e6),
    mask: '255.255.255.0', mode: 'manual', online: true, smbMax: 2, pages: Math.floor(3000 + Math.random() * 30000),
    proto: { raw: true, lpd: true, ipp: true, ipps: true, wsd: true, snmp: true, smb: true, smtp: true },
    toner: M.color ? { K: 72, C: 64, M: 58, Y: 81 } : { K: 72 }, counters: { bw: Math.floor(20000 + Math.random() * 40000), color: M.color ? Math.floor(4000 + Math.random() * 20000) : 0 },
    alert: null, acct: { on: false, unknown: 'allow', list: [] }, book: [], smtp: { host: '', port: '25', sec: 'none', auth: false, user: '', pass: '', from: '' },
    copyColor: M.color ? 'auto' : 'bw', log: [], admin: { user: 'Admin', pass: 'Admin' }, ...o,
  };
}
// Ports ouverts sur l'appareil (pour Test-NetConnection), toujours à jour.
export function devPorts(dev) {
  const p = [80];
  if (dev.proto.raw) p.push(9100); if (dev.proto.lpd) p.push(515); if (dev.proto.ipp) p.push(631); if (dev.proto.ipps) p.push(443);
  return p;
}
// Rend les appareils visibles du « monde » du PC (ping, arp, Test-NetConnection).
export function addDevicesToWorld(world, devices) {
  for (const d of devices) {
    if (!d.ip || d.online === false) continue;
    const host = { name: d.host || d.model, ttl: 64, mac: d.mac };
    Object.defineProperty(host, 'ports', { get: () => devPorts(d), enumerable: true });
    world.hosts[d.ip] = host;
  }
}

// Une feuille imprimée (ce qui sort du bac).
export function sheet(kind, title = 'Page de test', color = false) {
  const lines = kind === 'garbage'
    ? ['@PJL ENTER LANGUAGE=PCLXL', '%!PS-Adobe-3.0 ÿØÿà ¤¶§ » ¿', 'ÈÆ€ ±±±… ¦¦ ðð JFIF ®', '@PJL ¤¤ ÐÐ ¸¸ ºº ¥¥ ¢¢', '×× ÷÷ ¬¬ ¯¯ ´´ µµ ¶¶ ··']
    : kind === 'text' ? [title, 'Texte seul : pas d’image, pas de mise en page.', '---------------------------']
      : [title, kind === 'basic' ? 'Pilote de base : impression simple (sans recto verso ni bacs).' : 'Tout est bon : pilote, port et options.', color ? '🟥 🟩 🟦 🟨 couleurs' : '⬛ ◼ ▪ noir et blanc'];
  return h('div', { class: 'pl-sheet ' + kind }, h('b', {}, kind === 'garbage' ? '¿¿¿ ÐÞ ¤ ???' : title), lines.slice(1).map((t) => h('div', {}, t)));
}

// ===================================================================================
// 2. Le PC : « Périphériques et imprimantes »
//    pc.printers = [{ name, dev, port: { name, type: 'tcp'|'wsd'|'share', host, proto: 'raw'|'lpr', num, snmp }, driver,
//                     default, prefs: { duplex, color, tray, code }, queue: [], offline, server }]
//    pc.drivers = [noms], pc.letWindows (gérer l'imprimante par défaut), pc.spooler ('on'|'off'), pc.events = []
//    world.devices = [dev], world.servers = { 'SRV-PRINT01': { reach: true, printers: [...] } }
//    Évènements : dp-open, pl-menu, pl-default, pl-letwin, pl-test, pl-printed { printer, kind, doc }, pl-stuck,
//    pl-wiz { page }, pl-added { printer, via }, pl-removed, pl-props { tab }, pl-port-set { printer, port },
//    pl-port-cfg { port }, pl-driver-set { printer, driver }, drv-installed { driver }, drv-remove { driver, ok },
//    pl-prefs { printer, prefs }, pl-queue { printer }, pl-pause { printer, paused }, pl-offline { printer, offline },
//    pl-cancel { printer, all }, pl-srvprops { tab }
// ===================================================================================
export function pcPrinters({ S, pc, world }) {
  let desk = null, tsel = null;
  pc.drivers ||= [];
  pc.events ||= [];
  pc.spooler ||= 'on';
  const out = h('div', { class: 'pl-out' });
  const ctx = h('div', { class: 'ctxmenu', hidden: true });
  const body = h('div', { class: 'win-body dp', onclick: (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.dp-tile')) ctx.hidden = true; } });
  const devByIp = (ip) => (world.devices || []).find((d) => d.ip === ip && d.online !== false);
  const devOf = (p) => (typeof p.dev === 'string' ? (world.devices || []).find((d) => d.id === p.dev) : p.dev) || null;
  // Où va vraiment le travail ? L'appareil joint par le port, ou null.
  function target(p) {
    if (p.port.type === 'share') { const s = world.servers?.[p.server]; return s && s.reach !== false ? (devOf(p) || { model: '?', brand: '?', ps: true }) : null; }
    if (p.port.type === 'wsd') { const d = devOf(p); return d && d.online !== false && d.proto.wsd ? d : null; }
    const d = devByIp(p.port.host);
    if (!d) return null;
    if (p.port.proto === 'lpr' ? !d.proto.lpd : !d.proto.raw) return null;
    if (p.port.proto !== 'lpr' && +p.port.num !== 9100) return null;
    return d;
  }
  function status(p) {
    if (p.offline) return 'Hors connexion';
    if (p.paused) return 'Suspendue';
    const t = target(p);
    if (!t) return 'Hors connexion';
    if (p.port.type === 'tcp' && p.port.snmp && !t.proto.snmp) return 'Hors connexion';
    if (p.queue.some((d) => d.stuck)) return 'Erreur';
    return p.queue.length ? `${p.queue.length} document(s) dans la file` : 'Prêt';
  }
  const spOn = () => pc.spooler === 'on';

  // ---------- Impression ----------
  const timers = new Map();
  function process(p) {
    if (timers.get(p) || !spOn()) return;
    timers.set(p, setTimeout(() => {
      timers.delete(p);
      if (!spOn() || !p.queue.length || p.paused || p.offline) return draw();
      const t0 = target(p), d = t0 && !(p.port.type === 'tcp' && p.port.snmp && !t0.proto.snmp) ? t0 : null;
      if (!d || p.queue[0].stuck) { if (!p.queue[0].stuck) S.emit('pl-stuck', { printer: p, why: 'offline' }); return draw(); }
      if (driverOf(p.driver)?.crash) { p.queue.shift(); pc.spooler = 'off'; pc.events.unshift({ id: 7031, src: 'Service Control Manager', text: 'Le service Spouleur d’impression s’est arrêté de façon inattendue.' }, { id: 808, src: 'PrintService', text: `Le spouleur d’impression n’a pas pu charger un module : ${driverOf(p.driver).crash} (pilote ${p.driver}).` }); S.emit('pl-crash', { printer: p }); return draw(); }
      if (d.alert && !d.alert.fixed) { p.queue[0].stuck = true; S.emit('pl-stuck', { printer: p, why: 'alert', code: d.alert.code }); return draw(); }
      const doc = p.queue.shift();
      const kind = pageKind(d, p.driver);
      const color = !!(d.color && p.prefs.color === 'color' && kind === 'ok');
      if (d.acct?.on) {
        const a = d.acct.list.find((x) => x.id === p.prefs.code);
        if (!a && d.acct.unknown === 'deny') { put(out, h('div', { class: 'pl-out-msg bad' }, `⛔ ${p.name} : travail refusé (code compte manquant ou inconnu).`)); S.emit('pl-printed', { printer: p, kind: 'refused', doc }); return draw(); }
        if (a) a[color ? 'color' : 'bw'] = (a[color ? 'color' : 'bw'] || 0) + (doc.pages || 1);
      }
      d.counters[color ? 'color' : 'bw'] += doc.pages || 1;
      put(out, h('div', { class: 'pl-out-msg' }, `🖨️ Sorti de ${d.brand} ${d.model} :`), sheet(kind, doc.doc, color));
      if (pc.letWindows) pc.printers.forEach((x) => { x.default = x === p; });
      S.emit('pl-printed', { printer: p, kind, doc, color, dev: d });
      draw(); if (p.queue.length) process(p);
    }, 1100));
  }
  function printDoc(p, doc = { doc: 'Page de test', owner: pc.user, pages: 1, test: true }) {
    p.queue.push({ ...doc });
    S.emit('pl-test', { printer: p, doc });
    if (!spOn()) return msgBox(desk, { title: 'Imprimantes', icon: 'err', text: 'Le service Spouleur d’impression ne s’exécute pas.' });
    draw(); process(p);
  }

  // ---------- Menu d'une imprimante ----------
  function menu(p, anchor) {
    S.emit('pl-menu', { printer: p });
    put(ctx, [['Voir ce qui s’imprime', () => openQueue(p)], ['Définir comme imprimante par défaut', () => setDefault(p)], ['Préférences d’impression…', () => prefsDialog(p)],
      ['Propriétés de l’imprimante…', () => propsDialog(p)], ['Imprimer une page de test', () => printDoc(p)], ['Supprimer le périphérique', () => removeP(p)]]
      .map(([t, run]) => h('button', { onclick: (e) => { e.stopPropagation(); ctx.hidden = true; run(); } }, t)));
    ctx.hidden = false;
    const pr = body.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
    ctx.style.left = `${Math.max(0, Math.min(ar.left - pr.left, pr.width - 240))}px`; ctx.style.top = `${ar.bottom - pr.top + body.scrollTop}px`;
  }
  async function setDefault(p) {
    if (pc.letWindows) {
      if (await msgBox(desk, { title: 'Imprimantes', icon: 'warn', text: 'Si vous définissez cette imprimante comme imprimante par défaut, Windows cessera de gérer votre imprimante par défaut.', buttons: ['OK', 'Annuler'] }) !== 'OK') return;
      pc.letWindows = false; S.emit('pl-letwin', { on: false });
    }
    pc.printers.forEach((x) => { x.default = x === p; });
    draw(); S.emit('pl-default', { printer: p });
  }
  async function removeP(p) {
    if (await msgBox(desk, { title: 'Supprimer le périphérique', icon: 'ask', text: `Voulez-vous vraiment supprimer ce périphérique ?\n${p.name}`, buttons: ['Oui', 'Non'] }) !== 'Oui') return;
    pc.printers = pc.printers.filter((x) => x !== p); tsel = null; draw(); S.emit('pl-removed', { printer: p });
  }

  // ---------- Fenêtres à onglets ----------
  function tabbed(title, tabs, first, onTab) {
    let cur = first || tabs[0][0];
    const bar = h('div', { class: 'tabs wrap pl-tabs' });
    const pane = h('div', { class: 'pl-pane' });
    const draw2 = () => {
      put(bar, tabs.map(([k, t]) => h('span', { class: k === cur ? 'on' : '', onclick: () => { cur = k; onTab?.(k); draw2(); } }, t)));
      put(pane, tabs.find((t) => t[0] === cur)[2]());
    };
    const wrap = h('div', { class: 'win-body dlg-body pl-dlg' }, bar, pane);
    draw2();
    return { el: wrap, redraw: draw2, go: (k) => { cur = k; draw2(); } };
  }

  // ---------- Propriétés de l'imprimante ----------
  function propsDialog(p, first = 'gen') {
    S.emit('pl-props', { printer: p, tab: first });
    let portSel = p.port.name;
    let drvSel = p.driver;
    const portList = () => [...new Map([...pc.printers.map((x) => [x.port.name, x.port]), ...(pc.ports || []).map((x) => [x.name, x]), ['LPT1:', { name: 'LPT1:', type: 'local' }], ['FILE:', { name: 'FILE:', type: 'local' }]]).values()];
    const portDesc = (x) => ({ tcp: 'Port TCP/IP standard', wsd: 'Port WSD', share: 'Port local (partage)', local: 'Port local' }[x.type]);
    const T = tabbed(`Propriétés de ${p.name}`, [
      ['gen', 'Général', () => [h('label', { class: 'ad-f' }, h('span', {}, 'Nom :'), h('b', {}, p.name)), h('div', { class: 'ad-summary' }, `Modèle : ${p.driver}`, h('br'), `Fonctionnalités : ${driverOf(p.driver)?.basic || driverOf(p.driver)?.lang === 'TXT' ? 'impression simple' : 'recto verso, bacs, agrafage selon le modèle'}`, h('br'), `Emplacement : ${p.location || ''}`),
        h('div', { class: 'brow' }, btn('Préférences…', () => prefsDialog(p)), btn('Imprimer une page de test', () => printDoc(p)))]],
      ['share', 'Partage', () => [h('p', { class: 'small' }, p.port.type === 'share' ? `Cette imprimante vient du serveur ${p.server} : c’est lui qui la partage.` : 'Cette imprimante n’est pas partagée. (Sur un PC, on ne partage pas : on passe par le serveur d’impression.)')]],
      ['ports', 'Ports', () => {
        const rows = portList().map((x) => h('label', { class: 'ad-row pl-port' + (x.name === portSel ? ' sel' : '') }, h('span', {}, h('input', { type: 'radio', name: 'pl-port', checked: x.name === portSel, onchange: () => { portSel = x.name; T.redraw(); } }), ' ', x.name), h('span', {}, portDesc(x)), h('span', {}, x.type === 'tcp' ? x.host : x.type === 'wsd' ? (devOf(p)?.model || '') : '')));
        return [h('p', { class: 'small' }, 'Imprimer sur le(s) port(s) suivant(s). Les documents seront imprimés sur le premier port libre coché.'),
          h('div', { class: 'ad-list pl-ports' }, h('div', { class: 'ad-row head pl-port' }, h('span', {}, 'Port'), h('span', {}, 'Description'), h('span', {}, 'Imprimante')), rows),
          h('div', { class: 'brow' }, btn('Ajouter un port…', () => addPortDialog((np) => { portSel = np.name; T.redraw(); })), btn('Configurer le port…', () => { const x = portList().find((y) => y.name === portSel); if (x?.type === 'tcp') cfgPortDialog(x, () => T.redraw()); else msgBox(desk, { title: 'Ports', icon: 'info', text: 'Ce port n’a rien à configurer.' }); }))];
      }],
      ['adv', 'Avancé', () => [h('label', { class: 'ad-f' }, h('span', {}, 'Pilote :'), sel(pc.drivers, drvSel, (x) => { drvSel = x; })), h('div', { class: 'brow' }, btn('Nouveau pilote…', () => driverPicker((d) => { drvSel = d; T.redraw(); })))]],
    ], first, (k) => S.emit('pl-props', { printer: p, tab: k }));
    const apply = () => {
      const port = portList().find((x) => x.name === portSel);
      if (port && port.name !== p.port.name) { p.port = port; S.emit('pl-port-set', { printer: p, port }); }
      if (drvSel !== p.driver) { p.driver = drvSel; S.emit('pl-driver-set', { printer: p, driver: drvSel }); }
      draw(); process(p);
    };
    const close = desk.openDialog(winFrame({ title: `Propriétés de ${p.name}`, dialog: true, onClose: () => close(), body: h('div', {}, T.el, h('div', { class: 'win-body brow end' }, btn('OK', () => { apply(); close(); }, { primary: true }), btn('Annuler', () => close()), btn('Appliquer', apply))) }));
  }
  function addPortDialog(done) {
    const ip = input('', { 'aria-label': 'Nom ou adresse IP de l’imprimante' });
    const close = desk.openDialog(winFrame({ title: 'Assistant Ajout de port d’imprimante TCP/IP standard', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('label', { class: 'ad-f' }, h('span', {}, 'Type de port :'), sel(['Standard TCP/IP Port'], 'Standard TCP/IP Port', () => {})), h('label', { class: 'ad-f' }, h('span', {}, 'Nom ou adresse IP de l’imprimante :'), ip),
        h('div', { class: 'brow end' }, btn('Suivant >', async () => {
          const t = ip.value.trim();
          if (!validIp(t)) return msgBox(desk, { title: 'Ajout de port', icon: 'err', text: 'Entrez une adresse IP valide.' });
          const found = devByIp(t);
          const np = { name: t, type: 'tcp', host: t, proto: 'raw', num: 9100, snmp: true };
          if (!found) { S.emit('pl-port-bad', { ip: t }); if (await msgBox(desk, { title: 'Ajout de port', icon: 'warn', text: `Le périphérique ${t} est introuvable sur le réseau. Ajouter quand même le port ?`, buttons: ['Oui', 'Non'] }) !== 'Oui') return; }
          (pc.ports ||= []).push(np); S.emit('pl-port-added', { port: np, ok: !!found }); close(); done(np);
        }, { primary: true }), btn('Annuler', () => close()))) }));
    ip.focus({ preventScroll: true });
  }
  function cfgPortDialog(port, done) {
    const f = { host: input(port.host), num: input(String(port.num), { inputmode: 'numeric' }) };
    let proto = port.proto, snmp = port.snmp;
    const close = desk.openDialog(winFrame({ title: 'Configurer le moniteur de port TCP/IP standard', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('label', { class: 'ad-f' }, h('span', {}, 'Nom du port :'), h('b', {}, port.name)), h('label', { class: 'ad-f' }, h('span', {}, 'Nom d’imprimante ou adresse IP :'), f.host),
        h('div', { class: 'ad-f' }, h('span', {}, 'Protocole :'), h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'pl-proto', checked: proto === 'raw', onchange: () => { proto = 'raw'; } }), ' Raw'), h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'pl-proto', checked: proto === 'lpr', onchange: () => { proto = 'lpr'; } }), ' LPR')),
        h('label', { class: 'ad-f' }, h('span', {}, 'Paramètres Raw › Numéro de port :'), f.num),
        h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', checked: snmp, onchange: (e) => { snmp = e.target.checked; } }), ' État SNMP activé'),
        h('div', { class: 'brow end' }, btn('OK', () => { Object.assign(port, { host: f.host.value.trim(), num: +f.num.value || 9100, proto, snmp }); close(); S.emit('pl-port-cfg', { port }); draw(); pc.printers.forEach(process); done?.(); }, { primary: true }), btn('Annuler', () => close()))) }));
  }
  function driverPicker(done) {
    let maker = 'Kyocera', name = DRIVERS.find((d) => d.maker === maker).name;
    const list = h('div', { class: 'pl-drvlist' });
    const makers = [...new Set(DRIVERS.map((d) => d.maker))];
    const drawL = () => put(list, h('div', { class: 'pl-cols' },
      h('div', { class: 'ad-list' }, h('div', { class: 'ad-row head c1' }, h('span', {}, 'Fabricant')), makers.map((m) => h('div', { class: 'ad-row c1' + (m === maker ? ' sel' : ''), onclick: () => { maker = m; name = DRIVERS.find((d) => d.maker === m).name; drawL(); } }, h('span', {}, m)))),
      h('div', { class: 'ad-list' }, h('div', { class: 'ad-row head c1' }, h('span', {}, 'Imprimantes')), DRIVERS.filter((d) => d.maker === maker && !d.hide).map((d) => h('div', { class: 'ad-row c1' + (d.name === name ? ' sel' : ''), onclick: () => { name = d.name; drawL(); } }, h('span', {}, d.name))))));
    drawL();
    const close = desk.openDialog(winFrame({ title: 'Installer le pilote d’imprimante', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('p', { class: 'small' }, 'Choisissez le fabricant et le modèle de votre imprimante.'), list,
        h('div', { class: 'brow' }, btn('Windows Update', () => S.coach('Windows Update recharge la liste des pilotes : ici, elle est déjà complète.')), btn('Disque fourni…', () => S.coach('« Disque fourni » sert quand on a téléchargé le pilote du fabricant. Ici, il est déjà dans la liste.'))),
        h('div', { class: 'brow end' }, btn('OK', () => { if (!pc.drivers.includes(name)) { pc.drivers.push(name); S.emit('drv-installed', { driver: name }); } close(); done(name); }, { primary: true }), btn('Annuler', () => close()))) }));
  }

  // ---------- Préférences d'impression ----------
  function prefsDialog(p) {
    const d = driverOf(p.driver) || {};
    const dev = devOf(p) || devByIp(p.port.host);
    const pr = { ...p.prefs };
    const kyo = d.maker === 'Kyocera';
    const basic = d.basic || d.lang === 'TXT';
    const close = desk.openDialog(winFrame({ title: `Préférences d’impression de ${p.name}`, dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' },
        basic ? h('p', { class: 'small warnline' }, 'Ce pilote est un pilote de base : pas de recto verso, pas de choix de bac.') : [
          h('label', { class: 'ad-f' }, h('span', {}, 'Impression recto verso :'), sel([['none', 'Aucun'], ['long', 'Bord long'], ['short', 'Bord court']], pr.duplex, (x) => { pr.duplex = x; })),
          h('label', { class: 'ad-f' }, h('span', {}, 'Source papier :'), sel([['auto', 'Sélection automatique'], ['1', 'Bac 1'], ['mp', 'Bac MF (manuel)']], pr.tray, (x) => { pr.tray = x; })),
          dev?.color || /TASKalfa|Color/.test(p.driver) ? h('label', { class: 'ad-f' }, h('span', {}, 'Mode couleur :'), sel([['color', 'Couleur'], ['bw', 'Noir et blanc']], pr.color, (x) => { pr.color = x; })) : null,
          kyo ? h('div', { class: 'pl-box' }, h('b', {}, 'Comptabilité des travaux'), h('label', { class: 'ad-f' }, h('span', {}, 'ID de compte (code utilisateur) :'), input(pr.code || '', { inputmode: 'numeric', oninput: (e) => { pr.code = e.target.value.trim(); } }))) : null],
        h('div', { class: 'brow end' }, btn('OK', () => { p.prefs = pr; close(); draw(); S.emit('pl-prefs', { printer: p, prefs: pr }); }, { primary: true }), btn('Annuler', () => close()))) }));
  }

  // ---------- File d'attente ----------
  function openQueue(p) {
    if (!spOn()) return msgBox(desk, { title: 'Imprimantes', icon: 'err', text: 'Le service Spouleur d’impression ne s’exécute pas.' });
    S.emit('pl-queue', { printer: p });
    let qsel = null;
    const qctx = h('div', { class: 'ctxmenu', hidden: true });
    const rows = h('div', { class: 'ad-list q-list' });
    const title = h('span');
    const qbody = h('div', { class: 'win-body q-body', onclick: (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.ad-menubar span')) qctx.hidden = true; } },
      h('div', { class: 'ad-menubar' }, h('span', { onclick: (e) => { e.stopPropagation(); qMenu([[`${p.paused ? '✓ ' : ''}Suspendre l’impression`, () => { p.paused = !p.paused; S.emit('pl-pause', { printer: p, paused: p.paused }); qdraw(); draw(); process(p); }], ['Annuler tous les documents', () => cancel(null)], [`${p.offline ? '✓ ' : ''}Utiliser l’imprimante hors connexion`, () => { p.offline = !p.offline; S.emit('pl-offline', { printer: p, offline: p.offline }); qdraw(); draw(); process(p); }], ['Propriétés', () => propsDialog(p)]], e.target); } }, 'Imprimante'),
        h('span', { onclick: (e) => { e.stopPropagation(); if (!qsel) return S.coach('Touche d’abord un document.'); qMenu([['Suspendre'], ['Reprendre', () => { process(p); }], ['Redémarrer', () => { qsel.stuck = false; process(p); qdraw(); }], ['Annuler', () => cancel(qsel)]], e.target); } }, 'Document'), h('span', {}, 'Affichage')),
      rows, qctx);
    function qMenu(items, anchor) {
      put(qctx, items.map(([t, run]) => h('button', { onclick: (e) => { e.stopPropagation(); qctx.hidden = true; (run || (() => S.coach(`« ${t} » ne sert pas ici.`)))(); } }, t)));
      qctx.hidden = false;
      const pr = qbody.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
      qctx.style.left = `${Math.max(0, Math.min(ar.left - pr.left, pr.width - 230))}px`; qctx.style.top = `${ar.bottom - pr.top}px`;
    }
    async function cancel(d) {
      if (await msgBox(desk, { title: 'Imprimantes', icon: 'ask', text: d ? `Voulez-vous vraiment annuler « ${d.doc} » ?` : 'Voulez-vous vraiment annuler tous les documents ?', buttons: ['Oui', 'Non'] }) !== 'Oui') return;
      p.queue = d ? p.queue.filter((x) => x !== d) : [];
      qsel = null; qdraw(); draw(); S.emit('pl-cancel', { printer: p, all: !d }); process(p);
    }
    function qdraw() {
      title.textContent = `${p.name} - ${status(p)}`;
      put(rows, h('div', { class: 'ad-row head q5' }, h('span', {}, 'Nom du document'), h('span', {}, 'État'), h('span', {}, 'Propriétaire'), h('span', {}, 'Pages')),
        p.queue.map((d, i) => h('div', { class: 'ad-row q5' + (qsel === d ? ' sel' : ''), onclick: () => { qsel = d; qdraw(); } }, h('span', { class: 'ad-name' }, h('span', { html: PI.doc }), d.doc), h('span', { class: d.stuck ? 'pm-err' : '' }, d.stuck ? 'Erreur - Impression' : i === 0 && status(p) === 'Hors connexion' ? 'Hors connexion' : i === 0 ? 'Impression' : ''), h('span', {}, d.owner), h('span', {}, String(d.pages || 1)))),
        p.queue.length ? null : h('div', { class: 'ad-empty' }, 'Aucun document en attente.'));
    }
    const close = desk.openDialog(winFrame({ title: '', icon: PI.printer, cls: 'q-win', onClose: () => { qs.delete(qdraw); close(); }, body: qbody }));
    qbody.closest('.win')?.querySelector('.ttl')?.replaceChildren(title);
    qs.add(qdraw); qdraw();
  }
  const qs = new Set();

  // ---------- Assistant « Ajouter une imprimante » ----------
  function addWizard() {
    let page = 0;
    const st = { type: 'auto', ip: '', query: true, driver: null, name: '', def: false };
    const wbody = h('div', { class: 'win-body dlg-body pl-wiz' });
    const close = desk.openDialog(winFrame({ title: 'Ajouter une imprimante', dialog: true, onClose: () => close(), body: wbody }));
    const nav = (next, label = 'Suivant') => h('div', { class: 'brow end' }, btn(label, next, { primary: true }), btn('Annuler', () => close()));
    async function finish(dev, port, via) {
      put(wbody, h('p', {}, '⏳ Installation de l’imprimante…')); await wait(700);
      const p = { name: st.name || dev?.model || st.ip, dev: dev?.id || null, port, driver: st.driver, default: false, prefs: { duplex: 'long', color: 'color', tray: 'auto', code: '' }, queue: [], location: '' };
      if (pc.printers.some((x) => same(x.name, p.name))) p.name += ' (Copie 1)';
      pc.printers.push(p);
      if (!pc.drivers.includes(p.driver)) { pc.drivers.push(p.driver); S.emit('drv-installed', { driver: p.driver }); }
      draw(); S.emit('pl-added', { printer: p, via });
      const def = h('input', { type: 'checkbox' });
      put(wbody, h('h3', {}, `Vous avez correctement ajouté ${p.name}`), h('label', { class: 'wcheck' }, def, ' Définir comme imprimante par défaut'),
        h('div', { class: 'brow' }, btn('Imprimer une page de test', () => printDoc(p))),
        nav(() => { close(); if (def.checked) setDefault(p); }, 'Terminer'));
    }
    async function draw2() {
      S.emit('pl-wiz', { page });
      if (page === 0) {
        put(wbody, h('h3', {}, 'Sélectionner un périphérique à ajouter à ce PC'), h('p', {}, '⏳ Recherche…'));
        await wait(1000);
        const found = (world.devices || []).filter((d) => d.online !== false && d.proto.wsd && !pc.printers.some((p) => p.dev === d.id && p.port.type === 'wsd'));
        put(wbody, h('h3', {}, 'Sélectionner un périphérique à ajouter à ce PC'),
          h('div', { class: 'ad-list' }, found.length ? found.map((d) => h('div', { class: 'ad-row c1', onclick: () => { st.driver = 'Microsoft PCL6 Class Driver'; st.name = `${d.brand} ${d.model}`; finish(d, { name: `WSD-${d.id.slice(-4)}`, type: 'wsd' }, 'wsd'); } }, h('span', { class: 'ad-name' }, h('span', { html: PI.printer }), `${d.brand} ${d.model} (services Web)`))) : h('div', { class: 'ad-empty' }, 'Aucun périphérique trouvé.')),
          h('p', {}, h('a', { onclick: () => { page = 1; draw2(); } }, 'L’imprimante que je veux n’est pas répertoriée')), nav(() => S.coach('Touche une imprimante de la liste, ou le lien « L’imprimante que je veux n’est pas répertoriée ».')));
      } else if (page === 1) {
        let opt = 'ip';
        const r = (k, t) => h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'pl-opt', checked: opt === k, onchange: () => { opt = k; } }), ' ' + t);
        put(wbody, h('h3', {}, 'Rechercher une imprimante par d’autres options'), r('old', 'Mon imprimante est un peu plus ancienne. Aidez-moi à la trouver.'), r('share', 'Sélectionner une imprimante partagée par nom'), r('ip', 'Ajouter une imprimante à l’aide d’une adresse TCP/IP ou d’un nom d’hôte'), r('local', 'Ajouter une imprimante locale ou réseau avec des paramètres manuels'),
          nav(() => { if (opt === 'ip') { page = 2; return draw2(); } S.coach('Ici, on ajoute l’imprimante par son adresse IP : 3ᵉ choix.'); }));
      } else if (page === 2) {
        const ip = input(st.ip, { 'aria-label': 'Nom d’hôte ou adresse IP', oninput: (e) => { st.ip = e.target.value.trim(); portIn.value = st.ip; } });
        const portIn = input(st.ip, { 'aria-label': 'Nom du port' });
        const q = h('input', { type: 'checkbox', checked: st.query, onchange: (e) => { st.query = e.target.checked; } });
        put(wbody, h('h3', {}, 'Taper un nom d’hôte ou une adresse IP'), h('label', { class: 'ad-f' }, h('span', {}, 'Type de périphérique :'), sel([['auto', 'Détection automatique'], ['tcp', 'Périphérique TCP/IP'], ['wsd', 'Périphérique de services Web']], st.type, (x) => { st.type = x; })),
          h('label', { class: 'ad-f' }, h('span', {}, 'Nom d’hôte ou adresse IP :'), ip), h('label', { class: 'ad-f' }, h('span', {}, 'Nom du port :'), portIn), h('label', { class: 'wcheck' }, q, ' Interroger l’imprimante et sélectionner automatiquement le pilote à utiliser'),
          nav(async () => {
            if (!st.ip) return msgBox(desk, { title: 'Ajouter une imprimante', icon: 'err', text: 'Entrez un nom d’hôte ou une adresse IP.' });
            put(wbody, h('p', {}, '⏳ Détection du port TCP/IP…')); await wait(900);
            const dev = devByIp(st.ip);
            if (!dev) { S.emit('pl-ip-bad', { ip: st.ip }); page = 2; draw2(); return msgBox(desk, { title: 'Ajouter une imprimante', icon: 'err', text: `Aucune imprimante ne répond à ${st.ip}.` }); }
            st.dev = dev;
            st.portObj = st.type === 'wsd' ? { name: `WSD-${dev.id.slice(-4)}`, type: 'wsd' } : { name: portIn.value.trim() || st.ip, type: 'tcp', host: st.ip, proto: 'raw', num: 9100, snmp: true };
            st.via = st.type === 'wsd' ? 'wsd' : 'tcp';
            if (st.query && pc.drivers.includes(dev.driver)) { st.driver = dev.driver; page = 4; return draw2(); }
            page = 3; draw2();
          }));
        ip.focus({ preventScroll: true });
      } else if (page === 3) {
        const list = h('div');
        let maker = st.dev?.brand || 'Kyocera', name = DRIVERS.find((d) => d.maker === maker)?.name;
        const makers = [...new Set(DRIVERS.map((d) => d.maker))];
        const drawL = () => put(list, h('div', { class: 'pl-cols' },
          h('div', { class: 'ad-list' }, h('div', { class: 'ad-row head c1' }, h('span', {}, 'Fabricant')), makers.map((m) => h('div', { class: 'ad-row c1' + (m === maker ? ' sel' : ''), onclick: () => { maker = m; name = DRIVERS.find((d) => d.maker === m).name; drawL(); } }, h('span', {}, m)))),
          h('div', { class: 'ad-list' }, h('div', { class: 'ad-row head c1' }, h('span', {}, 'Imprimantes')), DRIVERS.filter((d) => d.maker === maker && !d.hide).map((d) => h('div', { class: 'ad-row c1' + (d.name === name ? ' sel' : ''), onclick: () => { name = d.name; drawL(); } }, h('span', {}, d.name))))));
        drawL();
        put(wbody, h('h3', {}, 'Installer le pilote d’imprimante'), h('p', { class: 'small' }, 'Choisissez votre imprimante dans la liste.'), list, nav(() => { st.driver = name; page = 4; draw2(); }));
      } else if (page === 4) {
        const nm = input(st.name || st.dev?.model || '', { oninput: (e) => { st.name = e.target.value; } });
        st.name = nm.value;
        put(wbody, h('h3', {}, 'Taper un nom d’imprimante'), h('p', { class: 'small' }, `Cette imprimante sera installée avec le pilote ${st.driver}.`), h('label', { class: 'ad-f' }, h('span', {}, 'Nom de l’imprimante :'), nm),
          nav(() => { st.name = st.name.trim(); if (!st.name) return msgBox(desk, { title: 'Ajouter une imprimante', icon: 'err', text: 'Entrez un nom.' }); finish(st.dev, st.portObj, st.via); }));
      }
    }
    draw2();
  }

  // ---------- Propriétés du serveur d'impression (printui /s) ----------
  function serverProps(via = 'run') {
    S.emit('pl-srvprops', { tab: 'drv', via });
    let dsel = null;
    const T = tabbed('Propriétés du serveur d’impression', [
      ['forms', 'Formulaires', () => h('p', { class: 'small' }, 'Les formats de papier (A4, A5, Lettre…). Rien à changer ici.')],
      ['ports', 'Ports', () => h('div', { class: 'ad-list' }, [...new Set(pc.printers.map((p) => p.port.name))].map((n) => h('div', { class: 'ad-row c1' }, h('span', {}, n))))],
      ['drv', 'Pilotes', () => [h('div', { class: 'ad-list pl-drv' }, h('div', { class: 'ad-row head pl-d3' }, h('span', {}, 'Nom'), h('span', {}, 'Processeur'), h('span', {}, 'Type')),
        pc.drivers.map((d) => h('div', { class: 'ad-row pl-d3' + (dsel === d ? ' sel' : ''), onclick: () => { dsel = d; T.redraw(); } }, h('span', {}, d), h('span', {}, (pc.driverEnv?.[d] || ['x64']).join(', ')), h('span', {}, 'Type 3 - Mode utilisateur')))),
        h('div', { class: 'brow' }, btn('Ajouter…', () => driverPicker(() => T.redraw())), btn('Supprimer…', () => removeDriver(dsel, () => { dsel = null; T.redraw(); })), btn('Propriétés…', () => S.coach('Les propriétés du pilote : version, fichiers. Rien à changer ici.')))]],
      ['adv', 'Avancé', () => h('p', { class: 'small' }, 'Dossier du spouleur : C:\\Windows\\System32\\spool\\PRINTERS')],
    ], 'drv', (k) => S.emit('pl-srvprops', { tab: k }));
    const close = desk.openDialog(winFrame({ title: 'Propriétés de Serveur d’impression', dialog: true, onClose: () => close(), body: h('div', {}, T.el, h('div', { class: 'win-body brow end' }, btn('Fermer', () => close(), { primary: true }))) }));
  }
  async function removeDriver(d, done) {
    if (!d) return msgBox(desk, { title: 'Pilotes', icon: 'info', text: 'Touche d’abord un pilote dans la liste.' });
    let mode = 'pkg';
    const ans = await new Promise((resolve) => {
      const close = desk.openDialog(winFrame({ title: 'Supprimer le pilote et le package', dialog: true, onClose: () => { close(); resolve(null); },
        body: h('div', { class: 'win-body dlg-body' }, h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'pl-rm', onchange: () => { mode = 'drv'; } }), ' Supprimer uniquement le pilote'), h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'pl-rm', checked: true, onchange: () => { mode = 'pkg'; } }), ' Supprimer le pilote et le package'),
          h('div', { class: 'brow end' }, btn('OK', () => { close(); resolve('ok'); }, { primary: true }), btn('Annuler', () => { close(); resolve(null); }))) }));
    });
    if (!ans) return;
    const users = pc.printers.filter((p) => p.driver === d);
    if (users.length) { S.emit('drv-remove', { driver: d, ok: false, users }); return msgBox(desk, { title: 'Pilotes', icon: 'err', text: `Impossible de supprimer le pilote ${d}.\nLe pilote d’imprimante spécifié est actuellement utilisé (par : ${users.map((p) => p.name).join(', ')}).` }); }
    pc.drivers = pc.drivers.filter((x) => x !== d);
    S.emit('drv-remove', { driver: d, ok: true, mode }); done();
  }

  // ---------- Paramètres › Imprimantes et scanners ----------
  function settings() {
    const cb = h('input', { type: 'checkbox', checked: !!pc.letWindows, onchange: (e) => { pc.letWindows = e.target.checked; S.emit('pl-letwin', { on: pc.letWindows }); } });
    const close = desk.openDialog(winFrame({ title: 'Paramètres › Imprimantes et scanners', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('h3', {}, 'Imprimantes et scanners'), h('label', { class: 'wcheck' }, cb, ' Laisser Windows gérer mon imprimante par défaut'), h('p', { class: 'small' }, 'Quand cette option est activée, l’imprimante par défaut est la dernière que vous avez utilisée.'), h('div', { class: 'brow end' }, btn('Fermer', () => close(), { primary: true }))) }));
  }

  // ---------- La fenêtre ----------
  function draw() {
    qs.forEach((f) => f());
    const tile = (title, sub, onclick, extra = '', icon = BIG) => h('button', { class: 'dp-tile ' + extra, type: 'button', onclick }, h('span', { class: 'dp-ico', html: icon }), h('b', {}, title), sub ? h('small', {}, sub) : null);
    put(body,
      h('div', { class: 'addr' }, '🖨️  › Panneau de configuration › Matériel et audio › Périphériques et imprimantes'),
      h('div', { class: 'pl-bar' }, h('button', { type: 'button', onclick: () => S.coach('« Ajouter un périphérique » sert aux souris, casques Bluetooth… Pour une imprimante : « Ajouter une imprimante ».') }, 'Ajouter un périphérique'), h('button', { type: 'button', onclick: () => addWizard() }, 'Ajouter une imprimante'),
        h('button', { type: 'button', onclick: () => serverProps('bar') }, 'Propriétés du serveur d’impression'), h('button', { type: 'button', onclick: settings }, '⚙ Imprimantes et scanners')),
      !spOn() ? h('div', { class: 'ad-empty pm-down' }, '⛔ Le service Spouleur d’impression ne s’exécute pas : Windows ne peut pas afficher les imprimantes.') : [
        h('div', { class: 'ex-sec' }, `Imprimantes (${pc.printers.length + 1})`),
        h('div', { class: 'dp-grid' },
          pc.printers.map((p) => tile(p.name, (p.server ? `sur ${p.server} · ` : '') + status(p), (e) => { const again = tsel === p; tsel = p; draw(); if (again) menu(p, body.querySelector('.dp-tile.sel')); else S.coach(`${p.name} : ${status(p)}${p.default ? ' · imprimante par défaut (coche verte)' : ''}. Touche encore pour son menu.`); }, (p.default ? 'def' : '') + (tsel === p ? ' sel' : '') + (/Hors|Erreur/.test(status(p)) ? ' off' : ''), BIG + (p.default ? '<span class="dp-def">✔</span>' : ''))),
          tile('Microsoft Print to PDF', null, () => S.coach('Celle-ci est « virtuelle » : elle fabrique un fichier PDF.')))],
      out, ctx);
  }
  const BIG = '<svg width="44" height="44" viewBox="0 0 44 44"><rect x="11" y="3" width="22" height="12" fill="#fff" stroke="#7d8790"/><rect x="3" y="14" width="38" height="18" rx="3" fill="#5b6770"/><rect x="11" y="27" width="22" height="13" fill="#fff" stroke="#7d8790"/><path d="M15 32h14M15 35h10" stroke="#9aa5ae"/><circle cx="35" cy="19" r="1.8" fill="#3ddc72"/></svg>';
  const el = winFrame({ title: 'Périphériques et imprimantes', icon: PI.printer, body });
  draw();
  const app = { id: 'printers', title: 'Périphériques et imprimantes', short: 'Périph. et imprimantes', icon: PI.printer, el, search: ['imprimante', 'imprimantes', 'périphériques', 'peripheriques'], onOpen: () => { tsel = null; draw(); S.emit('dp-open', { printers: pc.printers }); } };
  return { app, attach: (d) => { desk = d; }, refresh: draw, printDoc, process, serverProps, status, target, openQueue, propsDialog, prefsDialog };
}

// ===================================================================================
// 3. Les commandes PowerShell / cmd des imprimantes (branchées sur world.cmds)
//    Évènements : ps-printer { cmd }, spooler { state, via }
// ===================================================================================
export function printCmds({ S, pc, pl }) {
  const pad = (s, n) => String(s).slice(0, n).padEnd(n);
  return async (line, low, io) => {
    const sp = () => pc.spooler === 'on';
    const needSp = () => { if (sp()) return false; io.print('Get-Printer : Le service Spouleur d’impression ne s’exécute pas.\n'); return true; };
    let m;
    if (/^get-printer\b(?!driver|port)/.test(low)) {
      S.emit('ps-printer', { cmd: 'get-printer' }); if (needSp()) return;
      io.print(`\n${pad('Name', 30)} ${pad('ComputerName', 13)} ${pad('Type', 10)} ${pad('DriverName', 36)} ${pad('PortName', 16)} PrinterStatus\n${pad('----', 30)} ${pad('------------', 13)} ${pad('----', 10)} ${pad('----------', 36)} ${pad('--------', 16)} -------------\n`);
      for (const p of pc.printers) io.print(`${pad(p.name, 30)} ${pad(p.server || '', 13)} ${pad(p.server ? 'Connection' : 'Local', 10)} ${pad(p.driver, 36)} ${pad(p.port.name, 16)} ${/Hors/.test(pl.status(p)) ? 'Offline' : p.queue.some((d) => d.stuck) ? 'Error' : 'Normal'}\n`);
      io.print('\n'); return;
    }
    if ((m = line.match(/^get-printjob\s+(?:-printername\s+)?["']?([^"']+)["']?\s*$/i))) {
      const p = pc.printers.find((x) => same(x.name, m[1]));
      S.emit('ps-printer', { cmd: 'get-printjob', printer: p }); if (needSp()) return;
      if (!p) return io.print(`Get-PrintJob : L’imprimante « ${m[1]} » est introuvable.\n`);
      io.print(`\n${pad('Id', 4)} ${pad('ComputerName', 13)} ${pad('PrinterName', 24)} ${pad('DocumentName', 26)} ${pad('SubmittedTime', 20)} JobStatus\n${pad('--', 4)} ${pad('------------', 13)} ${pad('-----------', 24)} ${pad('------------', 26)} ${pad('-------------', 20)} ---------\n`);
      p.queue.forEach((d, i) => io.print(`${pad(i + 2, 4)} ${pad(pc.host, 13)} ${pad(p.name, 24)} ${pad(d.doc, 26)} ${pad('10/12/2026 09:1' + i, 20)} ${d.stuck ? 'Error, Printing' : 'Normal'}\n`));
      io.print('\n'); return;
    }
    if (/^get-printerdriver\b/.test(low)) { S.emit('ps-printer', { cmd: 'get-printerdriver' }); if (needSp()) return; io.print(`\n${pad('Name', 42)} PrinterEnvironment\n${pad('----', 42)} ------------------\n${pc.drivers.flatMap((d) => (pc.driverEnv?.[d] || ['x64']).map((e) => `${pad(d, 42)} Windows ${e}\n`)).join('')}\n`); return; }
    if (/^get-printerport\b/.test(low)) { S.emit('ps-printer', { cmd: 'get-printerport' }); if (needSp()) return; io.print(`\n${pad('Name', 20)} ${pad('Description', 26)} PrinterHostAddress\n${pad('----', 20)} ${pad('-----------', 26)} ------------------\n${[...new Map(pc.printers.map((p) => [p.port.name, p.port])).values()].map((x) => `${pad(x.name, 20)} ${pad(x.type === 'tcp' ? 'Port TCP/IP standard' : x.type === 'wsd' ? 'Port WSD' : 'Port local', 26)} ${x.host || ''}\n`).join('')}\n`); return; }
    if (/^get-service\s+(-name\s+)?spooler\b/.test(low)) { S.emit('ps-printer', { cmd: 'get-service' }); io.print(`\nStatus   Name               DisplayName\n------   ----               -----------\n${sp() ? 'Running' : 'Stopped'}  Spooler            Spouleur d’impression\n\n`); return; }
    if (/^(restart-service|start-service)\s+(-name\s+)?spooler\b/.test(low) || /^net\s+start\s+spooler\b/.test(low)) {
      io.print(low.startsWith('net') ? 'Le service Spouleur d’impression démarre.\n' : 'AVERTISSEMENT : En attente du démarrage du service « Spouleur d’impression (Spooler) »…\n');
      await io.wait(900); pc.spooler = 'on'; if (low.startsWith('net')) io.print('Le service Spouleur d’impression a démarré.\n');
      S.emit('spooler', { state: 'on', via: low.split(' ')[0] }); pl.refresh(); pc.printers.forEach(pl.process); return;
    }
    if (/^(stop-service\s+(-name\s+)?spooler|net\s+stop\s+spooler)\b/.test(low)) { await io.wait(600); pc.spooler = 'off'; io.print(low.startsWith('net') ? 'Le service Spouleur d’impression a été arrêté.\n' : ''); S.emit('spooler', { state: 'off' }); pl.refresh(); return; }
    if (/^get-(eventlog|winevent)\b/.test(low)) {
      S.emit('ps-printer', { cmd: 'events' });
      if (!pc.events.length) return io.print('Aucun événement ne correspond aux critères.\n');
      io.print(`\n${pad('Id', 6)} ${pad('Source', 26)} Message\n${pad('--', 6)} ${pad('------', 26)} -------\n${pc.events.map((e) => `${pad(e.id, 6)} ${pad(e.src, 26)} ${e.text}\n`).join('')}\n`); return;
    }
    if (/^printui(\.exe)?\s+\/s\b/.test(low)) { pl.serverProps('cmd'); return; }
    return false;
  };
}

// ===================================================================================
// 4. L'envoi des scans : vers un dossier partagé (SMB) ou par e-mail (SMTP)
//    world.smb = { servers: { 'SRV-FS01': { ip, smb1: false, shares: { Scans: { write: ['scan'] } } } }, accounts: { scan: { pass, expired, enabled } } }
//    world.smtp = { host: 'smtp.office365.com', port: 587, sec: 'starttls', boxes: { 'scan@x': { pass, smtpAuth } } }
//    Renvoie { ok, code, text }
// ===================================================================================
export function sendScan(dev, c, world) {
  if (c.smb) {
    if (!dev.proto.smb) return { ok: false, code: '1105', text: 'Le protocole SMB (envoi) est désactivé sur le copieur.' };
    const S2 = world.smb || { servers: {}, accounts: {} };
    const srvName = Object.keys(S2.servers).find((n) => same(n, c.smb.host) || same(S2.servers[n].ip, c.smb.host) || same(`${n}.entreprise.local`, c.smb.host));
    const srv = S2.servers[srvName];
    if (!srv || +c.smb.port !== 445) return { ok: false, code: '2101', text: 'Échec de la connexion : hôte introuvable ou port fermé.' };
    if (dev.smbMax === 1 && !srv.smb1) return { ok: false, code: '2101', text: 'Échec de la connexion : le serveur refuse le protocole SMB utilisé (SMBv1).' };
    const share = Object.keys(srv.shares).find((n) => same(n, String(c.smb.path).replace(/^[\\/]+/, '').split(/[\\/]/)[0]));
    const acc = S2.accounts[String(c.smb.user).replace(/^.*\\/, '').toLowerCase()];
    if (!share || !acc || acc.pass !== c.smb.pass || acc.enabled === false) return { ok: false, code: '1102', text: 'Échec de connexion : chemin introuvable, ou nom d’utilisateur / mot de passe refusé.' };
    if (acc.expired) return { ok: false, code: '1102', text: 'Échec de connexion : le mot de passe du compte a expiré.' };
    if (!srv.shares[share].write.some((w) => same(w, String(c.smb.user).replace(/^.*\\/, '')))) return { ok: false, code: '1103', text: 'Accès refusé : pas le droit d’écrire dans ce dossier.' };
    return { ok: true, text: `Envoyé dans \\\\${srvName}\\${share}` };
  }
  if (!dev.proto.smtp) return { ok: false, code: '1105', text: 'Le protocole SMTP (envoi d’e-mail) est désactivé sur le copieur.' };
  const W = world.smtp || {};
  const s = dev.smtp;
  if (!s.host || !same(s.host, W.host)) return { ok: false, code: '1101', text: 'Serveur SMTP introuvable.' };
  if (+s.port !== +W.port || s.sec !== W.sec) return { ok: false, code: '2101', text: 'Connexion au serveur SMTP refusée (port ou sécurité).' };
  const box = W.boxes?.[String(s.user).toLowerCase()];
  if (!s.auth || !box || box.pass !== s.pass) return { ok: false, code: '1102', text: 'Authentification SMTP refusée (nom d’utilisateur ou mot de passe).' };
  if (box.smtpAuth === false) return { ok: false, code: '1102', text: 'Authentification SMTP refusée : SMTP authentifié désactivé pour cette boîte aux lettres.' };
  if (!same(s.from, s.user)) return { ok: false, code: '1102', text: 'Envoi refusé : l’adresse de l’expéditeur n’est pas celle du compte (SendAsDenied).' };
  return { ok: true, text: `E-mail envoyé à ${c.mail}` };
}

// ===================================================================================
// 5. Le copieur : écran tactile
//    Évènements : kp-home, kp-login { ok, id }, kp-copy { ok, color, acct }, kp-send { ok, code, contact }, kp-status,
//    kp-statuspage, kp-alert-step { step, done }, kp-toner { ok, ref }
// ===================================================================================
export function copierPanel({ S, dev, world }) {
  let screen = 'home', login = null, code = '', picked = null, msg = null;
  const lcd = h('div', { class: 'kp-screen' });
  const tile = (ic, t, run, cls = '') => h('button', { class: 'kp-tile ' + cls, type: 'button', onclick: run }, h('span', {}, ic), h('b', {}, t));
  const back = () => h('button', { class: 'kp-back', type: 'button', onclick: () => { screen = 'home'; msg = null; draw(); } }, '‹ Accueil');
  function draw() {
    const top = h('div', { class: 'kp-top' }, h('span', {}, `${dev.brand} ${dev.model}`), h('span', {}, login ? `👤 ${login.name}` : ''), h('span', {}, new Date().toTimeString().slice(0, 5)));
    if (dev.alert && !dev.alert.fixed) {
      const a = dev.alert, step = a.steps[a.done || 0];
      return put(lcd, top, h('div', { class: 'kp-alert' }, h('b', {}, `⚠ ${a.code}`), h('p', {}, a.text),
        a.ask ? h('div', { class: 'kp-grid' }, a.ask.map((r) => tile('📦', r, () => { const ok = r === a.right; S.emit('kp-toner', { ok, ref: r }); if (ok) { a.fixed = true; dev.toner.K = 100; S.coach('Le bon toner ✓ Le copieur est prêt.'); } else S.coach(`${r} ne va pas dans ce modèle. Regarde la référence affichée sur l’écran.`); draw(); })))
          : h('div', { class: 'kp-steps' }, a.steps.map((s, i) => h('div', { class: i < (a.done || 0) ? 'done' : i === (a.done || 0) ? 'now' : '' }, `${i < (a.done || 0) ? '✓' : `${i + 1}.`} ${s}`)),
            h('button', { class: 'kp-go', type: 'button', onclick: () => { a.done = (a.done || 0) + 1; S.emit('kp-alert-step', { step, done: a.done }); if (a.done >= a.steps.length) { a.fixed = true; S.coach('Message effacé ✓ Le copieur est prêt.'); } draw(); } }, `✔ ${step} : fait`))));
    }
    if (dev.acct.on && !login && screen !== 'status') {
      return put(lcd, top, h('div', { class: 'kp-login' }, h('b', {}, 'Saisir l’ID de compte'), h('div', { class: 'kp-code' }, code.replace(/./g, '•') || '_'),
        h('div', { class: 'kp-pad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].map((k) => h('button', { type: 'button', onclick: () => {
          if (k === '⌫') code = code.slice(0, -1);
          else if (k === 'OK') { const a = dev.acct.list.find((x) => x.id === code); S.emit('kp-login', { ok: !!a, id: code }); if (a) login = a; else S.coach('ID de compte inconnu.'); code = ''; }
          else if (code.length < 8) code += k;
          draw();
        } }, k)))));
    }
    if (screen === 'home') return put(lcd, top, h('div', { class: 'kp-grid' }, tile('📄', 'Copie', () => { screen = 'copy'; draw(); }), dev.mfp ? tile('📤', 'Envoyer', () => { screen = 'send'; picked = null; msg = null; draw(); }) : null, tile('📊', 'État / Annul. tâche', () => { screen = 'status'; S.emit('kp-status'); draw(); }), login ? tile('🚪', 'Déconnexion', () => { login = null; draw(); }) : null));
    if (screen === 'copy') {
      const color = dev.color && dev.copyColor !== 'bw';
      return put(lcd, top, back(), h('div', { class: 'kp-copy' }, h('div', {}, `Sélection couleur : ${{ auto: 'Couleur auto', color: 'Couleur', bw: 'Noir et blanc' }[dev.copyColor]}`), h('div', {}, 'Recto verso : 1 face › 1 face'), msg ? h('p', { class: 'kp-msg ' + (msg.ok ? 'ok' : 'bad') }, msg.text) : null,
        h('button', { class: 'kp-go', type: 'button', onclick: () => {
          const lim = login?.colorLimit;
          if (color && login && lim !== undefined && lim !== '' && (lim === 'deny' || (+lim <= (login.color || 0)))) { msg = { ok: false, text: 'Restriction : limite de copies couleur atteinte pour ce compte.' }; S.emit('kp-copy', { ok: false, color, acct: login }); return draw(); }
          dev.counters[color ? 'color' : 'bw'] += 1; if (login) login[color ? 'color' : 'bw'] = (login[color ? 'color' : 'bw'] || 0) + 1;
          msg = { ok: true, text: `Copie terminée (${color ? 'couleur' : 'noir et blanc'}).` }; S.emit('kp-copy', { ok: true, color, acct: login }); draw();
        } }, '◆ Départ')));
    }
    if (screen === 'send') {
      return put(lcd, top, back(), h('div', { class: 'kp-send' }, h('b', {}, 'Destination (carnet d’adresses)'),
        dev.book.length ? h('div', { class: 'kp-list' }, dev.book.map((c) => h('button', { class: picked === c ? 'on' : '', type: 'button', onclick: () => { picked = c; msg = null; draw(); } }, c.smb ? '📁 ' : '✉️ ', c.name))) : h('p', {}, 'Le carnet d’adresses est vide.'),
        msg ? h('p', { class: 'kp-msg ' + (msg.ok ? 'ok' : 'bad') }, msg.ok ? `✔ ${msg.text}` : `Erreur d’envoi ${msg.code} : ${msg.text}`) : null,
        h('button', { class: 'kp-go', type: 'button', disabled: !picked, onclick: async () => {
          msg = { ok: true, text: 'Numérisation… envoi en cours' }; draw(); await wait(900);
          const r = sendScan(dev, picked, world);
          msg = r; dev.log.unshift({ t: new Date().toTimeString().slice(0, 5), dest: picked.name, ok: r.ok, code: r.code || '', text: r.text });
          S.emit('kp-send', { ...r, contact: picked }); draw();
        } }, '◆ Départ')));
    }
    if (screen === 'status') {
      return put(lcd, top, back(), h('div', { class: 'kp-status' }, h('b', {}, 'État du périphérique'), Object.entries(dev.toner).map(([k, v]) => h('div', { class: 'kp-toner' }, h('span', {}, { K: 'Noir', C: 'Cyan', M: 'Magenta', Y: 'Jaune' }[k]), h('i', { style: `--v:${v}%` }), h('span', {}, `${v} %`))),
        h('div', {}, `Adresse IP : ${dev.ip}`), h('div', {}, `Compteur N&B : ${dev.counters.bw} · couleur : ${dev.counters.color}`),
        h('button', { class: 'kp-go', type: 'button', onclick: () => { S.emit('kp-statuspage'); msg = { ok: true }; draw(); } }, '🖨️ Imprimer la page d’état'),
        msg?.ok ? h('div', { class: 'pl-sheet ok' }, h('b', {}, 'Page d’état'), h('div', {}, `${dev.model} · S/N ${dev.serial}`), h('div', {}, `IP ${dev.ip} · masque ${dev.mask} · passerelle ${dev.gw}`), h('div', {}, `RAW 9100 ${dev.proto.raw ? 'activé' : 'désactivé'} · LPD ${dev.proto.lpd ? 'activé' : 'désactivé'} · IPP ${dev.proto.ipp ? 'activé' : 'désactivé'} · SNMP ${dev.proto.snmp ? 'activé' : 'désactivé'}`)) : null));
    }
  }
  draw();
  const el = h('div', { class: 'kp' }, h('div', { class: 'kp-body' }, lcd, h('div', { class: 'kp-hard' }, h('button', { type: 'button', onclick: () => { screen = 'home'; msg = null; S.emit('kp-home'); draw(); } }, '⌂ Accueil'), h('button', { type: 'button', onclick: () => { login = null; code = ''; draw(); } }, '🔑 Déconnexion'))),
    h('div', { class: 'pp-sticker' }, h('b', {}, `🏷️ Étiquette ${dev.mfp ? 'du copieur' : 'de l’imprimante'}`), h('div', {}, `S/N : ${dev.serial}`), dev.mac ? h('div', {}, `MAC : ${dev.mac}`) : null, h('div', {}, `Page web : identifiants d’usine ${dev.admin.user} / ${dev.admin.pass}`)),
    h('p', { class: 'pp-tip' }, 'C’est l’écran tactile du copieur : touche ses boutons.'));
  return { el, refresh: draw, logout: () => { login = null; draw(); } };
}

// ===================================================================================
// 6. La page web du copieur / de l'imprimante Kyocera (« Command Center »)
//    sections : ['home', 'net', 'proto', 'acct', 'book', 'mail', 'dev', 'log'] (celles qu'on montre)
//    Évènements : kx-login { ok }, kx-page { page }, kx-net { cfg, ok }, kx-proto { proto }, kx-acct { acct }, kx-book { book },
//    kx-smtp { smtp }, kx-test { kind, ok, code }, kx-copydef { value }, kx-lost
// ===================================================================================
export function kyoEws({ S, dev, world, sections = ['home', 'net', 'proto'], validate = () => null }) {
  const el = h('div', { class: 'ews kx' });
  let page = 'home', logged = false, lost = false, flash = '';
  const NAV = { home: 'Accueil', net: 'Réseau › TCP/IP', proto: 'Réseau › Protocoles', acct: 'Gestion › Comptabilité des tâches', book: 'Carnet d’adresses', mail: 'Fonctions › E-mail (SMTP)', dev: 'Périphérique › Copie', log: 'Journal des tâches' };
  const ok = (t) => { flash = t; };
  const loginForm = () => {
    const u = input('', { 'aria-label': 'Nom d’utilisateur' }), pw = input('', { type: 'password', 'aria-label': 'Mot de passe' });
    const m = h('p', { class: 'ews-err' });
    return h('form', { class: 'ews-login', onsubmit: (e) => { e.preventDefault(); const good = same(u.value, dev.admin.user) && pw.value === dev.admin.pass; S.emit('kx-login', { ok: good }); if (good) { logged = true; draw(); } else m.textContent = 'Nom d’utilisateur ou mot de passe incorrect.'; } },
      h('h3', {}, 'Connexion administrateur'), h('label', { class: 'ad-f' }, h('span', {}, 'Nom d’utilisateur :'), u), h('label', { class: 'ad-f' }, h('span', {}, 'Mot de passe :'), pw), m, h('button', { class: 'ews-btn', type: 'submit' }, 'Connexion'));
  };
  const save = (fn) => h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: fn }, 'Envoyer'), h('button', { class: 'ews-btn sec', type: 'button', onclick: () => { flash = ''; draw(); } }, 'Réinitialiser'));
  const check = (label, get, set) => h('label', { class: 'wcheck kx-sw' }, h('input', { type: 'checkbox', checked: get(), onchange: (e) => set(e.target.checked) }), ' ' + label);
  function pHome() {
    return [h('h3', {}, 'État du périphérique'), dev.alert && !dev.alert.fixed ? h('p', { class: 'pm-err' }, `⚠ ${dev.alert.code} : ${dev.alert.text}`) : h('p', { class: 'ews-ok' }, '● Prêt'),
      h('div', { class: 'ews-kv' }, h('span', {}, 'Modèle'), h('span', {}, dev.model), h('span', {}, 'N° de série'), h('span', {}, dev.serial), h('span', {}, 'Adresse IP'), h('span', {}, dev.ip), h('span', {}, 'Nom d’hôte'), h('span', {}, dev.host)),
      h('h3', {}, 'Consommables'), Object.entries(dev.toner).map(([k, v]) => h('div', { class: 'kp-toner' }, h('span', {}, `${{ K: 'Noir', C: 'Cyan', M: 'Magenta', Y: 'Jaune' }[k]} (${dev.toner && dev.color ? dev.tonerRef?.[k] || `${MODELS[dev.key]?.toner || ''}${k}` : MODELS[dev.key]?.toner || ''})`), h('i', { style: `--v:${v}%` }), h('span', {}, `${v} %`))),
      h('h3', {}, 'Compteurs'), h('div', { class: 'ews-kv' }, h('span', {}, 'Total noir et blanc'), h('b', {}, String(dev.counters.bw)), dev.color ? [h('span', {}, 'Total couleur'), h('b', {}, String(dev.counters.color))] : null)];
  }
  function pNet() {
    let mode = dev.mode;
    const f = { ip: input(dev.ip), mask: input(dev.mask), gw: input(dev.gw), dns: input(dev.dns || '') };
    const m = h('p', { class: 'ews-err' });
    return [h('h3', {}, 'TCP/IP › IPv4'), h('div', { class: 'ews-radios' }, ['dhcp', 'manual'].map((k) => h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'kx-mode', checked: mode === k, onchange: () => { mode = k; } }), k === 'dhcp' ? ' DHCP (automatique)' : ' Manuelle (adresse fixe)'))),
      [['Adresse IP', f.ip], ['Masque de sous-réseau', f.mask], ['Passerelle par défaut', f.gw], ['Serveur DNS', f.dns]].map(([t, x]) => h('label', { class: 'ad-f' }, h('span', {}, t + ' :'), x)), m,
      save(async () => {
        const cfg = { mode, ip: f.ip.value.trim(), mask: f.mask.value.trim(), gw: f.gw.value.trim(), dns: f.dns.value.trim() };
        if (mode === 'manual' && ![cfg.ip, cfg.mask, cfg.gw].every(validIp)) { m.textContent = 'Adresse non valide.'; return S.emit('kx-net', { cfg, ok: false }); }
        const err = validate(cfg); S.emit('kx-net', { cfg, ok: !err, err });
        if (err) { m.textContent = 'Les réglages n’ont pas été appliqués.'; return; }
        const old = dev.ip; Object.assign(dev, mode === 'manual' ? cfg : { mode });
        put(el, h('div', { class: 'ews-wait' }, '⏳ Redémarrage de la carte réseau…')); await wait(1100);
        if (dev.ip !== old) { if (world?.hosts) { delete world.hosts[old]; addDevicesToWorld(world, [dev]); } lost = true; S.emit('kx-lost', { old, ip: dev.ip }); }
        draw();
      })];
  }
  function pProto() {
    const p = { ...dev.proto }; let v1 = dev.smbMax === 1;
    const rows = [['raw', 'Impression RAW (port 9100)'], ['lpd', 'LPD (port 515)'], ['ipp', 'IPP (port 631)'], ['ipps', 'IPP sur SSL (port 443)'], ['wsd', 'Impression WSD (services Web)'], ['snmp', 'SNMPv1/v2c (état de l’imprimante)'], ['smb', 'SMB (envoi vers dossier)'], ['smtp', 'SMTP (envoi d’e-mail)']];
    return [h('h3', {}, 'Protocoles'), h('div', { class: 'kx-list' }, rows.map(([k, t]) => check(t, () => p[k], (x) => { p[k] = x; }))),
      dev.smbOld ? h('label', { class: 'ad-f' }, h('span', {}, 'Version SMB du client :'), sel([['1', 'SMBv1 seulement'], ['2', 'SMBv2 / SMBv3']], v1 ? '1' : '2', (x) => { v1 = x === '1'; })) : null,
      save(() => { dev.proto = p; dev.smbMax = v1 ? 1 : 2; ok('Réglages enregistrés ✓'); S.emit('kx-proto', { proto: p, smbMax: dev.smbMax }); draw(); })];
  }
  function pAcct() {
    const A = dev.acct;
    let edit = null;
    const box = h('div');
    const drawA = () => put(box,
      check('Comptabilité des tâches activée', () => A.on, (x) => { A.on = x; S.emit('kx-acct', { acct: A, what: 'on' }); }),
      h('label', { class: 'ad-f' }, h('span', {}, 'Travaux sans ID de compte (inconnus) :'), sel([['allow', 'Autoriser'], ['deny', 'Refuser']], A.unknown, (x) => { A.unknown = x; S.emit('kx-acct', { acct: A, what: 'unknown' }); })),
      h('div', { class: 'ad-list kx-accts' }, h('div', { class: 'ad-row head kx-a4' }, h('span', {}, 'ID de compte'), h('span', {}, 'Nom'), h('span', {}, 'Limite couleur'), h('span', {}, 'Compteurs N&B / couleur')),
        A.list.map((a) => h('div', { class: 'ad-row kx-a4' + (edit === a ? ' sel' : ''), onclick: () => { edit = a; drawA(); } }, h('span', {}, a.id), h('span', {}, a.name), h('span', {}, a.colorLimit === 'deny' ? 'Refuser' : a.colorLimit ? `${a.colorLimit} pages` : 'Sans limite'), h('span', {}, `${a.bw || 0} / ${a.color || 0}`)))),
      h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: () => { edit = { id: '', name: '', colorLimit: '', bw: 0, color: 0, isNew: true }; drawA(); } }, '＋ Ajouter un compte')),
      edit ? (() => {
        const f = { id: input(edit.id, { inputmode: 'numeric' }), name: input(edit.name) };
        let lim = edit.colorLimit === 'deny' ? 'deny' : edit.colorLimit ? 'n' : 'none';
        const n = input(edit.colorLimit && edit.colorLimit !== 'deny' ? String(edit.colorLimit) : '', { inputmode: 'numeric' });
        return h('div', { class: 'pl-box' }, h('b', {}, edit.isNew ? 'Nouveau compte' : `Compte ${edit.name}`), h('label', { class: 'ad-f' }, h('span', {}, 'ID de compte (1 à 8 chiffres) :'), f.id), h('label', { class: 'ad-f' }, h('span', {}, 'Nom du compte :'), f.name),
          h('label', { class: 'ad-f' }, h('span', {}, 'Restriction couleur (copie + impression) :'), sel([['none', 'Sans limite'], ['n', 'Limite de pages'], ['deny', 'Refuser l’utilisation']], lim, (x) => { lim = x; })), h('label', { class: 'ad-f' }, h('span', {}, 'Limite (pages couleur) :'), n),
          h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: () => {
            const id = f.id.value.trim();
            if (!/^\d{1,8}$/.test(id)) return S.coach('L’ID de compte : de 1 à 8 chiffres.');
            if (A.list.some((x) => x !== edit && x.id === id)) return S.coach('Cet ID est déjà utilisé par un autre compte.');
            const val = { id, name: f.name.value.trim(), colorLimit: lim === 'deny' ? 'deny' : lim === 'n' ? (+n.value || '') : '' };
            if (edit.isNew) A.list.push({ ...val, bw: 0, color: 0 }); else Object.assign(edit, val);
            edit = null; S.emit('kx-acct', { acct: A, what: 'list' }); drawA();
          } }, 'Enregistrer'), !edit.isNew ? h('button', { class: 'ews-btn sec', type: 'button', onclick: () => { A.list = A.list.filter((x) => x !== edit); edit = null; S.emit('kx-acct', { acct: A, what: 'del' }); drawA(); } }, 'Supprimer') : null));
      })() : null);
    drawA();
    return [h('h3', {}, 'Comptabilité des tâches'), h('p', { class: 'small' }, 'Chaque service a son ID de compte : le copieur compte ses copies et impressions, et peut les limiter.'), box];
  }
  function pBook() {
    let edit = null, test = null;
    const box = h('div');
    const drawB = () => put(box,
      h('div', { class: 'ad-list' }, h('div', { class: 'ad-row head kx-b3' }, h('span', {}, 'Nom'), h('span', {}, 'E-mail'), h('span', {}, 'Dossier (SMB)')),
        dev.book.map((c) => h('div', { class: 'ad-row kx-b3' + ((edit?._orig || edit) === c ? ' sel' : ''), onclick: () => { edit = c; test = null; drawB(); } }, h('span', {}, c.name), h('span', {}, c.mail || ''), h('span', {}, c.smb ? `\\\\${c.smb.host}\\${c.smb.path}` : '')))),
      h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: () => { edit = { name: '', mail: '', isNew: true }; test = null; drawB(); } }, '＋ Ajouter un contact')),
      edit ? (() => {
        const s = edit.smb || { host: '', path: '', port: '445', user: '', pass: '' };
        const f = { name: input(edit.name), mail: input(edit.mail || '', { type: 'email' }), host: input(s.host), path: input(s.path), port: input(String(s.port), { inputmode: 'numeric' }), user: input(s.user), pass: input(s.pass, { type: 'password' }) };
        const collect = () => ({ name: f.name.value.trim(), mail: f.mail.value.trim(), smb: f.host.value.trim() ? { host: f.host.value.trim(), path: f.path.value.trim(), port: f.port.value.trim() || '445', user: f.user.value.trim(), pass: f.pass.value } : null });
        return h('div', { class: 'pl-box' }, h('b', {}, edit.isNew ? 'Nouveau contact' : `Contact ${edit.name}`), h('label', { class: 'ad-f' }, h('span', {}, 'Nom :'), f.name), h('label', { class: 'ad-f' }, h('span', {}, 'Adresse e-mail :'), f.mail),
          h('b', {}, 'Dossier (SMB)'), [['Nom d’hôte', f.host], ['Chemin d’accès (partage)', f.path], ['Port', f.port], ['Nom d’utilisateur de connexion', f.user], ['Mot de passe de connexion', f.pass]].map(([t, x]) => h('label', { class: 'ad-f' }, h('span', {}, t + ' :'), x)),
          test ? h('p', { class: 'kp-msg ' + (test.ok ? 'ok' : 'bad') }, test.ok ? '✔ Test de connexion : OK' : `✖ Erreur ${test.code} : ${test.text}`) : null,
          h('div', { class: 'brow' }, h('button', { class: 'ews-btn sec', type: 'button', onclick: () => { const c = collect(); if (!c.smb) return S.coach('Remplis d’abord le dossier (SMB).'); test = sendScan(dev, c, world); edit = { ...c, isNew: edit.isNew, _orig: edit._orig || edit }; S.emit('kx-test', { kind: 'smb', ...test }); drawB(); } }, 'Test'),
            h('button', { class: 'ews-btn', type: 'button', onclick: () => { const c = collect(); if (!c.name) return S.coach('Donne un nom au contact.'); if (edit.isNew) dev.book.push(c); else Object.assign(edit._orig || edit, c); edit = null; test = null; S.emit('kx-book', { book: dev.book }); drawB(); } }, 'Enregistrer'),
            !edit.isNew ? h('button', { class: 'ews-btn sec', type: 'button', onclick: () => { dev.book = dev.book.filter((x) => x !== (edit._orig || edit)); edit = null; S.emit('kx-book', { book: dev.book }); drawB(); } }, 'Supprimer') : null));
      })() : null);
    drawB();
    return [h('h3', {}, 'Carnet d’adresses'), box];
  }
  function pMail() {
    const s = dev.smtp;
    const f = { host: input(s.host), port: input(String(s.port), { inputmode: 'numeric' }), user: input(s.user), pass: input(s.pass, { type: 'password' }), from: input(s.from) };
    let sec = s.sec, auth = s.auth;
    const res = h('div');
    const collect = () => ({ host: f.host.value.trim(), port: f.port.value.trim(), sec, auth, user: f.user.value.trim(), pass: f.pass.value, from: f.from.value.trim() });
    return [h('h3', {}, 'E-mail › Protocole SMTP'), h('label', { class: 'ad-f' }, h('span', {}, 'Nom du serveur SMTP :'), f.host), h('label', { class: 'ad-f' }, h('span', {}, 'Numéro de port SMTP :'), f.port),
      h('label', { class: 'ad-f' }, h('span', {}, 'Sécurité SMTP :'), sel([['none', 'Désactivé'], ['ssl', 'SSL/TLS'], ['starttls', 'STARTTLS']], sec, (x) => { sec = x; })),
      check('Authentification SMTP', () => auth, (x) => { auth = x; }), h('label', { class: 'ad-f' }, h('span', {}, 'Nom d’utilisateur de connexion :'), f.user), h('label', { class: 'ad-f' }, h('span', {}, 'Mot de passe de connexion :'), f.pass),
      h('label', { class: 'ad-f' }, h('span', {}, 'Adresse de l’expéditeur :'), f.from), res,
      h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: () => { Object.assign(dev.smtp, collect()); S.emit('kx-smtp', { smtp: dev.smtp }); ok('Réglages SMTP enregistrés ✓'); draw(); } }, 'Envoyer'),
        h('button', { class: 'ews-btn sec', type: 'button', onclick: () => { const saved = { ...dev.smtp }; Object.assign(dev.smtp, collect()); const r = sendScan(dev, { mail: dev.smtp.from }, world); Object.assign(dev.smtp, saved); S.emit('kx-test', { kind: 'smtp', ...r }); put(res, h('p', { class: 'kp-msg ' + (r.ok ? 'ok' : 'bad') }, r.ok ? '✔ Test : e-mail de test envoyé' : `✖ Erreur ${r.code} : ${r.text}`)); } }, 'Test'))];
  }
  function pDev() {
    let v = dev.copyColor;
    return [h('h3', {}, 'Copie › Réglages par défaut'), h('label', { class: 'ad-f' }, h('span', {}, 'Sélection couleur (par défaut) :'), sel([['auto', 'Couleur auto'], ['color', 'Couleur'], ['bw', 'Noir et blanc']], v, (x) => { v = x; })),
      save(() => { dev.copyColor = v; ok('Enregistré ✓'); S.emit('kx-copydef', { value: v }); draw(); })];
  }
  function pLog() {
    return [h('h3', {}, 'Journal des tâches (envoi)'), dev.log.length ? h('div', { class: 'ad-list' }, h('div', { class: 'ad-row head kx-l4' }, h('span', {}, 'Heure'), h('span', {}, 'Destination'), h('span', {}, 'Résultat'), h('span', {}, 'Détail')),
      dev.log.map((l) => h('div', { class: 'ad-row kx-l4' }, h('span', {}, l.t), h('span', {}, l.dest), h('span', { class: l.ok ? '' : 'pm-err' }, l.ok ? 'OK' : `Erreur ${l.code}`), h('span', {}, l.text)))) : h('p', {}, 'Aucune tâche.')];
  }
  const PAGES = { home: pHome, net: pNet, proto: pProto, acct: pAcct, book: pBook, mail: pMail, dev: pDev, log: pLog };
  function draw() {
    if (lost) return put(el, h('div', { class: 'edge-err' }, h('div', { class: 'edge-err-ico' }, '😕'), h('h3', {}, 'Hmmm… impossible d’atteindre cette page'), h('p', {}, 'Le périphérique a changé d’adresse : ouvre la nouvelle.')));
    const head = h('div', { class: 'ews-head' }, h('span', { class: 'ews-logo' }, dev.brand), h('span', {}, h('b', {}, `${dev.brand === 'HP' ? 'Serveur Web intégré (EWS)' : 'Command Center'} · ${dev.model}`), h('br'), h('small', {}, `${dev.host} · ${dev.ip}`)));
    const nav = h('div', { class: 'ews-nav kx-nav' }, sections.map((k) => h('button', { class: k === page ? 'on' : '', type: 'button', onclick: () => { page = k; flash = ''; S.emit('kx-page', { page: k }); draw(); } }, NAV[k])),
      h('span', { class: 'grow' }), logged ? h('button', { type: 'button', onclick: () => { logged = false; draw(); } }, 'Déconnexion') : h('span', { class: 'ews-anon' }, '🔒 Non connecté'));
    const needLogin = page !== 'home' && !logged;
    put(el, head, nav, h('div', { class: 'ews-sec' }, flash ? h('p', { class: 'ews-ok' }, flash) : null, needLogin ? loginForm() : PAGES[page]()));
  }
  draw();
  return { el, isLost: () => lost, reopen() { lost = false; logged = false; page = 'home'; draw(); }, refresh: draw, go: (p) => { page = p; draw(); } };
}
