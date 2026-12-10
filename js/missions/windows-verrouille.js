// Île Windows & GPO · Zone 1 · « Compte verrouillé » : déverrouiller un compte, ou réinitialiser le mot de passe oublié.
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { aduc, baseDirectory } from '../sim/aduc.js';
import { people, PATHS, openObj, deskCoach, viaOk } from './common.js';
import { h, pick, rint } from '../ui.js';

const SERVICES = [['COMPTA', 'Comptabilité'], ['RH', 'Ressources humaines'], ['COM', 'Commercial'], ['LOG', 'Logistique']];

export default mission({
  id: 'windows-z1-verrouille',
  island: 'windows', zone: 4, n: 1, minutes: 5,
  title: 'Compte verrouillé',
  words: ['verrouillage', 'reinitmdp'],

  variant() {
    const ps = people(5);
    const [u, other, ...rest] = ps;
    const svcs = [...SERVICES].sort(() => Math.random() - 0.5);
    const svc = svcs[0], svc2 = svcs[1];
    // Un homonyme (même prénom) dans un autre service, pour bien lire le ticket.
    const twin = { first: u.first, last: other.last, login: `${u.login.split('.')[0]}.${other.login.split('.')[1]}` };
    const cause = /[?&]cause=(locked|forgot)/.exec(location.search)?.[1] || pick(['locked', 'forgot']);
    return { u, twin, rest, svc, svc2, cause, tries: rint(5, 7), ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.u.full, service: v.svc[1], host: `PC-${v.svc[0]}-${String(rint(1, 20)).padStart(2, '0')}`, category: 'Comptes › Accès',
    subject: v.cause === 'locked' ? 'Mon compte est bloqué !' : 'J’ai oublié mon mot de passe',
    message: v.cause === 'locked'
      ? `Bonjour, j’ai tapé un mauvais mot de passe plusieurs fois ce matin (les majuscules étaient activées 🙈). Maintenant Windows dit : « Le compte référencé est actuellement verrouillé ». Je connais bien mon mot de passe, il faut juste me débloquer. Merci !`
      : `Bonjour, je rentre de vacances et je ne me souviens plus du tout de mon mot de passe. J’ai essayé plusieurs fois et maintenant mon compte est bloqué. Peux-tu m’aider ?`,
    short: v.cause === 'locked' ? `Déverrouille le compte de ${v.u.full} (${v.svc[1]}).` : `Donne un mot de passe provisoire à ${v.u.full} (${v.svc[1]}) et déverrouille son compte.`,
    solved: v.cause === 'locked' ? `${v.u.first} peut de nouveau ouvrir sa session.` : `${v.u.first} a un mot de passe provisoire, et choisira le sien à la connexion.`,
  }),
  intro: () => '🧭 Tu es connecté au serveur SRV-DC01. Tu pars de son bureau.',
  schema: (v, st) => adSchema({
    dc: 'SRV-DC01', domain: 'entreprise.local',
    tree: [
      { text: 'Entreprise › Utilisateurs', depth: 0, kind: 'ou' },
      { text: v.svc[1], depth: 1, kind: 'ou' },
      { text: `${v.u.full}${st.fixed ? '' : '  🔒 verrouillé'}`, depth: 2, kind: 'user', hl: st.fixed ? null : 'bad' },
      { text: v.svc2[1], depth: 1, kind: 'ou' },
      { text: `${v.twin.first} ${v.twin.last}`, depth: 2, kind: 'user' },
    ],
    pcs: [{ name: `PC de ${v.u.first}`, login: v.u.login, state: st.fixed ? 'ok' : 'bad', line: st.fixed ? 'session ouverte ✓' : `${v.tries} erreurs → verrouillé` }],
  }),
  kid: () => 'Quand on se trompe trop de fois de mot de passe, le serveur ferme la porte à clé pendant un moment. C’est pour arrêter un voleur qui essaierait des mots de passe au hasard. Toi, le technicien, tu as la clé : tu peux rouvrir la porte, et si besoin donner un nouveau mot de passe provisoire.',
  compare: () => [
    ['🔢', 'Le verrouillage', 'Le digicode de l’immeuble qui se bloque après 5 mauvais codes : ça arrête un voleur qui essaierait tous les codes.'],
    ['🔓', 'Déverrouiller', 'Le gardien rouvre la porte. La personne garde son code : elle le connaît.'],
    ['🔑', 'Réinitialiser le mot de passe', 'La personne a oublié son code : le gardien lui en donne un nouveau, provisoire, qu’elle changera tout de suite.'],
    ['👯', 'Deux personnes au même prénom', 'Deux « Léa » dans l’école : on vérifie la classe (le service) avant de rouvrir la mauvaise porte.'],
  ],
  paths: () => [PATHS.aduc, { goal: 'Débloquer le compte', clic: ['compte', 'Propriétés', 'onglet Compte', 'cocher « Déverrouiller le compte »', 'OK'], raccourci: ['compte', 'Réinitialiser le mot de passe… (si oublié)', 'cocher « Déverrouiller le compte de l’utilisateur »', 'OK'] }],
  notes: (v) => [
    `Après ${v.tries} erreurs, Active Directory a « verrouillé » le compte de ${v.u.first}.`,
    `Attention : il y a deux ${v.u.first} dans l’entreprise ! Relis le ticket pour savoir dans quel service chercher.`,
    'Relis aussi le message : la personne connaît-elle encore son mot de passe ? C’est ça qui décide de ce que tu vas faire.',
  ],
  start: () => 'Aller sur le serveur →',
  where: () => 'Serveur SRV-DC01 · tu pars du bureau du serveur',
  memo: (v) => h('div', { class: 'fiche' }, h('b', {}, '📋 À retenir du ticket'),
    [['Personne', v.u.full], ['Service', v.svc[1]]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'Besoin'), h('code', {}, '? (relis le ticket)'))),

  sim(v, S) {
    const users = [
      { id: 'u', parent: `ou-${v.svc[0]}`, first: v.u.first, last: v.u.last, login: v.u.login, locked: true },
      { id: 'twin', parent: `ou-${v.svc2[0]}`, first: v.twin.first, last: v.twin.last, login: v.twin.login },
      ...v.rest.map((p, i) => ({ id: `r${i}`, parent: `ou-${i % 2 ? v.svc2[0] : v.svc[0]}`, first: p.first, last: p.last, login: p.login })),
    ];
    const model = baseDirectory({ services: [v.svc, v.svc2].map(([code, name]) => ({ code, name })), users });
    S.st.model = model;
    return aduc({ S, model, open: ['co', 'co-users'], desk: {} }).el;
  },
  state: () => ({ fixed: false }),
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { aduc: '« Utilisateurs et ordinateurs Active Directory »' })) return;
    if (e.type === 'app-open' && e.id === 'aduc' && viaOk(e.via, v.route) && !st.found) S.coach(`Voici l’annuaire. Dans quel service travaille ${v.u.first} ? Relis le ticket, puis ouvre ce tiroir (OU).`);
    if (e.type === 'ad-select' && e.id === 'twin') S.coach(`Attention, c’est ${v.twin.first} ${v.twin.last}, du service ${v.svc2[1]}. Ce n’est pas la bonne personne !`);
    if (e.type === 'ad-select' && e.id === 'u') { st.found = true; S.coach('C’est le bon compte ✓'); }
    if ((e.type === 'ad-props' && e.id === 'twin') || (e.type === 'ad-reset-open' && e.user.id === 'twin')) S.coach(`Stop : c’est le compte de ${v.twin.first} ${v.twin.last} (${v.svc2[1]}). Ferme et choisis le bon.`);
    if (e.type === 'ad-tab' && e.tab === 'Compte' && e.id === 'u' && !st.fixed) S.coach(v.cause === 'locked' ? 'Tu vois le message « Ce compte est actuellement verrouillé » ? Coche la case, puis OK.' : `Déverrouiller ne suffira pas : ${v.u.first} a oublié son mot de passe. Il faut aussi « Réinitialiser le mot de passe… » (menu du compte).`);
    if (e.type === 'ad-unlock-check' && e.on) S.coach('Bien. Clique sur OK (ou Appliquer) pour enregistrer.');
    if (e.type === 'ad-reset-open' && e.user.id === 'u') S.coach(v.cause === 'locked' ? `Ici, pas besoin de changer le mot de passe : ${v.u.first} le connaît. Annule, et passe plutôt par Propriétés › Compte.` : 'Invente un mot de passe provisoire (7 caractères minimum, 3 sortes parmi MAJUSCULE, minuscule, chiffre, symbole), tape-le deux fois. Laisse « doit changer » coché, et coche « Déverrouiller le compte ».');
    if (e.type === 'ad-pwd-weak') S.coach('Windows le refuse : trop simple. Au moins 7 caractères, avec 3 sortes parmi : MAJUSCULE, minuscule, chiffre, symbole.');
    if (e.type === 'ad-pwd-reset' && e.user.id === 'u') {
      st.reset = true;
      if (v.cause === 'locked') S.coach(`Le mot de passe a été changé alors que ${v.u.first} le connaissait. Ça marche, mais il faudra lui donner le nouveau. La prochaine fois : juste « Déverrouiller ».`);
      else if (!e.mustChange) S.coach('Mot de passe changé, mais coche « doit changer le mot de passe » : sinon tu connaîtrais son mot de passe. Refais la réinitialisation.');
      else if (!e.unlocked && e.user.locked) S.coach('Mot de passe changé ✓ mais le compte est encore verrouillé. Propriétés › Compte › « Déverrouiller le compte ».');
    }
    if (e.type === 'ad-pwd-reset' || e.type === 'ad-user-saved') {
      const u = st.model.nodes.find((n) => n.id === 'u');
      st.fixed = !u.locked && (v.cause === 'locked' || (st.reset && u.mustChange));
      if (!u.locked && v.cause === 'forgot' && !st.reset) S.coach(`Le compte est déverrouillé, mais ${v.u.first} ne se souvient plus de son mot de passe. Il faut aussi « Réinitialiser le mot de passe… ».`);
      if (st.fixed) S.coach(`C’est débloqué ✓ ${v.u.first} peut rouvrir sa session${v.cause === 'forgot' ? ' avec le mot de passe provisoire, puis choisir le sien' : ''}.`);
    }
  },
  objectives: [
    openObj('aduc', '« Utilisateurs et ordinateurs Active Directory »', PATHS.aduc),
    {
      text: 'Trouve le compte de la bonne personne (attention aux prénoms en double).',
      solution: (v) => `Entreprise › Utilisateurs › ${v.svc[1]} › ${v.u.full}.`,
      hints: ['Le service de la personne est écrit dans le ticket. Ouvre cette OU dans l’arbre de gauche.', (v) => `C’est le service ${v.svc[1]} : touche « ${v.u.full} » dans la liste de droite.`],
      done: (e) => e.type === 'ad-select' && e.id === 'u',
    },
    {
      text: 'Fais ce qu’il faut : déverrouiller seulement, ou mot de passe provisoire + déverrouiller ?',
      solution: (v) => (v.cause === 'locked'
        ? `${v.u.full} › Propriétés › onglet Compte › coche « Déverrouiller le compte » › OK.`
        : `${v.u.full} › Réinitialiser le mot de passe… › un mot de passe comme Provisoire${rint(20, 99)}! deux fois › « doit changer » coché › « Déverrouiller le compte de l’utilisateur » coché › OK.`),
      hints: ['Relis le ticket : la personne se souvient-elle de son mot de passe ? Si oui, on déverrouille seulement.',
        (v) => (v.cause === 'locked' ? 'Elle le connaît : Propriétés › onglet « Compte » › coche « Déverrouiller le compte », puis OK.' : 'Elle l’a oublié : menu du compte › « Réinitialiser le mot de passe… », un provisoire que tu inventes, et coche « Déverrouiller le compte de l’utilisateur ».')],
      done: (e, v, st) => (e.type === 'ad-pwd-reset' || e.type === 'ad-user-saved') && st.fixed,
    },
  ],
  quizzes: [
    {
      after: 0,
      q: () => 'Pourquoi Windows verrouille-t-il un compte après plusieurs erreurs ?',
      options: () => [
        { t: 'Pour empêcher quelqu’un de deviner le mot de passe en essayant plein de fois', ok: true, f: 'Oui ! Sans verrouillage, un pirate pourrait essayer des milliers de mots de passe.' },
        { t: 'Pour punir l’utilisateur', f: 'Non, ce n’est pas une punition : c’est une protection contre les pirates.' },
        { t: 'Parce que le PC est en panne', f: 'Le PC va bien : c’est le serveur qui a fermé la porte du compte.' },
      ],
    },
    {
      after: 1,
      q: (v) => `D’après le ticket, que faut-il faire pour ${v.u.first} ?`,
      options: (v) => [
        { t: 'Déverrouiller seulement', ok: v.cause === 'locked', f: v.cause === 'locked' ? `Oui : ${v.u.first} connaît son mot de passe (c’étaient les majuscules). On rouvre juste la porte.` : `Non : ${v.u.first} ne se souvient plus de son mot de passe. Rouvrir la porte ne suffit pas, il faut aussi une nouvelle clé.` },
        { t: 'Donner un mot de passe provisoire ET déverrouiller', ok: v.cause === 'forgot', f: v.cause === 'forgot' ? 'Oui : mot de passe oublié = nouvelle clé provisoire, et on rouvre la porte.' : `Pas besoin : ${v.u.first} connaît son mot de passe. Le changer l’embêterait pour rien.` },
        { t: 'Supprimer le compte et le recréer', f: 'Surtout pas ! On perdrait ses groupes, ses droits, ses fichiers… Un compte verrouillé se répare.' },
      ],
    },
    {
      after: 2,
      q: () => 'Au téléphone, peux-tu demander à quelqu’un son mot de passe pour « vérifier » ?',
      options: () => [
        { t: 'Non, jamais : un technicien n’a pas besoin de connaître le mot de passe de quelqu’un', ok: true, f: 'Exactement. Si besoin, on le réinitialise avec un provisoire, et la personne en choisit un nouveau.' },
        { t: 'Oui, si c’est pour aller plus vite', f: 'Non : un mot de passe est secret. Les pirates se font souvent passer pour le support pour le demander !' },
        { t: 'Oui, mais seulement par e-mail', f: 'Non, ni par e-mail ni autrement. On ne demande jamais un mot de passe.' },
      ],
    },
  ],
  lesson: (v) => [
    'Un compte se verrouille tout seul après trop d’erreurs de mot de passe : c’est une protection.',
    'Propriétés › Compte › « Déverrouiller le compte » : quand la personne connaît son mot de passe.',
    v.cause === 'forgot' ? 'Mot de passe oublié : « Réinitialiser le mot de passe… », provisoire + « doit changer » + déverrouiller.' : 'Mot de passe oublié ? Alors « Réinitialiser le mot de passe… » avec un provisoire.',
  ],
  flemme: (v) => (v.cause === 'locked' ? 'Bon compte › Propriétés › Compte › Déverrouiller › OK.' : 'Bon compte › Réinitialiser le mot de passe › provisoire + doit changer + déverrouiller.'),
});
