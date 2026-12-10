// Île Windows & GPO · Zone 2 · « Le nouveau service » : créer une OU, y ranger les comptes, créer un groupe et y mettre les comptes.
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { aduc, baseDirectory } from '../sim/aduc.js';
import { people, plain, PATHS, openObj, deskCoach, viaOk } from './common.js';
import { h, pick, rint } from '../ui.js';

const RULE = 'GG_ puis le nom du service, en MAJUSCULES, sans accent ni espace';
const NEW = [['MARKETING', 'Marketing'], ['QUALITE', 'Qualité'], ['ACHATS', 'Achats'], ['JURIDIQUE', 'Juridique']];

export default mission({
  id: 'windows-z2-ou-groupes',
  island: 'windows', zone: 5, n: 1, minutes: 8,
  title: 'Le nouveau service',
  words: ['groupe', 'gg', 'deplacer'],

  variant() {
    const [boss, a, b, c1] = people(4);
    const [code, name] = pick(NEW);
    return { boss, a, b, c1, code, name, group: `GG_${code}`, ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.boss.full, service: 'Direction', category: 'Comptes › Organisation',
    subject: `Création du service ${v.name}`,
    message: [`Bonjour, nous créons un service ${v.name}. ${v.a.full} et ${v.b.full} en font partie. Leurs comptes ont été créés vite fait dans le dossier « Users » : peux-tu les ranger proprement et leur créer leur groupe ? Merci.`, fiche(v)],
    short: `OU « ${v.name} », y déplacer ${v.a.first} et ${v.b.first}, créer le groupe du service et les y ajouter.`,
    solved: `Le service ${v.name} est rangé, et son groupe ${v.group} est prêt.`,
  }),
  intro: () => '🧭 Tu es connecté au serveur SRV-DC01. Tu pars de son bureau.',
  schema: (v, st) => adSchema({
    dc: 'SRV-DC01', domain: 'entreprise.local',
    tree: [
      { text: 'Users (dossier par défaut)', depth: 0, kind: 'folder' },
      ...(st.moved ? [] : [{ text: v.a.full, depth: 1, kind: 'user', hl: 'bad' }, { text: v.b.full, depth: 1, kind: 'user', hl: 'bad' }]),
      { text: 'Entreprise › Utilisateurs', depth: 0, kind: 'ou' },
      { text: st.ouId ? v.name : `${v.name} (à créer)`, depth: 1, kind: 'ou', hl: !st.ouId, ghost: !st.ouId },
      ...(st.moved ? [{ text: v.a.full, depth: 2, kind: 'user' }, { text: v.b.full, depth: 2, kind: 'user' }] : []),
      { text: 'Entreprise › Groupes', depth: 0, kind: 'ou' },
      { text: st.groupId ? v.group : 'GG_… (à créer)', depth: 1, kind: 'group', hl: !st.groupId, ghost: !st.groupId },
    ],
    pcs: [v.a, v.b].map((p, i) => ({ name: `PC de ${p.first}`, login: p.login, state: st.members?.[i] ? 'ok' : 'neutral', line: st.members?.[i] ? `membre de ${v.group} ✓` : 'pas encore de groupe' })),
  }),
  kid: (v) => `Les OU, ce sont des classeurs : on y range les fiches des personnes, un classeur par service. Les groupes, ce sont des badges : on donne le badge « ${v.group} » à ${v.a.first} et ${v.b.first}. Plus tard, chaque porte (un dossier, une imprimante…) dira « j’ouvre pour ce badge ». Et quand quelqu’un arrive, on lui donne juste le badge !`,
  compare: (v) => [
    ['🗄️', 'Une OU', 'Un tiroir du classeur, un par service. Une fiche (un compte) est rangée dans UN seul tiroir.'],
    ['📥', 'Le dossier « Users »', 'Le bac « à trier » posé à l’entrée : les fiches y attendent qu’on les range dans le bon tiroir.'],
    ['🎫', 'Un groupe', `Un badge : on donne le badge du service à chaque personne du service. Une personne peut avoir PLUSIEURS badges.`],
    ['🚪', 'Les droits', 'Plus tard, chaque porte (un dossier, une imprimante…) dira : « j’ouvre pour ce badge ». Nouveau venu ? On lui donne juste le badge.'],
    ['🏷️', 'La règle de nommage', 'Toutes les étiquettes s’écrivent pareil, comme les noms sur les boîtes aux lettres. Regarde les groupes qui existent déjà.'],
  ],
  paths: () => [PATHS.aduc, { goal: 'Ajouter un compte à un groupe', clic: ['touche le compte', 'touche-le encore (= clic droit)', 'Ajouter à un groupe…'], raccourci: ['touche le compte', 'bouton « Ajouter au groupe » de la barre d’outils'] }],
  notes: (v) => [
    `Les comptes de ${v.a.first} et ${v.b.first} sont mal rangés, dans « Users ». On les déplace dans une nouvelle OU « ${v.name} », à côté des autres services.`,
    `Règle de l’entreprise pour les groupes : ${RULE}. À toi de trouver le nom. (« GG » = « Groupe Global ».)`,
    'Une OU sert à RANGER. Un groupe sert à DONNER DES DROITS.',
  ],
  start: () => 'Aller sur le serveur →',
  where: () => 'Serveur SRV-DC01 · tu pars du bureau du serveur',
  memo: (v) => fiche(v),

  sim(v, S) {
    const users = [
      { id: 'a', parent: 'users', first: v.a.first, last: v.a.last, login: v.a.login, mustChange: true },
      { id: 'b', parent: 'users', first: v.b.first, last: v.b.last, login: v.b.login, mustChange: true },
      { id: 'c1', parent: 'ou-COMPTA', first: v.c1.first, last: v.c1.last, login: v.c1.login, memberOf: ['g-compta'] },
    ];
    const model = baseDirectory({ services: [{ code: 'COMPTA', name: 'Comptabilité' }, { code: 'LOG', name: 'Logistique' }], users, groups: [{ id: 'g-compta', name: 'GG_COMPTABILITE', desc: 'Tout le service Comptabilité' }, { id: 'g-log', name: 'GG_LOGISTIQUE', desc: 'Tout le service Logistique' }] });
    S.st.model = model;
    S.st.members = [false, false];
    return aduc({ S, model, open: ['co'], desk: {} }).el;
  },
  react(e, v, st, S) {
    const m = st.model, N = (id) => m.nodes.find((n) => n.id === id);
    const update = () => {
      const g = st.groupId;
      st.moved = !!st.ouId && ['a', 'b'].every((id) => N(id).parent === st.ouId);
      st.members = ['a', 'b'].map((id) => !!g && N(id).memberOf.includes(g));
    };
    if (deskCoach(e, v, st, S, { aduc: '« Utilisateurs et ordinateurs Active Directory »' })) return;
    if (e.type === 'app-open' && e.id === 'aduc' && viaOk(e.via, v.route) && !st.ouId) S.coach('Voici l’annuaire. Où sont rangés les autres services ? Ouvre « Entreprise » pour les trouver.');
    if (e.type === 'ad-new-ou-open') S.coach(e.parent === 'co-users' ? `Bon endroit ✓ Tape le nom du nouveau service : ${v.name}.` : 'Regarde où sont rangés les autres services (Comptabilité, Logistique…) : crée la nouvelle OU au même endroit.');
    if (e.type === 'ad-ou-created') {
      if (plain(e.ou.name) === plain(v.name) && e.ou.parent === 'co-users') { st.ouId = e.ou.id; S.coach(`OU créée ✓ Maintenant, va dans « Users » et déplace ${v.a.first} et ${v.b.first} dedans (menu du compte › Déplacer…).`); }
      else S.coach(`Cette OU n’est pas au bon endroit ou n’a pas le bon nom. Les autres services sont dans Entreprise › Utilisateurs. Crée la bonne OU (celle-ci peut rester, elle ne gêne pas).`);
    }
    if (e.type === 'ad-move-open') S.coach(`Choisis : entreprise.local › Entreprise › Utilisateurs › ${v.name}, puis OK.`);
    if (e.type === 'ad-moved') {
      update();
      if (e.to.id !== st.ouId) S.coach(`Ce n’est pas la bonne destination : il faut l’OU « ${v.name} ».`);
      else if (st.moved) S.coach('Les deux comptes sont rangés ✓ Maintenant, crée le groupe du service, là où sont rangés les autres groupes.');
      else S.coach('Un de rangé ! Il reste l’autre compte dans « Users ».');
    }
    if (e.type === 'ad-new-group-open') S.coach(e.parent === 'co-groups' ? `Bon endroit ✓ Le nom suit la règle : ${RULE}. Étendue « Globale », type « Sécurité » (déjà cochés).` : 'Dans cette entreprise, les groupes se rangent avec les autres groupes : Entreprise › Groupes.');
    if (e.type === 'ad-group-created') {
      const g = e.group;
      const pbs = [];
      if (g.name.toUpperCase() !== v.group) pbs.push(`le nom ne suit pas la règle (${RULE})`);
      if (g.scope !== 'Globale') pbs.push('l’étendue doit être « Globale »');
      if (g.gtype !== 'Sécurité') pbs.push('le type doit être « Sécurité » (un groupe de distribution sert seulement aux e-mails)');
      if (pbs.length) S.coach(`Groupe créé, mais : ${pbs.join(', ')}. Supprime-le et recommence.`);
      else { st.groupId = g.id; if (g.parent !== 'co-groups') S.coach('Groupe créé, mais pas dans Entreprise › Groupes. Menu › Déplacer…'); else S.coach(`Groupe créé ✓ Il est vide pour l’instant. Ajoute ${v.a.first} et ${v.b.first} dedans.`); }
    }
    if (e.type === 'ad-deleted' && e.obj.id === st.groupId) st.groupId = null;
    if (e.type === 'ad-select-open') S.coach(`Tape le nom (ou le début du nom), puis « Vérifier les noms » : Windows le souligne s’il le trouve.`);
    if (e.type === 'ad-member-add' || e.type === 'ad-member-remove') {
      update();
      if (e.type === 'ad-member-add' && e.group.id !== st.groupId) S.coach('Attention : ce n’est pas le groupe que tu viens de créer pour ce service.');
      else if (st.members.every(Boolean)) S.coach(`Les deux sont dans ${v.group} ✓`);
      else if (st.members.some(Boolean)) S.coach(`Un membre ajouté ✓ Fais pareil pour l’autre personne.`);
    }
  },
  objectives: [
    openObj('aduc', '« Utilisateurs et ordinateurs Active Directory »', PATHS.aduc),
    {
      text: 'Crée l’OU du nouveau service, à côté des autres services.',
      solution: (v) => `Menu de « Utilisateurs » (sous Entreprise) › Nouveau › Unité d’organisation › Nom : ${v.name} › OK.`,
      hints: ['Choisis « Utilisateurs » (sous « Entreprise »), puis touche-le encore pour ouvrir son menu.', (v) => `Nouveau › Unité d’organisation. Nom : ${v.name}.`],
      done: (e, v, st) => e.type === 'ad-ou-created' && !!st.ouId,
    },
    {
      text: 'Déplace les 2 comptes depuis « Users » vers la nouvelle OU.',
      solution: (v) => `Dossier « Users » › ${v.a.full} › Déplacer… › Entreprise › Utilisateurs › ${v.name} › OK. Pareil pour ${v.b.full}.`,
      hints: ['« Users » est tout en bas de l’arbre, juste sous « entreprise.local ».', 'Touche un compte, puis encore une fois : « Déplacer… ».'],
      done: (e, v, st) => e.type === 'ad-moved' && st.moved,
    },
    {
      text: 'Crée le groupe du service : trouve son nom avec la règle, range-le avec les autres groupes.',
      solution: (v) => `Menu de « Groupes » › Nouveau › Groupe › Nom : ${v.group}, Globale, Sécurité › OK.`,
      hints: ['Les autres groupes (GG_COMPTABILITE…) sont dans Entreprise › Groupes : choisis « Groupes » et ouvre son menu › Nouveau › Groupe.', (v) => `La règle : ${RULE}. Service « ${v.name} » → enlève les accents, tout en majuscules, et GG_ devant.`],
      done: (e, v, st) => e.type === 'ad-group-created' && !!st.groupId,
    },
    {
      text: 'Mets les 2 personnes dans le groupe.',
      solution: (v) => `Sur chaque compte : menu › Ajouter à un groupe… › ${v.group} › Vérifier les noms › OK. (Ou : groupe › Propriétés › Membres › Ajouter…)`,
      hints: ['Sur un compte : menu › « Ajouter à un groupe… ».', (v) => `Tape ${v.group} (ou juste « GG_${v.code.slice(0, 3)} »), puis « Vérifier les noms », puis OK.`],
      done: (e, v, st) => e.type === 'ad-member-add' && st.members.every(Boolean),
    },
  ],
  quizzes: [
    {
      after: 2,
      q: () => 'Quelle est la différence entre une OU et un groupe ?',
      options: () => [
        { t: 'L’OU sert à ranger les comptes, le groupe sert à donner des droits', ok: true, f: 'Bravo, c’est LA chose à retenir. Un compte est rangé dans UNE seule OU, mais peut être dans PLUSIEURS groupes.' },
        { t: 'C’est pareil, ce sont deux noms pour la même chose', f: 'Non : l’OU est un classeur (ranger), le groupe est un badge (donner des droits).' },
        { t: 'L’OU contient les PC, le groupe contient les personnes', f: 'Pas tout à fait : une OU peut contenir des personnes ET des PC. Elle sert à ranger.' },
      ],
    },
    {
      after: 4,
      q: (v) => `Demain, une 3ᵉ personne arrive au service ${v.name}. Comment lui donner les mêmes accès que ses collègues ?`,
      options: (v) => [
        { t: `L’ajouter au groupe ${v.group}`, ok: true, f: 'Oui ! Elle reçoit d’un coup tous les droits donnés au groupe. C’est tout l’intérêt des groupes.' },
        { t: 'Recopier un par un les droits de ses collègues', f: 'Ce serait long et on risquerait d’oublier quelque chose. Avec le groupe, c’est un seul geste.' },
        { t: 'Lui donner le mot de passe d’un collègue', f: 'Jamais ! Chacun a son propre compte et son propre mot de passe.' },
      ],
    },
  ],
  lesson: (v) => [
    `Nouveau › Unité d’organisation pour créer un « classeur » (ici ${v.name}).`,
    'Menu d’un compte › Déplacer… pour le ranger dans la bonne OU.',
    `Nouveau › Groupe (Globale, Sécurité), puis « Ajouter à un groupe… » pour donner le badge ${v.group}.`,
  ],
  flemme: (v) => `Nouvelle OU ${v.name} › Déplacer les comptes › Nouveau groupe ${v.group} › Ajouter à un groupe.`,
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 Ce qu’il faut faire'),
    [['Nouvelle OU', `${v.name} (à côté des autres services)`], ['Comptes à ranger', `${v.a.full}, ${v.b.full}`]]
      .map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'Groupe à créer'), h('code', {}, `? (règle : ${RULE})`)));
}
