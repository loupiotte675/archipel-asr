// Île Microsoft 365 · Zone 3 · Exchange : les types de boîtes, la boîte partagée, les trois droits, les alias,
// les salles de réunion, et le boss « l'accueil change ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { addShared } from '../sim/exchange.js';
import { h, flow, exObj, pick, m3Variant, m3Tenant, m3Desk, goObj, m3Coach, tk, W_TECH, pathOf, urlOf, mbox } from './m365-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => exercises(S, list).el;
const CAT = 'Exchange';
const plainL = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const viaOk = (e, v) => (v.route === 'clic' ? e.via === 'eac' : e.via === 'ps');
const PSX = (cmds) => ({ goal: 'Avec PowerShell (Exchange Online)', clic: ['(le centre Exchange, en cliquant)'], raccourci: ['⊞ Windows + R', 'powershell', 'Connect-ExchangeOnline', ...cmds] });
// Ouvrir l'outil : clic = centre Exchange (favori puis menu) ; raccourci = PowerShell + Connect-ExchangeOnline.
const toolObj = (page, label) => {
  const g = goObj('exo', page, label);
  return {
    text: (v) => (v.route === 'clic' ? g.text(v) : 'Sur ton PC : ouvre PowerShell (⊞ Windows + R › powershell) et connecte-toi : Connect-ExchangeOnline'),
    solution: (v) => (v.route === 'clic' ? g.solution(v) : '⊞ Windows + R › powershell › OK, puis : Connect-ExchangeOnline'),
    hints: [(v) => (v.route === 'clic' ? 'Edge, puis le favori « ★ Exchange ».' : 'Sous le bureau : « ⊞ Windows » puis « R », tape powershell.'), (v) => (v.route === 'clic' ? `Menu de gauche : ${label}.` : 'Connect-ExchangeOnline ouvre la connexion à Exchange.')],
    done: (e, v, st) => (v.route === 'clic' ? g.done(e, v, st) : e.type === 'ps-exo'),
  };
};
const coach = (e, v, st, S, hello) => {
  if (v.route === 'raccourci') {
    if (e.type === 'app-open' && e.id === 'edge') { S.coach('Aujourd’hui, on s’entraîne avec PowerShell : ⊞ Windows + R › powershell.'); return true; }
    if (e.type === 'app-open' && e.id === 'ps' && !st.psSaid) { st.psSaid = true; S.coach('Première chose : Connect-ExchangeOnline.'); return true; }
    if (e.type === 'ps-exo') { S.coach('Connecté à Exchange ✓'); return true; }
  } else if (m3Coach(e, v, st, S, 'exo', hello)) return true;
  if (e.type === 'x-err') { S.coach(`L’adresse ${e.addr} est déjà prise par ${e.by}. Il faut d’abord la libérer.`); return true; }
  return false;
};
const SITES = ['exo'];
const T3 = (v, mod) => m3Tenant(v, (T) => { T.users.forEach(mbox); addShared(T, 'Factures', 'factures'); mod?.(T, v); });

