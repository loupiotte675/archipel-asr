// Île Support · Zone 1 · Bien prendre un ticket (NinjaOne › Gestion des tickets) : créer un ticket propre,
// le bon client et le bon PC, public ou privé, le bon statut, les doublons, et le boss « trois appels en dix minutes ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { exObj } from './telephonie-common.js';
import { h } from '../ui.js';
import { SAM, PATH_NJ, PATH_DEV, PATH_TK, svVariant, njModel, njDesk, openNj, njCoach, devObj, devCoach, newTkObj, tkCoach, tkt, flow, saveObj, de2, upName, goodSubject } from './support-common.js';

const desk = (v, S, mod) => njDesk({ S, v, model: njModel(v, mod) });
const cat = 'Support › Tickets';
const SUBJ = 'Objet court : « élément - symptôme » (ex. « Imprimante compta - hors ligne »). Pas de nom de personne, pas de phrase.';
// Ce qui ne va pas dans un objet de ticket (pour le conseil).
function subjectTip(s, v) {
  if (v.users.some((u) => s.toLowerCase().includes(u.first.toLowerCase()))) return 'Pas de nom de personne dans l’objet : il est déjà dans « Demandeur ».';
  if (s.length > 70) return 'Objet trop long : garde-le court, le détail va dans la description.';
  if (!/\s[-–]\s/.test(s)) return 'L’objet suit la forme « élément - symptôme », avec un tiret entouré d’espaces. Ex. « Imprimante compta - hors ligne ».';
  return '';
}
const createdOk = (check = () => true) => (e, v, st) => e.type === 'nj-ticket-created' && e.ok && goodSubject(e.subject) && !subjectTip(e.subject, v) && check(e, v, st);
function createCoach(e, v, st, S, extra) {
  if (e.type !== 'nj-ticket-created' || !e.ok) return false;
  const tip = subjectTip(e.subject, v) || extra?.(e, v, st) || '';
  S.coach(tip ? `Ticket créé, mais : ${tip} Ouvre-le et corrige, ou recommence un ticket propre.` : `Ticket #${e.id} créé ✓ Propre et clair.`);
  return true;
}

// ========== 1. Créer un ticket depuis un appel ==========
const creer = mission({
  id: 'support-z1-creer', island: 'support', zone: 1, n: 1, minutes: 11,
  title: 'Créer un ticket depuis un appel',
  words: ['ticket', 'descpublique'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: `${v.u.full} (au téléphone)`, service: v.u.service, host: v.u.host, category: 'Appel entrant', subject: '(pas encore de ticket)', message: `« Bonjour, c’est ${v.u.first}, du service ${v.u.service}. L’imprimante de notre service n’imprime plus rien depuis ce matin, elle affiche « Hors ligne » sur mon PC. On a des factures à sortir… »`, short: 'Créer le ticket de cet appel dans NinjaOne.', solved: 'L’appel est noté dans un ticket propre.' }),
  intro: () => '🧭 Un appel = un ticket, tout de suite, pendant qu’on a la personne au téléphone. Même si on règle le problème en 2 minutes.',
  schema: (v, st) => flow([['📞', v.u.first, 'appelle'], ['🎫', 'Nouveau ticket', 'objet, client, description'], ['✅', 'Créé', st.ok ? 'propre' : '…']], st.ok ? 2 : 0),
  kid: () => 'On crée le ticket pendant l’appel, pas après. Les informations sont fraîches et le délai commence à compter. Un bon objet se comprend dans une liste de 50 tickets, sans ouvrir la fiche.',
  compare: () => [
    ['🏷️', 'L’objet', '« élément - symptôme » : « Imprimante compta - hors ligne ». Court.'],
    ['🏢', 'Organisation + emplacement', 'Le client et le site concernés.'],
    ['📝', 'Description publique', 'Ce qui a été signalé, en phrases simples : le client la reçoit.'],
  ],
  paths: () => [PATH_NJ, PATH_TK],
  notes: () => [SUBJ, 'Organisation et Emplacement sont obligatoires. Le demandeur : choisi dans la liste, jamais deviné.'],
  memo: () => SUBJ,
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  sim(v, S) { return desk(v, S).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Voici NinjaOne. Crée le ticket.')) return;
    if (tkCoach(e, v, st, S)) return;
    if (e.type === 'nj-ticket-new') { S.coach(`${SUBJ} Puis l’organisation (Entreprise), l’emplacement, le demandeur (${upName(v.u)}) et la description.`); return; }
    if (createCoach(e, v, st, S, (x) => (x.requester !== upName(v.u) ? `le demandeur est ${upName(v.u)}.` : ''))) st.ok = createdOk()(e, v, st) && e.requester === upName(v.u);
  },
  objectives: [openNj(), newTkObj(), { text: 'Remplis et crée le ticket : objet « élément - symptôme », organisation, emplacement, demandeur, description.', solution: (v) => `Objet « Imprimante ${v.u.service.toLowerCase()} - hors ligne », Entreprise, Siège, ${upName(v.u)}, une phrase de description, puis Créer.`, hints: ['Un objet court avec un tiret : ce qui est en panne - ce qu’il fait.', (v) => `Demandeur : ${upName(v.u)}. Description : ce que la personne a dit, simplement.`], done: createdOk((e, v) => e.requester === upName(v.u)) }],
  quizzes: [{ after: 2, q: () => 'Lequel est un bon objet de ticket ?', options: () => [{ t: 'Imprimante compta - hors ligne', ok: true, f: 'Oui : l’élément, un tiret, le symptôme.' }, { t: 'Problème urgent !!!', f: 'Non : on ne sait pas de quoi il s’agit.' }, { t: 'Julie n’arrive pas à imprimer ses factures depuis ce matin', f: 'Trop long, et le nom est déjà dans « Demandeur ».' }] }],
  lesson: () => ['Un appel = un ticket, tout de suite.', 'Objet : « élément - symptôme », court, sans nom.', 'Organisation, emplacement, demandeur, description.'],
  flemme: () => 'Ticket : « Imprimante compta - hors ligne », client, demandeur, description.',
});

