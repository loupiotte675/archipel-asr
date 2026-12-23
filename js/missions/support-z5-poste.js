// Île Support · Zone 5 · Dépanner sur le poste Windows : programme figé, PC lent, service arrêté,
// Observateur d'événements, disque presque plein, et le boss « le PC du comptable rame ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { taskManagerApp, servicesApp, storageApp, cleanmgrApp } from '../sim/wintools.js';
import { eventViewerApp } from '../sim/winadmin.js';
import { exObj } from './telephonie-common.js';
import { h } from '../ui.js';
import { svVariant, njDesk, flow, de2 } from './support-common.js';

const PATH_TM = { goal: 'Ouvrir le Gestionnaire des tâches', clic: ['clic droit (appui long) sur la barre des tâches', 'Gestionnaire des tâches'], raccourci: ['Ctrl + Maj + Échap'] };
const PATH_SVC = { goal: 'Ouvrir la console « Services »', clic: ['⊞ Démarrer', 'Outils d’administration Windows', 'Services'], raccourci: ['⊞ Windows + R', 'taper services.msc', 'OK'] };
const PATH_EV = { goal: 'Ouvrir l’Observateur d’événements', clic: ['⊞ Démarrer', 'Outils d’administration Windows', 'Observateur d’événements'], raccourci: ['⊞ Windows + R', 'taper eventvwr', 'OK'] };
const PATH_ST = { goal: 'Libérer de la place sur le disque', clic: ['⊞ Démarrer', 'Paramètres', 'Système', 'Stockage', 'Fichiers temporaires'], raccourci: ['⊞ Windows + R', 'taper cleanmgr', 'OK'] };
const CLICK = ['menu', 'search', 'cp', 'desktop', 'winx'];
const KEYS = ['run', 'key'];
const wayOk = (via, r) => (r === 'clic' ? CLICK.includes(via) : KEYS.includes(via));
const arrow = (a) => a.join(' › ');
function openW(apps, name, path) {
  const ids = [].concat(apps);
  return {
    text: (v) => (v.route === 'clic' ? `Ouvre ${name} en cliquant (${arrow(path.clic)}).` : `Ouvre ${name} avec le raccourci (${arrow(path.raccourci)}).`),
    solution: (v) => `${arrow(path[v.route])}.`,
    hints: [(v) => (v.route === 'clic' ? 'Tout part de la barre des tâches, en bas de l’écran (ou du bouton ⊞ Démarrer).' : 'Le petit clavier sous le bureau a les touches qu’il faut.'), (v) => `Le chemin : ${arrow(path[v.route])}.`],
    done: (e, v) => e.type === 'app-open' && ids.includes(e.id) && wayOk(e.via, v.route),
  };
}
// Conseils communs : le bon chemin pour ouvrir l'outil du jour.
function winCoach(e, v, st, S, id, path) {
  const ids = [].concat(id);
  (st.opened ||= {});
  if (st.opened[ids[0]]) return false;
  if (e.type === 'app-open' && ids.includes(e.id)) {
    if (wayOk(e.via, v.route)) { st.opened[ids[0]] = true; return false; }
    if (e.via === 'taskbar') return false;
    S.coach(v.route === 'clic' ? `Ça marche aussi ! Mais aujourd’hui, on s’entraîne en cliquant : ferme (✕) et passe par ${arrow(path.clic)}.` : `Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ferme (✕), puis ${arrow(path.raccourci)}.`);
    return true;
  }
  if (e.type === 'sh-start' && v.route === 'clic' && path === PATH_TM) { S.coach('Le Gestionnaire des tâches ne se trouve pas ici : fais un clic droit (appui long sur téléphone) sur la barre des tâches, dans une zone vide.'); return true; }
  if (e.type === 'sh-start' && v.route === 'clic') { S.coach(`Ouvre le dossier « ${path.clic[1]} ».`); return true; }
  if (e.type === 'sh-run-open' && v.route === 'clic') { S.coach(`Exécuter, c’est le raccourci. Aujourd’hui on clique : ${arrow(path.clic)}.`); return true; }
  if (e.type === 'sh-run' && !e.ok) { S.coach(`Windows ne connaît pas « ${e.text} ». Vérifie l’orthographe.`); return true; }
  return false;
}
// Le PC de l'utilisateur, avec ses outils de dépannage (toutes les fenêtres fermées au départ).
function userPC(v, S, o) {
  const apps = [];
  const run = {};
  if (o.procs) { apps.push(taskManagerApp({ S, procs: o.procs, startup: o.startup || [] })); run.taskmgr = 'taskmgr'; }
  if (o.services) { apps.push(servicesApp({ S, services: o.services })); run['services.msc'] = 'services'; }
  if (o.disk) { apps.push(storageApp({ S, disk: o.disk }), cleanmgrApp({ S, disk: o.disk })); run.cleanmgr = 'cleanmgr'; run['ms-settings:storagesense'] = 'settings'; }
  let d = null;
  if (o.logs) { apps.push(eventViewerApp({ S, logs: o.logs, host: { openDialog: (x) => d.desk.openDialog(x) } })); run.eventvwr = 'eventvwr'; run['eventvwr.msc'] = 'eventvwr'; }
  d = njDesk({ S, v, model: null, apps, run, favorites: [{ label: 'Intranet', url: 'intranet.entreprise.local' }] });
  return d.el;
}
const baseProcs = () => [{ name: 'Explorateur Windows', cpu: 1, mem: 85 }, { name: 'Microsoft Outlook', cpu: 2, mem: 310 }, { name: 'Microsoft Teams', cpu: 3, mem: 420 }, { name: 'Antivirus (protection en temps réel)', cpu: 1, mem: 140 }];
const where = (v) => `Sur le PC ${de2(v.u.first)} (${v.u.host})`;

