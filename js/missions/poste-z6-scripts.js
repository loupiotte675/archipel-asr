// Île Poste de travail · Zone 6 · Les scripts NinjaOne : la bibliothèque, lancer sur un PC, lancer sur un groupe,
// planifier dans une policy, un script qui remplit un champ, et le boss « le lundi automatique ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { SAM, devObj, devCoach, breakDisk } from './support-common.js';
import { h, flow, exObj, de2, rint, ptVariant, ptModel, ptDesk, newPC, openNj, njCoach, PATH_NJ } from './poste-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => (list ? exercises(S, list).el : null);
const tk = (v, subject, message, short, solved, from) => ({ from: from || SAM, service: from ? v.u.service : 'Équipe technique', host: v.u.host, category: 'Poste › Scripts', subject, message, short, solved });
const tech = (v) => newPC(v, { host: 'PC-TECH-01' });
const PATH_LIB = { goal: 'Ouvrir la bibliothèque', clic: ['NinjaOne', '⚙ Administration', 'Bibliothèque'], raccourci: ['⊞ Windows + R', 'https://rmm.entreprise.local', '⚙ Administration › Bibliothèque'] };
const PATH_RUN = { goal: 'Lancer un script sur un PC', clic: ['NinjaOne', 'Appareils', 'le PC', '▶ Exécuter', 'le script', 'Exécuter'], raccourci: ['NinjaOne', 'recherche : le prénom', '▶ Exécuter', 'le script', 'Exécuter'] };
const PATH_SCHED = { goal: 'Planifier un script', clic: ['NinjaOne', '⚙ Administration', 'Stratégies', 'la policy', 'Automatisations planifiées', 'Ajouter'], raccourci: ['NinjaOne', '⚙ Administration › Stratégies › la policy', 'Automatisations planifiées', 'Ajouter'] };
// La bibliothèque de scripts de l'équipe.
const TEAMS = 'Vider le cache de Teams';
const FLUSH = 'Vider le cache DNS (ipconfig /flushdns)';
const SERIAL = 'Inventaire : écrire le numéro de série dans le champ';
const libScripts = (st = {}) => [
  { name: TEAMS, cat: 'Applications', runAs: 'Utilisateur connecté', effect: (d) => { d.teamsOk = true; const mo = st.mo || 312; return `Teams fermé, ${mo} Mo de cache supprimés, Teams relancé.`; } },
  { name: FLUSH, cat: 'Réseau', effect: () => 'Le cache du résolveur DNS a été vidé.' },
  { name: SERIAL, cat: 'Inventaire', effect: (d) => { d.fields = { ...(d.fields || {}), 'Numéro de série': d.serial }; return `Numéro de série « ${d.serial} » écrit dans le champ personnalisé.`; } },
  { name: 'Mapper le lecteur réseau P:', cat: 'Utilisateurs', runAs: 'Utilisateur connecté', effect: () => 'net use P: \\\\SRV-FICHIERS\\Partage : succès.' },
];
const withLib = (st) => (m) => { m.scripts = [...m.scripts, ...libScripts(st)]; };
const schedObj = (script, day, hour, text, solution) => ({ text, solution, hints: ['⚙ Administration › Stratégies › Postes - Standard.', 'Onglet « Automatisations planifiées », le formulaire « Ajouter ».'], done: (e) => e.type === 'nj-sched' && e.policy === 'Postes - Standard' && e.script.startsWith(script) && e.day === day && e.hour === hour });
const schedCoach = (e, S) => {
  if (e.type === 'nj-admin' && e.page === 'policy') { S.coach('Onglet « Automatisations planifiées ».'); return true; }
  if (e.type === 'nj-pol-tab' && /Automatisations/.test(e.tab)) { S.coach('Choisis le script, le jour et l’heure, puis « Ajouter ».'); return true; }
  return false;
};