// ========== 2. Le bon client, le bon PC ==========
const client = mission({
  id: 'support-z1-client', island: 'support', zone: 1, n: 2, minutes: 11,
  title: 'Le bon client, le bon PC',
  words: ['ticket', 'rmm'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: `${v.u.full} (au téléphone)`, service: v.u.service, host: '(elle ne sait pas)', category: 'Appel entrant', subject: '(pas encore de ticket)', message: `« Allô, c’est ${v.u.first}. Mon PC est super lent depuis la mise à jour d’hier. Le nom de mon PC ? Aucune idée, désolé ! »`, short: 'Trouver le PC de la personne, puis créer le ticket depuis sa fiche.', solved: 'Le ticket est rattaché au bon PC.' }),
  intro: () => '🧭 Les gens ne connaissent jamais le nom de leur PC. Pas grave : NinjaOne le retrouve avec leur nom. On crée ensuite le ticket DEPUIS la fiche du PC : l’appareil est rempli tout seul.',
  schema: (v, st) => flow([['👤', v.u.first, 'ne connaît pas son PC'], ['🔎', 'NinjaOne', 'retrouve le PC'], ['🎫', 'Ticket', 'avec le bon appareil']], st.ok ? 2 : st.dev ? 1 : 0),
  kid: () => 'Les gens connaissent rarement le nom de leur PC. Dans NinjaOne, on cherche leur nom, et on trouve la fiche du PC. En créant le ticket depuis cette fiche, l’appareil est déjà rempli. Un ticket relié au mauvais PC fait perdre du temps à tout le monde.',
  compare: () => [
    ['🔎', 'La recherche', 'En haut de NinjaOne : on tape le nom de la personne.'],
    ['💻', 'L’appareil', 'Le nom exact du PC, visible sur sa fiche.'],
    ['👤', 'Le demandeur', 'Choisi dans la liste, jamais deviné.'],
  ],
  paths: () => [PATH_NJ, PATH_DEV, { goal: 'Créer le ticket depuis le PC', clic: ['fiche du PC', 'onglet « Tickets »', '＋ Créer un ticket'], raccourci: ['fiche du PC', 'onglet « Tickets »', '＋ Créer un ticket'] }],
  notes: () => ['La colonne « Dernier utilisateur » de la liste des appareils dit qui utilise le PC.', SUBJ],
  memo: () => SUBJ,
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return desk(v, S).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) { st.dev = true; S.coach('Le voilà ! Onglet « Tickets » de la fiche, puis « ＋ Créer un ticket » : l’appareil sera déjà rempli.'); return; }
    if (tkCoach(e, v, st, S)) return;
    if (createCoach(e, v, st, S, (x) => (x.device !== v.u.id ? `l’appareil doit être ${v.u.host}.` : x.requester !== upName(v.u) ? `le demandeur est ${upName(v.u)}.` : ''))) st.ok = true;
  },
  objectives: [openNj(), devObj(), { text: (v) => `Crée le ticket depuis la fiche du PC : appareil ${v.u.host}, demandeur ${upName(v.u)}.`, solution: (v) => `Onglet « Tickets » › ＋ Créer un ticket › objet « PC - lent après mise à jour », demandeur ${upName(v.u)}, description, Créer.`, hints: ['Onglet « Tickets » de la fiche du PC.', 'Objet court, demandeur dans la liste, une phrase de description.'], done: createdOk((e, v) => e.device === v.u.id && e.requester === upName(v.u)) }],
  lesson: () => ['On retrouve le PC avec le nom de la personne.', 'Créer le ticket depuis la fiche remplit l’appareil.', 'Le demandeur se choisit dans la liste.'],
  flemme: () => 'Recherche par le nom → fiche du PC → onglet Tickets → ＋.',
});

