// Île Microsoft 365 · Zone 4 · Outlook côté utilisateur : la boîte partagée qui n'apparaît pas, les règles, la signature,
// l'absence, l'agenda partagé, et le boss « la nouvelle assistante de direction ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { addShared, setDeleg } from '../sim/exchange.js';
import { h, flow, exObj, pick, rint, m3Variant, m3Tenant, m3Desk, m3Coach, tk, pathOf, mbox } from './m365-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => exercises(S, list).el;
const CAT = 'Outlook';
const at = (u) => `Le PC de ${u.first} (${u.host})`;
const OL_PATH = (tail) => ({ goal: 'Dans Outlook', clic: ['⊞ Démarrer', 'Outlook', 'Fichier', ...tail], raccourci: ['⊞ Windows + R', 'outlook', 'OK', 'Alt + F (Fichier)', ...tail] });
const SENDERS = [['Service paie', 'paie@entreprise.fr'], ['Agence Voyages Pro', 'resa@voyages-pro.example'], ['Newsletter Info', 'news@infolettre.example'], ['Sam Durand', 'sam.durand@entreprise.fr']];
const msgsFor = (me, extra = []) => [...SENDERS.map(([n, f], i) => ({ fromName: n, from: f, subject: ['Votre bulletin de décembre', 'Confirmation de réservation', 'Les nouveautés du mois', 'Point d’équipe lundi'][i], box: me })), ...extra];
// Ouvrir Outlook : clic = Démarrer ; raccourci = ⊞ + R › outlook.
const openObj = {
  text: (v) => (v.route === 'clic' ? 'Ouvre Outlook en cliquant (⊞ Démarrer › Outlook).' : 'Ouvre Outlook avec ⊞ Windows + R › outlook.'),
  solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Outlook.' : '⊞ Windows + R › outlook › OK.'),
  hints: [(v) => (v.route === 'clic' ? 'Outlook est dans la liste du menu Démarrer, à la lettre O.' : 'Sous le bureau : « ⊞ Windows » puis « R ».')],
  done: (e, v) => e.type === 'app-open' && e.id === 'outlook' && (v.route === 'clic' ? e.via === 'menu' : e.via === 'run'),
};
// Ouvrir le menu Fichier : clic = bouton Fichier ; raccourci = Alt + F.
const fileObj = {
  text: (v) => (v.route === 'clic' ? 'Ouvre le menu « Fichier » (le bouton bleu en haut à gauche).' : 'Ouvre le menu Fichier au clavier : Alt + F.'),
  solution: (v) => (v.route === 'clic' ? 'Bouton « Fichier ».' : 'Alt + F.'),
  hints: [(v) => (v.route === 'clic' ? 'Le premier bouton du ruban.' : 'Maintiens Alt et appuie sur F.')],
  done: (e, v) => e.type === 'o-file' && (v.route === 'clic' ? e.via === 'click' : e.via === 'key'),
};
const olCoach = (e, v, st, S) => {
  if (e.type === 'sh-start' && v.route === 'raccourci' && !st.s1) { st.s1 = true; S.coach('Aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R › outlook.'); return true; }
  if (e.type === 'sh-run-open' && v.route === 'clic' && !st.s2) { st.s2 = true; S.coach('Aujourd’hui, on clique : ⊞ Démarrer › Outlook.'); return true; }
  if (e.type === 'app-open' && e.id === 'outlook' && e.first) { S.coach(v.route === 'clic' ? 'Voici Outlook. Le bouton « Fichier » est en haut à gauche.' : 'Voici Outlook. Au clavier : Alt + F ouvre le menu Fichier.'); return true; }
  if (e.type === 'o-file' && ((v.route === 'clic') !== (e.via === 'click'))) { S.coach(v.route === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui, on clique sur « Fichier ».' : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au clavier : Alt + F.'); return true; }
  return false;
};
const olOf = (st, upn) => st.T.find(upn)?.ol || {};

