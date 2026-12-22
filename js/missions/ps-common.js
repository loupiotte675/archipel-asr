// Ingrédients communs de l'île PowerShell : le serveur SRV-DC01 (console Windows PowerShell + PowerShell ISE),
// le petit moteur PowerShell (sim/psengine.js), les données de l'entreprise (comptes AD, services, fichiers, journaux,
// serveurs joignables) et les objectifs qui reviennent. Les deux chemins : clic = Démarrer › Windows PowerShell ;
// raccourci = ⊞ Windows + R › powershell. Tout est inventé.
import { h, pick, rint, shuffle } from '../ui.js';
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { serverDesk } from '../sim/winadmin.js';
import { createCmd, PS_ICON } from '../sim/cmd.js';
import { psEngine, psEnv, adUser, addFile, addDir, readFile, NOW } from '../sim/psengine.js';
import { svVariant, flow } from './support-common.js';
import { exObj } from './telephonie-common.js';
import { people } from './common.js';

export { h, pick, rint, shuffle, flow, exObj, psEnv, adUser, addFile, addDir, readFile, NOW };
export const W_PS = 'Le serveur SRV-DC01 (salle serveur)';
export const SAM = 'Sam Durand';
export const DAY = 86400000;
export const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
export const ex = (S, list) => exercises(S, list).el;
export const tk = (v, cat, subject, message, short, solved, who) => ({ from: who ? who.full : SAM, service: who ? who.service : 'Équipe technique', host: who?.host || 'PC-TECH-01', category: `PowerShell › ${cat}`, subject, message, short, solved });
export const PATH_PS = { goal: 'Ouvrir PowerShell', clic: ['⊞ Démarrer', 'Windows PowerShell'], raccourci: ['⊞ Windows + R', 'powershell', 'OK'] };
export const psPath = (goal, cmds) => ({ goal, clic: ['Démarrer › Windows PowerShell', ...[].concat(cmds)], raccourci: ['⊞ Windows + R › powershell', ...[].concat(cmds)] });
const ISE_ICON = PS_ICON.replace('#012456', '#2b5797');

// ---------- Les données de l'entreprise ----------
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z]/g, '').toLowerCase();
export const DEPTS = ['Compta', 'RH', 'Commercial', 'Direction', 'Informatique', 'Logistique'];
const svcList = (more = []) => [['Spooler', 'Spouleur d’impression'], ['W32Time', 'Temps Windows'], ['WinRM', 'Gestion à distance de Windows (WS-Management)'], ['LanmanServer', 'Serveur'], ['EventLog', 'Journal d’événements Windows'], ['NinjaRMMAgent', 'NinjaRMMAgent'], ['wuauserv', 'Windows Update', 'Stopped', 'Manual'], ...more].map(([Name, DisplayName, Status = 'Running', StartType = 'Automatic']) => ({ __t: 'Service', Name, DisplayName, Status, StartType }));
export const ev = (LogName, Id, LevelDisplayName, ProviderName, Message, ago) => ({ __t: 'Event', LogName, Id, LevelDisplayName, ProviderName, Message, TimeCreated: { __t: 'DateTime', v: NOW - ago } });
// Un serveur joignable (Invoke-Command, Enter-PSSession, Test-Connection).
export const srv = (host, o = {}) => ({ host, ip: o.ip || `192.168.10.${rint(11, 60)}`, online: true, winrm: true, ports: [135, 445, 3389, 5985], services: svcList(o.svc || []), disks: o.disks || [{ DeviceID: 'C:', Size: 100, FreeSpace: rint(30, 60) }], os: { Caption: 'Microsoft Windows Server 2022 Standard', LastBootUpTime: { __t: 'DateTime', v: NOW - rint(3, 40) * DAY } }, events: o.events || [], processes: o.processes || [{ __t: 'Process', Name: 'svchost', Id: 912, CPU: 12.4, WS: 60 }, { __t: 'Process', Name: 'NinjaRMMAgent', Id: 3012, CPU: 4.1, WS: 110 }], ...o });

