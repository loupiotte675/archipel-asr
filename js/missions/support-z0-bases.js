// Île Support · Zone 0 · Les bases : le ticket, incident ou demande, la priorité, le SLA, N1/N2/N3 et le RMM,
// et le boss « Lundi 8 h 30 ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { exObj } from './telephonie-common.js';
import { h } from '../ui.js';
import { SAM, PATH_NJ, PATH_DEV, svVariant, njModel, njDesk, openNj, njCoach, devObj, devCoach, devOf, tkt, flow, saveObj, de2, upName } from './support-common.js';

const sv = (mod) => (v) => njModel(v, mod);
const desk = (v, S, mod) => njDesk({ S, v, model: njModel(v, mod) });
const PATH_TKO = { goal: 'Ouvrir un ticket', clic: ['menu « Gestion des tickets »', 'le ticket dans la liste'], raccourci: ['Tableau de bord', 'carte « Tickets » › la liste'] };

// ========== 1. Le ticket ==========
const ticket = mission({
  id: 'support-z0-ticket', island: 'support', zone: 0, n: 1, minutes: 9,
  title: 'Le bon de réparation',
  words: ['ticket', 'rmm'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › Support', subject: 'Lire un ticket', message: `Bienvenue au support ! Ouvre NinjaOne et lis le ticket n° ${v.tk}. Dis-moi qui l’a demandé, sur quel PC, et ce qui ne va pas.`, short: 'Ouvrir le ticket dans NinjaOne et le lire.', solved: 'Tu sais lire un ticket.' }),
  intro: () => '🧭 Au support, tout passe par un TICKET : la fiche d’une demande. On y note qui, quoi, sur quel appareil, ce qui a été fait.',
  schema: (v, st) => flow([['👤', v.u.first, 'appelle'], ['🎫', `Ticket ${v.tk}`, 'la fiche'], ['🧑‍🔧', 'Toi', 'technicien'], ['✅', 'Résolu', 'et noté']], st.read ? 2 : 0),
  kid: () => 'Un ticket est la fiche d’une demande : qui, sur quel appareil, quel problème, ce qui a été fait. Il est enregistré dans un outil, ici NinjaOne. Un collègue peut ainsi reprendre le dossier sans rappeler la personne. Une demande sans ticket est vite oubliée.',
  compare: () => [
    ['🧾', 'Le ticket', 'Une fiche numérotée. On y suit la demande du début à la fin.'],
    ['👤', 'Le demandeur', 'La personne qui signale le problème. C’est elle qui reçoit les réponses.'],
    ['💻', 'L’appareil', 'Le PC concerné. Il relie le ticket à son historique.'],
    ['🛰️', 'NinjaOne (RMM)', 'RMM = outil de surveillance et de gestion à distance. Il montre tous les PC et contient les tickets.'],
  ],
  paths: () => [PATH_NJ, PATH_TKO],
  notes: () => ['Un ticket sans demandeur ni appareil, personne ne sait qui rappeler ni quel PC regarder.', 'NinjaOne range les tickets dans « Gestion des tickets » (menu de gauche).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Messagerie - Outlook ne s’ouvre plus', requester: upName(v.u), device: v.u.id, desc: `Outlook se ferme tout seul au démarrage depuis ce matin. ${v.u.first} ne reçoit plus ses e-mails.`, priority: 'Moyenne' }));
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '🔎 Ce que dit le ticket', questions: [
      { q: 'Le demandeur (prénom) :', a: [v.u.first, v.u.full, upName(v.u)], ph: 'Prénom', why: 'Ligne « Demandeur » du ticket.' },
      { q: 'Le PC concerné :', a: [v.u.host], ph: 'PC-…', why: 'Ligne « Appareil ».' },
      { q: 'Le logiciel qui ne marche pas :', a: ['outlook', 'messagerie'], ph: 'nom du logiciel', why: 'L’objet du ticket, avant le tiret.' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Voici NinjaOne. Le menu de gauche : « Gestion des tickets » (🎫).')) return;
    if (e.type === 'nj-ticket-open' && e.id === v.tk) { st.read = true; S.coach('Lis les lignes : Demandeur, Appareil, et l’objet « élément - symptôme ».'); }
  },
  objectives: [openNj(), { text: (v) => `Ouvre le ticket n° ${v.tk}.`, solution: 'Menu « Gestion des tickets » › le ticket.', hints: ['Le menu de gauche : 🎫 « Gestion des tickets ».', 'Touche la ligne du ticket.'], done: (e, v) => e.type === 'nj-ticket-open' && e.id === v.tk }, exObj('ask', 'Note ce que dit le ticket.', (v) => `${v.u.first} · ${v.u.host} · Outlook`)],
  quizzes: [{ after: 2, q: () => 'Pourquoi tout noter dans le ticket, même un petit dépannage ?', options: () => [{ t: 'Pour que le collègue de demain sache ce qui a été fait', ok: true, f: 'Oui : le ticket, c’est la mémoire de l’équipe.' }, { t: 'Pour faire joli', f: 'Non : sans trace, on refait tout deux fois.' }, { t: 'Ce n’est pas utile', f: 'Si ! Sans trace, la même panne se cherche deux fois.' }] }],
  lesson: () => ['Un ticket = la fiche d’une demande : qui, quoi, quel appareil.', 'Dans NinjaOne : menu « Gestion des tickets ».', 'Tout ce qu’on fait se note dans le ticket.'],
  flemme: () => 'Ticket = demandeur, appareil, problème, suivi.',
});