// ========== 3. Public ou privé ? ==========
const prive = mission({
  id: 'support-z1-prive', island: 'support', zone: 1, n: 3, minutes: 10,
  title: 'Public ou privé ?',
  words: ['noteprivee', 'descpublique'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: `Ticket ${v.tk}`, category: cat, subject: 'Ce que le client lit', message: `J’ai redémarré le spouleur sur ${v.u.host} pour le ticket ${v.tk}. Ajoute deux commentaires : une note PRIVÉE pour l’équipe (le technique), et un message PUBLIC pour ${v.u.first} (simple).`, short: 'Une note privée technique, un message public simple.', solved: 'Chacun lit ce qui le concerne.' }),
  intro: () => '🧭 Dans un ticket, deux sortes de texte : PUBLIC (le client le reçoit par e-mail) et PRIVÉ (fond jaune, seulement l’équipe). Par défaut, NinjaOne met « Privé ».',
  schema: (v, st) => flow([['🔒', 'Note privée', 'l’équipe'], ['✉️', 'Public', 'le client'], ['✅', 'Les deux', st.pub && st.priv ? 'faits' : '…']], (st.priv ? 0 : -1) + (st.pub ? 1 : 0) + (st.pub && st.priv ? 1 : 0)),
  kid: () => 'Un commentaire public est envoyé à l’utilisateur. Une note privée reste entre techniciens. On met le détail technique en privé et une phrase simple en public. L’erreur à éviter : envoyer au client une remarque interne ou une information sensible.',
  compare: () => [
    ['✉️', 'Public', 'Simple, poli, sans mot technique. La personne le reçoit par mail.'],
    ['🔒', 'Privé', 'Le détail pour l’équipe : chemin exact, adresse IP, matériel.'],
  ],
  paths: () => [PATH_NJ, { goal: 'Ajouter un commentaire', clic: ['le ticket', 'Privé ou Public', 'écrire', 'Enregistrer'], raccourci: ['le ticket', 'Privé ou Public', 'écrire', 'Enregistrer'] }],
  notes: () => ['Jamais d’adresse IP, de nom de serveur ou de mot de passe dans un texte public.', 'Un commentaire public part tout de suite par e-mail : relis-toi.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Imprimante accueil - impressions bloquées', requester: upName(v.u), device: v.u.id, status: 'En cours', assignee: 'Alex Dumont', desc: 'Les impressions restent bloquées.' }));
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '✉️ ou 🔒 ?', cats: [{ id: 'pub', label: '✉️ Public (le client)' }, { id: 'priv', label: '🔒 Privé (l’équipe)' }], items: [
      { t: 'Vos impressions fonctionnent de nouveau.', cat: 'pub', why: 'Simple et utile pour le client.' }, { t: 'Spouleur redémarré via NinjaOne › Outils › Services.', cat: 'priv', why: 'Le chemin technique : pour l’équipe.' },
      { t: `IP de l’imprimante : ${v.net}.40`, cat: 'priv', why: 'Jamais d’IP en public.' }, { t: 'Pouvez-vous me confirmer que tout va bien ?', cat: 'pub', why: 'Une question au client.' },
      { t: 'Le pilote date de 2019, à mettre à jour.', cat: 'priv', why: 'Le technique reste privé.' }, { t: 'Nous passerons demain à 10 h pour remplacer le câble.', cat: 'pub', why: 'Le client doit le savoir.' },
      { t: 'Utilisateur pas très patient au téléphone.', cat: 'priv', why: 'Et même en privé : reste toujours respectueux, le client pourrait le lire un jour.' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (e.type === 'nj-comment' && e.id === v.tk) {
      const tech = /\d+\.\d+\.\d+\.\d+|PC-|spouleur|spooler|service|outils/i.test(e.text);
      if (e.priv) { st.priv = true; S.coach(tech ? 'Note privée ✓ L’équipe saura ce qui a été fait, avec le chemin.' : 'Note privée ✓ La prochaine fois, mets le détail technique (le chemin exact).'); }
      else if (tech) S.coach('⚠️ Ce message public contient du technique (IP, nom de PC, service). Le client n’en a pas besoin : garde ça pour la note privée.');
      else { st.pub = true; S.coach('Message public ✓ Simple et clair pour le client.'); }
    }
  },
  objectives: [exObj('sort', 'Range les 7 phrases : public ou privé.', 'Le technique en privé ; ce qui sert au client en public.'), openNj(),
    { text: (v) => `Ajoute une note PRIVÉE au ticket ${v.tk} : ce qui a été fait, avec le chemin.`, solution: 'Ticket › « 🔒 Privé » › « Spouleur redémarré via Outils › Services » › Enregistrer.', hints: ['Le bouton « 🔒 Privé » est choisi par défaut.', 'Écris le chemin exact, puis Enregistrer.'], done: (e, v) => e.type === 'nj-comment' && e.id === v.tk && e.priv },
    { text: (v) => `Ajoute un message PUBLIC simple pour ${v.u.first}.`, solution: 'Ticket › « ✉️ Public » › « Vos impressions fonctionnent de nouveau. » › Enregistrer.', hints: ['Touche « ✉️ Public » avant d’écrire.', 'Une phrase simple, sans IP ni nom de PC.'], done: (e, v) => e.type === 'nj-comment' && e.id === v.tk && !e.priv && !/\d+\.\d+\.\d+\.\d+|PC-|spouleur|spooler|service|outils/i.test(e.text) }],
  lesson: () => ['Public = le client le reçoit par e-mail : simple.', 'Privé = l’équipe : le technique, le chemin exact.', 'Jamais d’IP ni de mot de passe en public.'],
  flemme: () => 'Privé : le technique. Public : une phrase simple.',
});

