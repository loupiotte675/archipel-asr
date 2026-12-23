// Ingrédients communs de l'île Supervision : le PC du technicien (Edge avec NinjaOne et son module Supervision,
// et la console UniFi Network), le parc inventé avec ses alertes et ses mesures, les objectifs et les conseils.
// Les deux chemins : clic = Edge › favori ★ ; raccourci = ⊞ + R › l'adresse.
// Tout est inventé : Entreprise, entreprise.local, entreprise.fr, 192.168.10.x, 203.0.113.x.
import { h, pick, rint, shuffle } from '../ui.js';
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { shell } from '../sim/shell.js';
import { edge } from '../sim/browser.js';
import { ninjaOne, demoNinja } from '../sim/ninja.js';
import { unifi } from '../sim/unifi.js';
import { monitorExt, SCRIPTS } from '../sim/monitor.js';
import { flow, RMM } from './support-common.js';
import { exObj } from './telephonie-common.js';
import { somePeople, ufModel, SITES } from './sec-common.js';

export { h, pick, rint, shuffle, flow, exObj, somePeople, SCRIPTS };
export const SAM = 'Sam Durand', ME = 'Alex Dumont';
export const TEAM = [ME, SAM, 'Nadia Colin', 'Marc Aubry'];
export const CH = ['Tableau de bord', 'E-mail équipe', 'Teams #alertes', 'SMS + appel astreinte'];
export const R = (v, clic, sh) => (v.route === 'clic' ? clic : sh);
export const tk = (v, cat, subject, message, short, solved, who) => ({ from: who ? who.full : SAM, service: who ? who.service : 'Équipe technique', host: who?.host || 'PC-TECH-01', category: `Supervision › ${cat}`, subject, message, short, solved });
export const v6 = () => { const people = somePeople(6); return { people, who: people[0], who2: people[1] }; };
const HOURS = ['00 h', '03 h', '06 h', '09 h', '12 h', '15 h', '18 h', '21 h'];
export const metric = (label, series, o = {}) => ({ label, unit: '%', series, labels: HOURS.slice(0, series.length), max: 100, ...o });

