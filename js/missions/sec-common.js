// Ingrédients communs de l'île Sécurité : le PC du technicien (Sécurité Windows, pare-feu wf.msc, Edge avec la
// console UniFi et la console SentinelOne, WireGuard, Courrier), les modèles et les objectifs qui reviennent.
// Les deux chemins :
//   Sécurité Windows : clic = ⊞ Démarrer › Sécurité Windows ; raccourci = ⊞ + R › windowsdefender:
//   Pare-feu avancé  : clic = Sécurité Windows › Pare-feu et protection du réseau › Paramètres avancés ; raccourci = ⊞ + R › wf.msc
//   Consoles web     : clic = Edge › favori ★ ; raccourci = ⊞ + R › l'adresse
// Tout est inventé : Entreprise, entreprise.local, 192.168.x.x, 203.0.113.x, entreprise.sentinelone.example.
import { h, pick, rint, shuffle } from '../ui.js';
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { shell } from '../sim/shell.js';
import { edge } from '../sim/browser.js';
import { unifi } from '../sim/unifi.js';
import { fwVerdict, parseCidr, overlaps } from '../sim/unifisec.js';
import { s1Console, effPolicy, mitigated, isDanger, POLICY_DEFAULT } from '../sim/s1.js';
import { winSecurity, wfConsole, wireguardApp, mailApp } from '../sim/winsec.js';
import { flow } from './support-common.js';
import { exObj } from './telephonie-common.js';

export { h, pick, rint, shuffle, flow, exObj, fwVerdict, parseCidr, overlaps, effPolicy, mitigated, isDanger, POLICY_DEFAULT };
export const W_SEC = 'Ton PC de technicien (PC-TECH-01)';
export const SAM = 'Sam Durand';
export const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
export const R = (v, clic, sh) => (v.route === 'clic' ? clic : sh);
export const tk = (v, cat, subject, message, short, solved, who) => ({ from: who ? who.full : SAM, service: who ? who.service : 'Équipe technique', host: who?.host || 'PC-TECH-01', category: `Sécurité › ${cat}`, subject, message, short, solved });

const PEOPLE = [['Sophie', 'Martin', 'Comptabilité', 'COMPTA'], ['Léa', 'Bernard', 'Ressources humaines', 'RH'], ['Hugo', 'Petit', 'Commercial', 'COM'], ['Nina', 'Robert', 'Direction', 'DIR'], ['Tom', 'Richard', 'Commercial', 'COM'], ['Inès', 'Moreau', 'Comptabilité', 'COMPTA'], ['Yanis', 'Simon', 'Accueil', 'ACC'], ['Chloé', 'Laurent', 'Ressources humaines', 'RH'], ['Adam', 'Michel', 'Logistique', 'LOG'], ['Zoé', 'Garcia', 'Direction', 'DIR']];
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function somePeople(n) {
  const used = {};
  const base = {};
  return shuffle([...PEOPLE]).slice(0, n).map(([first, last, service, code]) => { used[code] = (used[code] || 0) + 1; base[code] ??= rint(0, 4); return { first, last, full: `${first} ${last}`, service, login: `${norm(first)}.${norm(last)}`, host: `PC-${code}-0${used[code] + base[code]}` }; });
}
const HEX = '0123456789abcdef';
export const sha1 = () => Array.from({ length: 40 }, () => HEX[rint(0, 15)]).join('');
export const pp = () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[rint(0, 31)]).join('')).join('-');