// ========== 4. Le bon statut ==========
const statut = mission({
  id: 'support-z1-statut', island: 'support', zone: 1, n: 4, minutes: 10,
  title: 'Le bon statut',
  words: ['statut'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: `Ticket ${v.tk}`, category: cat, subject: 'En attente de quoi ?', message: `Sur le ticket ${v.tk}, tu as demandé à ${v.u.first} de redémarrer son PC et de te rappeler. Mets le bon statut pour que tout le monde comprenne qu’on attend sa réponse.`, short: 'Mettre le statut « En attente retour client ».', solved: 'Le statut dit où on en est.' }),
  intro: () => '🧭 Le statut dit en un mot où en est le ticket. Il change pendant la vie du ticket : Nouveau → En cours → (En attente / En pause) → Résolu → Fermé.',
  schema: (v, st) => flow([['🆕', 'Nouveau', 'personne dessus'], ['🛠️', 'En cours', 'quelqu’un travaille'], ['⏳', 'En attente', 'on attend le client'], ['✅', 'Résolu', 'réglé'], ['🔒', 'Fermé', 'archivé']], st.ok ? 2 : 1),
  kid: () => 'Le statut dit où en est le ticket et qui doit agir. Il sert à toute l’équipe et au calcul des délais. Un ticket resté « En cours » alors qu’on attend une réponse du client fausse tout : on croit que quelqu’un travaille dessus.',
  compare: () => [
    ['🛠️', 'En cours', 'Un technicien s’en occupe.'],
    ['⏳', 'En attente retour client', 'On a besoin d’une réponse de la personne pour continuer.'],
    ['⏸️', 'En pause', 'On l’a mis de côté pour une urgence.'],
    ['✅', 'Résolu', 'Le problème est réglé. « Fermé » vient après, automatiquement.'],
  ],
  paths: () => [PATH_NJ, { goal: 'Changer le statut', clic: ['le ticket', 'liste « Statut »', 'Enregistrer'], raccourci: ['le ticket', 'liste « Statut »', 'Enregistrer'] }],
  notes: () => ['« Résolu » quand c’est réglé ; jamais « Fermé » directement (le client doit pouvoir répondre).', '« En attente retour client » arrête souvent le chrono du SLA : on n’attend pas pour rien.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'PC - écran noir au démarrage', requester: upName(v.u), device: v.u.id, status: 'En cours', assignee: 'Alex Dumont' }));
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🏷️ Quel statut ?', questions: [
      { q: 'Tu viens de prendre le ticket et tu commences à chercher :', options: [{ t: 'En cours', ok: true, f: 'Oui : quelqu’un travaille dessus.' }, { t: 'Nouveau', f: 'Non : « Nouveau », c’est quand personne ne l’a encore pris.' }, { t: 'Résolu', f: 'Non, rien n’est réglé.' }] },
      { q: 'C’est réparé, l’utilisateur a confirmé :', options: [{ t: 'Résolu', ok: true, f: 'Oui. « Fermé » viendra après, tout seul.' }, { t: 'Fermé', f: 'Non : jamais « Fermé » directement. On met « Résolu ».' }] },
      { q: 'Une panne critique arrive, tu laisses ce ticket de côté :', options: [{ t: 'En pause', ok: true, f: 'Oui : on le reprendra après l’urgence.' }, { t: 'En attente retour client', f: 'Non : on n’attend pas le client, c’est toi qui as mis de côté.' }] }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (e.type === 'nj-ticket-saved' && e.id === v.tk) { if (e.status === 'En attente retour client') { st.ok = true; S.coach('✓ Tout le monde voit qu’on attend la réponse de l’utilisateur.'); } else if (e.status === 'Fermé') S.coach('Jamais « Fermé » directement ! Et ici, rien n’est réglé : on attend une réponse.'); else S.coach(`« ${e.status} » ? Qui doit agir maintenant : toi, ou l’utilisateur ?`); }
  },
  objectives: [openNj(), saveObj((v) => `Ticket ${v.tk} : mets le statut qui dit qu’on attend ${v.u.first}.`, (v) => v.tk, (e) => e.status === 'En attente retour client', '« En attente retour client », puis Enregistrer.', ['C’est à l’utilisateur d’agir (redémarrer, rappeler).', 'Le statut « En attente retour client ».']), exObj('q', 'Réponds aux trois questions.', 'En cours · Résolu · En pause.')],
  lesson: () => ['Le statut dit où en est le ticket.', '« En attente retour client » : c’est au client d’agir.', '« Résolu », jamais « Fermé » directement.'],
  flemme: () => 'On attend le client = « En attente retour client ».',
});

