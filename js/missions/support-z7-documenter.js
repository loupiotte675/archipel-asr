// Île Support · Zone 7 · Documenter : la note privée qui sert, chercher dans la Documentation, écrire une checklist,
// les champs de la fiche, jamais de secret, et le boss « le collègue part en vacances ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { exObj } from './telephonie-common.js';
import { h } from '../ui.js';
import { SAM, ME, PATH_NJ, PATH_DEV, svVariant, njModel, njDesk, openNj, njCoach, devObj, devCoach, tkt, flow, noteObj, upName, de2 } from './support-common.js';

const desk = (v, S, mod) => njDesk({ S, v, model: njModel(v, mod) });
const PATH_NOTE = { goal: 'Écrire la note', clic: ['menu « Gestion des tickets »', 'le ticket', '🔒 Privé', 'Enregistrer'], raccourci: ['Tableau de bord', 'carte « Tickets »', 'le ticket', 'Enregistrer'] };
const PATH_DOC = { goal: 'Trouver une procédure', clic: ['menu « Documentation »', 'parcourir la liste', 'le document'], raccourci: ['menu « Documentation »', 'la recherche (un mot-clé)', 'le document'] };
const NOTE = 'Une bonne note : ce que j’ai fait, avec le CHEMIN exact (Outils › Services…), et le résultat.';
const hasPath = (t) => /›|>|\//.test(t) && t.length >= 30;
const SECRET = /(mot de passe|mdp|password)\s*[:=]\s*\S+|\b\d{6}-\d{6}\b|azerty|123456/i;
const DOCS = () => [
  { id: 'k1', title: 'Procédure - imprimante en file bloquée', folder: 'Procédures', kind: 'article', body: ['1. NinjaOne › fiche du PC › >_ Outils › Services.', '2. « Spouleur d’impression » › Redémarrer.', '3. Si ça revient : vider C:\\Windows\\System32\\spool\\PRINTERS (en SYSTEM).'], by: 'Sam Durand' },
  { id: 'k2', title: 'Procédure - Outlook demande le mot de passe en boucle', folder: 'Procédures', kind: 'article', body: ['1. Fermer Outlook.', '2. Panneau de configuration › Gestionnaire d’identification › supprimer les identifiants Office.', '3. Relancer Outlook et se reconnecter.'], by: 'Sam Durand' },
  { id: 'k3', title: 'Checklist - arrivée d’un salarié', folder: 'Checklists', kind: 'checklist', body: ['Créer le compte', 'Préparer le PC', 'Ajouter dans les groupes du service', 'Remettre le badge'], by: 'Sam Durand' },
];

