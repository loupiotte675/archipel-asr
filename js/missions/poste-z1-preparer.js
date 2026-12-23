// Île Poste de travail · Zone 1 · Préparer un PC neuf : le premier démarrage, le bon nom, les pilotes manquants,
// les mises à jour d'abord, le compte administrateur local, et le boss « le PC de la nouvelle comptable ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { oobe } from '../sim/winsetup.js';
import { SAM } from './support-common.js';
import { h, flow, exObj, de2, ptVariant, ptModel, ptDesk, newPC, DRV, WU_NEW, nameSet, takenDevices, openNj, njCoach, openApp, setObj, winCoach, wayOk, PATH_ABOUT, PATH_DM, PATH_WU, PATH_USERS, PATH_NJ } from './poste-common.js';

const W_NEW = (v) => `Le PC neuf (${v.model}), sur l’établi`;
const tk = (v, subject, message, short, solved) => ({ from: SAM, service: 'Équipe technique', host: v.factory, category: 'Poste › Préparation', subject, message, short, solved });
const ex = (S, list) => (list ? exercises(S, list).el : null);
const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
// Le PC neuf avec son bureau (et NinjaOne quand il faut lire la documentation ou la liste des PC).
const newDesk = (v, S, o = {}) => ptDesk({ S, v, pc: o.pc || newPC(v, o.pco), model: o.model || null, apps: o.apps || ['settings'], favorites: o.model ? undefined : [{ label: 'Intranet', url: 'intranet.entreprise.local' }] });
const nameModel = (v) => ptModel(v, (m) => takenDevices(m, v, v.u));
const renameObj = {
  text: (v) => (v.route === 'clic' ? 'Renomme le PC en cliquant : Paramètres › Système › Informations › Renommer ce PC, puis redémarre.' : 'Renomme le PC en PowerShell : Rename-Computer -NewName … -Restart.'),
  solution: (v) => (v.route === 'clic' ? `⊞ Démarrer › Paramètres › Système › Informations › Renommer ce PC › ${v.newName} › Suivant › Redémarrer maintenant.` : `⊞ Windows + R › powershell › Rename-Computer -NewName ${v.newName} -Restart`),
  hints: [(v) => (v.route === 'clic' ? 'Dans les Paramètres : « Système », puis « Informations ».' : '⊞ Windows + R › powershell. La commande commence par Rename-Computer.'), (v) => `Le nom : ${v.newName}. Puis redémarrer : le nouveau nom ne compte qu’après.`],
  done: (e, v) => e.type === 'pc-restart' && e.name === v.newName,
};
function renameCoach(e, v, st, S) {
  if (e.type === 'pc-rename') {
    if (e.name !== v.newName) { S.coach(`« ${e.name} » ne suit pas la règle, ou ce numéro est déjà pris. Relis la règle et la liste des PC du service : ${v.code}.`); return true; }
    if ((v.route === 'clic') !== (e.via === 'settings')) S.coach(v.route === 'clic' ? 'Ça marche aussi ! Aujourd’hui on clique : Paramètres › Système › Informations.' : 'Ça marche aussi ! Aujourd’hui, on s’entraîne à PowerShell : Rename-Computer.');
    else S.coach(e.via === 'ps' ? 'Ajoute -Restart, ou tape Restart-Computer : le nom change au redémarrage.' : 'Le nom change au redémarrage : « Redémarrer maintenant ».');
    return true;
  }
  if (e.type === 'pc-restart' && e.name === v.newName) { S.coach(`Le PC s’appelle maintenant ${v.newName} ✓`); return true; }
  return false;
}
const docObj = { text: 'Dans NinjaOne › Documentation, lis la « Règle de nommage des PC ».', solution: 'Menu « Documentation » › Règle de nommage des PC.', hints: ['Le menu de gauche de NinjaOne : « Documentation ».', 'Touche « Règle de nommage des PC ».'], done: (e) => e.type === 'nj-doc' && e.id === 'dn' };
const fixedAll = (pc) => pc.devices.every((d) => d.ok);
function dmCoach(e, v, st, S) {
  if (winCoach(e, v, st, S, 'devmgmt', PATH_DM, 'Le Gestionnaire de périphériques est dans le menu du CLIC DROIT sur ⊞ Démarrer (appui long sur téléphone).')) return true;
  if (e.type === 'app-open' && e.id === 'devmgmt') { S.coach('Les ⚠️ sont dans « Autres périphériques ». Touche deux fois un ⚠️ pour ouvrir ses propriétés.'); return true; }
  if (e.type === 'dm-props' && !e.ok) { S.coach('« Mettre à jour le pilote ». Mais d’abord, regarde l’onglet « Détails » : l’ID du matériel dit qui l’a fabriqué (VEN_8086 = Intel, VEN_10EC = Realtek).'); return true; }
  if (e.type === 'dm-update' && !e.ok && e.how === 'auto') { S.coach('Sans carte réseau, pas d’Internet : Windows ne peut pas chercher en ligne. Prends « Parcourir mon poste de travail » : la clé USB du fabricant (D:\\Pilotes).'); return true; }
  if (e.type === 'dm-update' && !e.ok && e.how === 'browse') { S.coach(`« ${e.folder} » ne contient pas le bon pilote. Compare le fabricant de l’ID (VEN_…) et le nom des dossiers.`); return true; }
  if (e.type === 'dm-update' && e.ok) { S.coach(fixedAll(S.st.pt.pc) ? 'Plus aucun ⚠️ : tout le matériel a son pilote ✓' : `« ${e.dev} » fonctionne ✓ Il reste un ⚠️.`); return true; }
  return false;
}
function wuCoach(e, v, st, S) {
  if (e.type === 'set-page' && e.page === 'wu' && !wayOk(e.via, v.route) && e.via) { S.coach(v.route === 'clic' ? 'Ça marche aussi ! Aujourd’hui on clique : ⊞ Démarrer › Paramètres › Windows Update.' : 'Ça marche aussi ! Aujourd’hui le raccourci : ⊞ Windows + R › ms-settings:windowsupdate.'); return true; }
  if (e.type === 'set-page' && e.page === 'wu') { S.coach('« Rechercher des mises à jour ».'); return true; }
  if (e.type === 'wu-check' && e.found) { S.coach(`${e.found} mise(s) à jour trouvée(s) : « Tout télécharger et installer ».`); return true; }
  if (e.type === 'wu-install') { S.coach('Installé. Il faut redémarrer pour terminer : « Redémarrer maintenant ».'); return true; }
  if (e.type === 'pc-restart' && e.why === 'wu') { S.coach('Redémarré. Mais ce n’est peut-être pas fini : on recherche ENCORE, jusqu’à « Vous êtes à jour ».'); return true; }
  if (e.type === 'wu-check' && e.uptodate) { S.coach('« Vous êtes à jour » ✓ Là seulement, on peut livrer le PC.'); return true; }
  return false;
}
const wuDone = { text: 'Recherche et installe jusqu’à « Vous êtes à jour » (redémarre entre deux tours).', solution: 'Rechercher › Tout installer › Redémarrer maintenant › Rechercher encore… jusqu’à « Vous êtes à jour ».', hints: ['Après chaque redémarrage, on recherche de nouveau.', 'Le deuxième tour apporte souvent des pilotes.'], done: (e) => e.type === 'wu-check' && e.uptodate };

