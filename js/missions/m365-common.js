// Ingrédients communs de l'île Microsoft 365 : la variante (l'équipe et les nouveaux), le tenant, le PC du technicien
// avec Edge (centre d'administration, Entra, Exchange, Defender, Teams, SharePoint, DNS) et PowerShell, les chemins et
// les objectifs qui reviennent. Tout est inventé.
import { h, pick, rint } from '../ui.js';
import { netPC } from '../sim/netpc.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { tenant, m365Admin, m365Entra, graphCmds, SKUS } from '../sim/m365.js';
import { exoAdmin, exoCmds, mbox, BOX_TYPE } from '../sim/exchange.js';
import { outlookApp } from '../sim/outlook.js';
import { traceExtra, defender, dnsZone, dnsPage, mailCmds } from '../sim/m365mail.js';
import { teamsAdmin, sharepoint, teamsCmds, addTeam } from '../sim/collab.js';
import { inboxCmds, intune, addRule } from '../sim/m365sec.js';
import { officeWorld, people } from './common.js';
import { svVariant, de2, flow } from './support-common.js';
import { exObj, siteCoach } from './telephonie-common.js';
import { newPC } from './poste-common.js';

export { h, pick, rint, de2, flow, exObj, SKUS, mbox, BOX_TYPE, addTeam, addRule };
import { SAM } from './support-common.js';
export { SAM };
const arrow = (a) => a.join(' › ');
export const HOSTS = { admin: 'admin.microsoft.com', entra: 'entra.microsoft.com', exo: 'admin.exchange.microsoft.com', def: 'security.microsoft.com', teams: 'admin.teams.microsoft.com', sp: 'entreprise.sharepoint.com', dns: 'manager.domainefacile.fr', intune: 'intune.microsoft.com' };
export const LABELS = { admin: 'Admin Microsoft 365', entra: 'Entra', exo: 'Exchange', def: 'Defender', teams: 'Teams admin', sp: 'SharePoint', dns: 'DomaineFacile', intune: 'Intune' };
export const TITLES = { admin: 'Centre d’administration Microsoft 365', entra: 'Microsoft Entra', exo: 'Centre d’administration Exchange', def: 'Microsoft Defender', teams: 'Centre d’administration Teams', sp: 'SharePoint', dns: 'DomaineFacile · Gestion DNS', intune: 'Microsoft Intune' };

// ---------- La variante ----------
export function m3Variant(n = 6) {
  const v = svVariant(n);
  const taken = new Set(v.users.map((u) => u.login));
  v.news = people(14).filter((p) => !taken.has(p.login)).slice(0, 4);
  v.n1 = v.news[0]; v.n2 = v.news[1]; v.n3 = v.news[2]; v.n4 = v.news[3];
  v.users.forEach((u) => { u.upn = `${u.login}@entreprise.fr`; });
  v.news.forEach((u) => { u.upn = `${u.login}@entreprise.fr`; });
  return v;
}
export const upnOf = (p) => `${p.login}@entreprise.fr`;
// Le tenant de l'entreprise : les utilisateurs de la variante, deux comptes d'administration, des groupes.
export function m3Tenant(v, mod) {
  const T = tenant({
    skus: { std: 12, prem: 4 },
    users: [...v.users.map((u) => ({ first: u.first, last: u.last, login: u.login, service: u.service, lic: ['std'] })),
      { first: 'Technicien', last: 'Informatique', login: 'technicien', service: 'Équipe technique', lic: ['prem'], roles: ['Administrateur général'] },
      { first: 'Secours', last: 'Urgence', display: 'Compte de secours (urgence)', upn: 'urgence@entreprise.onmicrosoft.com', service: '', lic: [], roles: ['Administrateur général'], sessions: 0 }],
    groups: [{ name: 'Licence Premium', type: 'sec', sku: 'prem', members: [] }, { name: 'Tout le personnel', type: 'm365', mail: 'personnel@entreprise.fr', members: v.users.map((u) => u.upn) }],
    health: [{ id: 'EX' + rint(700000, 799999), service: 'Exchange Online', status: 'ok' }, { id: 'TM' + rint(300000, 399999), service: 'Microsoft Teams', status: 'ok' }, { id: 'SP' + rint(100000, 199999), service: 'SharePoint Online', status: 'ok' }, { id: 'OD' + rint(100000, 199999), service: 'OneDrive', status: 'ok' }],
  });
  mod?.(T, v);
  return T;
}