// ========== 5. Déjà signalé ? ==========
const doublon = mission({
  id: 'support-z1-doublon', island: 'support', zone: 1, n: 5, minutes: 10,
  title: 'Déjà signalé ?',
  words: ['ticket'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: `${v.u2.full} (au téléphone)`, service: v.u2.service, host: v.u2.host, category: 'Appel entrant', subject: '(pas encore de ticket)', message: `« Bonjour, ${v.u2.first} à l’appareil. Le copieur du 1er étage affiche « bourrage » et plus personne ne peut imprimer. »`, short: 'Chercher si le ticket existe déjà, et le compléter au lieu d’en créer un deuxième.', solved: 'Pas de doublon : un seul ticket pour un seul problème.' }),
  intro: () => '🧭 Avant de créer un ticket, on regarde s’il existe déjà. Un problème = un seul ticket. Sinon deux techniciens travaillent sur la même panne sans le savoir.',
  schema: (v, st) => flow([['📞', v.u2.first, 'appelle'], ['🔎', 'Tickets ouverts', 'déjà signalé ?'], ['🎫', `Ticket ${v.tk}`, st.ok ? 'complété' : 'existe']], st.ok ? 2 : st.seen ? 1 : 0),
  kid: () => 'Quand une panne touche plusieurs personnes, plusieurs appels arrivent pour la même cause. On garde un seul ticket et on y ajoute chaque nouvel appel. Deux tickets pour une panne, c’est deux techniciens qui travaillent sur la même chose.',
  compare: () => [
    ['🎫', 'Le ticket existant', 'On le cherche dans la liste avant d’en créer un.'],
    ['📝', 'La note ajoutée', 'Qui a appelé, à quelle heure, même symptôme.'],
  ],
  paths: () => [PATH_NJ, { goal: 'Voir les tickets ouverts', clic: ['menu « Gestion des tickets »', 'Tous les tickets ouverts'], raccourci: ['Tableau de bord', 'carte « Tickets »'] }],
  notes: () => ['Un doublon : deux tickets pour la même panne. On l’évite en regardant d’abord la liste.', 'On note dans le ticket existant que d’autres personnes sont touchées : ça peut changer la priorité.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return desk(v, S, (m) => { tkt(m, { id: v.tk, subject: 'Copieur 1er étage - bourrage papier', requester: upName(v.u), status: 'En cours', assignee: 'Sam Durand', desc: 'Le copieur affiche « bourrage » depuis 9 h.' }); tkt(m, { id: v.tk + 4, subject: 'Écran - pixel mort', requester: upName(v.u3), priority: 'Basse' }); }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Avant de créer quoi que ce soit : regarde la liste des tickets ouverts.')) return;
    if (e.type === 'nj-ticket-new') { S.coach('Attends ! As-tu regardé si ce copieur a déjà un ticket ? Annuler, puis regarde la liste.'); return; }
    if (e.type === 'nj-ticket-created' && e.ok) { S.coach(`Oups : ça fait un doublon du ticket ${v.tk}. On complète l’existant à la place.`); return; }
    if (e.type === 'nj-ticket-open' && e.id === v.tk) { st.seen = true; S.coach('Le voilà : même copieur, même panne. Ajoute une note : une autre personne est touchée.'); }
    if (e.type === 'nj-comment' && e.id === v.tk) st.ok = true;
  },
  objectives: [openNj(), { text: 'Trouve le ticket qui existe déjà pour ce copieur.', solution: (v) => `Gestion des tickets › ticket ${v.tk} « Copieur 1er étage - bourrage papier ».`, hints: ['Menu 🎫 « Gestion des tickets ».', 'Cherche « Copieur » dans la liste.'], done: (e, v) => e.type === 'nj-ticket-open' && e.id === v.tk },
    { text: (v) => `Ajoute un commentaire : ${v.u2.first} est aussi touché(e).`, solution: (v) => `Commentaire privé « 2e appel : ${v.u2.first} (${v.u2.service}) aussi bloqué(e) » › Enregistrer.`, hints: ['Dans le ticket : « Ajouter un commentaire ».', 'Note qui a appelé et que plusieurs personnes sont bloquées.'], done: (e, v) => e.type === 'nj-comment' && e.id === v.tk && e.text.length >= 8 }],
  quizzes: [{ after: 2, q: () => 'Plusieurs personnes sont touchées : que peut-on changer aussi ?', options: () => [{ t: 'La priorité (l’impact grandit)', ok: true, f: 'Oui : plus de monde touché = impact plus grand.' }, { t: 'Rien', f: 'L’impact a grandi : la priorité peut monter.' }] }],
  lesson: () => ['On regarde la liste avant de créer.', 'Un problème = un seul ticket.', 'On complète l’existant : qui d’autre est touché.'],
  flemme: () => 'Déjà un ticket ? On le complète, pas de doublon.',
});

