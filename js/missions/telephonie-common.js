// Ingrédients communs de l'île Téléphonie : l'annuaire de l'entreprise, ses numéros, le PC avec Edge.
import { netPC } from '../sim/netpc.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { makePbx } from '../sim/phone.js';
import { people, lanNet, officeWorld } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

export const WAZO = 'wazo.entreprise.local';
// Règle de numérotation de l'entreprise : chaque service a sa centaine.
export const RANGES = [['Accueil', 100], ['Comptabilité', 200], ['Commercial', 300], ['Direction', 400]];
export const rangeOf = (service) => RANGES.find((r) => r[0] === service)?.[1];
const randMac = () => `80:5E:C0:${Array.from({ length: 3 }, () => rint(16, 255).toString(16).toUpperCase().padStart(2, '0')).join(':')}`;
export const PATH_WAZO = { goal: 'Ouvrir le portail Wazo', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori ★ Wazo'], raccourci: ['⊞ Windows + R', `taper https://${WAZO}`, 'OK'] };
export const wazoOk = (via, route) => (route === 'clic' ? via === 'fav' : via === 'run');

// L'annuaire : 2 à 3 personnes par service, numéros dans la centaine du service (pas forcément à la suite).
export function telVariant() {
  const n = lanNet();
  const ps = people(12);
  const users = [];
  let k = 0;
  for (const [service, base] of RANGES) {
    const slots = shuffle([0, 1, 2, 3, 4, 5]).slice(0, service === 'Direction' ? 2 : 3).sort((a, b) => a - b);
    for (const s of slots) { const p = ps[k++]; users.push({ id: `u${k}`, first: p.first, last: p.last, service, ext: String(base + s), line: { user: Math.random().toString(36).slice(2, 10), secret: Math.random().toString(36).slice(2, 12), device: randMac() }, vm: false, online: true }); }
  }
  const dd = rint(10, 89);
  return { ...n, ip: n.free(100, 199), wazoIp: `${n.net}.12`, users, dids: [`01 84 ${dd} 20 00`, `01 84 ${dd} 20 01`, `01 84 ${dd} 20 02`], ticket: rint(1200, 4800), mac: randMac(), sn: `${rint(100000, 999999)}${rint(100000, 999999)}` };
}
export const newMac = randMac;

export function telPbx(v, extra = {}) {
  return makePbx({
    host: WAZO, ip: v.wazoIp, users: v.users.map((u) => ({ ...u, line: u.line && { ...u.line } })),
    devices: v.users.filter((u) => u.line?.device).map((u) => ({ mac: u.line.device, model: 'Yealink T54W' })),
    dids: v.dids, trunk: { name: 'Opérateur SIP', host: 'sip.operateur.fr', user: v.opUser || 'ent-0184', opUser: v.opUser || 'ent-0184', secret: 'ok' }, opSecret: 'ok',
    ...extra,
  });
}

// Le PC du technicien, avec Edge (favori Wazo) ; ⊞ + R accepte une adresse web.
export function telPC({ S, v, sites, favorites, world: wx = {}, show = ['cmd'] }) {
  const web = edge({ S, sites, favorites: favorites || [{ label: 'Wazo', url: `https://${WAZO}` }, { label: 'Intranet', url: 'intranet.entreprise.local' }] });
  const pc = { host: 'PC-TECH-01', user: 'technicien', mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [] };
  const world = officeWorld(v);
  world.hosts[v.wazoIp] = { name: 'wazo', ttl: 64 };
  world.records[WAZO] = v.wazoIp;
  Object.assign(world.hosts, wx.hosts || {}); Object.assign(world.records, wx.records || {});
  if (wx.nx) world.nx = wx.nx;
  let net = null;
  const runAny = (text) => {
    const t = text.trim();
    if (!/^https?:\/\//i.test(t) && !/^\d{1,3}(\.\d{1,3}){3}\/?$/.test(t) && !/^[\w-]+(\.[\w-]+)+\/?$/.test(t)) return false;
    net.desk.show('edge', 'run'); web.go(t, 'run');
    return true;
  };
  net = netPC({ S, pc, world, show, desk: { runAny }, extraApps: [web.app] });
  return { el: net.el, desk: net.desk, web };
}
export const wazoSite = (v, el) => ({ id: 'wazo', title: 'Wazo', url: `https://${WAZO}`, el, match: (u) => u === WAZO || u === cleanUrl(v.wazoIp) });

// Onglets pour passer d'une machine à l'autre. list = [{ id, label, el }]
export function machines(S, list, first) {
  const bar = h('div', { class: 'machines' });
  const wrap = h('div', {}, bar, list.map((m) => m.el));
  function show(id) {
    list.forEach((m) => { m.el.hidden = m.id !== id; });
    bar.replaceChildren(...list.map((m) => h('button', { class: m.id === id ? 'on' : '', onclick: () => show(m.id) }, m.label)));
    S.emit('machine', { m: id });
  }
  show(first || list[0].id);
  return { el: wrap, show };
}

// Conseils du bureau quand on doit ouvrir Wazo (avant de l'avoir ouvert par le chemin du jour).
export function wazoDeskCoach(e, v, st, S) {
  const r = v.route;
  if (st.wazoOpen) return false;
  if (e.type === 'sh-start' && r === 'clic') { S.coach('Le menu Démarrer est ouvert : touche « Microsoft Edge ».'); return true; }
  if (e.type === 'sh-run-open') { S.coach(r === 'clic' ? 'Exécuter, c’est le chemin des raccourcis. Aujourd’hui, on clique : Edge, puis le favori « ★ Wazo ».' : `Tape https://${WAZO} puis OK.`); return true; }
  if (e.type === 'sh-run' && !e.ok) { S.coach(`Windows ne connaît pas « ${e.text} ». Une adresse web commence par https://`); return true; }
  if (e.type === 'app-open' && e.id === 'edge' && e.via !== 'run' && e.via !== 'taskbar') { S.coach(r === 'clic' ? 'Voici Edge. Dans la barre des favoris (sous l’adresse), touche « ★ Wazo ».' : 'Aujourd’hui, on s’entraîne au raccourci : ferme Edge (✕), puis ⊞ Windows + R et l’adresse de Wazo.'); return true; }
  if (e.type === 'web-go' && e.ok && e.site === 'wazo') {
    if (wazoOk(e.via, r)) { st.wazoOpen = true; return false; }
    S.coach(r === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne en cliquant : Edge › favori « ★ Wazo ».' : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ferme Edge, puis ⊞ Windows + R et l’adresse.');
    return true;
  }
  return false;
}
export function openWazoObj() {
  return {
    text: (v) => (v.route === 'clic' ? 'Sur ton PC : ouvre le portail Wazo en cliquant (Edge › favori).' : 'Sur ton PC : ouvre le portail Wazo avec ⊞ Windows + R.'),
    solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Microsoft Edge › favori ★ Wazo.' : `⊞ Windows + R › https://${WAZO} › OK.`),
    hints: [(v) => (v.route === 'clic' ? 'Edge est dans le menu Démarrer (logo ⊞ en bas à gauche).' : 'Sous le bureau, il y a un clavier : « ⊞ Windows » puis « R ».'), (v) => (v.route === 'clic' ? 'Dans Edge, sous la barre d’adresse : le favori « ★ Wazo ».' : `Tape https://${WAZO} puis OK (l’adresse est sur la fiche).`)],
    done: (e, v, st) => e.type === 'web-go' && e.ok && e.site === 'wazo' && wazoOk(e.via, v.route),
  };
}
export const pickOf = pick;

// ---------- Ajouts de l'île agrandie ----------
export const TCX = 'entreprise.my3cx.fr';
// Ouvrir un site web (Wazo, 3CX, page d'un téléphone, UniFi) par le chemin du jour : favori d'Edge, ou ⊞ + R + adresse.
export function siteObj(id, label, url, { pre = 'Sur ton PC : ' } = {}) {
  return {
    text: (v) => (v.route === 'clic' ? `${pre}ouvre ${label} en cliquant (Edge › favori).` : `${pre}ouvre ${label} avec ⊞ Windows + R.`),
    solution: (v) => (v.route === 'clic' ? `⊞ Démarrer › Microsoft Edge › favori ★ ${label}.` : `⊞ Windows + R › ${typeof url === 'function' ? url(v) : url} › OK.`),
    hints: [(v) => (v.route === 'clic' ? 'Edge est dans le menu Démarrer. Les favoris sont sous la barre d’adresse.' : 'Sous le bureau : « ⊞ Windows » puis « R ».'), (v) => (v.route === 'clic' ? `Le favori « ★ ${label} ».` : `Tape ${typeof url === 'function' ? url(v) : url} puis OK.`)],
    done: (e, v) => e.type === 'web-go' && e.ok && e.site === id && wazoOk(e.via, v.route),
  };
}
export function siteCoach(e, v, st, S, id, label, hello) {
  const r = v.route;
  (st.open ||= {});
  if (st.open[id]) return false;
  if (e.type === 'sh-start' && r === 'clic') { S.coach('Le menu Démarrer est ouvert : touche « Microsoft Edge ».'); return true; }
  if (e.type === 'sh-run-open' && r === 'clic') { S.coach(`Exécuter, c’est le chemin des raccourcis. Aujourd’hui, on clique : Edge, puis le favori « ★ ${label} ».`); return true; }
  if (e.type === 'sh-run' && !e.ok) { S.coach(`Windows ne connaît pas « ${e.text} ». Une adresse web commence par https://`); return true; }
  if (e.type === 'app-open' && e.id === 'edge' && e.via !== 'run' && e.via !== 'taskbar') { S.coach(r === 'clic' ? `Voici Edge. Dans la barre des favoris, touche « ★ ${label} ».` : 'Aujourd’hui, on s’entraîne au raccourci : ferme Edge (✕), puis ⊞ Windows + R et l’adresse.'); return true; }
  if (e.type === 'web-go' && e.ok && e.site === id) {
    if (wazoOk(e.via, r)) { st.open[id] = true; if (hello) S.coach(typeof hello === 'function' ? hello(v) : hello); return true; }
    S.coach(r === 'clic' ? `Ça marche aussi ! Mais aujourd’hui, on clique : Edge › favori « ★ ${label} ».` : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R et l’adresse.');
    return true;
  }
  return false;
}
// Un téléphone Yealink tout prêt pour la ligne d'un utilisateur (provisionné par Wazo).
export function deskPhone(u, o = {}) {
  return { model: 'T54W', vlan: 20, mac: u?.line?.device || randMac(), sn: `${rint(100000, 999999)}${rint(100000, 999999)}`, ip: `192.168.20.${rint(30, 90)}`, mask: '255.255.255.0', gw: '192.168.20.1', cable: 'internet', provisioned: true, account: { on: false, label: '', display: '', user: '', auth: '', pass: '', server: '', port: '5060' }, ...o };
}
export const exObj = (id, text, solution, hints) => ({ text, solution, hints: hints || ['Chaque erreur affiche une explication : lis-la.', 'Relis la comparaison et les notes de la fiche.'], done: (e) => e.type === 'ex-done' && e.id === id });
export const userOf = (v, svc) => v.users.find((u) => u.service === svc);
export const fname = (u) => `${u.first} ${u.last}`;