// ========== 1. La bibliothèque ==========
const biblio = mission({
  id: 'poste-z6-biblio', island: 'poste', zone: 6, n: 1, minutes: 10,
  title: 'La boîte à outils',
  words: ['script', 'rmm'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Découvrir la bibliothèque', 'Avant de lancer des scripts, fais le tour de la bibliothèque de l’équipe dans NinjaOne : quels scripts existent, et sous quel compte ils tournent.', 'Ouvrir la bibliothèque, comprendre SYSTEM et utilisateur connecté.', 'Tu connais la boîte à outils.'),
  intro: () => '🧭 Un SCRIPT est une liste d’ordres que le PC exécute tout seul. La BIBLIOTHÈQUE de NinjaOne range les scripts validés par l’équipe. La plupart tournent en SYSTEM (le compte tout-puissant de Windows) ; ceux qui touchent à la session de l’utilisateur (Teams, lecteurs réseau) tournent en « Utilisateur connecté ».',
  schema: () => flow([['📚', 'Bibliothèque', ''], ['⚙️', 'SYSTEM', 'tout le PC'], ['🙋', 'Utilisateur connecté', 'sa session']], 0),
  kid: () => 'Un script est une suite de commandes que le PC exécute tout seul. Dans NinjaOne, la bibliothèque contient ceux que l’équipe a validés. Chaque script tourne avec un compte précis : le mauvais compte, et il n’a pas les droits, ou ne voit pas la session de la personne.',
  compare: () => [
    ['📚', 'La bibliothèque', 'Administration › Bibliothèque : les scripts validés.'],
    ['⚙️', 'SYSTEM', 'Le compte interne de Windows, avec presque tous les droits. Pour le système.'],
    ['👤', 'Utilisateur connecté', 'La session de la personne. Pour Teams, ses lecteurs, ses réglages.'],
  ],
  paths: () => [PATH_LIB],
  notes: () => ['On ne lance que des scripts de la bibliothèque, jamais un script trouvé sur Internet.', 'Un lecteur réseau mappé en SYSTEM serait invisible pour l’utilisateur.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    return wrap(ptDesk({ S, v, pc: tech(v), model: ptModel(v, withLib()) }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '📚 La bibliothèque', questions: [{ q: 'Combien de scripts tournent en « Utilisateur connecté » ?', a: ['2', 'deux'], ph: 'un nombre', why: 'Teams et le lecteur P: : ils touchent à la session.' }, { q: 'La catégorie du script qui vide le cache DNS :', a: ['Réseau', 'Reseau'], ph: 'catégorie', why: 'Colonne « Catégorie ».' }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, '⚙ Administration, tout en bas du menu de gauche.')) return;
    if (e.type === 'nj-admin' && e.page === 'library') S.coach('Regarde la colonne « Exécuter en tant que ».');
    else if (e.type === 'nj-admin' && e.page === 'policies') S.coach('L’onglet d’à côté : « Bibliothèque ».');
  },
  objectives: [openNj('Sur ton PC : '), { text: 'Ouvre la bibliothèque des scripts.', solution: '⚙ Administration › Bibliothèque.', hints: ['La roue dentée ⚙ en bas à gauche.', 'Onglet « Bibliothèque ».'], done: (e) => e.type === 'nj-admin' && e.page === 'library' }, exObj('ask', 'Réponds aux questions sur la bibliothèque.', '2 ; Réseau.')],
  lesson: () => ['La bibliothèque : les scripts validés.', 'SYSTEM : tout le PC.', 'Utilisateur connecté : sa session (Teams, lecteurs).'],
  flemme: () => '⚙ › Bibliothèque.',
});

// ========== 2. Lancer sur un PC ==========
const un = mission({
  id: 'poste-z6-un', island: 'poste', zone: 6, n: 2, minutes: 11,
  title: 'Teams rame',
  words: ['script'],
  variant: () => ({ ...ptVariant(), mo: rint(180, 950) }),
  ticket: (v) => tk(v, 'Teams est très lent', 'Teams met deux minutes à s’ouvrir et les images ne s’affichent plus. Je suis en réunion client dans une heure !', 'Lancer le script « Vider le cache de Teams » sur son PC, lire la sortie.', 'Teams est rapide.', v.u.full),
  intro: () => '🧭 Lancer un script sur UN PC : la fiche de l’appareil › ▶ Exécuter › le script. Il tourne à distance ; sa SORTIE (ce qu’il a fait) arrive dans l’onglet « Activités ». On lit toujours la sortie.',
  schema: (v, st) => flow([['💻', `PC ${de2(v.u.first)}`, ''], ['▶', 'Exécuter', st.run ? '✓' : ''], ['📄', 'La sortie', '']], st.run ? 2 : 0),
  kid: () => 'Teams garde des fichiers temporaires, le cache, qui peuvent le ralentir. Un script les supprime à distance, sans toucher aux conversations : elles sont en ligne. On lit ensuite le résultat pour savoir si le script a vraiment marché.',
  compare: () => [
    ['📜', 'Le script', 'Vide le cache de Teams dans la session de la personne.'],
    ['📄', 'La sortie', 'Le texte renvoyé par le script. Onglet Activités de la fiche.'],
  ],
  paths: () => [PATH_RUN],
  notes: () => ['Activités : la sortie de chaque script.', 'Code retour 0 = succès.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    return wrap(ptDesk({ S, v, pc: tech(v), model: ptModel(v, withLib(v)) }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '📄 La sortie', questions: [{ q: 'Combien de Mo de cache ont été supprimés ?', a: [String(v.mo)], ph: 'Mo', why: 'Onglet Activités : la ligne du script.' }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) S.coach('▶ Exécuter, en haut de la fiche.');
    if (e.type === 'nj-script') { if (e.name === TEAMS) { st.run = true; S.coach('Lis la sortie dans « Activités ».'); } else S.coach(`« ${e.name} » ne règle pas Teams.`); }
  },
  objectives: [openNj('Sur ton PC : '), devObj(), { text: `Lance « ${TEAMS} » sur son PC.`, solution: `▶ Exécuter › ${TEAMS} › Exécuter.`, hints: ['Le bouton « ▶ Exécuter » de la fiche.'], done: (e) => e.type === 'nj-script' && e.name === TEAMS }, exObj('ask', 'Lis la sortie.', 'Le nombre de Mo, dans Activités.')],
  lesson: () => ['Fiche › ▶ Exécuter › le script.', 'La sortie : onglet Activités.'],
  flemme: () => '▶ Exécuter, lire Activités.',
});

// ========== 3. Lancer sur un groupe ==========
const groupe = mission({
  id: 'poste-z6-groupe', island: 'poste', zone: 6, n: 3, minutes: 12,
  title: 'Tous les PC d’un coup',
  words: ['script', 'rmm'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Vider le cache DNS partout', 'On vient de changer l’adresse de l’intranet. Pour que tous les postes la voient tout de suite, lance « Vider le cache DNS » sur TOUS les postes (groupe « Postes »). Dis-moi lequel n’a pas pu le recevoir.', 'Lancer le script sur le groupe, repérer le PC hors ligne.', 'Tous les postes voient le nouvel intranet.'),
  intro: () => '🧭 Sur plusieurs PC : coche-les (filtre Groupe, ou case « tout »), puis Actions ▾ › Exécuter une automatisation. Les PC hors ligne le recevront à leur retour : NinjaOne le note « en attente ».',
  schema: (v, st) => flow([['☑', 'Groupe Postes', ''], ['▶', 'Le script', st.run ? '✓' : ''], ['💤', 'Hors ligne', st.run ? 'en attente' : '']], st.run ? 2 : 0),
  kid: () => 'Un groupe rassemble des PC selon un critère, comme le service. On lance un script une fois sur le groupe, et chaque PC l’exécute. Les PC hors ligne le feront à leur retour. On teste toujours sur un seul PC avant.',
  compare: () => [
    ['👥', 'Le script sur un groupe', 'Une action, tous les PC du groupe.'],
    ['💤', 'Hors ligne', 'L’action attend le retour du PC.'],
  ],
  paths: () => [{ goal: 'Lancer sur un groupe', clic: ['NinjaOne', 'Appareils', 'Groupe : Postes', '☑ tout cocher', 'Actions ▾', 'Exécuter une automatisation'], raccourci: ['NinjaOne', 'Appareils', 'Groupe : Postes', '☑ tout cocher', 'Actions ▾', 'Exécuter une automatisation'] }],
  notes: () => ['Les sorties sont dans Activités de chaque PC.', 'ipconfig /flushdns : le PC oublie les adresses mémorisées.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    return wrap(ptDesk({ S, v, pc: tech(v), model: ptModel(v, (m) => { withLib()(m); const p = m.devices.filter((d) => d.role === 'Windows Desktop'); const off = p.find((d) => d.id === v.u2.id); off.online = false; off.lastSeen = 'hier 18:10'; m.groups = [{ name: 'Postes', ids: p.map((d) => d.id) }]; }) }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '💤 Hors ligne', questions: [{ q: 'Le PC qui n’a pas reçu le script :', a: [v.u2.host], ph: 'PC-…', why: `${v.u2.host} est hors ligne : il le recevra à son retour.` }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Menu « Appareils », puis le filtre « Groupe : Postes ».')) return;
    if (e.type === 'nj-bulk-script') { if (e.name === FLUSH && e.ids.length >= 4) { st.run = true; S.coach(`${e.ok} succès, ${e.off} hors ligne. Lequel ?`); } else S.coach(e.name === FLUSH ? 'Il faut TOUS les postes : le filtre « Groupe : Postes », puis la case du haut.' : `« ${e.name} » n’est pas le bon script.`); }
  },
  objectives: [openNj('Sur ton PC : '), { text: `Lance « ${FLUSH} » sur tous les postes.`, solution: 'Appareils › Groupe : Postes › case du haut › Actions ▾ › Exécuter une automatisation › le script.', hints: ['Le filtre « Groupe ».', 'Actions ▾ › Exécuter une automatisation.'], done: (e) => e.type === 'nj-bulk-script' && e.name === FLUSH && e.ids.length >= 4 }, exObj('ask', 'Note le PC hors ligne.', 'Le PC « Hors ligne » de la liste.')],
  lesson: () => ['Cocher le groupe, Actions ▾ › Exécuter.', 'Hors ligne : en attente jusqu’à son retour.'],
  flemme: () => 'Groupe, Actions, Exécuter.',
});

