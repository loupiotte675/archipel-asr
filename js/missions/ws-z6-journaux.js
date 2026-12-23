// Île Windows Server · Zone 6 · L'Observateur d'événements : le compte verrouillé (4740), les mauvais mots de passe
// (4625), l'arrêt brutal (6008), le service qui ne démarre pas (7000), le DHCP presque plein (1020), et le boss.
import { pick, rint, shuffle, flow, exObj, wmission, wsWorld, wsSim, openTool, tk, paths, ev, DAY } from './ws-common.js';

const CAT = 'Observateur d’événements';
const H = 3600000;
const SECU = 'Microsoft-Windows-Security-Auditing';
const PCS = () => shuffle(['PC-COMPTA-04', 'PC-RH-02', 'PC-COM-11', 'PC-LOG-07', 'PC-DIR-01', 'PC-ACCUEIL-03', 'SRV-APP01']);
// Voir les événements d'un ID : le filtre de l'Observateur, ou Get-WinEvent filtré sur cet ID.
export const seeEv = (id, log) => ({
  text: `Affiche seulement les événements ${id} du journal ${log === 'Security' ? 'Sécurité' : 'Système'}.`,
  solution: (v) => (v.route === 'clic' ? `Journaux Windows › ${log === 'Security' ? 'Sécurité' : 'Système'} › Filtrer le journal actuel… › ${id}.` : `Get-WinEvent -FilterHashtable @{LogName='${log}'; Id=${id}}`),
  hints: [(v) => (v.route === 'clic' ? 'À droite : « Filtrer le journal actuel… », puis l’ID dans la case des ID.' : `Get-WinEvent -FilterHashtable @{LogName='${log}'; Id=${id}}`), 'Relis l’intro : le numéro de l’événement y est.'],
  type: 'cmd',
  done: (e) => (e.type === 'ev-filter' && (e.ids || []).includes(id)) || (e.type === 'ps-run' && !e.err && (e.cmds || []).some((c) => c === 'get-winevent' || c === 'get-eventlog') && new RegExp('\\b' + id + '\\b').test(e.line) && new RegExp(log, 'i').test(e.line)),
});
const evPaths = (log, id) => paths('eventvwr', [`Journaux Windows › ${log === 'Security' ? 'Sécurité' : 'Système'}`, 'Filtrer le journal actuel…', `ID ${id}`, 'Lire le détail'], [`Get-WinEvent -FilterHashtable @{LogName='${log}'; Id=${id}}`, '… | Format-List TimeCreated, Message']);
const noise = () => [
  ev('Security', 4624, 'Succès de l’audit', SECU, 'L’ouverture de session d’un compte s’est correctement déroulée.', 0.3 * H),
  ev('Security', 4624, 'Succès de l’audit', SECU, 'L’ouverture de session d’un compte s’est correctement déroulée.', 1.2 * H),
  ev('Security', 4634, 'Succès de l’audit', SECU, 'Un compte a été déconnecté.', 2 * H),
  ev('System', 7036, 'Information', 'Service Control Manager', 'Le service Windows Update est entré dans l’état : en cours d’exécution.', 4 * H),
  ev('System', 1014, 'Avertissement', 'DNS Client Events', 'La résolution du nom maj.editeur.example a expiré.', 9 * H),
];
const lockEv = (sam, pc, ago) => ev('Security', 4740, 'Succès de l’audit', SECU, `Un compte d’utilisateur a été verrouillé.\nCompte verrouillé : ${sam}\nNom de l’ordinateur appelant : ${pc}`, ago);
const badEv = (sam, pc, ago) => ev('Security', 4625, 'Échec de l’audit', SECU, `Échec d’ouverture de session d’un compte.\nCompte : ${sam}\nStation de travail : ${pc}\nRaison : nom d’utilisateur inconnu ou mot de passe incorrect.`, ago);
const crashEv = (hm, ago) => ev('System', 6008, 'Erreur', 'EventLog', `L’arrêt système précédent à ${hm}:${String(rint(10, 59))} le 19/12/2026 était inattendu.`, ago);
const svcEv = (svc, ago) => ev('System', 7000, 'Erreur', 'Service Control Manager', `Le service ${svc} n’a pas pu démarrer en raison de l’erreur suivante :\nÉchec de l’ouverture de session (mot de passe du compte de service incorrect).`, ago);
const hm = () => `${String(rint(1, 5)).padStart(2, '0')}:${String(rint(0, 59)).padStart(2, '0')}`;
const SVCS = ['SauvegardeAgent', 'GEDIndexeur', 'ComptaSync', 'ScanVersDossier'];
// Le monde : les comptes AD habituels, et des événements choisis.
function eWorld(v, evs) { const { E, W } = wsWorld(v); E.events.push(...noise(), ...evs); return { E, W }; }
const evTip = (log, id) => ['Journaux Windows › ' + (log === 'Security' ? 'Sécurité' : 'Système') + ` › filtre ${id} › clic sur l’événement.`, `Get-WinEvent -FilterHashtable @{LogName='${log}'; Id=${id}} | Format-List Message`];