// ---------- Le parc ----------
const svcs = (server) => [{ name: 'Spooler', display: 'Spouleur d’impression', status: 'Running', start: 'Automatique' }, ...(server ? [{ name: 'DNS', display: 'Serveur DNS', status: 'Running', start: 'Automatique' }, { name: 'LanmanServer', display: 'Serveur (partages de fichiers)', status: 'Running', start: 'Automatique' }] : []), { name: 'NinjaRMMAgent', display: 'NinjaRMMAgent', status: 'Running', start: 'Automatique' }];
export const COND = {
  disk: () => ({ name: 'Disque presque plein', policy: 'Postes - Standard', kind: 'disk', thr: 10, unit: '%', service: '', dur: 0, sev: 'mid', channel: CH[1], ticket: true, script: SCRIPTS[0], on: true }),
  off: () => ({ name: 'Serveur hors ligne', policy: 'Serveurs - Standard', kind: 'offline', thr: 0, unit: '%', service: '', dur: 5, sev: 'crit', channel: CH[3], ticket: true, script: SCRIPTS[0], on: true }),
  cpu: () => ({ name: 'Processeur au maximum', policy: 'Postes - Standard', kind: 'cpu', thr: 90, unit: '%', service: '', dur: 15, sev: 'low', channel: CH[0], ticket: false, script: SCRIPTS[0], on: true }),
};
// Une alerte. al('disk', 'p1', { … })
export const al = (id, dev, kind, text, sev, o = {}) => ({ id, dev, kind, text, sev, since: 'aujourd’hui 08:12', count: 1, state: 'new', ...o });
export const alDisk = (id, d, o = {}) => al(id, d.id, 'disk', 'Espace disque faible sur C:', 'mid', { value: `${d.disks[0].free} Go libres sur ${d.disks[0].size} Go`, fixed: (x) => x.disks[0].free / x.disks[0].size >= 0.1, ...o });
export const alSvc = (id, d, name, display, sev = 'high', o = {}) => { d.services.find((s) => s.name === name).status = 'Stopped'; return al(id, d.id, 'service', `Service « ${display} » arrêté`, sev, { value: 'Arrêté', fixed: (x) => x.services.find((s) => s.name === name).status === 'Running', ...o }); };
export const alOff = (id, d, sev = 'crit', o = {}) => { d.online = false; d.lastSeen ||= 'aujourd’hui 08:05'; return al(id, d.id, 'offline', 'Appareil hors ligne', sev, { value: 'Aucune réponse', fixed: (x) => x.online, ...o }); };
export const PRN = (o = {}) => ({ name: 'IMP-ACCUEIL', ip: '192.168.10.40', kind: 'Imprimante', ver: 'v2c', community: 'Lecture-7Kp', on: true, values: [{ label: 'Toner noir', oid: '1.3.6.1.2.1.43.11.1.1.9.1.1', val: '62 %' }, { label: 'Pages imprimées', oid: '1.3.6.1.2.1.43.10.2.1.4.1.1', val: '48 213' }, { label: 'État', oid: '1.3.6.1.2.1.25.3.5.1.1.1', val: 'Prête' }], ...o });
export const UPS = (o = {}) => ({ name: 'OND-BAIE', ip: '192.168.10.45', kind: 'Onduleur', ver: 'v3', v3: { user: 'supervision', auth: 'Auth-Baie-2026', priv: 'Priv-Baie-2026' }, on: true, values: [{ label: 'Charge de la batterie', oid: '1.3.6.1.2.1.33.1.2.4.0', val: '100 %' }, { label: 'Autonomie restante', oid: '1.3.6.1.2.1.33.1.2.3.0', val: '24 min' }], ...o });
export const SWV = [{ label: 'Nom', oid: '1.3.6.1.2.1.1.5.0', val: 'SW-Bureau' }, { label: 'En marche depuis', oid: '1.3.6.1.2.1.1.3.0', val: '12 j 4 h' }, { label: 'Port 8 : erreurs', oid: '1.3.6.1.2.1.2.2.1.14.8', val: '0' }];
export function supModel(v, o = {}) {
  const base = demoNinja();
  const mk = (id, name, user, ip, server, x = {}) => ({ id, name, org: 'ent', location: 'Siège', role: server ? 'Windows Server' : 'Windows Desktop', os: server ? 'Windows Server 2022' : 'Windows 11 Pro 24H2', user, ip, online: true, disks: [{ letter: 'C:', size: server ? 120 : 237, free: server ? 61 : rint(70, 140) }], software: [], patches: [], services: svcs(server), activities: [{ t: 'Hier 18:02', text: 'Correctifs installés' }], alerts: [], policy: server ? 'Serveurs - Standard' : 'Postes - Standard', overrides: [], fields: {}, serial: `ENT${rint(10000, 99999)}`, metrics: [metric('Processeur', [3, 2, 4, 22, 31, 27, 12, 4]), metric('Mémoire', [38, 38, 39, 55, 61, 58, 44, 39])], ...x });
  const devices = v.people.map((p, i) => mk(`p${i + 1}`, p.host, p.full, `192.168.10.${101 + i}`, false, { fields: { 'Nom complet': p.full, Service: p.service } }));
  devices.push(mk('s1', 'SRV-DC01', 'administrateur', '192.168.10.10', true), mk('s2', 'SRV-FIC01', 'administrateur', '192.168.10.12', true));
  devices[7].disks.push({ letter: 'D:', size: 1000, free: 420 });
  const mon = { alerts: [], conds: [COND.disk(), COND.off(), COND.cpu()], net: [], lan: [PRN(), UPS()], uptime: [], reports: [], samples: [], channels: CH, team: TEAM,
    routes: { crit: { day: CH[2], night: CH[3] }, high: { day: CH[2], night: CH[1] }, mid: { day: CH[1], night: CH[1] }, low: { day: CH[0], night: CH[0] } }, esc: { after: 30, to: SAM },
    week: [{ from: 'du 28/12 au 03/01', who: SAM }, { from: 'du 04/01 au 10/01', who: 'Nadia Colin' }, { from: 'du 11/01 au 17/01', who: 'Marc Aubry' }] };
  const m = { ...base, me: ME, devices, tickets: [], docs: [], groups: [], orgs: [{ ...base.orgs[0], endUsers: v.people.map((p) => p.full) }], mon };
  o.setup?.(m, v);
  // Les alertes de la fiche et du tableau de bord suivent celles du module Supervision (ouvertes, cause encore là).
  devices.forEach((d) => Object.defineProperty(d, 'alerts', { enumerable: true, get: () => mon.alerts.filter((a) => a.dev === d.id && a.state !== 'closed' && !a.fixed?.(d)).map((a) => a.text), set() {} }));
  return m;
}
export const devOf = (m, host) => m.devices.find((d) => d.name === host);
export const alOf = (st, id) => st.B.mon.alerts.find((a) => a.id === id);
export function ufSup(o = {}) {
  const m = ufModel();
  m.mon = { alarms: [{ trigger: 'Threat Detected', scope: 'All', action: 'Notify', target: '', on: true }], log: [], snmp: { on: false, ver: 'v2c', community: '', v3: { user: '', auth: '', priv: '' } }, syslog: { on: false, host: '', port: 514 }, isp: { lat: [9, 8, 9, 11, 10, 12, 10, 9], labels: HOURS, line: 100, down: 'Aucune coupure sur 24 h.' } };
  o.setup?.(m);
  return m;
}

