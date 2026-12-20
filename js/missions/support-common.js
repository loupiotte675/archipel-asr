// Ingrédients communs de l'île Support : le parc inventé dans NinjaOne, le PC du technicien avec Edge,
// les deux chemins (favori / ⊞ + R, menu / recherche) et les objectifs qui reviennent souvent.
import { netPC } from '../sim/netpc.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { ninjaOne, demoNinja } from '../sim/ninja.js';
import { people, lanNet, officeWorld } from './common.js';
import { siteObj, siteCoach } from './telephonie-common.js';
import { pick, rint, shuffle } from '../ui.js';

export const RMM = 'rmm.entreprise.local';
export const SAM = 'Sam Durand (ton chef d’équipe)';
export const ME = 'Alex Dumont';
export const PATH_NJ = { goal: 'Ouvrir NinjaOne', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori ★ NinjaOne'], raccourci: ['⊞ Windows + R', `taper https://${RMM}`, 'OK'] };
export const PATH_DEV = { goal: 'Trouver le PC de la personne', clic: ['menu « Appareils »', 'le PC dans la liste'], raccourci: ['la recherche en haut', 'le nom de la personne (ou du PC)', 'Entrée'] };
export const PATH_TK = { goal: 'Créer un ticket', clic: ['menu « Gestion des tickets »', '＋ Créer un ticket'], raccourci: ['le bouton ＋ bleu en haut à droite'] };
const SERVICES = [['Accueil', 'ACCUEIL'], ['Comptabilité', 'COMPTA'], ['Commercial', 'COM'], ['Ressources humaines', 'RH'], ['Direction', 'DIR'], ['Logistique', 'LOG']];
const pad = (n) => String(n).padStart(2, '0');
export const upName = (u) => `${u.first} ${u.last.toUpperCase()}`;

// Les utilisateurs de l'entreprise et leurs PC (tout est inventé).
export function svVariant(n = 6) {
  const net = lanNet();
  const svcs = shuffle(SERVICES);
  const users = people(n).map((p, i) => { const [service, code] = svcs[i % svcs.length]; return { ...p, service, code, host: `PC-${code}-${pad(rint(1, 19))}`, ip: net.free(20, 90), id: `p${i + 1}`, ext: String(200 + i * 7) }; });
  return { ...net, users, u: users[0], u2: users[1], u3: users[2], ticket: rint(2100, 4800), tk: rint(1040, 1390) };
}

// Le parc dans NinjaOne. mod(model, v) ajoute les pannes de la mission.
export function njModel(v, mod) {
  const base = demoNinja();
  const svc = () => [{ name: 'Spooler', display: 'Spouleur d’impression', status: 'Running', start: 'Automatique' }, { name: 'NinjaRMMAgent', display: 'NinjaRMMAgent', status: 'Running', start: 'Automatique' }, { name: 'wuauserv', display: 'Windows Update', status: 'Running', start: 'Manuel' }];
  const devices = v.users.map((u) => ({ id: u.id, name: u.host, org: 'ent', location: u.service === 'Logistique' ? 'Agence' : 'Siège', role: 'Windows Desktop', os: 'Windows 11 Pro 24H2', user: u.full, ip: u.ip, online: true, disks: [{ letter: 'C:', size: 237, free: rint(70, 140) }], software: base.devices[0].software.slice(), patches: [{ kb: 'KB5048667', title: 'Mise à jour cumulative 2026-12', status: 'installed' }], services: svc(), activities: [{ t: 'Hier 18:02', text: 'Correctifs installés' }], alerts: [], policy: 'Postes - Standard', overrides: [], fields: { 'Nom complet': u.full, Service: u.service }, serial: `ENT${rint(10000, 99999)}` }));
  devices.push({ ...base.devices.find((d) => d.id === 's1'), ip: `${v.net}.5` });
  const m = { ...base, me: ME, devices, tickets: [], docs: [], orgs: [{ ...base.orgs[0], endUsers: v.users.map(upName) }] };
  mod?.(m, v);
  return m;
}
export const devOf = (m, u) => m.devices.find((d) => d.id === u.id);
// Pannes prêtes à l'emploi
export const breakSpooler = (d) => { d.services[0].status = 'Stopped'; d.services[0].onFix = (x) => { x.alerts = x.alerts.filter((a) => !/Spouleur/.test(a)); }; d.alerts.push('Service « Spouleur d’impression » arrêté'); };
export const breakDisk = (d, free = 8) => { d.disks[0].free = free; d.alerts.push('Low disk space : C: sous 10 %'); };
export const breakPatch = (d) => { d.pendingReboot = true; d.patches = [{ kb: 'KB5048685', title: 'Mise à jour cumulative 2026-12', status: 'failed', reason: 'Redémarrage en attente' }]; };
export const breakOffline = (d) => { d.online = false; d.lastSeen = 'hier 17:48'; d.wol = true; };
export const tkt = (m, t) => { m.tickets.push({ status: 'Nouveau', priority: 'Moyenne', type: 'PROBLEM', org: 'ent', location: 'Siège', notes: [], assignee: null, age: 0, ...t }); return t; };

// Le PC du technicien : bureau Windows, Edge avec le favori NinjaOne ; ⊞ + R accepte l'adresse.
export function njDesk({ S, v, model, apps = [], run = {}, start = 'dashboard', favorites }) {
  const nj = model ? ninjaOne({ S, model, start }) : null;
  const sites = nj ? [{ id: 'ninja', title: 'NinjaOne', url: `https://${RMM}`, el: nj.el, match: (u) => u === RMM || u === cleanUrl(RMM) }] : [];
  const web = edge({ S, sites, favorites: favorites || [{ label: 'NinjaOne', url: `https://${RMM}` }, { label: 'Intranet', url: 'intranet.entreprise.local' }] });
  const pc = { host: 'PC-TECH-01', user: 'technicien', mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [] };
  const world = officeWorld({ ...v, ip: v.free(100, 199) });
  world.records[RMM] = '52.47.0.10';
  let net = null;
  const runAny = (text) => {
    const t = text.trim();
    if (!/^https?:\/\//i.test(t) && !/^[\w-]+(\.[\w-]+)+\/?$/.test(t)) return false;
    net.desk.show('edge', 'run'); web.go(t, 'run');
    return true;
  };
  net = netPC({ S, pc, world, show: ['cmd'], desk: { runAny, run }, extraApps: [web.app, ...apps] });
  return { el: net.el, desk: net.desk, web, nj };
}

// Objectifs et conseils
export const openNj = (pre) => siteObj('ninja', 'NinjaOne', `https://${RMM}`, pre ? { pre } : undefined);
export const njCoach = (e, v, st, S, hello) => siteCoach(e, v, st, S, 'ninja', 'NinjaOne', hello);
const devWay = (e, v) => (v.route === 'clic' ? e.via !== 'search' : e.via === 'search');
export function devObj(who = (v) => v.u) {
  return {
    text: (v) => (v.route === 'clic' ? `Dans NinjaOne, ouvre la fiche du PC ${de2(who(v).first)} par le menu « Appareils ».` : `Dans NinjaOne, trouve le PC ${de2(who(v).first)} avec la recherche en haut.`),
    solution: (v) => (v.route === 'clic' ? `Menu « Appareils » › ${who(v).host}.` : `Recherche en haut : « ${who(v).first} » puis Entrée.`),
    hints: [(v) => (v.route === 'clic' ? 'Le menu de gauche de NinjaOne : « Appareils ».' : 'La barre « Rechercher : appareil, utilisateur, IP… » tout en haut.'), (v) => (v.route === 'clic' ? 'La colonne « Dernier utilisateur » dit à qui est chaque PC.' : `Tape le prénom « ${who(v).first} », puis Entrée.`)],
    done: (e, v) => e.type === 'nj-device' && e.id === who(v).id && devWay(e, v),
  };
}
export function devCoach(e, v, st, S, who = v.u) {
  if (e.type === 'nj-device' && e.id === who.id && !devWay(e, v)) { S.coach(v.route === 'clic' ? 'Bien trouvé ! Mais aujourd’hui, on s’entraîne par le menu « Appareils » : reviens à la liste et touche le PC.' : 'Bien trouvé ! Mais aujourd’hui, on s’entraîne avec la recherche en haut : tape le prénom, puis Entrée.'); return true; }
  if (e.type === 'nj-device' && e.id !== who.id) { S.coach(`Ce n’est pas le PC ${de2(who.first)}. Regarde « Dernier utilisateur ».`); return true; }
  if (e.type === 'nj-search' && e.n === 0) { S.coach(`Aucun résultat pour « ${e.q} ». Essaie juste le prénom.`); return true; }
  return false;
}
const tkWay = (e, v) => (v.route === 'clic' ? e.via === 'list' : e.via === 'plus');
export function newTkObj() {
  return {
    text: (v) => (v.route === 'clic' ? 'Ouvre un nouveau ticket : « Gestion des tickets » › « ＋ Créer un ticket ».' : 'Ouvre un nouveau ticket avec le bouton ＋ bleu, en haut à droite.'),
    solution: (v) => (v.route === 'clic' ? 'Menu « Gestion des tickets » › « ＋ Créer un ticket ».' : 'Le bouton ＋ en haut à droite.'),
    hints: [(v) => (v.route === 'clic' ? 'Le menu de gauche : l’icône 🎫.' : 'À droite de la barre de recherche.'), (v) => (v.route === 'clic' ? 'En haut de la liste : « ＋ Créer un ticket ».' : 'Le carré bleu avec un ＋.')],
    done: (e, v) => e.type === 'nj-ticket-new' && tkWay(e, v),
  };
}
export function tkCoach(e, v, st, S) {
  if (e.type === 'nj-ticket-new' && e.via && !tkWay(e, v)) { S.coach(v.route === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui on clique : Annuler, puis « Gestion des tickets » › « ＋ Créer un ticket ».' : 'Ça marche aussi ! Mais aujourd’hui on prend le raccourci : Annuler, puis le ＋ bleu en haut à droite.'); return true; }
  if (e.type === 'nj-ticket-created' && !e.ok) { S.coach(`NinjaOne refuse : ${e.err}`); return true; }
  return false;
}
export const de2 = (n) => (/^[aeiouéèêhi]/i.test(n) ? `d’${n}` : `de ${n}`);
export const pickU = (v, not = []) => pick(v.users.filter((u) => !not.includes(u)));
// Un objet de ticket bien écrit : « élément - symptôme », court, sans nom de personne.
export const goodSubject = (s) => /\S.*\s[-–]\s.*\S/.test(s) && s.length <= 70;

// Un petit schéma en boîtes reliées : items = [[emoji, titre, sous-titre], …] ; on = jusqu'où c'est vert.
export function flow(items, on = -1, bad = -1) {
  const w = 128, gap = 30, W = items.length * (w + gap) - gap + 20;
  const box = (it, i) => { const x = 10 + i * (w + gap); const fill = i === bad ? '#fde2df' : i <= on ? '#e2f5e7' : '#f2f5f8'; const st = i === bad ? '#c42b1c' : i <= on ? '#2d9d5a' : '#9fb0bd';
    return `<rect x="${x}" y="12" width="${w}" height="86" rx="12" fill="${fill}" stroke="${st}" stroke-width="2"/><text x="${x + w / 2}" y="44" font-size="24" text-anchor="middle">${it[0]}</text><text x="${x + w / 2}" y="68" font-size="13" font-weight="700" text-anchor="middle" fill="#1d2731">${it[1]}</text><text x="${x + w / 2}" y="86" font-size="11" text-anchor="middle" fill="#5b6b78">${it[2] || ''}</text>`
      + (i < items.length - 1 ? `<path d="M${x + w + 4} 55 h${gap - 10}" stroke="#7b8a96" stroke-width="2" marker-end="url(#ar)"/>` : ''); };
  return `<svg viewBox="0 0 ${W} 110" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif" role="img"><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#7b8a96"/></marker></defs>${items.map(box).join('')}</svg>`;
}
// Objectif : enregistrer un ticket avec la bonne priorité / le bon statut.
export const saveObj = (text, id, check, solution, hints) => ({ text, solution, hints: hints || ['Ouvre le ticket dans « Gestion des tickets ».', 'Change la liste, puis « Enregistrer ».'], done: (e, v, st) => e.type === 'nj-ticket-saved' && e.id === (typeof id === 'function' ? id(v, st) : id) && check(e, v, st) });
// Objectif : un commentaire (privé ou public) sur un ticket, avec une vérification du texte.
export const noteObj = (text, id, check, solution, hints) => ({ text, solution, hints: hints || ['Ouvre le ticket dans « Gestion des tickets ».', 'Écris le commentaire, puis « Enregistrer ».'], done: (e, v, st) => e.type === 'nj-comment' && e.id === (typeof id === 'function' ? id(v, st) : id) && check(e, v, st) });
// Le jargon qu'un utilisateur ne comprend pas.
export const JARGON = /\b(dns|dhcp|gpo|spouleur|spooler|registre|powershell|system|kb\d+|smb|vlan|ip|service windows|agent|rmm|n2)\b/i;