// E = l'environnement du jour. Comptes AD variés, groupes, serveurs, fichiers, journaux.
export function psWorld(v, o = {}) {
  const ppl = v.ppl;
  const E = psEnv({ ad: true, ...o.env });
  const deps = o.deps || ['Compta', 'Compta', 'Compta', 'RH', 'RH', 'Commercial', 'Commercial', 'Commercial', 'Commercial', 'Direction', 'Informatique', 'Informatique', 'Logistique', 'Logistique'];
  const titles = { Compta: 'Comptable', RH: 'Chargée RH', Commercial: 'Commercial', Direction: 'Directrice', Informatique: 'Technicien', Logistique: 'Magasinier' };
  const city = ['Lyon', 'Lyon', 'Lyon', 'Grenoble'];
  E.users = ppl.map((p, i) => adUser({ SamAccountName: plain(p.first[0] + p.last), GivenName: p.first, Surname: p.last, Department: deps[i % deps.length], Title: titles[deps[i % deps.length]], City: city[i % city.length], OU: deps[i % deps.length], LastLogonDate: { __t: 'DateTime', v: NOW - v.days[i] * DAY }, PasswordLastSet: { __t: 'DateTime', v: NOW - v.pwd[i] * DAY } }));
  // Les irréguliers : un désactivé, un inactif depuis longtemps, un verrouillé.
  const [dis, old, lock] = v.odd.map((i) => E.users[i]);
  dis.Enabled = false; dis.LastLogonDate = { __t: 'DateTime', v: NOW - 120 * DAY };
  old.LastLogonDate = { __t: 'DateTime', v: NOW - v.oldDays * DAY };
  lock.LockedOut = true;
  E.groups = {}; for (const d of DEPTS) E.groups[`GG_${d}`] = E.users.filter((u) => u.Department === d).map((u) => u.SamAccountName);
  E.groups.GG_VPN = E.users.filter((u) => ['Direction', 'Commercial'].includes(u.Department)).map((u) => u.SamAccountName);
  E.computers = [srv('SRV-FIC01', { ip: '192.168.10.12' }), srv('SRV-APP01', { ip: '192.168.10.14' }), srv('SRV-IMP01', { ip: '192.168.10.18', svc: [] })];
  E.services.push(...[]);
  E.events = [
    ev('System', 7036, 'Information', 'Service Control Manager', 'Le service Windows Update est entré dans l’état : arrêté.', 3 * 3600000),
    ev('System', 1074, 'Information', 'User32', 'Le processus a lancé le redémarrage de SRV-DC01 (mises à jour).', 12 * DAY),
    ev('System', 6005, 'Information', 'EventLog', 'Le service de journal des événements a été démarré.', 12 * DAY - 120000),
    ev('System', 1014, 'Avertissement', 'DNS Client Events', 'La résolution du nom maj.editeur.example a expiré.', 2 * DAY),
    ev('Application', 1000, 'Erreur', 'Application Error', 'Nom de l’application défaillante : compta.exe.', 5 * 3600000),
    ev('Security', 4624, 'Information', 'Microsoft-Windows-Security-Auditing', 'Ouverture de session réussie.', 600000),
  ];
  addDir(E, 'C:\\Scripts'); addDir(E, 'C:\\Temp'); addDir(E, 'C:\\Users\\Administrateur\\Documents');
  addFile(E, 'C:\\Scripts\\serveurs.txt', 'SRV-FIC01\nSRV-APP01\nSRV-IMP01\n', NOW - 30 * DAY);
  E.ppl = ppl; E.odd = { dis, old, lock };
  return E;
}
export const userOf = (E, sam) => E.users.find((u) => u.SamAccountName.toLowerCase() === String(sam).toLowerCase());

// ---------- Le serveur : console + ISE ----------
export function psServer({ S, E, ise = true }) {
  const eng = psEngine({ S, E });
  S.st.E = E; S.st.eng = eng;
  const parts = [
    () => {
      const con = createCmd({ user: E.user, ps: true, onCommand: async (line, io) => { if (!line) return; S.emit('cmd', { line, ps: true }); await eng.run(line, io, 'console'); } });
      return { app: { id: 'ps', title: 'Windows PowerShell', short: 'PowerShell', icon: PS_ICON, el: con.el, search: ['powershell', 'windows powershell'] }, con, run: { powershell: 'ps', 'powershell.exe': 'ps' } };
    },
  ];
  if (ise) parts.push(() => ({ app: iseApp({ S, E, eng }), run: { powershell_ise: 'ise' } }));
  const d = serverDesk(S, parts, { start: null });
  return { ...d, E, eng };
}