// ========== 1. La boîte partagée n'apparaît pas ==========
const partagee = mission({
  id: 'm365-z4-partagee', island: 'm365', zone: 4, n: 1, minutes: 11,
  title: 'La boîte partagée invisible',
  words: ['boitepartagee'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Je ne vois pas contact@', `On m’a donné l’accès à la boîte contact@ hier, mais elle n’apparaît toujours pas dans mon Outlook.`, 'Comprendre le mappage automatique, ajouter la boîte à la main.', 'contact@ apparaît dans Outlook.', v.u2),
  intro: () => '🧭 Avec l’ACCÈS TOTAL, la boîte partagée apparaît TOUTE SEULE dans Outlook (le MAPPAGE AUTOMATIQUE), souvent après avoir fermé et rouvert Outlook, parfois jusqu’à une heure. Mais si l’accès a été donné avec le mappage automatique désactivé, elle n’arrivera jamais : on l’ajoute à la main (Fichier › Paramètres du compte › Boîtes aux lettres supplémentaires).',
  schema: (v, st) => flow([['🔓', 'Accès total', '✓'], ['🧲', 'Mappage auto', 'désactivé'], ['➕', 'Ajout à la main', st.ok ? '✓' : '']], st.ok ? 2 : 1),
  kid: () => 'Quand on donne l’accès total à une boîte, Outlook l’ajoute normalement tout seul au bout d’un moment. C’est le mappage automatique. S’il ne se fait pas, on l’ajoute à la main dans les paramètres du compte. On vérifie d’abord que le droit est bien donné.',
  compare: () => [
    ['📂', 'L’accès total', 'Le droit, donné dans Exchange. Sans lui, Outlook refuse d’ouvrir la boîte.'],
    ['🔄', 'Le mappage automatique', 'Outlook affiche la boîte seul, après un redémarrage.'],
    ['➕', 'L’ajout à la main', 'Fichier › Paramètres du compte › Modifier › Paramètres supplémentaires › Avancé.'],
  ],
  paths: () => [OL_PATH(['Boîtes aux lettres supplémentaires', 'Ajouter'])],
  notes: () => ['En PowerShell, -AutoMapping $false désactive le mappage automatique.', 'Sans Accès total, Outlook refuse d’ouvrir la boîte.'],
  start: () => 'Aller au PC →',
  where: (v) => at(v.u2),
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.users.forEach(mbox); const c = addShared(t, 'Contact', 'contact'); setDeleg(t, c, 'full', v.u2.upn, true); c.box.automap[v.u2.upn] = false; });
    return wrap(ex(S, [{ id: 'why', kind: 'choose', title: '🧠 Pourquoi ?', questions: [{ q: 'L’Accès total a été donné hier en PowerShell avec -AutoMapping $false. Que se passe-t-il ?', options: [{ t: 'La boîte n’apparaîtra jamais seule : il faut l’ajouter à la main', ok: true, f: 'Oui : le mappage automatique est désactivé.' }, { t: 'Il suffit d’attendre encore un jour', f: 'Non : sans mappage automatique, elle ne viendra pas.' }, { t: 'Il faut lui donner une licence', f: 'Non : une boîte partagée n’a pas besoin de licence.' }] }] }]),
      m3Desk({ S, v, T, sites: ['exo'], host: v.u2.host, outlook: { me: v.u2.upn, msgs: msgsFor(v.u2.upn) } }).el);
  },
  react(e, v, st, S) {
    if (olCoach(e, v, st, S)) return;
    if (e.type === 'o-file') S.coach('Carte « Paramètres du compte » › Boîtes aux lettres supplémentaires.');
    if (e.type === 'o-addbox' && !e.ok) S.coach(e.why === 'rights' ? 'Pas d’Accès total sur cette boîte.' : 'Tape l’adresse complète : contact@entreprise.fr');
    if (e.type === 'o-addbox' && e.ok) { st.ok = true; S.coach('contact@ apparaît dans le volet des dossiers ✓'); }
  },
  objectives: [exObj('why', 'Comprends pourquoi elle n’apparaît pas.', 'Mappage automatique désactivé : ajout à la main.'), openObj, fileObj,
    { text: 'Ajoute la boîte contact@entreprise.fr à la main.', solution: 'Paramètres du compte › Boîtes aux lettres supplémentaires › contact@entreprise.fr › Ajouter.', hints: ['La carte « Paramètres du compte ».'], done: (e) => e.type === 'o-addbox' && e.ok && e.addr === 'contact@entreprise.fr' }],
  lesson: () => ['Accès total = mappage automatique (attendre, rouvrir Outlook).', 'Mappage désactivé : ajout à la main.'],
  flemme: () => 'Droit vérifié, puis ajout à la main.',
});