// ========== 1. 4740 ==========
const lock = wmission({
  id: 'ws-z6-lock', zone: 6, n: 1, minutes: 11,
  title: 'Qui verrouille le compte ?',
  words: ['id4740', 'eventvwr'],
  variant: () => ({ who: rint(0, 9), pcs: PCS() }),
  ticket: (v) => tk(v, CAT, 'Compte verrouillé tous les matins', `Le compte ${v.ppl[v.who].first} ${v.ppl[v.who].last} se verrouille tous les matins. Trouve QUEL ordinateur envoie le mauvais mot de passe (un vieux PC, un téléphone…).`, 'Lire l’événement 4740.', 'Le coupable est trouvé.'),
  intro: () => '🧭 Quand un compte se verrouille, le contrôleur de domaine écrit l’événement 4740 dans le journal Sécurité, avec le « Nom de l’ordinateur appelant » : la machine qui a envoyé les mauvais mots de passe. Observateur d’événements › Journaux Windows › Sécurité › Filtrer le journal actuel › 4740. En PowerShell : Get-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4740} | Format-List Message.',
  schema: () => flow([['🔒', 'Compte verrouillé', ''], ['📜', '4740', 'journal Sécurité'], ['💻', 'Ordinateur appelant', 'le coupable']], -1),
  kid: () => 'Un compte se verrouille sans arrêt. L’événement 4740 du journal Sécurité donne l’ordinateur d’où viennent les mauvais mots de passe. Souvent, c’est un ancien mot de passe enregistré : lecteur réseau, téléphone, tâche planifiée. Le déverrouiller sans trouver la source ne règle rien.',
  compare: () => [
    ['📋', '4740', '« Un compte d’utilisateur a été verrouillé ». À lire sur le DC émulateur PDC.'],
    ['💻', 'Ordinateur appelant', 'La machine à vérifier.'],
  ],
  paths: () => evPaths('Security', 4740),
  notes: () => ['Le 4740 s’écrit sur l’émulateur PDC : c’est là qu’on cherche quand il y a plusieurs DC.'],
  sim(v, S) { const acc = (i) => v.ppl[i]; const { E, W } = wsWorld(v); const sam = E.users[v.who].SamAccountName; const other = E.users[(v.who + 3) % 10].SamAccountName; E.events.push(...noise(), lockEv(sam, v.pcs[0], 1.5 * H), lockEv(other, v.pcs[1], 5 * H), badEv(sam, v.pcs[0], 1.6 * H)); void acc; return wsSim(S, E, W, ['eventvwr'], [{ id: 'q', kind: 'ask', title: '📹 La caméra', questions: [{ q: 'Ordinateur appelant :', a: [v.pcs[0]], ph: 'PC-…', why: v.pcs[0] }] }]); },
  objectives: [openTool('eventvwr'), seeEv(4740, 'Security'), exObj('q', 'Note l’ordinateur appelant.', (v) => v.pcs[0])],
  lesson: () => ['4740 = compte verrouillé.', 'Ordinateur appelant = la source.'],
  flemme: () => '4740 : lire « ordinateur appelant ».',
});

