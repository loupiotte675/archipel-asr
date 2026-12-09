// Ingrédients partagés pour fabriquer des missions variées.
import { pick, rint, shuffle } from '../ui.js';
import { randomMac, randomLL } from '../sim/netpc.js';

const PEOPLE = [['Julie', 'Martin'], ['Karim', 'Benali'], ['Sophie', 'Leroy'], ['Thomas', 'Petit'], ['Inès', 'Moreau'], ['Lucas', 'Garnier'], ['Nadia', 'Roux'], ['Hugo', 'Faure'], ['Camille', 'Blanc'], ['Yanis', 'Girard'], ['Léa', 'Lopez'], ['Antoine', 'Mercier']];
const SERVICES = [['Comptabilité', 'COMPTA'], ['Ressources humaines', 'RH'], ['Accueil', 'ACCUEIL'], ['Commercial', 'COM'], ['Logistique', 'LOG']];
const NETS = [['192.168.1', 1], ['192.168.10', 254], ['10.0.0', 1], ['172.16.5', 1]];

export const plain = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function people(n) {
  return shuffle(PEOPLE).slice(0, n).map(([first, last]) => ({ first, last, full: `${first} ${last}`, login: plain(`${first}.${last}`) }));
}

export function office() {
  const [service, code] = pick(SERVICES);
  return { service, code, host: `PC-${code}-${String(rint(1, 24)).padStart(2, '0')}`, ticket: rint(1200, 4800) };
}

// Un réseau d'entreprise : box/routeur, serveur (contrôleur de domaine + DNS), adresses libres.
export function lanNet() {
  const [net, g] = pick(NETS);
  const used = new Set([g, 10]);
  const free = (a, b) => { let x; do x = rint(a, b); while (used.has(x)); used.add(x); return `${net}.${x}`; };
  return {
    net, mask: '255.255.255.0', gw: `${net}.${g}`, dc: `${net}.10`, free,
    mac: randomMac(), ll: randomLL(), apipa: `169.254.${rint(1, 254)}.${rint(1, 254)}`,
  };
}

// Le monde réseau classique autour d'un PC (à compléter selon la mission).
export function officeWorld(v, extra = {}) {
  return {
    suffix: 'entreprise.local',
    dhcp: { up: true, server: v.gw, lease: { ip: v.ip, mask: v.mask, gw: v.gw, dns: [v.dc] } },
    hosts: { [v.gw]: { name: 'box', ttl: 64 }, [v.dc]: { name: 'SRV-DC01', ttl: 128 }, ...(v.colIp ? { [v.colIp]: { ttl: 128 } } : {}) },
    internet: true,
    wan: ['80.10.236.1', '193.253.84.94'],
    dnsServers: { [v.dc]: { name: 'srv-dc01.entreprise.local', internal: true } },
    records: { 'srv-dc01.entreprise.local': v.dc, 'intranet.entreprise.local': v.intranet || v.dc },
    ...extra,
  };
}

