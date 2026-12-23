// Île Windows & GPO · Zone 0 · Les bases : domaine, Active Directory, comptes, OU/groupes/GPO, consoles.
// Des comparaisons d'abord, puis c'est le joueur qui trouve (exercices, et manipulations depuis le bureau).
import { mission } from '../engine.js';
import { adSchema, lan } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { openObj, deskCoach, PATHS, de } from './common.js';
import { SAM, DOMAIN, lessonTicket, winVariant, domainPC, dcServer, baseDir, secLog, GPO_DEFAULTS, shuffle, people } from './windows-common.js';
import { h, pick, rint } from '../ui.js';

const take = (a, n) => shuffle(a).slice(0, n);
const lesson = (def) => mission({ island: 'windows', zone: 0, intro: () => '🧭 Pas de panne aujourd’hui : Sam t’apprend les bases. D’abord on comprend avec des comparaisons, ensuite c’est toi qui trouves.', start: () => 'Aux exercices →', where: () => 'Exercices · c’est toi qui trouves', ...def });
const exSim = (list) => (v, S) => exercises(S, list(v)).el;
const exObj = (id, text, solution, hints) => ({ text, solution, hints: hints || ['Chaque erreur affiche une explication : lis-la.', 'Reviens aux explications du début (💡 Pour comprendre).'], done: (e) => e.type === 'ex-done' && e.id === id });
const domSchema = (v, st = {}) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: 'Entreprise', depth: 0, kind: 'ou' }, { text: 'Utilisateurs', depth: 1, kind: 'ou' }, { text: v.svc?.name || 'Comptabilité', depth: 2, kind: 'ou' }, { text: 'Groupes', depth: 1, kind: 'ou' }, { text: 'Ordinateurs', depth: 1, kind: 'ou' }],
  pcs: [{ name: v.host || 'PC-COMPTA-03', login: v.user?.login || 'lea.lopez', state: st.ok ? 'ok' : 'neutral', line: st.ok ? 'trouvé ✓' : 'membre du domaine' }] });