// ========== 2. 4625 ==========
const bad = wmission({
  id: 'ws-z6-4625', zone: 6, n: 2, minutes: 11,
  title: 'Les mauvais mots de passe',
  words: ['eventvwr', 'verrouillage'],
  variant: () => ({ who: rint(0, 9), n: rint(3, 7), pcs: PCS() }),
  ticket: (v) => tk(v, CAT, 'Attaque ou étourderie ?', `Combien d’échecs d’ouverture de session pour le compte de ${v.ppl[v.who].first} ${v.ppl[v.who].last} dans le journal ?`, 'Compter les 4625.', 'On sait combien de tentatives.'),
  intro: () => '🧭 Chaque mot de passe faux écrit un 4625 (échec d’ouverture de session) dans le journal Sécurité, avec le compte et la station. Beaucoup de 4625 sur un compte = un mot de passe enregistré quelque part, ou une attaque. Filtre l’ID 4625, puis compte les lignes de CE compte. En PowerShell : Get-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4625} | Where-Object Message -like \'*identifiant*\' | Measure-Object.',
  schema: () => flow([['🔑', 'Mot de passe faux', ''], ['📜', '4625', 'à chaque fois'], ['🧮', 'Compter', 'pour ce compte']], -1),
  kid: () => 'L’événement 4625 enregistre chaque connexion ratée : compte, heure, provenance. Quelques lignes, c’est une faute de frappe. Des centaines en quelques minutes, c’est peut-être une attaque. On compte et on regarde d’où elles viennent.',
  compare: () => [
    ['❌', '4625', 'Un échec de connexion.'],
    ['🔒', '4740', 'Le verrouillage qui suit trop d’échecs.'],
  ],
  paths: () => evPaths('Security', 4625),
  notes: () => ['Après 5 échecs (selon la stratégie), le compte se verrouille : on voit alors un 4740.'],
  sim(v, S) { const { E, W } = wsWorld(v); const sam = E.users[v.who].SamAccountName; const o = E.users[(v.who + 2) % 10].SamAccountName; const evs = []; for (let i = 0; i < v.n; i++) evs.push(badEv(sam, v.pcs[0], (i + 1) * 0.4 * H)); evs.push(badEv(o, v.pcs[2], 3 * H), badEv(o, v.pcs[2], 3.1 * H)); E.events.push(...noise(), ...evs); return wsSim(S, E, W, ['eventvwr'], [{ id: 'q', kind: 'ask', title: '🧮 Les essais', questions: [{ q: `Nombre de 4625 pour ${sam} :`, a: [String(v.n)], ph: 'nombre', why: String(v.n) }] }]); },
  objectives: [openTool('eventvwr'), seeEv(4625, 'Security'), exObj('q', 'Compte les échecs de CE compte.', (v) => String(v.n))],
  lesson: () => ['4625 = mot de passe faux.', 'Compter pour un compte.'],
  flemme: () => '4625 : combien, quand, d’où ?',
});

// ========== 3. 6008 ==========
const crash = wmission({
  id: 'ws-z6-6008', zone: 6, n: 3, minutes: 10,
  title: 'L’arrêt brutal',
  words: ['eventvwr'],
  variant: () => ({ hm: hm() }),
  ticket: (v) => tk(v, CAT, 'Le serveur a redémarré cette nuit', 'Ce matin, le serveur affichait « Windows a été arrêté de façon inattendue ». À quelle heure s’est-il arrêté brutalement ? (Pour comparer avec la coupure de courant signalée par le gardien.)', 'Lire l’événement 6008.', 'L’heure est trouvée.'),
  intro: () => '🧭 Au redémarrage après un arrêt brutal (coupure de courant, plantage), Windows écrit l’événement 6008 dans le journal Système : « L’arrêt système précédent à … était inattendu ». Il donne l’heure de l’arrêt. Filtre l’ID 6008, ou Get-WinEvent -FilterHashtable @{LogName=\'System\'; Id=6008}.',
  schema: () => flow([['⚡', 'Coupure', 'la nuit'], ['🔄', 'Redémarrage', ''], ['📜', '6008', 'l’heure de l’arrêt']], -1),
  kid: () => 'L’événement 6008 veut dire que l’arrêt précédent était inattendu : coupure de courant, plantage, bouton maintenu. Il donne l’heure de l’arrêt. On la compare aux autres faits, comme une coupure signalée dans le bâtiment. Si rien ne correspond, on vérifie le matériel.',
  compare: () => [
    ['⚡', '6008', 'Journal Système, écrit au redémarrage suivant.'],
  ],
  paths: () => evPaths('System', 6008),
  notes: () => ['Un arrêt PROPRE écrit plutôt 1074 (qui a demandé le redémarrage) et 6006.'],
  sim(v, S) { const { E, W } = eWorld(v, [crashEv(v.hm, 6 * H), ev('System', 6005, 'Information', 'EventLog', 'Le service de journal des événements a été démarré.', 5.9 * H)]); return wsSim(S, E, W, ['eventvwr'], [{ id: 'q', kind: 'ask', title: '🕰️ La pendule', questions: [{ q: 'Heure de l’arrêt (HH:MM) :', a: [v.hm], ph: 'HH:MM', why: v.hm }] }]); },
  objectives: [openTool('eventvwr'), seeEv(6008, 'System'), exObj('q', 'Note l’heure.', (v) => v.hm)],
  lesson: () => ['6008 = arrêt inattendu.', 'Il donne l’heure.'],
  flemme: () => '6008 : l’heure de l’arrêt brutal.',
});

