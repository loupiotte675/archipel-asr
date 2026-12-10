// Ingrédients communs de l'île Windows & GPO : le PC du domaine (avec Propriétés système, comptes locaux,
// netplwiz, Paramètres › Informations et les commandes), le serveur (consoles + PowerShell AD + Observateur).
import { netPC } from '../sim/netpc.js';
import { aduc, baseDirectory } from '../sim/aduc.js';
import { gpmc, GPO_DEFAULTS, gpCommands, appliedGpos, gpPrecedence, gpFiltered } from '../sim/gpmc.js';
import { aboutApp, sysdmApp, compMgmtApp, netplwizApp, pcCommands, eventViewerApp, adPowerShell, serverDesk, NB } from '../sim/winadmin.js';
import { people, lanNet, officeWorld, PATHS, plain } from './common.js';
import { pick, rint, shuffle } from '../ui.js';

export const SAM = 'Sam Durand (ton chef d’équipe)';
export const DOMAIN = 'entreprise.local';
export const SERVICES = [
  { code: 'COMPTA', name: 'Comptabilité' }, { code: 'RH', name: 'Ressources humaines' }, { code: 'COM', name: 'Commercial' },
  { code: 'LOG', name: 'Logistique' }, { code: 'ACCUEIL', name: 'Accueil' }, { code: 'DIR', name: 'Direction' },
];
export const pad2 = (n) => String(n).padStart(2, '0');
export const lessonTicket = (subject, message, short, solved) => () => ({ from: SAM, service: 'Support informatique', category: 'Formation › Windows & GPO', subject, message, short, solved });

PATHS.sysdm = { goal: 'Ouvrir les Propriétés système', clic: ['⊞ Démarrer', 'Système Windows', 'Panneau de configuration', 'Système et sécurité', 'Système'], raccourci: ['⊞ Windows + R', 'taper sysdm.cpl', 'OK'], run: 'sysdm.cpl', where: 'le Panneau de configuration' };
PATHS.lusrmgr = { goal: 'Ouvrir les utilisateurs et groupes locaux', clic: ['⊞ Démarrer', 'Outils d’administration Windows', 'Gestion de l’ordinateur', 'Utilisateurs et groupes locaux'], raccourci: ['⊞ Windows + R', 'taper lusrmgr.msc', 'OK'], run: 'lusrmgr.msc', folder: 'Outils d’administration Windows' };
PATHS.compmgmt = PATHS.lusrmgr;
PATHS.netplwiz = { goal: 'Ouvrir « Comptes d’utilisateurs »', clic: ['⊞ Démarrer', 'Système Windows', 'Panneau de configuration', 'Comptes d’utilisateurs', 'Modifier le type de compte'], raccourci: ['⊞ Windows + R', 'taper netplwiz', 'OK'], run: 'netplwiz', where: 'le Panneau de configuration' };
PATHS.about = { goal: 'Ouvrir Paramètres › Informations', clic: ['⊞ Démarrer', 'Paramètres (la roue ⚙)', 'Système', 'Informations'], raccourci: ['⊞ Windows + R', 'taper ms-settings:about', 'OK'], run: 'ms-settings:about' };
PATHS.eventvwr = { goal: 'Ouvrir l’Observateur d’événements', clic: ['Gestionnaire de serveur', 'Outils (en haut à droite)', 'Observateur d’événements'], raccourci: ['⊞ Windows + R', 'taper eventvwr.msc', 'OK'], run: 'eventvwr.msc', where: 'le Gestionnaire de serveur › Outils', folder: 'Outils d’administration Windows' };
PATHS.adps = { goal: 'Ouvrir PowerShell sur le serveur', clic: ['Gestionnaire de serveur', 'Outils (en haut à droite)', 'Windows PowerShell'], raccourci: ['⊞ Windows + R', 'taper powershell', 'OK'], run: 'powershell', where: 'le Gestionnaire de serveur › Outils', folder: 'Outils d’administration Windows' };

