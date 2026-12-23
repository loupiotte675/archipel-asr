// Île Support · Zone 3 · Prioriser et s'organiser : la grille sur une file, relancer avant la fin du SLA,
// l'impact avant le grade, l'incident critique qui arrive, s'attribuer les tickets, et le boss « la file du lundi ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { exObj } from './telephonie-common.js';
import { h } from '../ui.js';
import { SAM, ME, PATH_NJ, svVariant, njModel, njDesk, openNj, njCoach, tkt, flow, saveObj, de2, upName } from './support-common.js';

const desk = (v, S, mod) => njDesk({ S, v, model: njModel(v, mod) });
const GRID = 'Toute l’entreprise bloquée = Critique · un service bloqué = Haute · une personne bloquée = Moyenne · ça peut attendre = Basse.';
const PATH_BOARD = { goal: 'Trouver les bons tickets', clic: ['menu « Gestion des tickets »', 'les tableaux à gauche (Mes tickets, Non attribués…)'], raccourci: ['Tableau de bord', 'carte « Tickets »', 'Gestion des tickets'] };
const assignObj = (text, id, solution) => ({ text, solution, hints: ['Ouvre le ticket.', 'Ligne « Attribué à » : « M’attribuer ».'], done: (e, v, st) => e.type === 'nj-assign' && e.id === (typeof id === 'function' ? id(v, st) : id) });

