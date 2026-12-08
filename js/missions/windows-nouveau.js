// Île Windows & GPO · Zone 1 · « Une nouvelle arrivée » : créer un compte dans Active Directory.
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { aduc, baseDirectory } from '../sim/aduc.js';
import { people, plain } from './common.js';
import { h, pick, rint } from '../ui.js';

const SERVICES = [
  { code: 'COMPTA', name: 'Comptabilité', job: ['Assistante comptable', 'Comptable'] },
  { code: 'RH', name: 'Ressources humaines', job: ['Chargée de recrutement', 'Assistant RH'] },
  { code: 'COM', name: 'Commercial', job: ['Commercial terrain', 'Assistante commerciale'] },
  { code: 'LOG', name: 'Logistique', job: ['Préparateur de commandes', 'Responsable de quai'] },
];

export default mission({
  id: 'windows-z1-nouveau',
  island: 'windows', zone: 0, minutes: 6,
  title: 'Une nouvelle arrivée',
  words: ['ad', 'ou', 'login', 'mdpprovisoire'],

  variant() {
    const [nu, rh, c1, c2] = people(4);
    const svc = pick(SERVICES), other = pick(SERVICES.filter((s) => s !== svc));
    const login = plain(`${nu.first}.${nu.last}`).replace(/[^a-z.]/g, '');
    return { nu, rh, svc, other, colleagues: [c1, c2], login, job: pick(svc.job), pwd: `Bienvenue${rint(20, 99)}!`, day: pick(['lundi', 'mardi', 'jeudi']), ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.rh.full, service: 'Ressources humaines', category: 'Comptes › Création',
    subject: `Arrivée de ${v.nu.full} ${v.day}`,
    message: [`Bonjour, ${v.nu.full} arrive ${v.day} au service ${v.svc.name} (poste : ${v.job}). Peux-tu créer son compte, pour qu’il soit prêt le jour de son arrivée ? Merci !`, fiche(v)],
    short: `Crée le compte de ${v.nu.full} dans l’OU ${v.svc.name}.`,
    solved: `${v.nu.full} a son compte : ${v.login}.`,
  }),
  intro: () => '🧭 On travaille sur le serveur, dans la console « Utilisateurs et ordinateurs Active Directory ».',
  schema: (v, st) => adSchema({
    dc: 'SRV-DC01', domain: 'entreprise.local',
    tree: [
      { text: 'entreprise.local', depth: 0, kind: 'domain' },
      { text: 'Entreprise', depth: 1, kind: 'ou' },
      { text: 'Utilisateurs', depth: 2, kind: 'ou' },
      { text: v.svc.name, depth: 3, kind: 'ou', hl: !st.created },
      { text: v.colleagues[0].full, depth: 4, kind: 'user' },
      { text: st.created ? v.nu.full : `${v.nu.full} (à créer)`, depth: 4, kind: 'user', hl: !st.created, ghost: !st.created },
    ],
    pcs: [
      { name: 'PC d’un collègue', login: v.colleagues[0].login, state: 'ok', line: 'compte connu ✓' },
      { name: 'PC du nouveau', login: v.login, state: st.created ? 'ok' : 'bad', line: st.created ? 'compte connu ✓' : 'compte inconnu ✗' },
    ],
  }),
  kid: () => 'Active Directory, c’est le grand registre de l’entreprise, rangé sur un serveur. Chaque personne y a sa fiche : son nom, son identifiant, son mot de passe. Quand quelqu’un allume un PC et tape son identifiant, le PC demande au serveur : « Tu connais cette personne ? ». Pas de fiche, pas d’ouverture de session !',
  notes: (v) => [
    'Le serveur « SRV-DC01 » garde l’annuaire : la liste de tous les comptes.',
    `Les comptes sont rangés dans des dossiers appelés « unités d’organisation » (OU), un par service. Celui de ${v.nu.first} ira dans « ${v.svc.name} ».`,
    'Le mot de passe est « provisoire » : la personne devra le changer la première fois.',
  ],
  start: () => 'Ouvrir la console du serveur →',
  where: () => 'Serveur SRV-DC01 · Utilisateurs et ordinateurs Active Directory',
  memo: (v) => fiche(v),

  sim(v, S) {
    const services = [v.svc, v.other].map((s) => ({ code: s.code, name: s.name }));
    const users = [
      ...v.colleagues.map((p, i) => ({ id: `c${i}`, parent: `ou-${i ? v.other.code : v.svc.code}`, first: p.first, last: p.last, login: p.login, desc: i ? pick(v.other.job) : pick(v.svc.job) })),
    ];
    const model = baseDirectory({ services, users, groups: [{ id: 'g1', name: `GG_${v.svc.code}`, desc: `Tout le service ${v.svc.name}` }, { id: 'g2', name: `GG_${v.other.code}`, desc: `Tout le service ${v.other.name}` }] });
    S.st.model = model;
    return aduc({ S, model, open: ['co'] }).el;
  },
  react(e, v, st, S) {
    const right = `ou-${v.svc.code}`;
    if (e.type === 'ad-select' && e.id === 'co-users' && !st.inOu) S.coach(`Bien. Les services sont rangés ici. Ouvre maintenant « ${v.svc.name} ».`);
    if (e.type === 'ad-select' && e.id === 'users') S.coach('« Users », c’est le dossier par défaut de Windows. Dans cette entreprise, on range les comptes dans « Entreprise › Utilisateurs ».');
    if (e.type === 'ad-select' && e.id === right) { st.inOu = true; if (!st.created) S.coach(`Tu es dans « ${v.svc.name} ». Touche-le encore une fois pour ouvrir son menu : Nouveau › Utilisateur.`); }
    if (e.type === 'ad-new-user-open') S.coach(e.parent === right ? 'Remplis la fiche avec les infos du ticket. Le « nom d’ouverture de session », c’est l’identifiant : prénom.nom.' : `Attention : tu es en train de créer le compte ailleurs que dans « ${v.svc.name} ».`);
    if (e.type === 'ad-wizard-page' && e.page === 1) S.coach(`Tape le mot de passe provisoire deux fois : ${v.pwd}. Laisse cochée la 1re case : la personne choisira son propre mot de passe.`);
    if (e.type === 'ad-pwd-weak') S.coach('Windows refuse les mots de passe trop simples : il faut au moins 7 caractères, avec 3 sortes parmi : MAJUSCULE, minuscule, chiffre, symbole.');
    if (e.type === 'ad-login-taken') S.coach('Cet identifiant existe déjà. Vérifie le prénom et le nom.');
    if (e.type === 'ad-user-created') {
      const u = e.user;
      st.user = u;
      const pbs = problems(u, v);
      st.created = !pbs.length && u.parent === right;
      if (pbs.length) S.coach(`Le compte est créé, mais : ${pbs.join(', ')}. Supprime-le (menu › Supprimer) et recommence.`);
      else if (u.parent !== right) S.coach(`Compte créé, mais pas dans le bon dossier. Menu du compte › « Déplacer… » › ${v.svc.name}.`);
      else S.coach(`Compte créé ✓ Maintenant, ouvre ses « Propriétés » pour écrire son poste dans « Description ».`);
    }
    if (e.type === 'ad-moved' && st.user && e.obj === st.user) {
      st.created = !problems(st.user, v).length && st.user.parent === right;
      if (st.created) S.coach('Rangé au bon endroit ✓ Maintenant, ouvre ses « Propriétés » pour écrire son poste dans « Description ».');
    }
    if (e.type === 'ad-deleted' && e.obj === st.user) { st.user = null; st.created = false; }
    if (e.type === 'ad-props' && st.user && e.id === st.user.id) S.coach(`Onglet « Général » : écris « ${v.job} » dans « Description », puis OK.`);
  },
  objectives: [
    {
      text: 'Ouvre l’OU du service, dans Entreprise › Utilisateurs.',
      solution: (v) => `Dans l’arbre à gauche : entreprise.local › Entreprise › Utilisateurs › ${v.svc.name}.`,
      hints: ['Dans l’arbre à gauche, les dossiers jaunes avec une petite fiche sont les « unités d’organisation » (OU).', (v) => `Ouvre « Entreprise », puis « Utilisateurs », puis touche « ${v.svc.name} ».`],
      done: (e, v) => e.type === 'ad-select' && e.id === `ou-${v.svc.code}`,
    },
    {
      text: 'Crée le compte (Nouveau › Utilisateur).',
      solution: (v) => `Menu de « ${v.svc.name} » › Nouveau › Utilisateur. Prénom ${v.nu.first}, Nom ${v.nu.last}, ouverture de session ${v.login}. Mot de passe ${v.pwd} (deux fois), case « doit changer le mot de passe » cochée, Suivant, Terminer.`,
      hints: [(v) => `Touche encore « ${v.svc.name} » pour ouvrir son menu (ou le bouton « Action » en haut) : Nouveau › Utilisateur.`, (v) => `Identifiant : ${v.login}. Mot de passe : ${v.pwd}.`],
      done: (e, v, st) => (e.type === 'ad-user-created' || e.type === 'ad-moved') && st.created,
    },
    {
      text: 'Dans ses Propriétés, écris son poste dans « Description ».',
      solution: (v) => `Touche le compte, puis encore une fois › Propriétés › Général › Description : « ${v.job} » › OK.`,
      hints: ['Touche le nouveau compte dans la liste, puis touche-le encore : choisis « Propriétés » (en gras).', (v) => `Dans l’onglet « Général », case « Description » : ${v.job}. Puis OK.`],
      done: (e, v, st) => e.type === 'ad-user-saved' && st.user && e.user === st.user && plain(e.user.desc || '').includes(plain(v.job).split(' ')[0]),
    },
  ],
  quizzes: [
    {
      after: 1,
      q: () => 'Pourquoi laisser cochée « L’utilisateur doit changer le mot de passe à la prochaine ouverture de session » ?',
      options: () => [
        { t: 'Pour que la personne choisisse un mot de passe que toi, tu ne connais pas', ok: true, f: 'Exactement. Le technicien ne doit pas connaître le mot de passe de quelqu’un. Le provisoire sert juste pour la première fois.' },
        { t: 'Pour que le compte s’active plus vite', f: 'Non, le compte marche tout de suite. Cette case oblige juste à changer le mot de passe à la première connexion.' },
        { t: 'Parce que Windows l’exige toujours', f: 'Ce n’est pas obligatoire, mais c’est une bonne pratique de sécurité.' },
      ],
    },
    {
      after: 2,
      q: (v) => `Le jour J, ${v.nu.first} allume son PC. Que faut-il taper pour se connecter ?`,
      options: (v) => [
        { t: `${v.login} et le mot de passe provisoire`, ok: true, f: 'Oui ! Puis Windows lui demandera tout de suite de choisir son propre mot de passe.' },
        { t: `${v.nu.full} et le mot de passe provisoire`, f: 'Presque : on se connecte avec le « nom d’ouverture de session » (l’identifiant), pas avec le nom complet.' },
        { t: 'Rien, le PC s’ouvre tout seul', f: 'Non : dans une entreprise, chacun ouvre sa session avec son identifiant et son mot de passe.' },
      ],
    },
  ],
  lesson: (v) => [
    `Les comptes se rangent dans l’OU du service (ici Entreprise › Utilisateurs › ${v.svc.name}).`,
    'Nouveau › Utilisateur : prénom, nom, identifiant (prénom.nom), puis mot de passe provisoire.',
    'La case « doit changer le mot de passe » oblige la personne à choisir son propre mot de passe.',
  ],
  flemme: (v) => `OU du service › Nouveau › Utilisateur › identifiant ${v.login} + mot de passe provisoire › Propriétés pour compléter.`,
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 Fiche d’arrivée'),
    [['Prénom', v.nu.first], ['Nom', v.nu.last], ['Identifiant', v.login], ['Service (OU)', v.svc.name], ['Poste', v.job], ['Mot de passe provisoire', v.pwd]]
      .map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))));
}
function problems(u, v) {
  const pbs = [];
  if (u.login.toLowerCase() !== v.login) pbs.push(`l’identifiant devrait être ${v.login}`);
  if (plain(u.first) !== plain(v.nu.first) || plain(u.last) !== plain(v.nu.last)) pbs.push('le prénom ou le nom ne correspond pas à la fiche');
  if (!u.mustChange) pbs.push('la case « doit changer le mot de passe » n’est pas cochée');
  if (u.disabled) pbs.push('le compte est désactivé');
  return pbs;
}