// ========== 1. Groupe de travail ou domaine ? ==========
const SITU = [
  { t: 'Chaque PC a ses propres comptes', cat: 'wg', why: 'Chacun chez soi : c’est le groupe de travail.' },
  { t: 'Un seul compte pour ouvrir n’importe quel PC de l’entreprise', cat: 'dom', why: 'Le compte est dans l’annuaire central : c’est le domaine.' },
  { t: 'On change son mot de passe une fois, pour tous les PC', cat: 'dom', why: 'Le mot de passe est gardé par le serveur : domaine.' },
  { t: 'Une petite boutique avec 3 PC', cat: 'wg', why: 'À 3 PC, un groupe de travail suffit.' },
  { t: 'Une entreprise de 80 salariés', cat: 'dom', why: 'À 80, on ne crée pas 80 comptes sur 80 PC : domaine.' },
  { t: 'Une règle appliquée d’un coup à tous les PC (GPO)', cat: 'dom', why: 'Les GPO n’existent qu’avec un domaine.' },
  { t: 'Pour ajouter quelqu’un, il faut créer son compte sur chaque PC', cat: 'wg', why: 'C’est la galère du groupe de travail.' },
  { t: 'Un serveur vérifie tous les mots de passe', cat: 'dom', why: 'Ce serveur, c’est le contrôleur de domaine.' },
];
const domaine = lesson({
  id: 'windows-z0-domaine', n: 1, minutes: 8,
  title: 'Groupe de travail ou domaine ?',
  words: ['groupetravail', 'domaine', 'dc'],
  variant: () => ({ ...winVariant(), items: take(SITU, 7) }),
  ticket: lessonTicket('Bienvenue dans l’équipe !', 'Salut ! Sur l’île Windows, tout tourne autour du « domaine ». Avant de toucher aux comptes, je veux que tu saches ce que c’est, et pourquoi une entreprise en a besoin.', 'Comprendre groupe de travail et domaine.', 'Tu sais pourquoi une entreprise a un domaine.'),
  schema: (v) => domSchema(v),
  kid: () => 'Dans un groupe de travail, chaque PC garde ses propres comptes : il faut tout créer PC par PC. Dans un domaine, un serveur garde tous les comptes : le même identifiant ouvre tous les PC, et les règles sont les mêmes partout. Presque toutes les entreprises de plus de quelques postes utilisent un domaine.',
  compare: () => [
    ['💻', 'Groupe de travail', 'Le réglage par défaut de Windows. Les comptes sont sur chaque PC. Convient à un tout petit bureau.'],
    ['🏢', 'Domaine', 'Les comptes et les règles sont gérés au même endroit, sur un serveur.'],
    ['🗂️', 'Active Directory (AD)', 'L’annuaire du domaine : comptes, groupes, PC.'],
    ['🖥️', 'Contrôleur de domaine', 'Le serveur qui vérifie les mots de passe (ici SRV-DC01). Panne : s’il est injoignable, plus de nouvelle connexion ni d’accès aux dossiers.'],
  ],
  notes: () => ['En entreprise, presque tous les PC sont « membres du domaine ».'],
  sim: exSim((v) => [
    { id: 'sort', kind: 'sort', title: 'Groupe de travail ou domaine ?', intro: 'Range chaque phrase.', cats: [{ id: 'wg', label: '🏘️ Groupe de travail (chacun chez soi)' }, { id: 'dom', label: '🏫 Domaine (un annuaire central)' }], items: v.items },
    { id: 'why', kind: 'choose', title: 'Pourquoi un domaine ?', questions: [
      { q: 'Léa change de bureau et prend un autre PC. Avec un domaine…', options: [
        { t: 'Elle se connecte avec son compte habituel, rien à créer', ok: true, f: 'Oui : son compte est dans l’annuaire, pas dans le PC.' },
        { t: 'Il faut lui créer un compte sur le nouveau PC', f: 'Ça, c’est le groupe de travail.' },
        { t: 'Elle doit utiliser le compte de l’ancien occupant', f: 'Jamais : chacun son compte.' }] },
      { q: 'Qui vérifie le mot de passe quand Léa ouvre sa session ?', options: [
        { t: 'Le contrôleur de domaine (le serveur)', ok: true, f: 'Oui : c’est son rôle principal.' },
        { t: 'Le PC tout seul', f: 'Pas pour un compte du domaine : le PC demande au serveur.' },
        { t: 'La box Internet', f: 'La box ne connaît pas les comptes Windows.' }] },
      { q: 'Le contrôleur de domaine est en panne. Que se passe-t-il le lendemain matin ?', options: [
        { t: 'Les gens ont du mal à se connecter : plus aucun serveur ne vérifie les mots de passe', ok: true, f: 'Oui (Windows garde un petit souvenir des dernières connexions, mais le reste bloque). C’est pour ça qu’on en a souvent deux.' },
        { t: 'Rien du tout', f: 'Le DC est au cœur de tout : comptes, mots de passe, GPO.' },
        { t: 'Internet ne marche plus', f: 'Internet passe par la box. Mais le DC fait souvent aussi le DNS…' }] }] },
  ]),
  objectives: [exObj('sort', 'Range les situations : groupe de travail ou domaine.', 'Chacun chez soi = groupe de travail ; un annuaire central = domaine.'), exObj('why', 'Réponds aux questions.', 'Le compte est dans l’annuaire ; le DC vérifie les mots de passe.')],
  quizzes: [{ after: 1, q: () => 'Comment s’appelle l’annuaire central de Windows ?', options: () => [{ t: 'Active Directory', ok: true, f: 'Oui : AD, rangé sur le contrôleur de domaine.' }, { t: 'Le Panneau de configuration', f: 'Non, c’est sur chaque PC.' }, { t: 'Le DNS', f: 'Le DNS est l’annuaire des noms → adresses IP.' }] }],
  lesson: () => ['Groupe de travail : chaque PC a ses comptes. Domaine : un annuaire central (Active Directory).', 'Le contrôleur de domaine (SRV-DC01) garde l’annuaire et vérifie les mots de passe.', 'Avec un domaine : un compte pour tous les PC, et des règles pour tous (GPO).'],
  flemme: () => 'Domaine = comptes centralisés (AD) sur le contrôleur de domaine.',
});