// ========== 4. Planifier ==========
const planif = mission({
  id: 'poste-z6-planif', island: 'poste', zone: 6, n: 4, minutes: 12,
  title: 'Le ménage tous les lundis',
  words: ['planif', 'policy', 'script'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Nettoyage automatique', 'Chaque semaine, des PC se remplissent de fichiers temporaires. Planifie le script « Nettoyage disque » sur tous les postes (policy « Postes - Standard »), chaque lundi à 06:00, avant l’arrivée des collègues.', 'Ajouter une automatisation planifiée dans la policy.', 'Le nettoyage se fait tout seul chaque lundi.'),
  intro: () => '🧭 PLANIFIER : au lieu de lancer un script à la main, on l’ajoute dans une POLICY avec un jour et une heure. Tous les PC de la policy le lancent tout seuls, chaque semaine. On choisit une heure où personne ne travaille.',
  schema: (v, st) => flow([['📜', 'Postes - Standard', ''], ['📅', 'Lundi 06:00', st.ok ? '✓' : ''], ['🧹', 'Nettoyage', st.ok ? 'automatique' : '']], st.ok ? 2 : 0),
  kid: () => 'Planifier un script, c’est le faire tourner tout seul à un jour et une heure donnés. On le règle dans la policy : tous les PC concernés suivent. On choisit une heure creuse, pour ne pas ralentir les gens au travail.',
  compare: () => [
    ['⏰', 'La planification', 'Un jour, une heure, une répétition.'],
    ['📜', 'La policy', 'Le réglage vaut pour tous ses PC, même les futurs.'],
  ],
  paths: () => [PATH_SCHED],
  notes: () => ['Les PC éteints à 06:00 le lancent au démarrage suivant.', 'Ne pas planifier un redémarrage en pleine journée !'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: tech(v), model: ptModel(v, withLib()) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, '⚙ Administration › Stratégies › Postes - Standard.')) return;
    if (schedCoach(e, S)) return;
    if (e.type === 'nj-sched') { if (e.script.startsWith('Nettoyage') && e.day === 'Lundi' && e.hour === '06:00') { st.ok = true; S.coach('Planifié ✓'); } else S.coach(`Planifié « ${e.script} », ${e.day} à ${e.hour}… Le ticket demande : Nettoyage disque, Lundi, 06:00. Supprime et recommence.`); }
  },
  objectives: [openNj('Sur ton PC : '), schedObj('Nettoyage', 'Lundi', '06:00', 'Planifie « Nettoyage disque » le lundi à 06:00 dans « Postes - Standard ».', '⚙ › Stratégies › Postes - Standard › Automatisations planifiées › Nettoyage disque, Lundi, 06:00 › Ajouter.')],
  lesson: () => ['Policy › Automatisations planifiées.', 'Un jour, une heure : tous les PC de la policy.', 'Une heure où personne ne travaille.'],
  flemme: () => 'Policy › Planifier › Lundi 06:00.',
});

