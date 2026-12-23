// Île Support · Zone 6 · Escalader : quand, à qui, une note d'escalade bien écrite, l'attente du prestataire,
// l'incident majeur, et le boss « le serveur de fichiers ne répond plus ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { exObj } from './telephonie-common.js';
import { h } from '../ui.js';
import { SAM, ME, PATH_NJ, PATH_DEV, svVariant, njModel, njDesk, openNj, njCoach, devCoach, devOf, tkt, flow, saveObj, noteObj, upName } from './support-common.js';

const desk = (v, S, mod) => njDesk({ S, v, model: njModel(v, mod) });
const PATH_NOTE = { goal: 'Écrire dans un ticket', clic: ['menu « Gestion des tickets »', 'le ticket', '🔒 Privé (ou ✉️ Public)', 'Enregistrer'], raccourci: ['Tableau de bord', 'carte « Tickets »', 'le ticket', 'Enregistrer'] };
const ESC = 'Une escalade = 1) le problème, 2) ce que j’ai déjà fait, 3) les résultats, 4) ce que je soupçonne, 5) l’urgence.';
const goodEsc = (t) => t.length >= 60;
const escCoach = (e, S) => { if (e.type === 'nj-comment' && e.priv && !goodEsc(e.text)) { S.coach('Trop court pour le collègue : il doit tout comprendre sans te rappeler. Ce que tu as fait, les résultats, ce que tu soupçonnes.'); return true; } return false; };

