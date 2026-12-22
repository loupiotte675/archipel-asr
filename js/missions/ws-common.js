// Ingrédients communs de l'île Windows Server : le serveur (Gestionnaire de serveur, Serveur local, Windows Update,
// l'assistant des rôles, les consoles DHCP / DNS / fichiers / FSRM / DFS / Sites et services / Observateur d'événements,
// et Windows PowerShell avec les cmdlets serveur). Les deux chemins :
//   clic      = Gestionnaire de serveur › Outils › la console (à la souris)
//   raccourci = ⊞ Windows + R › powershell (les cmdlets)
// Tout est inventé : Entreprise, entreprise.local, 192.168.x.x.
import { h, pick, rint, shuffle } from '../ui.js';
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { serverDesk, eventViewerApp } from '../sim/winadmin.js';
import { createCmd, PS_ICON } from '../sim/cmd.js';
import { psEngine } from '../sim/psengine.js';
import { rolesApp } from '../sim/roles.js';
import { srvWorld, scope, rec, findScope, findZone, scopeSize, scopeUsed, resolve, localApp, updateApp, dhcpApp, dnsApp, fsmApp, fsrmApp, dfsApp, sitesApp, promoteApp, srvCmds, evLogs, ipNum, numIp } from '../sim/winsrv.js';
import { psWorld, psVariant, ev, openPs, NOW, DAY } from './ps-common.js';
import { flow } from './support-common.js';
import { exObj } from './telephonie-common.js';

export { h, pick, rint, shuffle, flow, exObj, scope, rec, findScope, findZone, scopeSize, scopeUsed, resolve, ev, openPs, NOW, DAY, ipNum, numIp };
export const W_WS = 'Le serveur SRV-DC01 (salle serveur)';
export const SAM = 'Sam Durand';
export const DOM = 'entreprise.local';
export const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
export const tk = (v, cat, subject, message, short, solved, who) => ({ from: who ? who.full : SAM, service: who ? who.service : 'Équipe technique', host: who?.host || 'PC-TECH-01', category: `Windows Server › ${cat}`, subject, message, short, solved });
export const net = (ip) => ip.split('.').slice(0, 3).join('.');
export const R = (v, clic, ps) => (v.route === 'clic' ? clic : ps);

// ---------- Les consoles ----------
export const TOOL = {
  local: { label: 'Serveur local', where: 'Gestionnaire de serveur › Serveur local (à gauche)' },
  roles: { label: 'Ajouter des rôles et des fonctionnalités', where: 'Gestionnaire de serveur › Gérer › Ajouter des rôles et des fonctionnalités' },
  wu: { label: 'Windows Update', where: 'Gestionnaire de serveur › Serveur local › « Dernière recherche de mises à jour »' },
  dhcp: { label: 'DHCP', where: 'Gestionnaire de serveur › Outils › DHCP' },
  dns: { label: 'DNS', where: 'Gestionnaire de serveur › Outils › DNS' },
  fsm: { label: 'Services de fichiers et de stockage', where: 'Gestionnaire de serveur › Services de fichiers et de stockage (à gauche)' },
  fsrm: { label: 'Gestionnaire de ressources du serveur de fichiers', where: 'Gestionnaire de serveur › Outils › Gestionnaire de ressources du serveur de fichiers' },
  dfs: { label: 'Gestion du système de fichiers distribués DFS', where: 'Gestionnaire de serveur › Outils › Gestion du système de fichiers distribués DFS' },
  sites: { label: 'Sites et services Active Directory', where: 'Gestionnaire de serveur › Outils › Sites et services Active Directory' },
  promo: { label: 'Promouvoir ce serveur en contrôleur de domaine', where: 'Gestionnaire de serveur › le drapeau 🚩 en haut' },
  eventvwr: { label: 'Observateur d’événements', where: 'Gestionnaire de serveur › Outils › Observateur d’événements' },
};
// Ouvrir l'outil du jour : la console (clic) ou PowerShell (raccourci).
export const openTool = (t) => ({
  text: (v) => R(v, `Ouvre « ${TOOL[t].label} » : ${TOOL[t].where}.`, 'Ouvre PowerShell : ⊞ Windows + R › powershell.'),
  solution: (v) => R(v, TOOL[t].where + '.', '⊞ Windows + R › powershell › OK.'),
  hints: [(v) => R(v, 'Le Gestionnaire de serveur s’ouvre tout seul sur un serveur. Les consoles d’administration sont dans le menu « Outils », en haut à droite.', 'Sous le bureau : « ⊞ Windows » puis « R ». Tape powershell.'), (v) => R(v, `Cherche « ${TOOL[t].label} ».`, 'C’est la fenêtre bleue : Windows PowerShell.')],
  done: (e, v) => e.type === 'app-open' && (v.route === 'clic' ? e.id === t && e.via !== 'run' : e.id === 'ps' && e.via === 'run'),
});
// Un objectif métier : l'évènement type, avec test(e, v, st). sol = [à la souris, en PowerShell].
export const H2 = 'Dernier indice : relis l’intro de la fiche, tout y est.';
export const act = (text, sol, type, test, hint) => ({ text, solution: (v) => [].concat(sol)[v.route === 'clic' ? 0 : [].concat(sol).length - 1], type: 'cmd', hints: [[].concat(hint || 'Relis le ticket : les valeurs y sont, ou bien tu dois les trouver sur le serveur.')[0], H2], done: (e, v, st) => [].concat(type).includes(e.type) && test(e, v, st) });
// Une commande PowerShell lancée sans erreur.
export const ran = (text, sol, test, hint) => ({ text, solution: sol, type: 'cmd', hints: [hint || 'Get-Help <commande> -Examples montre des exemples.', H2], done: (e) => e.type === 'ps-run' && !e.err && test(e) });
export const usedCmd = (e, ...cs) => e.type === 'ps-run' && !e.err && cs.every((c) => e.cmds?.includes(c));
// Voir une information : la console (évènement) ou la commande PowerShell.
export const look = (text, sol, guiEv, cmds, hint) => ({ text, solution: (v) => [].concat(sol)[v.route === 'clic' ? 0 : [].concat(sol).length - 1], hints: [hint || 'Ouvre la bonne console (ou lance la commande) et lis.', H2], done: (e) => (typeof guiEv === 'function' ? guiEv(e) : [].concat(guiEv).includes(e.type)) || (e.type === 'ps-run' && !e.err && [].concat(cmds).some((c) => e.cmds?.includes(c))) });