// ========== 2. Incident ou demande ? ==========
const type = mission({
  id: 'support-z0-type', island: 'support', zone: 0, n: 2, minutes: 9,
  title: 'La panne ou la révision ?',
  words: ['incident', 'demande'],
  variant: () => svVariant(),
  ticket: () => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › Support', subject: 'Incident ou demande ?', message: 'Dans NinjaOne, chaque ticket a un « Type » : Problème (incident) ou Demande de service. Range les appels de ce matin, puis regarde le type des tickets ouverts.', short: 'Trier 10 appels : incident ou demande.', solved: 'Tu sais distinguer un incident d’une demande.' }),
  intro: () => '🧭 Un INCIDENT : quelque chose marchait et ne marche plus. Une DEMANDE : tout marche, mais on veut quelque chose de nouveau.',
  schema: (v, st) => flow([['💥', 'Incident', 'ça ne marche plus'], ['🛠️', 'Réparer', 'vite'], ['📝', 'Demande', 'nouveau besoin'], ['📅', 'Planifier', 'à prévoir']], st.ok ? 3 : -1),
  kid: () => 'Un incident, c’est quelque chose qui marchait et qui ne marche plus : il faut rétablir vite. Une demande de service, c’est un besoin nouveau, comme un logiciel ou un accès : on la planifie. Se tromper de type fausse les délais et les priorités.',
  compare: () => [
    ['💥', 'Incident (Problème)', 'Ça marchait, ça ne marche plus. Exemple : l’imprimante est hors ligne.'],
    ['📅', 'Demande de service', 'Un besoin nouveau. Exemple : installer un logiciel, créer un compte.'],
  ],
  paths: () => [PATH_NJ, PATH_TKO],
  notes: () => ['Dans NinjaOne, le champ « Type » : « Problème (incident) » ou « Demande de service ».', 'Un incident passe souvent avant une demande.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  sim(v, S) {
    const d = desk(v, S, (m) => { tkt(m, { id: v.tk, subject: 'Imprimante compta - bourrage papier', type: 'PROBLEM', requester: upName(v.u) }); tkt(m, { id: v.tk + 1, subject: 'Nouvel arrivant - créer le compte et le PC', type: 'SERVICE_REQUEST', requester: upName(v.u2), priority: 'Basse' }); });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '💥 ou 📅 ?', cats: [{ id: 'inc', label: '💥 Incident' }, { id: 'dem', label: '📅 Demande' }], items: [
      { t: 'Le PC ne s’allume plus', cat: 'inc', why: 'Il marchait hier : c’est une panne.' }, { t: 'Installer Adobe Acrobat pour un nouveau besoin', cat: 'dem', why: 'Rien n’est cassé : c’est un nouveau besoin.' },
      { t: 'Plus d’internet à l’accueil', cat: 'inc', why: 'Ça marchait, ça ne marche plus.' }, { t: 'Créer le compte d’un nouvel arrivant', cat: 'dem', why: 'On prévoit l’arrivée : c’est une demande.' },
      { t: 'Le mot de passe est bloqué', cat: 'inc', why: 'La personne ne peut plus travailler : c’est une panne.' }, { t: 'Un deuxième écran pour la compta', cat: 'dem', why: 'Un nouvel équipement, ça se prévoit.' },
      { t: 'L’imprimante affiche « bourrage »', cat: 'inc', why: 'Elle imprimait, elle n’imprime plus.' }, { t: 'Donner l’accès au dossier RH', cat: 'dem', why: 'Un nouveau droit, demandé (et validé par le chef).' },
      { t: 'Outlook se ferme tout seul', cat: 'inc', why: 'Un logiciel qui plante = incident.' }, { t: 'Déménager un poste dans un autre bureau', cat: 'dem', why: 'Rien n’est en panne : on le planifie.' }] },
    { id: 'q', kind: 'choose', title: '🎫 Dans NinjaOne', questions: [{ q: 'Le ticket « Nouvel arrivant - créer le compte et le PC » a quel type ?', options: [{ t: 'Demande de service', ok: true, f: 'Oui : regarde la ligne « Type » du ticket.' }, { t: 'Problème (incident)', f: 'Ouvre le ticket et lis la ligne « Type ».' }] }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) { if (njCoach(e, v, st, S, 'Voici NinjaOne. Ouvre « Gestion des tickets » et regarde les deux tickets.')) return; if (e.type === 'ex-done' && e.id === 'sort') st.ok = true; },
  objectives: [openNj(), { text: 'Ouvre le ticket du nouvel arrivant et lis son « Type ».', solution: 'Gestion des tickets › « Nouvel arrivant… ».', hints: ['Menu 🎫 « Gestion des tickets ».', 'Le 2e ticket de la liste.'], done: (e, v) => e.type === 'nj-ticket-open' && e.id === v.tk + 1 }, exObj('sort', 'Range les 10 appels.', 'Ça marchait et ça ne marche plus = incident ; un nouveau besoin = demande.'), exObj('q', 'Réponds à la question.', 'Demande de service.')],
  lesson: () => ['Incident = ça marchait, ça ne marche plus.', 'Demande = un nouveau besoin, on le prévoit.', 'NinjaOne : champ « Type » du ticket.'],
  flemme: () => 'Panne = incident ; nouveau besoin = demande.',
});

// ========== 3. Impact × urgence = priorité ==========
const prio = mission({
  id: 'support-z0-priorite', island: 'support', zone: 0, n: 3, minutes: 11,
  title: 'Le tri des urgences',
  words: ['priorite', 'impact', 'urgence'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Logiciel › Comptabilité', subject: 'Plus personne ne peut ouvrir le logiciel de compta', message: `Bonjour, depuis 9 h, aucun de nous (tout le service ${v.u.service}) ne peut ouvrir le logiciel. On doit faire les paies aujourd’hui !`, short: 'Calculer la priorité, puis la mettre dans le ticket.', solved: 'Le ticket a la bonne priorité.' }),
  intro: () => '🧭 La priorité ne se devine pas : on la CALCULE avec deux questions. Combien de personnes sont touchées (l’impact) ? Est-ce que ça bloque le travail (l’urgence) ?',
  schema: (v, st) => flow([['👥', 'Impact', 'combien de personnes ?'], ['⏱️', 'Urgence', 'bloqué ?'], ['🚦', 'Priorité', st.ok ? 'Haute' : '?']], st.ok ? 2 : 1),
  kid: () => 'On ne traite pas les tickets dans l’ordre d’arrivée. On regarde combien de personnes sont touchées (l’impact) et si le travail est bloqué (l’urgence). Les deux ensemble donnent la priorité.',
  compare: () => [
    ['👥', 'Impact', 'Combien de personnes sont touchées : une, un service, toute l’entreprise.'],
    ['⏱️', 'Urgence', 'Est-ce que ça peut attendre, ou est-ce que le travail est arrêté ?'],
    ['🚦', 'Priorité', 'Le résultat des deux : Basse, Moyenne, Haute, Critique. Champ du ticket.'],
  ],
  paths: () => [PATH_NJ, PATH_TKO],
  notes: () => ['La grille : toute l’entreprise bloquée = Critique · un service bloqué = Haute · une personne bloquée = Moyenne · ça peut attendre = Basse.', 'Le grade de la personne ne change pas la grille : c’est l’impact qui compte.'],
  memo: () => 'Toute l’entreprise bloquée = Critique · un service bloqué = Haute · une personne bloquée = Moyenne · ça peut attendre = Basse.',
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Logiciel de compta - ne s’ouvre plus', requester: upName(v.u), device: v.u.id, priority: 'Basse', desc: `Tout le service ${v.u.service} ne peut plus ouvrir le logiciel depuis 9 h.` }));
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🚦 La grille', intro: 'Pour chaque appel : combien de personnes, et est-ce bloquant ?', cats: [{ id: 'c', label: '🔴 Critique' }, { id: 'h', label: '🟠 Haute' }, { id: 'm', label: '🟡 Moyenne' }, { id: 'b', label: '🟢 Basse' }], items: [
      { t: 'Plus d’internet dans toute l’entreprise', cat: 'c', why: 'Tout le monde est bloqué : Critique.' }, { t: 'Le serveur de fichiers est éteint, personne ne travaille', cat: 'c', why: 'Toute l’entreprise : Critique.' },
      { t: 'Toute la compta ne peut plus imprimer les paies du jour', cat: 'h', why: 'Un service entier bloqué : Haute.' }, { t: 'Le Wi-Fi de la salle de réunion ne marche plus, réunion client dans 10 min', cat: 'h', why: 'Plusieurs personnes bloquées, tout de suite.' },
      { t: 'Le PC d’une personne ne s’allume plus', cat: 'm', why: 'Une personne bloquée : Moyenne (on peut lui prêter un PC).' }, { t: 'Le directeur a oublié son mot de passe', cat: 'm', why: 'Une personne bloquée. Le grade ne change pas la grille !' },
      { t: 'Changer le fond d’écran de l’accueil', cat: 'b', why: 'Rien n’est bloqué : Basse.' }, { t: 'Installer un logiciel pour la semaine prochaine', cat: 'b', why: 'Ça peut attendre : Basse.' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Ouvre le ticket du logiciel de compta.')) return;
    if (e.type === 'nj-ticket-saved' && e.id === v.tk) { if (e.priority === 'Haute') { st.ok = true; S.coach('Haute ✓ : un service entier est bloqué.'); } else S.coach(`« ${e.priority} » ? Compte : combien de personnes (tout un service), et c’est bloquant (les paies du jour).`); }
  },
  objectives: [exObj('sort', 'Range les 8 appels dans la grille.', 'Entreprise = Critique, service = Haute, une personne = Moyenne, peut attendre = Basse.'), openNj(), saveObj((v) => `Mets la bonne priorité au ticket n° ${v.tk}, puis Enregistrer.`, (v) => v.tk, (e) => e.priority === 'Haute', 'Priorité « Haute », puis Enregistrer.', ['Tout un service, et c’est bloquant.', 'Regarde la grille dans la consigne.'])],
  quizzes: [{ after: 2, q: () => 'Le directeur appelle : son fond d’écran a changé. Quelle priorité ?', options: () => [{ t: 'Basse', ok: true, f: 'Oui : rien n’est bloqué. Le grade ne compte pas.' }, { t: 'Critique, c’est le directeur', f: 'Non : on regarde l’impact et l’urgence, pas le grade.' }] }],
  lesson: () => ['Priorité = impact (combien) × urgence (bloquant ?).', 'Un service bloqué = Haute ; toute l’entreprise = Critique.', 'Le grade ne change pas la priorité.'],
  flemme: () => 'Service entier bloqué = priorité Haute.',
});

// ========== 4. Le SLA ==========
const hr = (n) => [`${n}h`, `${n} h`, `${n}h00`, `${n} h 00`, `${n}:00`, String(n)];
const SLA = [['Critique', '30 min', '4 h'], ['Haute', '1 h', '8 h'], ['Moyenne', '4 h', '2 jours'], ['Basse', '1 jour', '5 jours']];
const sla = mission({
  id: 'support-z0-sla', island: 'support', zone: 0, n: 4, minutes: 10,
  title: 'Livré en 24 h ou remboursé',
  words: ['sla'],
  variant: () => ({ ...svVariant(), h0: [8, 9, 10][Math.floor(Math.random() * 3)] }),
  ticket: () => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › SLA', subject: 'Les délais promis', message: 'Notre contrat promet des délais à chaque client : c’est le SLA. Calcule les heures limites, puis trouve dans NinjaOne le ticket qui n’a pas bougé depuis trop longtemps.', short: 'Calculer des délais, puis trouver le ticket oublié.', solved: 'Tu sais lire un SLA.' }),
  intro: () => '🧭 Le SLA, c’est la promesse écrite dans le contrat : « on vous répond en 1 h, on règle en 8 h ». Deux délais : la RÉPONSE (on a pris le ticket) et la RÉSOLUTION (c’est réglé).',
  schema: (v, st) => flow([['🎫', 'Ticket créé', `${v.h0} h 00`], ['💬', 'Réponse', 'dans le délai'], ['✅', 'Résolution', 'dans le délai']], st.ok ? 2 : 0),
  kid: () => 'Le SLA (Service Level Agreement) est l’engagement sur les délais du support. Il fixe un temps pour répondre et un temps pour résoudre, selon la priorité. Il est écrit dans un contrat ou un accord. Un délai dépassé se voit dans les rapports et peut coûter une pénalité.',
  compare: () => [
    ['📄', 'SLA', 'Les délais promis, par écrit.'],
    ['💬', 'Délai de réponse', 'Le temps pour dire « c’est pris en charge ».'],
    ['✅', 'Délai de résolution', 'Le temps pour que ce soit réglé.'],
  ],
  paths: () => [PATH_NJ, { goal: 'Voir les tickets oubliés', clic: ['Gestion des tickets', 'tableau « Sans changement depuis 3 jours »'], raccourci: ['Gestion des tickets', 'tableau « Sans changement depuis 3 jours »'] }],
  notes: () => SLA.map(([p, r, s]) => `${p} : réponse en ${r}, résolution en ${s}.`),
  memo: () => SLA.map(([p, r, s]) => `${p} : réponse ${r} · résolution ${s}`).join(' · '),
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  sim(v, S) {
    const d = desk(v, S, (m) => { tkt(m, { id: v.tk, subject: 'Écran - clignote', requester: upName(v.u), age: 0 }); tkt(m, { id: v.tk + 7, subject: 'Scanner - n’envoie plus par e-mail', requester: upName(v.u2), age: 4, priority: 'Moyenne' }); tkt(m, { id: v.tk + 3, subject: 'Clavier - touches qui collent', requester: upName(v.u3), age: 1, priority: 'Basse' }); });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '⏱️ Les heures limites', intro: `Un ticket « Haute » arrive à ${v.h0} h 00.`, questions: [
      { q: 'Réponse au plus tard à (heure) :', a: hr(v.h0 + 1), ph: 'ex. 11h', why: 'Haute : réponse en 1 h.' },
      { q: 'Résolu au plus tard à (heure) :', a: hr(v.h0 + 8), ph: 'ex. 17h', why: 'Haute : résolution en 8 h.' }] },
    { id: 'tk', kind: 'ask', title: '🔎 Le ticket oublié', questions: [{ q: 'Numéro du ticket sans changement depuis 3 jours :', a: [String(v.tk + 7), `#${v.tk + 7}`], ph: 'n°', why: 'Gestion des tickets › tableau « Sans changement depuis 3 jours ».' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) { if (njCoach(e, v, st, S, 'Ouvre « Gestion des tickets », puis regarde les tableaux à gauche de la liste.')) return; if (e.type === 'nj-board' && e.board === 'stale') { st.ok = true; S.coach('Voilà le ticket oublié : le client attend depuis 4 jours. On le relance tout de suite !'); } },
  objectives: [exObj('ask', 'Calcule les deux heures limites.', (v) => `${v.h0 + 1} h et ${v.h0 + 8} h.`), openNj(), { text: 'Ouvre le tableau « Sans changement depuis 3 jours ».', solution: 'Gestion des tickets › « Sans changement depuis 3 jours ».', hints: ['Menu 🎫 « Gestion des tickets ».', 'Les tableaux sont au-dessus (ou à gauche) de la liste.'], done: (e) => e.type === 'nj-board' && e.board === 'stale' }, exObj('tk', 'Note le numéro du ticket oublié.', (v) => `${v.tk + 7}`)],
  lesson: () => ['SLA = la promesse du contrat.', 'Deux délais : réponse et résolution.', 'Le tableau « Sans changement depuis 3 jours » montre les oubliés.'],
  flemme: () => 'SLA = délais promis : réponse et résolution.',
});

// ========== 5. N1, N2, N3 et le RMM ==========
const niveaux = mission({
  id: 'support-z0-niveaux', island: 'support', zone: 0, n: 5, minutes: 10,
  title: 'Le généraliste et le spécialiste',
  words: ['n1', 'rmm', 'agent'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › Support', subject: 'Qui fait quoi ?', message: `Au support, il y a plusieurs niveaux. Range les tâches, puis regarde ce que NinjaOne sait du PC ${de2(v.u.first)} sans même se déplacer.`, short: 'Trier N1 / N2 / N3, puis lire la fiche d’un PC.', solved: 'Tu connais les niveaux et le RMM.' }),
  intro: () => '🧭 N1 (toi) : on répond, on règle le simple, on note. N2 : les techniciens plus pointus (serveurs, réseau). N3 : l’éditeur, le constructeur, le prestataire.',
  schema: (v, st) => flow([['🧑‍⚕️', 'N1', 'le généraliste'], ['👩‍🔬', 'N2', 'le spécialiste'], ['🏭', 'N3', 'le fabricant'], ['🛰️', 'RMM', 'voit tous les PC']], st.dev ? 3 : 0),
  kid: () => 'Le support est organisé en niveaux. Le niveau 1 (N1) prend les appels et règle le courant. Il transmet le reste au niveau 2 (N2), plus spécialisé. Le niveau 3 (N3) est souvent l’éditeur ou le constructeur. Transmettre un ticket s’appelle « escalader ».',
  compare: () => [
    ['🎧', 'N1', 'Il écoute, règle les cas courants, oriente le reste.'],
    ['👩‍💻', 'N2', 'Il gère les serveurs, le réseau, les cas compliqués.'],
    ['🏭', 'N3', 'L’éditeur du logiciel ou le constructeur du matériel.'],
    ['🛰️', 'RMM + agent', 'L’agent est un petit programme installé sur chaque PC. Il envoie l’état du PC à NinjaOne, l’outil de gestion à distance (RMM).'],
  ],
  paths: () => [PATH_NJ, PATH_DEV],
  notes: () => ['RMM = « Remote Monitoring and Management » : surveiller et gérer à distance.', 'L’agent NinjaOne est un service Windows (NinjaRMMAgent) installé sur chaque PC.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  sim(v, S) {
    const m = njModel(v);
    const d = njDesk({ S, v, model: m });
    const dev = devOf(m, v.u);
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🧑‍⚕️ Qui s’en occupe ?', cats: [{ id: '1', label: 'N1 (toi)' }, { id: '2', label: 'N2' }, { id: '3', label: 'N3' }], items: [
      { t: 'Réinitialiser un mot de passe', cat: '1', why: 'Simple et fréquent : N1.' }, { t: 'Redémarrer le spouleur d’impression', cat: '1', why: 'Une manip connue : N1.' }, { t: 'Prendre l’appel et créer le ticket', cat: '1', why: 'C’est le rôle du N1.' },
      { t: 'Réparer la réplication entre deux serveurs', cat: '2', why: 'Serveurs : N2.' }, { t: 'Changer la configuration du pare-feu', cat: '2', why: 'Réseau et sécurité : N2.' },
      { t: 'Un bug dans le logiciel de compta', cat: '3', why: 'Seul l’éditeur peut corriger son logiciel : N3.' }, { t: 'La carte mère du serveur est grillée (garantie)', cat: '3', why: 'Le constructeur : N3.' }] },
    { id: 'ask', kind: 'ask', title: '🛰️ Ce que NinjaOne sait du PC', questions: [{ q: 'Son système :', a: [dev.os, 'windows 11', 'windows 11 pro'], ph: 'Windows …', why: 'Ligne « Système » de la Vue d’ensemble.' }, { q: 'Son adresse IP :', a: [dev.ip], ph: '192.168…', why: 'Ligne « Adresse IP ».' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) { if (njCoach(e, v, st, S, 'Voici NinjaOne : il voit tous les PC où son agent est installé.')) return; if (devCoach(e, v, st, S)) return; if (e.type === 'nj-device' && e.id === v.u.id) { st.dev = true; S.coach('Tout ça sans te déplacer : c’est l’agent installé sur le PC qui le dit à NinjaOne.'); } },
  objectives: [exObj('sort', 'Range les tâches : N1, N2 ou N3.', 'Simple = N1, serveurs/réseau = N2, éditeur/constructeur = N3.'), openNj(), devObj(), exObj('ask', 'Note le système et l’adresse IP du PC.', 'La Vue d’ensemble de la fiche.')],
  lesson: () => ['N1 règle le simple et oriente ; N2 les cas pointus ; N3 l’éditeur.', 'Le RMM voit tous les PC grâce à son agent.', 'NinjaOne : menu Appareils, ou la recherche en haut.'],
  flemme: () => 'N1 → N2 → N3 ; NinjaOne voit tout grâce à l’agent.',
});

// ========== 6. 👑 Lundi 8 h 30 ==========
const boss = mission({
  id: 'support-z0-boss', island: 'support', zone: 0, n: 6, minutes: 14, boss: true,
  title: 'Lundi 8 h 30',
  words: ['priorite', 'incident'],
  variant: () => svVariant(),
  ticket: () => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Support › File du matin', subject: 'Trois tickets à trier', message: 'Lundi matin, trois tickets sont arrivés avec la priorité par défaut. Mets la bonne priorité à chacun, puis dis-moi qui doit s’en occuper.', short: 'Trois priorités à corriger, puis qui s’en occupe.', solved: 'La file du lundi est triée.' }),
  intro: () => '🧭 Pour chaque ticket : combien de personnes ? est-ce bloquant ? Puis : est-ce pour toi (N1), un N2, ou l’éditeur ?',
  schema: (v, st) => flow([['🎫', '3 tickets', 'priorité par défaut'], ['🚦', 'Priorités', `${st.n || 0}/3`], ['🧑‍⚕️', 'Qui ?', 'N1, N2, N3']], (st.n || 0) >= 3 ? 1 : 0),
  kid: () => 'Le lundi matin, plusieurs demandes arrivent ensemble. On donne à chacune une priorité, selon l’impact et l’urgence, puis le bon niveau de support. Une panne qui touche toute l’entreprise passe avant une personne bloquée.',
  compare: () => [
    ['🚦', 'Priorité', 'Impact × urgence, jamais le grade.'],
    ['🎧', 'Niveau', 'N1 le courant, N2 le compliqué, N3 l’éditeur.'],
  ],
  paths: () => [PATH_NJ, PATH_TKO],
  notes: () => ['Rappel : toute l’entreprise bloquée = Critique · un service = Haute · une personne = Moyenne · ça peut attendre = Basse.'],
  memo: () => 'Entreprise bloquée = Critique · service = Haute · une personne = Moyenne · peut attendre = Basse.',
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({ n: 0, ok: {} }),
  sim(v, S) {
    const d = desk(v, S, (m) => {
      tkt(m, { id: v.tk, subject: 'Internet - coupé pour tout le monde', requester: upName(v.u), priority: 'Basse', desc: 'Plus aucun site ne s’ouvre, sur aucun PC.' });
      tkt(m, { id: v.tk + 1, subject: 'Logo - changer celui de la signature e-mail', requester: upName(v.u2), priority: 'Basse', type: 'SERVICE_REQUEST', desc: 'Le nouveau logo pour le mois prochain.' });
      tkt(m, { id: v.tk + 2, subject: `PC - ${v.u3.first} ne peut plus ouvrir sa session`, requester: upName(v.u3), device: v.u3.id, priority: 'Basse', desc: 'Mot de passe refusé, compte verrouillé.' });
    });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🧑‍⚕️ Qui s’en occupe ?', questions: [
      { q: 'Internet coupé pour tout le monde (la box ne répond plus) :', options: [{ t: 'N1 vérifie vite, puis N2 réseau / l’opérateur', ok: true, f: 'Oui : tu fais les premiers tests, puis tu escalades.' }, { t: 'On attend que ça revienne', f: 'Non : c’est Critique, on agit tout de suite.' }] },
      { q: `La session ${de2(v.u3.first)} verrouillée :`, options: [{ t: 'N1 : toi', ok: true, f: 'Oui : déverrouiller un compte, c’est du N1.' }, { t: 'L’éditeur de Windows', f: 'Non : c’est une manip simple du N1.' }] }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Ouvre « Gestion des tickets » : trois tickets t’attendent.')) return;
    if (e.type !== 'nj-ticket-saved') return;
    const want = { [v.tk]: 'Critique', [v.tk + 1]: 'Basse', [v.tk + 2]: 'Moyenne' }[e.id];
    if (!want) return;
    if (e.priority === want) { st.ok[e.id] = true; st.n = Object.keys(st.ok).length; S.coach(`#${e.id} : ${want} ✓ (${st.n}/3)`); } else S.coach(`#${e.id} en « ${e.priority} » ? Combien de personnes, et est-ce bloquant ?`);
  },
  objectives: [openNj(),
    saveObj((v) => `Ticket n° ${v.tk} (internet) : la bonne priorité.`, (v) => v.tk, (e) => e.priority === 'Critique', 'Critique : toute l’entreprise bloquée.'),
    saveObj((v) => `Ticket n° ${v.tk + 1} (logo) : la bonne priorité.`, (v) => v.tk + 1, (e) => e.priority === 'Basse', 'Basse : ça peut attendre.'),
    saveObj((v) => `Ticket n° ${v.tk + 2} (session) : la bonne priorité.`, (v) => v.tk + 2, (e) => e.priority === 'Moyenne', 'Moyenne : une personne bloquée.'),
    exObj('q', 'Dis qui s’occupe de quoi.', 'Internet : N1 puis N2/opérateur ; la session : N1.')],
  lesson: () => ['On trie la file par impact × urgence.', 'Critique d’abord, même si c’est arrivé en dernier.', 'N1 commence, puis escalade si besoin.'],
  flemme: () => 'Internet coupé = Critique ; session = Moyenne ; logo = Basse.',
});

export const SUPPORT_Z0 = [ticket, type, prio, sla, niveaux, boss];