// ---------- Partir du bureau : les deux chemins (en cliquant / au raccourci) ----------
const way = (s) => (Array.isArray(s) ? s.join(' → ') : s);
export const PATHS = {
  cmd: { goal: 'Ouvrir l’invite de commandes', clic: ['⊞ Démarrer', 'Système Windows', 'Invite de commandes'], raccourci: ['⊞ Windows + R', 'taper cmd', 'OK'], run: 'cmd' },
  net: { goal: 'Ouvrir « Connexions réseau »', clic: ['⊞ Démarrer', 'Système Windows', 'Panneau de configuration', 'Réseau et Internet', 'Centre Réseau et partage', 'Modifier les paramètres de la carte'], raccourci: ['⊞ Windows + R', 'taper ncpa.cpl', 'OK'], run: 'ncpa.cpl' },
  aduc: { goal: 'Ouvrir « Utilisateurs et ordinateurs Active Directory »', clic: ['Gestionnaire de serveur', 'Outils (en haut à droite)', 'Utilisateurs et ordinateurs Active Directory'], raccourci: ['⊞ Windows + R', 'taper dsa.msc', 'OK'], run: 'dsa.msc', where: 'le Gestionnaire de serveur › Outils', folder: 'Outils d’administration Windows' },
  gpmc: { goal: 'Ouvrir « Gestion de stratégie de groupe »', clic: ['Gestionnaire de serveur', 'Outils (en haut à droite)', 'Gestion de stratégie de groupe'], raccourci: ['⊞ Windows + R', 'taper gpmc.msc', 'OK'], run: 'gpmc.msc', where: 'le Gestionnaire de serveur › Outils', folder: 'Outils d’administration Windows' },
  explorer: { goal: 'Ouvrir l’Explorateur de fichiers', clic: ['⊞ Démarrer', 'Système Windows', 'Explorateur de fichiers'], raccourci: ['⊞ Windows + E (E comme Explorateur)'], key: 'E' },
  pm: { goal: 'Ouvrir « Gestion de l’impression »', clic: ['Gestionnaire de serveur', 'Outils (en haut à droite)', 'Gestion de l’impression'], raccourci: ['⊞ Windows + R', 'taper printmanagement.msc', 'OK'], run: 'printmanagement.msc', where: 'le Gestionnaire de serveur › Outils', folder: 'Outils d’administration Windows' },
  services: { goal: 'Ouvrir la console « Services »', clic: ['Gestionnaire de serveur', 'Outils (en haut à droite)', 'Services'], raccourci: ['⊞ Windows + R', 'taper services.msc', 'OK'], run: 'services.msc', where: 'le Gestionnaire de serveur › Outils', folder: 'Outils d’administration Windows' },
  printers: { goal: 'Ouvrir « Périphériques et imprimantes »', clic: ['⊞ Démarrer', 'Système Windows', 'Panneau de configuration', 'Afficher les périphériques et imprimantes (sous Matériel et audio)'], raccourci: ['⊞ Windows + R', 'taper control printers', 'OK'], run: 'control printers', where: 'le Panneau de configuration' },
};
const CLICK_VIA = ['menu', 'search', 'cp', 'desktop'];
export const viaOk = (via, route) => via === 'hint' || (route === 'clic' ? CLICK_VIA.includes(via) : via === 'run' || via === 'key');

// Objectif « Ouvre <name> » par le chemin du jour.
export function openObj(app, name, path) {
  return {
    text: (v) => (v.route === 'clic' ? `Ouvre ${name} en cliquant (${path.where || 'menu Démarrer'}).` : `Ouvre ${name} avec le raccourci ⊞ Windows + ${path.key || 'R'}.`),
    solution: (v) => way(path[v.route]) + '.',
    hints: [
      (v) => (v.route === 'clic'
        ? (path.folder ? 'Sur un serveur, le Gestionnaire de serveur s’ouvre tout seul (sinon : barre des tâches). En haut à droite, il y a le menu « Outils ».' : 'Tout commence par le bouton Démarrer : le logo ⊞, en bas à gauche de la barre des tâches.')
        : `Un raccourci = deux touches ensemble. Sous le bureau, il y a un clavier : touche « ⊞ Windows » puis « ${path.key || 'R'} ».`),
      (v) => (v.route === 'clic' ? `Le chemin : ${way(path.clic)}.` : path.key ? `Touche « ⊞ Windows », puis la lettre « ${path.key} ».` : `Dans la fenêtre « Exécuter », tape ${path.run} puis OK.`),
    ],
    done: (e, v, st) => { const ok = e.type === 'app-open' && e.id === app && viaOk(e.via, v.route); if (ok) (st.opened ||= {})[app] = true; return ok; },
  };
}

