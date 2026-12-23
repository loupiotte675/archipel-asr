// Île Microsoft 365 · Zone 1 · Utilisateurs et licences : créer un compte, donner une licence, la licence par groupe,
// plus de licence disponible, changer de nom (alias), et le boss « trois arrivées lundi ».
import { mission } from '../engine.js';
import { h, flow, exObj, pick, m3Variant, m3Tenant, m3Desk, goObj, m3Coach, tk, W_TECH, pathOf, upnOf, SKUS } from './m365-common.js';

const CAT = 'Comptes';
const RULE = 'Règle de l’entreprise : nom d’utilisateur = prenom.nom, en minuscules, sans accent (ex. lea.morel@entreprise.fr).';
const addObj = (who, lic, text) => ({
  text: (v) => text || `Crée le compte de ${who(v).full} : emplacement France, licence ${SKUS[lic].replace('Microsoft 365 ', '')}, mot de passe à changer.`,
  solution: (v) => `Utilisateurs actifs › ＋ Ajouter un utilisateur › ${who(v).first} / ${who(v).last} / ${who(v).login} › Suivant › France + ${SKUS[lic]} › Suivant › Suivant › Terminer l’ajout.`,
  hints: ['« ＋ Ajouter un utilisateur » en haut de la liste.', (v) => `Nom d’utilisateur : ${who(v).login} (la règle prenom.nom).`, 'Étape 2 : l’emplacement (France) d’abord, puis la licence.'],
  done: (e, v) => e.type === 'm3-user-add' && e.upn === upnOf(who(v)) && e.loc === 'France' && e.lic.includes(lic) && e.mustChange,
});
const addCoach = (e, v, S, who) => {
  if (e.type === 'm3-user-add' && e.upn !== upnOf(who(v))) { S.coach(`Le compte ${e.upn} ne suit pas la règle : ${upnOf(who(v))}. Supprime-le et recommence.`); return true; }
  if (e.type === 'm3-wizard-err') { S.coach('Sans emplacement d’utilisation (France), Microsoft refuse d’attribuer une licence.'); return true; }
  if (e.type === 'm3-wizard' && e.step === 2) { S.coach('D’abord « Sélectionner l’emplacement » : France. Puis la licence.'); return true; }
  return false;
};

// ========== 1. Créer un compte ==========
const creer = mission({
  id: 'm365-z1-creer', island: 'm365', zone: 1, n: 1, minutes: 12,
  title: 'Le nouvel arrivant',
  words: ['upn', 'licence'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `Arrivée de ${v.n1.full}`, `${v.n1.full} arrive lundi au service ${v.u.service}. Crée son compte Microsoft 365 avec une licence Business Standard. ${RULE}`, 'Créer le compte : nom, adresse, emplacement, licence.', 'Le compte est prêt pour lundi.'),
  intro: () => '🧭 Créer un compte : Utilisateurs actifs › Ajouter un utilisateur. 1) Prénom, nom, NOM D’UTILISATEUR (l’adresse de connexion). 2) L’EMPLACEMENT D’UTILISATION (France) puis la licence. 3) Service, fonction. 4) Terminer : le mot de passe provisoire s’affiche, à transmettre par un canal sûr.',
  schema: () => flow([['✍️', 'Infos de base', ''], ['🌍', 'Emplacement', 'France'], ['🧾', 'Licence', ''], ['✅', 'Terminer', '']], -1),
  kid: () => 'Créer un utilisateur, c’est lui donner un nom, une adresse, un pays et une licence. Le pays est obligatoire : certains services ne sont pas autorisés partout. Sans lui, Microsoft refuse d’attribuer la licence.',
  compare: () => [
    ['👤', 'Ajouter un utilisateur', 'Utilisateurs › Utilisateurs actifs.'],
    ['🌍', 'L’emplacement', 'Le pays d’utilisation : obligatoire pour attribuer une licence.'],
    ['🧾', 'La licence', 'Elle ouvre la boîte aux lettres et les applications.'],
  ],
  paths: () => [pathOf('admin', 'users', ['Utilisateurs actifs', '＋ Ajouter un utilisateur'])],
  notes: () => ['Le mot de passe provisoire ne s’envoie jamais par mail à la personne elle-même (sa boîte n’existe pas encore !) : au manager, par un canal sûr.', 'Cocher « changer à la première connexion ».'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v), sites: ['admin'] }).el; },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'admin', 'Utilisateurs actifs › ＋ Ajouter un utilisateur.')) return; if (addCoach(e, v, S, (x) => x.n1)) return; if (e.type === 'm3-user-add' && e.upn === upnOf(v.n1)) S.coach(e.lic.includes('std') ? 'Compte créé ✓' : 'Créé, mais il faut la licence Business Standard : onglet « Licences et applications ».'); },
  objectives: [goObj('admin', 'users', 'Utilisateurs actifs'), addObj((v) => v.n1, 'std')],
  lesson: () => ['Ajouter un utilisateur : infos, emplacement, licence.', 'Nom d’utilisateur selon la règle.', 'Mot de passe provisoire : changé à la première connexion.'],
  flemme: () => 'Ajouter, France, licence.',
});