// ---------- Les modèles ----------
export const OFFICE = { gw: '192.168.10.1', guests: '192.168.30.1', voice: '192.168.20.1' };
export function ufModel(o = {}) {
  return {
    site: 'Entreprise', gatewayName: 'UCG-Bureau', wanIp: '203.0.113.10', isp: 'Opérateur Fibre Pro',
    networks: [{ name: 'Default', vlan: 1, gw: OFFICE.gw, prefix: 24, dhcp: true }, { name: 'Téléphonie', vlan: 20, gw: OFFICE.voice, prefix: 24, dhcp: true }, { name: 'Invités', vlan: 30, gw: OFFICE.guests, prefix: 24, dhcp: true }],
    devices: [{ id: 'gw', name: 'UCG-Bureau', model: 'Cloud Gateway', ip: OFFICE.gw, type: 'gateway' }, { id: 'sw', name: 'SW-Bureau', model: 'Switch 24 PoE', ip: '192.168.10.2', type: 'switch' }, { id: 'ap', name: 'AP-Accueil', model: 'U7 Pro', ip: '192.168.10.3', type: 'ap' }],
    ports: { 1: { network: 'Default', poe: false, name: 'Uplink' } }, clients: [],
    fw: o.fw || [], forwards: o.forwards || [],
    vpn: o.vpn || { server: null, clients: [] },
    cyber: o.cyber || { ips: 'Off', nets: [], filter: {}, threats: [] },
  };
}
export function s1Model(v, o = {}) {
  const ppl = v.people || somePeople(6);
  const agents = ppl.map((p, i) => ({ name: p.host, site: 'Siège', group: 'Postes', os: 'Windows 11 Pro 24H2', ver: '26.1.2.112', status: 'online', seen: 'à l’instant', net: 'connected', user: p.login, ip: `192.168.10.${101 + i}`, pp: pp() }));
  agents.push({ name: 'SRV-DC01', site: 'Siège', group: 'Serveurs', os: 'Windows Server 2022', ver: '26.1.2.112', status: 'online', seen: 'à l’instant', net: 'connected', user: 'administrateur', ip: '192.168.10.10', pp: pp() });
  agents.push({ name: 'SRV-FIC01', site: 'Siège', group: 'Serveurs', os: 'Windows Server 2022', ver: '26.1.2.112', status: 'online', seen: 'à l’instant', net: 'connected', user: 'administrateur', ip: '192.168.10.12', pp: pp() });
  agents.push({ name: 'PC-AGN-01', site: 'Agence Nord', group: 'Postes', os: 'Windows 11 Pro 24H2', ver: '25.2.4.310', status: 'online', seen: 'à l’instant', net: 'connected', user: 'accueil.nord', ip: '192.168.40.101', pp: pp() });
  const M = { account: 'Entreprise', sites: [{ name: 'Siège', groups: ['Postes', 'Serveurs'] }, { name: 'Agence Nord', groups: ['Postes'] }], agents, alerts: [], blocklist: [], exclusions: [], policies: { Account: { ...POLICY_DEFAULT } }, activity: [] };
  o.setup?.(M, v);
  return M;
}
// Une alerte SentinelOne. a = { name, agent, user, path, engine, conf, executed, story, signer, date }
export const alert = (a) => ({ id: 'A' + rint(10000, 99999), hash: sha1(), conf: 'Malicious', engine: 'Behavioral AI', executed: true, signer: '', date: '22/12/2026 08:4' + rint(0, 9), story: [], verdict: 'Undefined', incident: 'Unresolved', ...a, done: new Set(a.done || []) });
export function pcModel(o = {}) {
  return {
    name: 'PC-TECH-01', av: 'Defender', rt: true, cloud: true, tamper: true, defs: { ver: '1.443.27.0', date: '22/12/2026 07:58', old: false }, hist: [], threats: [], scanFinds: [],
    fw: { domain: true, private: true, public: true }, net: 'domain',
    rules: [
      { name: 'Partage de fichiers et d’imprimantes (Demande d’écho - Trafic entrant ICMPv4)', group: 'Partage de fichiers et d’imprimantes', dir: 'in', profiles: ['domain', 'private', 'public'], on: false, action: 'Autoriser', proto: 'ICMPv4', port: '', remote: 'Toute' },
      { name: 'Partage de fichiers et d’imprimantes (SMB-Entrée)', group: 'Partage de fichiers et d’imprimantes', dir: 'in', profiles: ['domain'], on: true, action: 'Autoriser', proto: 'TCP', port: '445', remote: 'Toute' },
      { name: 'Bureau à distance - Mode utilisateur (TCP-Entrée)', group: 'Bureau à distance', dir: 'in', profiles: ['domain'], on: true, action: 'Autoriser', proto: 'TCP', port: '3389', remote: 'Toute' },
      { name: 'Microsoft Teams', group: '', dir: 'in', profiles: ['domain', 'private'], on: true, action: 'Autoriser', proto: 'UDP', port: '50000-50019', remote: 'Toute' },
      { name: 'Agent NinjaOne', group: '', dir: 'out', profiles: ['domain', 'private', 'public'], on: true, action: 'Autoriser', proto: 'TCP', port: '443', remote: 'Toute' },
      { name: 'Navigateur Edge', group: '', dir: 'out', profiles: ['domain', 'private', 'public'], on: true, action: 'Autoriser', proto: 'TCP', port: '443', remote: 'Toute' },
    ],
    ...o,
  };
}