// ========== 1. Le programme figé ==========
const fige = mission({
  id: 'support-z5-fige', island: 'support', zone: 5, n: 1, minutes: 10,
  title: 'Le programme figé',
  words: ['taskmgr'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Poste › Logiciel', subject: 'Excel ne répond plus', message: 'Excel est tout blanc, la souris tourne, je ne peux même plus le fermer avec la croix !', short: 'Fermer Excel figé avec le Gestionnaire des tâches.', solved: 'Excel est fermé, on peut le relancer.' }),
  intro: () => '🧭 Quand un programme « ne répond pas », la croix ne marche plus. Le Gestionnaire des tâches peut le forcer à se fermer : « Fin de tâche ». Attention : ce qui n’était pas enregistré est perdu.',
  schema: (v, st) => flow([['🥶', 'Excel', 'ne répond pas'], ['📊', 'Gestionnaire', 'des tâches'], ['✅', 'Fin de tâche', st.ok ? 'fermé' : '']], st.ok ? 2 : st.opened?.taskmgr ? 1 : 0, st.ok ? -1 : 0),
  kid: () => 'Un programme figé affiche « Ne répond pas » et n’accepte plus aucun clic. Le Gestionnaire des tâches (Ctrl + Maj + Échap) permet de l’arrêter de force. Ce qui n’était pas enregistré est en général perdu : on prévient la personne avant.',
  compare: () => [
    ['⛔', 'Fin de tâche', 'Bouton du Gestionnaire des tâches : arrête le programme immédiatement.'],
    ['📝', 'Le travail non enregistré', 'Perdu, sauf si le logiciel a fait une copie automatique (Excel et Word en font souvent).'],
  ],
  paths: () => [PATH_TM],
  notes: () => ['« Ne répond pas » s’affiche dans la colonne Statut.', 'On ne ferme jamais « Explorateur Windows » ou l’antivirus au hasard.'],
  start: () => 'Aller au bureau →',
  where,
  state: () => ({}),
  sim(v, S) { return userPC(v, S, { procs: [{ name: 'Microsoft Excel', cpu: 24, mem: 860, hung: true }, ...baseProcs()] }); },
  react(e, v, st, S) {
    if (winCoach(e, v, st, S, 'taskmgr', PATH_TM)) return;
    if (e.type === 'app-open' && e.id === 'taskmgr') S.coach('Cherche la ligne marquée « Ne répond pas », touche-la, puis « Fin de tâche ».');
    if (e.type === 'tm-kill') { if (e.hung) { st.ok = true; S.coach('Excel est fermé. On peut le relancer : il proposera souvent de récupérer le fichier.'); } else S.coach(`Oups, tu as fermé « ${e.name} » : ce n’était pas lui le problème. On ferme seulement le programme qui « ne répond pas ».`); }
  },
  objectives: [openW('taskmgr', 'le Gestionnaire des tâches', PATH_TM), { text: 'Ferme le programme qui ne répond pas (Fin de tâche).', solution: 'Ligne « Microsoft Excel — Ne répond pas » › Fin de tâche.', hints: ['La colonne « Statut » dit « Ne répond pas ».', 'Touche la ligne, puis « Fin de tâche ».'], done: (e) => e.type === 'tm-kill' && e.hung }],
  quizzes: [{ after: 1, q: () => 'Le tableau Excel n’était pas enregistré. Que se passe-t-il ?', options: () => [{ t: 'Le travail non enregistré peut être perdu (Excel propose parfois de le récupérer)', ok: true, f: 'Oui : on prévient toujours la personne avant.' }, { t: 'Rien, tout est sauvé', f: 'Non : « Fin de tâche » arrête net, sans enregistrer.' }] }],
  lesson: () => ['Programme figé : Gestionnaire des tâches › Fin de tâche.', 'Ctrl + Maj + Échap, ou clic droit sur la barre des tâches.', 'Le travail non enregistré peut être perdu : on prévient.'],
  flemme: () => 'Ctrl + Maj + Échap › Excel › Fin de tâche.',
});

// ========== 2. Le PC lent ==========
const lent = mission({
  id: 'support-z5-lent', island: 'support', zone: 5, n: 2, minutes: 12,
  title: 'Le PC lent',
  words: ['taskmgr'],
  variant: () => ({ ...svVariant(), hog: ['SyncPhoto Cloud', 'MeteoPlus Widget', 'PDF Express Updater'][Math.floor(Math.random() * 3)] }),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Poste › Performance', subject: 'Mon PC rame', message: 'Mon PC est super lent depuis quelques jours, surtout le matin. Le ventilateur souffle fort.', short: 'Trouver le programme qui mange le processeur, l’empêcher de se lancer au démarrage.', solved: 'Le PC respire de nouveau.' }),
  intro: () => '🧭 Le Gestionnaire des tâches montre qui utilise le PROCESSEUR et la MÉMOIRE. On trie la colonne « Processeur », on trouve le gourmand. S’il se lance tout seul au démarrage, on le désactive (onglet « Démarrage »).',
  schema: (v, st) => flow([['🐢', 'PC lent', ''], ['📊', 'Trier « Processeur »', st.sort ? '✓' : ''], ['🍔', 'Le gourmand', st.found ? v.hog : '?'], ['🚫', 'Démarrage', st.ok ? 'désactivé' : '']], st.ok ? 3 : st.found ? 2 : st.sort ? 1 : 0),
  kid: () => 'Un PC lent manque souvent d’une ressource : processeur, mémoire ou disque. Le Gestionnaire des tâches montre quel programme en utilise trop. S’il se lance tout seul à chaque démarrage, on le désactive dans l’onglet Démarrage.',
  compare: () => [
    ['⚙️', 'Processeur (CPU)', 'Il fait les calculs. À 100 %, tout le reste attend.'],
    ['🧠', 'Mémoire (RAM)', 'Elle contient les programmes ouverts. Pleine, le PC utilise le disque, bien plus lent.'],
    ['▶️', 'Démarrage', 'Les programmes lancés à l’ouverture de session. On désactive ceux qui ne servent pas.'],
  ],
  paths: () => [PATH_TM],
  notes: () => ['Touche le titre de la colonne « Processeur » pour trier : le plus gourmand monte en haut.', 'Désactiver au démarrage ne désinstalle rien : le programme ne se lance juste plus tout seul.'],
  start: () => 'Aller au bureau →',
  where,
  state: () => ({}),
  sim(v, S) {
    const pc = userPC(v, S, { procs: [...baseProcs(), { name: v.hog, cpu: 71, mem: 640 }, { name: 'Microsoft Word', cpu: 1, mem: 180 }], startup: [{ name: 'Microsoft Teams', publisher: 'Microsoft', on: true, impact: 'Moyen' }, { name: v.hog, publisher: 'Éditeur inconnu', on: true, impact: 'Élevé' }, { name: 'Antivirus', publisher: 'Éditeur antivirus', on: true, impact: 'Faible' }] });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '🍔 Le gourmand', questions: [{ q: 'Le programme qui mange le processeur :', a: [v.hog], ph: 'son nom', why: 'Trie la colonne « Processeur » : il est en haut.' }] }]);
    return h('div', {}, pc, ex.el);
  },
  react(e, v, st, S) {
    if (winCoach(e, v, st, S, 'taskmgr', PATH_TM)) return;
    if (e.type === 'app-open' && e.id === 'taskmgr') S.coach('Touche le titre de la colonne « Processeur » pour trier.');
    if (e.type === 'tm-sort' && e.by === 'cpu') { st.sort = true; S.coach('Le plus gourmand est en haut. Note son nom.'); }
    if (e.type === 'ex-done' && e.id === 'ask') { st.found = true; S.coach('Il se lance tout seul chaque matin ? Onglet « Démarrage ».'); }
    if (e.type === 'tm-startup') { if (e.name === v.hog && !e.on) { st.ok = true; S.coach('Désactivé ✓ Au prochain démarrage, il ne se lancera plus tout seul.'); } else if (!e.on) S.coach(`« ${e.name} » est utile : réactive-le. On désactive seulement le gourmand.`); }
    if (e.type === 'tm-kill' && /Antivirus|Explorateur/.test(e.name)) S.coach(`On ne ferme jamais « ${e.name} » : il est indispensable.`);
  },
  objectives: [openW('taskmgr', 'le Gestionnaire des tâches', PATH_TM), { text: 'Trie la colonne « Processeur ».', solution: 'Touche le titre « Processeur ».', hints: ['Le titre de la colonne avec un « % ».', 'Le titre « Processeur ».'], done: (e) => e.type === 'tm-sort' && e.by === 'cpu' }, exObj('ask', 'Note le programme gourmand.', (v) => v.hog), { text: 'Empêche-le de se lancer au démarrage.', solution: (v) => `Onglet « Démarrage » › ${v.hog} › Désactiver.`, hints: ['L’onglet « Démarrage ».', 'Touche sa ligne, puis « Désactiver ».'], done: (e, v) => e.type === 'tm-startup' && e.name === v.hog && !e.on }],
  lesson: () => ['Trier « Processeur » montre le gourmand.', 'Onglet « Démarrage » : désactiver ce qui n’est pas utile.', 'Jamais l’antivirus ni l’Explorateur.'],
  flemme: () => 'Trier Processeur, puis Démarrage › Désactiver.',
});