// ========== 1. La grille sur une file ==========
const file = mission({
  id: 'support-z3-file', island: 'support', zone: 3, n: 1, minutes: 11,
  title: 'La grille sur la file',
  words: ['priorite', 'impact', 'urgence'],
  variant: () => svVariant(),
  ticket: () => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Support › File', subject: 'Trie la file', message: 'Huit demandes sont arrivées pendant la nuit. Range-les avec la grille, puis corrige dans NinjaOne les deux tickets qui ont une mauvaise priorité.', short: 'Ranger 8 demandes, puis corriger deux priorités.', solved: 'La file est triée avec la grille.' }),
  intro: () => '🧭 La grille, encore : combien de personnes, et est-ce bloquant ? On ne trie pas par ordre d’arrivée, ni par qui crie le plus fort.',
  schema: (v, st) => flow([['📥', '8 demandes', 'la nuit'], ['🚦', 'La grille', 'impact × urgence'], ['🔧', '2 corrections', `${st.n || 0}/2`]], (st.n || 0) >= 2 ? 2 : 1),
  kid: () => 'Dans une file de tickets, on applique la même grille à tout le monde : impact et urgence. Celui qui appelle trois fois ne passe pas devant une panne qui bloque un service. La grille permet aussi d’expliquer ses choix.',
  compare: () => [
    ['🚦', 'La grille', GRID],
    ['📣', 'L’insistance', 'Elle ne change pas la priorité. On répond poliment, avec un délai.'],
  ],
  paths: () => [PATH_NJ, PATH_BOARD],
  notes: () => [GRID],
  memo: () => GRID,
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({ n: 0, ok: {} }),
  sim(v, S) {
    const d = desk(v, S, (m) => {
      tkt(m, { id: v.tk, subject: 'Wi-Fi - coupé dans tout le bâtiment', requester: upName(v.u), priority: 'Moyenne', desc: 'Plus aucun PC portable ne se connecte, partout.' });
      tkt(m, { id: v.tk + 1, subject: 'Souris - double-clic capricieux', requester: upName(v.u2), priority: 'Haute', desc: 'La souris fait parfois un double-clic.' });
      tkt(m, { id: v.tk + 2, subject: 'Imprimante RH - ne s’allume plus', requester: upName(v.u3), priority: 'Moyenne', desc: 'Une autre imprimante marche à côté.' });
    });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🚦 La grille', cats: [{ id: 'c', label: '🔴 Critique' }, { id: 'h', label: '🟠 Haute' }, { id: 'm', label: '🟡 Moyenne' }, { id: 'b', label: '🟢 Basse' }], items: [
      { t: 'La messagerie ne marche pour personne', cat: 'c', why: 'Toute l’entreprise bloquée.' }, { t: 'Le Wi-Fi est coupé dans tout le bâtiment', cat: 'c', why: 'Tout le monde bloqué.' },
      { t: 'Le logiciel de caisse de l’accueil plante (3 personnes)', cat: 'h', why: 'Un service bloqué.' }, { t: 'Le service commercial n’a plus accès au CRM', cat: 'h', why: 'Un service bloqué.' },
      { t: 'Un comptable ne peut plus ouvrir sa session', cat: 'm', why: 'Une personne bloquée.' }, { t: 'Le PC portable d’un commercial ne charge plus', cat: 'm', why: 'Une personne bloquée.' },
      { t: 'La souris fait parfois un double-clic', cat: 'b', why: 'Gênant, mais personne n’est bloqué.' }, { t: 'Une imprimante en panne, une autre marche à côté', cat: 'b', why: 'On imprime à côté : ça peut attendre.' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Trouve les deux tickets mal classés.')) return;
    if (e.type !== 'nj-ticket-saved') return;
    const want = { [v.tk]: 'Critique', [v.tk + 1]: 'Basse', [v.tk + 2]: 'Basse' }[e.id];
    if (!want) return;
    if (e.priority === want) { if (e.id !== v.tk + 2 && !st.ok[e.id]) { st.ok[e.id] = true; st.n++; } S.coach(e.id === v.tk + 2 ? 'Basse aussi, c’est juste (une imprimante marche à côté). Mais ce n’était pas l’un des deux à corriger.' : `✓ ${want} (${st.n}/2).`); } else S.coach(`« ${e.priority} » ? Relis la grille.`);
  },
  objectives: [exObj('sort', 'Range les 8 demandes dans la grille.', GRID), openNj(),
    saveObj((v) => `Ticket ${v.tk} (Wi-Fi) : corrige la priorité.`, (v) => v.tk, (e) => e.priority === 'Critique', 'Critique : tout le bâtiment.'),
    saveObj((v) => `Ticket ${v.tk + 1} (souris) : corrige la priorité.`, (v) => v.tk + 1, (e) => e.priority === 'Basse', 'Basse : personne n’est bloqué.')],
  lesson: () => ['On trie avec la grille, pas par ordre d’arrivée.', 'Tout le bâtiment = Critique ; gênant mais pas bloquant = Basse.', 'On corrige la priorité dans le ticket.'],
  flemme: () => 'Wi-Fi du bâtiment = Critique ; souris = Basse.',
});

// ========== 2. Le SLA qui expire ==========
const relance = mission({
  id: 'support-z3-relance', island: 'support', zone: 3, n: 2, minutes: 10,
  title: 'Le ticket qui dort',
  words: ['sla', 'statut'],
  variant: () => svVariant(),
  ticket: () => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Support › SLA', subject: 'Un ticket dort depuis 4 jours', message: 'Un ticket « En attente retour client » n’a pas bougé depuis 4 jours. Trouve-le, relance la personne par un message public, et garde-le en attente.', short: 'Trouver le ticket qui dort, relancer la personne.', solved: 'Le ticket est relancé avant que le SLA explose.' }),
  intro: () => '🧭 Un ticket « En attente » qui dort, c’est un client qui attend peut-être sans le savoir. On RELANCE : un message public poli, et on note la date.',
  schema: (v, st) => flow([['😴', '4 jours', 'sans bouger'], ['✉️', 'Relance', 'message public'], ['⏳', 'En attente', st.ok ? 'relancé' : '']], st.ok ? 2 : st.pub ? 1 : 0),
  kid: () => 'Un ticket « En attente retour client » peut rester là des semaines. Au bout de quelques jours, on relance la personne avec un message poli. Sans réponse après deux ou trois relances, beaucoup d’entreprises clôturent le ticket en prévenant.',
  compare: () => [
    ['📬', 'La relance', 'Un message public court : « Avez-vous pu essayer ? »'],
    ['😴', 'Le ticket qui dort', 'Personne ne bouge, et le SLA continue de compter.'],
  ],
  paths: () => [PATH_NJ, { goal: 'Trouver le ticket qui dort', clic: ['Gestion des tickets', 'tableau « Sans changement depuis 3 jours »'], raccourci: ['Gestion des tickets', 'tableau « En attente »'] }],
  notes: () => ['Souvent : relance à J+2, J+4, puis on prévient qu’on passera en « Résolu » sans nouvelles.', 'La relance est un commentaire PUBLIC (la personne doit la recevoir).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    return desk(v, S, (m) => {
      tkt(m, { id: v.tk, subject: 'Scanner - n’envoie plus vers le dossier', requester: upName(v.u), status: 'En attente retour client', age: 4, assignee: ME, notes: [{ priv: false, text: 'Pouvez-vous redémarrer le copieur et réessayer ?', by: ME }] });
      tkt(m, { id: v.tk + 2, subject: 'Teams - pas de son en réunion', requester: upName(v.u2), status: 'En cours', age: 0, assignee: ME });
    }).el;
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Gestion des tickets : regarde les tableaux à gauche.')) return;
    if (e.type === 'nj-comment' && e.id === v.tk) { if (e.priv) S.coach('C’est une note privée : la personne ne la recevra pas. Une relance, c’est PUBLIC.'); else st.pub = true; }
    if (e.type === 'nj-ticket-saved' && e.id === v.tk && st.pub) { if (e.status === 'En attente retour client') { st.ok = true; S.coach('✓ Relancé, et toujours en attente : le ticket ne dort plus.'); } else S.coach(`« ${e.status} » ? On attend toujours la réponse de la personne.`); }
  },
  objectives: [openNj(), { text: 'Trouve le ticket qui dort depuis plus de 3 jours.', solution: 'Gestion des tickets › tableau « Sans changement depuis 3 jours ».', hints: ['Menu 🎫, puis les tableaux.', '« Sans changement depuis 3 jours ».'], done: (e, v) => e.type === 'nj-ticket-open' && e.id === v.tk },
    saveObj((v) => `Relance ${v.u.first} par un message PUBLIC, et garde le statut « En attente retour client ».`, (v) => v.tk, (e, v, st) => !!st.pub && e.status === 'En attente retour client', '« ✉️ Public » : « Bonjour, avez-vous pu réessayer ? » › Enregistrer (statut inchangé).', ['Choisis « ✉️ Public » avant d’écrire.', 'Le statut reste « En attente retour client ».'])],
  lesson: () => ['Les tickets qui dorment se voient dans « Sans changement depuis 3 jours ».', 'On relance par un message public, poli.', 'Le statut reste « En attente retour client ».'],
  flemme: () => 'Ticket qui dort → relance publique.',
});