// ---------- Le PC ----------
const UF = SITES.uf;
export function supSim(S, o = {}) {
  const V = {}, list = [];
  if (o.model) { V.nj = ninjaOne({ S, model: o.model, start: 'dashboard', ext: monitorExt() }); S.st.B = o.model; list.push({ id: 'ninja', title: 'NinjaOne', label: 'NinjaOne', url: `https://${RMM}`, host: RMM, el: V.nj.el }); }
  if (o.uf) { V.uf = unifi({ S, model: o.uf, start: 'dashboard' }); S.st.uf = o.uf; list.push({ id: 'uf', title: UF.title, label: UF.label, url: UF.url, host: UF.host, el: V.uf.el }); }
  const web = edge({ S, sites: list.map((x) => ({ ...x, match: (u) => u === x.host || u.startsWith(x.host + '/') })), favorites: list.map((x) => ({ label: x.label, url: x.url })) });
  let d = null;
  const runAny = (t) => { const x = t.trim(); if (!/^https?:\/\//i.test(x) && !/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(x)) return false; d.show('edge', 'run'); web.go(x, 'run'); return true; };
  d = shell({ S, apps: [web.app], run: { msedge: 'edge' }, start: null, runAny });
  const el = h('div', {}, ...[o.exs ? exercises(S, o.exs).el : null, d.el].filter(Boolean));
  el.__bk = el.__sup = { V, web, desk: d }; el.__v = S.v;
  return el;
}

// ---------- Les objectifs ----------
const H2 = 'Dernier indice : relis l’intro de la fiche et le ticket, tout y est.';
export const evt = (text, sol, type, test, hint) => ({ text, solution: sol, hints: [hint || 'Relis le ticket : les noms et les valeurs y sont, ou bien tu dois les trouver dans l’outil.', H2], done: (e, v, st) => [].concat(type).includes(e.type) && test(e, v, st) });
export const state = (text, sol, test, hint) => ({ text, solution: sol, hints: [hint || 'Relis le ticket.', H2], done: (e, v, st) => /^(mon|nj|uf)-/.test(e.type) && test(st, v, e) });
const opener = (id, title, url) => (pre = 'Sur ton PC : ') => ({
  text: (v) => R(v, `${pre}ouvre ${title} en cliquant (Edge › favori ★ ${title}).`, `${pre}ouvre ${title} avec ⊞ Windows + R › ${url}`),
  solution: (v) => R(v, `⊞ Démarrer › Microsoft Edge › favori ★ ${title}.`, `⊞ Windows + R › ${url} › OK.`),
  hints: [(v) => R(v, 'Edge est dans le menu Démarrer. Les favoris sont sous la barre d’adresse.', 'Sous le bureau : « ⊞ Windows » puis « R ». Tape l’adresse complète.')],
  done: (e, v) => e.type === 'web-go' && e.ok && e.site === id && (v.route === 'clic' ? e.via === 'fav' : e.via === 'run'),
});
export const openNj = opener('ninja', 'NinjaOne', `https://${RMM}`);
export const openUf = opener('uf', UF.title, UF.url);
export const openAl = (text, sol, id) => evt(text, sol, 'mon-alert-open', (e) => e.id === id, 'NinjaOne › 📈 Supervision › Alertes, puis touche la ligne.');
export const page = (tab, label) => evt(`Dans NinjaOne : 📈 Supervision › onglet « ${label} ».`, `Menu de gauche › 📈 Supervision › ${label}.`, ['mon-page', 'nj-page'], (e) => (e.type === 'mon-page' ? e.tab === tab : tab === 'alerts' && e.page === 'mon'), 'Le menu à gauche, l’icône 📈.');
export const paths = (tool, work) => {
  const P = {
    nj: { goal: 'Ouvrir NinjaOne', clic: ['⊞ Démarrer', 'Microsoft Edge', '★ NinjaOne'], raccourci: ['⊞ Windows + R', `https://${RMM}`, 'OK'] },
    uf: { goal: 'Ouvrir UniFi Network', clic: ['⊞ Démarrer', 'Microsoft Edge', `★ ${UF.label}`], raccourci: ['⊞ Windows + R', UF.url, 'OK'] },
  };
  return [...[].concat(tool).map((t) => P[t]), { goal: 'Faire le travail', clic: [].concat(work), raccourci: [].concat(work) }];
};

// ---------- Conseils ----------
export function supCoach(e, v, st, S) {
  const r = v.route, once = (k, t) => { if (st[k]) return false; st[k] = true; S.coach(t); return true; };
  if (e.type === 'sh-run-open' && r === 'clic') return once('c1', 'Aujourd’hui, on passe par les favoris (à la souris). Le raccourci, ce sera la prochaine fois !');
  if (e.type === 'sh-run' && !e.ok) return once('c2', `Windows ne connaît pas « ${e.text} ». Vérifie l’adresse : https://${RMM} ou ${UF.url}`);
  if (e.type === 'web-go' && e.ok && (r === 'clic' ? e.via !== 'fav' : e.via !== 'run')) return once('c3', r === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui, on clique : Edge › le favori ★.' : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R et l’adresse.');
  if (/^nj-(service|script)$/.test(e.type) && st.B?.mon.alerts.some((a) => a.state === 'new' && a.fixed?.(st.B.devices.find((d) => d.id === a.dev)))) return once('c5', 'Réparé ! L’alerte se ferme toute seule. Pour la retrouver (prendre en charge, créer un ticket) : Supervision › Alertes › filtre « Toutes ».');
  if (e.type === 'mon-close' && st.B?.mon.alerts.find((a) => a.id === e.id)?.fixed) return once('c4', 'Fermer l’alerte ne répare rien : la cause est toujours là, elle reviendra. Répare d’abord, l’alerte se fermera toute seule.');
  return false;
}
export const smission = (o) => mission({ island: 'supervision', minutes: 11, notes: () => [], start: () => 'Aller au poste →', where: () => 'Ton PC de technicien (PC-TECH-01)', state: () => ({}), react: (e, v, st, S) => supCoach(e, v, st, S), ...o, variant: () => ({ ...(o.variant || v6)() }) });