// ========== 2. Les règles ==========
const FOURN = [['Papeterie du Centre', 'commandes@papeterie-centre.example', 'Papeterie'], ['Transports Rapides', 'suivi@transports-rapides.example', 'Transporteur'], ['Imprimerie Moderne', 'devis@imprimerie-moderne.example', 'Imprimerie']];
const regles = mission({
  id: 'm365-z4-regles', island: 'm365', zone: 4, n: 2, minutes: 12,
  title: 'Ranger tout seul',
  words: [],
  variant: () => ({ ...m3Variant(), f: pick(FOURN) }),
  ticket: (v) => tk(v, CAT, 'Trop de mails du fournisseur', `Je reçois des dizaines de mails de ${v.f[0]} (${v.f[1]}) par jour, ils noient tout le reste. Peux-tu faire en sorte qu’ils aillent tout seuls dans un dossier « ${v.f[2]} » ?`, 'Créer le dossier, créer la règle, l’exécuter sur les mails déjà reçus.', `Les mails du fournisseur se rangent tout seuls.`, v.u3),
  intro: () => '🧭 Une RÈGLE Outlook : SI (le mail vient de telle adresse) ALORS (le déplacer dans tel dossier). 1) Créer le dossier. 2) Fichier › Gérer les règles et alertes › Nouvelle règle. 3) Cocher « Exécuter maintenant » pour ranger aussi les mails déjà reçus.',
  schema: (v, st) => flow([['📁', 'Dossier', st.f ? '✓' : ''], ['📏', 'Règle', st.r ? '✓' : ''], ['▶️', 'Exécuter', st.r ? '✓' : '']], st.r ? 2 : st.f ? 0 : -1),
  kid: () => 'Une règle Outlook agit toute seule sur les mails qui arrivent : les déplacer, les marquer, les transférer. Elle a une condition et une action. Une règle mal faite explique souvent un « mail jamais reçu » : il est dans un autre dossier.',
  compare: () => [
    ['⚙️', 'La règle', 'Accueil › Règles : « si l’expéditeur est X, déplacer vers Y ».'],
    ['📁', 'Le dossier', 'À créer avant, dans la boîte de réception.'],
  ],
  paths: (v) => [{ goal: 'Créer le dossier', clic: ['⊞ Démarrer', 'Outlook', '📁 Nouveau dossier', v.f[2]], raccourci: ['⊞ Windows + R', 'outlook', '📁 Nouveau dossier', v.f[2]] }, OL_PATH(['Gérer les règles et alertes', 'Nouvelle règle'])],
  notes: () => ['Une règle s’applique aux nouveaux mails. « Exécuter maintenant » range les anciens.', 'Les règles « côté serveur » marchent même Outlook fermé.'],
  start: () => 'Aller au PC →',
  where: (v) => at(v.u3),
  state: () => ({}),
  sim(v, S) {
    const extra = Array.from({ length: 4 }, (_, i) => ({ fromName: v.f[0], from: v.f[1], subject: ['Votre commande', 'Suivi de livraison', 'Facture disponible', 'Nouvelle offre'][i], box: v.u3.upn }));
    return m3Desk({ S, v, T: m3Tenant(v), sites: [], host: v.u3.host, outlook: { me: v.u3.upn, msgs: msgsFor(v.u3.upn, extra) } }).el;
  },
  react(e, v, st, S) {
    if (olCoach(e, v, st, S)) return;
    if (e.type === 'o-folder') { if (e.name === v.f[2]) { st.f = true; S.coach('Dossier créé ✓ Maintenant la règle : Fichier › Gérer les règles et alertes.'); } else S.coach(`Le dossier demandé s’appelle « ${v.f[2]} ».`); }
    if (e.type === 'o-rule') { if (e.from === v.f[1] && e.folder === v.f[2]) { st.r = true; S.coach(e.run ? `Règle créée ✓ ${e.moved} mails rangés.` : 'Règle créée, mais les anciens mails sont restés : recrée-la avec « Exécuter maintenant ».'); } else S.coach(`La règle : de ${v.f[1]} vers « ${v.f[2]} ».`); }
  },
  objectives: [openObj,
    { text: (v) => `Crée le dossier « ${v.f[2]} ».`, solution: (v) => `Ruban › 📁 Nouveau dossier › ${v.f[2]} › OK.`, hints: ['Le bouton du ruban.'], done: (e, v) => e.type === 'o-folder' && e.name === v.f[2] },
    fileObj,
    { text: (v) => `Crée la règle : de ${v.f[1]} → « ${v.f[2]} », exécutée maintenant.`, solution: (v) => `Gérer les règles et alertes › De : ${v.f[1]} › Dossier : ${v.f[2]} › cocher « Exécuter maintenant » › Terminer.`, hints: ['Carte « Règles et alertes ».', 'Coche « Exécuter cette règle maintenant ».'], done: (e, v) => e.type === 'o-rule' && e.from === v.f[1] && e.folder === v.f[2] && e.run }],
  lesson: () => ['Règle = SI … ALORS ….', 'Dossier d’abord, règle ensuite, exécuter maintenant.'],
  flemme: () => 'Condition + action : si… alors déplacer.',
});

