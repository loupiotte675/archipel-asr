// Île Microsoft 365 · Zone 6 · Teams, SharePoint et OneDrive : créer une équipe, un invité, les droits d'un site,
// partager un fichier, le fichier écrasé, et le boss « le projet Horizon ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { h, flow, exObj, pick, m3Variant, m3Tenant, m3Desk, goObj, m3Coach, tk, W_TECH, pathOf, addTeam } from './m365-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => exercises(S, list).el;
const CAT = 'Teams et SharePoint';
const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const SP = 'https://entreprise.sharepoint.com';
const PROJ = ['Lumière', 'Boréal', 'Cap Nord', 'Archipel', 'Zénith'];
const PARTNERS = [['Agence Pixel', 'partenaire-pixel.example'], ['Bureau d’études Delta', 'be-delta.example'], ['Studio Onde', 'studio-onde.example']];
// Ouvrir SharePoint sur un site et une vue : clic = Edge › favori ★ SharePoint › le site › le menu ; raccourci = l'adresse directe.
const SP_URL = (id, view) => `${SP}/sites/${id}${view === 'perms' ? '/_layouts/15/user.aspx' : view === 'bin' ? '/_layouts/15/recyclebin.aspx' : ''}`;
const VIEW_LBL = { docs: 'Documents', perms: 'Paramètres › Autorisations', bin: 'Corbeille' };
const spObj = (id, name, view) => ({
  text: (v) => (v.route === 'clic' ? `Ouvre SharePoint (Edge › favori ★ SharePoint), le site « ${name(v)} », puis « ${VIEW_LBL[view]} ».` : `Ouvre directement : ⊞ Windows + R › ${SP_URL(id(v), view)}`),
  solution: (v) => (v.route === 'clic' ? `Edge › ★ SharePoint › ${name(v)} › ${VIEW_LBL[view]}.` : `⊞ Windows + R › ${SP_URL(id(v), view)} › OK.`),
  hints: [(v) => (v.route === 'clic' ? 'Les favoris d’Edge, puis le site dans la liste.' : 'L’adresse d’un site : entreprise.sharepoint.com/sites/<nom>.'), (v) => (view === 'perms' ? 'La page des autorisations finit par /_layouts/15/user.aspx.' : view === 'bin' ? 'La corbeille : /_layouts/15/recyclebin.aspx.' : 'Le site s’ouvre sur ses Documents.')],
  done: (e, v, st) => { if (e.type === 'web-go' && e.ok && e.site === 'sp') st.spVia = e.via; return v.route === 'clic' ? st.spVia === 'fav' && ((e.type === 'sp-view' && e.site === id(v) && e.view === view) || (view === 'docs' && e.type === 'sp-site' && e.id === id(v) && e.via === 'nav')) : e.type === 'sp-site' && e.id === id(v) && e.view === view && e.via === 'url'; },
});
const teamTool = (page, label) => {
  const g = goObj('teams', page, label);
  return { text: (v) => (v.route === 'clic' ? g.text(v) : 'Ouvre PowerShell (⊞ Windows + R › powershell) et connecte-toi : Connect-MicrosoftTeams'), solution: (v) => (v.route === 'clic' ? g.solution(v) : '⊞ Windows + R › powershell › Connect-MicrosoftTeams'), hints: g.hints, done: (e, v, st) => (v.route === 'clic' ? g.done(e, v, st) : e.type === 'ps-teams') };
};
const teamObjs = (name, owner, mems) => [
  { text: (v) => `Crée l’équipe privée « ${name(v)} », propriétaire ${owner(v).full}.`, solution: (v) => (v.route === 'clic' ? `Gérer les équipes › ＋ Ajouter › ${name(v)} / Privée / ${owner(v).full} › Appliquer.` : `New-Team -DisplayName "${name(v)}" -Visibility Private -Owner ${owner(v).upn}`), hints: [(v) => (v.route === 'clic' ? 'Le bouton « ＋ Ajouter ».' : 'New-Team -DisplayName … -Visibility Private -Owner …')], done: (e, v) => e.type === 't-team-add' && e.name.toLowerCase() === name(v).toLowerCase() && e.privacy === 'private' && e.owner === owner(v).upn },
  { text: (v) => `Ajoute ${mems(v).map((u) => u.first).join(' et ')} comme membres.`, solution: (v) => (v.route === 'clic' ? `L’équipe › Ajouter un membre › ${mems(v).map((u) => u.full).join(', ')} (rôle Membre).` : `Add-TeamUser -GroupId <GroupId> -User ${mems(v)[0].upn} -Role Member (puis l’autre)`), hints: [(v) => (v.route === 'clic' ? 'Ouvre l’équipe dans la liste.' : 'Le GroupId est affiché par New-Team (ou Get-Team).')], done: (e, v, st) => e.type === 't-member' && (() => { const t = st.T.teams?.find((x) => x.name.toLowerCase() === name(v).toLowerCase()); return !!t && mems(v).every((u) => t.members.includes(u.upn) || t.owners.includes(u.upn)); })() },
];
const coach6 = (e, v, st, S, site, hello, ps) => {
  if (ps && v.route === 'raccourci') { if (e.type === 'app-open' && e.id === 'edge') { S.coach('Aujourd’hui, on s’entraîne avec PowerShell : ⊞ Windows + R › powershell.'); return true; } if (e.type === 'ps-teams') { S.coach('Connecté ✓ New-Team, puis Add-TeamUser.'); return true; } return false; }
  return m3Coach(e, v, st, S, site, hello);
};

