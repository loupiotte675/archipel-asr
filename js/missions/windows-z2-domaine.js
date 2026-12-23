// Île Windows & GPO · Zone 2 · Joindre un PC au domaine : renommer, DNS d'abord, joindre, ranger l'objet ordinateur,
// réparer la relation d'approbation. Boss : un PC neuf de A à Z (PC + serveur).
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { openObj, deskCoach, viaOk, PATHS } from './common.js';
import { SAM, DOMAIN, winVariant, domainPC, dcServer, baseDir, shuffle } from './windows-common.js';
import { h, pick, rint } from '../ui.js';

const low = (s) => String(s || '').toLowerCase();
const SYSP = PATHS.sysdm;
const ADMIN = 'ENTREPRISE\\admin.tech';
const exObj = (id, text, solution, hints) => ({ text, solution, hints: hints || ['Chaque erreur affiche une explication : lis-la.', 'Relis ce que tu as vu sur le PC.'], done: (e) => e.type === 'ex-done' && e.id === id });
const desktopName = () => `DESKTOP-${Math.random().toString(36).slice(2, 9).toUpperCase().replace(/[^A-Z0-9]/g, 'Q')}`;
const where = (v) => `Sur le PC neuf · tu pars du bureau`;
const newSchema = (v, st = {}, line) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: 'Entreprise', depth: 0, kind: 'ou' }, { text: 'Ordinateurs', depth: 1, kind: 'ou' }, { text: v.svc.name, depth: 2, kind: 'ou' }],
  pcs: [{ name: st.name || v.old || v.host, login: 'admin.local', state: st.ok ? 'ok' : 'neutral', line: st.ok ? 'prêt ✓' : (line || 'PC neuf') }] });
function variant() {
  const v = winVariant();
  return { ...v, old: desktopName() };
}
// Le PC neuf : nom DESKTOP-…, groupe de travail, session sur le compte local du support.
function newPC(v, S, o = {}) {
  return domainPC(v, S, { domain: null, user: 'admin.local', pcOver: { host: o.named ? v.host : v.old, profileDir: 'admin.local' }, dnsWrong: o.dnsWrong ? ['8.8.8.8', '8.8.4.4'] : null, show: ['cmd', 'net', 'ps'], ...o.extra });
}
const toolObj = (text) => ({
  text: (v) => (v.route === 'clic' ? `Ouvre ${text.clic} en cliquant.` : `Ouvre ${text.rac} avec le raccourci ⊞ Windows + R.`),
  solution: (v) => (v.route === 'clic' ? text.clicSol : text.racSol),
  hints: [(v) => (v.route === 'clic' ? 'Tout commence par le bouton Démarrer ⊞.' : 'Touche « ⊞ Windows » puis « R ».'), (v) => (v.route === 'clic' ? text.clicSol : text.racSol)],
  done: (e, v, st) => { const ok = e.type === 'app-open' && e.id === (v.route === 'clic' ? text.clicApp : text.racApp) && viaOk(e.via, v.route); if (ok) (st.opened ||= {})[e.id] = true; return ok; },
});
const JOINP = { goal: 'Joindre le domaine', clic: ['Propriétés système (sysdm.cpl)', 'Modifier…', 'Membre d’un : Domaine', DOMAIN, `compte ${ADMIN}`, 'Redémarrer maintenant'], raccourci: ['⊞ + R powershell', `Add-Computer -DomainName ${DOMAIN} -Credential ${ADMIN} -Restart`] };
const joinCoach = (e, v, S) => {
  if (e.type === 'sys-change-open') S.coach(`Coche « Domaine », écris ${DOMAIN}, puis OK. Windows demandera un compte autorisé : ${ADMIN}.`);
  if (e.type === 'sys-join' && !e.ok) S.coach(e.reason === 'dns' ? 'Le PC ne trouve pas le contrôleur de domaine : son DNS ne pointe pas vers le serveur (mission 2).' : e.reason === 'denied' ? `Ce compte n’a pas le droit d’ajouter des PC au domaine. Utilise ${ADMIN}.` : e.reason === 'nocred' ? `Il manque le compte autorisé : -Credential ${ADMIN}` : `Vérifie l’orthographe du domaine : ${DOMAIN}.`);
  if (e.type === 'sys-join' && e.ok) S.coach('« Bienvenue dans le domaine » : il reste à redémarrer.');
};