// ========== 3. Un service désactivé ==========
const SVCS = (spool) => [spool, { name: 'wuauserv', display: 'Windows Update', desc: 'Installe les mises à jour.', running: true, start: 'Manuel' }, { name: 'NinjaRMMAgent', display: 'NinjaRMMAgent', desc: 'L’agent NinjaOne.', running: true, start: 'Automatique' }, { name: 'Dhcp', display: 'Client DHCP', desc: 'Demande l’adresse IP au serveur.', running: true, start: 'Automatique' }, { name: 'Audiosrv', display: 'Audio Windows', desc: 'Le son.', running: true, start: 'Automatique' }];
const service = mission({
  id: 'support-z5-service', island: 'support', zone: 5, n: 3, minutes: 11,
  title: 'Le service désactivé',
  words: ['servicesmsc', 'spouleur'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Impression', subject: 'Plus d’impression depuis hier', message: 'Hier, un « logiciel d’optimisation » m’a proposé d’accélérer mon PC. Depuis, je ne peux plus imprimer du tout.', short: 'Remettre le spouleur en Automatique, puis le démarrer.', solved: 'Le spouleur repart, et repartira à chaque démarrage.' }),
  intro: () => '🧭 Chaque service a un TYPE DE DÉMARRAGE : Automatique (il part avec Windows), Manuel (quand on en a besoin), Désactivé (jamais). Un service « Désactivé » refuse de démarrer : on change d’abord le type.',
  schema: (v, st) => flow([['⛔', 'Spouleur', 'Désactivé'], ['🔧', 'Type', st.type ? 'Automatique' : '?'], ['▶️', 'Démarrer', st.ok ? '✓' : '']], st.ok ? 2 : st.type ? 1 : 0, st.ok ? -1 : 0),
  kid: () => 'Un service est un programme qui tourne en arrière-plan, sans fenêtre. Son type de démarrage dit quand il se lance. Un service « Désactivé » refuse de démarrer : il faut d’abord changer son type, puis le démarrer.',
  compare: () => [
    ['▶️', 'Automatique', 'Se lance tout seul au démarrage du PC.'],
    ['🙋', 'Manuel', 'Se lance quand un programme en a besoin, ou à la main.'],
    ['⛔', 'Désactivé', 'Ne peut pas démarrer. Le bouton « Démarrer » est grisé.'],
  ],
  paths: () => [PATH_SVC],
  notes: () => ['Le spouleur doit être en « Automatique ».', 'Les « logiciels d’optimisation » désactivent souvent des services utiles.'],
  start: () => 'Aller au bureau →',
  where,
  state: () => ({}),
  sim(v, S) { return userPC(v, S, { services: SVCS({ name: 'Spooler', display: 'Spouleur d’impression', desc: 'Charge les fichiers en mémoire pour une impression ultérieure.', running: false, start: 'Désactivé' }) }); },
  react(e, v, st, S) {
    if (winCoach(e, v, st, S, 'services', PATH_SVC)) return;
    if (e.type === 'app-open' && e.id === 'services') S.coach('Trouve « Spouleur d’impression » (ordre alphabétique) et touche-le : ses propriétés s’affichent en bas.');
    if (e.type === 'svc-type' && e.name === 'Spooler') { if (e.start === 'Automatique') { st.type = true; S.coach('Automatique ✓ Maintenant : « ▶ Démarrer ».'); } else S.coach(`« ${e.start} » ? Le spouleur doit partir tout seul avec Windows : « Automatique ».`); }
    if (e.type === 'svc' && e.name === 'Spooler' && e.status === 'running') { st.ok = true; S.coach('Le spouleur tourne ✓ Et il repartira tout seul au prochain démarrage.'); }
  },
  objectives: [openW('services', 'la console « Services »', PATH_SVC),
    { text: 'Mets le spouleur en type de démarrage « Automatique ».', solution: '« Spouleur d’impression » › Type de démarrage : Automatique › Appliquer.', hints: ['Touche la ligne « Spouleur d’impression ».', 'En bas : « Type de démarrage », puis Appliquer.'], done: (e) => e.type === 'svc-type' && e.name === 'Spooler' && e.start === 'Automatique' },
    { text: 'Démarre-le.', solution: '« ▶ Démarrer ».', hints: ['Les boutons en haut de la liste.', '« ▶ Démarrer ».'], done: (e) => e.type === 'svc' && e.name === 'Spooler' && e.status === 'running' }],
  lesson: () => ['Type de démarrage : Automatique, Manuel, Désactivé.', 'Un service Désactivé refuse de démarrer : on change le type d’abord.', 'services.msc, ou Démarrer › Outils d’administration › Services.'],
  flemme: () => 'services.msc › Spouleur › Automatique › Démarrer.',
});

// ========== 4. L'Observateur d'événements ==========
const journal = mission({
  id: 'support-z5-journal', island: 'support', zone: 5, n: 4, minutes: 12,
  title: 'Le journal de bord de Windows',
  words: ['eventvwr'],
  variant: () => ({ ...svVariant(), hh: `${[9, 10, 11, 14][Math.floor(Math.random() * 4)]}:${String(10 + Math.floor(Math.random() * 49))}` }),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Poste › Plantage', subject: 'Mon PC a redémarré tout seul', message: 'Ce matin, mon PC s’est éteint d’un coup et a redémarré tout seul. Je ne sais plus à quelle heure.', short: 'Trouver l’erreur dans le journal Système : son heure et sa source.', solved: 'Tu as trouvé l’heure et la cause dans le journal.' }),
  intro: () => '🧭 Windows note tout dans des JOURNAUX : chaque erreur, avec son heure et sa source. L’Observateur d’événements les montre. Le journal « Système » parle du matériel, des services, des arrêts.',
  schema: (v, st) => flow([['📒', 'Observateur', 'd’événements'], ['🗂️', 'Journal Système', st.log ? '✓' : ''], ['🔴', 'L’erreur', st.sel ? v.hh : '?']], st.sel ? 2 : st.log ? 1 : 0),
  kid: () => 'Windows enregistre les événements importants dans des journaux. On les lit avec l’Observateur d’événements (eventvwr.msc). Après un arrêt brutal ou une panne aléatoire, on cherche les erreurs à l’heure où c’est arrivé.',
  compare: () => [
    ['📒', 'Journal Système', 'Le matériel, les services, les arrêts du PC.'],
    ['🔴', 'Erreur', 'Le niveau à regarder en premier, à l’heure de la panne.'],
    ['🔢', 'ID d’événement', 'Le numéro du type de problème (41 = arrêt brutal).'],
  ],
  paths: () => [PATH_EV],
  notes: () => ['Journaux Windows › Système.', 'ID 41 (Kernel-Power) : le PC s’est arrêté sans s’éteindre proprement (coupure, bouton, surchauffe).'],
  start: () => 'Aller au bureau →',
  where,
  state: () => ({}),
  sim(v, S) {
    const d = 'Aujourd’hui';
    const logs = { Système: [
      { id: 7036, level: 'info', date: `${d} 08:02:11`, source: 'Service Control Manager', cat: 'Aucun', text: 'Le service Spouleur d’impression est entré dans l’état : en cours d’exécution.' },
      { id: 41, level: 'err', date: `${d} ${v.hh}:07`, source: 'Kernel-Power', cat: '(63)', text: 'Le système a redémarré sans s’arrêter correctement au préalable. Cette erreur peut être due au fait que le système a cessé de répondre, s’est bloqué ou a subi une coupure d’alimentation inattendue.' },
      { id: 6008, level: 'err', date: `${d} ${v.hh}:42`, source: 'EventLog', cat: 'Aucun', text: 'L’arrêt système précédent n’était pas prévu.' },
      { id: 1074, level: 'info', date: 'Hier 18:31:02', source: 'User32', cat: 'Aucun', text: 'Arrêt normal demandé par l’utilisateur.' }],
      Application: [{ id: 1000, level: 'warn', date: `${d} 08:15:40`, source: 'Application Error', cat: '(100)', text: 'Un module complémentaire d’Outlook a été lent au démarrage.' }], Sécurité: [], Installation: [] };
    const pc = userPC(v, S, { logs });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '📒 Ce que dit le journal', questions: [{ q: 'À quelle heure le PC s’est-il arrêté brutalement ? (hh:mm)', a: [v.hh, v.hh.replace(':', 'h'), v.hh.replace(':', ' h ')], ph: 'hh:mm', why: 'L’erreur « Kernel-Power », ID 41 : sa colonne « Date et heure ».' }, { q: 'Le numéro (ID) de cette erreur :', a: ['41'], ph: 'nombre', why: 'Colonne « ID ».' }] }]);
    return h('div', {}, pc, ex.el);
  },
  react(e, v, st, S) {
    if (winCoach(e, v, st, S, 'eventvwr', PATH_EV)) return;
    if (e.type === 'app-open' && e.id === 'eventvwr') S.coach('À gauche : « Journaux Windows », puis « Système ».');
    if (e.type === 'ev-log') { if (e.log === 'Système') { st.log = true; S.coach('Cherche une ligne « Erreur » ce matin, et touche-la pour lire le détail.'); } else S.coach(`Le journal « ${e.log} » parle d’autre chose. Un arrêt du PC, c’est dans « Système ».`); }
    if (e.type === 'ev-select' && e.ev.id === 41) { st.sel = true; S.coach('Kernel-Power, ID 41 : le PC s’est arrêté d’un coup (coupure de courant, bouton, surchauffe). Note l’heure.'); }
  },
  objectives: [openW('eventvwr', 'l’Observateur d’événements', PATH_EV),
    { text: 'Ouvre le journal « Système ».', solution: 'Journaux Windows › Système.', hints: ['L’arbre à gauche.', '« Journaux Windows », puis « Système ».'], done: (e) => e.type === 'ev-log' && e.log === 'Système' },
    { text: 'Touche l’erreur de l’arrêt brutal pour lire son détail.', solution: 'La ligne « Erreur · Kernel-Power · 41 ».', hints: ['Une ligne « Erreur » ce matin.', 'Source « Kernel-Power ».'], done: (e) => e.type === 'ev-select' && e.ev.id === 41 },
    exObj('ask', 'Note l’heure et l’ID.', (v) => `${v.hh} · ID 41.`)],
  lesson: () => ['L’Observateur d’événements garde tout, avec l’heure.', 'Un arrêt, un service, le matériel : journal « Système ».', 'eventvwr, ou Démarrer › Outils d’administration.'],
  flemme: () => 'eventvwr › Système › Kernel-Power 41.',
});