// Conseils communs quand on part du bureau. apps = { cmd: 'l’invite de commandes', net: '« Connexions réseau »' } (dans l'ordre de la mission).
export function deskCoach(e, v, st, S, apps) {
  const r = v.route, opened = st.opened || {};
  const next = Object.keys(apps).find((k) => !opened[k]);
  if (!next) return false;
  const P = PATHS[next] || {};
  if (e.type === 'sh-start' && r === 'clic') { S.coach(`Le menu Démarrer est ouvert. Ouvre le dossier « ${P.folder || 'Système Windows'} ».`); return true; }
  if (e.type === 'smgr-tools') { S.coach(r === 'clic' ? `Voici tous les outils du serveur. Choisis « ${P.clic?.at(-1) || ''} ».` : 'Le menu « Outils » marche aussi, mais aujourd’hui on s’entraîne au raccourci : ⊞ Windows + R.'); return true; }
  if (e.type === 'sh-run-open') {
    S.coach(r === 'clic' ? `Exécuter, c’est le chemin des raccourcis. Aujourd’hui, on s’entraîne en cliquant : ferme-la et passe par ${P.where || 'le menu Démarrer'}.` : P.key ? `Pas besoin d’Exécuter : ⊞ Windows + ${P.key} suffit.` : `Tape ${P.run || next} puis OK.`);
    return true;
  }
  if (e.type === 'sh-run' && !e.ok) { S.coach(`Windows ne connaît pas « ${e.text} ». Vérifie l’orthographe, lettre par lettre.`); return true; }
  if (e.type === 'app-open' && e.id === 'control' && next === 'net') { S.coach(r === 'clic' ? 'Voici le Panneau de configuration. Touche « Réseau et Internet » (le titre vert).' : 'Le Panneau de configuration marche aussi, mais aujourd’hui on s’entraîne au raccourci : ⊞ Windows + R.'); return true; }
  if (e.type === 'app-open' && e.id === 'control' && next === 'printers') { S.coach(r === 'clic' ? 'Voici le Panneau de configuration. Sous « Matériel et audio » (le titre violet), touche « Afficher les périphériques et imprimantes ».' : 'Le Panneau de configuration marche aussi, mais aujourd’hui on s’entraîne au raccourci : ⊞ Windows + R.'); return true; }
  if (e.type === 'cp-page' && next === 'printers') {
    const t = { home: 'Sous « Matériel et audio », touche « Afficher les périphériques et imprimantes ».', hw: 'Touche « Périphériques et imprimantes ».' }[e.page];
    if (t) { S.coach(t); return true; }
  }
  if (e.type === 'cp-page' && next === 'net') {
    const t = { home: 'Touche « Réseau et Internet ».', net: 'Touche « Centre Réseau et partage ».', nsc: 'Regarde la colonne de gauche : « Modifier les paramètres de la carte ».' }[e.page];
    if (t) { S.coach(t); return true; }
  }
  if (e.type === 'app-open' && apps[e.id] && !opened[e.id] && !['taskbar', 'start'].includes(e.via) && !viaOk(e.via, r)) {
    const Q = PATHS[e.id] || {};
    S.coach(r === 'clic'
      ? `Ça marche aussi ! Mais aujourd’hui, on s’entraîne en cliquant. Ferme la fenêtre (✕ en haut à droite) et rouvre ${apps[e.id]} par ${Q.where || 'le menu Démarrer'}.`
      : `Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci. Ferme la fenêtre (✕ en haut à droite), puis ⊞ Windows + ${Q.key || 'R'}.`);
    return true;
  }
  return false;
}
export const de = (n) => (/^[aeiouéèêh]/i.test(n) ? `d’${n}` : `de ${n}`); // « de Léa », « d’Antoine »
PATHS.ps = { goal: 'Ouvrir Windows PowerShell', clic: ['⊞ Démarrer', 'dossier « Windows PowerShell »', 'Windows PowerShell'], raccourci: ['⊞ Windows + R', 'taper powershell', 'OK'], run: 'powershell', folder: 'Windows PowerShell' };
PATHS.notepad = { goal: 'Ouvrir le fichier hosts dans le Bloc-notes', clic: ['⊞ Démarrer', 'Accessoires Windows', 'Bloc-notes', 'Fichier › Ouvrir…', 'C:\Windows\System32\drivers\etc\hosts'], raccourci: ['⊞ Windows + R', 'notepad C:\Windows\System32\drivers\etc\hosts', 'OK'], folder: 'Accessoires Windows' };