// ---------- Le PC du technicien ----------
// m3Desk({ S, v, T, sites: ['admin','entra'], cmds, extraApps })
export function m3Desk({ S, v, T, sites = ['admin'], cmds = null, extraApps = [], views = {}, exo = {}, host = 'PC-TECH-01', outlook = null, def = {}, Z = null }) {
  T.mails ||= [];
  const zone = Z || dnsZone();
  const V = { ...views };
  if (sites.includes('admin') && !V.admin) V.admin = m365Admin({ S, T });
  if (sites.includes('entra') && !V.entra) V.entra = m365Entra({ S, T });
  if (sites.includes('exo') && !V.exo) V.exo = exoAdmin({ S, T, ...exo, extra: { trace: traceExtra({ S, T }), ...(exo.extra || {}) } });
  if (sites.includes('def') && !V.def) V.def = defender({ S, T, dnsZone: zone, ...def });
  if (sites.includes('dns') && !V.dns) V.dns = dnsPage({ S, Z: zone, T });
  if (sites.includes('teams') && !V.teams) V.teams = teamsAdmin({ S, T });
  if (sites.includes('sp') && !V.sp) V.sp = sharepoint({ S, T });
  if (sites.includes('intune') && !V.intune) V.intune = intune({ S, T });
  const list = sites.filter((s) => V[s]).map((id) => {
    const host = HOSTS[id];
    return { id, title: TITLES[id], url: `https://${host}`, el: V[id].el, match: (u) => { if (u === host || u.startsWith(host + '/')) { const p = u.slice(host.length).replace(/^\/+/, ''); if (p && V[id].route) V[id].route(p); return true; } return false; } };
  });
  const web = edge({ S, sites: list, favorites: [...sites.filter((s) => V[s]).map((id) => ({ label: LABELS[id], url: `https://${HOSTS[id]}` })), { label: 'Intranet', url: 'intranet.entreprise.local' }] });
  const pc = newPC(v, { host });
  const ol = outlook ? outlookApp({ S, T, ...outlook }) : null;
  const world = officeWorld({ ...v, ip: v.free(100, 199) });
  world.records ||= {}; Object.values(HOSTS).forEach((x, i) => { world.records[x] = `20.190.${i}.10`; });
  const g = graphCmds({ S, T }); const x = exoCmds({ S, T }); const mc = mailCmds({ S, T, Z: zone }); const tc = teamsCmds({ S, T }); const ic = inboxCmds({ S, T });
  world.cmds = async (line, l, io, fromPs) => { if (cmds) { const r = await cmds(line, l, io, fromPs); if (r !== false) return r; } const r2 = await x(line, l, io, fromPs); if (r2 !== false) return r2; const r3 = await mc(line, l, io, fromPs); if (r3 !== false) return r3; const r4 = await tc(line, l, io, fromPs); if (r4 !== false) return r4; const r5 = await ic(line, l, io, fromPs); if (r5 !== false) return r5; return g(line, l, io, fromPs); };
  let net = null;
  const runAny = (text) => { const t = text.trim(); if (!/^https?:\/\//i.test(t) && !/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(t)) return false; net.desk.show('edge', 'run'); web.go(t, 'run'); return true; };
  net = netPC({ S, pc, world, show: ['cmd', 'ps'], desk: { runAny, run: ol ? { outlook: 'outlook', 'outlook.exe': 'outlook' } : {}, links: {} }, extraApps: [web.app, ...(ol ? [ol] : []), ...extraApps] });
  const out = { el: net.el, desk: net.desk, web, T, V, pc, ol, Z: zone };
  S.st.m3 = out; S.st.T = T;
  return out;
}

// ---------- Les chemins ----------
export const DEEP = { admin: { users: '#/users', deleted: '#/deletedusers', groups: '#/groups', licenses: '#/licenses', roles: '#/rolemanagement', health: '#/servicehealth', domains: '#/domains' }, entra: { users: '#view/users', signins: '#view/signins', ca: '#view/conditionalaccess' }, exo: { mailboxes: '#/mailboxes', groups: '#/groups', resources: '#/resources', trace: '#/messagetrace', rules: '#/transportrules' }, def: { quarantine: 'quarantine', dkim: 'authentication', outbound: 'antispam', submissions: 'reportsubmission', score: 'securescore' }, dns: { zone: 'zone' }, teams: { teams: '#/teams', guest: '#/orgwidesettings/guestaccess' }, intune: { devices: '#view/devices' } };
export const urlOf = (site, page) => `https://${HOSTS[site]}/${(DEEP[site] || {})[page] || ''}`.replace(/\/$/, '');
export const pathOf = (site, page, clicTail = []) => ({ goal: `Ouvrir ${TITLES[site]}`, clic: ['⊞ Démarrer', 'Microsoft Edge', `favori ★ ${LABELS[site]}`, ...clicTail], raccourci: ['⊞ Windows + R', urlOf(site, page), 'OK'] });
const okVia = (via, r) => (r === 'clic' ? via === 'fav' : via === 'run');

// Ouvrir un site (clic : favori ; raccourci : ⊞ + R et l'adresse, éventuellement directe).
export function siteObj2(site, page, pre = 'Sur ton PC : ') {
  return {
    text: (v) => (v.route === 'clic' ? `${pre}ouvre ${TITLES[site]} en cliquant (Edge › favori ★ ${LABELS[site]}).` : `${pre}ouvre ${TITLES[site]} avec ⊞ Windows + R et l’adresse${page ? ' directe' : ''}.`),
    solution: (v) => (v.route === 'clic' ? `⊞ Démarrer › Microsoft Edge › favori ★ ${LABELS[site]}.` : `⊞ Windows + R › ${urlOf(site, page)} › OK.`),
    hints: [(v) => (v.route === 'clic' ? 'Edge est dans le menu Démarrer. Les favoris sont sous la barre d’adresse.' : 'Sous le bureau : « ⊞ Windows » puis « R ».'), (v) => (v.route === 'clic' ? `Le favori « ★ ${LABELS[site]} ».` : `Tape ${urlOf(site, page)} puis OK.`)],
    done: (e, v) => e.type === 'web-go' && e.ok && e.site === site && okVia(e.via, v.route),
  };
}
// Arriver sur une page : clic = menu de gauche ; raccourci = l'adresse directe.
export function pageObj(site, page, label) {
  return {
    text: (v) => (v.route === 'clic' ? `Va dans « ${label} » (menu de gauche).` : `Va directement dans « ${label} » : ⊞ Windows + R › ${urlOf(site, page)}.`),
    solution: (v) => (v.route === 'clic' ? `Menu de gauche › ${label}.` : `⊞ Windows + R › ${urlOf(site, page)} › OK.`),
    hints: [(v) => (v.route === 'clic' ? 'Le menu à gauche du portail.' : 'L’adresse avec la page au bout (après le #) ouvre directement la bonne page.')],
    done: (e, v) => e.type === 'm3-page' && e.site === site && e.page === page && (v.route === 'clic' ? e.via === 'nav' : e.via === 'url'),
  };
}
// Ouvrir le site ET arriver sur la page (un seul objectif) — clic : favori puis menu ; raccourci : adresse directe.
export function goObj(site, page, label, pre = 'Sur ton PC : ') {
  return {
    text: (v) => (v.route === 'clic' ? `${pre}ouvre ${TITLES[site]} (Edge › favori ★ ${LABELS[site]}), puis « ${label} ».` : `${pre}ouvre directement « ${label} » : ⊞ Windows + R › ${urlOf(site, page)}.`),
    solution: (v) => (v.route === 'clic' ? `⊞ Démarrer › Microsoft Edge › favori ★ ${LABELS[site]} › ${label}.` : `⊞ Windows + R › ${urlOf(site, page)} › OK.`),
    hints: [(v) => (v.route === 'clic' ? 'Edge, puis le favori, puis le menu de gauche.' : 'Sous le bureau : « ⊞ Windows » puis « R ». L’adresse avec la page au bout ouvre directement la bonne page.'), (v) => (v.route === 'clic' ? `Le favori « ★ ${LABELS[site]} ».` : `L’adresse : ${urlOf(site, page)}`)],
    done: (e, v, st) => { if (e.type === 'web-go' && e.ok && e.site === site) st[`via_${site}`] = e.via; return e.type === 'm3-page' && e.site === site && e.page === page && (v.route === 'clic' ? e.via === 'nav' && st[`via_${site}`] === 'fav' : e.via === 'url'); },
  };
}
export function m3Coach(e, v, st, S, site, hello) {
  const r = v.route;
  (st.open ||= {});
  if (st.open[site]) return false;
  if (e.type === 'sh-start' && r === 'clic') { S.coach('Le menu Démarrer est ouvert : touche « Microsoft Edge ».'); return true; }
  if (e.type === 'sh-run-open' && r === 'clic') { S.coach(`Exécuter, c’est le chemin des raccourcis. Aujourd’hui, on clique : Edge, puis le favori « ★ ${LABELS[site]} ».`); return true; }
  if (e.type === 'sh-run' && !e.ok) { S.coach(`Windows ne connaît pas « ${e.text} ». Une adresse web commence par https://`); return true; }
  if (e.type === 'app-open' && e.id === 'edge' && e.via !== 'run' && e.via !== 'taskbar') { S.coach(r === 'clic' ? `Voici Edge. Dans la barre des favoris, touche « ★ ${LABELS[site]} ».` : 'Aujourd’hui, on s’entraîne au raccourci : ferme Edge (✕), puis ⊞ Windows + R et l’adresse.'); return true; }
  if (e.type === 'web-go' && !e.ok) { S.coach(`Adresse inconnue : « ${e.url} ». Vérifie l’orthographe.`); return true; }
  if (e.type === 'web-go' && e.ok && e.site === site) {
    if (okVia(e.via, r)) { st.open[site] = true; if (hello) S.coach(typeof hello === 'function' ? hello(v) : hello); return true; }
    S.coach(r === 'clic' ? `Ça marche aussi ! Mais aujourd’hui, on clique : Edge › favori « ★ ${LABELS[site]} ».` : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R et l’adresse.');
    return true;
  }
  return false;
}
export const W_TECH = 'Ton PC de technicien';
export const tk = (v, cat, subject, message, short, solved, who) => ({ from: who ? who.full || `${who.first} ${who.last}` : SAM, service: who ? who.service || '' : 'Équipe technique', host: who?.host || 'PC-TECH-01', category: `Microsoft 365 › ${cat}`, subject, message, short, solved });
export const PS_PATH = { goal: 'Ouvrir PowerShell', clic: ['⊞ Démarrer', 'Système Windows', 'Windows PowerShell'], raccourci: ['⊞ Windows + R', 'powershell', 'OK'] };
export const psObj = (text, re, solution, hints) => ({ text, solution, hints: hints || ['⊞ Windows + R › powershell, puis tape la commande.', `La commande : ${solution}`], done: (e) => e.type === 'cmd' && e.ps && re.test(e.line) });