// ========== 1. Créer une équipe ==========
const equipe = mission({
  id: 'm365-z6-equipe', island: 'm365', zone: 6, n: 1, minutes: 12,
  title: 'Une équipe pour le projet',
  words: ['teams', 'sharepoint'],
  variant: () => ({ ...m3Variant(), p: pick(PROJ) }),
  ticket: (v) => tk(v, CAT, `Équipe « Projet ${v.p} »`, `On lance le projet ${v.p}. Crée une équipe Teams privée « Projet ${v.p} » : ${v.u.full} en est le/la propriétaire, ${v.u2.full} et ${v.u3.full} sont membres.`, 'Créer l’équipe privée, le propriétaire, les membres.', 'L’équipe du projet est prête.'),
  intro: () => '🧭 Une ÉQUIPE Teams, c’est un GROUPE Microsoft 365 + un SITE SharePoint (les fichiers) + une boîte et un agenda communs. PROPRIÉTAIRES : gèrent l’équipe (au moins 2 idéalement). MEMBRES : participent. PRIVÉE : sur invitation ; PUBLIQUE : tout le monde peut entrer.',
  schema: () => flow([['💬', 'Équipe Teams', ''], ['👥', 'Groupe M365', ''], ['🗂', 'Site SharePoint', '']], -1),
  kid: () => 'Créer une équipe Teams crée aussi un groupe et un site SharePoint, où sont rangés les fichiers. Il faut au moins deux propriétaires : si le seul propriétaire quitte l’entreprise, plus personne ne peut gérer les membres.',
  compare: () => [
    ['💬', 'L’équipe', 'Des canaux pour discuter, des fichiers, des réunions.'],
    ['🗄️', 'Le site SharePoint', 'Créé automatiquement. L’onglet Fichiers de Teams y mène.'],
    ['👑', 'Le propriétaire', 'Ajoute les membres et change les réglages.'],
  ],
  paths: (v) => [pathOf('teams', 'teams', ['Gérer les équipes', '＋ Ajouter']), { goal: 'Avec PowerShell', clic: ['(le centre Teams)'], raccourci: ['⊞ Windows + R', 'powershell', 'Connect-MicrosoftTeams', `New-Team -DisplayName "Projet ${v.p}" -Visibility Private -Owner ${v.u.upn}`, 'Add-TeamUser -GroupId … -User … -Role Member'] }],
  notes: () => ['Deux propriétaires, c’est mieux : si l’un part, l’équipe n’est pas orpheline.', 'Supprimer l’équipe supprime aussi le site et ses fichiers.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v), sites: ['teams'] }).el; },
  react(e, v, st, S) { if (coach6(e, v, st, S, 'teams', 'Gérer les équipes › ＋ Ajouter.', true)) return; if (e.type === 't-team-add' && e.privacy !== 'private') S.coach('L’équipe devait être PRIVÉE.'); },
  objectives: [teamTool('teams', 'Gérer les équipes'), ...teamObjs((v) => `Projet ${v.p}`, (v) => v.u, (v) => [v.u2, v.u3])],
  lesson: () => ['Équipe = groupe + site + boîte.', 'Privée = sur invitation.', 'Propriétaires et membres.'],
  flemme: () => 'Équipe + site SharePoint + 2 propriétaires.',
});

// ========== 2. Un invité ==========
const guestObjs = [
  { text: 'Autorise l’accès invité pour l’organisation.', solution: 'Paramètres › Accès invité › cocher « Autoriser l’accès invité » › Enregistrer.', hints: ['Le menu « Paramètres › Accès invité ».'], done: (e) => e.type === 't-guestset' && e.on },
  { text: (v) => `Ajoute ${v.gmail} comme invité dans l’équipe.`, solution: (v) => `Gérer les équipes › l’équipe › « Ajouter un invité » › ${v.gmail} › Ajouter.`, hints: ['La carte « Ajouter un invité » dans l’équipe.'], done: (e, v) => e.type === 't-guest' && e.ok && e.mail === v.gmail },
];
const invite = mission({
  id: 'm365-z6-invite', island: 'm365', zone: 6, n: 2, minutes: 11,
  title: 'Un partenaire dans l’équipe',
  words: ['invite', 'teams'],
  variant: () => { const v = m3Variant(); v.p = pick(PROJ); v.pa = pick(PARTNERS); v.gmail = `${v.n1.first.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}@${v.pa[1]}`; return v; },
  ticket: (v) => tk(v, CAT, 'Un partenaire extérieur', `${v.pa[0]} travaille avec nous sur le projet ${v.p}. Ajoute leur contact (${v.gmail}) comme invité dans l’équipe « Projet ${v.p} ».`, 'Accès invité, puis ajouter l’invité.', 'Le partenaire travaille dans l’équipe.', v.u),
  intro: () => '🧭 Un INVITÉ : une personne EXTÉRIEURE (partenaire, client) ajoutée à une équipe avec son adresse. Il ne voit que cette équipe. Par défaut chez nous, l’ACCÈS INVITÉ est désactivé : il faut l’autoriser une fois pour l’organisation, puis ajouter la personne.',
  schema: (v, st) => flow([['⚙', 'Accès invité', st.on ? '✓' : ''], ['➕', 'Ajouter l’invité', st.g ? '✓' : '']], st.g ? 1 : st.on ? 0 : -1),
  kid: () => 'Un invité est une personne extérieure ajoutée à une équipe avec sa propre adresse. Il voit seulement cette équipe. Il apparaît dans l’annuaire avec la mention « Invité ». Quand le projet est fini, on le retire, sinon il garde son accès.',
  compare: () => [
    ['👤', 'L’invité', 'Un compte externe, limité à ce qu’on partage avec lui.'],
    ['⚙', 'L’accès invité', 'Le réglage du centre Teams qui l’autorise. Désactivé : l’ajout est refusé.'],
  ],
  paths: () => [pathOf('teams', 'guest', ['Paramètres › Accès invité']), pathOf('teams', 'teams', ['Gérer les équipes', 'l’équipe', 'Ajouter un invité'])],
  notes: () => ['L’invité reçoit un mail et se connecte avec son propre compte.', 'On retire les invités à la fin du projet.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v, (t) => { addTeam(t, `Projet ${v.p}`, 'private', v.u.upn, [v.u2.upn]); }), sites: ['teams'] }).el; },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'teams', 'Ouvre l’équipe et essaie d’ajouter l’invité.')) return; if (e.type === 't-guest' && !e.ok) S.coach('Refusé : l’accès invité est désactivé. Menu « Paramètres › Accès invité ».'); if (e.type === 't-guestset' && e.on) { st.on = true; S.coach('Accès invité autorisé ✓ Retourne dans l’équipe.'); } if (e.type === 't-guest' && e.ok) st.g = true; },
  objectives: [goObj('teams', 'guest', 'Paramètres › Accès invité'), ...guestObjs],
  lesson: () => ['Invité = personne extérieure.', 'Accès invité à autoriser une fois.'],
  flemme: () => 'Accès invité activé, puis ajout à l’équipe.',
});

// ========== 3. Les droits d'un site ==========
const droits = mission({
  id: 'm365-z6-droits', island: 'm365', zone: 6, n: 3, minutes: 11,
  title: 'Lire ou modifier ?',
  words: ['sharepoint'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Accès au site Direction', `Sur le site SharePoint « Direction » : ${v.u2.full} doit pouvoir MODIFIER les documents, ${v.u3.full} doit seulement pouvoir les LIRE.`, 'Ajouter chacun dans le bon groupe du site.', 'Chacun a le bon accès.'),
  intro: () => '🧭 Un site SharePoint a 3 groupes : PROPRIÉTAIRES (contrôle total : gérer le site et les droits), MEMBRES (modifier les documents), VISITEURS (lire seulement). On ne donne pas de droits « à la personne » : on la met dans le bon groupe. Et toujours le moins possible.',
  schema: () => flow([['🗝', 'Propriétaires', 'tout'], ['✏️', 'Membres', 'modifier'], ['👀', 'Visiteurs', 'lire']], -1),
  kid: () => 'Un site SharePoint a trois niveaux principaux. Les propriétaires gèrent, les membres modifient, les visiteurs lisent. Si quelqu’un doit seulement consulter un document, on le met en visiteur. En membre, il pourrait le supprimer par erreur.',
  compare: () => [
    ['👑', 'Propriétaire', 'Gère le site et les droits.'],
    ['✏️', 'Membre', 'Ajoute, modifie et supprime des fichiers.'],
    ['👀', 'Visiteur', 'Lit seulement.'],
  ],
  paths: () => [{ goal: 'Autorisations du site', clic: ['Edge', 'favori ★ SharePoint', 'Direction', 'Paramètres › Autorisations'], raccourci: ['⊞ Windows + R', SP_URL('direction', 'perms'), 'OK'] }],
  notes: () => ['« Lire » suffit pour consulter : on ne donne « Modifier » qu’à qui en a besoin.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v, (t) => { t.sites = [{ id: 'direction', name: 'Direction', owners: [v.u.upn], members: [], visitors: [], files: [{ name: 'Budget 2027.xlsx', versions: [{ v: '2.0', date: '18/12', by: v.u.full }] }], folders: [], locked: [] }]; }), sites: ['sp'] }).el; },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'sp', 'Le site « Direction », puis « Paramètres › Autorisations ».')) return; if (e.type === 'sp-perm') { if (e.upn === v.u3.upn && e.group !== 'visitors') S.coach(`${v.u3.first} doit seulement LIRE : groupe Visiteurs.`); if (e.upn === v.u2.upn && e.group !== 'members') S.coach(`${v.u2.first} doit MODIFIER : groupe Membres (pas Propriétaires, c’est trop).`); } },
  objectives: [spObj(() => 'direction', () => 'Direction', 'perms'),
    { text: (v) => `${v.u2.first} dans les Membres (modifier).`, solution: (v) => `Membres de Direction › ${v.u2.full} › Ajouter.`, hints: ['La carte « Membres ».'], done: (e, v, st) => e.type === 'sp-perm' && st.T.sites[0].members.includes(v.u2.upn) },
    { text: (v) => `${v.u3.first} dans les Visiteurs (lire).`, solution: (v) => `Visiteurs de Direction › ${v.u3.full} › Ajouter.`, hints: ['La carte « Visiteurs ».'], done: (e, v, st) => e.type === 'sp-perm' && st.T.sites[0].visitors.includes(v.u3.upn) }],
  lesson: () => ['Propriétaires, Membres, Visiteurs.', 'Le moins de droits possible.'],
  flemme: () => 'Propriétaire gère, membre modifie, visiteur lit.',
});

// ========== 4. Partager un fichier ==========
const partage = mission({
  id: 'm365-z6-partage', island: 'm365', zone: 6, n: 4, minutes: 11,
  title: 'Prêter la clé, pas sous le paillasson',
  words: ['sharepoint'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Envoyer le catalogue au client', `Je dois envoyer le fichier « Catalogue 2027.pdf » (site Commercial) à notre client achats@client-beta.example. Il doit pouvoir le LIRE, pas le modifier, et personne d’autre ne doit pouvoir l’ouvrir avec le lien.`, 'Lien « personnes spécifiques », lecture seule.', 'Le client lit le catalogue, et lui seul.', v.u),
  intro: () => '🧭 Trois sortes de liens de partage. PERSONNES DE L’ENTREPRISE : tous les collègues. PERSONNES SPÉCIFIQUES : seulement les adresses choisies (le plus sûr). TOUT LE MONDE : n’importe qui qui a le lien, même un inconnu (à éviter). Et on choisit « Peut afficher » ou « Peut modifier ».',
  schema: () => flow([['👤', 'Spécifiques', 'sûr'], ['🏢', 'Entreprise', ''], ['🌍', 'Tout le monde', 'danger']], 0),
  kid: () => 'Un lien de partage peut être ouvert par tout le monde ou par des personnes précises. Un lien « Tout le monde » marche sans connexion : s’il est transféré, n’importe qui lit le document. Pour un fichier de travail, on choisit « Personnes spécifiques » et une date de fin.',
  compare: () => [
    ['✅', 'Personnes spécifiques', 'Le lien ne marche que pour les adresses indiquées, après vérification.'],
    ['⚠️', 'Tout le monde', 'Aucune connexion demandée. À éviter pour un document interne.'],
  ],
  paths: () => [{ goal: 'Le fichier', clic: ['Edge', 'favori ★ SharePoint', 'Commercial', 'Partager'], raccourci: ['⊞ Windows + R', SP_URL('commercial', 'docs'), 'Partager'] }],
  notes: () => ['Un lien « Tout le monde » transféré par erreur = le fichier est public.', 'Lecture seule : le client ne peut pas abîmer l’original.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return wrap(ex(S, [{ id: 'link', kind: 'choose', title: '🔗 Quel lien ?', questions: [{ q: 'Un document RH pour une seule collègue :', options: [{ t: 'Personnes spécifiques', ok: true, f: 'Oui : elle seule.' }, { t: 'Personnes de l’entreprise', f: 'Non : tout le monde le verrait.' }] }, { q: 'Le planning des congés pour tous les salariés :', options: [{ t: 'Personnes de l’entreprise', ok: true, f: 'Oui.' }, { t: 'Tout le monde', f: 'Non : même des inconnus pourraient l’ouvrir.' }] }] }]),
      m3Desk({ S, v, T: m3Tenant(v, (t) => { t.sites = [{ id: 'commercial', name: 'Commercial', owners: [v.u.upn], members: [v.u2.upn], visitors: [], files: [{ name: 'Catalogue 2027.pdf', versions: [{ v: '3.0', date: '20/12', by: v.u.full }] }, { name: 'Tarifs 2027.xlsx', versions: [{ v: '5.0', date: '21/12', by: v.u2.full }] }], folders: [], locked: [] }]; }), sites: ['sp'] }).el);
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'sp', 'Le site Commercial, puis « Partager » sur le catalogue.')) return; if (e.type === 'sp-share') { if (e.kind === 'anyone') S.coach('⚠ Lien « Tout le monde » : toute personne qui a le lien peut ouvrir le fichier, sans se connecter !'); else if (e.kind !== 'people') S.coach('« Personnes de l’entreprise » n’inclut pas le client. Choisis « Personnes spécifiques ».'); else if (e.edit) S.coach('Le client doit seulement lire : « Peut afficher ».'); } },
  objectives: [exObj('link', 'Choisis le bon lien pour chaque cas.', 'Une personne : spécifiques ; tous les salariés : entreprise.'), spObj(() => 'commercial', () => 'Commercial', 'docs'),
    { text: 'Partage « Catalogue 2027.pdf » avec achats@client-beta.example, en lecture seule.', solution: 'Catalogue 2027.pdf › Partager › Personnes spécifiques › achats@client-beta.example › Peut afficher › Envoyer.', hints: ['Le bouton « Partager » sur la ligne du fichier.'], done: (e) => e.type === 'sp-share' && e.file === 'Catalogue 2027.pdf' && e.kind === 'people' && e.who.includes('achats@client-beta.example') && !e.edit }],
  lesson: () => ['Personnes spécifiques = le plus sûr.', 'Tout le monde = à éviter.', 'Lecture seule si on ne doit pas modifier.'],
  flemme: () => 'Personnes spécifiques + date de fin.',
});

// ========== 5. Le fichier écrasé ==========
const version = mission({
  id: 'm365-z6-version', island: 'm365', zone: 6, n: 5, minutes: 12,
  title: 'Le fichier écrasé',
  words: ['sharepoint'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'J’ai écrasé les tarifs !', `Ce matin j’ai enregistré par-dessus « Tarifs 2027.xlsx » (site Commercial) : tous les prix ont disparu ! La bonne version, c’est celle d’hier soir de ${v.u.first}. Et hier, quelqu’un a supprimé « Contrat type.docx » du même site…`, 'Restaurer la version d’hier, récupérer le fichier supprimé.', 'Les tarifs et le contrat sont revenus.', v.u2),
  intro: () => '🧭 SharePoint garde l’HISTORIQUE DES VERSIONS de chaque fichier : on peut revenir à une version d’avant (« Restaurer »). Un fichier supprimé va dans la CORBEILLE du site (93 jours) : « Restaurer » le remet à sa place.',
  schema: (v, st) => flow([['🕒', 'Versions', st.v ? '✓' : ''], ['🗑', 'Corbeille', st.r ? '✓' : '']], [st.v, st.r].filter(Boolean).length - 1),
  kid: () => 'OneDrive et SharePoint gardent les anciennes versions d’un fichier. Si quelqu’un écrase le contenu, on restaure la version de la veille, sans sauvegarde à chercher. Un fichier supprimé, lui, se récupère dans la corbeille pendant 93 jours sur SharePoint.',
  compare: () => [
    ['🕘', 'Historique des versions', 'Clic droit sur le fichier › Historique des versions.'],
    ['🗑', 'La corbeille', 'Pour un fichier supprimé, pas pour un fichier modifié.'],
  ],
  paths: () => [{ goal: 'Les versions', clic: ['Edge', 'favori ★ SharePoint', 'Commercial', 'Historique des versions'], raccourci: ['⊞ Windows + R', SP_URL('commercial', 'docs'), 'Historique des versions'] }, { goal: 'La corbeille', clic: ['Commercial', 'Corbeille'], raccourci: ['⊞ Windows + R', SP_URL('commercial', 'bin')] }],
  notes: () => ['Restaurer une version crée une NOUVELLE version : rien n’est perdu.', 'Même chose dans OneDrive pour les fichiers perso.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v, (t) => { t.sites = [{ id: 'commercial', name: 'Commercial', owners: [v.u.upn], members: [v.u2.upn], visitors: [], folders: [], locked: [], files: [{ name: 'Tarifs 2027.xlsx', versions: [{ v: '6.0', date: '22/12 08:14', by: v.u2.full }, { v: '5.0', date: '21/12 18:40', by: v.u.full }, { v: '4.0', date: '15/12 11:02', by: v.u.full }] }, { name: 'Contrat type.docx', deleted: true, delBy: v.u3.full, versions: [{ v: '2.0', date: '10/12', by: v.u.full }] }] }]; }), sites: ['sp'] }).el; },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'sp', 'Le site Commercial : « Historique des versions » sur les tarifs.')) return; if (e.type === 'sp-restore') { if (e.version === '5.0') { st.v = true; S.coach('Version d’hier soir restaurée ✓ Maintenant la corbeille.'); } else S.coach('Pas celle-là : la version d’HIER SOIR (21/12 18:40).'); } if (e.type === 'sp-recycle') st.r = true; },
  objectives: [spObj(() => 'commercial', () => 'Commercial', 'docs'),
    { text: (v) => `Restaure la version d’hier soir de « Tarifs 2027.xlsx » (celle de ${v.u.first}).`, solution: 'Tarifs 2027.xlsx › Historique des versions › version 5.0 (21/12 18:40) › Restaurer.', hints: ['Le bouton « Historique des versions ».'], done: (e) => e.type === 'sp-restore' && e.file === 'Tarifs 2027.xlsx' && e.version === '5.0' },
    { text: 'Récupère « Contrat type.docx » dans la corbeille du site.', solution: (v) => (v.route === 'clic' ? 'Menu Corbeille › Contrat type.docx › Restaurer.' : `⊞ Windows + R › ${SP_URL('commercial', 'bin')} › Restaurer.`), hints: ['Le menu « Corbeille » du site.'], done: (e) => e.type === 'sp-recycle' && e.file === 'Contrat type.docx' }],
  lesson: () => ['Historique des versions : revenir en arrière.', 'Corbeille du site : 93 jours.'],
  flemme: () => 'Historique des versions › restaurer celle d’avant l’erreur.',
});

// ========== 6. Boss : le projet Horizon ==========
const boss = mission({
  id: 'm365-z6-boss', island: 'm365', zone: 6, n: 6, minutes: 17, boss: true,
  title: 'Le projet Horizon',
  words: ['teams', 'sharepoint', 'invite'],
  variant: () => { const v = m3Variant(); v.pa = pick(PARTNERS); v.gmail = `contact@${v.pa[1]}`; return v; },
  ticket: (v) => tk(v, CAT, 'Lancement du projet Horizon', `Projet Horizon : 1) une équipe privée « Horizon », ${v.u.full} propriétaire, ${v.u2.first} et ${v.u3.first} membres. 2) Le partenaire ${v.pa[0]} (${v.gmail}) doit y être invité (l’accès invité n’est pas encore autorisé). 3) Dans le site de l’équipe, un dossier « Confidentiel » réservé aux propriétaires.`, 'Équipe, membres, invité, dossier protégé.', 'Le projet Horizon peut démarrer.'),
  intro: () => '👑 Trois outils : le CENTRE TEAMS (l’équipe, les membres, l’accès invité, l’invité), puis SHAREPOINT (le site créé avec l’équipe : un dossier « Confidentiel » dont on arrête l’héritage des droits pour le réserver aux propriétaires — l’invité ne doit pas le voir).',
  schema: (v, st) => flow([['💬', 'Équipe', st.t ? '✓' : ''], ['🎫', 'Invité', st.g ? '✓' : ''], ['🔒', 'Confidentiel', st.l ? '✓' : '']], [st.t, st.g, st.l].filter(Boolean).length - 1),
  kid: () => 'Un projet avec un partenaire réunit tout : une équipe, ses membres, un invité et un dossier réservé. Pour ce dossier, on arrête l’héritage des droits, puis on ne garde que les responsables. Sans cela, l’invité pourrait lire les documents confidentiels.',
  compare: () => [
    ['💬', 'L’équipe', 'Les membres et les propriétaires.'],
    ['👤', 'L’invité', 'Il a accès à l’équipe, donc à ses fichiers.'],
    ['🔒', 'Le dossier protégé', 'Droits différents du reste du site.'],
  ],
  paths: () => [pathOf('teams', 'teams', ['Gérer les équipes', '＋ Ajouter']), pathOf('teams', 'guest', ['Paramètres › Accès invité']), { goal: 'Le dossier', clic: ['Edge', 'favori ★ SharePoint', 'Horizon', '＋ Nouveau dossier', 'Gérer l’accès'], raccourci: ['⊞ Windows + R', SP_URL('horizon', 'docs'), '＋ Nouveau dossier', 'Gérer l’accès'] }],
  notes: () => ['Le site s’appelle comme l’équipe : entreprise.sharepoint.com/sites/horizon.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v), sites: ['teams', 'sp'] }).el; },
  react(e, v, st, S) {
    if (v.route === 'clic' && m3Coach(e, v, st, S, 'teams', 'Commence par l’équipe : Gérer les équipes › ＋ Ajouter.')) return;
    if (e.type === 't-member') { const t = st.T.teams?.find((x) => x.name.toLowerCase() === 'horizon'); st.t = !!t && [v.u2, v.u3].every((u) => t.members.includes(u.upn)); }
    if (e.type === 't-guest') { if (e.ok) st.g = true; else S.coach('L’accès invité n’est pas encore autorisé : Paramètres › Accès invité.'); }
    if (e.type === 'sp-folder' && e.folder === 'Confidentiel') S.coach('Dossier créé ✓ Maintenant « Gérer l’accès » sur ce dossier.');
    if (e.type === 'sp-lock' && e.folder === 'Confidentiel') st.l = true;
  },
  objectives: [...teamObjs(() => 'Horizon', (v) => v.u, (v) => [v.u2, v.u3]), ...guestObjs,
    { text: 'Dans le site Horizon : crée le dossier « Confidentiel » et réserve-le aux propriétaires.', solution: 'SharePoint › Horizon › Nouveau dossier « Confidentiel » › Gérer l’accès › Arrêter l’héritage.', hints: ['Le site existe depuis la création de l’équipe.', '« Gérer l’accès » sur la ligne du dossier.'], done: (e) => e.type === 'sp-lock' && e.site === 'horizon' && e.folder === 'Confidentiel' }],
  lesson: () => ['Équipe + membres.', 'Accès invité puis invité.', 'Dossier protégé : arrêter l’héritage.'],
  flemme: () => 'Équipe, invité, dossier réservé.',
});

export const M365_Z6 = [equipe, invite, droits, partage, version, boss];