// ========== 3. L'impact avant le grade ==========
const grade = mission({
  id: 'support-z3-grade', island: 'support', zone: 3, n: 3, minutes: 10,
  title: 'Le directeur ou le service ?',
  words: ['priorite', 'impact'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Support › Priorités', subject: 'Deux tickets en même temps', message: `Le directeur veut qu’on change son fond d’écran « tout de suite ». En même temps, tout le service ${v.u2.service} n’a plus accès à son logiciel métier. Prends le bon ticket en premier : attribue-le-toi et passe-le « En cours ».`, short: 'Prendre en premier le ticket qui bloque un service.', solved: 'Tu as choisi l’impact, pas le grade.' }),
  intro: () => '🧭 Le grade de la personne ne change pas la grille. Un service bloqué passe avant le confort d’une personne, même le directeur. On reste poli, et on explique.',
  schema: (v, st) => flow([['👔', 'Directeur', 'fond d’écran'], ['👥', `Service ${v.u2.service}`, 'bloqué'], ['🧑‍🔧', 'Toi', st.ok ? `#${v.tk + 1} ✓` : '?']], st.ok ? 2 : 1),
  kid: () => 'La priorité dépend du nombre de personnes bloquées, pas du poste de celle qui demande. Un service entier arrêté passe avant le fond d’écran du directeur. On l’explique simplement, avec une heure de retour.',
  compare: () => [
    ['👔', 'Le grade', 'Ne change pas la grille.'],
    ['👥', 'L’impact', 'Combien de personnes sont bloquées : c’est lui qui décide.'],
    ['🙂', 'Expliquer', '« Je m’en occupe juste après un incident qui bloque tout un service. »'],
  ],
  paths: () => [PATH_NJ, PATH_BOARD],
  notes: () => [GRID, 'En cas de doute, on demande au chef d’équipe : il tranche.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    return desk(v, S, (m) => {
      tkt(m, { id: v.tk, subject: 'Fond d’écran - à changer (direction)', requester: upName(v.u), priority: 'Basse', type: 'SERVICE_REQUEST', desc: 'Mettre la nouvelle photo de l’entreprise.' });
      tkt(m, { id: v.tk + 1, subject: 'Logiciel métier - inaccessible pour le service', requester: upName(v.u2), priority: 'Haute', desc: `Tout le service ${v.u2.service} est bloqué.` });
    }).el;
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Deux tickets : lequel bloque le plus de monde ?')) return;
    if (e.type === 'nj-assign' && e.id === v.tk) S.coach('Le fond d’écran du directeur peut attendre : personne n’est bloqué. Prends d’abord le logiciel métier (tout un service).');
    if (e.type === 'nj-ticket-saved' && e.id === v.tk + 1 && e.status === 'En cours') { st.ok = true; S.coach('✓ Le service bloqué d’abord. Préviens le directeur poliment : « je m’en occupe juste après ».'); }
  },
  objectives: [openNj(), assignObj((v) => `Attribue-toi le ticket le plus important.`, (v) => v.tk + 1, (v) => `Ticket ${v.tk + 1} (logiciel métier) › « M’attribuer ».`),
    saveObj((v) => 'Passe-le « En cours ».', (v) => v.tk + 1, (e) => e.status === 'En cours', 'Statut « En cours » › Enregistrer.')],
  quizzes: [{ after: 2, q: () => 'Le directeur rappelle, mécontent. Que lui dis-tu ?', options: () => [{ t: '« Je m’en occupe juste après un incident qui bloque tout un service. »', ok: true, f: 'Oui : poli, honnête, avec un délai.' }, { t: '« Votre demande n’est pas importante. »', f: 'Vrai, mais blessant. On explique sans juger.' }, { t: 'Lâcher l’incident pour le fond d’écran', f: 'Non : le service reste bloqué.' }] }],
  lesson: () => ['L’impact décide, pas le grade.', 'On prend un ticket : « M’attribuer », puis « En cours ».', 'On explique poliment le délai à l’autre personne.'],
  flemme: () => 'Service bloqué avant fond d’écran du directeur.',
});

