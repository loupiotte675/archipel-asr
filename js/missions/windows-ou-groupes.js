// Île Windows & GPO · Zone 2 · « Le nouveau service » : créer une OU, y ranger les comptes, créer un groupe et y mettre les comptes.
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { aduc, baseDirectory } from '../sim/aduc.js';
import { people, plain } from './common.js';
import { h, pick, rint } from '../ui.js';

const NEW = [['MARKETING', 'Marketing'], ['QUALITE', 'Qualité'], ['ACHATS', 'Achats'], ['JURIDIQUE', 'Juridique']];

export default mission({
  id: 'windows-z2-ou-groupes',
  island: 'windows', zone: 1, minutes: 8,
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
    short: `OU « ${v.name} », y déplacer ${v.a.first} et ${v.b.first}, créer ${v.group} et les y ajouter.`,
    solved: `Le service ${v.name} est rangé, et son groupe ${v.group} est prêt.`,
  }),
  intro: () => '🧭 On range l’annuaire : console « Utilisateurs et ordinateurs Active Directory ».',
  schema: (v, st) => adSchema({
    dc: 'SRV-DC01', domain: 'entreprise.local',
    tree: [
      { text: 'Users (dossier par défaut)', depth: 0, kind: 'folder' },
      ...(st.moved ? [] : [{ text: v.a.full, depth: 1, kind: 'user', hl: 'bad' }, { text: v.b.full, depth: 1, kind: 'user', hl: 'bad' }]),
      { text: 'Entreprise › Utilisateurs', depth: 0, kind: 'ou' },
      { text: st.ouId ? v.name : `${v.name} (à créer)`, depth: 1, kind: 'ou', hl: !st.ouId, ghost: !st.ouId },
      ...(st.moved ? [{ text: v.a.full, depth: 2, kind: 'user' }, { text: v.b.full, depth: 2, kind: 'user' }] : []),
      { text: 'Entreprise › Groupes', depth: 0, kind: 'ou' },
      { text: st.groupId ? v.group : `${v.group} (à créer)`, depth: 1, kind: 'group', hl: !st.groupId, ghost: !st.groupId },
    ],
    pcs: [v.a, v.b].map((p, i) => ({ name: `PC de ${p.first}`, login: p.login, state: st.members?.[i] ? 'ok' : 'neutral', line: st.members?.[i] ? `membre de ${v.group} ✓` : 'pas encore de groupe' })),
  }),
  kid: (v) => `Les OU, ce sont des classeurs : on y range les fiches des personnes, un classeur par service. Les groupes, ce sont des badges : on donne le badge « ${v.group} » à ${v.a.first} et ${v.b.first}. Plus tard, chaque porte (un dossier, une imprimante…) dira « j’ouvre pour ce badge ». Et quand quelqu’un arrive, on lui donne juste le badge !`,
  notes: (v) => [
    `Les comptes de ${v.a.first} et ${v.b.first} sont mal rangés, dans « Users ». On les déplace dans une nouvelle OU « ${v.name} ».`,
    `Le groupe s’appellera ${v.group}. « GG », c’est « Groupe Global » : la façon de nommer les groupes dans cette entreprise.`,
    'Une OU sert à RANGER. Un groupe sert à DONNER DES DROITS.',
  ],
  start: () => 'Ouvrir la console du serveur →',
  where: () => 'Serveur SRV-DC01 · Utilisateurs et ordinateurs Active Directory',
  memo: (v) => fiche(v),

  sim(v, S) {
    const users = [
      { id: 'a', parent: 'users', first: v.a.first, last: v.a.last, login: v.a.login, mustChange: true },
      { id: 'b', parent: 'users', first: v.b.first, last: v.b.last, login: v.b.login, mustChange: true },
      { id: 'c1', parent: 'ou-COMPTA', first: v.c1.first, last: v.c1.last, login: v.c1.login, memberOf: ['g-compta'] },
    ];
    const model = baseDirectory({ services: [{ code: 'COMPTA', name: 'Comptabilité' }, { code: 'RH', name: 'Ressources humaines' }], users, groups: [{ id: 'g-compta', name: 'GG_COMPTA', desc: 'Tout le service Comptabilité' }, { id: 'g-rh', name: 'GG_RH', desc: 'Tout le service Ressources humaines' }] });
    S.st.model = model;
    S.st.members = [false, false];
    return aduc({ S, model, open: ['co'] }).el;
  },
  react(e, v, st, S) {
    const m = st.model, N = (id) => m.nodes.find((n) => n.id === id);
    const update = () => {
      const g = st.groupId;
      st.moved = !!st.ouId && ['a', 'b'].every((id) => N(id).parent === st.ouId);
      st.members = ['a', 'b'].map((id) => !!g && N(id).memberOf.includes(g));
    };
    if (e.type === 'ad-new-ou-open') S.coach(e.parent === 'co-users' ? `Tape le nom : ${v.name}.` : `Range l’OU au même endroit que les autres services : dans Entreprise › Utilisateurs.`);
    if (e.type === 'ad-ou-created') {
      if (plain(e.ou.name) === plain(v.name) && e.ou.parent === 'co-users') { st.ouId = e.ou.id; S.coach(`OU créée ✓ Maintenant, va dans « Users » et déplace ${v.a.first} et ${v.b.first} dedans (menu du compte › Déplacer…).`); }
      else S.coach(`Cette OU n’est pas comme demandé (nom « ${v.name} », dans Entreprise › Utilisateurs). Crée la bonne OU (celle-ci peut rester, elle ne gêne pas).`);
    }
    if (e.type === 'ad-move-open') S.coach(`Choisis : entreprise.local › Entreprise › Utilisateurs › ${v.name}, puis OK.`);
    if (e.type === 'ad-moved') {
      update();
      if (e.to.id !== st.ouId) S.coach(`Ce n’est pas la bonne destination : il faut l’OU « ${v.name} ».`);
      else if (st.moved) S.coach(`Les deux comptes sont rangés ✓ Maintenant, crée le groupe ${v.group} dans Entreprise › Groupes (menu › Nouveau › Groupe).`);
      else S.coach('Un de rangé ! Il reste l’autre compte dans « Users ».');
    }
    if (e.type === 'ad-new-group-open') S.coach(e.parent === 'co-groups' ? `Nom du groupe : ${v.group}. Étendue « Globale », type « Sécurité » (c’est déjà coché).` : 'Dans cette entreprise, les groupes se rangent dans Entreprise › Groupes.');
    if (e.type === 'ad-group-created') {
      const g = e.group;
      const pbs = [];
      if (g.name.toUpperCase() !== v.group) pbs.push(`le nom doit être ${v.group}`);
      if (g.scope !== 'Globale') pbs.push('l’étendue doit être « Globale »');
      if (g.gtype !== 'Sécurité') pbs.push('le type doit être « Sécurité » (un groupe de distribution sert seulement aux e-mails)');
      if (pbs.length) S.coach(`Groupe créé, mais : ${pbs.join(', ')}. Supprime-le et recommence.`);
      else { st.groupId = g.id; if (g.parent !== 'co-groups') S.coach('Groupe créé, mais pas dans Entreprise › Groupes. Menu › Déplacer…'); else S.coach(`Groupe créé ✓ Il est vide pour l’instant. Ajoute ${v.a.first} et ${v.b.first} dedans.`); }
    }
    if (e.type === 'ad-deleted' && e.obj.id === st.groupId) st.groupId = null;
    if (e.type === 'ad-select-open') S.coach(`Tape le nom (ou le début du nom), puis « Vérifier les noms » : Windows le souligne s’il le trouve.`);
    if (e.type === 'ad-member-add' || e.type === 'ad-member-remove') {
      update();
      if (e.type === 'ad-member-add' && e.group.id !== st.groupId) S.coach(`Attention : ce n’est pas le groupe ${v.group}.`);
      else if (st.members.every(Boolean)) S.coach(`Les deux sont dans ${v.group} ✓`);
      else if (st.members.some(Boolean)) S.coach(`Un membre ajouté ✓ Fais pareil pour l’autre personne.`);
    }
  },
  objectives: [
    {
      text: 'Crée l’OU du nouveau service dans Entreprise › Utilisateurs.',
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
      text: 'Crée le groupe dans Entreprise › Groupes.',
      solution: (v) => `Menu de « Groupes » › Nouveau › Groupe › Nom : ${v.group}, Globale, Sécurité › OK.`,
      hints: ['Choisis « Groupes » (sous « Entreprise ») et ouvre son menu.', (v) => `Nouveau › Groupe. Nom : ${v.group}. Laisse « Globale » et « Sécurité ».`],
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
      after: 1,
      q: () => 'Quelle est la différence entre une OU et un groupe ?',
      options: () => [
        { t: 'L’OU sert à ranger les comptes, le groupe sert à donner des droits', ok: true, f: 'Bravo, c’est LA chose à retenir. Un compte est rangé dans UNE seule OU, mais peut être dans PLUSIEURS groupes.' },
        { t: 'C’est pareil, ce sont deux noms pour la même chose', f: 'Non : l’OU est un classeur (ranger), le groupe est un badge (donner des droits).' },
        { t: 'L’OU contient les PC, le groupe contient les personnes', f: 'Pas tout à fait : une OU peut contenir des personnes ET des PC. Elle sert à ranger.' },
      ],
    },
    {
      after: 3,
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
    [['Nouvelle OU', `Entreprise › Utilisateurs › ${v.name}`], ['Comptes à ranger', `${v.a.full}, ${v.b.full}`], ['Groupe à créer', `${v.group} (dans Entreprise › Groupes)`]]
      .map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))));
}
