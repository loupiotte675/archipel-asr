// Ingrédients communs de l'île Poste de travail : le PC (neuf ou en service) avec Paramètres, Gestionnaire de
// périphériques, BitLocker, l'invite de commandes et PowerShell ; Edge avec NinjaOne et le portail Microsoft Entra ;
// les deux chemins (clic / raccourci) et les objectifs qui reviennent. Tout est inventé.
import { h, pick, rint } from '../ui.js';
import { netPC } from '../sim/netpc.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { ninjaOne } from '../sim/ninja.js';
import { entraAdmin } from '../sim/entra.js';
import { settingsApp, devmgmtApp, bitlockerApp, explorerApp, storeApp, pcCmds, blKey, blId } from '../sim/winsetup.js';
import { officeWorld } from './common.js';
import { svVariant, njModel, RMM, ME, de2, flow, upName } from './support-common.js';
import { exObj, siteObj, siteCoach } from './telephonie-common.js';

export { h, pick, rint, flow, exObj, de2, upName, RMM, ME, njModel, blKey, blId };
export const ENTRA = 'entra.microsoft.com';
export const mailOf = (u) => `${u.login}@entreprise.fr`;
const arrow = (a) => a.join(' › ');
export const CLICK = ['menu', 'search', 'cp', 'desktop', 'winx'];
export const KEYS = ['run', 'key'];
export const wayOk = (via, r) => (r === 'clic' ? CLICK.includes(via) : KEYS.includes(via));