// ---------- Le PC ----------
export const SITES = { uf: { title: 'UniFi Network', label: 'UniFi Network', url: 'https://192.168.10.1', host: '192.168.10.1' }, s1: { title: 'SentinelOne', label: 'SentinelOne', url: 'https://entreprise.sentinelone.example', host: 'entreprise.sentinelone.example' } };
// secSim(S, { pc, uf, s1, mail, vpnCheck, exs })
export function secSim(S, o = {}) {
  const pc = o.pc || pcModel();
  S.st.pc = pc; S.st.downloads = [...(o.downloads || [])];
  const V = {};
  if (o.uf) { V.uf = unifi({ S, model: o.uf, start: 'dashboard' }); S.st.uf = o.uf; S.st.ufView = V.uf; }
  if (o.s1) { V.s1 = s1Console({ S, M: o.s1 }); S.st.M = o.s1; S.st.s1View = V.s1; }
  const list = Object.keys(V).map((id) => ({ id, title: SITES[id].title, url: SITES[id].url, el: V[id].el, match: (u) => { const host = SITES[id].host; if (u === host || u.startsWith(host + '/')) { const p = u.slice(host.length).replace(/^\/+/, ''); if (p && V[id].route) setTimeout(() => V[id].route(p), 0); return true; } return false; } }));
  const web = edge({ S, sites: list, favorites: Object.keys(V).map((id) => ({ label: SITES[id].label, url: SITES[id].url })) });
  let d = null;
  const wf = wfConsole({ S, pc });
  const ws = winSecurity({ S, pc, openWf: (via) => d.show('wf', via) });
  const apps = [web.app, ws, wf];
  let wg = null;
  if (o.vpnCheck) { wg = wireguardApp({ S, check: o.vpnCheck }); apps.push(wg.app); }
  if (o.mail) apps.push(mailApp({ S, msgs: o.mail.msgs, me: o.mail.me }));
  const runAny = (t) => { const x = t.trim(); if (!/^https?:\/\//i.test(x) && !/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(x)) return false; d.show('edge', 'run'); web.go(x, 'run'); return true; };
  d = shell({ S, apps, run: { 'windowsdefender:': 'winsec', 'wf.msc': 'wf', wireguard: wg ? 'wireguard' : undefined, 'wireguard.exe': wg ? 'wireguard' : undefined, outlook: o.mail ? 'mail' : undefined, msedge: 'edge' }, start: null, runAny });
  const el = wrap(o.exs ? exercises(S, o.exs).el : null, d.el);
  el.__sec = { pc, V, web, desk: d, wg }; el.__v = S.v;
  S.st.sec = el.__sec;
  return el;
}

// ---------- Les objectifs ----------
const H2 = 'Dernier indice : relis l’intro de la fiche et le ticket, tout y est.';
export const evt = (text, sol, type, test, hint) => ({ text, solution: sol, hints: [hint || 'Relis le ticket : les noms et les valeurs y sont, ou bien tu dois les trouver dans l’outil.', H2], done: (e, v, st) => [].concat(type).includes(e.type) && test(e, v, st) });
// Un état vérifié après n'importe quel évènement de l'outil.
export const state = (text, sol, test, hint) => ({ text, solution: sol, hints: [hint || 'Relis le ticket.', H2], done: (e, v, st) => /^(s1|uf|wsec|wf|wg|mail)-/.test(e.type) && test(st, v, st, e) });

export const openWinsec = (pre = '') => ({
  text: (v) => R(v, `${pre}Ouvre Sécurité Windows par le menu Démarrer.`, `${pre}Ouvre Sécurité Windows avec ⊞ Windows + R › windowsdefender:`),
  solution: (v) => R(v, '⊞ Démarrer › Sécurité Windows.', '⊞ Windows + R › windowsdefender: › OK (avec les deux-points à la fin).'),
  hints: [(v) => R(v, 'Le bouton ⊞ en bas à gauche, puis « Sécurité Windows » dans la liste.', 'Sous le bureau : « ⊞ Windows » puis « R ». Tape windowsdefender: (avec les deux-points).')],
  done: (e, v) => e.type === 'app-open' && e.id === 'winsec' && (v.route === 'clic' ? e.via !== 'run' : e.via === 'run'),
});
export const openWf = () => ({
  text: (v) => R(v, 'Ouvre le pare-feu avancé en cliquant : Sécurité Windows › Pare-feu et protection du réseau › Paramètres avancés.', 'Ouvre le pare-feu avancé avec ⊞ Windows + R › wf.msc.'),
  solution: (v) => R(v, '⊞ Démarrer › Sécurité Windows › Pare-feu et protection du réseau › Paramètres avancés.', '⊞ Windows + R › wf.msc › OK.'),
  hints: [(v) => R(v, 'Dans Sécurité Windows, la tuile « Pare-feu et protection du réseau », puis le lien « Paramètres avancés » en bas.', 'Sous le bureau : « ⊞ Windows » puis « R ». wf = Windows Firewall, .msc = une console d’administration.')],
  done: (e, v) => e.type === 'app-open' && e.id === 'wf' && (v.route === 'clic' ? e.via === 'wsec' : e.via === 'run'),
});
const DEEP = { s1: { alerts: '#/alerts', endpoints: '#/endpoints', policy: '#/policy', exclusions: '#/exclusions', blocklist: '#/blocklist', activity: '#/activity' } };
export const urlOf = (site, page) => `${SITES[site].url}${page && DEEP[site]?.[page] ? '/' + DEEP[site][page] : ''}`;
export const openSite = (site, page, pre = 'Sur ton PC : ') => ({
  text: (v) => R(v, `${pre}ouvre ${SITES[site].title} en cliquant (Edge › favori ★ ${SITES[site].label}).`, `${pre}ouvre ${SITES[site].title} avec ⊞ Windows + R › ${urlOf(site, page)}`),
  solution: (v) => R(v, `⊞ Démarrer › Microsoft Edge › favori ★ ${SITES[site].label}.`, `⊞ Windows + R › ${urlOf(site, page)} › OK.`),
  hints: [(v) => R(v, 'Edge est dans le menu Démarrer. Les favoris sont sous la barre d’adresse.', 'Sous le bureau : « ⊞ Windows » puis « R ». Tape l’adresse complète.')],
  done: (e, v) => e.type === 'web-go' && e.ok && e.site === site && (v.route === 'clic' ? e.via === 'fav' : e.via === 'run'),
});
export const ufPage = (page, label) => evt(`Dans UniFi : Settings › ${label}.`, `⚙ Settings › ${label}.`, 'uf-settings', (e) => e.page === page, 'L’engrenage ⚙ en bas du menu de gauche, puis l’onglet en haut.');
export const s1Page = (page, label) => evt(`Dans SentinelOne : va dans « ${label} ».`, `Menu de gauche › ${label}.`, 's1-page', (e) => e.page === page, 'Le menu à gauche de la console.');

export const paths = (tool, work) => {
  const P = {
    winsec: { goal: 'Ouvrir Sécurité Windows', clic: ['⊞ Démarrer', 'Sécurité Windows'], raccourci: ['⊞ Windows + R', 'windowsdefender:', 'OK'] },
    wf: { goal: 'Ouvrir le pare-feu avancé', clic: ['⊞ Démarrer', 'Sécurité Windows', 'Pare-feu et protection du réseau', 'Paramètres avancés'], raccourci: ['⊞ Windows + R', 'wf.msc', 'OK'] },
    uf: { goal: 'Ouvrir UniFi Network', clic: ['⊞ Démarrer', 'Microsoft Edge', '★ UniFi Network'], raccourci: ['⊞ Windows + R', SITES.uf.url, 'OK'] },
    s1: { goal: 'Ouvrir la console SentinelOne', clic: ['⊞ Démarrer', 'Microsoft Edge', '★ SentinelOne'], raccourci: ['⊞ Windows + R', SITES.s1.url, 'OK'] },
  };
  return [P[tool], { goal: 'Faire le travail', clic: [].concat(work), raccourci: [].concat(work) }];
};

// ---------- Conseils ----------
export function secCoach(e, v, st, S) {
  const r = v.route;
  if (e.type === 'sh-run-open' && r === 'clic' && !st.c1) { st.c1 = true; S.coach('Aujourd’hui, on passe par les menus et les favoris (à la souris). Le raccourci, ce sera la prochaine fois !'); return true; }
  if (e.type === 'sh-run' && !e.ok && !st.c2) { st.c2 = true; S.coach(`Windows ne connaît pas « ${e.text} ». Vérifie l’orthographe (windowsdefender: avec les deux-points, wf.msc, ou une adresse https://…).`); return true; }
  if (e.type === 'web-go' && e.ok && (r === 'clic' ? e.via !== 'fav' : e.via !== 'run') && !st.c3) { st.c3 = true; S.coach(r === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui, on clique : Edge › le favori ★.' : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R et l’adresse.'); return true; }
  if (e.type === 'app-open' && (e.id === 'winsec' || e.id === 'wf') && r === 'raccourci' && e.via !== 'run' && !st.c4) { st.c4 = true; S.coach(`Aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R › ${e.id === 'wf' ? 'wf.msc' : 'windowsdefender:'}`); return true; }
  if (e.type === 'app-open' && e.id === 'wf' && r === 'clic' && e.via !== 'wsec' && !st.c5) { st.c5 = true; S.coach('Aujourd’hui, on y va en cliquant : Sécurité Windows › Pare-feu et protection du réseau › Paramètres avancés.'); return true; }
  if (e.type === 's1-status' && !e.ok && !st.c6) { st.c6 = true; S.coach('La console refuse « Resolved » sans verdict : dis d’abord si c’était une vraie menace (True positive) ou une fausse alerte (False positive).'); return true; }
  return false;
}

// Une mission de l'île, avec les valeurs par défaut.
export const smission = (o) => mission({ island: 'securite', minutes: 11, notes: () => [], start: () => 'Aller au poste →', where: () => W_SEC, state: () => ({}), react: (e, v, st, S) => secCoach(e, v, st, S), ...o, variant: () => ({ ...(o.variant ? o.variant() : {}) }) });
