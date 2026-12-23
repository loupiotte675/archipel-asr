// Ingrédients communs de l'île Sauvegarde : le PC du technicien (Edge avec la console NinjaOne et son module
// Sauvegarde, l'Explorateur de fichiers sur le partage du serveur avec « Versions précédentes »), le parc inventé,
// les objectifs et les conseils qui reviennent.
// Les deux chemins :
//   NinjaOne      : clic = ⊞ Démarrer › Microsoft Edge › favori ★ NinjaOne ; raccourci = ⊞ + R › https://rmm.entreprise.local
//   Le partage    : clic = Explorateur de fichiers (icône du bureau) ; raccourci = ⊞ + R › \\SRV-FIC01\Commun
// Tout est inventé : Entreprise, entreprise.local, entreprise.fr, NAS01, SRV-FIC01, 192.168.10.x.
import { h, pick, rint, shuffle } from '../ui.js';
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { shell } from '../sim/shell.js';
import { edge } from '../sim/browser.js';
import { ninjaOne, demoNinja } from '../sim/ninja.js';
import { backupExt, explorerFx } from '../sim/backup.js';
import { flow, RMM } from './support-common.js';
import { exObj } from './telephonie-common.js';
import { somePeople } from './sec-common.js';

export { h, pick, rint, shuffle, flow, exObj, somePeople, RMM };
export const W_BK = 'Ton PC de technicien (PC-TECH-01)';
export const SAM = 'Sam Durand';
export const SHARE = '\\\\SRV-FIC01\\Commun';
export const NAS = '\\\\NAS01\\Sauvegardes';
export const R = (v, clic, sh) => (v.route === 'clic' ? clic : sh);
export const tk = (v, cat, subject, message, short, solved, who) => ({ from: who ? who.full : SAM, service: who ? who.service : 'Équipe technique', host: who?.host || 'PC-TECH-01', category: `Sauvegarde › ${cat}`, subject, message, short, solved });

// ---------- Les dates des copies ----------
export const DAYS = ['22/12/2026', '21/12/2026', '20/12/2026', '19/12/2026', '18/12/2026', '17/12/2026', '16/12/2026'];
// Les fichiers d'un profil (Documents, Bureau) : chacun avec ses versions (index 0 = la plus récente).
export function profileFiles(login, extra = []) {
  const D = `C:\\Users\\${login}\\Documents`;
  return [
    { path: `${D}\\Budget 2027.xlsx`, size: '84 Ko' }, { path: `${D}\\Rapport annuel.docx`, size: '1,2 Mo' }, { path: `${D}\\Contrats\\Contrat fournisseur.pdf`, size: '310 Ko' },
    { path: `${D}\\Contrats\\Avenant 2026.pdf`, size: '95 Ko' }, { path: `${D}\\Clients\\Liste clients.xlsx`, size: '56 Ko' }, { path: `C:\\Users\\${login}\\Desktop\\Notes réunion.txt`, size: '3 Ko' },
    ...extra,
  ];
}
// Des points de restauration : n jours ; mod(files, i) peut retirer / changer des fichiers pour le jour i (0 = aujourd'hui).
export function points(files, n = 5, time = '12:30', mod) {
  return Array.from({ length: n }, (_, i) => { let fs = files.map((f) => ({ ...f, mod: f.mod || `${DAYS[i + 1] || DAYS[6]} 17:${String(10 + i * 7).slice(-2)}` })); if (mod) fs = mod(fs, i) || fs; return { date: `${DAYS[i]} ${time}`, kind: 'Fichiers et dossiers', files: fs }; });
}
const okJobs = (n, type, size, time = '12:30') => Array.from({ length: n }, (_, i) => ({ date: `${DAYS[i]} ${time}`, type, status: 'ok', size, err: '' }));
export const P_POSTES = () => ({ name: 'Postes - Documents', type: 'files', include: ['C:\\Users\\*\\Documents', 'C:\\Users\\*\\Desktop'], exclude: ['*.tmp', 'C:\\Users\\*\\Downloads'], dest: 'cloud', nas: '', sched: { freq: 'daily', time: '12:30', day: 'Dimanche' }, keep: 30, devices: [] });
export const P_SRV = () => ({ name: 'Serveurs - Image', type: 'image', include: [], exclude: [], dest: 'hybrid', nas: NAS, sched: { freq: 'daily', time: '22:00', day: 'Dimanche' }, keep: 30, devices: [] });