// ========== 4. 7000 ==========
const svc = wmission({
  id: 'ws-z6-7000', zone: 6, n: 4, minutes: 10,
  title: 'Le service qui ne démarre pas',
  words: ['eventvwr', 'comptesvc'],
  variant: () => ({ svc: pick(SVCS) }),
  ticket: (v) => tk(v, CAT, 'Une appli ne marche plus', 'Depuis le redémarrage du serveur, une des applications métier ne marche plus. Un service n’a pas démarré. Lequel, et pourquoi ?', 'Lire l’événement 7000.', 'Le service fautif est trouvé.'),
  intro: () => '🧭 Quand un service n’arrive pas à démarrer, le Gestionnaire de contrôle des services écrit le 7000 dans le journal Système, avec le NOM du service et la RAISON. Très souvent : le mot de passe du compte de service a changé. Filtre l’ID 7000, ou Get-WinEvent -FilterHashtable @{LogName=\'System\'; Id=7000}.',
  schema: () => flow([['🔄', 'Redémarrage', ''], ['⚙️', 'Service', 'ne démarre pas'], ['📜', '7000', 'nom + raison']], -1),
  kid: () => 'L’événement 7000 dit qu’un service n’a pas pu démarrer, et pourquoi. Une cause fréquente : le mot de passe du compte utilisé par le service a changé. On corrige le mot de passe dans les propriétés du service, puis on le démarre.',
  compare: () => [
    ['⚙️', 'Le service', 'services.msc › Propriétés › onglet Connexion.'],
    ['📋', '7000', 'Le nom du service et la raison de l’échec.'],
  ],
  paths: () => evPaths('System', 7000),
  notes: () => ['Réparer : services.msc › le service › Connexion › le bon mot de passe, puis Démarrer.'],
  sim(v, S) { const { E, W } = eWorld(v, [svcEv(v.svc, 2 * H)]); return wsSim(S, E, W, ['eventvwr'], [{ id: 'q', kind: 'ask', title: '📝 Le mot', questions: [{ q: 'Nom du service :', a: [v.svc], ph: 'nom', why: v.svc }] }, { id: 'c', kind: 'choose', title: '📝 La raison', questions: [{ q: 'Pourquoi ne démarre-t-il pas ?', options: [{ t: 'Le mot de passe du compte de service est faux', ok: true }, { t: 'Le disque est plein', f: 'Relis la raison dans le message.' }] }] }]); },
  objectives: [openTool('eventvwr'), seeEv(7000, 'System'), exObj('q', 'Note le service.', (v) => v.svc), exObj('c', 'Trouve la raison.', 'Le mot de passe du compte de service.')],
  lesson: () => ['7000 = service pas démarré.', 'Le message dit pourquoi.'],
  flemme: () => '7000 : lire la raison, corriger, démarrer.',
});

// ========== 5. DHCP 1020 ==========
const dhcp = wmission({
  id: 'ws-z6-dhcp', zone: 6, n: 5, minutes: 10,
  title: 'Le DHCP crie au secours',
  words: ['eventvwr', 'etendue'],
  variant: () => ({ n3: pick([20, 30, 40]), pct: rint(92, 99) }),
  ticket: (v) => tk(v, CAT, 'Alerte de supervision', 'La supervision signale une alerte DHCP sur SRV-DC01 (événement 1020). Quelle étendue est presque pleine, et à combien de pour cent ?', 'Lire l’événement 1020.', 'On sait quelle étendue agrandir.'),
  intro: () => '🧭 Le serveur DHCP prévient AVANT la panne : l’événement 1020 (journal Système, source DHCP-Server) dit qu’une étendue est presque pleine. Filtre l’ID 1020, ou Get-WinEvent -FilterHashtable @{LogName=\'System\'; Id=1020}.',
  schema: () => flow([['🎫', 'Étendue', 'se remplit'], ['📜', '1020', 'presque pleine'], ['🔧', 'Agrandir', 'avant la panne']], -1),
  kid: () => 'L’événement 1020 prévient qu’une étendue DHCP est presque pleine. Il reste quelques adresses. Si on ne fait rien, les prochains appareils n’auront pas de réseau. On agrandit la plage ou on réduit la durée des baux, le temps pendant lequel une adresse reste réservée.',
  compare: () => [
    ['⚠️', '1020', 'Étendue presque pleine : agir avant qu’elle le soit.'],
  ],
  paths: () => evPaths('System', 1020),
  notes: () => ['Les outils de supervision (île Supervision) lisent ces événements à ta place et envoient une alerte.'],
  sim(v, S) { const { E, W } = eWorld(v, [ev('System', 1020, 'Avertissement', 'Microsoft-Windows-DHCP-Server', `L’étendue 192.168.${v.n3}.0 est utilisée à ${v.pct} %. Il ne reste que ${100 - v.pct + 1} adresses disponibles.`, 1.2 * H)]); return wsSim(S, E, W, ['eventvwr'], [{ id: 'q', kind: 'ask', title: '⛽ Le voyant', questions: [{ q: 'Étendue presque pleine :', a: [`192.168.${v.n3}.0`], ph: '192.168.x.0', why: `192.168.${v.n3}.0` }, { q: 'Pourcentage utilisé :', a: [String(v.pct), `${v.pct} %`, `${v.pct}%`], ph: 'nombre', why: `${v.pct} %` }] }]); },
  objectives: [openTool('eventvwr'), seeEv(1020, 'System'), exObj('q', 'Réponds.', (v) => `192.168.${v.n3}.0 · ${v.pct} %`)],
  lesson: () => ['1020 = étendue presque pleine.', 'Agir avant la panne.'],
  flemme: () => '1020 : agrandir la plage ou raccourcir le bail.',
});