// ---------- Les chemins ----------
export const PATH_ABOUT = { goal: 'Renommer le PC', clic: ['⊞ Démarrer', 'Paramètres', 'Système', 'Informations', 'Renommer ce PC'], raccourci: ['⊞ Windows + R', 'powershell', 'Rename-Computer -NewName … -Restart'] };
export const PATH_DM = { goal: 'Ouvrir le Gestionnaire de périphériques', clic: ['clic droit sur ⊞ Démarrer', 'Gestionnaire de périphériques'], raccourci: ['⊞ Windows + R', 'devmgmt.msc', 'OK'] };
export const PATH_WU = { goal: 'Ouvrir Windows Update', clic: ['⊞ Démarrer', 'Paramètres', 'Windows Update'], raccourci: ['⊞ Windows + R', 'ms-settings:windowsupdate', 'OK'] };
export const PATH_USERS = { goal: 'Changer le type d’un compte', clic: ['⊞ Démarrer', 'Paramètres', 'Comptes', 'Autres utilisateurs'], raccourci: ['⊞ Windows + R', 'cmd', 'net localgroup administrateurs …'] };
export const PATH_WORK = { goal: 'Joindre le PC à Microsoft Entra', clic: ['⊞ Démarrer', 'Paramètres', 'Comptes', 'Accès professionnel ou scolaire'], raccourci: ['⊞ Windows + R', 'ms-settings:workplace', 'OK'] };
export const PATH_APPS = { goal: 'Installer ou retirer un logiciel', clic: ['⊞ Démarrer', 'Paramètres', 'Applications'], raccourci: ['⊞ Windows + R', 'cmd', 'winget …'] };
export const PATH_BL = { goal: 'Activer BitLocker', clic: ['⊞ Démarrer', 'Système Windows', 'Panneau de configuration', 'Système et sécurité', 'Chiffrement de lecteur BitLocker'], raccourci: ['⊞ Windows + R', 'cmd', 'manage-bde -on C:'] };
export const PATH_NJ = { goal: 'Ouvrir NinjaOne', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori ★ NinjaOne'], raccourci: ['⊞ Windows + R', `https://${RMM}`, 'OK'] };
export const PATH_EN = { goal: 'Ouvrir le portail Entra', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori ★ Entra'], raccourci: ['⊞ Windows + R', `https://${ENTRA}`, 'OK'] };
export const PATH_DSREG = { goal: 'Vérifier la jonction', clic: ['⊞ Démarrer', 'Paramètres', 'Comptes', 'Accès professionnel ou scolaire'], raccourci: ['⊞ Windows + R', 'cmd', 'dsregcmd /status'] };

// ---------- La variante : l'équipe, la personne du jour, le nouveau PC ----------
export function ptVariant(n = 6) {
  const v = svVariant(n);
  v.users.forEach((u) => { u.mail = mailOf(u); u.pass = `${pick(['Soleil', 'Bateau', 'Marron', 'Cerise', 'Piano'])}-${rint(20, 89)}!`; });
  v.serial = `5CD${rint(1000, 9999)}${pick(['K7', 'Q2', 'X9', 'M4'])}`;
  v.inv = `INV-2026-${String(rint(40, 199)).padStart(4, '0')}`;
  v.model = pick(['Latitude 5450', 'EliteBook 840 G11', 'ThinkPad T14 Gen 5']);
  v.maker = { 'Latitude 5450': 'Dell Inc.', 'EliteBook 840 G11': 'HP', 'ThinkPad T14 Gen 5': 'Lenovo' }[v.model];
  v.factory = `DESKTOP-${Math.random().toString(36).slice(2, 9).toUpperCase()}`;
  return v;
}
// Le prochain nom libre d'un service, d'après les PC déjà dans NinjaOne : PC-CODE-NN.
export function nextName(v, code) {
  const used = v.users.filter((u) => u.code === code).map((u) => +u.host.slice(-2));
  let n = 1; while (used.includes(n)) n++;
  return `PC-${code}-${String(n).padStart(2, '0')}`;
}

// ---------- Le matériel du PC ----------
export const DRV = {
  net: { cat: 'Autres périphériques', name: 'Contrôleur Ethernet', ok: false, code: 28, hwid: 'PCI\\VEN_8086&DEV_550A&SUBSYS_0C8F1028', fix: 'D:\\Pilotes\\Intel-Reseau-I219', fixed: 'Intel(R) Ethernet Connection (22) I219-LM', toCat: 'Cartes réseau', fixMaker: 'Intel', noAuto: true },
  audio: { cat: 'Autres périphériques', name: 'Périphérique audio haute définition', ok: false, code: 28, hwid: 'HDAUDIO\\FUNC_01&VEN_10EC&DEV_0257', fix: 'D:\\Pilotes\\Realtek-Audio', fixed: 'Realtek(R) Audio', toCat: 'Contrôleurs audio, vidéo et jeu', fixMaker: 'Realtek' },
  sm: { cat: 'Autres périphériques', name: 'Contrôleur de bus SM', ok: false, code: 28, hwid: 'PCI\\VEN_8086&DEV_51A3&SUBSYS_0C8F1028', fix: 'D:\\Pilotes\\Intel-Chipset', fixed: 'Intel(R) SMBus - 51A3', toCat: 'Périphériques système', fixMaker: 'Intel' },
};
export const USB = ['D:\\Pilotes\\Intel-Chipset', 'D:\\Pilotes\\Intel-Graphique', 'D:\\Pilotes\\Intel-Reseau-I219', 'D:\\Pilotes\\Realtek-Audio'];
const baseDevs = () => [
  { cat: 'Cartes graphiques', name: 'Intel(R) Iris(R) Xe Graphics', ok: true, maker: 'Intel' },
  { cat: 'Claviers', name: 'Clavier HID standard', ok: true },
  { cat: 'Lecteurs de disque', name: 'NVMe SSD 512 Go', ok: true },
  { cat: 'Processeurs', name: 'Intel(R) Core(TM) Ultra 5 135U', ok: true, maker: 'Intel' },
  { cat: 'Souris et autres périphériques de pointage', name: 'Pavé tactile HID', ok: true },
  { cat: 'Périphériques système', name: 'Module de plateforme sécurisée 2.0 (TPM)', ok: true },
];
export const CATALOG = [
  { id: '7zip.7zip', name: '7-Zip', ver: '24.09', publisher: 'Igor Pavlov' },
  { id: 'Adobe.Acrobat.Reader.64-bit', name: 'Adobe Acrobat Reader', ver: '24.005.20320', publisher: 'Adobe' },
  { id: 'Google.Chrome', name: 'Google Chrome', ver: '131.0.6778', publisher: 'Google' },
  { id: 'Mozilla.Firefox', name: 'Mozilla Firefox', ver: '133.0', publisher: 'Mozilla' },
  { id: 'VideoLAN.VLC', name: 'VLC media player', ver: '3.0.21', publisher: 'VideoLAN' },
  { id: 'Notepad++.Notepad++', name: 'Notepad++', ver: '8.7.4', publisher: 'Notepad++ Team' },
  { id: 'Microsoft.Teams', name: 'Microsoft Teams', ver: '24335.206', publisher: 'Microsoft' },
  { id: 'Zoom.Zoom', name: 'Zoom Workplace', ver: '6.3.0', publisher: 'Zoom' },
];
export const baseApps = () => [{ name: 'Microsoft 365 Apps', ver: '16.0.18129', publisher: 'Microsoft' }, { name: 'Microsoft Edge', ver: '131.0.2903', publisher: 'Microsoft' }, { name: 'Microsoft Teams', ver: '24335.206', publisher: 'Microsoft' }];

// Un PC : neuf (sortie de carton) ou déjà en service.
export function newPC(v, o = {}) {
  const pc = {
    host: o.host || v.factory, user: o.user || 'technicien', mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [],
    users: o.users || [{ name: 'technicien', full: 'technicien (compte local)', admin: true }], internet: o.internet ?? true, tpm: true,
    devices: [...baseDevs(), ...(o.devices || [{ cat: 'Cartes réseau', name: 'Intel(R) Ethernet Connection (22) I219-LM', ok: true, maker: 'Intel' }, { cat: 'Contrôleurs audio, vidéo et jeu', name: 'Realtek(R) Audio', ok: true, maker: 'Realtek' }])],
    usb: USB, wu: o.wu || { rounds: [], pending: [], state: 'idle', history: [] }, entra: o.entra || {},
    tenantUsers: Object.fromEntries(v.users.map((u) => [u.mail, u.pass])), bl: o.bl || { on: false }, apps: o.apps || baseApps(), catalog: CATALOG, msi: o.msi || {},
  };
  if (o.tech) pc.tenantUsers['technicien@entreprise.fr'] = o.tech;
  return pc;
}
export const WU_NEW = () => [[{ kb: 'KB5048685', title: 'Mise à jour cumulative pour Windows 11 24H2 (2026-12)' }, { kb: 'KB5049622', title: 'Mise à jour de la pile de maintenance (2026-12)' }, { kb: 'KB890830', title: 'Outil de suppression de logiciels malveillants (2026-12)' }], [{ kb: 'KB5046999', title: 'Intel - System - 10.1.19.6 (pilote)' }]];

// ---------- Le bureau ----------
// ptDesk({ S, v, pc, model (NinjaOne), entra (modèle Entra), apps: ['settings','devmgmt','bitlocker'], show, cmds, extraApps, favorites })
export function ptDesk({ S, v, pc, model = null, entra = null, apps = ['settings'], show = ['cmd', 'ps'], cmds = null, extraApps = [], favorites, njStart = 'dashboard' }) {
  const nj = model ? ninjaOne({ S, model, start: njStart }) : null;
  const en = entra ? entraAdmin({ S, model: entra }) : null;
  const sites = [];
  if (nj) sites.push({ id: 'ninja', title: 'NinjaOne', url: `https://${RMM}`, el: nj.el, match: (u) => u === RMM || u === cleanUrl(RMM) });
  if (en) sites.push({ id: 'entra', title: 'Microsoft Entra', url: `https://${ENTRA}`, el: en.el, match: (u) => u === ENTRA || u === cleanUrl(ENTRA) || u === 'entra.microsoft.com/' });
  const fav = favorites || [nj ? { label: 'NinjaOne', url: `https://${RMM}` } : null, en ? { label: 'Entra', url: `https://${ENTRA}` } : null, { label: 'Intranet', url: 'intranet.entreprise.local' }].filter(Boolean);
  const web = edge({ S, sites, favorites: fav });
  const world = officeWorld({ ...v, ip: v.free(100, 199) });
  world.records ||= {}; world.records[RMM] = '52.47.0.10'; world.records[ENTRA] = '20.190.0.10';
  const set = apps.includes('settings') ? settingsApp({ S, pc }) : null;
  const dm = apps.includes('devmgmt') ? devmgmtApp({ S, pc }) : null;
  const bl = apps.includes('bitlocker') ? bitlockerApp({ S, pc }) : null;
  const fx = apps.includes('explorer') ? explorerApp({ S, pc, onChange: () => { set?.refresh(); nj?.rerender(); } }) : null;
  const st2 = apps.includes('store') ? storeApp({ S, pc, onChange: () => set?.refresh() }) : null;
  const refresh = () => { set?.refresh(); fx?.refresh(); nj?.rerender(); };
  const base = pcCmds({ S, pc, refresh });
  world.cmds = async (line, l, io, fromPs) => { if (cmds) { const r = await cmds(line, l, io, fromPs); if (r !== false) return r; } return base(line, l, io, fromPs); };
  let net = null;
  const runAny = (text) => {
    const t = text.trim();
    if (!/^https?:\/\//i.test(t) && !/^[\w-]+(\.[\w-]+)+\/?$/.test(t)) return false;
    net.desk.show('edge', 'run'); web.go(t, 'run');
    return true;
  };
  const settingsAt = (p) => () => { net.desk.show('settings', 'run'); set.go(p, 'run'); };
  const run = {};
  if (set) Object.assign(run, { 'ms-settings:': settingsAt('home'), 'ms-settings:windowsupdate': settingsAt('wu'), 'ms-settings:workplace': settingsAt('work'), 'ms-settings:about': settingsAt('about'), 'ms-settings:appsfeatures': settingsAt('apps'), 'ms-settings:otherusers': settingsAt('other'), 'ms-settings:network-wifi': settingsAt('home') });
  if (dm) Object.assign(run, { devmgmt: 'devmgmt', 'devmgmt.msc': 'devmgmt' });
  if (bl) Object.assign(run, { 'control /name microsoft.bitlockerdriveencryption': 'bitlocker' });
  if (fx) { const at = (p) => () => { net.desk.show('explorer', 'run'); fx.go(p); }; Object.assign(run, { explorer: 'explorer', 'd:': at('D:'), 'd:\\': at('D:'), 'd:\\logiciels': at('D:\\Logiciels'), 'd:\\agents': at('D:\\Agents'), 'd:\\pilotes': at('D:\\Pilotes') }); }
  if (st2) Object.assign(run, { 'ms-windows-store:': 'store' });
  const links = {};
  if (dm) links.devmgmt = 'devmgmt';
  if (bl) links.bitlocker = 'bitlocker';
  net = netPC({ S, pc, world, show, desk: { runAny, run, links }, extraApps: [web.app, ...(set ? [set.app] : []), ...(dm ? [dm] : []), ...(bl ? [bl] : []), ...(fx ? [fx] : []), ...(st2 ? [st2] : []), ...extraApps] });
  if (en && !pc.onJoin) pc.onJoin = (m) => { const old = en.model.devices.find((d) => d.name === pc.host); if (old) Object.assign(old, { enabled: true, join: 'entra', owner: m, last: 'à l’instant' }); else en.model.devices.unshift({ id: 'new', name: pc.host, enabled: true, join: pc.entra.domain ? 'hybrid' : 'entra', owner: m, last: 'à l’instant', deviceId: pc.entra.deviceId, bl: null }); en.refresh(); };
  const out = { el: net.el, desk: net.desk, web, nj, en, set, pc, refresh };
  S.st.pt = out;
  return out;
}

// ---------- Objectifs et conseils ----------
export const openNj = (pre) => siteObj('ninja', 'NinjaOne', `https://${RMM}`, pre ? { pre } : undefined);
export const openEn = (pre) => siteObj('entra', 'Entra', `https://${ENTRA}`, pre ? { pre } : undefined);
export const njCoach = (e, v, st, S, hello) => siteCoach(e, v, st, S, 'ninja', 'NinjaOne', hello);
export const enCoach = (e, v, st, S, hello) => siteCoach(e, v, st, S, 'entra', 'Entra', hello);

// Ouvrir une app Windows par le chemin du jour (app-open).
export function openApp(id, name, path) {
  return {
    text: (v) => (v.route === 'clic' ? `Ouvre ${name} en cliquant (${arrow(path.clic)}).` : `Ouvre ${name} avec le raccourci (${arrow(path.raccourci)}).`),
    solution: (v) => `${arrow(path[v.route])}.`,
    hints: [(v) => (v.route === 'clic' ? 'Tout part du bouton ⊞ Démarrer, en bas de l’écran.' : 'Le petit clavier sous le bureau a les touches qu’il faut : ⊞ Windows + R.'), (v) => `Le chemin : ${arrow(path[v.route])}.`],
    done: (e, v) => e.type === 'app-open' && e.id === id && wayOk(e.via, v.route),
  };
}
// Arriver sur une page des Paramètres par le chemin du jour (set-page).
export function setObj(page, name, path) {
  return {
    text: (v) => (v.route === 'clic' ? `Ouvre ${name} en cliquant (${arrow(path.clic.slice(0, 4))}).` : `Ouvre ${name} avec le raccourci (${arrow(path.raccourci)}).`),
    solution: (v) => `${arrow(path[v.route].slice(0, v.route === 'clic' ? 4 : 3))}.`,
    hints: [(v) => (v.route === 'clic' ? '⊞ Démarrer › Paramètres, puis le menu de gauche.' : '⊞ Windows + R ouvre « Exécuter ». Les pages des Paramètres commencent par ms-settings:'), (v) => `Le chemin : ${arrow(path[v.route])}.`],
    done: (e, v) => e.type === 'set-page' && e.page === page && wayOk(e.via, v.route),
  };
}
// Conseils communs pour ouvrir un outil Windows par le bon chemin.
export function winCoach(e, v, st, S, id, path, folder) {
  (st.opened ||= {});
  if (st.opened[id]) return false;
  const r = v.route;
  if (e.type === 'app-open' && e.id === id) {
    if (wayOk(e.via, r)) { st.opened[id] = true; return false; }
    if (e.via === 'taskbar') return false;
    S.coach(r === 'clic' ? `Ça marche aussi ! Mais aujourd’hui, on s’entraîne en cliquant : ferme (✕) et passe par ${arrow(path.clic)}.` : `Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ferme (✕), puis ${arrow(path.raccourci)}.`);
    return true;
  }
  if (e.type === 'set-page' && id === 'settings' && path.page && e.page === path.page) { if (wayOk(e.via, r)) { st.opened[id] = true; return false; } }
  if (e.type === 'sh-start' && r === 'clic') { S.coach(folder || `Touche « ${path.clic[1]} ».`); return true; }
  if (e.type === 'sh-run-open' && r === 'clic') { S.coach(`Exécuter, c’est le raccourci. Aujourd’hui on clique : ${arrow(path.clic)}.`); return true; }
  if (e.type === 'sh-run' && !e.ok) { S.coach(`Windows ne connaît pas « ${e.text} ». Vérifie l’orthographe.`); return true; }
  return false;
}
// Une ligne de commande tapée (événement « cmd »).
export const cmdObj = (text, re, solution, hints) => ({ text, solution, hints: hints || ['⊞ Windows + R › cmd › OK, puis tape la commande.', `La commande : ${typeof solution === 'string' ? solution : '(voir la solution)'}`], done: (e) => e.type === 'cmd' && re.test(e.line) });

// Le portail Entra : un appareil par PC.
export function entraModel(v, extra = []) {
  return { devices: [...v.users.map((u, i) => ({ id: u.id, name: u.host, enabled: true, join: i % 3 === 2 ? 'hybrid' : 'entra', owner: u.mail, last: i ? `il y a ${i + 1} h` : 'il y a 10 min', deviceId: `${(1e8 + i * 7919).toString(16)}-4a1b-9c2d-${String(100000 + i).padStart(12, '0')}`, bl: { keyId: blId(), key: blKey(), date: '12/03/2026' } })), ...extra] };
}
export const W_TECH = 'Ton PC de technicien';

// Le parc dans NinjaOne, enrichi pour le poste de travail (série, modèle, mémoire, garantie, inventaire).
const MODELS = [['Dell Inc.', 'OptiPlex 7010', 'Bureau'], ['Dell Inc.', 'Latitude 5440', 'Portable'], ['HP', 'EliteBook 840 G10', 'Portable'], ['Lenovo', 'ThinkCentre M70q', 'Bureau']];
export function ptModel(v, mod) {
  return njModel(v, (m) => {
    m.devices.forEach((d, i) => {
      if (d.role !== 'Windows Desktop') return;
      const [maker, model, kind] = MODELS[i % MODELS.length];
      const y = 2021 + (i % 5);
      Object.assign(d, { maker, model, kind, serial: d.serial || `${maker[0]}${rint(10, 99)}${String.fromCharCode(65 + i)}${rint(1000, 9999)}`, ram: i % 3 === 1 ? '8 Go' : '16 Go', cpu: i % 2 ? 'Intel Core i5-1245U' : 'Intel Core i7-1265U', bought: `0${(i % 9) + 1}/${y}`, warranty: `0${(i % 9) + 1}/${y + 3}`, warrantyPast: y + 3 < 2027 });
      d.fields = { 'Numéro d’inventaire': `INV-${y}-${String(30 + i * 7).padStart(4, '0')}`, ...(d.fields || {}) };
    });
    m.fieldNames = ['Numéro d’inventaire', 'Nom complet', 'Service'];
    mod?.(m, v);
  });
}

// La documentation interne (dans NinjaOne › Documentation).
export const DOC_NAME = { id: 'dn', title: 'Règle de nommage des PC', folder: 'Procédures', kind: 'article', body: ['Format : PC-SERVICE-NN', 'SERVICE = le code du service : ACCUEIL, COMPTA, COM, RH, DIR, LOG, ATELIER.', 'NN = le premier numéro LIBRE sur deux chiffres (01, 02…). On regarde les PC du service dans « Appareils ».', 'Jamais d’espace, jamais d’accent, 15 caractères au maximum.', 'Un numéro libéré par un PC retiré peut être réutilisé.'] };
export const DOC_PREP = { id: 'dp', title: 'Préparer un PC neuf', folder: 'Checklists', kind: 'checklist', body: ['Premier démarrage : compte local « technicien », confidentialité tout décoché', 'Renommer le PC (règle de nommage)', 'Pilotes : aucun ⚠️ dans le Gestionnaire de périphériques', 'Windows Update jusqu’à « Vous êtes à jour »', 'Joindre à Microsoft Entra', 'Installer l’agent NinjaOne (bonne organisation, bon emplacement)', 'Activer BitLocker (clé dans Entra)', 'Noter le PC dans l’inventaire'] };
// Les PC déjà pris dans un service, avec un trou : le premier numéro libre est v.free1.
export function nameSet(v, code) {
  const k = rint(3, 5), gap = rint(2, k);
  v.taken = Array.from({ length: k + 1 }, (_, i) => i + 1).filter((i) => i !== gap);
  v.newName = `PC-${code}-${String(gap).padStart(2, '0')}`;
  v.code = code;
  return v;
}
// Ajoute au parc NinjaOne les PC déjà pris du service (et retire celui de la nouvelle personne).
export function takenDevices(m, v, without) {
  if (without) m.devices = m.devices.filter((d) => d.id !== without.id);
  m.devices = m.devices.filter((d) => !d.name.startsWith(`PC-${v.code}-`));
  const names = ['Nadia Roux', 'Hugo Lefèvre', 'Léa Fontaine', 'Yanis Morel', 'Clara Petit', 'Tom Girard'];
  v.taken.forEach((n, i) => m.devices.push({ id: `t${n}`, name: `PC-${v.code}-${String(n).padStart(2, '0')}`, org: 'ent', location: 'Siège', role: 'Windows Desktop', os: 'Windows 11 Pro 24H2', user: names[i % names.length], ip: v.free(100, 199), online: true, disks: [{ letter: 'C:', size: 237, free: 120 }], software: [], patches: [], services: [], activities: [], alerts: [], policy: 'Postes - Standard', fields: {} }));
  m.docs = [DOC_NAME, DOC_PREP, ...(m.docs || [])];
}

// D'autres clients dans NinjaOne (une entreprise d'infogérance gère plusieurs organisations).
export function moreOrgs(m, v) {
  m.orgs[0].policies = { 'Windows Desktop': 'Postes - Standard', 'Windows Laptop': 'Postes - Portables', 'Windows Server': 'Serveurs - Standard' };
  m.orgs.push({ id: 'hor', name: 'Agence Horizon', locations: ['Boutique'], policies: { 'Windows Desktop': 'Horizon - Postes', 'Windows Laptop': 'Horizon - Postes' }, endUsers: ['Marc DUBOIS', 'Sarah KLEIN'] },
    { id: 'gar', name: 'Garage du Centre', locations: ['Atelier', 'Accueil'], policies: { 'Windows Desktop': 'Garage - Postes', 'Windows Laptop': 'Garage - Postes' }, endUsers: ['Paul RENARD'] });
  const add = (id, name, org, location, user) => m.devices.push({ id, name, org, location, role: 'Windows Desktop', os: 'Windows 11 Pro 24H2', user, ip: `10.20.${org === 'hor' ? 1 : 2}.${20 + m.devices.length}`, online: true, disks: [{ letter: 'C:', size: 237, free: 140 }], software: [], patches: [], services: [], activities: [], alerts: [], policy: org === 'hor' ? 'Horizon - Postes' : 'Garage - Postes', fields: {} });
  add('h1', 'HOR-CAISSE-01', 'hor', 'Boutique', 'Marc Dubois'); add('h2', 'HOR-BUREAU-02', 'hor', 'Boutique', 'Sarah Klein'); add('g1', 'GAR-ATELIER-01', 'gar', 'Atelier', 'Paul Renard');
  m.policies = [...(m.policies || []).filter((p) => !/Portables|Horizon|Garage/.test(p.name)),
    { name: 'Postes - Portables', role: 'Windows Desktop', parent: 'Postes - Standard', conditions: ['Batterie : usure supérieure à 40 %', 'BitLocker désactivé', 'Espace disque faible (moins de 10 %)'] },
    { name: 'Horizon - Postes', role: 'Windows Desktop', parent: 'Windows Workstation Policy', conditions: ['Espace disque faible (moins de 10 %)'] },
    { name: 'Garage - Postes', role: 'Windows Desktop', parent: 'Windows Workstation Policy', conditions: ['Espace disque faible (moins de 10 %)'] }];
  return m;
}
// L'installateur de l'agent : NinjaOne le génère, il arrive sur la clé USB (D:\Agents), et l'installer ajoute le PC au parc.
export function agentWiring(m, pc, o = {}) {
  m.onInstaller = (org, loc, file) => {
    pc.msi[`D:\\Agents\\${file}`] = { name: 'NinjaOne Agent', ver: '6.0.4', publisher: 'NinjaOne', agent: (p) => {
      const o2 = m.orgs.find((x) => x.id === org);
      m.devices = m.devices.filter((d) => d.name !== p.host);
      m.devices.unshift({ id: 'new', name: p.host, org, location: loc, role: o.role || 'Windows Desktop', os: 'Windows 11 Pro 24H2', user: o.user || null, ip: o.ip || '192.168.1.150', online: true, maker: o.maker, model: o.model, serial: o.serial, disks: [{ letter: 'C:', size: 476, free: 410 }], software: (p.apps || []).map((a) => ({ ...a })), patches: o.patches || [], services: [{ name: 'NinjaRMMAgent', display: 'NinjaRMMAgent', status: 'Running', start: 'Automatique' }], activities: [{ t: 'à l’instant', text: 'Agent installé, appareil ajouté' }], alerts: o.alerts || [], policy: o2?.policies?.[o.role || 'Windows Desktop'] || 'Postes - Standard', fields: {}, pendingReboot: !!o.pendingReboot });
      (p.apps ||= []).push({ name: 'NinjaOne Agent', ver: '6.0.4', publisher: 'NinjaOne' });
      o.onAgent?.(m.devices[0]);
    } };
  };
}