// PowerShell ISE : un éditeur de script (en haut), un nom de fichier, Enregistrer, Exécuter (F5), et la sortie (en bas).
function iseApp({ S, E, eng }) {
  const file = h('input', { class: 'ise-file', 'aria-label': 'Fichier', value: 'C:\\Scripts\\Sans titre1.ps1', spellcheck: 'false', autocapitalize: 'off' });
  const code = h('textarea', { class: 'ise-code', 'aria-label': 'Script', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', placeholder: '# Écris ton script ici, une commande par ligne.' });
  const out = h('pre', { class: 'ise-out', 'aria-label': 'Sortie' });
  const info = h('span', { class: 'ise-info' }, 'Non enregistré');
  let saved = null;
  const io = { print: (t) => { out.append(t); out.scrollTop = out.scrollHeight; }, clear: () => { out.textContent = ''; }, setPrompt: () => {}, wait: (ms) => new Promise((r) => setTimeout(r, ms)) };
  const save = () => { const p = file.value.trim(); if (!/\.ps1$/i.test(p)) { S.coach('Un script PowerShell se termine par .ps1 (exemple : C:\\Scripts\\rapport.ps1).'); S.emit('ise-save', { path: p, ok: false }); return; } addFile(E, p, code.value, NOW); saved = { p, txt: code.value }; info.textContent = `Enregistré : ${p}`; S.emit('ise-save', { path: p, ok: true, text: code.value }); S.emit('ps-file', { action: 'save', path: p }); };
  const open = () => { const t = readFile(E, file.value.trim()); if (t == null) { S.coach('Ce fichier n’existe pas (vérifie le chemin).'); return; } code.value = t; saved = { p: file.value.trim(), txt: t }; info.textContent = `Ouvert : ${saved.p}`; S.emit('ise-open', { path: saved.p }); };
  const runIt = async () => {
    io.print(`PS C:\\Users\\${E.user}> ${saved && saved.txt === code.value ? `& '${saved.p}'` : '(sélection non enregistrée)'}\n`);
    if (saved && saved.txt === code.value) { try { const r = await eng.runScript(saved.p, {}, io); const { render } = await import('../sim/psengine.js'); const t = render(r); if (t.trim()) io.print(t); S.emit('ps-run', { line: `& '${saved.p}'`, cmds: ['script'], out: r, err: null, via: 'ise', host: E.host }); } catch (e) { io.print(e.message + '\n'); S.emit('ps-run', { line: `& '${saved.p}'`, cmds: ['script'], out: [], err: e.message, via: 'ise', host: E.host }); } }
    else await eng.run(code.value, io, 'ise');
    io.print('\n');
  };
  code.addEventListener('keydown', (e) => { if (e.key === 'F5') { e.preventDefault(); runIt(); } if (e.key === 'Tab') { e.preventDefault(); const s = code.selectionStart; code.setRangeText('    ', s, code.selectionEnd, 'end'); } });
  const bar = h('div', { class: 'ise-bar' },
    h('button', { class: 'btn', onclick: open }, '📂 Ouvrir'),
    h('button', { class: 'btn', onclick: save }, '💾 Enregistrer'),
    h('button', { class: 'btn ise-run', onclick: runIt }, '▶ Exécuter le script (F5)'),
    h('button', { class: 'btn', onclick: () => io.clear() }, '🧹 Effacer la sortie'));
  const el = h('div', { class: 'win ise' }, h('div', { class: 'win-title', html: `${ISE_ICON}<span>Windows PowerShell ISE</span>` }), bar, h('div', { class: 'ise-fileline' }, h('label', {}, 'Fichier : '), file, info), code, out);
  return { id: 'ise', title: 'Windows PowerShell ISE', short: 'ISE', icon: ISE_ICON, el, search: ['ise', 'powershell ise', 'windows powershell ise'] };
}

// ---------- Objectifs et conseils ----------
export const openPs = {
  text: (v) => (v.route === 'clic' ? 'Ouvre Windows PowerShell par le menu Démarrer.' : 'Ouvre PowerShell avec ⊞ Windows + R › powershell.'),
  solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Windows PowerShell.' : '⊞ Windows + R › powershell › OK.'),
  hints: [(v) => (v.route === 'clic' ? 'En bas à gauche : le bouton ⊞ Démarrer. « Windows PowerShell » est dans la liste.' : 'Sous le bureau : « ⊞ Windows » puis « R ». Tape powershell.'), 'C’est la fenêtre bleue : Windows PowerShell.'],
  done: (e, v) => e.type === 'app-open' && e.id === 'ps' && (v.route === 'clic' ? ['menu', 'search'].includes(e.via) : e.via === 'run'),
};
export const openIse = {
  text: (v) => (v.route === 'clic' ? 'Ouvre Windows PowerShell ISE par le menu Démarrer.' : 'Ouvre ISE avec ⊞ Windows + R › powershell_ise.'),
  solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Windows PowerShell ISE.' : '⊞ Windows + R › powershell_ise › OK.'),
  hints: [(v) => (v.route === 'clic' ? 'Dans le menu Démarrer, juste sous « Windows PowerShell ».' : 'Le nom du programme : powershell_ise (avec le tiret bas).'), 'ISE = l’éditeur de scripts de PowerShell.'],
  done: (e, v) => e.type === 'app-open' && e.id === 'ise' && (v.route === 'clic' ? ['menu', 'search'].includes(e.via) : e.via === 'run'),
};
const used = (e, c) => e.cmds && [].concat(c).some((x) => e.cmds.includes(x));
// Un objectif « lance une commande » : test(e, v, st) sur l'évènement ps-run réussi.
export const H2 = 'Dernier indice avant la solution : relis l’intro de la fiche, la commande y est presque.';
export const run = (text, sol, test, hint) => ({ text, solution: sol, type: 'cmd', hints: [...[].concat(hint || 'Get-Help <commande> -Examples montre des exemples.'), H2].slice(0, 2), done: (e, v, st) => e.type === 'ps-run' && !e.err && test(e, v, st) });
// Pareil, mais sur un évènement métier (ps-svc, ps-ad, ps-file, ps-remote, ps-policy, ps-script).
export const did = (text, sol, type, test, hint) => ({ text, solution: sol, type: 'cmd', hints: [...[].concat(hint || 'Get-Help <commande> -Examples montre des exemples.'), H2].slice(0, 2), done: (e, v, st) => e.type === type && test(e, v, st) });
export const cmdIs = (e, ...cs) => cs.every((c) => used(e, c));
export const lineHas = (e, re) => re.test(e.line || '');
export function psCoach(e, v, st, S) {
  const r = v.route;
  if (e.type === 'sh-run-open' && r === 'clic' && !st.c2) { st.c2 = true; S.coach('Aujourd’hui, on passe par le menu : ⊞ Démarrer › Windows PowerShell.'); return true; }
  if (e.type === 'sh-start' && r === 'raccourci' && !st.c3) { st.c3 = true; S.coach('Le menu marche aussi, mais aujourd’hui on s’entraîne au raccourci : ⊞ Windows + R › powershell.'); return true; }
  if (e.type === 'app-open' && e.id === 'ps' && e.first) { S.coach('PowerShell est prêt. Tape une commande puis Entrée. Get-Help <commande> donne l’aide.'); return true; }
  if (e.type === 'app-open' && e.id === 'ise' && e.first) { S.coach('Voici ISE : tu écris le script en haut, tu l’enregistres (.ps1), puis « Exécuter le script (F5) ». Le résultat s’affiche en bas.'); return true; }
  if (e.type === 'ps-run' && e.err && !st.cErr) { st.cErr = true; S.coach('Message rouge = PowerShell explique ce qui ne va pas. Lis-le : souvent une faute de frappe, ou un nom qui n’existe pas.'); return true; }
  if (e.type === 'ps-csv-delim' && !st.cCsv) { st.cCsv = true; S.coach('Ton CSV utilise des points-virgules : ajoute -Delimiter ";" à Import-Csv.'); return true; }
  return false;
}

// Une mission de l'île, avec les valeurs par défaut.
export const psVariant = () => ({ ...svVariant(4), ppl: people(14), days: Array.from({ length: 14 }, () => rint(0, 6)), pwd: Array.from({ length: 14 }, () => rint(5, 80)), odd: shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, 3), oldDays: rint(95, 200) });
// Les comptes AD du jour, calculés depuis la variante (pour les tickets).
export const accounts = (v) => { const deps = ['Compta', 'Compta', 'Compta', 'RH', 'RH', 'Commercial', 'Commercial', 'Commercial', 'Commercial', 'Direction', 'Informatique', 'Informatique', 'Logistique', 'Logistique']; return v.ppl.map((p, i) => ({ ...p, sam: plain(p.first[0] + p.last), dep: deps[i] })); };
export const pmission = (o) => mission({ island: 'ps', minutes: 11, start: () => 'Aller au serveur →', where: () => W_PS, state: () => ({}), ...o, variant: () => ({ ...psVariant(), ...(o.variant ? o.variant() : {}) }) });
// La simulation habituelle : exercices (facultatifs) + le serveur.
export const psSim = (S, E, exs, opts = {}) => { const el = wrap(exs ? ex(S, exs) : null, psServer({ S, E, ...opts }).el); el.__ps = E; return el; };
