// Île Imprimantes agrandie : les outils communs des missions (le parc d'appareils, le PC de l'atelier,
// la page web de chaque appareil dans Edge, l'écran du copieur, et les objectifs qui reviennent souvent).
import { h, pick, rint, shuffle } from '../ui.js';
import { netPC, randomMac } from '../sim/netpc.js';
import { edge } from '../sim/browser.js';
import { newDevice, addDevicesToWorld, pcPrinters, printCmds, copierPanel, kyoEws } from '../sim/printlab.js';
import { people, lanNet, officeWorld, PATHS, openObj, deskCoach } from './common.js';
import { machines } from './telephonie-common.js';

export { flow } from './support-common.js';
export { exObj } from './telephonie-common.js';

export const SVCS = [['Comptabilité', 'COMPTA'], ['Ressources humaines', 'RH'], ['Commercial', 'COM'], ['Logistique', 'LOG'], ['Communication', 'COMM'], ['Direction', 'DIR']];
const cleanUrl = (u) => String(u || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');

// Le parc de l'atelier : l'imprimante du bureau (Kyocera ECOSYS), le copieur de l'étage (TASKalfa) et la HP de l'accueil.
export function plVariant(n = 4) {
  const net = lanNet();
  const users = people(n);
  const svcs = shuffle(SVCS);
  const ips = shuffle([20, 21, 22, 23, 24, 25, 26, 27, 28, 29]).map((x) => `${net.net}.${x}`);
  const [svcName, code] = svcs[0];
  return { ...net, users, u: users[0], u2: users[1], svcName, code, svcs, ips, ticket: rint(2100, 4800), host: `PC-${code}-${String(rint(1, 19)).padStart(2, '0')}` };
}
// Fabrique les appareils d'une mission. keys = { office: 'p3145', copier: 'ta2553', hp: 'm404' } (ceux qu'on veut).
export function plDevices(v, keys = { office: 'p3145', copier: 'ta2553', hp: 'm404' }, o = {}) {
  const out = {};
  const sections = { office: ['home', 'net', 'proto'], copier: ['home', 'net', 'proto', 'acct', 'book', 'mail', 'dev', 'log'], hp: ['home', 'net', 'proto'] };
  Object.entries(keys).forEach(([k, key], i) => {
    const d = newDevice(key, { id: k, ip: v.ips[i], gw: v.gw, dns: v.dc, ...(o[k] || {}) });
    d.host = `${d.brand === 'HP' ? 'NPI' : 'KM'}${d.serial.slice(-6)}`;
    d.mac = d.mac || (d.brand === 'HP' ? '3C-D9-2B' : '00-17-C8') + randomMac().slice(8);
    d.sections = o[k]?.sections || sections[k] || ['home', 'net', 'proto'];
    d.where = { office: `du bureau ${v.svcName}`, copier: 'de l’étage', hp: 'de l’accueil' }[k] || '';
    out[k] = d;
  });
  return out;
}
// Une imprimante installée sur le PC (port TCP/IP standard, pilote du modèle).
export function pcPrinter(dev, o = {}) {
  return { name: `${dev.brand} ${dev.model}`, dev: dev.id, port: { name: dev.ip, type: 'tcp', host: dev.ip, proto: 'raw', num: 9100, snmp: true }, driver: dev.driver, default: false, prefs: { duplex: 'long', color: dev.color ? 'color' : 'bw', tray: 'auto', code: '' }, queue: [], location: '', ...o };
}

// Le PC de l'atelier : bureau Windows, « Périphériques et imprimantes », invite de commandes, PowerShell,
// Edge (pages web des appareils), et un onglet par écran d'appareil (panels = ['copier', …]).
export function plDesk({ S, v, devs, printers = [], drivers, panels = [], apps = [], run = {}, sites = [], favorites, validate = {}, pcMod, world: worldMod, label = '🖥️ Ton PC' }) {
  const list = Object.values(devs);
  const pc = { host: v.host, user: 'technicien', mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [], printers, drivers: drivers || [...new Set(printers.map((p) => p.driver))], letWindows: false, spooler: 'on', events: [] };
  pcMod?.(pc);
  const world = officeWorld({ ...v, ip: v.free(100, 199) });
  world.devices = list;
  addDevicesToWorld(world, list);
  worldMod?.(world);
  const pl = pcPrinters({ S, pc, world });
  world.cmds = printCmds({ S, pc, pl });
  const pages = {};
  const devSites = list.filter((d) => d.ip).map((d) => {
    pages[d.id] = kyoEws({ S, dev: d, world, sections: d.sections, validate: validate[d.id] });
    return { id: d.id, title: `${d.brand} ${d.model}`, url: `http://${d.ip}`, el: pages[d.id].el, match: (u) => { const c = cleanUrl(u); if (c !== d.ip) return false; if (pages[d.id].isLost()) pages[d.id].reopen(); return true; } };
  });
  const web = edge({ S, sites: [...devSites, ...sites], favorites: favorites || [{ label: 'Intranet', url: 'intranet.entreprise.local' }] });
  let net = null;
  const runAny = (text) => {
    const t = text.trim();
    if (/^printui(\.exe)?\s+\/s\b/i.test(t)) { pl.serverProps('run'); return true; }
    if (!/^https?:\/\//i.test(t) && !/^\d{1,3}(\.\d{1,3}){3}\/?$/.test(t) && !/^[\w-]+(\.[\w-]+)+\/?$/.test(t)) return false;
    net.desk.show('edge', 'run'); web.go(t, 'run');
    return true;
  };
  net = netPC({ S, pc, world, show: ['cmd', 'ps'], desk: { runAny, run: { 'control printers': 'printers', ...run }, links: { printers: 'printers' } }, extraApps: [web.app, pl.app, ...apps] });
  pl.attach(net.desk);
  const panelEls = {};
  panels.forEach((k) => { panelEls[k] = copierPanel({ S, dev: devs[k], world }); });
  const tabs = panels.length ? machines(S, [{ id: 'pc', label, el: net.el }, ...panels.map((k) => ({ id: k, label: `🖨️ ${devs[k].mfp ? 'Le copieur' : 'L’imprimante'} ${devs[k].where}`, el: panelEls[k].el }))], 'pc') : null;
  tabs?.el.firstChild.addEventListener('click', () => { Object.values(panelEls).forEach((p) => p.refresh()); Object.values(pages).forEach((p) => p.refresh()); }, true);
  S.st.pl = pl;
  return { el: tabs ? tabs.el : net.el, desk: net.desk, web, pl, pc, world, pages, panels: panelEls, tabs };
}

// ---------- Objectifs et conseils ----------
export const openPrinters = () => openObj('printers', '« Périphériques et imprimantes »', PATHS.printers);
export const openPs = () => openObj('ps', 'Windows PowerShell', PATHS.ps);
export const openCmd = () => openObj('cmd', 'l’invite de commandes', PATHS.cmd);
export const ewsOk = (via, route) => (route === 'clic' ? via === 'bar' : via === 'run');
export const PATH_EWS = { goal: 'Ouvrir la page web de l’appareil', clic: ['⊞ Démarrer', 'Microsoft Edge', 'barre d’adresse : http://adresse-IP', 'Entrée'], raccourci: ['⊞ Windows + R', 'taper http://adresse-IP', 'OK'] };
export function ewsObj(id, label = 'sa page web') {
  return {
    text: (v) => (v.route === 'clic' ? `Ouvre ${label} : Edge, puis l’adresse IP dans la barre d’adresse.` : `Ouvre ${label} avec ⊞ Windows + R et l’adresse IP.`),
    solution: (v) => (v.route === 'clic' ? `⊞ Démarrer › Microsoft Edge › barre d’adresse : http://${v.devs?.[id]?.ip || 'adresse-IP'} › Entrée.` : `⊞ Windows + R › http://${v.devs?.[id]?.ip || 'adresse-IP'} › OK.`),
    hints: [(v) => (v.route === 'clic' ? 'Edge est dans le menu Démarrer. La barre d’adresse est tout en haut.' : 'Sous le bureau : « ⊞ Windows » puis « R ».'), 'L’adresse IP de l’appareil : sur son écran (État) ou dans les propriétés de l’imprimante (Ports).'],
    done: (e, v) => e.type === 'web-go' && e.ok && e.site === id && ewsOk(e.via, v.route),
  };
}
// Conseils du bureau (ouvrir les bonnes fenêtres par le chemin du jour) + Edge.
export function plCoach(e, v, st, S, apps = {}) {
  if (deskCoach(e, v, st, S, apps)) return true;
  if (e.type === 'web-go' && e.ok && list(v).some((d) => d.id === e.site) && !ewsOk(e.via, v.route) && !(st.ews ||= {})[e.site]) {
    S.coach(v.route === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui, on clique : Edge (menu Démarrer), puis on tape l’adresse dans la barre d’adresse.' : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R, puis http://adresse.');
    return true;
  }
  if (e.type === 'web-go' && e.ok && ewsOk(e.via, v.route)) (st.ews ||= {})[e.site] = true;
  if (e.type === 'web-go' && !e.ok && /^\d/.test(cleanUrl(e.url))) { S.coach('Rien ne répond à cette adresse. Relis l’adresse IP de l’appareil.'); return true; }
  if (e.type === 'kx-login' && !e.ok) { S.coach('Refusé. Les identifiants d’usine sont sur l’étiquette de l’appareil (onglet de l’appareil).'); return true; }
  return false;
}
const list = (v) => Object.values(v.devs || {});
// La page web demande la connexion admin : on la fait une fois.
export const loginObj = () => ({ text: 'Connecte-toi en administrateur (identifiants d’usine sur l’étiquette).', solution: 'Admin / Admin (étiquette de l’appareil).', hints: ['Touche une rubrique : la page demande de se connecter.', 'L’étiquette jaune, dans l’onglet de l’appareil.'], done: (e) => e.type === 'kx-login' && e.ok });
// Une page de test réussie (le bon pilote, le bon port).
export const testOk = (name, check = () => true) => ({ text: `Imprime une page de test sur ${name} : elle doit sortir propre.`, solution: 'Touche l’imprimante, puis encore › « Imprimer une page de test ».', hints: ['Dans « Périphériques et imprimantes », touche l’imprimante deux fois : son menu s’ouvre.', '« Imprimer une page de test ».'], done: (e, v, st) => e.type === 'pl-printed' && e.kind === 'ok' && check(e, v, st) });
export const dname = (d) => `${d.brand} ${d.model}`;
export { pick, rint, h };