// ========== 2. Donner une licence ==========
const licence = mission({
  id: 'm365-z1-licence', island: 'm365', zone: 1, n: 2, minutes: 10,
  title: 'Pas d’Outlook !',
  words: ['licence'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Pas d’Outlook ni de Teams', `Je me connecte mais je n’ai ni Outlook ni Teams, et un message dit « Vous n’avez pas de licence ».`, 'Donner une licence Business Standard (et l’emplacement qui manque).', 'Outlook et Teams fonctionnent.', v.u),
  intro: () => '🧭 Un compte SANS LICENCE peut se connecter, mais n’a aucun service : pas de boîte mail, pas de Teams. Fiche › Licences et applications : on choisit l’EMPLACEMENT (sinon c’est refusé), on coche la licence, on enregistre. La boîte mail se crée en quelques minutes.',
  schema: (v, st) => flow([['👤', 'Le compte', ''], ['🌍', 'Emplacement', st.loc ? '✓' : ''], ['🧾', 'Licence', st.ok ? '✓' : '']], st.ok ? 2 : st.loc ? 1 : 0),
  kid: () => 'Un compte peut se connecter sans avoir de licence. Mais il n’a alors ni boîte aux lettres ni Office. Quand une personne dit « je n’ai pas Outlook », on ouvre sa fiche et on regarde l’onglet Licences.',
  compare: () => [
    ['🪪', 'Le compte sans licence', 'La connexion marche, mais aucun service n’est ouvert.'],
    ['🧾', 'La licence', 'Une case à cocher sur la fiche. La boîte se crée en quelques minutes.'],
  ],
  paths: () => [pathOf('admin', 'users', ['Utilisateurs actifs', 'la personne', 'Licences et applications'])],
  notes: () => ['La boîte aux lettres apparaît quelques minutes après la licence.', 'Erreur « emplacement requis » : choisir France d’abord.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v, (T) => { const u = T.find(v.u.upn); u.lic = []; u.loc = null; }), sites: ['admin'] }).el; },
  react(e, v, st, S) {
    if (m3Coach(e, v, st, S, 'admin', `Utilisateurs actifs › ${v.u.full} › Licences et applications.`)) return;
    if (e.type === 'm3-user' && e.upn === v.u.upn) S.coach('Regarde la colonne Licences : « Sans licence ». Onglet « Licences et applications ».');
    if (e.type === 'm3-lic-err') S.coach('Refusé : l’emplacement d’utilisation est vide. Choisis France.');
    if (e.type === 'm3-lic' && e.upn === v.u.upn) { st.loc = !!e.loc; if (e.lic.includes('std')) { st.ok = true; S.coach('Licence attribuée ✓ La boîte se crée dans quelques minutes.'); } }
  },
  objectives: [goObj('admin', 'users', 'Utilisateurs actifs'), { text: (v) => `Ouvre les licences de ${v.u.full}.`, solution: (v) => `${v.u.full} › onglet « Licences et applications ».`, hints: ['Touche son nom, puis l’onglet.'], done: (e, v) => e.type === 'm3-tab' && e.upn === v.u.upn && e.tab === 'licences' }, { text: 'Donne-lui l’emplacement France et la licence Business Standard.', solution: 'Emplacement : France › cocher Microsoft 365 Business Standard › Enregistrer les modifications.', hints: ['L’emplacement d’abord.'], done: (e, v) => e.type === 'm3-lic' && e.upn === v.u.upn && e.loc === 'France' && e.lic.includes('std') }],
  lesson: () => ['Sans licence : pas de service.', 'Emplacement d’abord, licence ensuite.'],
  flemme: () => 'France, puis la licence.',
});

// ========== 3. La licence par groupe ==========
const groupe = mission({
  id: 'm365-z1-groupe', island: 'm365', zone: 1, n: 3, minutes: 11,
  title: 'La licence par groupe',
  words: ['groupelicence', 'licence'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `Premium pour ${v.u2.full}`, `${v.u2.full} devient responsable : il/elle a besoin de Business Premium. Chez nous, Premium se donne UNIQUEMENT par le groupe « Licence Premium ». Ajoute-le/la au groupe, puis vérifie sa licence.`, 'Ajouter au groupe de licences, vérifier.', 'La licence arrive par le groupe.'),
  intro: () => '🧭 La LICENCE PAR GROUPE : on attache une licence à un groupe ; chaque membre la reçoit automatiquement, et la perd en quittant le groupe. Plus besoin de cocher compte par compte, et on voit d’un coup d’œil qui a quoi.',
  schema: (v, st) => flow([['👥', 'Groupe « Licence Premium »', st.add ? '✓' : ''], ['🧾', 'Licence Premium', st.chk ? 'vérifiée' : '']], st.chk ? 1 : st.add ? 0 : -1),
  kid: () => 'On peut attribuer une licence à un groupe au lieu de le faire personne par personne. Un nouveau membre la reçoit automatiquement, et la perd s’il quitte le groupe. Si le stock est épuisé, l’attribution échoue et s’affiche en erreur.',
  compare: () => [
    ['👥', 'Le groupe', 'Chaque membre reçoit la licence attribuée au groupe.'],
    ['🧾', 'La licence', 'Sur la fiche, elle s’affiche comme « héritée » du groupe : on ne la retire pas à la main.'],
  ],
  paths: () => [pathOf('admin', 'groups', ['Équipes et groupes', 'Licence Premium', 'Ajouter des membres'])],
  notes: () => ['Une licence venue d’un groupe ne se décoche pas sur la fiche : on retire la personne du groupe.', 'Les groupes imbriqués ne comptent pas.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v), sites: ['admin'] }).el; },
  react(e, v, st, S) {
    if (m3Coach(e, v, st, S, 'admin', 'Équipes et groupes › Licence Premium.')) return;
    if (e.type === 'm3-lic' && e.upn === v.u2.upn) S.coach('Chez nous, Premium passe par le groupe, pas en cochant sur la fiche.');
    if (e.type === 'm3-group-add' && e.group === 'Licence Premium' && e.upn === v.u2.upn) { st.add = true; S.coach(`Ajouté ✓ Vérifie : fiche de ${v.u2.full} › Licences et applications.`); }
    if (e.type === 'm3-tab' && e.upn === v.u2.upn && e.tab === 'licences' && st.add) st.chk = true;
  },
  objectives: [goObj('admin', 'groups', 'Équipes et groupes'), { text: (v) => `Ajoute ${v.u2.full} au groupe « Licence Premium ».`, solution: (v) => `Licence Premium › choisir ${v.u2.full} › Ajouter des membres.`, hints: ['Touche le groupe, puis la liste « Ajouter un membre ».'], done: (e, v) => e.type === 'm3-group-add' && e.group === 'Licence Premium' && e.upn === v.u2.upn }, { text: 'Vérifie sur sa fiche que la licence vient du groupe.', solution: (v) => `Utilisateurs actifs › ${v.u2.full} › Licences et applications : « attribuée par le groupe ».`, hints: ['Utilisateurs actifs, sa fiche, l’onglet Licences.'], done: (e, v, st) => st.add && e.type === 'm3-tab' && e.upn === v.u2.upn && e.tab === 'licences' }],
  lesson: () => ['Licence par groupe : membre = licence.', 'On gère le groupe, pas la fiche.'],
  flemme: () => 'Ajouter au groupe.',
});

// ========== 4. Plus de licence ! ==========
const plus = mission({
  id: 'm365-z1-plus', island: 'm365', zone: 1, n: 4, minutes: 13,
  title: 'Plus de licence !',
  words: ['licence', 'groupelicence'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `Premium impossible pour ${v.u3.full}`, `J’ai ajouté ${v.u3.full} au groupe « Licence Premium », mais il n’y a plus de licence disponible. On ne veut pas en acheter : un ancien salarié en garde sûrement une. Trouve-la, libère-la, et donne Premium à ${v.u3.first}.`, 'Trouver la licence gaspillée, la libérer, l’attribuer.', `${v.u3.first} a Premium, sans rien acheter.`),
  intro: () => '🧭 Plus de licence disponible ? Avant d’en acheter, on cherche les licences GASPILLÉES : un ancien salarié dont le compte est bloqué mais qui garde sa licence. Facturation › Licences › le produit : la liste dit qui l’a, et si le compte est bloqué.',
  schema: (v, st) => flow([['🔎', 'Qui l’a ?', ''], ['♻️', 'Libérer', st.free ? '✓' : ''], ['🧾', `${v.u3.first}`, st.ok ? '✓' : '']], st.ok ? 2 : st.free ? 1 : 0),
  kid: () => 'Quand il n’y a plus de licence libre, on cherche d’abord celles qui sont gaspillées. Un compte bloqué ou parti depuis des mois en garde souvent une. Attention : si on retire la licence, la boîte est supprimée après 30 jours. On la convertit avant si on veut la garder.',
  compare: () => [
    ['🔒', 'Licence d’un compte bloqué', 'Payée tous les mois pour rien.'],
    ['♻️', 'Libérer', 'On décoche la licence : elle redevient disponible tout de suite.'],
  ],
  paths: () => [pathOf('admin', 'licenses', ['Facturation › Licences', 'Business Premium'])],
  notes: () => ['Un compte bloqué garde sa licence : on paie pour rien.', 'Une licence libérée sert tout de suite.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const old = pick(v.news.slice(1));
    const T = m3Tenant(v, (t) => {
      const prem = t.skus.find((k) => k.id === 'prem'); prem.total = 3;
      t.addUser({ first: old.first, last: old.last, login: old.login, service: v.u2.service, lic: ['prem'], blocked: true, sessions: 0 });
      t.find(v.u2.upn).lic.push('prem');
      t.groups.find((g) => g.name === 'Licence Premium').members.push(v.u3.upn);
    });
    S.st.old = old.login;
    return m3Desk({ S, v, T, sites: ['admin'] }).el;
  },
  react(e, v, st, S) {
    if (m3Coach(e, v, st, S, 'admin', 'Facturation › Licences › Business Premium : qui l’a ?')) return;
    if (e.type === 'm3-sku' && e.sku === 'prem') S.coach('Un compte « Connexion bloquée » garde une licence : touche-le.');
    if (e.type === 'm3-lic' && e.upn.startsWith(st.old + '@') && !e.lic.includes('prem')) { st.free = true; S.coach(`Licence libérée ✓ Le groupe la redonne tout de suite à ${v.u3.first} : vérifie sa fiche.`); }
    if (e.type === 'm3-lic' && e.upn !== v.u3.upn && !e.upn.startsWith(st.old + '@') && !e.lic.includes('prem')) S.coach('Attention : ce compte est actif, il a besoin de sa licence !');
    if (e.type === 'm3-delete' && e.upn.startsWith(st.old + '@')) { st.free = true; S.coach('Compte supprimé : la licence est libérée (et le compte restaurable 30 jours).'); }
  },
  objectives: [
    goObj('admin', 'licenses', 'Facturation › Licences'),
    { text: 'Trouve l’ancien salarié qui garde une licence Premium, et libère-la.', solution: 'Business Premium › la ligne « Connexion bloquée » › Licences et applications › décocher Premium › Enregistrer.', hints: ['Facturation › Licences › Business Premium.', 'La colonne « État du compte ».'], done: (e, v, st) => (e.type === 'm3-lic' && e.upn.startsWith(st.old + '@') && !e.lic.includes('prem')) || (e.type === 'm3-delete' && e.upn.startsWith(st.old + '@')) },
    { text: (v) => `Vérifie sur la fiche de ${v.u3.full} que Premium arrive maintenant par le groupe.`, solution: (v) => `Utilisateurs actifs › ${v.u3.full} › Licences et applications : « attribuée par le groupe Licence Premium ».`, hints: ['Dès qu’une licence se libère, le groupe la redonne à ses membres.', 'Sa fiche, onglet Licences et applications.'], done: (e, v, st) => e.type === 'm3-tab' && e.tab === 'licences' && e.upn === v.u3.upn && st.T.find(v.u3.upn)?.licVia.prem === 'Licence Premium' },
  ],
  lesson: () => ['Plus de licence : chercher les comptes bloqués.', 'Libérer avant d’acheter.'],
  flemme: () => 'Libérer, puis réattribuer.',
});

// ========== 5. Changer de nom ==========
const nom = mission({
  id: 'm365-z1-nom', island: 'm365', zone: 1, n: 5, minutes: 11,
  title: 'Nouveau nom, nouvelle adresse',
  words: ['alias', 'upn'],
  variant: () => { const v = m3Variant(); v.newLast = pick(['Lefort', 'Rousseau', 'Chevalier', 'Masson', 'Perrin'].filter((x) => x !== v.u3.last)); return v; },
  ticket: (v) => tk(v, CAT, 'Changement de nom', `Je me suis marié·e ! Je m’appelle maintenant ${v.u3.first} ${v.newLast}. Pouvez-vous changer mon nom et mon adresse mail ? Mes clients ont encore l’ancienne adresse…`, 'Changer le nom, la nouvelle adresse, garder l’ancienne en alias.', 'Nouveau nom, nouvelle adresse, et les mails à l’ancienne adresse arrivent toujours.', v.u3),
  intro: () => '🧭 Un changement de nom : 1) Modifier le nom et le nom d’affichage. 2) Gérer le nom d’utilisateur : la NOUVELLE adresse devient principale. L’ancienne reste en ALIAS : les mails envoyés à l’ancienne adresse arrivent toujours dans la même boîte.',
  schema: (v, st) => flow([['✍️', 'Nom', st.name ? '✓' : ''], ['📧', 'Nouvelle adresse', st.upn ? '✓' : ''], ['↩️', 'Ancienne en alias', st.upn ? '✓' : '']], st.upn ? 2 : st.name ? 0 : -1),
  kid: () => 'Quand une personne change de nom, on change son nom affiché et son adresse principale. On garde l’ancienne adresse comme alias : les mails envoyés à l’ancien nom arrivent toujours. Sans alias, ses contacts reçoivent une erreur.',
  compare: () => [
    ['✉️', 'Nouvelle adresse principale', 'Celle qui s’affiche comme expéditeur.'],
    ['🏷️', 'L’alias', 'Une adresse en plus, qui arrive dans la même boîte.'],
  ],
  paths: () => [pathOf('admin', 'users', ['Utilisateurs actifs', 'la personne', 'Compte'])],
  notes: () => ['La personne se connecte ensuite avec la nouvelle adresse.', 'Ne jamais supprimer l’ancienne adresse : les clients l’utilisent encore.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v), sites: ['admin'] }).el; },
  react(e, v, st, S) {
    if (m3Coach(e, v, st, S, 'admin', `Utilisateurs actifs › ${v.u3.full}.`)) return;
    const nl = `${v.u3.login.split('.')[0]}.${v.newLast.toLowerCase()}`;
    if (e.type === 'm3-rename') { if (e.last === v.newLast && e.display === `${v.u3.first} ${v.newLast}`) { st.name = true; S.coach('Nom changé ✓ Maintenant l’adresse : « Gérer » à côté du nom d’utilisateur.'); } else S.coach(`Nom : ${v.newLast}, nom d’affichage : ${v.u3.first} ${v.newLast}.`); }
    if (e.type === 'm3-upn' && e.old === v.u3.upn) { if (e.upn === `${nl}@entreprise.fr`) { st.upn = true; S.coach(`Nouvelle adresse ✓ L’ancienne (${v.u3.upn}) reste en alias.`); } else S.coach(`La règle : prenom.nom → ${nl}.`); }
  },
  objectives: [goObj('admin', 'users', 'Utilisateurs actifs'), { text: (v) => `Change son nom en ${v.newLast} (nom et nom d’affichage).`, solution: (v) => `${v.u3.full} › Nom d’affichage › Modifier › Nom : ${v.newLast}, Nom d’affichage : ${v.u3.first} ${v.newLast} › Enregistrer.`, hints: ['Onglet Compte, « Modifier » à côté du nom d’affichage.'], done: (e, v) => e.type === 'm3-rename' && e.last === v.newLast && e.display === `${v.u3.first} ${v.newLast}` }, { text: 'Donne-lui sa nouvelle adresse principale (la règle prenom.nom).', solution: (v) => `Nom d’utilisateur et e-mail › Gérer › Nom d’utilisateur principal : ${v.u3.login.split('.')[0]}.${v.newLast.toLowerCase()} › Enregistrer.`, hints: ['« Gérer » à côté du nom d’utilisateur.', 'L’ancienne adresse devient un alias toute seule.'], done: (e, v) => e.type === 'm3-upn' && e.old === v.u3.upn && e.upn === `${v.u3.login.split('.')[0]}.${v.newLast.toLowerCase()}@entreprise.fr` }],
  lesson: () => ['Changer le nom ET l’adresse.', 'L’ancienne adresse reste en alias.'],
  flemme: () => 'Nouveau nom, ancienne adresse en alias.',
});

// ========== 6. Boss : trois arrivées lundi ==========
const boss = mission({
  id: 'm365-z1-boss', island: 'm365', zone: 1, n: 6, minutes: 17, boss: true,
  title: 'Trois arrivées lundi',
  words: ['licence', 'groupelicence', 'upn'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Trois arrivées lundi', `Lundi arrivent : ${v.n1.full} et ${v.n2.full} (Business Standard), et ${v.n3.full}, nouvelle/nouveau responsable (Business Premium, par le groupe « Licence Premium »). Il ne reste plus de Premium : un compte bloqué en garde une. ${RULE}`, 'Trois comptes, une licence Premium à libérer, le groupe.', 'Les trois comptes sont prêts.'),
  intro: () => '👑 Trois comptes à préparer. Pour Premium : on crée le compte SANS licence (elle viendra du groupe), on libère la licence gaspillée, puis on ajoute au groupe. Et toujours : emplacement France, mot de passe à changer.',
  schema: (v, st) => flow([['👤', v.n1.first, st.a ? '✓' : ''], ['👤', v.n2.first, st.b ? '✓' : ''], ['♻️', 'Licence libérée', st.free ? '✓' : ''], ['👑', v.n3.first, st.c ? '✓' : '']], [st.a, st.b, st.free, st.c].filter(Boolean).length - 1),
  kid: () => 'Trois arrivées en même temps demandent de vérifier le stock de licences avant de commencer. Deux comptes prennent une licence Standard. Le troisième a besoin de Premium, qui se donne par un groupe : il faut d’abord en libérer une.',
  compare: () => [
    ['🎒', 'Deux comptes Standard', 'Deux inscriptions simples.'],
    ['🧾', 'Premium par le groupe', 'On libère la licence d’un compte bloqué, puis on ajoute la personne au groupe.'],
  ],
  paths: () => [pathOf('admin', 'users', ['Utilisateurs actifs', '＋ Ajouter un utilisateur'])],
  notes: () => ['Ordre conseillé : les deux Standard, libérer la Premium, créer le troisième sans licence, l’ajouter au groupe.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const old = v.n4;
    const T = m3Tenant(v, (t) => { t.skus.find((k) => k.id === 'prem').total = 2; t.addUser({ first: old.first, last: old.last, login: old.login, service: v.u3.service, lic: ['prem'], blocked: true, sessions: 0 }); });
    S.st.old = old.login;
    return m3Desk({ S, v, T, sites: ['admin'] }).el;
  },
  react(e, v, st, S) {
    if (m3Coach(e, v, st, S, 'admin', 'Utilisateurs actifs › ＋ Ajouter un utilisateur.')) return;
    if (e.type === 'm3-wizard-err') { S.coach('L’emplacement France d’abord.'); return; }
    if (e.type === 'm3-user-add') { if (e.upn === upnOf(v.n1)) st.a = true; else if (e.upn === upnOf(v.n2)) st.b = true; else if (e.upn !== upnOf(v.n3)) S.coach(`${e.upn} ne suit pas la règle prenom.nom.`); if (e.upn === upnOf(v.n3) && e.lic.includes('prem')) S.coach('Premium se donne par le groupe chez nous : retire la licence cochée, puis ajoute au groupe.'); }
    if ((e.type === 'm3-lic' && e.upn.startsWith(st.old + '@') && !e.lic.includes('prem')) || (e.type === 'm3-delete' && e.upn.startsWith(st.old + '@'))) { st.free = true; S.coach('Licence Premium libérée ✓'); }
    if (e.type === 'm3-group-add' && e.group === 'Licence Premium' && e.upn === upnOf(v.n3)) { if (st.T.find(e.upn)?.lic.includes('prem')) { st.c = true; S.coach(`${v.n3.first} a Premium par le groupe ✓`); } else S.coach(st.free ? 'Vérifie l’emplacement France sur sa fiche, puis retire et rajoute au groupe.' : 'Ajouté, mais aucune licence Premium libre : libère d’abord celle du compte bloqué, puis retire et rajoute.'); }
  },
  objectives: [
    addObj((v) => v.n1, 'std'),
    addObj((v) => v.n2, 'std'),
    { text: 'Libère la licence Premium gaspillée (compte bloqué).', solution: 'Facturation › Licences › Business Premium › compte « Connexion bloquée » › décocher › Enregistrer.', hints: ['Facturation › Licences.'], done: (e, v, st) => (e.type === 'm3-lic' && e.upn.startsWith(st.old + '@') && !e.lic.includes('prem')) || (e.type === 'm3-delete' && e.upn.startsWith(st.old + '@')) },
    { text: (v) => `Crée ${v.n3.full} (France, sans licence cochée), puis ajoute-le/la au groupe « Licence Premium ».`, solution: (v) => `Ajouter un utilisateur › ${v.n3.login} › France + « sans licence » › Terminer › Équipes et groupes › Licence Premium › Ajouter des membres.`, hints: ['À l’étape 2 : France, puis « Créer un utilisateur sans licence ».', 'Puis le groupe.'], done: (e, v, st) => e.type.startsWith('m3-') && st.T.find(upnOf(v.n3))?.licVia.prem === 'Licence Premium' },
  ],
  lesson: () => ['Emplacement, licence, mot de passe à changer.', 'Premium par le groupe.', 'Libérer avant d’acheter.'],
  flemme: () => 'Trois comptes, une licence libérée.',
});

export const M365_Z1 = [creer, licence, groupe, plus, nom, boss];