// Les comptes locaux d'un PC Windows 10 tout neuf.
export function localBase({ host, admin = 'admin.local', extra = [], domain = true }) {
  const users = [
    { name: 'Administrateur', full: '', desc: 'Compte d’utilisateur d’administration', disabled: true, builtin: true },
    { name: 'DefaultAccount', full: '', desc: 'Compte utilisateur géré par le système.', disabled: true, builtin: true },
    { name: 'Invité', full: '', desc: 'Compte d’utilisateur invité', disabled: true, builtin: true },
    { name: admin, full: 'Administrateur local (support)', desc: 'Compte du support informatique' },
    ...extra.map((u) => ({ full: '', desc: '', ...u })),
  ];
  const groups = [
    { name: 'Administrateurs', desc: 'Les membres du groupe Administrateurs disposent d’un accès complet et illimité à l’ordinateur', members: ['Administrateur', admin, ...(domain ? ['ENTREPRISE\\Admins du domaine'] : [])] },
    { name: 'Utilisateurs', desc: 'Les utilisateurs ne peuvent pas effectuer de modifications accidentelles ou intentionnelles à l’échelle du système', members: [...(domain ? ['ENTREPRISE\\Utilisateurs du domaine'] : []), ...extra.map((u) => u.name)] },
    { name: 'Utilisateurs du Bureau à distance', desc: 'Les membres de ce groupe peuvent se connecter à distance', members: [] },
    { name: 'Invités', desc: 'Les invités ont le même accès que les membres du groupe Utilisateurs par défaut', members: ['Invité'] },
  ];
  return { users, groups };
}

export function winVariant() {
  const n = lanNet();
  const svc = pick(SERVICES.slice(0, 5));
  const [u, ...rest] = people(6);
  return { ...n, svc, user: u, people: rest, host: `PC-${svc.code}-${pad2(rint(1, 24))}`, ip: n.free(100, 199), ticket: rint(1200, 4800) };
}

/* Un PC Windows 10 : membre du domaine (ou pas), avec les outils de l'île.
   opts : { domain, local, profiles, show, whoGroups, gp, more, dnsWrong, pcOver, autoLogon } */
export function domainPC(v, S, opts = {}) {
  const world = officeWorld(v, opts.world || {});
  const pc = { host: v.host, user: opts.user || v.user.login, mac: v.mac, ll: v.ll, apipa: v.apipa, cable: true, mode: 'dhcp', state: 'ok', dnsMode: opts.dnsWrong ? 'static' : 'auto', dns: opts.dnsWrong ? [...opts.dnsWrong] : [],
    domain: opts.domain === undefined ? DOMAIN : opts.domain, workgroup: 'WORKGROUP', dcName: 'SRV-DC01', local: opts.local || localBase({ host: v.host, domain: opts.domain !== null }),
    profiles: opts.profiles || [], autoLogon: opts.autoLogon || false, trustBroken: !!opts.trustBroken, ...(opts.pcOver || {}) };
  let net = null;
  const host = { openDialog: (el) => net.desk.openDialog(el), show: (...a) => net.desk.show(...a), closeApp: (id) => net.desk.closeApp(id) };
  const reachDC = () => { const c = net?.eff(); return !!c && c.dns.includes(v.dc); };
  const about = aboutApp({ S, pc, host });
  const sys = sysdmApp({ S, pc, host, reachDC, domainName: DOMAIN, admins: opts.admins });
  const cm = compMgmtApp({ S, pc, host });
  const npw = netplwizApp({ S, pc, host });
  const refresh = () => { cm.draw(); about.draw(); sys.draw(); };
  world.cmds = pcCommands(S, { pc, sys, reachDC, dcIp: v.dc, whoGroups: opts.whoGroups, gp: opts.gp, refresh, more: opts.more, netUserDomain: opts.netUserDomain });
  const run = { 'sysdm.cpl': 'sysdm', 'compmgmt.msc': 'compmgmt', 'lusrmgr.msc': () => { pc.lusrRun = true; net.desk.show('compmgmt', 'run'); }, netplwiz: 'netplwiz', 'control userpasswords2': 'netplwiz', 'ms-settings:about': 'about' };
  net = netPC({ S, pc, world, show: opts.show || ['cmd', 'net', 'ps'], desk: { run, links: { sysdm: 'sysdm', netplwiz: 'netplwiz' }, ...(opts.desk || {}) }, extraApps: [about, sys.app, cm, npw, ...(opts.extraApps || [])] });
  return { net, pc, world, sys, cm, about, el: net.el, desk: net.desk, refresh };
}