export const paths = (t, gui, ps) => [{ goal: 'Ouvrir l’outil', clic: TOOL[t].where.split(' › '), raccourci: ['⊞ Windows + R', 'powershell', 'OK'] }, { goal: 'Faire le travail', clic: [].concat(gui), raccourci: [].concat(ps) }];
export const psPaths = (cmds) => [{ goal: 'Ouvrir PowerShell', clic: ['⊞ Démarrer', 'Windows PowerShell'], raccourci: ['⊞ Windows + R', 'powershell', 'OK'] }, { goal: 'Lancer les commandes', clic: [].concat(cmds), raccourci: [].concat(cmds) }];

// ---------- Le monde du jour ----------
const KBS = ['KB5049983', 'KB5050577', 'KB5051979', 'KB5052819', 'KB5053603', 'KB5054982', 'KB5055526', 'KB5056569'];
export function wsWorld(v, o = {}) {
  const E = psWorld(v);
  E.host = o.host || 'SRV-DC01';
  const W = srvWorld({ host: E.host, roles: new Set(o.roles || ['ad-ds', 'dns', 'fs']), ...(o.w || {}) });
  W.events = E.events;
  W.hotfix = KBS.slice(0, 4).map((kb, i) => ({ kb, date: `${String(10 + i * 4).padStart(2, '0')}/${pick(['09', '10'])}/2026` }));
  W.dns.zones[0].recs = [rec('@', 'A', W.ip), rec('srv-dc01', 'A', W.ip), rec('srv-fic01', 'A', '192.168.10.12'), rec('srv-app01', 'A', '192.168.10.14'), rec('srv-imp01', 'A', '192.168.10.18'), rec('@', 'MX', 'mail.entreprise.example')];
  if (W.host !== 'SRV-DC01' && !W.dns.zones[0].recs.some((r) => r.name === W.host.toLowerCase())) W.dns.zones[0].recs.push(rec(W.host.toLowerCase(), 'A', W.ip));
  return { E, W };
}
export const KB_LIST = KBS;
// Des baux : n PC qui ont pris une adresse dans l'étendue (en sautant les exclusions et les réservations).
export function fillLeases(s, n, names) {
  const ex = (ip) => s.excl.some(([a, b]) => ipNum(ip) >= ipNum(a) && ipNum(ip) <= ipNum(b)) || s.resv.some((r) => r.ip === ip);
  let k = ipNum(s.start);
  for (let i = 0; i < n && k <= ipNum(s.end); k++) { const ip = numIp(k); if (ex(ip)) continue; const nm = names?.[i] || `PC-${pick(['COMPTA', 'RH', 'COM', 'LOG', 'DIR'])}-${String(rint(1, 40)).padStart(2, '0')}`; s.leases.push({ ip, name: nm, exp: `${rint(23, 30)}/12/2026 ${String(rint(8, 18)).padStart(2, '0')}:${String(rint(0, 59)).padStart(2, '0')}`, mac: mac() }); i++; }
  return s;
}
export const mac = () => ['00-15-5D', ...Array.from({ length: 3 }, () => rint(0, 255).toString(16).toUpperCase().padStart(2, '0'))].join('-');