// ========== 1. Renommer le PC ==========
const NAMES = (v) => [
  { t: v.host, cat: 'ok', why: 'Lettres, chiffres, tirets, 15 caractères maximum : parfait.' },
  { t: `PC-${v.svc.code}-${rint(25, 40)}`, cat: 'ok', why: 'Il respecte la règle de nommage.' },
  { t: `PC ${v.svc.code} 07`, cat: 'ko', why: 'Les espaces sont interdits.' },
  { t: `PC_${v.svc.code}.07`, cat: 'ko', why: 'Le point est interdit (il sépare le nom du domaine).' },
  { t: 'PC-COMPTABILITE-07', cat: 'ko', why: 'Plus de 15 caractères : trop long pour Windows.' },
  { t: '20260412', cat: 'ko', why: 'Un nom fait seulement de chiffres est refusé.' },
];
const renommer = mission({
  id: 'windows-z2-renommer', island: 'windows', zone: 2, n: 1, minutes: 11,
  title: 'Un nom pour le PC neuf',
  words: ['domaine'],
  variant,
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.old, category: 'Windows › Préparation de poste', subject: 'Un PC neuf pour ' + v.svc.name, message: `Le PC neuf du service ${v.svc.name} s’appelle « ${v.old} » (le nom donné à l’usine). Chez nous, on nomme les PC PC-SERVICE-NUMÉRO : renomme-le ${v.host}, puis redémarre.`, short: `Renommer ${v.old} en ${v.host}, puis redémarrer.`, solved: `Le PC s’appelle ${v.host}.` }),
  intro: () => '🧭 Avant de faire entrer un PC dans le domaine, on lui donne un vrai nom. « DESKTOP-7F3K2QL », personne ne sait où il est !',
  schema: (v, st) => newSchema(v, { ...st, name: st.ok ? v.host : v.old }, 'nom d’usine'),
  kid: () => 'Un PC neuf arrive avec un nom au hasard, comme DESKTOP-4F7K2. On le renomme avant de le mettre dans le domaine, pour le reconnaître dans l’annuaire, l’inventaire et la prise en main à distance. Deux PC avec le même nom dans le domaine se gênent.',
  compare: () => [
    ['🏷️', 'Le nom du PC', 'Ici, la règle est PC-SERVICE-NUMÉRO.'],
    ['📏', 'Les règles', '15 caractères maximum ; lettres, chiffres et tirets ; pas d’espace ni de point.'],
    ['🔁', 'Le redémarrage', 'Le nouveau nom ne compte qu’après un redémarrage.'],
  ],
  paths: () => [SYSP, { goal: 'Renommer', clic: ['onglet « Nom de l’ordinateur »', 'Modifier…', 'nouveau nom', 'OK', 'Redémarrer maintenant'], raccourci: ['ou en PowerShell :', 'Rename-Computer -NewName NOM -Restart'] }],
  notes: () => ['On renomme AVANT de joindre le domaine : sinon on crée une fiche au mauvais nom dans l’annuaire.'],
  start: () => 'Aller sur le PC neuf →',
  where,
  sim(v, S) {
    const { el } = newPC(v, S);
    const ex = exercises(S, [{ id: 'names', kind: 'sort', title: '🏷️ Windows accepte ou refuse ?', intro: 'Ces noms de PC sont-ils valables ?', cats: [{ id: 'ok', label: '✅ Accepté' }, { id: 'ko', label: '⛔ Refusé' }], items: shuffle(NAMES(v)) }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { sysdm: 'les Propriétés système' })) return;
    if (e.type === 'app-open' && e.id === 'control' && v.route === 'clic') S.coach('Touche « Système et sécurité », puis « Système ».');
    if (e.type === 'app-open' && e.id === 'sysdm') S.coach('Onglet « Nom de l’ordinateur » : le bouton « Modifier… ».');
    if (e.type === 'sys-change-open') S.coach(`Remplace le nom par ${v.host}, puis OK. Ne touche pas à « Groupe de travail ».`);
    if (e.type === 'sys-rename') S.coach(e.ok ? (low(e.name) === low(v.host) ? 'Windows demande de redémarrer : accepte.' : `Le nom attendu est ${v.host}.`) : 'Windows refuse ce nom : lis le message.');
    if (e.type === 'pc-restart') { if (low(e.host) === low(v.host)) { st.ok = true; S.coach(`Le PC s’appelle maintenant ${v.host}.`); } else S.coach('Le PC a redémarré, mais son nom n’est pas encore le bon.'); }
  },
  objectives: [
    openObj('sysdm', 'les Propriétés système', SYSP),
    { text: (v) => `Renomme le PC en ${v.host}.`, solution: (v) => `Modifier… › Nom de l’ordinateur : ${v.host} › OK (ou Rename-Computer -NewName ${v.host})`, hints: ['Onglet « Nom de l’ordinateur », bouton « Modifier… ».', (v) => `Écris ${v.host} dans « Nom de l’ordinateur ».`], done: (e, v) => e.type === 'sys-rename' && e.ok && low(e.name) === low(v.host) },
    { text: 'Redémarre le PC pour appliquer le nom.', solution: '« Redémarrer maintenant » (ou Restart-Computer)', hints: ['Windows propose de redémarrer juste après OK.', 'Sinon : Restart-Computer dans PowerShell.'], done: (e, v) => e.type === 'pc-restart' && low(e.host) === low(v.host) },
    exObj('names', 'Range les noms : acceptés ou refusés ?', '15 caractères max, lettres/chiffres/tirets, pas que des chiffres.'),
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi un nom comme PC-COMPTA-07 plutôt que DESKTOP-7F3K2QL ?', options: () => [{ t: 'On sait tout de suite où est le PC et à qui il sert', ok: true, f: 'Oui : dans les journaux et l’annuaire, on s’y retrouve.' }, { t: 'Le PC va plus vite', f: 'Non, le nom ne change pas la vitesse.' }, { t: 'C’est obligatoire pour Internet', f: 'Non, Internet s’en moque.' }] }],
  lesson: () => ['sysdm.cpl › Nom de l’ordinateur › Modifier…', '15 caractères max, lettres, chiffres, tirets.', 'Le nom change au redémarrage (Rename-Computer -NewName NOM -Restart).'],
  flemme: () => 'sysdm.cpl › Modifier… › nouveau nom › redémarrer.',
});