/* Le serveur SRV-DC01 : consoles AD + GPO + Observateur + PowerShell AD (selon opts.apps). */
export function dcServer(v, S, { dir, gpos, logs = null, apps = ['aduc'], open = ['co'], psExtra = null, fsModel = null, fs = null }) {
  let A = null, G = null, P = null;
  const parts = [];
  if (apps.includes('aduc')) parts.push((host) => (A = aduc({ S, model: dir, open, desk: { host } })));
  if (apps.includes('gpmc')) parts.push((host) => (G = gpmc({ S, dir, gpos, open, desk: { host } })));
  if (apps.includes('eventvwr')) parts.push((host) => ({ app: eventViewerApp({ S, logs: logs || {}, host }), run: { 'eventvwr.msc': 'eventvwr', eventvwr: 'eventvwr' } }));
  if (fs) parts.push((host) => fs(host));
  const gpx = gpos && apps.includes('gpmc') ? gpCommands({ S, dir, gpos, render: () => G?.render() }) : null;
  const extra = async (line, l, io) => { if (gpx) { const r = await gpx(line, l, io); if (r !== false) return r; } return psExtra ? psExtra(line, l, io) : false; };
  if (apps.includes('ps')) parts.push(() => (P = adPowerShell({ S, dir, onChange: () => { A?.render(); G?.render(); }, extra })));
  const srv = serverDesk(S, parts);
  return { ...srv, aduc: A, gpmc: G, ps: P };
}

export function baseDir(v, { services = [v.svc], users = [], groups = [], computers = [] } = {}) {
  const dir = baseDirectory({ services, users, groups });
  for (const c of computers) dir.nodes.push({ kind: 'computer', parent: 'computers', desc: '', ...c });
  return dir;
}
export { NB, GPO_DEFAULTS, appliedGpos, gpPrecedence, gpFiltered, plain, shuffle, people };

// Le journal Sécurité d'un contrôleur de domaine. list = [{ id, user, pc, min (minutes avant maintenant) }]
const EV = {
  4624: { level: 'ok', cat: 'Logon', what: 'Ouverture de session d’un compte réussie.' },
  4625: { level: 'ko', cat: 'Logon', what: 'Échec d’ouverture de session d’un compte.' },
  4740: { level: 'ok', cat: 'User Account Management', what: 'Un compte d’utilisateur a été verrouillé.' },
  4767: { level: 'ok', cat: 'User Account Management', what: 'Un compte d’utilisateur a été déverrouillé.' },
  4724: { level: 'ok', cat: 'User Account Management', what: 'Une tentative de réinitialisation du mot de passe d’un compte a été effectuée.' },
  4720: { level: 'ok', cat: 'User Account Management', what: 'Un compte d’utilisateur a été créé.' },
};
export function secLog(list) {
  const now = Date.now();
  return list.sort((a, b) => a.min - b.min).map((x) => {
    const d = new Date(now - x.min * 60000), E = EV[x.id];
    const who = `\n\nSujet :\n\tNom du compte :\t\t${x.id === 4740 || x.id >= 4720 ? 'SRV-DC01$' : '-'}\n\nCompte ${x.id === 4740 ? 'verrouillé' : 'pour lequel l’ouverture de session a ' + (x.id === 4625 ? 'échoué' : 'réussi')} :\n\tNom du compte :\t\t${x.user}\n\tDomaine du compte :\tENTREPRISE`;
    const extra = x.id === 4740 ? `\n\nInformations supplémentaires :\n\tNom de l’ordinateur appelant :\t${x.pc}` : x.id === 4625 || x.id === 4624 ? `\n\nInformations sur le réseau :\n\tNom de la station de travail :\t${x.pc}\n\tAdresse du réseau source :\t${x.ip || '-'}${x.id === 4625 ? '\n\nInformations sur l’échec :\n\tRaison de l’échec :\tNom d’utilisateur inconnu ou mot de passe incorrect.' : ''}` : '';
    return { id: x.id, level: E.level, cat: E.cat, date: `${d.toLocaleDateString('fr-FR')} ${d.toLocaleTimeString('fr-FR')}`, text: `${E.what}${who}${extra}`, user: x.user, pc: x.pc };
  });
}