// ========== 3. La signature ==========
const signature = mission({
  id: 'm365-z4-signature', island: 'm365', zone: 4, n: 3, minutes: 12,
  title: 'La signature de l’entreprise',
  words: [],
  variant: () => ({ ...m3Variant(), tel: `01 23 45 ${rint(10, 99)} ${rint(10, 99)}` }),
  ticket: (v) => tk(v, CAT, `Signature de ${v.u.full}`, `${v.u.full} (service ${v.u.service}) n’a pas de signature. Crée-la sur son Outlook avec le modèle de la Documentation, pour les nouveaux messages ET les réponses.\n\nModèle (Documentation › Messagerie) :\nPrénom Nom\nService\nEntreprise\nTél. : ${v.tel}`, 'Créer la signature avec le modèle, la mettre par défaut.', 'Les mails partent avec la bonne signature.'),
  intro: () => '🧭 La SIGNATURE se crée dans Fichier › Options › Courrier › Signatures. 1) Nouvelle signature (un nom), 2) le texte (le modèle de l’entreprise), 3) la choisir pour les NOUVEAUX MESSAGES et pour les RÉPONSES/TRANSFERTS. On suit toujours le modèle de la Documentation : toute l’entreprise a la même.',
  schema: (v, st) => flow([['✍️', 'Créer', ''], ['📄', 'Modèle', ''], ['✅', 'Par défaut', st.ok ? '✓' : '']], st.ok ? 2 : 0),
  kid: () => 'La signature s’ajoute en bas de chaque mail. L’entreprise a un modèle avec le nom, la fonction, le téléphone et les mentions utiles. On la règle pour les nouveaux messages ET pour les réponses, sinon elle manque une fois sur deux.',
  compare: () => [
    ['✍️', 'La signature', 'Fichier › Options › Courrier › Signatures.'],
    ['📘', 'Le modèle', 'Le même pour tous, dans la Documentation.'],
  ],
  paths: () => [OL_PATH(['Options', 'Signatures'])],
  notes: () => ['Remplace « Prénom Nom » et « Service » par ceux de la personne.', 'Sans signature pour les réponses, les réponses partent sans rien.'],
  start: () => 'Aller au PC →',
  where: (v) => at(v.u),
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v), sites: [], host: v.u.host, outlook: { me: v.u.upn, msgs: msgsFor(v.u.upn) } }).el; },
  react(e, v, st, S) {
    if (olCoach(e, v, st, S)) return;
    if (e.type === 'o-sig') { const t = e.text.toLowerCase(); const miss = [[v.u.full, 'le prénom et le nom'], [v.u.service, 'le service'], ['Entreprise', '« Entreprise »'], [v.tel, 'le téléphone']].filter(([x]) => !t.includes(x.toLowerCase())).map(([, n]) => n);
      if (miss.length) S.coach(`Il manque dans la signature : ${miss.join(', ')}.`); else if (!e.newMsg || !e.reply) S.coach('Choisis la signature pour les nouveaux messages ET pour les réponses.'); else { st.ok = true; S.coach('Signature en place ✓'); } }
  },
  objectives: [openObj, fileObj,
    { text: (v) => `Crée la signature avec le modèle (${v.u.full}, ${v.u.service}) et mets-la par défaut partout.`, solution: (v) => `Options › Nouvelle signature › texte : ${v.u.full} / ${v.u.service} / Entreprise / Tél. : ${v.tel} › Enregistrer › Nouveaux messages et Réponses/transferts › OK.`, hints: ['Menu Options.', 'Deux étapes : enregistrer la signature, puis la choisir par défaut.'],
      done: (e, v) => e.type === 'o-sig' && e.newMsg && e.reply && [v.u.full, v.u.service, 'Entreprise', v.tel].every((x) => e.text.toLowerCase().includes(x.toLowerCase())) }],
  lesson: () => ['Options › Courrier › Signatures.', 'Le modèle de la Documentation.', 'Nouveaux messages ET réponses.'],
  flemme: () => 'Le modèle, pour les nouveaux messages et les réponses.',
});