// ========== 4. Un incident critique arrive ==========
const critique = mission({
  id: 'support-z3-critique', island: 'support', zone: 3, n: 4, minutes: 12,
  title: 'L’urgence qui coupe la file',
  words: ['statut', 'priorite'],
  variant: () => svVariant(),
  ticket: () => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Support › Urgence', subject: 'URGENT : plus d’internet', message: 'Tu installes un logiciel pour quelqu’un, et là : plus d’internet dans toute l’entreprise ! Mets ton ticket en pause (avec une note), puis prends l’urgence.', short: 'Pause sur la demande, puis prendre le ticket critique.', solved: 'L’urgence est prise, rien n’est oublié.' }),
  intro: () => '🧭 Une urgence Critique coupe la file. Mais on ne laisse pas l’autre ticket en plan : on le met « En pause » avec une note (où on en était), et on prévient la personne.',
  schema: (v, st) => flow([['📦', 'Installation', st.pause ? 'en pause' : 'en cours'], ['🚨', 'Internet coupé', 'Critique'], ['🧑‍🔧', 'Toi', st.ok ? 'sur l’urgence' : '']], (st.pause ? 0 : -1) + (st.ok ? 2 : st.mine ? 1 : 0)),
  kid: () => 'Quand une panne critique arrive, on arrête ce qu’on fait. Avant, on met le ticket en cours « En pause » avec une note qui dit où on en est. Sinon, on reprend tout à zéro après l’urgence.',
  compare: () => [
    ['⏸️', 'En pause', 'Avec une note : ce qui est fait, ce qui reste.'],
    ['🚨', 'Critique', 'Toute l’entreprise ou un service vital est arrêté : on s’en occupe tout de suite.'],
  ],
  paths: () => [PATH_NJ, PATH_BOARD],
  notes: () => ['La note privée de la pause : où on en était, ce qu’il reste à faire.', 'On prévient la personne que son installation est décalée.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    return desk(v, S, (m) => {
      tkt(m, { id: v.tk, subject: 'Acrobat Pro - installation', requester: upName(v.u), type: 'SERVICE_REQUEST', priority: 'Basse', status: 'En cours', assignee: ME, desc: 'Installer Acrobat Pro.' });
      tkt(m, { id: v.tk + 5, subject: 'Internet - coupé dans toute l’entreprise', requester: upName(v.u2), priority: 'Critique', status: 'Nouveau', desc: 'Plus aucun site, sur aucun PC.' });
    }).el;
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Commence par ton ticket en cours : mets-le en pause, avec une note.')) return;
    if (e.type === 'nj-comment' && e.id === v.tk && e.priv) st.note = true;
    if (e.type === 'nj-ticket-saved' && e.id === v.tk) { if (e.status === 'En pause') { if (st.note) { st.pause = true; S.coach('✓ En pause, avec la note. Maintenant, l’urgence !'); } else S.coach('En pause, mais sans note : le collègue (ou toi demain) ne saura pas où tu en étais. Ajoute une note privée.'); } else if (e.status === 'En attente retour client') S.coach('On n’attend pas la personne : c’est toi qui mets de côté. Statut « En pause ».'); }
    if (e.type === 'nj-assign' && e.id === v.tk + 5) st.mine = true;
    if (e.type === 'nj-ticket-saved' && e.id === v.tk + 5 && e.status === 'En cours') st.ok = true;
  },
  objectives: [openNj(),
    saveObj((v) => `Ticket ${v.tk} (Acrobat) : note privée « où j’en suis », et statut « En pause ».`, (v) => v.tk, (e, v, st) => e.status === 'En pause' && !!st.note, 'Note privée « Téléchargé, pas encore installé » + statut « En pause » › Enregistrer.', ['Écris la note dans « Ajouter un commentaire » (🔒 Privé).', 'Statut « En pause », puis Enregistrer.']),
    assignObj((v) => `Attribue-toi le ticket critique (${v.tk + 5}).`, (v) => v.tk + 5, 'Ticket « Internet - coupé » › « M’attribuer ».'),
    saveObj((v) => 'Passe le ticket critique « En cours ».', (v) => v.tk + 5, (e) => e.status === 'En cours', 'Statut « En cours » › Enregistrer.')],
  lesson: () => ['Une urgence Critique passe devant.', 'L’autre ticket : « En pause » avec une note privée.', 'On prend l’urgence : « M’attribuer » puis « En cours ».'],
  flemme: () => 'Pause + note sur l’installation ; on prend l’urgence.',
});