// ========== 2. Le DNS d'abord ==========
const NETP = PATHS.net;
const dns = mission({
  id: 'windows-z2-dns', island: 'windows', zone: 2, n: 2, minutes: 13,
  title: 'Le DNS d’abord',
  words: ['dc', 'domaine'],
  variant,
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Windows › Préparation de poste', subject: `${v.host} ne trouve pas le domaine`, message: `Un collègue a réglé le DNS de ${v.host} « à la main » sur 8.8.8.8 (Google). Avant de joindre le domaine, vérifie que le PC trouve le contrôleur de domaine : nltest /dsgetdc:${DOMAIN}. Corrige le DNS si besoin : sur un PC du domaine, le DNS doit être le contrôleur de domaine (le DHCP le donne tout seul).`, short: 'Remettre le DNS du domaine sur le PC et vérifier avec nltest.', solved: 'Le PC trouve le contrôleur de domaine.' }),
  intro: () => '🧭 Pour trouver le contrôleur de domaine, le PC demande au DNS. Si son DNS est Google, Google ne connaît pas entreprise.local !',
  schema: (v, st) => newSchema(v, { ...st, name: v.host }, 'DNS 8.8.8.8'),
  kid: () => 'Pour entrer dans un domaine, le PC doit trouver le contrôleur de domaine. Il le demande au DNS, qui est comme un annuaire : un nom donne une adresse. Seul le DNS interne connaît le domaine. Avec un DNS public, Windows répond « Impossible de contacter un contrôleur de domaine Active Directory ».',
  compare: () => [
    ['📒', 'Le DNS', 'Se règle dans les propriétés de la carte réseau (ncpa.cpl).'],
    ['🏢', 'Le DNS du domaine', 'C’est le contrôleur de domaine, SRV-DC01 : il sait où trouver le domaine.'],
    ['🌍', '8.8.8.8 (Google)', 'Il connaît Internet, mais pas entreprise.local.'],
    ['🔎', 'nltest /dsgetdc', '« Où est le contrôleur de mon domaine ? »'],
  ],
  paths: () => [PATHS.cmd, NETP, { goal: 'Régler le DNS', clic: ['Ethernet (deux touches) › Propriétés', 'Protocole Internet version 4', 'Obtenir les adresses des serveurs DNS automatiquement', 'OK', 'OK'], raccourci: ['même chemin après ncpa.cpl'] }],
  notes: () => ['Ici, le serveur DHCP distribue déjà le bon DNS : « automatiquement » suffit. On peut aussi écrire l’adresse du contrôleur.'],
  start: () => 'Aller sur le PC →',
  where,
  sim(v, S) {
    const D = newPC(v, S, { named: true, dnsWrong: true });
    S.reach = () => !!D.net.eff()?.dns.includes(v.dc);
    const ex = exercises(S, [{ id: 'why', kind: 'choose', title: '☎️ Pourquoi ça bloquait ?', questions: [
      { q: 'Avec le DNS 8.8.8.8, nltest dit ERROR_NO_SUCH_DOMAIN. Pourquoi ?', options: [{ t: 'Google ne connaît pas notre domaine interne', ok: true, f: 'Oui : seul le DNS du domaine sait où est SRV-DC01.' }, { t: 'Le câble est débranché', f: 'Non : Internet marchait.' }, { t: 'Le PC est mal nommé', f: 'Le nom n’empêche pas de trouver le domaine.' }] },
      { q: 'Quel DNS doit avoir un PC du domaine ?', options: [{ t: `Le contrôleur de domaine (${v.dc})`, ok: true, f: 'Oui : il renvoie lui-même vers Internet pour le reste.' }, { t: '8.8.8.8', f: 'Internet marche, mais plus le domaine.' }, { t: 'La box', f: 'La box ne connaît pas entreprise.local.' }] }] }]);
    return h('div', {}, D.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes', net: '« Connexions réseau »' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.fail) S.coach(`Demande où est le contrôleur : nltest /dsgetdc:${DOMAIN}`);
    if (e.type === 'nltest' && !e.ok) { st.fail = true; S.coach('Le PC ne trouve pas le domaine. Regarde son DNS : ipconfig /all, puis corrige-le dans « Connexions réseau ».'); }
    if (e.type === 'ipv4-apply') { if (S.reach()) { st.fixed = true; S.coach(`DNS corrigé. Vérifie : nltest /dsgetdc:${DOMAIN}`); } else S.coach(`Le DNS ne pointe toujours pas vers ${v.dc}.`); }
    if (e.type === 'nltest' && e.ok) { st.ok = true; S.coach('Le PC trouve SRV-DC01 : il est prêt à joindre le domaine.'); }
  },
  objectives: [
    openObj('cmd', 'l’invite de commandes', PATHS.cmd),
    { type: 'cmd', text: 'Demande au PC où est le contrôleur du domaine.', solution: `nltest /dsgetdc:${DOMAIN}`, hints: ['La commande commence par nltest.', `nltest /dsgetdc:${DOMAIN}`], done: (e) => e.type === 'nltest' && !e.ok },
    openObj('net', '« Connexions réseau »', NETP),
    { text: 'Corrige le DNS (le plus simple : automatique, le DHCP donne le bon).', solution: 'Ethernet › Propriétés › IPv4 › « Obtenir les adresses des serveurs DNS automatiquement » › OK › OK', hints: ['Propriétés de la carte Ethernet › Protocole Internet version 4.', 'En bas : DNS automatique (ou l’adresse du contrôleur), puis OK deux fois.'], done: (e, v, st, S) => e.type === 'ipv4-apply' && (e.cfg.dnsMode === 'auto' || e.cfg.dns?.[0] === v.dc) },
    { type: 'cmd', text: 'Vérifie à nouveau.', solution: `nltest /dsgetdc:${DOMAIN}`, hints: ['La même commande qu’au début.', `nltest /dsgetdc:${DOMAIN}`], done: (e) => e.type === 'nltest' && e.ok },
    exObj('why', 'Explique pourquoi ça bloquait.', 'Seul le DNS du domaine connaît entreprise.local.'),
  ],
  quizzes: [{ after: 3, q: () => 'Que se serait-il passé si on avait essayé de joindre le domaine avant ?', options: () => [{ t: 'Erreur : « un contrôleur de domaine n’a pas pu être contacté »', ok: true, f: 'Oui : c’est l’erreur DNS la plus connue des techniciens.' }, { t: 'Ça aurait marché quand même', f: 'Non : le PC ne trouve pas le contrôleur.' }, { t: 'Le PC aurait été supprimé', f: 'Non, rien de grave : juste une erreur.' }] }],
  lesson: () => ['Un PC du domaine doit avoir le contrôleur comme DNS.', `nltest /dsgetdc:${DOMAIN} : « trouves-tu le contrôleur ? »`, '« Un contrôleur de domaine n’a pas pu être contacté » = regarde le DNS.'],
  flemme: () => 'DNS du PC = le contrôleur de domaine. Vérif : nltest /dsgetdc:entreprise.local.',
});

// ========== 3. Joindre le domaine ==========
const joindre = mission({
  id: 'windows-z2-joindre', island: 'windows', zone: 2, n: 3, minutes: 13,
  title: 'Entrer dans le domaine',
  words: ['domaine', 'dc'],
  variant,
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Windows › Préparation de poste', subject: `Joindre ${v.host} au domaine`, message: `${v.host} est bien nommé et son DNS est bon. Fais-le entrer dans le domaine ${DOMAIN}. Le compte qui a le droit : ${ADMIN}. Puis redémarre et vérifie.`, short: `Joindre ${v.host} au domaine avec ${ADMIN}, redémarrer, vérifier.`, solved: `${v.host} est membre du domaine.` }),
  intro: () => '🧭 Joindre le domaine, c’est inscrire le PC à l’école. Il faut un compte qui a le droit d’inscrire.',
  schema: (v, st) => newSchema(v, { ...st, name: v.host }, 'groupe de travail'),
  kid: () => 'Joindre un PC au domaine lui crée un compte dans Active Directory. Ensuite, les personnes s’y connectent avec leur compte d’entreprise, et le PC reçoit les règles du domaine. Il faut un compte qui a le droit de le faire, et un redémarrage.',
  compare: (v) => [
    ['📝', 'Joindre le domaine', 'sysdm.cpl › Modifier… › Domaine. Le PC apparaît ensuite dans l’annuaire.'],
    ['✍️', 'Le compte autorisé', `${ADMIN} : un compte qui a le droit de joindre des PC.`],
    ['🔁', 'Le redémarrage', 'Obligatoire : avant lui, le PC n’est pas encore vraiment dans le domaine.'],
  ],
  paths: () => [JOINP],
  notes: () => ['Après le redémarrage, l’écran de connexion accepte les comptes du domaine (ENTREPRISE\\nom).'],
  start: () => 'Aller sur le PC →',
  where,
  sim(v, S) { return newPC(v, S, { named: true }).el; },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, v.route === 'clic' ? { sysdm: 'les Propriétés système' } : { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'control' && v.route === 'clic') S.coach('Touche « Système et sécurité », puis « Système ».');
    if (e.type === 'app-open' && e.id === 'sysdm' && v.route === 'clic') S.coach('Onglet « Nom de l’ordinateur » : le bouton « Modifier… ».');
    if (e.type === 'app-open' && e.id === 'ps' && v.route === 'raccourci') S.coach(`Add-Computer -DomainName ${DOMAIN} -Credential ${ADMIN} -Restart`);
    joinCoach(e, v, S);
    if (e.type === 'pc-restart' && e.domain) { st.ok = true; S.coach('Redémarré dans le domaine ! Vérifie : systeminfo (ou Paramètres › Informations).'); }
  },
  objectives: [
    toolObj({ clic: 'les Propriétés système', rac: 'Windows PowerShell', clicApp: 'sysdm', racApp: 'ps', clicSol: 'Démarrer › Système Windows › Panneau de configuration › Système et sécurité › Système', racSol: '⊞ + R › powershell › OK' }),
    { text: (v) => `Joins le domaine ${DOMAIN} avec le compte ${ADMIN}.`, solution: (v) => (v.route === 'clic' ? `Modifier… › Domaine : ${DOMAIN} › ${ADMIN}` : `Add-Computer -DomainName ${DOMAIN} -Credential ${ADMIN} -Restart`), hints: ['Le compte à donner est dans le ticket.', (v) => (v.route === 'clic' ? 'Modifier… › coche « Domaine ».' : 'Add-Computer -DomainName … -Credential …')], done: (e) => e.type === 'sys-join' && e.ok },
    { text: 'Redémarre le PC.', solution: '« Redémarrer maintenant », Restart-Computer ou -Restart', hints: ['Windows le propose juste après.', 'Restart-Computer'], done: (e) => e.type === 'pc-restart' && !!e.domain },
    { type: 'cmd', text: 'Vérifie que le PC est dans le domaine.', solution: 'systeminfo (ligne « Domaine ») ou Paramètres › Informations', hints: ['Une commande affiche le domaine (zone 0).', 'systeminfo'], done: (e, v, st) => !!st.ok && (e.type === 'systeminfo' || e.type === 'about-open' || (e.type === 'nltest' && e.ok)) },
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi Windows refuse avec le compte d’un utilisateur normal ?', options: () => [{ t: 'Seuls certains comptes ont le droit d’ajouter des PC au domaine', ok: true, f: 'Oui : sinon n’importe qui pourrait ajouter son PC perso.' }, { t: 'Le mot de passe est trop court', f: 'Non, c’est une question de droits.' }, { t: 'Il faut être connecté à Internet', f: 'Non, le domaine est interne.' }] }],
  lesson: () => ['sysdm.cpl › Modifier… › Domaine (ou Add-Computer).', 'Il faut un compte autorisé (ENTREPRISE\\admin.tech).', 'Redémarrer, puis vérifier (systeminfo).'],
  flemme: () => `Add-Computer -DomainName ${DOMAIN} -Credential ${ADMIN} -Restart`,
});

// ========== 4. Ranger l'objet ordinateur ==========
const ranger = mission({
  id: 'windows-z2-objet', island: 'windows', zone: 2, n: 4, minutes: 11,
  title: 'La fiche du PC dans l’annuaire',
  words: ['ou', 'ad'],
  variant,
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Windows › Active Directory', subject: `Ranger ${v.host}`, message: `${v.host} vient d’entrer dans le domaine. Sa fiche est tombée dans le dossier par défaut « Computers », où aucune GPO ne s’applique. Range-la dans Entreprise › Ordinateurs › ${v.svc.name}, avec les autres PC du service.`, short: `Déplacer ${v.host} de « Computers » vers Ordinateurs › ${v.svc.name}.`, solved: `${v.host} est rangé avec les PC du service.` }),
  intro: () => '🧭 Un PC qui rejoint le domaine atterrit dans le dossier « Computers ». C’est un dossier d’attente : on range le PC dans la bonne OU.',
  schema: (v, st) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: 'Computers', depth: 0, kind: 'folder', hl: !st.ok }, { text: 'Entreprise', depth: 0, kind: 'ou' }, { text: 'Ordinateurs', depth: 1, kind: 'ou' }, { text: v.svc.name, depth: 2, kind: 'ou', hl: !!st.ok }], pcs: [{ name: v.host, login: '', state: st.ok ? 'ok' : 'neutral', line: st.ok ? 'rangé ✓' : 'dans Computers' }] }),
  kid: () => 'Un PC qui vient d’être joint arrive dans le dossier « Computers » de l’annuaire. Aucune GPO de service ne s’y applique. Il faut déplacer le PC dans l’OU de son service, sinon il n’aura ni les bons réglages ni les bons logiciels.',
  compare: () => [
    ['📥', 'Computers', 'Le dossier par défaut. Ce n’est pas une OU : on ne peut pas y lier de GPO.'],
    ['🗄️', 'Ordinateurs › Service', 'La bonne OU : les GPO des PC du service s’y appliquent.'],
    ['↪️', 'Déplacer…', 'Clic droit sur le PC dans dsa.msc.'],
  ],
  paths: () => [PATHS.aduc, { goal: 'Déplacer la fiche', clic: ['Computers', 'le PC (touche deux fois) › Déplacer…', `Entreprise › Ordinateurs › service`, 'OK'], raccourci: ['même chemin dans la console'] }],
  notes: () => ['Get-ADComputer NOM (PowerShell) montre aussi où est rangé un PC.'],
  start: () => 'Aller sur le serveur →',
  where: () => 'Serveur SRV-DC01 · tu pars du bureau du serveur',
  sim(v, S) {
    const other = { code: v.svc.code === 'COM' ? 'LOG' : 'COM', name: v.svc.code === 'COM' ? 'Logistique' : 'Commercial' };
    const dir = baseDir(v, { services: [v.svc, other] });
    for (const s of [v.svc, other]) dir.nodes.push({ id: `pc-${s.code}`, kind: 'ou', name: s.name, parent: 'co-pcs', desc: `PC du service ${s.name}` });
    const nums = [rint(1, 9), rint(10, 18)];
    for (const n of nums) dir.nodes.push({ id: `c${n}`, kind: 'computer', name: `PC-${v.svc.code}-${String(n).padStart(2, '0')}`, parent: `pc-${v.svc.code}`, desc: '' });
    dir.nodes.push({ id: 'cnew', kind: 'computer', name: v.host, parent: 'computers', desc: '' }, { id: 'cold', kind: 'computer', name: `PC-${other.code}-03`, parent: `pc-${other.code}`, desc: '' });
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co', 'co-pcs'] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '📥 Le dossier Computers', questions: [
      { q: 'Pourquoi ne pas laisser le PC dans « Computers » ?', options: [{ t: 'Ce n’est pas une OU : on ne peut pas y lier de GPO', ok: true, f: 'Oui : le PC ne recevrait pas les règles du service.' }, { t: 'Le PC ne pourrait plus démarrer', f: 'Il démarre, mais sans les bonnes règles.' }, { t: 'C’est interdit par Windows', f: 'Ce n’est pas interdit, juste mal rangé.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { aduc: '« Utilisateurs et ordinateurs Active Directory »' })) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`Ouvre le dossier « Computers » : ${v.host} y attend.`);
    if (e.type === 'ad-select' && e.kind === 'computer') S.coach('Touche-le encore pour son menu : « Déplacer… ».');
    if (e.type === 'ad-moved') { if (e.to.id === `pc-${v.svc.code}`) { st.ok = true; S.coach('Rangé ! Les GPO des PC du service s’appliqueront au prochain démarrage.'); } else S.coach(`Ce n’est pas le bon dossier : Entreprise › Ordinateurs › ${v.svc.name}.`); }
  },
  objectives: [
    openObj('aduc', '« Utilisateurs et ordinateurs Active Directory »', PATHS.aduc),
    { text: (v) => `Déplace ${v.host} dans Entreprise › Ordinateurs › ${v.svc.name}.`, solution: (v) => `Computers › ${v.host} › Déplacer… › Entreprise › Ordinateurs › ${v.svc.name} › OK`, hints: ['Le PC est dans le dossier « Computers ».', 'Touche-le deux fois, puis « Déplacer… ».'], done: (e, v) => e.type === 'ad-moved' && e.obj.name === v.host && e.to.id === `pc-${v.svc.code}` },
    exObj('q', 'Réponds à la question.', 'Computers n’est pas une OU : pas de GPO.'),
  ],
  quizzes: [{ after: 2, q: () => 'Comment éviter de ranger chaque PC à la main ?', options: () => [{ t: 'Créer la fiche dans la bonne OU AVANT de joindre le PC (pré-création)', ok: true, f: 'Oui : le PC prend alors la fiche déjà rangée.' }, { t: 'Supprimer le dossier Computers', f: 'Non ! Il est protégé et utile.' }, { t: 'Ce n’est pas possible', f: 'Si : on peut pré-créer la fiche.' }] }],
  lesson: () => ['Un PC qui rejoint le domaine arrive dans « Computers ».', 'Computers n’est pas une OU : pas de GPO.', 'On le range : Déplacer… › Ordinateurs › Service.'],
  flemme: () => 'Computers › PC › Déplacer… › la bonne OU.',
});

// ========== 5. La relation d'approbation ==========
const PSP = PATHS.ps;
const approbation = mission({
  id: 'windows-z2-approbation', island: 'windows', zone: 2, n: 5, minutes: 13,
  title: 'La relation d’approbation a échoué',
  words: ['domaine', 'dc', 'comptelocal'],
  variant: () => winVariant(),
  ticket: (v) => ({ from: `${v.user.first} ${v.user.last}`, service: v.svc.name, host: v.host, category: 'Windows › Connexion', subject: 'Message bizarre au démarrage', message: `Bonjour, ce matin mon PC ${v.host} affiche : « La relation d’approbation entre cette station de travail et le domaine principal a échoué. » Je ne peux plus me connecter ! (Le PC avait été restauré à partir d’une vieille sauvegarde vendredi.)`, short: 'Réparer la relation d’approbation du PC avec le domaine.', solved: `${v.user.first} peut se reconnecter.` }),
  intro: () => '🧭 Le PC et le domaine ont un mot de passe secret entre eux, changé tout seul tous les 30 jours. Si le PC revient en arrière (vieille sauvegarde), il a un vieux mot de passe : le domaine ne le reconnaît plus.',
  schema: (v, st) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: 'Entreprise', depth: 0, kind: 'ou' }, { text: 'Ordinateurs', depth: 1, kind: 'ou' }], pcs: [{ name: v.host, login: v.user.login, state: st.ok ? 'ok' : 'bad', line: st.ok ? 'approbation OK ✓' : 'approbation cassée' }] }),
  kid: () => 'Chaque PC du domaine a un compte avec un mot de passe, que Windows change tout seul tous les 30 jours environ. Si on restaure une vieille sauvegarde du PC, il revient à l’ancien mot de passe et le domaine le refuse. Message : « La relation d’approbation entre cette station de travail et le domaine principal a échoué ».',
  compare: () => [
    ['🤝', 'La relation d’approbation', 'La confiance entre le PC et le domaine, basée sur le mot de passe du compte du PC.'],
    ['👤', 'Le compte local', '.\\admin.local permet d’ouvrir une session quand le domaine refuse le PC.'],
    ['🔧', 'Test-ComputerSecureChannel -Repair', 'Remet le même mot de passe des deux côtés, sans sortir du domaine.'],
  ],
  paths: () => [PSP, { goal: 'Réparer', clic: ['Test-ComputerSecureChannel', `Test-ComputerSecureChannel -Repair -Credential ${ADMIN}`, 'Restart-Computer'], raccourci: ['Test-ComputerSecureChannel', `Test-ComputerSecureChannel -Repair -Credential ${ADMIN}`, 'Restart-Computer'] }],
  notes: () => ['Avant, on sortait le PC du domaine puis on le rejoignait. La commande -Repair fait la même chose en une fois, sans rien casser.', 'Tu es connecté avec le compte LOCAL .\\admin.local : c’est lui qui sert quand le domaine ne marche plus.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${v.host} · connecté en .\\admin.local`,
  sim(v, S) {
    const D = domainPC(v, S, { trustBroken: true, user: 'admin.local', pcOver: { profileDir: 'admin.local' }, show: ['cmd', 'ps', 'net'] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🤝 Comprendre', questions: [
      { q: 'Pourquoi a-t-on pu ouvrir une session alors que le domaine refuse le PC ?', options: [{ t: 'Avec un compte LOCAL : il ne demande rien au domaine', ok: true, f: 'Oui : d’où l’intérêt d’un compte local de secours (zone 1).' }, { t: 'Le domaine s’est réparé tout seul', f: 'Non, il faut le réparer.' }, { t: 'Avec le compte de l’utilisateur', f: 'Son compte est un compte du domaine : refusé.' }] },
      { q: 'Qu’est-ce qui a cassé la relation ?', options: [{ t: 'La vieille sauvegarde : le PC a repris un vieux mot de passe secret', ok: true, f: 'Oui : c’est la cause la plus fréquente.' }, { t: 'L’utilisateur a oublié son mot de passe', f: 'Non : c’est le PC, pas l’utilisateur.' }, { t: 'Le câble réseau', f: 'Non : le réseau marche.' }] }] }]);
    return h('div', {}, D.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'ps') S.coach('D’abord le test : Test-ComputerSecureChannel');
    if (e.type === 'secure-channel' && !e.repair && !e.ok) S.coach(`False : la relation est cassée. Répare : Test-ComputerSecureChannel -Repair -Credential ${ADMIN}`);
    if (e.type === 'secure-channel' && e.repair && !e.ok) S.coach(`Il faut un compte du domaine autorisé : -Credential ${ADMIN}`);
    if (e.type === 'secure-channel' && e.repair && e.ok) { st.ok = true; S.coach('True : réparé ! Redémarre pour que l’utilisateur puisse se reconnecter : Restart-Computer'); }
  },
  objectives: [
    openObj('ps', 'Windows PowerShell', PSP),
    { type: 'cmd', text: 'Teste la relation du PC avec le domaine.', solution: 'Test-ComputerSecureChannel', hints: ['Test-Computer… (canal sécurisé = SecureChannel).', 'Test-ComputerSecureChannel'], done: (e) => e.type === 'secure-channel' && !e.repair && !e.ok },
    { type: 'cmd', text: 'Répare-la avec le compte autorisé.', solution: `Test-ComputerSecureChannel -Repair -Credential ${ADMIN}`, hints: ['Même commande, avec -Repair.', `Il faut aussi -Credential ${ADMIN}`], done: (e) => e.type === 'secure-channel' && e.repair && e.ok },
    { type: 'cmd', text: 'Redémarre le PC.', solution: 'Restart-Computer', hints: ['Restart-Computer'], done: (e, v, st) => e.type === 'pc-restart' && !!st.ok },
    exObj('q', 'Réponds aux questions.', 'Compte local pour entrer ; vieille sauvegarde = vieux mot de passe secret.'),
  ],
  quizzes: [{ after: 3, q: () => 'Sans la commande -Repair, que faisait-on ?', options: () => [{ t: 'Sortir le PC du domaine (groupe de travail), redémarrer, le rejoindre, redémarrer', ok: true, f: 'Oui : ça marche aussi, mais c’est plus long.' }, { t: 'Réinstaller Windows', f: 'Beaucoup trop !' }, { t: 'Changer le mot de passe de l’utilisateur', f: 'Ce n’est pas son mot de passe qui pose problème.' }] }],
  lesson: () => ['« Relation d’approbation » = le mot de passe secret PC ↔ domaine.', 'On entre avec un compte LOCAL (.\\admin.local).', `Test-ComputerSecureChannel -Repair -Credential ${ADMIN}, puis redémarrer.`],
  flemme: () => `Test-ComputerSecureChannel -Repair -Credential ${ADMIN}`,
});