// ========== 4. L'absence ==========
const DATES = [['2026-12-24', '2027-01-04', '4 janvier'], ['2027-01-11', '2027-01-22', '22 janvier'], ['2027-02-15', '2027-02-26', '26 février']];
const oofObj = (who, extraCheck = () => true, text) => ({
  text: (v) => text ? text(v) : `Active les réponses automatiques du ${v.d[0]} au ${v.d[1]}, avec un message interne ET externe.`,
  solution: (v) => `Réponses automatiques › Envoyer › période ${v.d[0]} → ${v.d[1]} › message « Dans mon organisation » › cocher « personnes extérieures » › message externe › OK.`,
  hints: ['Carte « Réponses automatiques ».', 'N’oublie pas les personnes en dehors de l’organisation : ce sont les clients !'],
  done: (e, v) => e.type === 'o-oof' && e.on && e.period && e.from === v.d[0] && e.to === v.d[1] && e.inside.length > 5 && e.ext && e.outside.length > 5 && extraCheck(e, v),
});
const absence = mission({
  id: 'm365-z4-absence', island: 'm365', zone: 4, n: 4, minutes: 11,
  title: 'En vacances !',
  words: [],
  variant: () => ({ ...m3Variant(), d: pick(DATES) }),
  ticket: (v) => tk(v, CAT, 'Message d’absence', `Je pars en congés et j’ai oublié de mettre mon message d’absence ! Je suis absent·e du ${v.d[0].split('-').reverse().join('/')} au ${v.d[1].split('-').reverse().join('/')} inclus. Les collègues ET les clients doivent être prévenus.`, 'Réponses automatiques avec dates, interne et externe.', 'Le message d’absence part tout seul pendant les congés.', v.u2),
  intro: () => '🧭 Les RÉPONSES AUTOMATIQUES (le message d’absence) : Fichier › Réponses automatiques. On coche « Envoyer », on met la PÉRIODE (début et fin : ça s’arrête tout seul), un message pour les collègues, et on coche « personnes en dehors de mon organisation » avec un message pour les clients.',
  schema: () => flow([['📅', 'Période', ''], ['🏢', 'Collègues', ''], ['🌍', 'Clients', '']], -1),
  kid: () => 'La réponse automatique prévient les expéditeurs que la personne est absente. On règle une période, pour qu’elle s’arrête toute seule. On écrit deux textes : un pour les collègues, un pour l’extérieur, sans détail privé.',
  compare: () => [
    ['💬', 'Réponse automatique', 'Fichier › Réponses automatiques. L’administrateur peut aussi la régler à sa place.'],
    ['📅', 'La période', 'Début et fin : évite un message d’absence oublié au retour.'],
  ],
  paths: () => [OL_PATH(['Réponses automatiques'])],
  notes: () => ['Avec la période, plus besoin d’y penser au retour.', 'Le message externe ne donne pas d’informations privées : seulement la date de retour et un contact.'],
  start: () => 'Aller au PC →',
  where: (v) => at(v.u2),
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v), sites: [], host: v.u2.host, outlook: { me: v.u2.upn, msgs: msgsFor(v.u2.upn) } }).el; },
  react(e, v, st, S) {
    if (olCoach(e, v, st, S)) return;
    if (e.type === 'o-oof') { if (!e.on) S.coach('Coche « Envoyer des réponses automatiques ».'); else if (!e.period || e.from !== v.d[0] || e.to !== v.d[1]) S.coach('Coche la période et mets les bonnes dates.'); else if (!e.ext || e.outside.length < 6) S.coach('Les clients aussi : coche « personnes en dehors » et écris leur message.'); }
  },
  objectives: [openObj, fileObj, oofObj()],
  lesson: () => ['Réponses automatiques avec période.', 'Interne ET externe.'],
  flemme: () => 'Période + un texte interne + un texte externe.',
});