// ---------- Le parc dans NinjaOne, avec la sauvegarde ----------
// bkModel(v, { setup(m, v), noPlans, m365 })
export function bkModel(v, o = {}) {
  const base = demoNinja();
  const ppl = v.people || somePeople(6);
  const devices = ppl.map((p, i) => ({ id: `p${i + 1}`, name: p.host, org: 'ent', location: 'Siège', role: 'Windows Desktop', os: 'Windows 11 Pro 24H2', user: p.full, login: p.login, ip: `192.168.10.${101 + i}`, online: true, disks: [{ letter: 'C:', size: 237, free: rint(70, 140) }], software: [], patches: [], services: [], activities: [{ t: 'Hier 12:31', text: 'Sauvegarde réussie' }], alerts: [], policy: 'Postes - Standard', overrides: [], fields: { 'Nom complet': p.full, Service: p.service }, serial: `ENT${rint(10000, 99999)}` }));
  devices.forEach((d) => { const f = profileFiles(d.login); d.backup = { plan: 'Postes - Documents', jobs: okJobs(5, 'Fichiers', `${rint(2, 9)},${rint(1, 9)} Go`), points: points(f) }; });
  const srvFiles = [
    { path: 'D:\\Partages\\Commun\\Compta\\Factures 2026.xlsx', size: '2,1 Mo' }, { path: 'D:\\Partages\\Commun\\Compta\\Bilan 2025.pdf', size: '4,8 Mo' }, { path: 'D:\\Partages\\Commun\\RH\\Planning congés.xlsx', size: '120 Ko' },
    { path: 'D:\\Partages\\Commun\\Direction\\Plan stratégique.docx', size: '890 Ko' }, { path: 'D:\\Partages\\Commun\\Commercial\\Tarifs 2027.xlsx', size: '210 Ko' }, { path: 'D:\\Partages\\Commun\\Commercial\\Devis\\Devis 1042.pdf', size: '160 Ko' },
  ];
  const srv = (id, name, ip, role, files) => ({ id, name, org: 'ent', location: 'Siège', role: 'Windows Server', os: 'Windows Server 2022', user: 'administrateur', ip, online: true, disks: [{ letter: 'C:', size: 120, free: 61 }, { letter: 'D:', size: 1000, free: 420 }], software: [], patches: [], services: [], activities: [], alerts: [], policy: 'Serveurs', overrides: [], fields: { Rôle: role }, serial: `SRV${rint(10000, 99999)}`,
    backup: { plan: 'Serveurs - Image', jobs: okJobs(5, 'Image', name === 'SRV-FIC01' ? '412 Go' : '58 Go', '22:00').map((j, i) => ({ ...j, date: `${DAYS[i + 1]} 22:00` })), points: Array.from({ length: 5 }, (_, i) => ({ date: `${DAYS[i + 1]} 22:00`, kind: 'Image', files: files.map((f) => ({ ...f, mod: `${DAYS[i + 1]} 18:0${i}` })) })) } });
  devices.push(srv('s1', 'SRV-DC01', '192.168.10.10', 'Contrôleur de domaine', [{ path: 'C:\\Windows\\NTDS\\ntds.dit', size: '96 Mo' }]));
  devices.push(srv('s2', 'SRV-FIC01', '192.168.10.12', 'Serveur de fichiers', srvFiles));
  const plans = o.noPlans ? [] : [P_POSTES(), P_SRV()];
  if (!o.noPlans) { plans[0].devices = devices.filter((d) => d.role === 'Windows Desktop').map((d) => d.id); plans[1].devices = ['s1', 's2']; }
  else devices.forEach((d) => { d.backup = { plan: null, jobs: [], points: [] }; });
  const m = { ...base, me: 'Alex Dumont', devices, tickets: [], docs: [], groups: [], orgs: [{ ...base.orgs[0], endUsers: ppl.map((p) => p.full) }], backup: { plans, restores: [], m365: o.m365 ? m365Of(ppl) : null } };
  o.setup?.(m, v);
  return m;
}
export const devOf = (m, host) => m.devices.find((d) => d.name === host);
export function m365Of(ppl) {
  return { tenant: 'entreprise.fr', last: 'Aujourd’hui 12:00', users: ppl.map((p) => ({ name: p.full, mail: `${p.login}@entreprise.fr`, licensed: true,
    mails: [{ id: 'm1', subject: 'Réunion de lundi', from: 'Sam Durand', date: '19/12/2026', folder: 'Boîte de réception' }, { id: 'm2', subject: 'Commande n° 5521 confirmée', from: 'Fournitures Pro', date: '18/12/2026', folder: 'Boîte de réception' }],
    drive: [{ path: 'Documents\\Présentation client.pptx', versions: ['22/12/2026', '21/12/2026', '18/12/2026'] }, { path: 'Documents\\Suivi des ventes.xlsx', versions: ['22/12/2026', '20/12/2026'] }] })) };
}