// ========== 1. Les types de boîtes ==========
const types = mission({
  id: 'm365-z3-types', island: 'm365', zone: 3, n: 1, minutes: 9,
  title: 'Les boîtes aux lettres',
  words: ['exchange', 'boitepartagee'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Inventaire des boîtes', 'Pour la documentation : combien de boîtes partagées avons-nous ? Et range les demandes du jour selon le type de boîte qu’il faut.', 'Connaître les types de boîtes, les compter.', 'Tu connais les quatre types de boîtes.'),
  intro: () => '🧭 EXCHANGE gère les boîtes aux lettres. Quatre types : UTILISATEUR (une personne, avec licence), PARTAGÉE (plusieurs personnes, sans licence : contact@, factures@), SALLE (une salle de réunion qu’on réserve), ÉQUIPEMENT (un vidéoprojecteur, une voiture).',
  schema: () => flow([['👤', 'Utilisateur', ''], ['👥', 'Partagée', ''], ['🏢', 'Salle', ''], ['🚗', 'Équipement', '']], -1),
  kid: () => 'Exchange gère plusieurs types de boîtes. Une boîte utilisateur appartient à une personne et demande une licence. Une boîte partagée sert à une équipe et n’en demande pas jusqu’à 50 Go. Une boîte de salle accepte ou refuse les réservations.',
  compare: () => [
    ['👤', 'Boîte utilisateur', 'Une personne, une licence.'],
    ['👥', 'Boîte partagée', 'contact@, factures@ : plusieurs personnes y accèdent avec leur propre compte.'],
    ['📅', 'Boîte de salle', 'L’agenda d’une salle de réunion.'],
    ['📽️', 'Boîte d’équipement', 'L’agenda d’un projecteur ou d’un véhicule.'],
  ],
  paths: () => [pathOf('exo', 'mailboxes', ['Boîtes aux lettres']), PSX(['Get-Mailbox -RecipientTypeDetails SharedMailbox'])],
  notes: () => ['Une boîte partagée n’a pas besoin de licence jusqu’à 50 Go.', 'Personne ne se connecte « dans » une boîte partagée : on donne des droits.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = T3(v, (t) => { addShared(t, 'Contact', 'contact'); if (Math.random() < 0.5) addShared(t, 'Recrutement', 'recrutement'); addShared(t, 'Salle Phare', 'salle.phare', 'room'); });
    const n = T.users.filter((u) => u.kind === 'shared').length;
    return wrap(m3Desk({ S, v, T, sites: SITES }).el, ex(S, [
      { id: 'sort', kind: 'sort', title: '📬 Quel type de boîte ?', cats: [{ id: 'u', label: '👤 Utilisateur' }, { id: 's', label: '👥 Partagée' }, { id: 'r', label: '🏢 Salle' }, { id: 'e', label: '🚗 Équipement' }], items: [
        { t: 'Le nouveau commercial', cat: 'u', why: 'Une personne : boîte utilisateur avec licence.' }, { t: 'contact@ lue par 3 personnes de l’accueil', cat: 's', why: 'Plusieurs personnes, une adresse : partagée.' },
        { t: 'sav@ pour le service après-vente', cat: 's', why: 'Partagée.' }, { t: 'La salle du 2e étage, 10 places', cat: 'r', why: 'Une salle qu’on réserve.' },
        { t: 'La voiture de service', cat: 'e', why: 'Un objet qu’on réserve : équipement.' }, { t: 'Le vidéoprojecteur mobile', cat: 'e', why: 'Équipement.' }] },
      { id: 'ask', kind: 'ask', title: '🔢 L’inventaire', questions: [{ q: 'Combien de boîtes partagées ?', a: [String(n)], ph: 'un nombre', why: 'Colonne Type = Partagée (ou Get-Mailbox -RecipientTypeDetails SharedMailbox).' }] }]));
  },
  react(e, v, st, S) { if (coach(e, v, st, S, 'Menu de gauche : Boîtes aux lettres. Regarde la colonne Type.')) return; if (e.type === 'ps-getmbx' && e.kind !== 'sharedmailbox') S.coach('Ajoute -RecipientTypeDetails SharedMailbox pour ne voir que les boîtes partagées.'); },
  objectives: [exObj('sort', 'Range chaque demande dans le bon type de boîte.', 'Personne : utilisateur ; contact@, sav@ : partagée ; salle ; voiture, projecteur : équipement.'), toolObj('mailboxes', 'Boîtes aux lettres'),
    { text: (v) => (v.route === 'clic' ? 'Regarde la liste : colonne « Type ».' : 'Liste seulement les boîtes partagées : Get-Mailbox -RecipientTypeDetails SharedMailbox'), solution: (v) => (v.route === 'clic' ? 'Boîtes aux lettres : compte les « Partagée ».' : 'Get-Mailbox -RecipientTypeDetails SharedMailbox'), hints: ['SharedMailbox = boîte partagée.'], done: (e, v) => (v.route === 'clic' ? e.type === 'm3-page' && e.site === 'exo' && e.page === 'mailboxes' : e.type === 'ps-getmbx' && e.kind === 'sharedmailbox') },
    exObj('ask', 'Note le nombre de boîtes partagées.', 'Compte la colonne Type.')],
  lesson: () => ['Utilisateur, partagée, salle, équipement.', 'Partagée : sans licence, des droits.'],
  flemme: () => 'Quatre types de boîtes.',
});

// ========== 2. La boîte partagée ==========
const RIGHT2 = (key, label) => ({
  text: (v) => `Donne « ${label} » sur contact@ à ${v.u.first} et ${v.u2.first}.`,
  solution: (v) => (v.route === 'clic' ? `Contact › Délégation › ${label} › ajouter ${v.u.full}, puis ${v.u2.full}.` : key === 'full' ? `Add-MailboxPermission -Identity contact@entreprise.fr -User ${v.u.upn} -AccessRights FullAccess (puis ${v.u2.first})` : `Add-RecipientPermission -Identity contact@entreprise.fr -Trustee ${v.u.upn} -AccessRights SendAs (puis ${v.u2.first})`),
  hints: [(v) => (v.route === 'clic' ? 'La boîte, onglet Délégation.' : key === 'full' ? 'Add-MailboxPermission … -AccessRights FullAccess' : 'Add-RecipientPermission … -AccessRights SendAs')],
  done: (e, v, st) => e.type === 'x-deleg' && viaOk(e, v) && [v.u.upn, v.u2.upn].every((x) => st.T.find('contact@entreprise.fr')?.box[key].includes(x)),
});
const partagee = mission({
  id: 'm365-z3-partagee', island: 'm365', zone: 3, n: 2, minutes: 13,
  title: 'contact@',
  words: ['boitepartagee', 'exchange'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Boîte contact@', `Le site web va afficher contact@entreprise.fr. Crée une boîte partagée « Contact » avec cette adresse. ${v.u.full} et ${v.u2.full} doivent pouvoir la lire ET répondre au nom de contact@.`, 'Créer la boîte partagée, Accès total et Envoyer en tant que.', 'contact@ est lue et répondue par deux personnes.'),
  intro: () => '🧭 Une BOÎTE PARTAGÉE : une adresse (contact@), plusieurs personnes. 1) La créer (nom, adresse). 2) ACCÈS TOTAL aux membres : la boîte apparaît dans leur Outlook. 3) ENVOYER EN TANT QUE : leurs réponses partent « de contact@ ». Pas de licence, pas de mot de passe.',
  schema: (v, st) => flow([['📬', 'Créer contact@', st.c ? '✓' : ''], ['🔓', 'Accès total', st.f ? '✓' : ''], ['✉️', 'Envoyer en tant que', st.s ? '✓' : '']], [st.c, st.f, st.s].filter(Boolean).length - 1),
  kid: () => 'Une boîte partagée permet à une équipe de traiter les mêmes mails. Il y a deux droits à donner. « Accès total » permet d’ouvrir la boîte. « Envoyer en tant que » permet de répondre avec l’adresse contact@. Avec le premier seulement, on lit mais on ne peut pas répondre en son nom.',
  compare: () => [
    ['📂', 'Accès total', 'Ouvrir la boîte et lire les mails.'],
    ['✉️', 'Envoyer en tant que', 'Le client voit contact@ comme expéditeur.'],
  ],
  paths: () => [pathOf('exo', 'mailboxes', ['Boîtes aux lettres', '＋ Ajouter une boîte aux lettres partagée', 'Délégation']), PSX(['New-Mailbox -Shared -Name "Contact" -PrimarySmtpAddress contact@entreprise.fr', 'Add-MailboxPermission … FullAccess', 'Add-RecipientPermission … SendAs'])],
  notes: () => ['L’Accès total peut mettre jusqu’à une heure à faire apparaître la boîte dans Outlook.', 'Sans « Envoyer en tant que », la réponse part de l’adresse perso.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: T3(v), sites: SITES }).el; },
  react(e, v, st, S) {
    if (coach(e, v, st, S, 'Boîtes aux lettres › ＋ Ajouter une boîte aux lettres partagée.')) return;
    if (e.type === 'x-shared-add') { if (e.upn === 'contact@entreprise.fr') { st.c = true; S.coach('Boîte créée ✓ Maintenant les droits (Délégation).'); } else S.coach(`L’adresse demandée est contact@, pas ${e.upn}.`); }
    if (e.type === 'x-deleg' && e.upn === 'contact@entreprise.fr') { const b = st.T.find('contact@entreprise.fr').box; st.f = [v.u.upn, v.u2.upn].every((x) => b.full.includes(x)); st.s = [v.u.upn, v.u2.upn].every((x) => b.sendAs.includes(x)); if (e.right === 'behalf') S.coach('« De la part de » affiche le nom de la personne. Ici on veut que la réponse vienne de contact@ : « Envoyer en tant que ».'); }
  },
  objectives: [toolObj('mailboxes', 'Boîtes aux lettres'),
    { text: 'Crée la boîte partagée « Contact » (contact@entreprise.fr).', solution: (v) => (v.route === 'clic' ? '＋ Ajouter une boîte aux lettres partagée › Contact / contact › Créer.' : 'New-Mailbox -Shared -Name "Contact" -PrimarySmtpAddress contact@entreprise.fr'), hints: [(v) => (v.route === 'clic' ? 'Le bouton en haut de la liste.' : 'New-Mailbox -Shared -Name "…" -PrimarySmtpAddress …')], done: (e, v) => e.type === 'x-shared-add' && e.upn === 'contact@entreprise.fr' && viaOk(e, v) },
    RIGHT2('full', 'Accès total'), RIGHT2('sendAs', 'Envoyer en tant que')],
  lesson: () => ['Boîte partagée : sans licence.', 'Accès total = lire ; Envoyer en tant que = répondre au nom de la boîte.'],
  flemme: () => 'Créer, Accès total, Envoyer en tant que.',
});

// ========== 3. Les trois droits ==========
const droits = mission({
  id: 'm365-z3-droits', island: 'm365', zone: 3, n: 3, minutes: 11,
  title: 'Les trois droits',
  words: ['boitepartagee'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `${v.u2.first} assistant·e de ${v.u.first}`, `${v.u2.full} devient l’assistant·e de ${v.u.full}. Il/elle doit pouvoir envoyer des mails pour ${v.u.first}, mais les destinataires doivent voir que c’est l’assistant·e qui écrit (« ${v.u2.first} de la part de ${v.u.first} »).`, 'Choisir le bon droit, le donner.', `${v.u2.first} envoie « de la part de » ${v.u.first}.`),
  intro: () => '🧭 Trois droits sur une boîte. ACCÈS TOTAL : ouvrir et lire la boîte. ENVOYER EN TANT QUE : le mail semble venir de la boîte elle-même (personne ne voit qui a écrit). ENVOYER DE LA PART DE : le destinataire lit « Assistant de la part de Directrice ».',
  schema: () => flow([['🔓', 'Accès total', 'lire'], ['🎭', 'En tant que', 'invisible'], ['🤝', 'De la part de', 'visible']], 2),
  kid: () => 'Trois droits existent sur une boîte, et on les confond souvent. Ouvrir le contenu, envoyer avec l’adresse de la boîte, ou envoyer « de la part de ». Dans le dernier cas, le destinataire voit les deux noms. On demande donc ce que le client doit voir.',
  compare: () => [
    ['📂', 'Accès total', 'Lire et gérer le contenu. Ne permet pas d’envoyer au nom de la boîte.'],
    ['✉️', 'Envoyer en tant que', 'Seule l’adresse de la boîte s’affiche.'],
    ['✍️', 'De la part de', '« Paul de la part de Direction » : les deux s’affichent.'],
  ],
  paths: (v) => [pathOf('exo', 'mailboxes', ['Boîtes aux lettres', v.u.full, 'Délégation', 'Envoyer de la part de']), PSX([`Set-Mailbox -Identity ${v.u.upn} -GrantSendOnBehalfTo ${v.u2.upn}`])],
  notes: () => ['« De la part de » se règle sur la boîte de la personne aidée.', 'On donne souvent Accès total + De la part de à un assistant.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return wrap(ex(S, [{ id: 'sort', kind: 'sort', title: '🧩 Quel droit ?', cats: [{ id: 'f', label: '🔓 Accès total' }, { id: 's', label: '🎭 Envoyer en tant que' }, { id: 'b', label: '🤝 Envoyer de la part de' }], items: [
      { t: 'Lire les mails de factures@ pendant les vacances de la comptable', cat: 'f', why: 'Lire : Accès total.' }, { t: 'Retrouver un vieux mail dans la boîte d’un collègue absent', cat: 'f', why: 'Accès total.' },
      { t: 'Répondre aux clients au nom de contact@ (sans montrer son nom)', cat: 's', why: 'Le mail vient de contact@ : En tant que.' }, { t: 'Envoyer la newsletter depuis communication@', cat: 's', why: 'En tant que.' },
      { t: 'L’assistant envoie une invitation, on doit voir que c’est lui', cat: 'b', why: '« Assistant de la part de Directrice » : De la part de.' }, { t: 'La remplaçante écrit pour sa cheffe, en le montrant', cat: 'b', why: 'De la part de.' }] }]), m3Desk({ S, v, T: T3(v), sites: SITES }).el);
  },
  react(e, v, st, S) {
    if (coach(e, v, st, S, `Boîtes aux lettres › ${v.u.full} › Délégation.`)) return;
    if (e.type === 'x-deleg' && e.on && e.right !== 'behalf') S.coach(e.right === 'sendas' ? '« En tant que » cache le nom de l’assistant·e. Le ticket veut le voir : « De la part de ».' : 'L’Accès total permet de lire, pas d’envoyer de la part de.');
    if (e.type === 'x-deleg' && e.right === 'behalf' && e.upn !== v.u.upn) S.coach(`Le droit se met sur la boîte de ${v.u.full} (la personne aidée).`);
  },
  objectives: [exObj('sort', 'Range chaque situation dans le bon droit.', 'Lire : Accès total ; au nom de la boîte : En tant que ; en montrant qui écrit : De la part de.'), toolObj('mailboxes', 'Boîtes aux lettres'),
    { text: (v) => `Donne à ${v.u2.full} le droit d’envoyer « de la part de » ${v.u.full}.`, solution: (v) => (v.route === 'clic' ? `${v.u.full} › Délégation › Envoyer de la part de › ${v.u2.full} › Ajouter.` : `Set-Mailbox -Identity ${v.u.upn} -GrantSendOnBehalfTo ${v.u2.upn}`), hints: [(v) => `Sur la boîte de ${v.u.first}.`, (v) => (v.route === 'clic' ? 'Onglet Délégation, la 3e carte.' : '-GrantSendOnBehalfTo')], done: (e, v) => e.type === 'x-deleg' && e.right === 'behalf' && e.upn === v.u.upn && e.who === v.u2.upn && e.on && viaOk(e, v) }],
  lesson: () => ['Accès total : lire.', 'En tant que : invisible.', 'De la part de : visible.'],
  flemme: () => 'Lire, en tant que, de la part de.',
});