// ========== 5. L'agenda partagé ==========
const delegObj = (who, text) => ({
  text: (v) => text ? text(v) : `Ajoute ${who(v).full} comme délégué : Calendrier « Éditeur », Boîte de réception « Aucun ».`,
  solution: (v) => `Paramètres du compte › Accès délégué › ${who(v).full} › Calendrier : Éditeur › Boîte de réception : Aucun › OK.`,
  hints: ['Carte « Paramètres du compte » › Accès délégué.', 'Éditeur = peut créer et modifier les réunions.'],
  done: (e, v) => e.type === 'o-delegate' && e.who === `${who(v).login}@entreprise.fr` && e.cal === 'Éditeur' && e.inbox === 'Aucun',
});
const agenda = mission({
  id: 'm365-z4-agenda', island: 'm365', zone: 4, n: 5, minutes: 11,
  title: 'L’agenda partagé',
  words: [],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `${v.u2.first} doit gérer mon agenda`, `${v.u2.full} doit pouvoir gérer mon agenda : accepter mes réunions et en créer pour moi. Mais il/elle n’a pas à lire mes mails.`, 'Ajouter un délégué : Calendrier Éditeur, Boîte de réception Aucun.', `${v.u2.first} gère l’agenda, sans lire les mails.`, v.u),
  intro: () => '🧭 L’ACCÈS DÉLÉGUÉ se donne depuis l’Outlook de la personne (Fichier › Paramètres du compte › Accès délégué). Pour chaque dossier, un niveau : Aucun, Relecteur (lire), Auteur (créer), Éditeur (créer ET modifier). Pour gérer un agenda : Calendrier « Éditeur ». Pour ne pas lire les mails : Boîte de réception « Aucun ».',
  schema: () => flow([['📅', 'Calendrier', 'Éditeur'], ['📥', 'Boîte de réception', 'Aucun']], -1),
  kid: () => 'L’accès délégué permet à une personne de gérer l’agenda d’une autre. On choisit un niveau par dossier. « Éditeur » sur le calendrier permet de créer et modifier les rendez-vous. « Aucun » sur la boîte de réception garde les mails privés.',
  compare: () => [
    ['📅', 'Calendrier Éditeur', 'Créer, modifier et supprimer des rendez-vous.'],
    ['🔒', 'Boîte de réception Aucun', 'Les mails ne sont pas visibles.'],
  ],
  paths: () => [OL_PATH(['Paramètres du compte', 'Accès délégué'])],
  notes: () => ['Le délégué reçoit les invitations en copie (case cochée).', 'On ne donne jamais plus que ce qui est demandé.'],
  start: () => 'Aller au PC →',
  where: (v) => at(v.u),
  state: () => ({}),
  sim(v, S) {
    return wrap(ex(S, [{ id: 'lvl', kind: 'choose', title: '🎚️ Quel niveau ?', questions: [{ q: 'Pour accepter et créer des réunions dans l’agenda :', options: [{ t: 'Éditeur', ok: true, f: 'Oui : créer et modifier.' }, { t: 'Relecteur', f: 'Non : seulement lire.' }] }, { q: 'Pour ne pas lire les mails :', options: [{ t: 'Boîte de réception : Aucun', ok: true, f: 'Oui.' }, { t: 'Boîte de réception : Relecteur', f: 'Non : il/elle pourrait lire les mails.' }] }] }]),
      m3Desk({ S, v, T: m3Tenant(v), sites: [], host: v.u.host, outlook: { me: v.u.upn, msgs: msgsFor(v.u.upn) } }).el);
  },
  react(e, v, st, S) { if (olCoach(e, v, st, S)) return; if (e.type === 'o-delegate') { if (e.inbox !== 'Aucun') S.coach('Boîte de réception : « Aucun » (pas de lecture des mails).'); else if (e.cal !== 'Éditeur') S.coach('Calendrier : « Éditeur » pour créer et modifier.'); } },
  objectives: [exObj('lvl', 'Choisis les bons niveaux.', 'Calendrier Éditeur, Boîte de réception Aucun.'), openObj, fileObj, delegObj((v) => v.u2)],
  lesson: () => ['Accès délégué depuis l’Outlook de la personne.', 'Calendrier Éditeur, Boîte de réception Aucun.'],
  flemme: () => 'Calendrier : Éditeur ; Boîte de réception : Aucun.',
});