// ========== 6. 👑 L'enquête du lundi ==========
const boss = wmission({
  id: 'ws-z6-boss', zone: 6, n: 6, boss: true, minutes: 16,
  title: 'L’enquête du lundi matin',
  words: ['eventvwr', 'id4740'],
  variant: () => ({ who: rint(0, 9), pcs: PCS(), hm: hm(), svc: pick(SVCS) }),
  ticket: (v) => tk(v, CAT, 'Week-end agité', `Lundi matin, trois soucis sur SRV-DC01 : 1) à quelle heure le serveur s’est-il arrêté brutalement ce week-end ? 2) quel service n’a pas redémarré ? 3) le compte de ${v.ppl[v.who].first} ${v.ppl[v.who].last} est verrouillé : par quel ordinateur ?`, 'Trois événements à lire.', 'Le rapport du lundi est prêt.'),
  intro: () => '👑 Trois numéros à retrouver : 6008 (arrêt inattendu, journal Système), 7000 (service pas démarré, Système), 4740 (compte verrouillé, Sécurité). Un filtre par numéro, ou Get-WinEvent -FilterHashtable @{LogName=…; Id=…}.',
  schema: () => flow([['🕰️', '6008', 'Système'], ['🚌', '7000', 'Système'], ['📹', '4740', 'Sécurité']], -1),
  kid: () => 'Une enquête utilise plusieurs journaux : Sécurité pour les comptes, Système pour les services et les arrêts. On cherche chaque numéro d’événement, on note l’heure, puis on remet tout dans l’ordre. L’heure relie les événements entre eux.',
  compare: () => [
    ['🔎', 'La recherche', 'Filtrer par numéro et par période.'],
    ['📋', 'Les journaux', 'Sécurité, Système, et celui de chaque rôle.'],
  ],
  paths: () => paths('eventvwr', ['Système › filtre 6008', 'Système › filtre 7000', 'Sécurité › filtre 4740'], ["Get-WinEvent -FilterHashtable @{LogName='System'; Id=6008}", "Get-WinEvent -FilterHashtable @{LogName='System'; Id=7000}", "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4740}"]),
  notes: () => ['Note toujours l’heure : elle permet de relier les événements entre eux (la coupure, puis le service qui ne redémarre pas).'],
  sim(v, S) { const { E, W } = wsWorld(v); const sam = E.users[v.who].SamAccountName; E.events.push(...noise(), crashEv(v.hm, 30 * H), svcEv(v.svc, 29.9 * H), lockEv(sam, v.pcs[0], 1 * H), lockEv(E.users[(v.who + 4) % 10].SamAccountName, v.pcs[1], 50 * H)); return wsSim(S, E, W, ['eventvwr'], [{ id: 'q', kind: 'ask', title: '🕵️ Le rapport', questions: [{ q: 'Heure de l’arrêt (HH:MM) :', a: [v.hm], ph: 'HH:MM', why: v.hm }, { q: 'Service pas redémarré :', a: [v.svc], ph: 'nom', why: v.svc }, { q: 'Ordinateur qui verrouille le compte :', a: [v.pcs[0]], ph: 'PC-…', why: v.pcs[0] }] }]); },
  objectives: [openTool('eventvwr'), seeEv(6008, 'System'), seeEv(7000, 'System'), seeEv(4740, 'Security'), exObj('q', 'Écris le rapport.', (v) => `${v.hm} · ${v.svc} · ${v.pcs[0]}`)],
  lesson: () => ['6008, 7000, 4740.', 'Un filtre par numéro.'],
  flemme: () => 'Numéro, heure, ordre.',
});

export const WS_Z6 = [lock, bad, crash, svc, dhcp, boss];
void DAY;