// ========== 5. Mes tickets et les non attribués ==========
const attribuer = mission({
  id: 'support-z3-attribuer', island: 'support', zone: 3, n: 5, minutes: 10,
  title: 'Personne ne s’en occupe ?',
  words: ['ticket'],
  variant: () => svVariant(),
  ticket: () => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Support › Organisation', subject: 'Des tickets orphelins', message: 'Des tickets n’ont personne dessus. Va dans « Tickets non attribués », prends les deux plus prioritaires, puis vérifie qu’ils sont bien dans « Mes tickets ».', short: 'S’attribuer les deux tickets non attribués les plus prioritaires.', solved: 'Plus de ticket orphelin important.' }),
  intro: () => '🧭 Un ticket sans technicien, c’est un ticket que tout le monde croit pris par quelqu’un d’autre. On regarde « Tickets non attribués » chaque matin, et on prend les plus prioritaires.',
  schema: (v, st) => flow([['❔', 'Non attribués', ''], ['✋', 'M’attribuer', `${st.n || 0}/2`], ['📋', 'Mes tickets', st.mine ? 'vérifié' : '']], (st.n >= 2 ? 1 : 0) + (st.mine ? 1 : 0)),
  kid: () => 'Un ticket non attribué n’appartient à personne : chacun pense qu’un collègue s’en charge. En cliquant « M’attribuer », on montre à l’équipe qu’on le prend. On commence par les plus prioritaires.',
  compare: () => [
    ['🙋', 'M’attribuer', 'Bouton du ticket : mon nom s’affiche comme responsable.'],
    ['❔', 'Non attribués', 'La liste des tickets sans responsable. À surveiller plusieurs fois par jour.'],
    ['📋', 'Mes tickets', 'La liste de ceux dont je suis responsable.'],
  ],
  paths: () => [PATH_NJ, { goal: 'Voir les tickets orphelins', clic: ['Gestion des tickets', 'tableau « Tickets non attribués »'], raccourci: ['Tableau de bord', 'carte « Tickets » (Non attribués)', 'Gestion des tickets'] }],
  notes: () => [GRID],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({ n: 0, got: {} }),
  sim(v, S) {
    return desk(v, S, (m) => {
      tkt(m, { id: v.tk, subject: 'Écran - deuxième écran non détecté', requester: upName(v.u), priority: 'Basse' });
      tkt(m, { id: v.tk + 1, subject: 'Imprimante compta - hors ligne', requester: upName(v.u2), priority: 'Haute', desc: 'Toute la compta, paies du jour.' });
      tkt(m, { id: v.tk + 2, subject: 'Session - compte verrouillé', requester: upName(v.u3), priority: 'Moyenne' });
      tkt(m, { id: v.tk + 3, subject: 'Teams - micro grésille', requester: upName(v.u), priority: 'Basse', assignee: 'Sam Durand' });
    }).el;
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Gestion des tickets › « Tickets non attribués ».')) return;
    if (e.type === 'nj-assign') { if (e.id === v.tk) S.coach('Celui-là est en priorité Basse : il y en a de plus prioritaires.'); else if (!st.got[e.id]) { st.got[e.id] = true; st.n++; S.coach(`✓ Pris (${st.n}).`); } }
    if (e.type === 'nj-board' && e.board === 'mine' && st.n >= 2) { st.mine = true; S.coach('Les voilà dans « Mes tickets » : tout le monde sait que tu t’en occupes.'); }
  },
  objectives: [openNj(), { text: 'Ouvre le tableau « Tickets non attribués ».', solution: 'Gestion des tickets › « Tickets non attribués ».', hints: ['Menu 🎫.', 'Le tableau « Tickets non attribués ».'], done: (e) => e.type === 'nj-board' && e.board === 'unassigned' },
    assignObj((v) => 'Attribue-toi le plus prioritaire.', (v) => v.tk + 1, 'L’imprimante compta (Haute) › « M’attribuer ».'),
    assignObj((v) => 'Puis le suivant.', (v) => v.tk + 2, 'La session verrouillée (Moyenne) › « M’attribuer ».'),
    { text: 'Vérifie dans « Mes tickets ».', solution: 'Gestion des tickets › « Mes tickets ».', hints: ['Les tableaux à gauche.', '« Mes tickets ».'], done: (e, v, st) => e.type === 'nj-board' && e.board === 'mine' && st.n >= 2 }],
  lesson: () => ['Chaque matin : « Tickets non attribués ».', 'On prend les plus prioritaires : « M’attribuer ».', '« Mes tickets » : ma liste à moi.'],
  flemme: () => 'Non attribués → M’attribuer les plus prioritaires.',
});