// ========== 1. La note privée qui sert ==========
const noteprivee = mission({
  id: 'support-z7-note', island: 'support', zone: 7, n: 1, minutes: 10,
  title: 'La note privée qui sert',
  words: ['noteprivee'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › Notes', subject: 'Pour le collègue de demain', message: `Tu viens de régler l’impression ${de2(v.u.first)} : spouleur redémarré dans NinjaOne › Outils › Services, test d’impression OK. Choisis la meilleure note, puis écris la tienne dans le ticket ${v.tk}.`, short: 'Une note privée avec le chemin et le résultat.', solved: 'Demain, le collègue saura exactement quoi faire.' }),
  intro: () => `🧭 ${NOTE} Si le problème revient, le collègue refait la même chose en 2 minutes.`,
  schema: (v, st) => flow([['🛠️', 'Ce que j’ai fait', ''], ['🧭', 'Le chemin', 'Outils › Services'], ['✅', 'Le résultat', st.ok ? '✓' : '']], st.ok ? 2 : 0),
  kid: () => 'Une note privée doit permettre à un collègue de refaire la même réparation. On y met le problème, le chemin exact dans les menus et le résultat. « Réparé » n’aide personne quand la panne revient trois mois après.',
  compare: () => [
    ['✅', 'La note précise', '« services.msc › Spouleur › Redémarrer. Page de test OK. »'],
    ['❌', '« J’ai réparé »', 'Impossible à refaire.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => [NOTE],
  memo: () => NOTE,
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Impression - documents bloqués', requester: upName(v.u), device: v.u.id, status: 'En cours', assignee: ME }));
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '📝 La meilleure note', questions: [{ q: 'Laquelle aidera le collègue ?', options: [
      { t: `Spouleur arrêté sur ${v.u.host}. Redémarré : NinjaOne › fiche › >_ Outils › Services › Spouleur › Redémarrer. Test d’impression OK.`, ok: true, f: 'Oui : quoi, où, comment, résultat.' }, { t: 'Réparé.', f: 'Réparé comment ? Impossible à refaire.' }, { t: 'J’ai bidouillé un truc dans les services, ça a l’air d’aller.', f: 'Quel truc ? Où ? Le collègue ne pourra rien refaire.' }] }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (e.type === 'nj-comment' && e.id === v.tk) {
      if (!e.priv) S.coach('Cette note est pour l’équipe : « 🔒 Privé ».');
      else if (!hasPath(e.text)) S.coach('Il manque le chemin exact, avec des › (ex. Outils › Services › Spouleur).');
      else { st.ok = true; S.coach('Une note qui sert ✓'); }
    }
  },
  objectives: [exObj('q', 'Choisis la meilleure note.', 'Celle qui donne le chemin et le résultat.'), openNj(),
    noteObj((v) => `Ticket ${v.tk} : note PRIVÉE avec le chemin exact (des ›) et le résultat.`, (v) => v.tk, (e) => e.priv && hasPath(e.text), '« Spouleur redémarré : NinjaOne › fiche › Outils › Services › Spouleur › Redémarrer. Test OK. »', ['« 🔒 Privé ».', 'Écris le chemin avec des › entre chaque étape.'])],
  lesson: () => [NOTE, 'Privée : pour l’équipe.'],
  flemme: () => 'Quoi, chemin avec des ›, résultat.',
});

// ========== 2. Chercher avant de chercher ==========
const chercher = mission({
  id: 'support-z7-chercher', island: 'support', zone: 7, n: 2, minutes: 9,
  title: 'Chercher avant de chercher',
  words: ['procedure'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Messagerie', subject: 'Outlook me redemande mon mot de passe sans arrêt', message: 'Toutes les 5 minutes, Outlook me redemande mon mot de passe. Je le tape, et ça recommence.', short: 'Trouver la procédure qui existe déjà.', solved: 'Tu as trouvé la procédure en 1 minute.' }),
  intro: () => '🧭 Avant de chercher sur internet ou de déranger un collègue : la Documentation de l’équipe. Quelqu’un a peut-être déjà écrit la procédure.',
  schema: (v, st) => flow([['📄', 'Documentation', ''], ['🔎', 'Chercher', st.search ? '✓' : ''], ['📋', 'La procédure', st.doc ? '✓' : '']], st.doc ? 2 : st.search ? 1 : 0),
  kid: () => 'Avant de chercher sur Internet, on regarde dans la documentation de l’équipe. La panne a peut-être déjà été résolue, avec les réglages propres à l’entreprise. Une réponse trouvée au hasard en ligne peut casser autre chose.',
  compare: () => [
    ['📒', 'La Documentation', 'Onglet de NinjaOne : procédures et solutions de l’équipe.'],
    ['🌍', 'Internet', 'En second. On préfère la documentation officielle de l’éditeur.'],
  ],
  paths: () => [PATH_NJ, PATH_DOC],
  notes: () => ['Cherche un mot-clé simple : « Outlook », « imprimante »…'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => { m.docs = DOCS(); });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '📋 Ce que dit la procédure', questions: [{ q: 'L’outil où l’on supprime les identifiants Office :', a: ['gestionnaire d’identification', "gestionnaire d'identification", 'gestionnaire d identification'], ph: 'Gestionnaire…', why: 'Étape 2 de la procédure.' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Menu « Documentation ».')) return;
    if (e.type === 'nj-doc-search') { if (e.n) { st.search = true; S.coach(`${e.n} document(s) trouvé(s). Ouvre le bon.`); } else S.coach('Aucun résultat : essaie un seul mot, « Outlook ».'); }
    if (e.type === 'nj-doc') { if (e.id === 'k2') { st.doc = true; S.coach('La voilà ! Lis l’étape 2.'); } else S.coach('Ce n’est pas celle d’Outlook.'); }
  },
  objectives: [openNj(),
    { text: (v) => (v.route === 'clic' ? 'Documentation : trouve la procédure Outlook dans la liste et ouvre-la.' : 'Documentation : cherche « Outlook », puis ouvre la procédure.'), solution: (v) => (v.route === 'clic' ? 'Menu « Documentation » › « Procédure - Outlook demande le mot de passe en boucle ».' : 'Menu « Documentation » › recherche « Outlook » › la procédure.'), hints: ['Le menu de gauche : 📄 Documentation.', (v) => (v.route === 'clic' ? 'Le titre qui parle d’Outlook.' : 'Tape Outlook dans la recherche, puis 🔍.')], done: (e, v, st) => e.type === 'nj-doc' && e.id === 'k2' && (v.route === 'clic' || st.search) },
    exObj('ask', 'Note l’outil de l’étape 2.', 'Le Gestionnaire d’identification.')],
  lesson: () => ['D’abord la Documentation de l’équipe.', 'Un mot-clé simple.', 'Puis internet, puis un collègue.'],
  flemme: () => 'Documentation › Outlook.',
});

// ========== 3. Écrire une procédure ==========
const procedure = mission({
  id: 'support-z7-procedure', island: 'support', zone: 7, n: 3, minutes: 12,
  title: 'Écrire une checklist',
  words: ['procedure'],
  variant: () => svVariant(),
  ticket: () => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Documentation', subject: 'La checklist du départ', message: 'Chaque départ de salarié, on oublie une étape. Range les étapes dans l’ordre, puis crée la checklist « Checklist - départ d’un salarié » dans la Documentation (au moins 5 étapes).', short: 'Ranger les étapes, puis créer la checklist.', solved: 'Plus personne n’oubliera une étape.' }),
  intro: () => '🧭 Une checklist : des étapes COURTES, dans l’ORDRE, une par ligne, qu’on coche. Jamais de mot de passe dedans.',
  schema: (v, st) => flow([['🔢', 'Dans l’ordre', ''], ['✂️', 'Court', 'une par ligne'], ['📄', 'Enregistrée', st.ok ? '✓' : '']], st.ok ? 2 : 1),
  kid: () => 'Une checklist est une liste d’étapes à cocher. Elle sert pour les tâches répétées, comme préparer un PC ou gérer un départ. On n’oublie plus rien, et tout le monde fait pareil. Une étape oubliée au départ d’un salarié, c’est un accès qui reste ouvert.',
  compare: () => [
    ['📋', 'La checklist', 'Une étape par ligne, dans l’ordre, avec un verbe d’action.'],
    ['☑️', 'Cocher', 'On voit ce qui est fait, et un collègue peut continuer.'],
  ],
  paths: () => [PATH_NJ, { goal: 'Créer une checklist', clic: ['menu « Documentation »', '＋ Nouvelle checklist', 'Nom, étapes', 'Enregistrer'], raccourci: ['menu « Documentation »', '＋ Nouvelle checklist', 'Nom, étapes', 'Enregistrer'] }],
  notes: () => ['Une étape par ligne.', 'Le nom : « Checklist - départ d’un salarié ».'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => { m.docs = DOCS(); });
    const ex = exercises(S, [{ id: 'order', kind: 'order', title: '🔢 Le départ d’un salarié', items: ['Récupérer le PC et le badge', 'Désactiver le compte le dernier jour', 'Transférer ses e-mails au responsable', 'Retirer ses accès aux dossiers', 'Supprimer le compte après 30 jours'] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Menu « Documentation ».')) return;
    if (e.type === 'nj-doc-save') {
      if (e.body.some((l) => SECRET.test(l))) S.coach('⚠️ Il y a un mot de passe dans la checklist ! Jamais de secret dans la documentation.');
      else if (e.body.length < 5) S.coach(`${e.body.length} étape(s) seulement : il en faut au moins 5.`);
      else if (!/d[ée]part/i.test(e.title)) S.coach('Le nom doit dire de quoi elle parle : « Checklist - départ d’un salarié ».');
      else { st.ok = true; S.coach('Checklist enregistrée ✓ Le prochain départ sera sans oubli.'); }
    }
  },
  objectives: [exObj('order', 'Range les étapes.', 'PC et badge, désactiver, e-mails, accès, supprimer après 30 jours.'), openNj(),
    { text: 'Crée la checklist « Checklist - départ d’un salarié » (au moins 5 étapes).', solution: 'Documentation › ＋ Nouvelle checklist › Nom, une étape par ligne › Enregistrer.', hints: ['Menu « Documentation », bouton « ＋ Nouvelle checklist ».', 'Une étape par ligne, au moins 5.'], done: (e) => e.type === 'nj-doc-save' && e.body.length >= 5 && /d[ée]part/i.test(e.title) && !e.body.some((l) => SECRET.test(l)) }],
  lesson: () => ['Une checklist : court, dans l’ordre, une étape par ligne.', 'Un nom clair.', 'Jamais de mot de passe.'],
  flemme: () => 'Documentation › ＋ Nouvelle checklist.',
});

// ========== 4. Les champs de la fiche ==========
const champs = mission({
  id: 'support-z7-champs', island: 'support', zone: 7, n: 4, minutes: 9,
  title: 'Les champs de la fiche',
  words: ['rmm'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Documentation', subject: 'Retrouver les PC plus vite', message: `Sur la fiche du PC ${de2(v.u.first)}, remplis les champs personnalisés : Nom complet (${v.u.full}) et Service (${v.u.service}). La recherche les trouvera ensuite.`, short: 'Remplir les champs personnalisés.', solved: 'Le PC se retrouve par le nom de la personne.' }),
  intro: () => '🧭 Les champs personnalisés : des cases qu’on remplit sur la fiche (nom, service, téléphone). La recherche de NinjaOne les lit : on retrouve le PC même si une autre personne s’y est connectée.',
  schema: (v, st) => flow([['🖥️', v.u.host, ''], ['🏷️', 'Champs', st.ok ? v.u.full : '?'], ['🔎', 'Recherche', 'le trouve']], st.ok ? 2 : 0),
  kid: () => 'Une fiche de PC peut avoir des champs ajoutés par l’équipe, comme le nom de la personne à qui il est attribué. C’est plus sûr que « Dernier utilisateur », qui change dès que quelqu’un d’autre ouvre une session.',
  compare: () => [
    ['🏷️', 'Le champ « Nom complet »', 'La personne à qui le PC est attribué. Rempli par l’équipe.'],
    ['👤', '« Dernier utilisateur »', 'La dernière personne connectée : rempli tout seul, il change.'],
  ],
  paths: () => [PATH_NJ, PATH_DEV, { goal: 'Remplir les champs', clic: ['fiche du PC', 'onglet « Champs personnalisés »', 'Enregistrer'], raccourci: ['fiche du PC', 'onglet « Champs personnalisés »', 'Enregistrer'] }],
  notes: () => ['Onglet « Champs personnalisés » de la fiche.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return desk(v, S).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) S.coach('Onglet « Champs personnalisés ».');
    if (e.type === 'nj-fields') { const f = e.fields; if (!(f['Nom complet'] || '').toLowerCase().includes(v.u.last.toLowerCase())) S.coach(`Le Nom complet : ${v.u.full}.`); else if ((f.Service || '').toLowerCase() !== v.u.service.toLowerCase()) S.coach(`Le Service : ${v.u.service}.`); else { st.ok = true; S.coach('Champs enregistrés ✓'); } }
  },
  objectives: [openNj(), devObj(),
    { text: 'Remplis Nom complet et Service, puis Enregistrer.', solution: (v) => `Onglet « Champs personnalisés » › Nom complet : ${v.u.full} · Service : ${v.u.service} › Enregistrer.`, hints: ['L’onglet « Champs personnalisés ».', 'Les deux premières cases.'], done: (e, v) => e.type === 'nj-fields' && e.id === v.u.id && (e.fields['Nom complet'] || '').toLowerCase().includes(v.u.last.toLowerCase()) && (e.fields.Service || '').toLowerCase() === v.u.service.toLowerCase() }],
  lesson: () => ['Les champs personnalisés : l’étiquette du PC.', 'La recherche les lit.'],
  flemme: () => 'Fiche › Champs personnalisés.',
});

// ========== 5. Jamais de secret ==========
const secret = mission({
  id: 'support-z7-secret', island: 'support', zone: 7, n: 5, minutes: 9,
  title: 'Jamais de secret',
  words: ['noteprivee'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Sécurité', subject: 'Ce qu’on n’écrit pas', message: `Tu as donné la clé de récupération BitLocker à ${v.u.first} par téléphone. Trie ce qu’on peut écrire dans un ticket, puis écris ta note privée dans le ticket ${v.tk} SANS la clé.`, short: 'Trier, puis une note sans aucun secret.', solved: 'Aucun secret dans les tickets.' }),
  intro: () => '🧭 Un ticket est lu par beaucoup de monde, et les commentaires publics partent par e-mail. JAMAIS de mot de passe, de clé BitLocker ou de code dedans. On écrit OÙ trouver le secret, pas le secret.',
  schema: (v, st) => flow([['🔑', 'Le secret', 'par téléphone'], ['📝', 'La note', st.ok ? 'sans secret ✓' : ''], ['📍', 'Où le trouver', 'fiche du PC']], st.ok ? 2 : 0),
  kid: () => 'Un ticket est lu par beaucoup de monde et gardé des années. On n’y écrit jamais un mot de passe, une clé ou un code. On note ce qu’on a fait et où le secret est rangé, jamais sa valeur.',
  compare: () => [
    ['🔒', 'Un secret', 'Mot de passe, code PIN, clé BitLocker (elle déverrouille un disque chiffré).'],
    ['📍', 'Ce qu’on écrit', '« Mot de passe enregistré dans le gestionnaire de mots de passe. »'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => ['La clé BitLocker est rangée sur la fiche du PC, lisible seulement par les techniciens.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'BitLocker - écran bleu demande la clé', requester: upName(v.u), device: v.u.id, status: 'En cours', assignee: ME }));
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '✍️ ou 🤐 ?', cats: [{ id: 'ok', label: '✍️ On peut l’écrire' }, { id: 'no', label: '🤐 Jamais dans un ticket' }], items: [
      { t: 'Le nom du PC', cat: 'ok', why: 'Pas un secret.' }, { t: 'La clé de récupération BitLocker', cat: 'no', why: 'Elle déverrouille tout le disque.' },
      { t: 'Le chemin de ce que tu as fait', cat: 'ok', why: 'C’est ce qui aide le collègue.' }, { t: 'Le mot de passe provisoire donné', cat: 'no', why: 'Jamais : on dit seulement « mot de passe provisoire donné par téléphone ».' },
      { t: '« Clé donnée par téléphone, après vérification d’identité »', cat: 'ok', why: 'On dit CE QU’ON A FAIT, sans le secret.' }, { t: 'Le code Wi-Fi des invités', cat: 'no', why: 'Un secret reste hors des tickets.' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (e.type === 'nj-comment' && e.id === v.tk) {
      if (SECRET.test(e.text)) S.coach('⚠️ On dirait un secret dans ta note ! Écris CE QUE tu as fait, pas la clé ni le mot de passe.');
      else if (!e.priv) S.coach('Note pour l’équipe : « 🔒 Privé ».');
      else { st.ok = true; S.coach('Une note utile, sans aucun secret ✓'); }
    }
  },
  objectives: [exObj('sort', 'Trie : on écrit ou jamais ?', 'Les secrets restent hors des tickets.'), openNj(),
    noteObj((v) => `Ticket ${v.tk} : note PRIVÉE de ce que tu as fait, sans la clé.`, (v) => v.tk, (e) => e.priv && !SECRET.test(e.text) && e.text.length >= 20, '« Clé de récupération BitLocker donnée par téléphone, après vérification d’identité. PC redémarré, OK. »')],
  lesson: () => ['Jamais de mot de passe ni de clé dans un ticket.', 'On écrit ce qu’on a fait, et où est le secret.'],
  flemme: () => 'Ce que j’ai fait, sans le secret.',
});

// ========== 6. 👑 Le collègue part en vacances ==========
const COL = 'Léo Garnier';
const boss = mission({
  id: 'support-z7-boss', island: 'support', zone: 7, n: 6, minutes: 15, boss: true,
  title: 'Le collègue part en vacances',
  words: ['noteprivee', 'procedure'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Équipe', subject: 'Léo part deux semaines', message: `${COL} part en vacances. Reprends ses deux tickets (${v.tk} et ${v.tk + 1}) : attribue-les-toi, lis ses notes, et complète le ${v.tk + 1} : sa note n’a pas de chemin, écris la bonne.`, short: 'Reprendre, lire, compléter.', solved: 'Les tickets de Léo continuent sans lui.' }),
  intro: () => '🧭 Les notes du collègue servent maintenant : tu reprends ses tickets grâce à elles. Une note bien écrite = aucun appel pendant ses vacances.',
  schema: (v, st) => flow([['🙋', 'Reprendre', `${st.n || 0}/2`], ['📖', 'Lire', st.read ? '✓' : ''], ['📝', 'Compléter', st.ok ? '✓' : '']], st.ok ? 2 : st.read ? 1 : (st.n || 0) >= 2 ? 0 : -1),
  kid: () => 'Quand un collègue part en congés, on reprend ses tickets. On se les attribue, on lit l’historique, puis on complète la documentation. Si ses notes sont claires, l’utilisateur ne s’aperçoit de rien.',
  compare: () => [
    ['🔄', 'La reprise', 'M’attribuer, lire les notes de Léo, continuer sans tout redemander.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => [NOTE],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({ n: 0 }),
  sim(v, S) {
    const d = desk(v, S, (m) => {
      tkt(m, { id: v.tk, subject: 'VPN - déconnexions en télétravail', requester: upName(v.u), assignee: COL, status: 'En attente prestataire', age: 2, notes: [{ priv: true, by: COL, text: 'Escaladé à l’opérateur le 14, réf. dossier OP-5521. Ils rappellent sous 48 h. Prévenir l’utilisatrice dès qu’ils répondent.' }] });
      tkt(m, { id: v.tk + 1, subject: 'Excel - fichier partagé en lecture seule', requester: upName(v.u2), assignee: COL, status: 'En cours', age: 1, notes: [{ priv: true, by: COL, text: 'Corrigé, voir avec elle.' }] });
    });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '📖 Ce que dit la note de Léo', questions: [{ q: 'La référence du dossier chez l’opérateur (VPN) :', a: ['op-5521', 'op5521', '5521'], ph: 'OP-…', why: 'Note privée du ticket VPN.' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Gestion des tickets : les tickets de Léo.')) return;
    if (e.type === 'nj-assign' && [v.tk, v.tk + 1].includes(e.id)) { (st.mine ||= new Set()).add(e.id); st.n = st.mine.size; S.coach(st.n >= 2 ? 'Les deux sont à toi ✓ Lis les notes.' : 'Un sur deux.'); }
    if (e.type === 'ex-done' && e.id === 'ask') st.read = true;
    if (e.type === 'nj-comment' && e.id === v.tk + 1) { if (!e.priv) S.coach('La note pour l’équipe : « 🔒 Privé ».'); else if (!hasPath(e.text)) S.coach('« Corrigé » ne suffit pas : écris le chemin exact avec des ›.'); else { st.ok = true; S.coach('Le ticket est complet ✓'); } }
  },
  objectives: [openNj(),
    { text: (v) => `Attribue-toi les tickets ${v.tk} et ${v.tk + 1}.`, solution: 'Chaque ticket › « M’attribuer ».', hints: ['Gestion des tickets › le ticket.', 'Ligne « Attribué à » › « M’attribuer ».'], done: (e, v, st) => { if (e.type === 'nj-assign' && [v.tk, v.tk + 1].includes(e.id)) (st.got ||= new Set()).add(e.id); return e.type === 'nj-assign' && (st.got?.size || 0) >= 2; } },
    exObj('ask', 'Note la référence chez l’opérateur.', 'OP-5521.'),
    noteObj((v) => `Ticket ${v.tk + 1} : la note PRIVÉE complète (le chemin, le résultat).`, (v) => v.tk + 1, (e) => e.priv && hasPath(e.text), '« Lecture seule : fichier ouvert par un autre poste. Explorateur › clic droit › Propriétés › décocher Lecture seule. Testé avec elle : OK. »', ['« 🔒 Privé ».', NOTE])],
  lesson: () => ['Les notes servent quand le collègue n’est pas là.', 'Reprendre : s’attribuer, lire, compléter.', NOTE],
  flemme: () => 'M’attribuer, lire, compléter avec le chemin.',
});

export const SUPPORT_Z7 = [noteprivee, chercher, procedure, champs, secret, boss];