// ========== 1. Le premier démarrage ==========
const premier = mission({
  id: 'poste-z1-oobe', island: 'poste', zone: 1, n: 1, minutes: 12,
  title: 'Le premier démarrage',
  words: ['oobe', 'comptelocal'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, `Nouveau PC ${v.model}`, 'Le PC sort du carton. Fais le premier démarrage : pas de compte personnel ni de compte de l’utilisateur, juste notre compte local « technicien » avec un mot de passe. Et on ne partage rien avec Microsoft.', 'Passer le premier démarrage avec un compte local technicien, tout décoché.', 'Le PC démarre sur un bureau propre.'),
  intro: () => '🧭 Au premier démarrage (OOBE), Windows pose ses questions : pays, clavier, réseau, nom, compte. Un PC d’ENTREPRISE se configure « pour le travail », et le technicien crée un compte LOCAL temporaire (Options de connexion › Joindre un domaine à la place). Confidentialité : tout décoché.',
  schema: (v, st) => flow([['🌍', 'Pays, clavier', ''], ['🏢', 'Pour le travail', ''], ['👤', 'Compte local', st.done ? '✓' : ''], ['🖥️', 'Le bureau', st.ok ? '✓' : '']], st.ok ? 3 : st.done ? 2 : 0),
  kid: () => 'Au premier démarrage, Windows pose des questions et propose un compte Microsoft personnel. Sur un PC d’entreprise, on refuse : le PC serait lié à une personne. On crée un compte local de technicien, qui sert le temps de la préparation.',
  compare: () => [
    ['🔑', 'Le compte local technicien', 'Existe seulement sur ce PC. Sert à la préparation et au secours.'],
    ['🚫', 'Un compte personnel', 'Le PC serait lié à ce compte, et la clé de chiffrement pourrait partir chez la personne.'],
    ['🔒', 'Confidentialité décochée', 'On limite les données envoyées à Microsoft.'],
  ],
  paths: () => [{ goal: 'Vérifier le nom après le démarrage', clic: ['⊞ Démarrer', 'Paramètres', 'Système', 'Informations'], raccourci: ['⊞ Windows + R', 'cmd', 'hostname'] }],
  notes: () => ['« Configurer pour un usage personnel » : jamais sur un PC d’entreprise.', 'Les noms « Administrateur », « admin », « user » sont réservés.', 'Le nom du PC peut se donner plus tard (zone suivante).'],
  start: () => 'Allumer le PC →',
  where: W_NEW,
  state: () => ({}),
  sim(v, S) {
    const box = h('div');
    const pc = newPC(v, { users: [] });
    box.append(oobe({ S, pc, onDone: () => box.replaceChildren(newDesk(v, S, { pc }).el) }).el);
    return wrap(box, ex(S, [{ id: 'ask', kind: 'ask', title: '🖥️ Le nom d’usine', questions: [{ q: 'Le nom donné par l’usine à ce PC :', a: [v.factory], ph: 'DESKTOP-…', why: 'Paramètres › Système › Informations, ou la commande hostname.' }] }]));
  },
  react(e, v, st, S) {
    if (e.type === 'oobe-step' && e.step === 'perso') return;
    if (e.type === 'oobe-step' && e.step === 'name') S.coach('Le nom se donnera plus tard, avec la règle de l’entreprise : « Ignorer pour l’instant ».');
    if (e.type === 'oobe-step' && e.step === 'privacy') S.coach('Un PC d’entreprise ne partage rien : décoche TOUT, puis « Accepter ».');
    if (e.type === 'oobe-done') { st.done = true; S.coach(e.privacy.length ? `Tu as laissé ${e.privacy.length} option(s) cochée(s). Sur un vrai PC, on recommencerait : tout se décoche.` : `Bienvenue sur le bureau ! Maintenant, retrouve le nom d’usine : ${v.route === 'clic' ? 'Paramètres › Système › Informations' : 'cmd › hostname'}.`); }
    if (e.type === 'cmd' && /^hostname/.test(e.line)) st.ok = true;
    if (e.type === 'set-page' && e.page === 'about') st.ok = true;
  },
  objectives: [
    { text: 'Configure le PC « pour le travail », avec un compte local « technicien » et un mot de passe.', solution: 'France › Français › Suivant › Ignorer › Configurer pour le travail › Options de connexion › Joindre un domaine à la place › technicien › mot de passe.', hints: ['« Configurer pour le travail ou l’école », puis « Options de connexion ».', '« Joindre un domaine à la place » crée un compte local.'], done: (e) => e.type === 'oobe-step' && e.step === 'privacy' },
    { text: 'Décoche toutes les options de confidentialité, puis accepte.', solution: 'Décoche les 6 cases › Accepter.', hints: ['Six cases cochées par défaut.', 'Toutes décochées.'], done: (e) => e.type === 'oobe-done' && e.local && !e.privacy.length },
    { text: (v) => (v.route === 'clic' ? 'Retrouve le nom d’usine : Paramètres › Système › Informations.' : 'Retrouve le nom d’usine avec la commande hostname.'), solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Paramètres › Système › Informations.' : '⊞ Windows + R › cmd › hostname.'), hints: [(v) => (v.route === 'clic' ? 'Paramètres est dans le menu Démarrer.' : '⊞ Windows + R › cmd.')], done: (e, v) => (v.route === 'clic' ? e.type === 'set-page' && e.page === 'about' && wayOk(e.via, 'clic') : e.type === 'cmd' && /^hostname/.test(e.line)) },
    exObj('ask', 'Note le nom d’usine.', (v) => v.factory),
  ],
  lesson: () => ['PC d’entreprise : « pour le travail », compte local technicien.', 'Confidentialité : tout décoché.', 'Le nom d’usine DESKTOP-… se change ensuite.'],
  flemme: () => 'Pour le travail › Options de connexion › compte local.',
});

// ========== 2. Le bon nom ==========
const nom = mission({
  id: 'poste-z1-nom', island: 'poste', zone: 1, n: 2, minutes: 12,
  title: 'Le bon nom',
  words: ['hostname'],
  variant: () => { const v = ptVariant(); return nameSet(v, v.u.code); },
  ticket: (v) => tk(v, `PC de ${v.u.full} (${v.u.service})`, `Le nouveau PC de ${v.u.full}, au service ${v.u.service}, s’appelle encore ${v.factory}. Donne-lui son vrai nom en suivant notre règle (Documentation NinjaOne) : regarde quels numéros sont déjà pris.`, 'Lire la règle, trouver le premier numéro libre, renommer et redémarrer.', 'Le PC porte un nom propre, unique et lisible.'),
  intro: () => '🧭 Le NOM d’un PC doit être unique et parlant. Chaque entreprise a sa RÈGLE (ici : PC-SERVICE-NN). On la lit dans la Documentation, on regarde les numéros déjà pris dans « Appareils », on prend le premier LIBRE. Le nouveau nom ne compte qu’après un REDÉMARRAGE.',
  schema: (v, st) => flow([['📄', 'La règle', st.doc ? '✓' : ''], ['🔢', 'Numéro libre', st.list ? '✓' : ''], ['✏️', 'Renommer', ''], ['🔁', 'Redémarrer', st.ok ? v.newName : '']], st.ok ? 3 : st.list ? 2 : st.doc ? 1 : 0),
  kid: () => 'Le nom du PC suit une règle : PC, service, numéro. On prend le premier numéro libre, après avoir regardé la liste dans NinjaOne. Deux PC du même nom créent des conflits dans l’annuaire. Le nouveau nom s’applique après un redémarrage.',
  compare: () => [
    ['🏷️', 'PC-COMPTA-07', 'PC + service + numéro à deux chiffres.'],
    ['🔍', 'Chercher un numéro libre', 'Liste « Appareils » de NinjaOne, filtrée sur le service.'],
    ['🔁', 'Redémarrer', 'Avant, l’ancien nom reste actif.'],
  ],
  paths: () => [PATH_NJ, PATH_ABOUT],
  notes: () => ['15 caractères au maximum, sans espace ni accent.', 'Deux PC avec le même nom = des problèmes sur le réseau.'],
  start: () => 'Aller à l’établi →',
  where: W_NEW,
  state: () => ({}),
  sim(v, S) { return newDesk(v, S, { model: nameModel(v) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Ouvre le menu « Documentation ».')) return;
    if (renameCoach(e, v, st, S)) { if (e.type === 'pc-restart' && e.name === v.newName) st.ok = true; return; }
    if (e.type === 'nj-doc' && e.id === 'dn') { st.doc = true; S.coach(`La règle : PC-${v.code}-NN. Va dans « Appareils » voir les numéros déjà pris (recherche « PC-${v.code} »).`); }
    if ((e.type === 'nj-page' && e.page === 'devices') || (e.type === 'nj-search' && /pc-/i.test(e.q))) { if (st.doc) { st.list = true; S.coach(`Les PC du service ${v.code} : quel est le premier numéro LIBRE ?`); } }
  },
  objectives: [openNj('Sur le PC neuf : '), docObj, { text: 'Regarde les PC du service déjà nommés (Appareils).', solution: (v) => `Menu « Appareils » (ou recherche PC-${v.code}) : ${v.taken.map((n) => String(n).padStart(2, '0')).join(', ')} sont pris.`, hints: ['Le menu « Appareils ».', (v) => `Cherche « PC-${v.code} ».`], done: (e) => (e.type === 'nj-page' && e.page === 'devices') || (e.type === 'nj-search' && /pc-/i.test(e.q)) }, renameObj],
  lesson: () => ['Règle de nommage : PC-SERVICE-NN.', 'Premier numéro libre, vérifié dans « Appareils ».', 'Le nom change au redémarrage.'],
  flemme: () => 'Rename-Computer -NewName PC-SVC-NN -Restart.',
});

// ========== 3. Les pilotes manquants ==========
const pilotes = mission({
  id: 'poste-z1-pilotes', island: 'poste', zone: 1, n: 3, minutes: 13,
  title: 'Les pilotes manquants',
  words: ['pilote', 'devmgmt', 'idmateriel'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Pas de réseau sur le PC neuf', 'Le câble est branché mais le PC n’a pas de réseau, et pas de son non plus. La clé USB du fabricant est branchée (D:\\Pilotes).', 'Installer les deux pilotes manquants depuis la clé USB.', 'Plus aucun ⚠️ : réseau et son fonctionnent.'),
  intro: () => '🧭 Un PILOTE apprend à Windows à parler à un composant. S’il manque, le Gestionnaire de périphériques montre un ⚠️. Sans pilote RÉSEAU, pas d’Internet : Windows ne peut pas chercher tout seul. On prend la clé USB du fabricant, et l’ID DU MATÉRIEL dit quel dossier choisir.',
  schema: (v, st) => flow([['⚠️', 'Périphérique inconnu', ''], ['🔎', 'ID du matériel', 'VEN_…'], ['💾', 'Clé USB', st.net ? 'réseau ✓' : ''], ['✅', 'Plus de ⚠️', st.ok ? '✓' : '']], st.ok ? 3 : st.net ? 2 : 0, st.ok ? -1 : 0),
  kid: () => 'Un pilote permet à Windows d’utiliser un composant : carte réseau, son, écran. S’il manque, le Gestionnaire de périphériques affiche un ⚠️. L’identifiant du matériel dit de quel composant il s’agit. On commence par la carte réseau : sans elle, pas d’Internet pour chercher les autres.',
  compare: () => [
    ['🔌', 'Pilote', 'Fourni par Windows Update ou par le site du fabricant du PC.'],
    ['🔢', 'ID du matériel', 'Propriétés › Détails. VEN_ = le fabricant : 8086 = Intel, 10EC = Realtek.'],
    ['💾', 'La clé USB du fabricant', 'Les pilotes copiés d’avance, quand le PC n’a pas encore de réseau.'],
  ],
  paths: () => [PATH_DM],
  notes: () => ['Onglet « Détails » › ID du matériel.', 'Une fois le réseau revenu, Windows peut chercher les autres pilotes tout seul (« Rechercher automatiquement »).'],
  start: () => 'Aller à l’établi →',
  where: W_NEW,
  state: () => ({}),
  sim(v, S) { return newDesk(v, S, { apps: ['settings', 'devmgmt'], pco: { internet: false, devices: [structuredClone(DRV.net), { ...structuredClone(DRV.audio), onFix: undefined }] } }).el; },
  react(e, v, st, S) {
    if (dmCoach(e, v, st, S)) { if (e.type === 'dm-update' && e.ok && /Ethernet/.test(e.dev)) { st.net = true; S.st.pt.pc.internet = true; S.coach('Réseau ✓ Le PC a Internet : pour le son, « Rechercher automatiquement » marche maintenant.'); } if (fixedAll(S.st.pt.pc)) st.ok = true; }
  },
  objectives: [openApp('devmgmt', 'le Gestionnaire de périphériques', PATH_DM), { text: 'Installe le pilote réseau depuis la clé USB (le bon dossier).', solution: 'Contrôleur Ethernet › Mettre à jour le pilote › Parcourir › D:\\Pilotes\\Intel-Reseau-I219.', hints: ['VEN_8086 = Intel. Le dossier Intel pour le réseau.', 'D:\\Pilotes\\Intel-Reseau-I219.'], done: (e) => e.type === 'dm-update' && e.ok && /Ethernet/.test(e.dev) }, { text: 'Installe le pilote du son.', solution: 'Périphérique audio › Mettre à jour le pilote › Rechercher automatiquement (ou D:\\Pilotes\\Realtek-Audio).', hints: ['VEN_10EC = Realtek.', 'Le réseau marche : la recherche automatique aussi.'], done: (e) => e.type === 'dm-update' && e.ok && /Realtek/.test(e.dev) }],
  lesson: () => ['⚠️ = pilote manquant.', 'ID du matériel : VEN_8086 Intel, VEN_10EC Realtek.', 'Le pilote réseau d’abord (clé USB), ensuite Windows trouve le reste.'],
  flemme: () => 'Réseau d’abord, depuis la clé.',
});

// ========== 4. Les mises à jour d'abord ==========
const maj = mission({
  id: 'poste-z1-maj', island: 'poste', zone: 1, n: 4, minutes: 11,
  title: 'Les mises à jour d’abord',
  words: ['windowsupdate', 'correctif'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Mettre à jour le PC neuf', 'Le PC a passé des mois dans un carton : il lui manque plein de mises à jour. Rien ne sort de l’établi tant qu’il n’est pas « à jour ».', 'Windows Update jusqu’à « Vous êtes à jour ».', 'Le PC est à jour et prêt.'),
  intro: () => '🧭 Un PC neuf a des mois de retard. Windows Update : Rechercher › Installer › Redémarrer… et on RECOMMENCE : certaines mises à jour n’apparaissent qu’après les premières. On s’arrête à « Vous êtes à jour ».',
  schema: (v, st) => flow([['🔎', 'Rechercher', ''], ['⬇️', 'Installer', ''], ['🔁', 'Redémarrer', ''], ['✅', 'À jour', st.ok ? '✓' : '']], st.ok ? 3 : 1),
  kid: () => 'Un PC neuf a souvent des mois de retard sur les mises à jour. Certaines n’apparaissent qu’après l’installation des précédentes. On recherche donc, on installe, on redémarre, et on recommence jusqu’à « Vous êtes à jour ».',
  compare: () => [
    ['🔄', 'Une mise à jour', 'Paramètres › Windows Update.'],
    ['🔁', 'Le redémarrage', 'Nécessaire pour finir l’installation et voir les suivantes.'],
    ['✅', '« Vous êtes à jour »', 'Le seul état où l’on peut livrer le PC.'],
  ],
  paths: () => [PATH_WU],
  notes: () => ['Le deuxième tour apporte souvent des pilotes.', 'On ne livre jamais un PC qui n’est pas à jour.'],
  start: () => 'Aller à l’établi →',
  where: W_NEW,
  state: () => ({}),
  sim(v, S) { return newDesk(v, S, { pco: { wu: { rounds: WU_NEW(), pending: [], state: 'idle', history: [] } } }).el; },
  react(e, v, st, S) { if (wuCoach(e, v, st, S)) { if (e.type === 'wu-check' && e.uptodate) st.ok = true; } },
  objectives: [setObj('wu', 'Windows Update', PATH_WU), { text: 'Installe le premier lot de mises à jour et redémarre.', solution: 'Rechercher › Tout télécharger et installer › Redémarrer maintenant.', hints: ['« Rechercher des mises à jour ».', 'Puis « Redémarrer maintenant ».'], done: (e) => e.type === 'pc-restart' && e.why === 'wu' }, wuDone],
  lesson: () => ['Rechercher › installer › redémarrer, et recommencer.', 'Jusqu’à « Vous êtes à jour ».', 'Raccourci : ms-settings:windowsupdate.'],
  flemme: () => 'Rechercher jusqu’à « à jour ».',
});

// ========== 5. Le compte administrateur ==========
const admin = mission({
  id: 'poste-z1-admin', island: 'poste', zone: 1, n: 5, minutes: 11,
  title: 'Qui a les clés du PC ?',
  words: ['adminlocal', 'moindreprivilege'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, `Compte de ${v.u.full} administrateur`, `En préparant le PC, le compte local « ${v.u.login} » a été créé ADMINISTRATEUR par erreur. Repasse-le en utilisateur standard. Notre compte « technicien » reste administrateur.`, 'Repasser le compte de l’utilisateur en standard, garder technicien administrateur.', 'Seul le technicien a les clés du PC.'),
  intro: () => '🧭 Un ADMINISTRATEUR peut tout installer, tout casser, tout désactiver (même l’antivirus). L’utilisateur travaille en STANDARD : c’est le moindre privilège. Seul le compte du technicien (ou NinjaOne) a les droits d’administration.',
  schema: (v, st) => flow([['👑', 'technicien', 'administrateur'], ['👤', v.u.login, st.ok ? 'standard ✓' : 'administrateur ⚠️']], 1, st.ok ? -1 : 1),
  kid: () => 'L’utilisateur d’un PC n’a pas besoin d’être administrateur. S’il l’est, un virus lancé par erreur a tous les droits. On le laisse utilisateur standard, et le technicien utilise un compte séparé pour installer.',
  compare: () => [
    ['👑', 'Administrateur', 'Installe des logiciels et change le système.'],
    ['👤', 'Utilisateur standard', 'Travaille normalement. Windows demande un compte administrateur pour le reste.'],
    ['🔧', 'Le technicien', 'Il utilise son compte d’administration quand Windows le demande.'],
  ],
  paths: () => [PATH_USERS],
  notes: () => ['« net localgroup administrateurs » liste les administrateurs.', 'On ne retire JAMAIS le dernier administrateur du PC.'],
  start: () => 'Aller à l’établi →',
  where: W_NEW,
  state: () => ({}),
  sim(v, S) { return newDesk(v, S, { pco: { host: `PC-${v.u.code}-0${(v.users.length % 8) + 1}`, users: [{ name: 'technicien', full: 'technicien (compte local)', admin: true }, { name: v.u.login, full: `${v.u.full} (${v.u.login})`, admin: true }] } }).el; },
  react(e, v, st, S) {
    if (e.type === 'acct-type' && e.user === 'technicien' && !e.admin) S.coach('Non ! Le compte technicien doit RESTER administrateur : remets-le, sinon plus personne ne pourra gérer ce PC.');
    if (e.type === 'acct-type' && e.user === v.u.login && !e.admin) { st.ok = true; S.coach(`${v.u.login} est maintenant utilisateur standard ✓`); }
    if (e.type === 'lg' && e.action === 'list') S.coach(`Dans la liste : technicien et ${v.u.login}. Retire ${v.u.login} : net localgroup administrateurs ${v.u.login} /delete`);
    if (v.route === 'clic' && e.type === 'set-page' && e.page === 'other') S.coach(`Touche « ${v.u.full} », puis « Modifier le type de compte ».`);
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre Paramètres › Comptes › Autres utilisateurs.' : 'Liste les administrateurs : net localgroup administrateurs.'), solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Paramètres › Comptes › Autres utilisateurs.' : '⊞ Windows + R › cmd › net localgroup administrateurs'), hints: [(v) => (v.route === 'clic' ? 'Paramètres › Comptes.' : '⊞ Windows + R › cmd.')], done: (e, v) => (v.route === 'clic' ? e.type === 'set-page' && e.page === 'other' && wayOk(e.via, 'clic') : e.type === 'lg' && e.action === 'list') },
    { text: (v) => `Passe ${v.u.login} en utilisateur standard.`, solution: (v) => (v.route === 'clic' ? `${v.u.full} › Modifier le type de compte › Utilisateur standard › OK.` : `net localgroup administrateurs ${v.u.login} /delete`), hints: ['Le type de compte : Administrateur ou Utilisateur standard.', (v) => (v.route === 'clic' ? 'Modifier le type de compte.' : `net localgroup administrateurs ${v.u.login} /delete`)], done: (e, v) => e.type === 'acct-type' && e.user === v.u.login && !e.admin },
  ],
  lesson: () => ['L’utilisateur travaille en standard.', 'Le technicien garde un compte administrateur.', 'net localgroup administrateurs [nom /delete].'],
  flemme: () => 'net localgroup administrateurs prenom.nom /delete.',
});

// ========== 6. Boss : le PC de la nouvelle comptable ==========
const boss = mission({
  id: 'poste-z1-boss', island: 'poste', zone: 1, n: 6, minutes: 20, boss: true,
  title: 'Le nouveau PC de la compta',
  words: ['oobe', 'pilote', 'windowsupdate', 'hostname'],
  variant: () => { const v = ptVariant(); v.u.code = 'COMPTA'; v.u.service = 'Comptabilité'; return nameSet(v, 'COMPTA'); },
  ticket: (v) => tk(v, `Arrivée de ${v.u.full} lundi`, `${v.u.full} arrive lundi en comptabilité. Son PC est déballé et démarré. Il faut : le bon nom (règle et numéros pris dans NinjaOne), plus aucun ⚠️ dans les pilotes, et Windows à jour.`, 'Nom, pilotes, mises à jour.', `Le PC de ${v.u.first} est prêt pour lundi.`),
  intro: () => '👑 La checklist « Préparer un PC neuf » est dans la Documentation. Trois choses à finir, dans l’ordre que tu veux.',
  schema: (v, st) => flow([['✏️', 'Nom', st.name ? '✓' : ''], ['🔌', 'Pilotes', st.drv ? '✓' : ''], ['🔄', 'Mises à jour', st.wu ? '✓' : '']], st.wu ? 2 : st.drv ? 1 : 0),
  kid: () => 'Préparer un PC, c’est trois vérifications avant de le donner : le nom suit la règle, aucun composant n’a de ⚠️, Windows est à jour. Un oubli se paie plus tard, quand la personne travaille déjà dessus.',
  compare: () => [
    ['🏷️', 'Le nom', 'PC-SERVICE-NUMÉRO, puis redémarrer.'],
    ['🔌', 'Les pilotes', 'Plus aucun ⚠️ dans devmgmt.msc.'],
    ['🔄', 'Les mises à jour', 'Jusqu’à « Vous êtes à jour ».'],
  ],
  paths: () => [PATH_ABOUT, PATH_DM, PATH_WU],
  notes: () => ['La règle de nommage : Documentation NinjaOne.', 'Pilotes : la clé USB D:\\Pilotes.'],
  start: () => 'Aller à l’établi →',
  where: W_NEW,
  state: () => ({}),
  sim(v, S) { return newDesk(v, S, { model: nameModel(v), apps: ['settings', 'devmgmt'], pco: { devices: [structuredClone(DRV.sm), structuredClone(DRV.audio), { cat: 'Cartes réseau', name: 'Intel(R) Ethernet Connection (22) I219-LM', ok: true, maker: 'Intel' }], wu: { rounds: WU_NEW(), pending: [], state: 'idle', history: [] } } }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'La règle de nommage est dans « Documentation ». Les numéros pris : « Appareils ».')) return;
    if (renameCoach(e, v, st, S)) { if (e.type === 'pc-restart' && e.name === v.newName) st.name = true; return; }
    if (dmCoach(e, v, st, S)) { if (fixedAll(S.st.pt.pc)) st.drv = true; return; }
    if (wuCoach(e, v, st, S)) { if (e.type === 'wu-check' && e.uptodate) st.wu = true; }
  },
  objectives: [
    { ...renameObj, text: (v) => `Donne au PC son nom (règle de la Documentation, premier numéro libre de COMPTA), puis redémarre.` },
    { text: 'Plus aucun ⚠️ dans le Gestionnaire de périphériques.', solution: 'Contrôleur de bus SM › D:\\Pilotes\\Intel-Chipset ; Périphérique audio › D:\\Pilotes\\Realtek-Audio (ou automatique).', hints: ['Deux ⚠️ dans « Autres périphériques ».', 'VEN_8086 = Intel (chipset), VEN_10EC = Realtek (audio).'], done: (e) => e.type === 'dm-update' && e.ok && e.all },
    wuDone,
  ],
  lesson: () => ['Nom : règle + premier numéro libre.', 'Pilotes : aucun ⚠️.', 'Windows Update jusqu’à « à jour ».'],
  flemme: () => 'Nom, pilotes, Windows Update.',
});

export const POSTE_Z1 = [premier, nom, pilotes, maj, admin, boss];