// ========== 6. 👑 Trois appels en dix minutes ==========
const boss = mission({
  id: 'support-z1-boss', island: 'support', zone: 1, n: 6, minutes: 15, boss: true,
  title: 'Trois appels en dix minutes',
  words: ['ticket', 'priorite'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: 'Trois appels', service: 'Support', host: 'NinjaOne', category: 'Appels entrants', subject: 'Trois tickets à créer', message: `1) ${v.u.full} : « Mon Outlook se ferme tout seul, je ne peux plus envoyer d’e-mails. » 2) ${v.u2.full} : « Toute notre équipe n’a plus accès au dossier partagé, on est bloqués. » 3) ${v.u3.full} : « Pourriez-vous m’installer Acrobat Pro la semaine prochaine ? »`, short: 'Trois tickets propres, avec la bonne priorité.', solved: 'Trois tickets propres.' }),
  intro: () => '🧭 Trois tickets à créer : pour chacun, un objet « élément - symptôme », le bon demandeur, le bon type et la bonne priorité.',
  schema: (v, st) => flow([['📞', v.u.first, 'Outlook'], ['📞', v.u2.first, 'dossier partagé'], ['📞', v.u3.first, 'Acrobat']], -1 + Object.keys(st.ok || {}).length),
  kid: () => 'Trois appels de suite, trois tickets à créer vite et bien. Pour chacun : un objet clair, le bon type et la bonne priorité. Si on attend la fin des appels pour écrire, on mélange les informations.',
  compare: () => [
    ['🏷️', 'Objet', '« élément - symptôme »'],
    ['🚦', 'Priorité', 'une personne bloquée = Moyenne · un service = Haute · peut attendre = Basse'],
    ['📅', 'Type', 'Demande de service pour une installation prévue.'],
  ],
  paths: () => [PATH_NJ, PATH_TK],
  notes: () => [SUBJ, 'Une personne bloquée = Moyenne · un service bloqué = Haute · ça peut attendre = Basse.'],
  memo: () => 'Une personne bloquée = Moyenne · un service = Haute · peut attendre = Basse (et Type « Demande de service »).',
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({ ok: {} }),
  sim(v, S) { return desk(v, S).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Trois tickets à créer. Commence par le plus urgent !')) return;
    if (e.type === 'nj-ticket-created' && !e.ok) { S.coach(`NinjaOne refuse : ${e.err}`); return; }
    if (e.type !== 'nj-ticket-created') return;
    const tip = subjectTip(e.subject, v);
    const who = [v.u, v.u2, v.u3].findIndex((u) => upName(u) === e.requester);
    if (who < 0) return S.coach('Ticket créé, mais sans le bon demandeur : choisis la personne qui a appelé.');
    const want = [['Moyenne', 'PROBLEM'], ['Haute', 'PROBLEM'], ['Basse', 'SERVICE_REQUEST']][who];
    if (e.ttype !== want[1]) return S.coach(want[1] === 'PROBLEM' ? 'Ticket créé, mais c’est une panne : Type « Problème (incident) ».' : 'Ticket créé, mais rien n’est cassé : Type « Demande de service ».');
    if (tip) return S.coach(`Ticket ${de2([v.u, v.u2, v.u3][who].first)} créé, mais : ${tip}`);
    if (e.priority !== want[0]) return S.coach(`Ticket créé, mais la priorité « ${e.priority} » ne va pas. Combien de personnes, et est-ce bloquant ?`);
    st.ok[who] = true; S.coach(`✓ Ticket ${de2([v.u, v.u2, v.u3][who].first)} propre (${Object.keys(st.ok).length}/3).`);
  },
  objectives: [openNj(),
    { text: (v) => `Ticket ${de2(v.u2.first)} (dossier partagé) : propre, priorité juste.`, solution: (v) => `« Dossier partagé - inaccessible », ${upName(v.u2)}, Problème, Haute.`, hints: ['Tout un service est bloqué.', 'Priorité Haute.'], done: createdOk((e, v) => e.requester === upName(v.u2) && e.priority === 'Haute') },
    { text: (v) => `Ticket ${de2(v.u.first)} (Outlook) : propre, priorité juste.`, solution: (v) => `« Outlook - se ferme au démarrage », ${upName(v.u)}, Problème, Moyenne.`, hints: ['Une personne bloquée.', 'Priorité Moyenne.'], done: createdOk((e, v) => e.requester === upName(v.u) && e.priority === 'Moyenne') },
    { text: (v) => `Ticket ${de2(v.u3.first)} (Acrobat) : propre, type et priorité justes.`, solution: (v) => `« Acrobat Pro - installation », ${upName(v.u3)}, Demande de service, Basse.`, hints: ['Rien n’est cassé, et c’est pour la semaine prochaine.', 'Type « Demande de service », priorité Basse.'], done: createdOk((e, v) => e.requester === upName(v.u3) && e.priority === 'Basse' && e.ttype === 'SERVICE_REQUEST') }],
  lesson: () => ['Le plus urgent d’abord : le service bloqué.', 'Chaque ticket : objet, demandeur, type, priorité.', 'Une installation prévue = Demande de service, Basse.'],
  flemme: () => 'Dossier partagé = Haute ; Outlook = Moyenne ; Acrobat = Demande, Basse.',
});

export const SUPPORT_Z1 = [creer, client, prive, statut, doublon, boss];