// ========== 1. Quand escalader ? ==========
const quand = mission({
  id: 'support-z6-quand', island: 'support', zone: 6, n: 1, minutes: 10,
  title: 'Quand escalader ?',
  words: ['escalade', 'n1'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › Escalade', subject: 'Je garde ou je passe ?', message: `Trie ces demandes : celles que tu gardes, celles que tu passes au N2. Puis, dans le ticket ${v.tk} (on te demande d’ouvrir un port sur le pare-feu), écris la note privée d’escalade.`, short: 'Trier 8 cas, puis écrire une note d’escalade.', solved: 'Tu sais quand passer la main.' }),
  intro: () => '🧭 On escalade quand ça dépasse : ses DROITS (pas l’accès), son TEMPS (le SLA va sauter), ou ses COMPÉTENCES (on ne sait pas, et on risque de casser). Escalader n’est pas un échec : c’est protéger l’utilisateur.',
  schema: (v, st) => flow([['🔑', 'Mes droits ?', ''], ['⏱️', 'Mon temps ?', ''], ['🧠', 'Mes compétences ?', ''], ['⬆️', 'Sinon : N2', st.ok ? '✓' : '']], st.ok ? 3 : 2),
  kid: () => 'Escalader, c’est transmettre un ticket à un niveau plus spécialisé. On le fait quand on n’a pas les droits, pas les compétences, ou quand le délai va être dépassé. Garder trop longtemps un ticket qu’on ne sait pas résoudre pénalise l’utilisateur.',
  compare: () => [
    ['🎧', 'N1', 'Règle les cas courants : mot de passe, imprimante, accès.'],
    ['👩‍💻', 'N2 / prestataire', 'Règle ce qui est compliqué ou risqué : serveurs, réseau, réparation.'],
    ['📝', 'La note d’escalade', 'Tout ce qui a été vu et essayé, pour ne pas recommencer.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => [ESC],
  memo: () => ESC,
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Pare-feu - ouvrir un port pour un logiciel', requester: upName(v.u), status: 'En cours', assignee: ME, desc: 'L’éditeur du logiciel demande d’ouvrir le port 8443 vers internet.' }));
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🩺 ou 🏥 ?', cats: [{ id: 'k', label: '🩺 Je garde (N1)' }, { id: 'e', label: '⬆️ J’escalade' }], items: [
      { t: 'L’impression bloquée sur un PC', cat: 'k', why: 'Le spouleur, tu sais faire.' }, { t: 'Ouvrir un port sur le pare-feu', cat: 'e', why: 'Pas tes droits, et risqué pour toute l’entreprise.' },
      { t: 'Un mot de passe oublié', cat: 'k', why: 'Procédure classique du N1.' }, { t: 'Le serveur de fichiers ne répond plus', cat: 'e', why: 'Tout le monde touché, au-delà du poste.' },
      { t: 'Un disque presque plein', cat: 'k', why: 'Un script de nettoyage.' }, { t: 'Une erreur dans le logiciel métier après sa mise à jour', cat: 'e', why: 'C’est l’éditeur du logiciel qui sait.' },
      { t: 'Un programme figé', cat: 'k', why: 'Gestionnaire des tâches.' }, { t: 'Tu cherches depuis 1 heure, le SLA finit dans 30 min', cat: 'e', why: 'Ton temps est dépassé : on passe la main avant la fin du SLA.' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk} dans « Gestion des tickets ».`)) return;
    if (escCoach(e, S)) return;
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) S.coach('Public : l’utilisateur le reçoit par e-mail. La note d’escalade, c’est pour les collègues : « 🔒 Privé ».');
    if (e.type === 'nj-comment' && e.id === v.tk && e.priv && goodEsc(e.text)) { st.ok = true; S.coach('Bonne note d’escalade ✓ Le N2 pourra agir sans te rappeler.'); }
  },
  objectives: [exObj('sort', 'Range les 8 cas.', 'Au-delà de tes droits, ton temps ou tes compétences : on escalade.'), openNj(),
    noteObj((v) => `Ticket ${v.tk} : écris une note PRIVÉE d’escalade (au moins 2 phrases).`, (v) => v.tk, (e) => e.priv && goodEsc(e.text), '« Escalade N2 : l’éditeur demande d’ouvrir le port 8443 vers internet. Je n’ai pas les droits sur le pare-feu. Rien de modifié. Pas urgent : le logiciel marche sans. »', ['Gestion des tickets › le ticket du pare-feu.', ESC])],
  lesson: () => ['On escalade au-delà de ses droits, son temps ou ses compétences.', 'Escalader, c’est protéger l’utilisateur.', 'La note d’escalade : privée et complète.'],
  flemme: () => 'Droits, temps, compétences : sinon N2.',
});

// ========== 2. À qui ? ==========
const aqui = mission({
  id: 'support-z6-aqui', island: 'support', zone: 6, n: 2, minutes: 9,
  title: 'À qui passer la main ?',
  words: ['escalade'],
  variant: () => svVariant(),
  ticket: () => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › Escalade', subject: 'Le bon interlocuteur', message: 'Escalader, oui, mais à qui ? Relie chaque problème à la bonne personne. Puis passe le ticket du logiciel métier en « En attente prestataire ».', short: 'Relier problème et interlocuteur, puis le bon statut.', solved: 'Chaque problème va au bon endroit.' }),
  intro: () => '🧭 N2 RÉSEAU : serveurs, pare-feu, Wi-Fi, droits. OPÉRATEUR : la ligne internet, la fibre, les numéros de téléphone. ÉDITEUR : son logiciel. FABRICANT / PRESTATAIRE : le matériel sous garantie, les imprimantes en location.',
  schema: () => flow([['🧑‍💻', 'N2', 'réseau, serveurs'], ['📡', 'Opérateur', 'internet, téléphone'], ['📦', 'Éditeur', 'son logiciel'], ['🔧', 'Prestataire', 'le matériel']], 3),
  kid: () => 'Chaque type de panne a son interlocuteur. Le matériel sous garantie va au constructeur, la ligne Internet à l’opérateur, le logiciel métier à son éditeur. Se tromper fait perdre des heures. On passe ensuite le ticket « En attente prestataire ».',
  compare: () => [
    ['🔧', 'Le prestataire du matériel', 'PC, imprimante, serveur sous garantie ou sous contrat.'],
    ['📡', 'L’opérateur', 'La ligne Internet ou téléphonique. On lui donne la référence du contrat.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => ['« En attente prestataire » : le ticket attend quelqu’un d’extérieur. Le SLA ne compte plus contre toi.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Logiciel compta - erreur après mise à jour', requester: upName(v.u), status: 'En cours', assignee: ME, desc: 'Message « Erreur 0x80 base introuvable » depuis la mise à jour d’hier.' }));
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🔗 Qui appeler ?', cats: [{ id: 'n2', label: '🧑‍💻 N2 réseau' }, { id: 'op', label: '📡 Opérateur' }, { id: 'ed', label: '📦 Éditeur' }, { id: 'pr', label: '🔧 Prestataire matériel' }], items: [
      { t: 'La fibre du siège est coupée', cat: 'op', why: 'La ligne appartient à l’opérateur.' }, { t: 'Les numéros de téléphone ne sonnent plus', cat: 'op', why: 'Les lignes téléphoniques : l’opérateur.' },
      { t: 'Le logiciel de compta plante après sa mise à jour', cat: 'ed', why: 'L’éditeur connaît son logiciel.' }, { t: 'Le logiciel de paie affiche une erreur inconnue', cat: 'ed', why: 'L’éditeur.' },
      { t: 'Le serveur de fichiers ne répond plus', cat: 'n2', why: 'Les serveurs : le N2.' }, { t: 'Il faut créer un nouveau Wi-Fi invité', cat: 'n2', why: 'Le réseau : le N2.' },
      { t: 'Le copieur en location fait des traces', cat: 'pr', why: 'Le prestataire du copieur.' }, { t: 'Un PC sous garantie ne s’allume plus', cat: 'pr', why: 'Le fabricant, sous garantie.' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (e.type === 'nj-ticket-saved' && e.id === v.tk && e.status !== 'En attente prestataire') S.coach(`« ${e.status} » ? Le ticket attend l’éditeur : « En attente prestataire ».`);
  },
  objectives: [exObj('sort', 'Relie chaque problème au bon interlocuteur.', 'Ligne, téléphone = opérateur ; logiciel = éditeur ; serveurs = N2 ; matériel = prestataire.'), openNj(),
    saveObj((v) => `Passe le ticket ${v.tk} en « En attente prestataire ».`, (v) => v.tk, (e) => e.status === 'En attente prestataire', 'Ticket › Statut « En attente prestataire » › Enregistrer.')],
  lesson: () => ['Réseau, serveurs : N2.', 'Ligne, téléphone : opérateur.', 'Logiciel : éditeur ; matériel : prestataire.'],
  flemme: () => 'Le bon interlocuteur, puis « En attente prestataire ».',
});

// ========== 3. Une escalade bien écrite ==========
const note = mission({
  id: 'support-z6-note', island: 'support', zone: 6, n: 3, minutes: 11,
  title: 'Une escalade bien écrite',
  words: ['escalade', 'noteprivee'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › Escalade', subject: 'La lettre au N2', message: `Le PC ${v.u.host} perd le réseau plusieurs fois par jour. Tu as : redémarré le PC, changé le câble, testé une autre prise (même souci). Choisis la meilleure note, puis écris la tienne dans le ticket ${v.tk}.`, short: 'Choisir la meilleure note, puis l’écrire.', solved: 'Le N2 sait tout sans te rappeler.' }),
  intro: () => `🧭 ${ESC} Le collègue doit pouvoir reprendre sans rien te demander.`,
  schema: (v, st) => flow([['❓', 'Le problème', ''], ['🛠️', 'Déjà fait', ''], ['📊', 'Résultats', ''], ['🔎', 'Piste', st.ok ? '✓' : '']], st.ok ? 3 : 1),
  kid: () => 'Une bonne note d’escalade permet au collègue de continuer sans rien redemander. Elle contient le problème, ce qui a été fait, les résultats, la piste et l’urgence. Une note vide oblige à tout recommencer, et à rappeler l’utilisateur.',
  compare: () => [
    ['✅', 'Note utile', '« Session impossible depuis 9 h. Compte non verrouillé. Même erreur sur un 2e PC. Piste : profil. »'],
    ['❌', '« Ça marche pas »', 'Aucune information : le collègue repart de zéro.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => [ESC],
  memo: () => ESC,
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Réseau - coupures plusieurs fois par jour', requester: upName(v.u), device: v.u.id, status: 'En cours', assignee: ME, desc: 'Le réseau se coupe 3 ou 4 fois par jour, quelques minutes.' }));
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '✉️ La meilleure note', questions: [{ q: 'Laquelle envoyer au N2 ?', options: [
      { t: `Coupures réseau sur ${v.u.host}, 3-4 fois par jour. Fait : redémarrage, câble changé, autre prise testée : même souci. Piste : le port du switch ? Une personne bloquée, Moyenne.`, ok: true, f: 'Parfait : problème, actions, résultats, piste, urgence.' },
      { t: 'Le réseau marche pas chez elle, tu peux regarder ?', f: 'Le N2 va devoir tout redemander.' },
      { t: 'URGENT !!! Elle est furieuse, il faut tout changer.', f: 'Aucun fait, et l’urgence n’est pas justifiée.' }] }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (escCoach(e, S)) return;
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) S.coach('Cette note est pour les collègues : « 🔒 Privé ».');
    if (e.type === 'nj-comment' && e.id === v.tk && e.priv && goodEsc(e.text)) st.ok = true;
  },
  objectives: [exObj('q', 'Choisis la meilleure note.', 'Celle qui dit le problème, ce qui est fait, les résultats et la piste.'), openNj(),
    noteObj((v) => `Écris ta note PRIVÉE d’escalade dans le ticket ${v.tk}.`, (v) => v.tk, (e) => e.priv && goodEsc(e.text), 'Problème · déjà fait · résultats · piste · urgence.', ['« 🔒 Privé » (c’est le choix par défaut).', ESC])],
  lesson: () => [ESC, 'Le collègue reprend sans te rappeler.'],
  flemme: () => 'Problème, fait, résultats, piste, urgence.',
});

// ========== 4. En attente du prestataire ==========
const attente = mission({
  id: 'support-z6-attente', island: 'support', zone: 6, n: 4, minutes: 10,
  title: 'En attente du prestataire',
  words: ['statut', 'descpublique'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Support › Suivi', subject: 'Le copieur attend le technicien', message: `Le prestataire du copieur passe demain matin. Dans le ticket ${v.tk} : préviens ${v.u.first} (commentaire public, avec le délai) et mets le bon statut.`, short: 'Prévenir l’utilisateur avec un délai, statut « En attente prestataire ».', solved: 'L’utilisateur sait quand ce sera réparé.' }),
  intro: () => '🧭 Quand on attend quelqu’un d’extérieur : 1) le statut « En attente prestataire », 2) on PRÉVIENT l’utilisateur, avec un délai, 3) on relance si le délai passe.',
  schema: (v, st) => flow([['✉️', 'Prévenir', st.pub ? '✓' : ''], ['⏸️', 'En attente', st.wait ? '✓' : ''], ['🔁', 'Relancer', 'si ça traîne']], st.wait && st.pub ? 1 : st.pub ? 0 : -1),
  kid: () => 'Quand un prestataire doit intervenir, l’utilisateur ne voit plus rien se passer. On lui écrit ce qui est prévu et pour quand, puis on met le ticket en attente. Sans nouvelle, il rappelle ou crée un deuxième ticket.',
  compare: () => [
    ['📅', 'Le délai', '« Le technicien passe mardi matin » : une date, même approximative.'],
    ['🤐', 'Le silence', 'La première cause de mécontentement et de rappels.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => ['Un message public = un e-mail chez l’utilisateur.', 'Le délai : « demain matin », « jeudi ».'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Copieur 2e étage - traces sur les copies', requester: upName(v.u), status: 'En cours', assignee: ME, desc: 'Toutes les copies ont une trace noire.' })).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) { if (!/demain|matin|jeudi|lundi|mardi|mercredi|vendredi|\bh\b|\d/i.test(e.text)) S.coach('Il manque le délai : quand le technicien passe-t-il ? (« demain matin »)'); else { st.pub = true; S.coach('Prévenu(e), avec le délai ✓'); } }
    if (e.type === 'nj-ticket-saved' && e.id === v.tk) { if (e.status === 'En attente prestataire') st.wait = true; else if (e.status !== 'En cours') S.coach(`« ${e.status} » ? On attend le prestataire du copieur.`); }
  },
  objectives: [openNj(),
    noteObj((v) => `Préviens ${v.u.first} : commentaire PUBLIC avec le délai.`, (v) => v.tk, (e) => !e.priv && /demain|matin|jeudi|lundi|mardi|mercredi|vendredi|\d/i.test(e.text), '« Bonjour, le technicien du copieur passe demain matin. Je vous tiens au courant. »', ['« ✉️ Public ».', 'Avec le délai : « demain matin ».']),
    saveObj((v) => `Statut du ticket ${v.tk} : « En attente prestataire ».`, (v) => v.tk, (e) => e.status === 'En attente prestataire', 'Statut « En attente prestataire » › Enregistrer.')],
  quizzes: [{ after: 2, q: () => 'Demain midi, le technicien n’est pas venu. Que fais-tu ?', options: () => [{ t: 'Je relance le prestataire et je préviens l’utilisateur', ok: true, f: 'Oui : on ne laisse pas un ticket dormir.' }, { t: 'J’attends sans rien dire', f: 'Non : on relance, et on tient l’utilisateur au courant.' }] }],
  lesson: () => ['On prévient l’utilisateur, avec un délai.', 'Statut « En attente prestataire ».', 'Si le délai passe : on relance.'],
  flemme: () => 'Public avec délai, puis « En attente prestataire ».',
});

// ========== 5. L'incident majeur ==========
const majeur = mission({
  id: 'support-z6-majeur', island: 'support', zone: 6, n: 5, minutes: 12,
  title: 'L’incident majeur',
  words: ['incidentmajeur'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: 'Plusieurs utilisateurs', service: 'Toute l’entreprise', host: 'messagerie', category: 'Incident', subject: 'La messagerie ne marche pour personne', message: `Trois tickets en 5 minutes : personne ne reçoit d’e-mail. Range les étapes, puis dans le ticket principal (${v.tk}) : priorité Critique, et un message public pour tout le monde.`, short: 'Les étapes de l’incident majeur, un ticket principal, un message.', solved: 'Tout le monde sait ce qui se passe.' }),
  intro: () => '🧭 Incident MAJEUR : beaucoup de monde touché. 1) prévenir le chef tout de suite, 2) UN ticket principal (les autres y sont liés), 3) escalader, 4) un message à tous, 5) des nouvelles régulières.',
  schema: (v, st) => flow([['📣', 'Le chef', 'tout de suite'], ['🎫', '1 ticket', 'principal'], ['🔴', 'Critique', st.crit ? '✓' : ''], ['✉️', 'Message', st.pub ? '✓' : '']], st.pub && st.crit ? 3 : st.crit ? 2 : 1),
  kid: () => 'Un incident majeur touche toute l’entreprise ou un service vital. On suit une procédure : une personne coordonne, un seul ticket principal regroupe tout, un seul message informe tout le monde. Si chacun agit de son côté, la panne dure plus longtemps.',
  compare: () => [
    ['🚨', 'Incident majeur', 'Panne très étendue. Priorité Critique.'],
    ['🎫', 'Le ticket principal', 'Les autres tickets de la même panne y sont rattachés.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => ['Les autres tickets sont « liés » au principal : on ne traite pas 20 fois la même panne.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => { tkt(m, { id: v.tk, subject: 'Messagerie - aucun e-mail reçu', requester: upName(v.u), assignee: ME, status: 'En cours' }); tkt(m, { id: v.tk + 1, subject: 'Outlook ne reçoit plus rien', requester: upName(v.u2) }); tkt(m, { id: v.tk + 2, subject: 'Mail en panne ?', requester: upName(v.u3) }); });
    const ex = exercises(S, [{ id: 'order', kind: 'order', title: '🚨 Dans l’ordre', items: ['Prévenir le chef d’équipe', 'Choisir un ticket principal', 'Escalader au N2', 'Envoyer un message à tous', 'Donner des nouvelles régulières'] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket principal ${v.tk}.`)) return;
    if (e.type === 'nj-ticket-saved' && e.id === v.tk && e.priority === 'Critique') st.crit = true;
    if (e.type === 'nj-ticket-saved' && e.id !== v.tk) S.coach(`On travaille dans UN ticket principal : le ${v.tk}.`);
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) { st.pub = true; S.coach('Tout le monde est prévenu ✓ Pense à donner des nouvelles régulièrement.'); }
  },
  objectives: [exObj('order', 'Range les étapes.', 'Chef, ticket principal, N2, message, nouvelles.'), openNj(),
    saveObj((v) => `Ticket ${v.tk} : priorité « Critique ».`, (v) => v.tk, (e) => e.priority === 'Critique', 'Priorité « Critique » › Enregistrer.'),
    noteObj((v) => `Ticket ${v.tk} : un message PUBLIC clair pour tout le monde.`, (v) => v.tk, (e) => !e.priv, '« La messagerie est en panne pour tous. Nous y travaillons, prochaine information à 11 h. »', ['« ✉️ Public ».', 'Ce qui se passe, qu’on s’en occupe, quand la prochaine nouvelle.'])],
  lesson: () => ['Incident majeur : prévenir le chef tout de suite.', 'Un seul ticket principal.', 'Un message à tous, puis des nouvelles régulières.'],
  flemme: () => 'Chef, ticket principal Critique, message à tous.',
});