// ========== 4. Les alias ==========
const alias = mission({
  id: 'm365-z3-alias', island: 'm365', zone: 3, n: 4, minutes: 10,
  title: 'Une adresse en plus',
  words: ['alias'],
  variant: () => ({ ...m3Variant(), al: pick(['devis', 'commandes', 'fournisseurs', 'paie']) }),
  ticket: (v) => tk(v, CAT, `Adresse ${v.al}@`, `On imprime de nouveaux documents avec l’adresse ${v.al}@entreprise.fr. Les mails envoyés à cette adresse doivent arriver directement dans la boîte de ${v.u3.full}.`, 'Ajouter un alias sur la boîte.', `${v.al}@ arrive chez ${v.u3.first}.`),
  intro: () => '🧭 Un ALIAS : une adresse en plus sur une boîte qui existe déjà. Les mails envoyés à l’alias arrivent dans la même boîte. Pas besoin de créer une nouvelle boîte ni de licence. (Pour plusieurs personnes, on ferait une boîte partagée.)',
  schema: (v, st) => flow([['📧', `${v.al}@`, ''], ['➡️', 'Alias', st.ok ? '✓' : ''], ['📬', `Boîte de ${v.u3.first}`, '']], st.ok ? 2 : 0),
  kid: () => 'Un alias est une adresse supplémentaire sur une boîte existante. Les mails envoyés à l’alias arrivent dans la même boîte. Il ne coûte pas de licence. On l’utilise pour un ancien nom ou une variante d’adresse.',
  compare: () => [
    ['🏷️', 'L’alias', 'Fiche de la personne › Compte › Gérer le nom d’utilisateur et les e-mails.'],
    ['📬', 'La boîte', 'Toujours la même : aucun dossier en plus.'],
  ],
  paths: (v) => [pathOf('exo', 'mailboxes', ['Boîtes aux lettres', v.u3.full, 'Adresses e-mail']), PSX([`Set-Mailbox -Identity ${v.u3.upn} -EmailAddresses @{add="${v.al}@entreprise.fr"}`])],
  notes: () => ['Une adresse ne peut exister qu’une fois dans tout le tenant.', 'L’adresse principale (celle d’envoi) ne change pas.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: T3(v), sites: SITES }).el; },
  react(e, v, st, S) { if (coach(e, v, st, S, `Boîtes aux lettres › ${v.u3.full} › Adresses e-mail.`)) return; if (e.type === 'x-alias') { if (e.upn === v.u3.upn && e.alias === `${v.al}@entreprise.fr`) { st.ok = true; S.coach('Alias ajouté ✓'); } else S.coach(`Il faut ${v.al}@entreprise.fr sur la boîte de ${v.u3.full}.`); } },
  objectives: [toolObj('mailboxes', 'Boîtes aux lettres'), { text: (v) => `Ajoute ${v.al}@entreprise.fr sur la boîte de ${v.u3.full}.`, solution: (v) => (v.route === 'clic' ? `${v.u3.full} › Adresses e-mail › ${v.al} › Ajouter.` : `Set-Mailbox -Identity ${v.u3.upn} -EmailAddresses @{add="${v.al}@entreprise.fr"}`), hints: [(v) => (v.route === 'clic' ? 'Onglet « Adresses e-mail ».' : '-EmailAddresses @{add="…"}')], done: (e, v) => e.type === 'x-alias' && e.upn === v.u3.upn && e.alias === `${v.al}@entreprise.fr` && viaOk(e, v) }],
  lesson: () => ['Alias = adresse en plus, même boîte.', 'Pas de licence.'],
  flemme: () => 'Une adresse en plus pour la même boîte.',
});

// ========== 5. Les salles de réunion ==========
const ROOMS = ['Océan', 'Atlantique', 'Horizon', 'Phare', 'Estuaire'];
const roomObjs = (pre = '') => [
  { text: (v) => `${pre}Crée la salle « Salle ${v.room} » (adresse ${v.rlogin}@entreprise.fr).`, solution: (v) => (v.route === 'clic' ? `Ressources › ＋ Ajouter une ressource › Salle / Salle ${v.room} / ${v.rlogin} › Créer.` : `New-Mailbox -Room -Name "Salle ${v.room}" -PrimarySmtpAddress ${v.rlogin}@entreprise.fr`), hints: [(v) => (v.route === 'clic' ? 'Menu Ressources.' : 'New-Mailbox -Room')], done: (e, v) => e.type === 'x-room-add' && e.upn === `${v.rlogin}@entreprise.fr` && e.kind === 'room' },
  { text: (v) => `Capacité ${v.cap} places et réservation automatique.`, solution: (v) => (v.route === 'clic' ? `À la création (ou onglet Réservation) : Capacité ${v.cap}, cocher « Accepter ou refuser automatiquement ».` : `Set-Mailbox -Identity ${v.rlogin}@entreprise.fr -ResourceCapacity ${v.cap} puis Set-CalendarProcessing -Identity ${v.rlogin}@entreprise.fr -AutomateProcessing AutoAccept`), hints: ['Sans réservation automatique, personne ne répond aux invitations de la salle.'], done: (e, v, st) => ['x-room-add', 'x-room'].includes(e.type) && (() => { const r = st.T.find(`${v.rlogin}@entreprise.fr`); return r && r.box.cap === v.cap && r.box.auto; })() },
];
const salle = mission({
  id: 'm365-z3-salle', island: 'm365', zone: 3, n: 5, minutes: 11,
  title: 'La salle de réunion',
  words: ['exchange'],
  variant: () => { const v = m3Variant(); v.room = pick(ROOMS); v.rlogin = `salle.${plainL(v.room)}`; v.cap = pick([6, 8, 10, 12]); return v; },
  ticket: (v) => tk(v, CAT, `Nouvelle salle ${v.room}`, `La nouvelle salle de réunion « Salle ${v.room} » (${v.cap} places) est prête. On veut la réserver dans Outlook en l’invitant aux réunions, et qu’elle accepte toute seule si elle est libre.`, 'Créer la boîte de salle, la capacité, la réservation automatique.', 'La salle se réserve dans Outlook.'),
  intro: () => '🧭 Une SALLE a sa propre boîte aux lettres (de type Salle). Pour la réserver, on l’invite à la réunion. Avec la RÉSERVATION AUTOMATIQUE, elle accepte si elle est libre et refuse si elle est prise. La CAPACITÉ aide Outlook à proposer la bonne salle.',
  schema: (v, st) => flow([['🏢', 'Boîte de salle', ''], ['👥', `${v.cap} places`, ''], ['✅', 'Accepte seule', '']], -1),
  kid: () => 'Une salle de réunion peut avoir sa propre boîte aux lettres. On l’invite comme une personne depuis Outlook. Elle accepte si elle est libre et refuse si elle est prise. Sans traitement automatique, les demandes restent sans réponse et deux réunions se croisent.',
  compare: () => [
    ['📅', 'La boîte de salle', 'Exchange › Ressources.'],
    ['🤖', 'Réservation automatique', 'Accepte ou refuse toute seule selon l’agenda.'],
  ],
  paths: (v) => [pathOf('exo', 'resources', ['Ressources', '＋ Ajouter une ressource']), PSX([`New-Mailbox -Room -Name "Salle ${v.room}"`, '-ResourceCapacity', 'Set-CalendarProcessing -AutomateProcessing AutoAccept'])],
  notes: () => ['Une boîte de salle n’a pas besoin de licence.', 'Les salles apparaissent dans « Ajouter une salle » d’Outlook.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: T3(v), sites: SITES }).el; },
  react(e, v, st, S) { if (coach(e, v, st, S, 'Menu de gauche : Ressources.')) return; if (e.type === 'x-room-add' && !e.auto && v.route === 'clic') S.coach('Salle créée, mais sans réservation automatique : onglet Réservation.'); },
  objectives: [toolObj('resources', 'Ressources'), ...roomObjs()],
  lesson: () => ['Salle = boîte de type Salle.', 'Capacité + réservation automatique.'],
  flemme: () => 'Boîte de salle + réservation automatique.',
});

// ========== 6. Boss : l'accueil change ==========
const boss = mission({
  id: 'm365-z3-boss', island: 'm365', zone: 3, n: 6, minutes: 17, boss: true,
  title: 'L’accueil change',
  words: ['boitepartagee', 'alias', 'exchange'],
  variant: () => { const v = m3Variant(); v.room = pick(ROOMS); v.rlogin = `salle.${plainL(v.room)}`; v.cap = pick([8, 10, 12]); return v; },
  ticket: (v) => tk(v, CAT, 'Réorganisation de l’accueil', `Jusqu’ici, accueil@ était une liste de distribution (« Liste Accueil ») : chaque mail arrivait en copie chez tout le monde, et personne ne savait qui avait répondu. On la remplace par une boîte partagée « Accueil » (accueil@entreprise.fr) pour ${v.u.first}, ${v.u2.first} et ${v.u3.first} : lire et répondre au nom d’accueil@. Et crée la « Salle ${v.room} » (${v.cap} places, réservation automatique).`, 'Libérer l’adresse, créer la boîte partagée, les droits, la salle.', 'L’accueil a sa boîte partagée et sa salle.'),
  intro: () => '👑 Une adresse n’existe qu’UNE fois. Tant que la liste de distribution porte accueil@, impossible de créer la boîte partagée avec la même adresse : il faut d’abord supprimer la liste. Ensuite : la boîte, les droits (Accès total + Envoyer en tant que) pour les trois, et la salle.',
  schema: (v, st) => flow([['🗑', 'Liste supprimée', st.d ? '✓' : ''], ['📬', 'accueil@', st.c ? '✓' : ''], ['🔓', 'Droits ×3', st.r ? '✓' : ''], ['🏢', 'Salle', st.room ? '✓' : '']], [st.d, st.c, st.r, st.room].filter(Boolean).length - 1),
  kid: () => 'Une adresse ne peut appartenir qu’à un seul objet. Pour créer une boîte partagée accueil@, il faut d’abord supprimer la liste de distribution qui utilise ce nom. Sinon, Exchange refuse avec « adresse déjà utilisée ».',
  compare: () => [
    ['📢', 'Liste de distribution', 'Envoie une copie à chacun : on ne sait pas qui a répondu.'],
    ['📬', 'Boîte partagée', 'Une seule boîte commune : tout le monde voit les réponses.'],
  ],
  paths: () => [pathOf('exo', 'groups', ['Groupes', 'Liste Accueil', '🗑 Supprimer le groupe']), pathOf('exo', 'mailboxes', ['Boîtes aux lettres', '＋ Ajouter une boîte aux lettres partagée']), PSX(['Remove-DistributionGroup -Identity accueil@entreprise.fr', 'New-Mailbox -Shared …', 'Add-MailboxPermission / Add-RecipientPermission', 'New-Mailbox -Room …'])],
  notes: () => ['Les deux chemins marchent ici : centre Exchange ou PowerShell, comme tu préfères.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: T3(v, (t) => { t.groups.push({ name: 'Liste Accueil', type: 'dl', mail: 'accueil@entreprise.fr', members: [v.u.upn, v.u2.upn, v.u3.upn] }); }), sites: SITES }).el; },
  react(e, v, st, S) {
    if (v.route === 'clic' && m3Coach(e, v, st, S, 'exo', 'Commence par Groupes : la liste qui porte accueil@.')) return;
    if (e.type === 'x-err') { S.coach(`${e.addr} est encore portée par ${e.by}. Supprime d’abord la liste (Groupes).`); return; }
    if (e.type === 'x-dl-del' && e.name === 'Liste Accueil') { st.d = true; S.coach('Liste supprimée ✓ L’adresse accueil@ est libre.'); }
    if (e.type === 'x-shared-add' && e.upn === 'accueil@entreprise.fr') { st.c = true; S.coach('Boîte créée ✓ Les droits maintenant.'); }
    if (e.type === 'x-deleg') { const b = st.T.find('accueil@entreprise.fr')?.box; st.r = !!b && [v.u, v.u2, v.u3].every((u) => b.full.includes(u.upn) && b.sendAs.includes(u.upn)); }
    if (['x-room-add', 'x-room'].includes(e.type)) { const r = st.T.find(`${v.rlogin}@entreprise.fr`); st.room = !!r && r.box.cap === v.cap && r.box.auto; }
  },
  objectives: [
    { text: 'Libère l’adresse accueil@ : supprime la liste de distribution « Liste Accueil ».', solution: (v) => 'Centre Exchange › Groupes › Liste Accueil › 🗑 Supprimer le groupe › Supprimer (ou Remove-DistributionGroup -Identity accueil@entreprise.fr).', hints: ['Une adresse n’existe qu’une fois.', 'Menu Groupes.'], done: (e) => e.type === 'x-dl-del' && e.name === 'Liste Accueil' },
    { text: 'Crée la boîte partagée « Accueil » (accueil@entreprise.fr).', solution: '＋ Ajouter une boîte aux lettres partagée › Accueil / accueil › Créer (ou New-Mailbox -Shared -Name "Accueil" -PrimarySmtpAddress accueil@entreprise.fr).', hints: ['Boîtes aux lettres.'], done: (e) => e.type === 'x-shared-add' && e.upn === 'accueil@entreprise.fr' },
    { text: (v) => `Donne Accès total et Envoyer en tant que à ${v.u.first}, ${v.u2.first} et ${v.u3.first}.`, solution: 'Accueil › Délégation : les trois dans « Accès total » et dans « Envoyer en tant que ».', hints: ['Six ajouts en tout.'], done: (e, v, st) => e.type === 'x-deleg' && (() => { const b = st.T.find('accueil@entreprise.fr')?.box; return !!b && [v.u, v.u2, v.u3].every((u) => b.full.includes(u.upn) && b.sendAs.includes(u.upn)); })() },
    ...roomObjs('Et la salle : ').map((o, i) => ({ ...o, done: (e, v, st) => (i === 0 ? e.type === 'x-room-add' && e.upn === `${v.rlogin}@entreprise.fr` : o.done(e, v, st)) }))],
  lesson: () => ['Une adresse n’existe qu’une fois.', 'Liste = copies ; boîte partagée = une boîte commune.', 'Accès total + Envoyer en tant que.'],
  flemme: () => 'Libérer, créer, droits, salle.',
});

export const M365_Z3 = [types, partagee, droits, alias, salle, boss];