// ========== 2. Active Directory et le contrôleur de domaine (sur un PC) ==========
const IN_AD = [
  { t: 'Le compte de Léa', cat: 'in', why: 'Les comptes du domaine sont dans l’annuaire.' }, { t: 'Le groupe « GG_COMPTA »', cat: 'in', why: 'Les groupes sont dans l’annuaire.' },
  { t: 'Le PC PC-COMPTA-03', cat: 'in', why: 'Chaque PC membre du domaine a sa fiche dans l’annuaire.' }, { t: 'Les OU (les dossiers de l’annuaire)', cat: 'in', why: 'Les OU rangent l’annuaire.' },
  { t: 'Le fichier « Budget 2026.xlsx »', cat: 'out', why: 'Les fichiers sont sur le serveur de fichiers, pas dans l’annuaire.' }, { t: 'Les e-mails de Léa', cat: 'out', why: 'Les e-mails sont dans la messagerie (Microsoft 365).' },
  { t: 'Le fond d’écran de Léa', cat: 'out', why: 'C’est un réglage du PC (une GPO peut le choisir, mais l’image n’est pas dans l’annuaire).' },
];
const ABOUTP = PATHS.about;
const adDc = mission({
  id: 'windows-z0-ad', island: 'windows', zone: 0, n: 2, minutes: 10,
  title: 'L’annuaire et son gardien',
  words: ['ad', 'dc', 'domaine', 'logonserver'],
  variant: () => winVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Windows & GPO', subject: 'Le domaine de ce PC', message: `Va sur le PC ${v.host}. Trouve le nom du domaine dont il est membre, son nom complet, et le nom du contrôleur de domaine qui a vérifié le mot de passe ce matin.`, short: 'Trouver le domaine, le nom complet du PC et le contrôleur de domaine.', solved: 'Tu sais lire le domaine d’un PC et trouver son contrôleur.' }),
  intro: () => '🧭 Un PC membre du domaine connaît son domaine. Et il sait quel serveur l’a laissé entrer ce matin.',
  schema: (v, st) => domSchema(v, st),
  kid: () => 'Un PC du domaine porte le nom du domaine dans son nom complet. À l’ouverture de session, un contrôleur de domaine vérifie le mot de passe. Savoir lequel a répondu aide au dépannage, par exemple quand un PC interroge le serveur d’un autre site et met longtemps à ouvrir la session.',
  compare: (v) => [
    ['🏢', 'Le domaine', `Son nom ici : ${DOMAIN}. On le lit dans Paramètres › Système › Informations.`],
    ['🏷️', 'Nom complet du PC', 'Le nom du PC + le domaine : PC-COMPTA-03.entreprise.local.'],
    ['🖥️', 'Le serveur d’ouverture de session', 'Le contrôleur de domaine qui a vérifié le mot de passe. Commande : set logonserver.'],
  ],
  paths: () => [ABOUTP, PATHS.cmd, { goal: 'Qui m’a laissé entrer ?', clic: ['cmd', 'set logonserver'], raccourci: ['cmd', 'set logonserver'] }],
  notes: () => ['set logonserver (ou echo %logonserver%) : le contrôleur qui a vérifié le mot de passe.', 'systeminfo affiche aussi le domaine.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${v.host} · tu pars du bureau`,
  sim(v, S) {
    const { el } = domainPC(v, S, { show: ['cmd', 'net'] });
    const ex = exercises(S, [
      { id: 'read', kind: 'ask', title: '🏫 Ce que tu as trouvé', questions: [
        { q: 'Le nom du domaine :', a: [DOMAIN], ph: '…', why: 'Paramètres › Informations › « Domaine », ou systeminfo › « Domaine ».', ok: 'Le nom de l’école.' },
        { q: 'Le nom complet du PC :', a: [`${v.host}.${DOMAIN}`], ph: 'NOM.domaine', why: 'Le nom du PC, un point, puis le domaine.', ok: 'Il identifie le PC dans tout le réseau.' },
        { q: 'Le contrôleur de domaine de ce matin :', a: ['SRV-DC01', '\\\\SRV-DC01'], ph: 'SRV-…', why: 'set logonserver → LOGONSERVER=\\\\…', ok: 'Le serveur qui tient l’annuaire et vérifie les mots de passe.' }] },
      { id: 'inad', kind: 'sort', title: '🗂️ Dans l’annuaire ou pas ?', intro: 'Active Directory range les comptes, les groupes et les PC. Pas les fichiers !', cats: [{ id: 'in', label: '🗂️ Dans Active Directory' }, { id: 'out', label: '📦 Ailleurs' }], items: IN_AD },
    ]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'sh-start' && v.route === 'clic' && !st.opened?.about) { S.coach('Touche « Paramètres » (la roue ⚙), dans la liste.'); return; }
    if (e.type === 'about-open') S.coach('Lis la ligne « Domaine ». Puis ouvre l’invite de commandes pour trouver le contrôleur de domaine.');
    if (deskCoach(e, v, st, S, { about: 'Paramètres', cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd') S.coach('Demande au PC le serveur qui l’a laissé entrer : set logonserver');
    if (e.type === 'env' && /logonserver|\*/.test(e.name)) { st.ok = true; S.coach('LOGONSERVER = le contrôleur de domaine. Réponds sous le PC.'); }
    if (e.type === 'systeminfo') { st.ok = true; S.coach('Cherche les lignes « Domaine » et « Serveur d’ouverture de session ».'); }
  },
  objectives: [
    openObj('about', 'Paramètres › Informations', ABOUTP),
    openObj('cmd', 'l’invite de commandes', PATHS.cmd),
    { type: 'cmd', text: 'Demande au PC quel serveur l’a laissé entrer.', solution: 'set logonserver', hints: ['C’est une « variable » de Windows : LOGONSERVER.', 'set logonserver (ou echo %logonserver%)'], done: (e) => (e.type === 'env' && /logonserver|\*/.test(e.name)) || e.type === 'systeminfo' },
    exObj('read', 'Écris le domaine, le nom complet du PC et le contrôleur.', (v) => `${DOMAIN} · ${v.host}.${DOMAIN} · SRV-DC01.`),
    exObj('inad', 'Range : dans l’annuaire ou ailleurs ?', 'Comptes, groupes, PC, OU = dans l’annuaire.'),
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi le serveur d’ouverture de session est-il utile au technicien ?', options: () => [{ t: 'Si quelqu’un n’arrive pas à se connecter, on sait quel serveur interroger', ok: true, f: 'Oui : c’est sur ce serveur qu’on lira les journaux (zone 4).' }, { t: 'Pour connaître l’adresse Internet', f: 'Non, ça n’a rien à voir.' }, { t: 'Pour imprimer', f: 'Non.' }] }],
  lesson: () => ['Paramètres › Informations : le domaine du PC.', 'set logonserver : le contrôleur de domaine qui a vérifié le mot de passe.', 'Active Directory range les comptes, groupes, PC et OU. Pas les fichiers.'],
  flemme: () => 'Domaine : Paramètres › Informations. Le contrôleur : set logonserver.',
});

// ========== 3. Compte local, compte de domaine ==========
const LOGINS = (v) => [
  { t: `ENTREPRISE\\${v.user.login}`, cat: 'dom', why: 'DOMAINE\\nom : un compte du domaine.' },
  { t: `${v.user.login}@${DOMAIN}`, cat: 'dom', why: 'nom@domaine (l’UPN) : un compte du domaine.' },
  { t: '.\\admin.local', cat: 'loc', why: 'Le point veut dire « ce PC-ci » : compte local.' },
  { t: `${v.host}\\admin.local`, cat: 'loc', why: 'NOMDUPC\\nom : un compte local de ce PC.' },
  { t: 'ENTREPRISE\\Administrateur', cat: 'dom', why: 'L’administrateur du domaine : compte du domaine.' },
  { t: `${v.host}\\Administrateur`, cat: 'loc', why: 'L’administrateur local du PC.' },
];
const comptes = mission({
  id: 'windows-z0-comptes', island: 'windows', zone: 0, n: 3, minutes: 10,
  title: 'Compte local ou compte du domaine ?',
  words: ['comptelocal', 'upn', 'whoami', 'domaine'],
  variant: () => winVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Windows & GPO', subject: 'Qui est connecté ?', message: `Va sur le PC ${v.host}. Avec quel compte la session est-elle ouverte : un compte local ou un compte du domaine ? Montre-le avec les commandes, puis apprends à reconnaître les deux sortes de comptes.`, short: 'Lire le compte connecté (whoami) et reconnaître local / domaine.', solved: 'Tu reconnais un compte local d’un compte du domaine.' }),
  intro: () => '🧭 Sur l’écran de connexion, on peut taper un compte du domaine OU un compte qui n’existe que sur ce PC. Il faut savoir les reconnaître.',
  schema: (v, st) => domSchema(v, st),
  kid: () => 'Un compte local existe sur un seul PC. Un compte du domaine existe dans l’annuaire de l’entreprise et marche sur tous les PC du domaine. Panne typique : la personne tape le bon mot de passe, mais Windows cherche le compte au mauvais endroit et le refuse.',
  compare: () => [
    ['🔑', 'Compte local', '.\\nom ou NOMDUPC\\nom : il n’existe que sur ce PC.'],
    ['🪪', 'Compte du domaine', 'ENTREPRISE\\prenom.nom : il marche sur tous les PC du domaine.'],
    ['📧', 'L’UPN', 'prenom.nom@entreprise.local : le même compte du domaine, écrit comme un e-mail.'],
    ['🙋', 'whoami', 'La commande qui affiche le compte de la session ouverte.'],
  ],
  paths: () => [PATHS.cmd, { goal: 'Qui suis-je ?', clic: ['whoami', 'whoami /upn'], raccourci: ['whoami', 'whoami /upn'] }],
  notes: () => ['whoami → DOMAINE\\nom. La partie avant la barre « \\ » dit où vit le compte.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${v.host} · tu pars du bureau`,
  sim(v, S) {
    const { el } = domainPC(v, S, { show: ['cmd', 'net'] });
    const ex = exercises(S, [
      { id: 'who', kind: 'ask', title: '🙋 La session ouverte', questions: [
        { q: 'Avant la barre « \\ » de whoami, il y a :', a: ['entreprise'], ph: '…', why: 'whoami affiche domaine\\nom : écris la première partie.', ok: 'C’est le domaine : compte du domaine.' },
        { q: 'L’UPN de la session (whoami /upn) :', a: [`${v.user.login}@${DOMAIN}`], ph: 'nom@…', why: 'Tape whoami /upn dans la console.', ok: 'Le même compte, en format e-mail.' }] },
      { id: 'sort', kind: 'sort', title: '🔑 Local ou domaine ?', intro: 'Regarde ce qu’il y a avant la barre « \\ » (ou après le @).', cats: [{ id: 'loc', label: '🔑 Compte local (ce PC seulement)' }, { id: 'dom', label: '🪪 Compte du domaine' }], items: LOGINS(v) },
    ]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd') S.coach('Demande « qui suis-je ? » en anglais : whoami');
    if (e.type === 'whoami' && e.opt === '') { st.w = true; S.coach('domaine\\nom. Et en format e-mail ? whoami /upn'); }
    if (e.type === 'whoami' && e.opt === 'upn') { st.ok = true; S.coach('Réponds sous le PC.'); }
  },
  objectives: [
    openObj('cmd', 'l’invite de commandes', PATHS.cmd),
    { type: 'cmd', text: 'Affiche le compte connecté, puis son UPN.', solution: 'whoami · whoami /upn', hints: ['« Qui suis-je » en anglais, collé : whoami.', 'whoami /upn'], done: (e, v, st) => e.type === 'whoami' && e.opt === 'upn' && !!st.w },
    exObj('who', 'Lis la session : domaine et UPN.', (v) => `entreprise · ${v.user.login}@${DOMAIN}`),
    exObj('sort', 'Range les comptes : local ou domaine.', 'Le point ou le nom du PC = local ; ENTREPRISE ou @entreprise.local = domaine.'),
  ],
  quizzes: [{ after: 3, q: () => 'Sur l’écran de connexion, on tape « .\\admin.local ». À quoi sert le point ?', options: () => [{ t: 'À dire « le compte de CE PC », pas celui du domaine', ok: true, f: 'Oui : le point remplace le nom du PC.' }, { t: 'C’est une faute de frappe', f: 'Non, c’est voulu.' }, { t: 'À se connecter plus vite', f: 'Non : il choisit où vit le compte.' }] }],
  lesson: () => ['whoami : DOMAINE\\nom ; whoami /upn : nom@domaine.', 'Compte local : .\\nom ou NOMDUPC\\nom, sur ce PC seulement.', 'Compte du domaine : ENTREPRISE\\nom ou nom@entreprise.local, sur tous les PC.'],
  flemme: () => 'whoami : DOMAINE\\nom. Le point (.\\nom) = compte local.',
});

// ========== 4. OU, groupes, GPO ==========
const NEEDS = [
  { t: 'Ranger les comptes de la Compta ensemble', cat: 'ou', why: 'Ranger des comptes = une OU.' },
  { t: 'Ranger les PC portables à part', cat: 'ou', why: 'Ranger des objets = OU.' },
  { t: 'Donner l’accès au dossier Compta à 6 personnes', cat: 'grp', why: 'Donner un droit à plusieurs personnes = un groupe.' },
  { t: 'Envoyer un e-mail à toute l’équipe commerciale', cat: 'grp', why: 'Une liste de personnes = un groupe (de distribution).' },
  { t: 'Bloquer le Panneau de configuration à l’accueil', cat: 'gpo', why: 'Une règle appliquée tout seul = une GPO.' },
  { t: 'Mettre le même fond d’écran sur tous les PC', cat: 'gpo', why: 'Un réglage pour tous les PC = une GPO.' },
  { t: 'Connecter le lecteur S: pour un service', cat: 'gpo', why: 'Un lecteur mappé automatiquement = une GPO.' },
  { t: 'Permettre à 3 personnes d’imprimer en couleur', cat: 'grp', why: 'Un droit pour quelques personnes = un groupe.' },
];
const annuaire = lesson({
  id: 'windows-z0-annuaire', n: 4, minutes: 9,
  title: 'OU, groupes et GPO',
  words: ['ou', 'groupe', 'gpo'],
  variant: () => ({ ...winVariant(), items: take(NEEDS, 7) }),
  ticket: lessonTicket('Les trois outils de l’annuaire', 'Dans Active Directory, on range avec des OU, on donne des droits avec des groupes, et on applique des règles avec des GPO. On confond souvent les trois : à toi de les ranger.', 'Savoir à quoi servent OU, groupes et GPO.', 'Tu sais choisir entre OU, groupe et GPO.'),
  schema: (v) => domSchema(v),
  kid: () => 'L’annuaire contient trois choses à ne pas confondre. L’OU range les comptes et les PC. Le groupe donne des droits à plusieurs personnes. La GPO applique des réglages automatiquement. Les mélanger est l’erreur la plus fréquente au début.',
  compare: () => [
    ['🗄️', 'OU (unité d’organisation)', 'Un dossier de l’annuaire : on y RANGE des comptes ou des PC.'],
    ['👥', 'Groupe', 'Une liste de comptes : on lui DONNE des droits (dossier, imprimante).'],
    ['📜', 'GPO (stratégie de groupe)', 'Des réglages : ils s’APPLIQUENT tout seuls aux comptes ou PC rangés dans une OU.'],
  ],
  notes: () => ['Retiens trois verbes : ranger (OU), donner (groupe), appliquer (GPO).'],
  sim: exSim((v) => [
    { id: 'sort', kind: 'sort', title: 'OU, groupe ou GPO ?', intro: 'Pour chaque besoin, quel outil ?', cats: [{ id: 'ou', label: '🗄️ OU : ranger' }, { id: 'grp', label: '👥 Groupe : donner un droit' }, { id: 'gpo', label: '📜 GPO : appliquer une règle' }], items: v.items },
    { id: 'link', kind: 'choose', title: 'Qui va avec qui ?', questions: [
      { q: 'Une GPO s’applique aux comptes…', options: [{ t: 'rangés dans l’OU où elle est liée (et en dessous)', ok: true, f: 'Oui : la GPO se « lie » à une OU.' }, { t: 'membres d’un groupe, partout', f: 'Pas directement : une GPO se lie à une OU (on peut filtrer par groupe, zone 6).' }, { t: 'de tout le monde, toujours', f: 'Seulement si elle est liée au domaine entier.' }] },
      { q: 'Peut-on donner l’accès à un dossier à une OU ?', options: [{ t: 'Non : les droits se donnent à des groupes (ou des comptes)', ok: true, f: 'Oui : une OU range, elle ne reçoit pas de droits.' }, { t: 'Oui, c’est la bonne méthode', f: 'Non, on utilise un groupe.' }, { t: 'Oui, mais seulement le lundi', f: '😄 Non.' }] },
      { q: 'Un compte peut être…', options: [{ t: 'dans UNE seule OU, mais dans PLUSIEURS groupes', ok: true, f: 'Oui : une seule OU, mais plusieurs groupes.' }, { t: 'dans plusieurs OU', f: 'Non : un compte est rangé à un seul endroit.' }, { t: 'dans un seul groupe', f: 'Non : on peut être dans beaucoup de groupes.' }] }] },
  ]),
  objectives: [exObj('sort', 'Range chaque besoin : OU, groupe ou GPO.', 'Ranger = OU ; donner un droit = groupe ; règle automatique = GPO.'), exObj('link', 'Réponds aux questions.', 'GPO → OU ; droits → groupes ; un compte : une OU, plusieurs groupes.')],
  quizzes: [{ after: 1, q: () => 'Pour que le lecteur S: arrive chez tous les comptables, on fait…', options: () => [{ t: 'Une GPO liée à l’OU de la Comptabilité', ok: true, f: 'Oui (zone 6).' }, { t: 'Un groupe sans rien d’autre', f: 'Le groupe donne le droit d’ouvrir le dossier ; la GPO connecte le lecteur.' }, { t: 'Une nouvelle OU', f: 'L’OU range ; c’est la GPO qui agit.' }] }],
  lesson: () => ['OU = ranger (un compte dans une seule OU).', 'Groupe = donner des droits à plusieurs personnes.', 'GPO = une règle liée à une OU, appliquée toute seule.'],
  flemme: () => 'Ranger = OU, donner = groupe, appliquer = GPO.',
});

// ========== 5. Les consoles de l'administrateur (sur le serveur) ==========
const consoles = mission({
  id: 'windows-z0-consoles', island: 'windows', zone: 0, n: 5, minutes: 12,
  title: 'Les consoles de l’administrateur',
  words: ['msc', 'ad', 'gpo'],
  variant: () => { const v = winVariant(); return { ...v, n: rint(3, 5), bad: v.people[0] }; },
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Formation › Windows & GPO', subject: 'Le tour des consoles', message: `Sur le serveur SRV-DC01, ouvre les trois consoles qu’on utilise tous les jours : l’annuaire, les GPO et les journaux. Dans chacune, trouve une information : combien de comptes dans l’OU ${v.svc.name}, la GPO liée au domaine, et le numéro (ID) des échecs de connexion.`, short: 'Ouvrir ADUC, GPMC, l’Observateur d’événements et y lire une information.', solved: 'Tu connais les trois consoles du quotidien.' }),
  intro: () => '🧭 Sur le serveur, tout se fait dans des « consoles ». Deux chemins : le Gestionnaire de serveur › Outils, ou ⊞ + R avec leur nom en .msc.',
  schema: (v) => domSchema(v),
  kid: () => 'Une console est une fenêtre d’administration de Windows. On l’ouvre en tapant son nom dans Exécuter (⊞+R). Trois consoles servent tous les jours : une pour les comptes, une pour les règles, une pour les journaux.',
  compare: () => [
    ['🗂️', 'dsa.msc', 'Utilisateurs et ordinateurs Active Directory : les comptes, groupes, OU.'],
    ['📜', 'gpmc.msc', 'Gestion de stratégie de groupe : les GPO.'],
    ['📓', 'eventvwr.msc', 'Observateur d’événements : le serveur y note les connexions, les erreurs, les comptes verrouillés.'],
  ],
  paths: () => [PATHS.aduc, PATHS.gpmc, PATHS.eventvwr],
  notes: () => ['Le Gestionnaire de serveur s’ouvre tout seul : son menu « Outils » liste toutes les consoles.'],
  start: () => 'Aller sur le serveur →',
  where: () => 'Serveur SRV-DC01 · tu pars du bureau du serveur',
  sim(v, S) {
    const users = v.people.slice(0, v.n).map((p, i) => ({ id: `u${i}`, parent: `ou-${v.svc.code}`, first: p.first, last: p.last, login: p.login }));
    const dir = baseDir(v, { services: [v.svc, { code: 'AUTRE', name: v.svc.code === 'COM' ? 'Logistique' : 'Commercial' }], users: [...users, { id: 'x', parent: 'ou-AUTRE', first: v.user.first, last: v.user.last, login: v.user.login }] });
    const logs = { Sécurité: secLog([{ id: 4624, user: v.user.login, pc: v.host, min: 50 }, { id: 4625, user: v.bad.login, pc: `PC-${v.svc.code}-07`, min: 31 }, { id: 4624, user: v.bad.login, pc: `PC-${v.svc.code}-07`, min: 30 }, { id: 4625, user: 'admin', pc: 'INCONNU', min: 12 }, { id: 4624, user: users[0].login, pc: v.host, min: 5 }]), Système: [], Application: [] };
    const srv = dcServer(v, S, { dir, gpos: GPO_DEFAULTS(dir), logs, apps: ['aduc', 'gpmc', 'eventvwr'] });
    const ex = exercises(S, [{ id: 'read', kind: 'ask', title: '🔎 Ce que tu as trouvé', questions: [
      { q: `Combien de comptes dans l’OU ${v.svc.name} ?`, a: [String(v.n)], ph: 'un nombre', why: `Annuaire › Entreprise › Utilisateurs › ${v.svc.name} : compte les lignes.`, ok: 'Bien compté.' },
      { q: 'Le nom de la GPO liée au domaine :', a: ['Default Domain Policy'], ph: 'Default…', why: 'Console des GPO › entreprise.local : la GPO liée juste en dessous.', ok: 'La règle de base de tout le domaine (les mots de passe, zone 4).' },
      { q: 'L’ID des « Échec d’ouverture de session » :', a: ['4625'], ph: 'un nombre', why: 'Observateur › Journaux Windows › Sécurité : colonne « ID » des lignes « Échec de l’audit ».', ok: 'À retenir : 4625 = mauvais mot de passe.' }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { aduc: '« Utilisateurs et ordinateurs Active Directory »', gpmc: '« Gestion de stratégie de groupe »', eventvwr: 'l’Observateur d’événements' })) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`Ouvre Entreprise › Utilisateurs › ${v.svc.name} et compte les comptes.`);
    if (e.type === 'app-open' && e.id === 'gpmc') S.coach('Regarde sous entreprise.local : la GPO liée au domaine.');
    if (e.type === 'app-open' && e.id === 'eventvwr') S.coach('Journaux Windows › Sécurité. Les lignes « Échec de l’audit » : quel ID ?');
  },
  objectives: [
    openObj('aduc', '« Utilisateurs et ordinateurs Active Directory »', PATHS.aduc),
    openObj('gpmc', '« Gestion de stratégie de groupe »', PATHS.gpmc),
    openObj('eventvwr', 'l’Observateur d’événements', PATHS.eventvwr),
    exObj('read', 'Écris ce que tu as trouvé dans chaque console.', (v) => `${v.n} comptes · Default Domain Policy · 4625.`, ['Chaque question dit dans quelle console chercher.', 'Pour le journal : Journaux Windows › Sécurité.']),
  ],
  quizzes: [{ after: 2, q: () => 'Que tape-t-on dans ⊞ + R pour ouvrir l’annuaire ?', options: () => [{ t: 'dsa.msc', ok: true, f: 'Oui (Directory Service Administration).' }, { t: 'gpmc.msc', f: 'Ça, ce sont les GPO.' }, { t: 'ncpa.cpl', f: 'Ça, ce sont les cartes réseau.' }] }],
  lesson: () => ['dsa.msc : l’annuaire (comptes, groupes, OU).', 'gpmc.msc : les GPO.', 'eventvwr.msc : les journaux (4625 = échec de connexion).'],
  flemme: () => 'dsa.msc, gpmc.msc, eventvwr.msc : les trois consoles du quotidien.',
});

// ========== 6. 👑 Boss : premier jour au château ==========
const boss = lesson({
  id: 'windows-z0-boss', n: 9, boss: true, minutes: 12,
  title: 'Premier jour au château',
  words: ['ad', 'ou', 'groupe', 'gpo', 'comptelocal'],
  variant: () => winVariant(),
  intro: () => '👑 Le boss des bases : six demandes de la journée. Pour chacune, choisis le bon outil et le bon objet.',
  ticket: lessonTicket('Six demandes ce matin', 'Bonjour ! Voici les demandes de ce matin. Pour chacune, dis-moi où tu vas et ce que tu touches. Pas besoin de les faire : je veux voir si tu sais où chercher.', 'Choisir le bon outil et le bon objet pour 6 demandes.', 'Tu sais où aller pour chaque demande.'),
  schema: (v) => domSchema(v),
  kid: () => 'Chaque demande se traite dans une console précise. Un compte verrouillé, c’est dsa.msc. Un réglage pour tout un service, c’est gpmc.msc. Une erreur à comprendre, c’est eventvwr.msc. Choisir la bonne évite de chercher longtemps.',
  compare: () => [
    ['🗂️', 'Annuaire', 'Comptes, groupes, OU : dsa.msc.'],
    ['📜', 'GPO', 'Règles pour tous : gpmc.msc.'],
    ['📓', 'Journaux', 'Ce qui s’est passé : eventvwr.msc.'],
    ['💻', 'Sur le PC', 'Comptes locaux, nom du PC, domaine : lusrmgr.msc, sysdm.cpl.'],
  ],
  notes: () => ['Pas de piège : relis bien chaque demande.'],
  sim: exSim((v) => [{ id: 'six', kind: 'choose', title: '📥 Les six demandes', questions: shuffle([
    { q: `« ${v.people[0].first} a oublié son mot de passe. »`, options: [{ t: 'Annuaire (dsa.msc) › son compte › Réinitialiser le mot de passe', ok: true, f: 'Oui : un compte du domaine se gère dans l’annuaire.' }, { t: 'Sur son PC › comptes locaux', f: 'Son compte est dans le domaine, pas dans le PC.' }, { t: 'Une GPO', f: 'Une GPO ne change pas un mot de passe.' }] },
    { q: '« Il faut le même fond d’écran sur tous les PC de l’accueil. »', options: [{ t: 'GPO liée à l’OU des PC (ou des comptes) de l’accueil', ok: true, f: 'Oui : une règle pour tous = GPO.' }, { t: 'Un groupe « Fond d’écran »', f: 'Un groupe ne règle rien tout seul.' }, { t: 'PC par PC', f: 'Faisable… mais la GPO le fait pour tous, et pour toujours.' }] },
    { q: '« Le nouveau commercial doit ouvrir le dossier Commercial. »', options: [{ t: 'Annuaire › l’ajouter au groupe du service', ok: true, f: 'Oui : le groupe a déjà le droit sur le dossier.' }, { t: 'Le ranger dans une nouvelle OU', f: 'L’OU range, elle ne donne pas de droits.' }, { t: 'Lui donner le compte d’un collègue', f: 'Jamais !' }] },
    { q: '« Le PC de la salle de réunion n’est pas dans le domaine. »', options: [{ t: 'Sur le PC : Propriétés système (sysdm.cpl) › Modifier › Domaine', ok: true, f: 'Oui (zone 2).' }, { t: 'Dans les GPO', f: 'Une GPO ne s’applique qu’aux PC déjà dans le domaine.' }, { t: 'Dans les comptes locaux', f: 'Non : c’est le nom et le domaine du PC.' }] },
    { q: `« ${v.people[1].first} n’arrive pas à se connecter depuis ce matin : on veut savoir d’où viennent les erreurs. »`, options: [{ t: 'Observateur d’événements du contrôleur › Sécurité', ok: true, f: 'Oui : les échecs (4625) et verrouillages (4740) y sont notés.' }, { t: 'La console des GPO', f: 'Les GPO ne disent pas qui s’est trompé de mot de passe.' }, { t: 'Le Panneau de configuration de son PC', f: 'L’erreur est enregistrée sur le serveur.' }] },
    { q: '« Le stagiaire est administrateur de son PC, il ne devrait pas. »', options: [{ t: 'Sur son PC : comptes locaux (lusrmgr.msc) › groupe Administrateurs', ok: true, f: 'Oui (zone 1).' }, { t: 'Supprimer son compte du domaine', f: 'Beaucoup trop ! Il suffit de le retirer du groupe.' }, { t: 'Une OU « Stagiaires »', f: 'Ranger ne retire pas de droits.' }] }]) }]),
  objectives: [exObj('six', 'Réponds aux six demandes.', 'Annuaire pour les comptes et groupes, GPO pour les règles, journaux pour l’historique, outils du PC pour le PC.')],
  quizzes: [],
  lesson: () => ['Compte, groupe, OU → l’annuaire (dsa.msc).', 'Règle pour tous → GPO (gpmc.msc). Historique → journaux (eventvwr.msc).', 'Nom, domaine, comptes locaux du PC → sur le PC (sysdm.cpl, lusrmgr.msc).'],
  flemme: () => 'Savoir quelle console ouvrir, c’est la moitié du travail.',
});

export const WINDOWS_Z0 = [domaine, adDc, comptes, annuaire, consoles, boss];