// ========== 5. Un script qui remplit un champ ==========
const champ = mission({
  id: 'poste-z6-champ', island: 'poste', zone: 6, n: 5, minutes: 12,
  title: 'Le script inventaire',
  words: ['champperso', 'script', 'inventaire'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Numéros de série dans NinjaOne', 'Pour l’inventaire, il faut le numéro de série de chaque poste dans le champ personnalisé « Numéro de série ». Ne les tape pas un par un : lance le script d’inventaire sur tous les postes.', 'Lancer le script sur le groupe, vérifier le champ.', 'Chaque poste a son numéro de série dans NinjaOne.'),
  intro: () => '🧭 Un script peut ÉCRIRE dans un champ personnalisé : il lit une info sur le PC (numéro de série, version du BIOS…) et la range dans la fiche NinjaOne. Lancé sur tous les postes, il remplit l’inventaire en une seconde.',
  schema: (v, st) => flow([['📜', 'Script', st.run ? '✓' : ''], ['🔢', 'Numéro de série', ''], ['🗂️', 'Champ perso', st.run ? 'rempli' : '']], st.run ? 2 : 0),
  kid: () => 'Un script peut lire une information sur le PC et l’écrire dans un champ de sa fiche. L’inventaire se remplit ainsi sans aller voir chaque poste. Si un champ reste vide, le script n’a pas tourné sur ce PC.',
  compare: () => [
    ['📜', 'Le script inventaire', 'Il lit l’information sur chaque PC.'],
    ['🗂️', 'Le champ personnalisé', 'Il reçoit le résultat, visible dans la liste des PC.'],
  ],
  paths: () => [{ goal: 'Lancer et vérifier', clic: ['Appareils', 'Groupe : Postes', '☑ tout cocher', 'Actions ▾ › Exécuter', 'un PC › Champs personnalisés'], raccourci: ['Appareils', 'Groupe : Postes', '☑ tout cocher', 'Actions ▾ › Exécuter', 'recherche : un PC › Champs personnalisés'] }],
  notes: () => ['En vrai : Ninja-Property-Set dans le script PowerShell.', 'Planifié chaque mois, l’inventaire reste à jour tout seul.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const m = ptModel(v, (x) => { withLib()(x); x.fieldNames = [...x.fieldNames, 'Numéro de série']; x.groups = [{ name: 'Postes', ids: x.devices.filter((d) => d.role === 'Windows Desktop').map((d) => d.id) }]; });
    const serial = m.devices.find((d) => d.id === v.u3.id).serial;
    return wrap(ptDesk({ S, v, pc: tech(v), model: m }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '🔢 Vérifier', questions: [{ q: `Le numéro de série du PC ${de2(v.u3.first)} (${v.u3.host}) :`, a: [serial], ph: 'numéro de série', why: 'Fiche › Champs personnalisés : rempli par le script.' }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Menu « Appareils », filtre « Groupe : Postes ».')) return;
    if (e.type === 'nj-bulk-script' && e.name === SERIAL) { st.run = true; S.coach(`Rempli sur ${e.ok} postes. Vérifie sur le PC ${de2(v.u3.first)} : onglet « Champs personnalisés ».`); }
    if (e.type === 'nj-tab' && e.tab === 'fields' && !st.run) S.coach('Le champ est vide : il faut d’abord lancer le script.');
  },
  objectives: [openNj('Sur ton PC : '), { text: 'Lance le script d’inventaire sur tous les postes.', solution: `Appareils › Groupe : Postes › tout cocher › Actions ▾ › Exécuter une automatisation › ${SERIAL}.`, hints: ['Le filtre « Groupe », puis la case du haut.', 'Actions ▾ › Exécuter une automatisation.'], done: (e) => e.type === 'nj-bulk-script' && e.name === SERIAL && e.ids.length >= 4 }, { text: (v) => `Vérifie : ouvre les champs personnalisés du PC ${de2(v.u3.first)}.`, solution: 'Fiche du PC › onglet « Champs personnalisés ».', hints: ['Le dernier onglet de la fiche.'], done: (e, v, st) => st.run && e.type === 'nj-tab' && e.tab === 'fields' }, exObj('ask', 'Note le numéro de série.', 'Écrit dans le champ « Numéro de série ».')],
  lesson: () => ['Un script peut remplir un champ personnalisé.', 'Lancé sur un groupe : l’inventaire en une fois.'],
  flemme: () => 'Script inventaire sur le groupe.',
});

// ========== 6. Boss : le lundi automatique ==========
const boss = mission({
  id: 'poste-z6-boss', island: 'poste', zone: 6, n: 6, minutes: 16, boss: true,
  title: 'Le lundi automatique',
  words: ['planif', 'script', 'policy'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Les lundis sont pénibles', `Chaque lundi matin : des disques pleins, Teams qui rame, et des PC qui redémarrent à 08:00 en pleine réunion ! Dans « Postes - Standard » : 1) supprime la planification qui redémarre les PC à 08:00 ; 2) planifie « Nettoyage disque » le lundi à 06:00 ; 3) planifie « ${TEAMS} » le lundi à 06:00. Et le PC ${de2(v.u.first)} est plein AUJOURD’HUI : nettoie-le tout de suite.`, 'Supprimer le mauvais redémarrage, planifier deux scripts, nettoyer un PC maintenant.', 'Les lundis sont calmes : tout se fait avant 8 h.'),
  intro: () => '👑 Une policy bien réglée travaille pour toi. Mais une mauvaise planification (un redémarrage à 08:00) gêne tout le monde : on la supprime. Et ce qui presse aujourd’hui, on le lance tout de suite, sans attendre lundi.',
  schema: (v, st) => flow([['🗑️', 'Redémarrage 08:00', st.del ? 'supprimé' : ''], ['🧹', 'Nettoyage 06:00', st.a ? '✓' : ''], ['💬', 'Teams 06:00', st.b ? '✓' : ''], ['💻', 'Maintenant', st.now ? '✓' : '']], [st.del, st.a, st.b, st.now].filter(Boolean).length - 1),
  kid: () => 'Une tâche de redémarrage tombe à 8 h, en plein travail. On la supprime, on planifie les scripts utiles à 6 h, et on lance le nettoyage maintenant sur les PC qui en ont besoin. On vérifie la planification après chaque changement.',
  compare: () => [
    ['❌', 'La mauvaise tâche', 'Redémarrage à 08:00 : à supprimer.'],
    ['⏰', 'Les bonnes tâches', 'Les scripts à 06:00.'],
    ['▶️', 'Maintenant', 'Le nettoyage des PC déjà pleins.'],
  ],
  paths: () => [PATH_SCHED, PATH_RUN],
  notes: () => ['Planifier = pour la suite. ▶ Exécuter = maintenant.', 'Un redémarrage : la nuit, jamais pendant les heures de travail.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: tech(v), model: ptModel(v, (m) => { withLib()(m); m.scripts.push({ name: 'Redémarrer le PC', cat: 'Maintenance', effect: () => 'Redémarrage lancé.' }); m.policies.find((p) => p.name === 'Postes - Standard').scheduled = [{ script: 'Redémarrer le PC', day: 'Lundi', hour: '08:00' }]; breakDisk(m.devices.find((d) => d.id === v.u.id), 6); }) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, '⚙ Administration › Stratégies › Postes - Standard.')) return;
    if (schedCoach(e, S)) return;
    if (e.type === 'nj-sched-del') { if (/Redémarrer/.test(e.script)) { st.del = true; S.coach('Le redémarrage de 08:00 est supprimé ✓'); } else S.coach(`Oups, « ${e.script} » était utile ! Ajoute-le de nouveau.`); }
    if (e.type === 'nj-sched' && e.policy === 'Postes - Standard') { const ok = e.day === 'Lundi' && e.hour === '06:00'; if (ok && e.script.startsWith('Nettoyage')) st.a = true; if (ok && e.script === TEAMS) st.b = true; S.coach(ok ? 'Planifié ✓' : 'Le ticket demande : Lundi, 06:00.'); }
    if (e.type === 'nj-script' && /Nettoyage/.test(e.name) && e.id === v.u.id) { st.now = true; S.coach(`Le PC ${de2(v.u.first)} a de la place ✓`); }
  },
  objectives: [
    { text: 'Supprime la planification « Redémarrer le PC » (lundi 08:00).', solution: '⚙ › Stratégies › Postes - Standard › Automatisations planifiées › Redémarrer le PC › Supprimer.', hints: ['⚙ Administration › Stratégies › Postes - Standard.', 'Onglet « Automatisations planifiées ».'], done: (e) => e.type === 'nj-sched-del' && /Redémarrer/.test(e.script) },
    schedObj('Nettoyage', 'Lundi', '06:00', 'Planifie « Nettoyage disque » le lundi à 06:00.', 'Formulaire Ajouter : Nettoyage disque, Lundi, 06:00.'),
    schedObj(TEAMS, 'Lundi', '06:00', `Planifie « ${TEAMS} » le lundi à 06:00.`, `Formulaire Ajouter : ${TEAMS}, Lundi, 06:00.`),
    { text: (v) => `Nettoie tout de suite le PC ${de2(v.u.first)}.`, solution: (v) => `Appareils › ${v.u.host} › ▶ Exécuter › Nettoyage disque.`, hints: ['Pas besoin d’attendre lundi : ▶ Exécuter sur sa fiche.'], done: (e, v) => e.type === 'nj-script' && /Nettoyage/.test(e.name) && e.id === v.u.id },
  ],
  lesson: () => ['Supprimer une mauvaise planification.', 'Planifier à 06:00, avant l’arrivée.', 'L’urgence : ▶ Exécuter tout de suite.'],
  flemme: () => 'Supprimer 08:00, planifier 06:00, nettoyer.',
});

export const POSTE_Z6 = [biblio, un, groupe, planif, champ, boss];