// ---------- Le serveur ----------
// tools : les consoles en plus (dhcp, dns, fsm, fsrm, dfs, sites, promo, eventvwr). Serveur local, Windows Update,
// l'assistant des rôles et PowerShell sont toujours là.
export function wsServer({ S, E, W, tools = [] }) {
  S.st.E = E; S.st.W = W;
  const ext = srvCmds({ S, W });
  const eng = psEngine({ S, E, ext });
  const parts = [
    () => {
      const con = createCmd({ user: E.user, ps: true, onCommand: async (line, io) => { if (!line) return; S.emit('cmd', { line, ps: true }); await eng.run(line, io, 'console'); } });
      return { app: { id: 'ps', title: 'Windows PowerShell', short: 'PowerShell', icon: PS_ICON, el: con.el, search: ['powershell', 'windows powershell'] }, con, run: { powershell: 'ps', 'powershell.exe': 'ps' } };
    },
    (host) => ({ app: localApp({ S, W, host }) }),
    (host) => ({ app: updateApp({ S, W, host }), run: { 'ms-settings:windowsupdate': 'wu', 'ms-settings:windowsupdate-options': 'wu' } }),
    () => ({ app: rolesApp({ S, srv: W, onAdd: (id) => { if (id === 'dhcp') W.dhcp.installed = true; W.refresh(); } }) }),
  ];
  const MAKE = { dhcp: [dhcpApp, 'dhcpmgmt.msc'], dns: [dnsApp, 'dnsmgmt.msc'], fsm: [fsmApp], fsrm: [fsrmApp, 'fsrm.msc'], dfs: [dfsApp, 'dfsmgmt.msc'], sites: [sitesApp, 'dssite.msc'], promo: [promoteApp] };
  for (const t of tools) {
    if (t === 'eventvwr') { parts.push((host) => ({ app: eventViewerApp({ S, logs: evLogs(W), host }), run: { eventvwr: 'eventvwr', 'eventvwr.msc': 'eventvwr' } })); continue; }
    const [fn, msc] = MAKE[t];
    parts.push((host) => ({ app: fn({ S, W, host }), run: msc ? { [msc]: t } : {} }));
  }
  const d = serverDesk(S, parts);
  return { ...d, E, W, eng };
}
// La simulation habituelle : exercices (facultatifs) + le serveur.
export const wsSim = (S, E, W, tools, exs) => { const el = wrap(exs ? exercises(S, exs).el : null, wsServer({ S, E, W, tools }).el); el.__ps = E; el.__ws = W; el.__v = S.v; return el; };

// ---------- Conseils ----------
export function wsCoach(e, v, st, S) {
  const r = v.route;
  if (e.type === 'sh-run-open' && r === 'clic' && !st.c2) { st.c2 = true; S.coach('Aujourd’hui, on passe par le Gestionnaire de serveur, à la souris.'); return true; }
  if (e.type === 'sh-start' && r === 'raccourci' && !st.c3) { st.c3 = true; S.coach('Aujourd’hui, on s’entraîne en PowerShell : ⊞ Windows + R › powershell.'); return true; }
  if (e.type === 'app-open' && e.id === 'ps' && e.first) { S.coach('PowerShell est prêt. Les commandes de la fiche marchent ici. Get-Help <commande> -Examples si tu bloques.'); return true; }
  if (e.type === 'ps-run' && e.err && !st.cErr) { st.cErr = true; S.coach('Message rouge = PowerShell explique ce qui ne va pas. Lis-le jusqu’au bout.'); return true; }
  return false;
}

// Une mission de l'île, avec les valeurs par défaut.
export const wmission = (o) => mission({ island: 'winsrv', minutes: 12, start: () => 'Aller au serveur →', where: () => W_WS, state: () => ({}), react: (e, v, st, S) => wsCoach(e, v, st, S), ...o, variant: () => ({ ...psVariant(), ...(o.variant ? o.variant() : {}) }) });