// ---------- Le partage du serveur de fichiers, avec ses clichés instantanés ----------
export function shareFs(o = {}) {
  const files = [
    { path: 'Compta\\Factures 2026.xlsx', mod: '22/12/2026 10:12', size: '2,1 Mo' }, { path: 'Compta\\Bilan 2025.pdf', mod: '15/12/2026 09:40', size: '4,8 Mo' }, { path: 'Compta\\Notes de frais\\Décembre.xlsx', mod: '21/12/2026 16:05', size: '64 Ko' },
    { path: 'RH\\Planning congés.xlsx', mod: '22/12/2026 09:02', size: '120 Ko' }, { path: 'RH\\Modèles\\Contrat type.docx', mod: '02/12/2026 11:30', size: '75 Ko' }, { path: 'RH\\Modèles\\Avenant type.docx', mod: '02/12/2026 11:42', size: '68 Ko' },
    { path: 'Commercial\\Tarifs 2027.xlsx', mod: '22/12/2026 11:48', size: '210 Ko' }, { path: 'Commercial\\Devis\\Devis 1042.pdf', mod: '20/12/2026 14:22', size: '160 Ko' }, { path: 'Commercial\\Devis\\Devis 1043.pdf', mod: '21/12/2026 10:10', born: '21/12/2026 10:10', size: '158 Ko' },
    { path: 'Direction\\Plan stratégique.docx', mod: '19/12/2026 18:20', size: '890 Ko' }, { path: 'Direction\\Organigramme.pdf', mod: '10/12/2026 15:05', size: '240 Ko' },
    // Deux fichiers par dossier : quand une mission en efface un, le dossier reste visible.
  ];
  const key = (s) => { const [d, m, y, hh, mm] = s.match(/\d+/g).map(Number); return ((y * 100 + m) * 100 + d) * 10000 + hh * 100 + mm; };
  const before = (date) => { const [d, m, y] = date.match(/\d+/g).map(Number); return `${String(d - 1).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y} 17:45`; };
  // Dans un cliché, un fichier modifié APRÈS la prise de vue a sa version d'avant ; un fichier créé après n'y est pas.
  const snap = (date) => ({ date, files: files.filter((f) => !f.born || key(f.born) <= key(date)).map((f) => ({ ...f, mod: key(f.mod) > key(date) ? before(date) : f.mod })) });
  const fs = { share: SHARE, files: files.map((f) => ({ ...f })), snaps: ['22/12/2026 07:00', '21/12/2026 12:00', '21/12/2026 07:00', '20/12/2026 12:00'].map(snap) };
  o.setup?.(fs);
  return fs;
}