// ========== 6. 👑 Le serveur de fichiers ne répond plus ==========
const boss = mission({
  id: 'support-z6-boss', island: 'support', zone: 6, n: 6, minutes: 15, boss: true,
  title: 'Le serveur de fichiers ne répond plus',
  words: ['escalade', 'incidentmajeur'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: 'Plusieurs utilisateurs', service: 'Toute l’entreprise', host: 'SRV-FICHIERS', category: 'Incident', subject: 'Plus accès aux dossiers partagés', message: `Personne n’ouvre plus les dossiers partagés. Vérifie le serveur SRV-FICHIERS dans NinjaOne, puis dans le ticket ${v.tk} : priorité Critique, note privée d’escalade, message public, et le statut d’attente.`, short: 'Constater, escalader, prévenir, attendre.', solved: 'L’incident est escaladé proprement, tout le monde est au courant.' }),
  intro: () => '🧭 Tout ce qu’on a vu : constater (le serveur est hors ligne), escalader avec une note complète, prévenir tout le monde, mettre le bon statut.',
  schema: (v, st) => flow([['🖥️', 'SRV-FICHIERS', st.seen ? 'hors ligne' : '?'], ['⬆️', 'Escalade', st.esc ? '✓' : ''], ['✉️', 'Message', st.pub ? '✓' : ''], ['⏸️', 'En attente', st.wait ? '✓' : '']], [st.seen, st.esc, st.pub, st.wait].filter(Boolean).length - 1, st.seen && !st.esc ? 0 : -1),
  kid: () => 'Un serveur de fichiers arrêté bloque tout le monde. Le rôle du N1 est de constater, de créer le ticket en Critique, d’écrire une note claire au N2 et d’informer les utilisateurs. Il ne redémarre pas un serveur sans autorisation.',
  compare: () => [
    ['🔎', 'Constater', 'La fiche du serveur : hors ligne depuis quand ?'],
    ['⬆️', 'Escalader', ESC],
    ['✉️', 'Prévenir', 'Ce qui se passe, qui s’en occupe, quand la prochaine nouvelle.'],
  ],
  paths: () => [PATH_NJ, { ...PATH_DEV, goal: 'Trouver le serveur', raccourci: ['la recherche en haut', 'SRV-FICHIERS', 'Entrée'] }, PATH_NOTE],
  notes: () => ['Un serveur, ce n’est pas le N1 : on escalade.', ESC],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    return desk(v, S, (m) => {
      const s = m.devices.find((d) => d.id === 's1'); s.online = false; s.lastSeen = 'aujourd’hui 08:52'; s.wol = false;
      tkt(m, { id: v.tk, subject: 'Partages - plus d’accès aux dossiers', requester: upName(v.u), assignee: ME, status: 'En cours' }); tkt(m, { id: v.tk + 1, subject: 'Lecteur S: introuvable', requester: upName(v.u2) });
    }).el;
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Commence par la fiche du serveur SRV-FICHIERS.')) return;
    if (e.type === 'nj-device' && e.id === 's1') { st.seen = true; S.coach('Hors ligne depuis 08:52. Wake on LAN ne répond pas : c’est pour le N2. Va au ticket.'); return; }
    if (devCoach(e, v, st, S, { id: 's1', first: 'SRV-FICHIERS' })) return;
    if (escCoach(e, S)) return;
    if (e.type === 'nj-comment' && e.id === v.tk && e.priv && goodEsc(e.text)) st.esc = true;
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) st.pub = true;
    if (e.type === 'nj-ticket-saved' && e.id === v.tk && e.status === 'En attente prestataire') st.wait = true;
  },
  objectives: [openNj(),
    { text: 'Ouvre la fiche du serveur SRV-FICHIERS.', solution: (v) => (v.route === 'clic' ? 'Menu « Appareils » › SRV-FICHIERS.' : 'Recherche en haut : SRV-FICHIERS, Entrée.'), hints: ['Les appareils de NinjaOne.', 'SRV-FICHIERS.'], done: (e) => e.type === 'nj-device' && e.id === 's1' },
    saveObj((v) => `Ticket ${v.tk} : priorité « Critique ».`, (v) => v.tk, (e) => e.priority === 'Critique', 'Priorité « Critique » › Enregistrer.'),
    noteObj((v) => `Ticket ${v.tk} : note PRIVÉE d’escalade complète.`, (v) => v.tk, (e) => e.priv && goodEsc(e.text), '« SRV-FICHIERS hors ligne depuis 08:52 dans NinjaOne. Wake on LAN sans réponse. Tous les partages inaccessibles. Critique : toute l’entreprise. »', [ESC, 'L’heure, ce que tu as essayé, combien de personnes.']),
    noteObj((v) => `Ticket ${v.tk} : message PUBLIC pour prévenir.`, (v) => v.tk, (e) => !e.priv, '« Les dossiers partagés sont inaccessibles pour tous. L’équipe réseau s’en occupe. Prochaine information à 10 h. »'),
    saveObj((v) => `Ticket ${v.tk} : statut « En attente prestataire ».`, (v) => v.tk, (e) => e.status === 'En attente prestataire', 'Statut « En attente prestataire » (ici : le N2) › Enregistrer.')],
  lesson: () => ['Constater d’abord, dans NinjaOne.', 'Escalader avec une note complète.', 'Prévenir tout le monde, puis le bon statut.'],
  flemme: () => 'Constater, Critique, note N2, message, attente.',
});

export const SUPPORT_Z6 = [quand, aqui, note, attente, majeur, boss];