// ========== 5. Le disque presque plein ==========
const stockage = mission({
  id: 'support-z5-stockage', island: 'support', zone: 5, n: 5, minutes: 11,
  title: 'Le disque presque plein',
  words: ['cleanmgr'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Poste › Disque', subject: '« Espace disque faible »', message: 'Windows me dit que mon disque est presque plein. Je ne peux plus enregistrer mes fichiers !', short: 'Supprimer les fichiers temporaires et la corbeille, sans toucher à ses Téléchargements.', solved: 'De la place libérée, sans rien perdre.' }),
  intro: () => '🧭 Fichiers temporaires, corbeille, restes de mises à jour : on peut les supprimer sans risque. Les Téléchargements, ce sont SES fichiers : on n’y touche pas sans lui demander.',
  schema: (v, st) => flow([['💾', 'C:', '6 Go libres'], ['🧹', 'Nettoyer', 'temp, corbeille, MAJ'], ['✅', 'C:', st.ok ? `${st.free} Go libres` : '?']], st.ok ? 2 : 0, st.ok ? -1 : 0),
  kid: () => 'Le Nettoyage de disque (cleanmgr) propose plusieurs catégories de fichiers à supprimer. Les fichiers temporaires ne risquent rien. Les Téléchargements, eux, contiennent souvent des documents de travail : on demande avant de les cocher.',
  compare: () => [
    ['🗑️', 'Temporaires, corbeille', 'Peuvent être supprimés. Pour la corbeille, un mot à la personne suffit.'],
    ['📁', 'Téléchargements', 'Ses fichiers à elle : on demande toujours avant.'],
  ],
  paths: () => [PATH_ST],
  notes: () => ['Dans Paramètres › Système › Stockage › Fichiers temporaires, ou avec cleanmgr.', 'La case « Téléchargements » n’est pas cochée par défaut : on la laisse décochée.'],
  start: () => 'Aller au bureau →',
  where,
  state: () => ({}),
  sim(v, S) { return userPC(v, S, { disk: { size: 237, free: 6, temp: 14, bin: 9, update: 6, downloads: 22 } }); },
  react(e, v, st, S) {
    if (winCoach(e, v, st, S, ['settings', 'cleanmgr'], PATH_ST)) return;
    if (e.type === 'app-open' && e.id === 'settings') S.coach('Système › Stockage, puis « Fichiers temporaires ».');
    if (e.type === 'app-open' && e.id === 'cleanmgr' && v.route === 'raccourci') S.coach('Garde les cases cochées par défaut, et laisse « Téléchargements » décochée.');
    if (e.type === 'st-clean') { st.free = e.free; if (e.downloads) S.coach('⚠️ Tu as supprimé les Téléchargements de la personne : ce sont SES fichiers ! On ne le fait jamais sans lui demander.'); else { st.ok = true; S.coach(`${Math.round(e.freed)} Go libérés, sans toucher à ses fichiers ✓`); } }
  },
  objectives: [openW(['settings', 'cleanmgr'], 'l’outil de stockage', PATH_ST),
    { text: 'Supprime les fichiers temporaires et la corbeille (pas les Téléchargements).', solution: (v) => (v.route === 'clic' ? 'Système › Stockage › Fichiers temporaires › Supprimer les fichiers.' : 'Nettoyage de disque › OK (Téléchargements décochés).'), hints: ['Les cases cochées par défaut sont sans risque.', 'Laisse « Téléchargements » décochée.'], done: (e) => e.type === 'st-clean' && e.freed > 0 && !e.downloads }],
  quizzes: [{ after: 1, q: () => 'Il reste peu de place et ses Téléchargements font 22 Go. Que fais-tu ?', options: () => [{ t: 'Je lui demande ce qu’il peut supprimer ou déplacer', ok: true, f: 'Oui : ce sont ses fichiers, c’est lui qui décide.' }, { t: 'Je supprime tout', f: 'Non ! Il y a peut-être des factures, des contrats…' }] }],
  lesson: () => ['Temporaires, corbeille, restes de mises à jour : sans risque.', 'Les Téléchargements : on demande avant.', 'Paramètres › Stockage, ou cleanmgr.'],
  flemme: () => 'cleanmgr : temporaires + corbeille, pas les Téléchargements.',
});

// ========== 6. 👑 Le PC du comptable rame ==========
const boss = mission({
  id: 'support-z5-boss', island: 'support', zone: 5, n: 6, minutes: 16, boss: true,
  title: 'Le PC du comptable rame',
  words: ['taskmgr', 'cleanmgr', 'servicesmsc'],
  variant: () => ({ ...svVariant(), hog: ['SyncPhoto Cloud', 'MeteoPlus Widget', 'PDF Express Updater'][Math.floor(Math.random() * 3)] }),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Poste › Performance', subject: 'Tout est lent et je ne peux plus imprimer', message: 'Mon PC rame, il est presque plein, et l’impression ne marche plus depuis que j’ai installé un « accélérateur ». Au secours !', short: 'Trois problèmes : le gourmand, le disque, le spouleur.', solved: 'Le PC est rapide, il a de la place, et il imprime.' }),
  intro: () => '🧭 Trois problèmes mélangés : un programme gourmand qui se lance au démarrage, un disque presque plein, un spouleur désactivé. Un par un, avec le bon outil.',
  schema: (v, st) => flow([['🍔', 'Gourmand', st.a ? '✓' : ''], ['💾', 'Disque', st.b ? '✓' : ''], ['🖨️', 'Spouleur', st.c ? '✓' : '']], -1 + [st.a, st.b, st.c].filter(Boolean).length),
  kid: () => 'Un PC lent a souvent plusieurs causes en même temps : un programme trop gourmand, un disque plein, un service mal réglé. On les traite une par une et on vérifie le résultat après chacune.',
  compare: () => [
    ['📊', 'Gestionnaire des tâches', 'Le gourmand : trier Processeur, onglet Démarrage.'],
    ['🧹', 'Stockage / cleanmgr', 'Le disque : temporaires et corbeille.'],
    ['⚙️', 'Services', 'Le spouleur : Automatique, puis Démarrer.'],
  ],
  paths: () => [PATH_TM, PATH_ST, PATH_SVC],
  notes: () => ['Ctrl + Maj + Échap · cleanmgr · services.msc (ou les chemins en cliquant).'],
  start: () => 'Aller au bureau →',
  where,
  state: () => ({}),
  sim(v, S) {
    return userPC(v, S, {
      procs: [...baseProcs(), { name: v.hog, cpu: 68, mem: 590 }],
      startup: [{ name: 'Microsoft Teams', publisher: 'Microsoft', on: true, impact: 'Moyen' }, { name: v.hog, publisher: 'Éditeur inconnu', on: true, impact: 'Élevé' }],
      disk: { size: 237, free: 5, temp: 16, bin: 7, update: 5, downloads: 19 },
      services: SVCS({ name: 'Spooler', display: 'Spouleur d’impression', desc: 'Charge les fichiers en mémoire pour une impression ultérieure.', running: false, start: 'Désactivé' }),
    });
  },
  react(e, v, st, S) {
    if (e.type === 'tm-startup' && e.name === v.hog && !e.on) { st.a = true; S.coach('Le gourmand ne se lancera plus ✓'); }
    if (e.type === 'st-clean') { if (e.downloads) S.coach('⚠️ Les Téléchargements sont SES fichiers : on demande avant.'); else { st.b = true; S.coach('De la place ✓'); } }
    if (e.type === 'svc-type' && e.name === 'Spooler' && e.start !== 'Automatique') S.coach('Le spouleur doit être en « Automatique ».');
    if (e.type === 'svc' && e.name === 'Spooler' && e.status === 'running') { st.c = true; S.coach('Impression ✓'); }
  },
  objectives: [
    { text: 'Empêche le programme gourmand de se lancer au démarrage.', solution: (v) => `Gestionnaire des tâches › Démarrage › ${v.hog} › Désactiver.`, hints: ['Ctrl + Maj + Échap, ou clic droit sur la barre des tâches.', 'Trie « Processeur », puis l’onglet « Démarrage ».'], done: (e, v) => e.type === 'tm-startup' && e.name === v.hog && !e.on },
    { text: 'Libère de la place (sans les Téléchargements).', solution: 'cleanmgr › OK, ou Paramètres › Système › Stockage › Fichiers temporaires.', hints: ['⊞ + R › cleanmgr.', 'Laisse « Téléchargements » décochée.'], done: (e) => e.type === 'st-clean' && e.freed > 0 && !e.downloads },
    { text: 'Remets le spouleur en Automatique et démarre-le.', solution: 'services.msc › Spouleur › Automatique › Appliquer › ▶ Démarrer.', hints: ['⊞ + R › services.msc.', 'Type « Automatique » d’abord, puis Démarrer.'], done: (e) => e.type === 'svc' && e.name === 'Spooler' && e.status === 'running' }],
  lesson: () => ['Un problème à la fois, avec le bon outil.', 'Gestionnaire des tâches, Stockage, Services.', 'On ne touche jamais aux fichiers de la personne sans elle.'],
  flemme: () => 'Démarrage désactivé, cleanmgr, spouleur Automatique.',
});

export const SUPPORT_Z5 = [fige, lent, service, journal, stockage, boss];
