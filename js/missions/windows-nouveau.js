// Île Windows & GPO · Zone 1 · « Une nouvelle arrivée » : créer un compte dans Active Directory.
// Règles : on part du bureau du serveur, deux chemins (Gestionnaire de serveur › Outils / ⊞+R dsa.msc),
// et c'est l'élève qui fabrique l'identifiant (règle de nommage) et choisit le mot de passe provisoire.
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { aduc, baseDirectory } from '../sim/aduc.js';
import { people, plain, PATHS, openObj, deskCoach, viaOk } from './common.js';
import { h, pick, rint } from '../ui.js';

const SERVICES = [
  { code: 'COMPTA', name: 'Comptabilité', job: ['Assistante comptable', 'Comptable'] },
  { code: 'RH', name: 'Ressources humaines', job: ['Chargée de recrutement', 'Assistant RH'] },
  { code: 'COM', name: 'Commercial', job: ['Commercial terrain', 'Assistante commerciale'] },
  { code: 'LOG', name: 'Logistique', job: ['Préparateur de commandes', 'Responsable de quai'] },
];
const RULE = 'prénom.nom, tout en minuscules, sans accent ni espace';

export default mission({
  id: 'windows-z1-nouveau',
  island: 'windows', zone: 3, n: 1, minutes: 7,
  title: 'Une nouvelle arrivée',
  words: ['ad', 'ou', 'login', 'mdpprovisoire', 'executer'],

  variant() {
    const [nu, rh, c1, c2] = people(4);
    const svc = pick(SERVICES), other = pick(SERVICES.filter((s) => s !== svc));
    const login = plain(`${nu.first}.${nu.last}`).replace(/[^a-z.]/g, '');
    return { nu, rh, svc, other, colleagues: [c1, c2], login, job: pick(svc.job), day: pick(['lundi', 'mardi', 'jeudi']), ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.rh.full, service: 'Ressources humaines', category: 'Comptes › Création',
    subject: `Arrivée de ${v.nu.full} ${v.day}`,
    message: [`Bonjour, ${v.nu.full} arrive ${v.day} au service ${v.svc.name} (poste : ${v.job}). Peux-tu créer son compte, pour qu’il soit prêt le jour de son arrivée ? Merci !`, fiche(v)],
    short: `Crée le compte de ${v.nu.full} dans l’OU ${v.svc.name}.`,
    solved: `${v.nu.full} a son compte : ${v.login}.`,
  }),
  intro: () => '🧭 Tu es connecté au serveur SRV-DC01. Tu pars de son bureau.',
  schema: (v, st) => adSchema({
    dc: 'SRV-DC01', domain: 'entreprise.local',
    tree: [
      { text: 'entreprise.local', depth: 0, kind: 'domain' },
      { text: 'Entreprise', depth: 1, kind: 'ou' },
      { text: 'Utilisateurs', depth: 2, kind: 'ou' },
      { text: st.inOu || st.created ? v.svc.name : '? (le dossier du service)', depth: 3, kind: 'ou', hl: !st.created },
      { text: v.colleagues[0].full, depth: 4, kind: 'user' },
      { text: st.created ? v.nu.full : `${v.nu.full} (à créer)`, depth: 4, kind: 'user', hl: !st.created, ghost: !st.created },
    ],
    pcs: [
      { name: 'PC d’un collègue', login: v.colleagues[0].login, state: 'ok', line: 'compte connu ✓' },
      { name: 'PC du nouveau', login: st.created ? v.login : '?', state: st.created ? 'ok' : 'bad', line: st.created ? 'compte connu ✓' : 'compte inconnu ✗' },
    ],
  }),
  kid: () => 'Pour ouvrir une session, une personne doit avoir un compte dans Active Directory (AD), l’annuaire des comptes de l’entreprise, tenu par le serveur. On crée le compte dans l’OU (le dossier) de son service. Panne typique : un compte créé au mauvais endroit ne reçoit pas les réglages du service, comme les lecteurs réseau.',
  compare: () => [
    ['📒', 'Active Directory', 'L’annuaire des comptes, des groupes et des PC. On l’ouvre avec dsa.msc.'],
    ['🗄️', 'Une OU (unité d’organisation)', 'Un dossier de l’annuaire, souvent un par service. On crée le compte dans celui de son service.'],
    ['🪪', 'Le compte', 'Ce qui permet à la personne de se connecter. Sans compte, le PC refuse d’ouvrir la session.'],
    ['🏷️', 'L’identifiant', 'Ce qu’on tape pour se connecter. Il suit toujours la même règle : ici, prenom.nom.'],
    ['🔑', 'Le mot de passe provisoire', 'Choisi par le technicien, il ne sert qu’une fois : la personne doit en choisir un nouveau à la première connexion.'],
  ],
  paths: () => [PATHS.aduc, { goal: 'Créer un utilisateur dans l’OU', clic: ['touche l’OU', 'touche-la encore (= clic droit)', 'Nouveau', 'Utilisateur'], raccourci: ['touche l’OU', 'bouton « Créer un utilisateur » de la barre d’outils (la silhouette)'] }],
  notes: (v) => [
    'Le serveur « SRV-DC01 » garde l’annuaire : la liste de tous les comptes.',
    `Les comptes sont rangés dans des OU, une par service. À toi de trouver celle de ${v.nu.first}.`,
    `Règle de l’entreprise pour l’identifiant : ${RULE}. À toi de le fabriquer.`,
    'Le mot de passe provisoire, c’est toi qui le choisis. Windows refuse les mots de passe trop simples.',
  ],
  start: () => 'Aller sur le serveur →',
  where: () => 'Serveur SRV-DC01 · tu pars du bureau du serveur',
  memo: (v) => fiche(v),

  sim(v, S) {
    const services = [v.svc, v.other].map((s) => ({ code: s.code, name: s.name }));
    const users = v.colleagues.map((p, i) => ({ id: `c${i}`, parent: `ou-${i ? v.other.code : v.svc.code}`, first: p.first, last: p.last, login: p.login, desc: i ? pick(v.other.job) : pick(v.svc.job) }));
    const model = baseDirectory({ services, users, groups: [{ id: 'g1', name: `GG_${v.svc.code}`, desc: `Tout le service ${v.svc.name}` }, { id: 'g2', name: `GG_${v.other.code}`, desc: `Tout le service ${v.other.name}` }] });
    S.st.model = model;
    return aduc({ S, model, open: ['co'], desk: {} }).el;
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { aduc: '« Utilisateurs et ordinateurs Active Directory »' })) return;
    const right = `ou-${v.svc.code}`;
    if (e.type === 'app-open' && e.id === 'aduc' && viaOk(e.via, v.route) && !st.inOu) S.coach(`Voici l’annuaire. Ouvre « Entreprise › Utilisateurs » et cherche l’OU (le dossier) du service de ${v.nu.first}.`);
    if (e.type === 'ad-select' && e.id === 'co-users' && !st.inOu) S.coach(`Bien. Les services sont rangés ici. Lequel est celui de ${v.nu.first} ? Regarde la fiche des RH.`);
    if (e.type === 'ad-select' && e.id === 'users') S.coach('« Users », c’est le dossier par défaut de Windows. Dans cette entreprise, on range les comptes dans « Entreprise › Utilisateurs ».');
    if (e.type === 'ad-select' && /^ou-/.test(e.id) && e.id !== right && !st.created) S.coach(`Cette OU est celle d’un autre service. ${v.nu.first} travaillera au service ${v.svc.name}.`);
    if (e.type === 'ad-select' && e.id === right) { st.inOu = true; if (!st.created) S.coach(v.route === 'clic' ? `Tu es dans « ${v.svc.name} ». Touche-le encore une fois pour ouvrir son menu : Nouveau › Utilisateur.` : `Tu es dans « ${v.svc.name} ». Dans la barre d’outils, la silhouette « Créer un utilisateur » fait la même chose que le menu.`); }
    if (e.type === 'ad-new-user-open') S.coach(e.parent === right ? `Remplis la fiche. Pour le « nom d’ouverture de session », applique la règle : ${RULE}.` : `Attention : tu es en train de créer le compte ailleurs que dans « ${v.svc.name} ».`);
    if (e.type === 'ad-wizard-page' && e.page === 1) S.coach('Invente un mot de passe provisoire, tape-le deux fois. Règle : au moins 7 caractères, avec 3 sortes parmi MAJUSCULE, minuscule, chiffre, symbole. Laisse cochée la 1re case.');
    if (e.type === 'ad-pwd-weak') S.coach('Windows le refuse : trop simple. Il faut au moins 7 caractères, avec 3 sortes parmi : MAJUSCULE, minuscule, chiffre, symbole. Par exemple un mot avec une majuscule, 2 chiffres et un « ! ».');
    if (e.type === 'ad-login-taken') S.coach('Cet identifiant existe déjà. Vérifie le prénom et le nom.');
    if (e.type === 'ad-user-created') {
      const u = e.user;
      st.user = u;
      const pbs = problems(u, v);
      st.created = !pbs.length && u.parent === right;
      if (pbs.length) S.coach(`Le compte est créé, mais : ${pbs.join(', ')}. Supprime-le (menu › Supprimer) et recommence.`);
      else if (u.parent !== right) S.coach(`Compte créé, mais pas dans la bonne OU. Menu du compte › « Déplacer… » › ${v.svc.name}.`);
      else S.coach('Compte créé ✓ Maintenant, ouvre ses « Propriétés » pour écrire son poste dans « Description ».');
    }
    if (e.type === 'ad-moved' && st.user && e.obj === st.user) {
      st.created = !problems(st.user, v).length && st.user.parent === right;
      if (st.created) S.coach('Rangé au bon endroit ✓ Maintenant, ouvre ses « Propriétés » pour écrire son poste dans « Description ».');
    }
    if (e.type === 'ad-deleted' && e.obj === st.user) { st.user = null; st.created = false; }
    if (e.type === 'ad-props' && st.user && e.id === st.user.id) S.coach('Onglet « Général » : dans « Description », écris son poste (il est sur la fiche des RH), puis OK.');
  },
  objectives: [
    openObj('aduc', '« Utilisateurs et ordinateurs Active Directory »', PATHS.aduc),
    {
      text: 'Trouve et ouvre l’OU du service de la nouvelle personne.',
      solution: (v) => `Dans l’arbre à gauche : entreprise.local › Entreprise › Utilisateurs › ${v.svc.name}.`,
      hints: ['Dans l’arbre à gauche, les dossiers jaunes avec une petite fiche sont les « unités d’organisation » (OU).', 'Le service est écrit sur la fiche des RH. Ouvre « Entreprise », puis « Utilisateurs ».'],
      done: (e, v) => e.type === 'ad-select' && e.id === `ou-${v.svc.code}`,
    },
    {
      text: 'Crée le compte : fabrique l’identifiant avec la règle, choisis un mot de passe provisoire.',
      solution: (v) => `Nouveau › Utilisateur. Prénom ${v.nu.first}, Nom ${v.nu.last}, ouverture de session ${v.login}. Un mot de passe comme Bienvenue${rint(20, 99)}! (deux fois), case « doit changer le mot de passe » cochée, Suivant, Terminer.`,
      hints: [(v) => `La règle : ${RULE}. Pars de « ${v.nu.first} » et « ${v.nu.last} » : enlève les accents, mets tout en minuscules, un point au milieu.`, 'Mot de passe : au moins 7 caractères, 3 sortes parmi MAJUSCULE, minuscule, chiffre, symbole. Ex. de forme : Mot + 2 chiffres + « ! ».'],
      done: (e, v, st) => (e.type === 'ad-user-created' || e.type === 'ad-moved') && st.created,
    },
    {
      text: 'Dans ses Propriétés, écris son poste dans « Description ».',
      solution: (v) => `Touche le compte, puis encore une fois › Propriétés › Général › Description : « ${v.job} » › OK.`,
      hints: ['Touche le nouveau compte dans la liste, puis touche-le encore : choisis « Propriétés » (en gras).', 'Le poste est écrit sur la fiche des RH. Onglet « Général », case « Description », puis OK.'],
      done: (e, v, st) => e.type === 'ad-user-saved' && st.user && e.user === st.user && plain(e.user.desc || '').includes(plain(v.job).split(' ')[0]),
    },
  ],
  quizzes: [
    {
      after: 2,
      q: () => 'Pourquoi laisser cochée « L’utilisateur doit changer le mot de passe à la prochaine ouverture de session » ?',
      options: () => [
        { t: 'Pour que la personne choisisse un mot de passe que toi, tu ne connais pas', ok: true, f: 'Exactement. Le technicien ne doit pas connaître le mot de passe de quelqu’un.' },
        { t: 'Pour que le compte s’active plus vite', f: 'Non, le compte marche tout de suite. Cette case oblige juste à changer le mot de passe à la première connexion.' },
        { t: 'Parce que Windows l’exige toujours', f: 'Ce n’est pas obligatoire, mais c’est une bonne pratique de sécurité.' },
      ],
    },
    {
      after: 3,
      q: (v) => `Le jour J, ${v.nu.first} allume son PC. Que faut-il taper pour se connecter ?`,
      options: (v) => [
        { t: `${v.login} et le mot de passe provisoire`, ok: true, f: 'Oui ! Puis Windows lui demandera tout de suite de choisir son propre mot de passe.' },
        { t: `${v.nu.full} et le mot de passe provisoire`, f: 'Presque : on se connecte avec le « nom d’ouverture de session » (l’identifiant), pas avec le nom complet.' },
        { t: 'Rien, le PC s’ouvre tout seul', f: 'Non : dans une entreprise, chacun ouvre sa session avec son identifiant et son mot de passe.' },
      ],
    },
  ],
  lesson: (v) => [
    'Deux chemins vers l’annuaire : Gestionnaire de serveur › Outils, ou ⊞ Windows + R › dsa.msc.',
    `Les comptes se rangent dans l’OU du service (ici Entreprise › Utilisateurs › ${v.svc.name}).`,
    `L’identifiant suit la règle de l’entreprise (${RULE}) : ici ${v.login}.`,
    'Le mot de passe provisoire respecte la règle de Windows, et la case « doit changer le mot de passe » reste cochée.',
  ],
  flemme: () => '⊞+R dsa.msc › OU du service › Nouveau › Utilisateur › identifiant prénom.nom + mot de passe provisoire › Propriétés pour compléter.',
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 Fiche d’arrivée (RH)'),
    [['Prénom', v.nu.first], ['Nom', v.nu.last], ['Service', v.svc.name], ['Poste', v.job]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'Identifiant'), h('code', {}, `? (règle : ${RULE})`)),
    h('div', { class: 'q' }, h('span', {}, 'Mot de passe provisoire'), h('code', {}, '? (à toi de le choisir)')));
}
function problems(u, v) {
  const pbs = [];
  if (u.login.toLowerCase() !== v.login) pbs.push(`l’identifiant ne suit pas la règle (${RULE})`);
  if (plain(u.first) !== plain(v.nu.first) || plain(u.last) !== plain(v.nu.last)) pbs.push('le prénom ou le nom ne correspond pas à la fiche');
  if (!u.mustChange) pbs.push('la case « doit changer le mot de passe » n’est pas cochée');
  if (u.disabled) pbs.push('le compte est désactivé');
  return pbs;
}