// ========== 6. 👑 Boss : le PC neuf du lundi (PC + serveur) ==========
const boss = mission({
  id: 'windows-z2-boss', island: 'windows', zone: 2, n: 9, boss: true, minutes: 18,
  title: 'Le PC neuf du lundi',
  words: ['domaine', 'dc', 'ou'],
  variant,
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.old, category: 'Windows › Préparation de poste', subject: `Le PC neuf de ${v.user.first}`, message: `${v.user.first} ${v.user.last} arrive lundi au service ${v.svc.name}. Son PC neuf « ${v.old} » sort du carton. Prépare-le : nom ${v.host}, entrée dans le domaine (compte ${ADMIN}), et sa fiche rangée dans Entreprise › Ordinateurs › ${v.svc.name}. Attention : le fournisseur a mis un DNS bizarre.`, short: `Nommer ${v.host}, joindre le domaine, ranger la fiche.`, solved: `${v.host} est prêt pour lundi.` }),
  intro: () => '👑 Le boss de la zone : un PC de A à Z. Deux machines : le PC neuf et le serveur.',
  schema: (v, st) => newSchema(v, st, 'sort du carton'),
  kid: () => 'Installer un PC neuf dans le domaine se fait toujours dans le même ordre : le nommer, vérifier le DNS, le joindre, puis le ranger dans la bonne OU. Si une étape est sautée, la suivante échoue ou le PC n’a pas ses réglages.',
  compare: (v) => [
    ['🏷️', 'Nommer', 'sysdm.cpl ou Rename-Computer.'],
    ['📒', 'DNS', 'Il doit pointer vers le contrôleur de domaine.'],
    ['📝', 'Joindre', `Avec ${ADMIN}.`],
    ['🗄️', 'Ranger', 'Computers › Déplacer….'],
  ],
  paths: () => [SYSP, PATHS.net, JOINP, PATHS.aduc],
  notes: () => ['Astuce : Add-Computer sait renommer ET joindre en une fois : -NewName.'],
  start: () => 'Aller sur les machines →',
  where: () => 'Deux machines · tu pars du bureau',
  sim(v, S) {
    const dir = baseDir(v, { services: [v.svc] });
    dir.nodes.push({ id: `pc-${v.svc.code}`, kind: 'ou', name: v.svc.name, parent: 'co-pcs', desc: '' });
    const srv = dcServer(v, S, { dir, apps: ['aduc'], open: ['co', 'co-pcs'] });
    const pc = newPC(v, S, { dnsWrong: true });
    const tabsBar = h('div', { class: 'machines' });
    const show = (m) => {
      srv.el.hidden = m !== 'srv'; pc.el.hidden = m !== 'pc';
      tabsBar.replaceChildren(h('button', { class: m === 'pc' ? 'on' : '', onclick: () => show('pc') }, '💻 Le PC neuf'), h('button', { class: m === 'srv' ? 'on' : '', onclick: () => show('srv') }, '🖥️ Serveur SRV-DC01'));
      S.emit('machine', { m });
    };
    show('pc');
    // Quand le PC rejoint le domaine (après redémarrage), sa fiche apparaît dans Computers.
    S.onJoin = (name) => { if (!dir.nodes.some((n) => n.id === 'cnew')) { dir.nodes.push({ id: 'cnew', kind: 'computer', name, parent: 'computers', desc: '' }); srv.aduc.render(); } };
    return h('div', {}, tabsBar, pc.el, srv.el);
  },
  react(e, v, st, S) {
    joinCoach(e, v, S);
    if (e.type === 'machine' && e.m === 'srv' && !st.joined) S.coach('Le serveur attendra : le PC n’est pas encore dans le domaine.');
    if (e.type === 'pc-restart' && e.domain) { st.joined = true; S.onJoin(e.host); S.coach(low(e.host) === low(v.host) ? 'Le PC est dans le domaine. Passe sur le serveur pour ranger sa fiche.' : `Le PC est dans le domaine… mais il s’appelle ${e.host}, pas ${v.host} !`); }
    if (e.type === 'ad-moved' && e.to.id === `pc-${v.svc.code}`) S.coach('Fiche rangée ✓.');
  },
  objectives: [
    { text: (v) => `Le PC s’appelle ${v.host}.`, solution: (v) => `sysdm.cpl › Modifier… › ${v.host} (ou Rename-Computer -NewName ${v.host})`, hints: ['Propriétés système › Modifier…', 'Le nouveau nom compte après redémarrage.'], done: (e, v) => e.type === 'pc-restart' && low(e.host) === low(v.host) },
    { text: 'Le PC trouve le contrôleur de domaine (DNS).', solution: 'Connexions réseau › Ethernet › IPv4 › DNS automatique', hints: ['Le fournisseur a mis 8.8.8.8.', (v) => `Le DNS doit être ${v.dc} (ou automatique).`], done: (e, v) => e.type === 'ipv4-apply' && (e.cfg.dnsMode === 'auto' || e.cfg.dns?.[0] === v.dc) },
    { text: (v) => `${v.host} est membre du domaine (après redémarrage).`, solution: `Modifier… › Domaine : ${DOMAIN} › ${ADMIN} › redémarrer`, hints: ['Il faut le DNS d’abord.', `Compte : ${ADMIN}`], done: (e, v) => e.type === 'pc-restart' && !!e.domain && low(e.host) === low(v.host) },
    { text: (v) => `Sur le serveur : range sa fiche dans Ordinateurs › ${v.svc.name}.`, solution: (v) => `dsa.msc › Computers › ${v.host} › Déplacer… › Entreprise › Ordinateurs › ${v.svc.name}`, hints: ['Onglet « Serveur SRV-DC01 ».', 'Computers › le PC › Déplacer…'], done: (e, v) => e.type === 'ad-moved' && low(e.obj.name) === low(v.host) && e.to.id === `pc-${v.svc.code}` },
  ],
  quizzes: [{ after: 4, q: () => 'Dans quel ordre fait-on ?', options: () => [{ t: 'Nom → DNS → joindre → ranger la fiche', ok: true, f: 'Oui : nom d’abord (pour une fiche au bon nom), DNS avant de joindre.' }, { t: 'Joindre → nom → DNS', f: 'Joindre sans DNS échoue, et la fiche aurait le mauvais nom.' }, { t: 'L’ordre n’a pas d’importance', f: 'Si : le DNS est obligatoire avant de joindre.' }] }],
  lesson: () => ['Nom → DNS → joindre (compte autorisé) → redémarrer → ranger la fiche.', 'Add-Computer -NewName … -DomainName … -Credential … -Restart fait les 3 premières en une fois.'],
  flemme: () => 'Nom, DNS, joindre, ranger.',
});

export const WINDOWS_Z2 = [renommer, dns, joindre, ranger, approbation, boss];