// ---------- Le PC ----------
const NJ = { id: 'ninja', title: 'NinjaOne', url: `https://${RMM}`, host: RMM };
// bkSim(S, { model, fs, exs, njStart })
export function bkSim(S, o = {}) {
  const V = {};
  if (o.model) { V.nj = ninjaOne({ S, model: o.model, start: o.njStart || 'dashboard', ext: backupExt() }); S.st.B = o.model; S.st.nj = V.nj; }
  const sites = V.nj ? [{ id: 'ninja', title: NJ.title, url: NJ.url, el: V.nj.el, match: (u) => { if (u === RMM || u.startsWith(RMM + '/')) { if (/backup|sauvegarde/i.test(u)) setTimeout(() => V.nj.go('backup'), 0); return true; } return false; } }] : [];
  const web = edge({ S, sites, favorites: [V.nj ? { label: 'NinjaOne', url: NJ.url } : null, { label: 'Intranet', url: 'intranet.entreprise.local' }].filter(Boolean) });
  const apps = [web.app];
  let fx = null;
  S.st.desktop = [];
  if (o.fs) { fx = explorerFx({ S, fs: o.fs, desktopFiles: S.st.desktop }); apps.push(fx.app); S.st.fs = o.fs; }
  let d = null;
  const runAny = (t) => {
    const x = t.trim();
    if (fx && /^\\\\srv-fic01\\commun/i.test(x)) { const sub = x.slice(SHARE.length).replace(/^\\+/, ''); d.show('fx', 'run'); const real = sub ? o.fs.files.find((f) => f.path.toLowerCase().startsWith(sub.toLowerCase()))?.path.slice(0, sub.length) : ''; fx.go(real || '', 'run'); return true; }
    if (!/^https?:\/\//i.test(x) && !/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(x)) return false;
    d.show('edge', 'run'); web.go(x, 'run'); return true;
  };
  d = shell({ S, apps, run: { msedge: 'edge', explorer: fx ? 'fx' : undefined }, start: null, runAny });
  const el = h('div', {}, ...[o.exs ? exercises(S, o.exs).el : null, d.el].filter(Boolean));
  el.__bk = { V, web, desk: d, fx }; el.__v = S.v;
  S.st.bk = el.__bk;
  return el;
}

// ---------- Les objectifs ----------
const H2 = 'Dernier indice : relis l’intro de la fiche et le ticket, tout y est.';
export const evt = (text, sol, type, test, hint) => ({ text, solution: sol, hints: [hint || 'Relis le ticket : les noms et les valeurs y sont, ou bien tu dois les trouver dans l’outil.', H2], done: (e, v, st) => [].concat(type).includes(e.type) && test(e, v, st) });
export const state = (text, sol, test, hint) => ({ text, solution: sol, hints: [hint || 'Relis le ticket.', H2], done: (e, v, st) => /^(bk|nj|fx)-/.test(e.type) && test(st, v, st, e) });
export const openNj = (pre = 'Sur ton PC : ') => ({
  text: (v) => R(v, `${pre}ouvre NinjaOne en cliquant (Edge › favori ★ NinjaOne).`, `${pre}ouvre NinjaOne avec ⊞ Windows + R › https://${RMM}`),
  solution: (v) => R(v, '⊞ Démarrer › Microsoft Edge › favori ★ NinjaOne.', `⊞ Windows + R › https://${RMM} › OK.`),
  hints: [(v) => R(v, 'Edge est dans le menu Démarrer. Les favoris sont sous la barre d’adresse.', 'Sous le bureau : « ⊞ Windows » puis « R ». Tape l’adresse complète.')],
  done: (e, v) => e.type === 'web-go' && e.ok && e.site === 'ninja' && (v.route === 'clic' ? e.via === 'fav' : e.via === 'run'),
});
export const openShare = (pre = 'Sur ton PC : ') => ({
  text: (v) => R(v, `${pre}ouvre l’Explorateur de fichiers (icône du bureau), puis le partage Commun.`, `${pre}ouvre le partage avec ⊞ Windows + R › ${SHARE}`),
  solution: (v) => R(v, 'Double-clic sur « Explorateur de fichiers » (bureau) : il s’ouvre sur Réseau › SRV-FIC01 › Commun.', `⊞ Windows + R › ${SHARE} › OK.`),
  hints: [(v) => R(v, 'L’icône jaune en forme de dossier, sur le bureau.', 'Sous le bureau : « ⊞ Windows » puis « R ». Deux barres obliques inversées au début : \\\\SRV-FIC01\\Commun')],
  done: (e, v) => e.type === 'app-open' && e.id === 'fx' && (v.route === 'clic' ? e.via !== 'run' : e.via === 'run'),
});
export const bkPage = (tab, label) => evt(`Dans NinjaOne : menu Sauvegarde › onglet « ${label} ».`, `Menu de gauche › 💾 Sauvegarde › ${label}.`, 'bk-page', (e) => e.tab === tab, 'Le menu à gauche, l’icône 💾.');
export const paths = (tool, work) => {
  const P = {
    nj: { goal: 'Ouvrir NinjaOne', clic: ['⊞ Démarrer', 'Microsoft Edge', '★ NinjaOne'], raccourci: ['⊞ Windows + R', `https://${RMM}`, 'OK'] },
    fx: { goal: 'Ouvrir le partage', clic: ['Bureau', 'Explorateur de fichiers'], raccourci: ['⊞ Windows + R', SHARE, 'OK'] },
  };
  return [P[tool], { goal: 'Faire le travail', clic: [].concat(work), raccourci: [].concat(work) }];
};

// ---------- Conseils ----------
export function bkCoach(e, v, st, S) {
  const r = v.route;
  if (e.type === 'sh-run-open' && r === 'clic' && !st.c1) { st.c1 = true; S.coach('Aujourd’hui, on passe par les icônes et les favoris (à la souris). Le raccourci, ce sera la prochaine fois !'); return true; }
  if (e.type === 'sh-run' && !e.ok && !st.c2) { st.c2 = true; S.coach(`Windows ne connaît pas « ${e.text} ». Vérifie l’orthographe : https://${RMM} ou ${SHARE} (deux barres \\\\ au début).`); return true; }
  if (e.type === 'web-go' && e.ok && (r === 'clic' ? e.via !== 'fav' : e.via !== 'run') && !st.c3) { st.c3 = true; S.coach(r === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui, on clique : Edge › le favori ★.' : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R et l’adresse.'); return true; }
  if (e.type === 'app-open' && e.id === 'fx' && r === 'raccourci' && e.via !== 'run' && !st.c4) { st.c4 = true; S.coach(`Aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R › ${SHARE}`); return true; }
  if (e.type === 'bk-restore' && !e.ok && e.why === 'offline' && !st.c5) { st.c5 = true; S.coach('Un PC éteint ne peut rien recevoir. Soit on le rallume, soit on télécharge les fichiers (⬇) pour les donner autrement.'); return true; }
  return false;
}

// Une mission de l'île, avec les valeurs par défaut.
export const bmission = (o) => mission({ island: 'sauvegarde', minutes: 11, notes: () => [], start: () => 'Aller au poste →', where: () => W_BK, state: () => ({}), react: (e, v, st, S) => bkCoach(e, v, st, S), ...o, variant: () => ({ ...(o.variant ? o.variant() : {}) }) });