// ========== 6. Boss : la nouvelle assistante de direction ==========
const boss = mission({
  id: 'm365-z4-boss', island: 'm365', zone: 4, n: 6, minutes: 17, boss: true,
  title: 'La nouvelle assistante de direction',
  words: ['boitepartagee'],
  variant: () => ({ ...m3Variant(), d: pick(DATES) }),
  ticket: (v) => tk(v, CAT, 'Mon assistant·e arrive', `${v.n1.full} est mon nouvel·le assistant·e (son compte est déjà créé). Il/elle doit : gérer mon agenda (délégué, Éditeur), ouvrir ma boîte (Accès total) et envoyer « de la part de » moi. Et je pars en déplacement du ${v.d[0].split('-').reverse().join('/')} au ${v.d[1].split('-').reverse().join('/')} : mets mon message d’absence (interne et externe) en indiquant de contacter ${v.n1.first}.`, 'Délégué agenda, droits Exchange, réponse automatique.', `${v.n1.first} peut travailler pour ${v.u.first}.`, v.u),
  intro: () => '👑 Trois outils. Dans l’OUTLOOK de la directrice : le délégué (agenda) et les réponses automatiques. Dans le CENTRE EXCHANGE (Edge › favori ★ Exchange) : l’Accès total et « Envoyer de la part de » sur sa boîte.',
  schema: (v, st) => flow([['📅', 'Délégué', st.a ? '✓' : ''], ['🔓', 'Accès total', st.f ? '✓' : ''], ['🤝', 'De la part de', st.b ? '✓' : ''], ['💬', 'Absence', st.o ? '✓' : '']], [st.a, st.f, st.b, st.o].filter(Boolean).length - 1),
  kid: () => 'Une assistante de direction a besoin de trois droits séparés : gérer l’agenda, lire les mails et répondre de la part du directeur. Chacun se règle à un endroit différent. S’il en manque un, elle est bloquée au premier mail à envoyer.',
  compare: () => [
    ['📅', 'Délégué', 'Calendrier en Éditeur, depuis l’Outlook du directeur.'],
    ['📂', 'Accès total', 'Lire ses mails : dans Exchange.'],
    ['✍️', 'De la part de', 'Signer « P/O ».'],
  ],
  paths: (v) => [OL_PATH(['Accès délégué', 'Réponses automatiques']), pathOf('exo', 'mailboxes', ['Boîtes aux lettres', v.u.full, 'Délégation'])],
  notes: () => ['Le message externe donne le contact de l’assistant·e, rien de privé.'],
  start: () => 'Aller au PC →',
  where: (v) => at(v.u),
  state: () => ({}),
  sim(v, S) { const T = m3Tenant(v, (t) => { t.addUser({ first: v.n1.first, last: v.n1.last, login: v.n1.login, service: v.u.service }); t.users.forEach(mbox); }); return m3Desk({ S, v, T, sites: ['exo'], host: v.u.host, outlook: { me: v.u.upn, msgs: msgsFor(v.u.upn) } }).el; },
  react(e, v, st, S) {
    if (olCoach(e, v, st, S)) return;
    const n1 = `${v.n1.login}@entreprise.fr`;
    if (e.type === 'o-delegate' && e.who === n1 && e.cal === 'Éditeur') st.a = true;
    if (e.type === 'x-deleg' && e.upn === v.u.upn && e.who === n1) { if (e.right === 'full') st.f = true; if (e.right === 'behalf') st.b = true; if (e.right === 'sendas') S.coach('« En tant que » cacherait le nom de l’assistant·e : c’est « De la part de » qui est demandé.'); }
    if (e.type === 'o-oof' && e.on) { if (!e.inside.includes(v.n1.first) || !e.outside.includes(v.n1.first)) S.coach(`Les deux messages doivent dire de contacter ${v.n1.first}.`); else st.o = true; }
  },
  objectives: [delegObj((v) => v.n1, (v) => `Dans son Outlook : ${v.n1.full} délégué (Calendrier Éditeur, Boîte de réception Aucun).`),
    { text: (v) => `Centre Exchange : Accès total pour ${v.n1.first} sur la boîte de ${v.u.first}.`, solution: (v) => `Edge › ★ Exchange › Boîtes aux lettres › ${v.u.full} › Délégation › Accès total › ${v.n1.full}.`, hints: ['Edge, le favori « ★ Exchange ».'], done: (e, v) => e.type === 'x-deleg' && e.upn === v.u.upn && e.right === 'full' && e.who === `${v.n1.login}@entreprise.fr` },
    { text: (v) => `Et « Envoyer de la part de » pour ${v.n1.first}.`, solution: 'Même onglet Délégation › Envoyer de la part de.', hints: ['La 3e carte.'], done: (e, v) => e.type === 'x-deleg' && e.upn === v.u.upn && e.right === 'behalf' && e.who === `${v.n1.login}@entreprise.fr` },
    oofObj(null, (e, v) => e.inside.includes(v.n1.first) && e.outside.includes(v.n1.first), (v) => `Réponses automatiques du ${v.d[0]} au ${v.d[1]} (interne et externe), qui disent de contacter ${v.n1.first}.`)],
  lesson: () => ['Outlook : délégué et absence.', 'Exchange : Accès total et De la part de.'],
  flemme: () => 'Agenda, accès total, de la part de, réponse d’absence.',
});

export const M365_Z4 = [partagee, regles, signature, absence, agenda, boss];