// ========== 6. 👑 La file du lundi ==========
const boss = mission({
  id: 'support-z3-boss', island: 'support', zone: 3, n: 6, minutes: 15, boss: true,
  title: 'La file du lundi',
  words: ['priorite', 'statut', 'sla'],
  variant: () => svVariant(),
  ticket: () => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Support › File', subject: 'Organise ton lundi', message: 'Lundi 8 h 30. Mets les tickets dans l’ordre où tu vas les traiter, prends le premier (à toi, « En cours », bonne priorité), et relance celui qui dort.', short: 'Ordonner la file, prendre le plus urgent, relancer le dormeur.', solved: 'Ton lundi est organisé.' }),
  intro: () => '🧭 Tout ce qu’on a vu : la grille, « M’attribuer », « En cours », et la relance des tickets qui dorment.',
  schema: (v, st) => flow([['🚦', 'Ordre', st.order ? '✓' : ''], ['✋', 'Le plus urgent', st.mine && st.run ? '✓' : ''], ['✉️', 'Relance', st.pub ? '✓' : '']], (st.order ? 0 : -1) + (st.mine && st.run ? 1 : 0) + (st.pub ? 1 : 0)),
  kid: () => 'Gérer une file, c’est trois réflexes : classer par priorité, prendre les plus urgents, relancer ceux qui n’avancent plus. Le tableau de bord aide à voir les tickets oubliés.',
  compare: () => [
    ['🚦', 'La grille', GRID],
    ['😴', 'Le ticket oublié', '« Sans changement depuis 3 jours » : on relance.'],
  ],
  paths: () => [PATH_NJ, PATH_BOARD],
  notes: () => [GRID],
  memo: () => GRID,
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => {
      tkt(m, { id: v.tk, subject: 'Serveur de fichiers - lent pour tout le monde', requester: upName(v.u), priority: 'Moyenne', desc: 'Ouvrir un fichier prend 2 minutes, pour tous.' });
      tkt(m, { id: v.tk + 1, subject: 'Clavier - touche Entrée dure', requester: upName(v.u2), priority: 'Basse' });
      tkt(m, { id: v.tk + 2, subject: 'Scanner - n’envoie plus vers le dossier', requester: upName(v.u3), status: 'En attente retour client', age: 5, assignee: ME });
      tkt(m, { id: v.tk + 3, subject: 'Session - mot de passe expiré', requester: upName(v.u2), priority: 'Moyenne' });
    });
    const ex = exercises(S, [{ id: 'order', kind: 'order', title: '🚦 Dans quel ordre ?', items: ['Serveur de fichiers lent pour tout le monde', 'Mot de passe expiré (une personne bloquée)', 'Touche Entrée dure (gênant, pas bloquant)'], labels: { top: 'En premier', bottom: 'En dernier' } }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Commence par le ticket qui touche tout le monde.')) return;
    if (e.type === 'ex-done' && e.id === 'order') st.order = true;
    if (e.type === 'nj-assign' && e.id === v.tk) st.mine = true;
    if (e.type === 'nj-ticket-saved' && e.id === v.tk) { if (e.status === 'En cours' && ['Critique', 'Haute'].includes(e.priority)) st.run = true; else S.coach('Pour celui-ci : « En cours », et une priorité qui dit que tout le monde est gêné.'); }
    if (e.type === 'nj-comment' && e.id === v.tk + 2 && !e.priv) st.pub = true;
  },
  objectives: [exObj('order', 'Mets les tickets dans l’ordre.', 'Serveur (tous) → mot de passe (une personne bloquée) → clavier.'), openNj(),
    assignObj((v) => `Attribue-toi le ticket du serveur de fichiers (${v.tk}).`, (v) => v.tk, 'Ticket « Serveur de fichiers - lent » › « M’attribuer ».'),
    saveObj((v) => 'Passe-le « En cours », avec une priorité juste (tout le monde est gêné).', (v) => v.tk, (e) => e.status === 'En cours' && ['Critique', 'Haute'].includes(e.priority), 'Statut « En cours », priorité Critique (ou au moins Haute) › Enregistrer.', ['Tout le monde est gêné : la priorité monte.', 'Statut « En cours ».']),
    { text: 'Relance le ticket qui dort par un message public.', solution: 'Tableau « Sans changement depuis 3 jours » › le scanner › « ✉️ Public » › Enregistrer.', hints: ['Le tableau « Sans changement depuis 3 jours ».', 'Un commentaire « ✉️ Public ».'], done: (e, v) => e.type === 'nj-comment' && e.id === v.tk + 2 && !e.priv }],
  lesson: () => ['On ordonne la file avec la grille.', 'On prend le premier : M’attribuer, En cours, bonne priorité.', 'On relance les tickets qui dorment.'],
  flemme: () => 'Serveur d’abord, puis mot de passe, puis clavier ; relance du dormeur.',
});

export const SUPPORT_Z3 = [file, relance, grade, critique, attribuer, boss];
