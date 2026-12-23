// Île Microsoft 365 · Zone 0 · Les bases : le tenant, les licences, qui fait quoi, les rôles d'administration,
// le centre d'administration, et le boss « premier jour dans le nuage ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { h, flow, exObj, rint, m3Variant, m3Tenant, m3Desk, goObj, siteObj2, m3Coach, tk, W_TECH, pathOf } from './m365-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => exercises(S, list).el;
const CAT = 'Les bases';

// ========== 1. Le tenant ==========
const tenantM = mission({
  id: 'm365-z0-tenant', island: 'm365', zone: 0, n: 1, minutes: 9,
  title: 'L’immeuble dans le nuage',
  words: ['tenant', 'entra'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Découvrir le tenant', 'Bienvenue dans l’équipe ! Ouvre le centre d’administration Microsoft 365 de l’entreprise, et trouve son domaine initial (celui en .onmicrosoft.com).', 'Ouvrir le centre d’administration, lire les domaines.', 'Tu sais ce qu’est un tenant.'),
  intro: () => '🧭 Un TENANT, c’est l’espace d’une entreprise chez Microsoft 365. Il contient tous les comptes, les licences et les services (mail, Teams, fichiers). Il a un domaine initial en .onmicrosoft.com, créé à l’ouverture, et le vrai domaine de l’entreprise (entreprise.fr). Les comptes sont rangés dans Entra.',
  schema: () => flow([['🏢', 'Tenant', 'entreprise'], ['👤', 'Comptes', 'Entra'], ['📧', 'Services', 'Exchange, Teams…']], 0),
  kid: () => 'Un tenant est l’espace Microsoft 365 réservé à une entreprise. Il contient ses comptes, ses licences et ses réglages, séparés de ceux des autres entreprises. On l’administre depuis le site admin.microsoft.com. Les comptes sont gérés par Entra ID, l’annuaire en ligne de Microsoft.',
  compare: () => [
    ['🏢', 'Le tenant', 'Créé à la première souscription, avec un nom en .onmicrosoft.com.'],
    ['🪪', 'Entra ID', 'L’annuaire des comptes. Il vérifie chaque connexion.'],
    ['🧩', 'Les services', 'Exchange, Teams, SharePoint… Ils utilisent tous les mêmes comptes.'],
  ],
  paths: () => [pathOf('admin', 'domains', ['Paramètres › Domaines'])],
  notes: () => ['Le domaine .onmicrosoft.com ne sert pas à envoyer des mails (limité à 100 destinataires externes par jour).', 'Raccourci vers tous les centres : admin.cloud.microsoft.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { const T = m3Tenant(v); return wrap(m3Desk({ S, v, T, sites: ['admin'] }).el, ex(S, [{ id: 'ask', kind: 'ask', title: '🏢 Le tenant', questions: [{ q: 'Le domaine initial du tenant :', a: [T.onms], ph: '….onmicrosoft.com', why: 'Paramètres › Domaines : « Domaine initial ».' }, { q: 'Le domaine par défaut (celui des adresses) :', a: [T.domain], ph: 'domaine', why: 'Paramètres › Domaines : « Par défaut ».' }] }])); },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'admin', 'Le menu de gauche : « Paramètres › Domaines ».')) return; },
  objectives: [goObj('admin', 'domains', 'Paramètres › Domaines'), exObj('ask', 'Note les deux domaines.', 'entreprise.onmicrosoft.com ; entreprise.fr')],
  lesson: () => ['Tenant = l’espace de l’entreprise.', 'Domaine initial .onmicrosoft.com, domaine par défaut entreprise.fr.', 'Les comptes sont dans Entra.'],
  flemme: () => 'Tenant = l’espace Microsoft 365 de l’entreprise.',
});

// ========== 2. Les licences ==========
const licences = mission({
  id: 'm365-z0-licences', island: 'm365', zone: 0, n: 2, minutes: 10,
  title: 'Les abonnements',
  words: ['licence'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Combien de licences ?', 'Avant de créer des comptes, il faut savoir ce qu’il reste. Va dans Facturation › Licences et note combien de licences Business Premium sont encore disponibles.', 'Comprendre les offres, lire les licences disponibles.', 'Tu sais lire les licences.'),
  intro: () => '🧭 Chaque utilisateur a besoin d’une LICENCE. Business Basic : mail et Office sur le web. Business Standard : + Office installé sur le PC (Word, Excel, Outlook). Business Premium : + la sécurité et la gestion des PC (Intune, accès conditionnel). On paie par licence et par mois.',
  schema: () => flow([['🌐', 'Basic', 'web'], ['💻', 'Standard', '+ Office PC'], ['🛡️', 'Premium', '+ sécurité']], 1),
  kid: () => 'Une licence est un abonnement donné à une personne. Elle ouvre des services : mail, Office installé, outils de sécurité. Sans licence, un compte existe mais n’a ni boîte aux lettres ni Office. C’est la première chose à vérifier quand un nouvel arrivant n’a pas Outlook.',
  compare: () => [
    ['1️⃣', 'Business Basic', 'Mail, Teams, Office dans le navigateur et sur mobile.'],
    ['2️⃣', 'Business Standard', 'Basic + Office installé sur le PC.'],
    ['3️⃣', 'Business Premium', 'Standard + sécurité et gestion des PC (Intune, accès conditionnel).'],
  ],
  paths: () => [pathOf('admin', 'licenses', ['Facturation › Licences'])],
  notes: () => ['300 utilisateurs maximum pour les offres Business.', 'Une licence libérée (compte supprimé) se réutilise tout de suite.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.skus.find((k) => k.id === 'prem').total = rint(3, 6); });
    return wrap(m3Desk({ S, v, T, sites: ['admin'] }).el, ex(S, [
      { id: 'sort', kind: 'sort', title: '🧾 Quelle offre ?', cats: [{ id: 'a', label: '🌐 Basic' }, { id: 'b', label: '💻 Standard' }, { id: 'c', label: '🛡️ Premium' }], items: [
        { t: 'L’accueil lit ses mails sur le web, rien d’autre', cat: 'a', why: 'Basic : mail et Office en ligne.' }, { t: 'Un saisonnier qui n’utilise que Teams sur le web', cat: 'a', why: 'Basic suffit.' },
        { t: 'La comptable a besoin d’Excel installé sur son PC', cat: 'b', why: 'Office sur le PC : Standard.' }, { t: 'Le commercial utilise Outlook et Word sur son portable', cat: 'b', why: 'Standard.' },
        { t: 'On veut gérer les PC avec Intune', cat: 'c', why: 'Intune est dans Premium.' }, { t: 'On veut bloquer les connexions depuis l’étranger', cat: 'c', why: 'L’accès conditionnel est dans Premium.' }] },
      { id: 'ask', kind: 'ask', title: '🔢 Ce qu’il reste', questions: [{ q: 'Licences Business Premium disponibles :', a: [String(T.free('prem'))], ph: 'un nombre', why: 'Facturation › Licences : colonne « Disponibles ».' }] }]));
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'admin', 'Menu de gauche : « Facturation › Licences ».')) return; },
  objectives: [exObj('sort', 'Range chaque besoin dans la bonne offre.', 'Web seul : Basic. Office sur le PC : Standard. Intune, accès conditionnel : Premium.'), goObj('admin', 'licenses', 'Facturation › Licences'), exObj('ask', 'Note les licences Premium disponibles.', 'Colonne « Disponibles ».')],
  lesson: () => ['Basic : web. Standard : + Office PC. Premium : + sécurité.', 'Facturation › Licences : attribuées et disponibles.'],
  flemme: () => 'Basic, Standard, Premium.',
});

// ========== 3. Qui fait quoi ==========
const services = mission({
  id: 'm365-z0-services', island: 'm365', zone: 0, n: 3, minutes: 9,
  title: 'Qui fait quoi ?',
  words: ['tenant', 'onedrive'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Les services', 'Microsoft 365, c’est plusieurs services qui partagent les mêmes comptes. Range les demandes du jour, puis regarde la santé des services.', 'Relier chaque besoin à son service.', 'Tu sais quel service fait quoi.'),
  intro: () => '🧭 EXCHANGE : le courrier et les agendas. TEAMS : discuter et faire des réunions. SHAREPOINT : les fichiers de l’équipe. ONEDRIVE : les fichiers perso. ENTRA : les comptes et la connexion. INTUNE : gérer les PC et téléphones. DEFENDER : la sécurité (spam, virus).',
  schema: () => flow([['📧', 'Exchange', 'mail'], ['💬', 'Teams', 'réunions'], ['📁', 'SharePoint', 'fichiers'], ['💂', 'Entra', 'comptes']], -1),
  kid: () => 'Microsoft 365 regroupe plusieurs services, chacun avec son rôle et souvent son propre centre d’administration. Un problème de mail se règle dans Exchange, un problème de connexion dans Entra. Savoir lequel ouvrir fait gagner du temps.',
  compare: () => [
    ['✉️', 'Exchange', 'Les boîtes aux lettres et les agendas.'],
    ['🗄️', 'SharePoint', 'Les fichiers partagés d’une équipe.'],
    ['☁️', 'OneDrive', 'Les fichiers d’une seule personne.'],
    ['🪪', 'Entra · Intune · Defender', 'Les comptes · les PC et téléphones · la protection contre les virus et le phishing.'],
  ],
  paths: () => [pathOf('admin', 'health', ['Santé du service'])],
  notes: () => ['Chaque service a son centre d’administration.', 'Un incident Microsoft ? « Santé du service » avant de chercher la panne chez nous.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { Object.assign(t.health[1], { status: 'bad', detail: 'Certains utilisateurs ne peuvent pas rejoindre les réunions.', more: 'Microsoft corrige ; pas d’action de notre côté.' }); });
    return wrap(m3Desk({ S, v, T, sites: ['admin'] }).el, ex(S, [
      { id: 'sort', kind: 'sort', title: '🧩 Quel service ?', cats: [{ id: 'a', label: '📧 Exchange' }, { id: 'b', label: '💬 Teams' }, { id: 'c', label: '📁 SharePoint / OneDrive' }, { id: 'd', label: '💂 Entra' }], items: [
        { t: 'Créer une boîte partagée contact@', cat: 'a', why: 'Les boîtes aux lettres : Exchange.' }, { t: 'Un mail arrivé dans les spams du client', cat: 'a', why: 'Le suivi des messages : Exchange.' },
        { t: 'Une réunion vidéo avec un client', cat: 'b', why: 'Teams.' }, { t: 'Le dossier commun du service Compta', cat: 'c', why: 'Fichiers d’équipe : SharePoint.' },
        { t: 'Retrouver un fichier perso effacé', cat: 'c', why: 'Fichiers perso : OneDrive.' }, { t: 'Un compte bloqué après trop d’essais', cat: 'd', why: 'La connexion : Entra.' }] },
      { id: 'ask', kind: 'ask', title: '❤️ La santé', questions: [{ q: 'Le service en panne aujourd’hui :', a: ['Microsoft Teams', 'Teams'], ph: 'service', why: 'Santé du service : la ligne « Service dégradé ».' }] }]));
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'admin', 'Menu de gauche : « Santé du service ».')) return; },
  objectives: [exObj('sort', 'Range chaque demande dans le bon service.', 'Boîtes et spam : Exchange ; réunion : Teams ; fichiers : SharePoint/OneDrive ; compte bloqué : Entra.'), goObj('admin', 'health', 'Santé du service'), exObj('ask', 'Note le service en panne.', 'Microsoft Teams.')],
  lesson: () => ['Exchange, Teams, SharePoint, OneDrive, Entra, Intune, Defender.', 'Santé du service : la panne vient peut-être de Microsoft.'],
  flemme: () => 'Un service, un rôle.',
});

// ========== 4. Les rôles d'administration ==========
const roles = mission({
  id: 'm365-z0-roles', island: 'm365', zone: 0, n: 4, minutes: 10,
  title: 'Les clés de l’immeuble',
  words: ['roleadmin'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Qui est administrateur ?', 'Audit de sécurité : combien de comptes ont le rôle « Administrateur général » ? Et pour chaque tâche du stagiaire, quel est le plus petit rôle qui suffit ?', 'Lire les rôles, choisir le plus petit rôle utile.', 'Le moins d’administrateurs généraux possible.'),
  intro: () => '🧭 Un RÔLE donne le droit de gérer une partie du tenant. L’Administrateur général peut TOUT faire : on le réserve à 2 à 4 comptes (dont un compte de secours). Pour le quotidien, on donne le PLUS PETIT rôle utile : support technique (mots de passe), utilisateurs, Exchange…',
  schema: () => flow([['🗝️', 'Admin général', '2 à 4 comptes'], ['🔑', 'Rôles ciblés', 'au quotidien'], ['👤', 'Utilisateur', 'aucun']], 1),
  kid: () => 'Un rôle donne le droit d’administrer une partie de Microsoft 365. L’administrateur général peut tout faire : on le réserve à très peu de comptes. Pour le quotidien, on donne un rôle limité. Ainsi, un compte volé fait moins de dégâts.',
  compare: () => [
    ['👑', 'Administrateur général', 'Tous les droits. Microsoft conseille d’en avoir moins de cinq.'],
    ['🔑', 'Rôle ciblé', 'Exemple : « Administrateur du support technique » réinitialise des mots de passe, et rien de plus.'],
  ],
  paths: () => [pathOf('admin', 'roles', ['Rôles'])],
  notes: () => ['Compte de secours : un compte admin en .onmicrosoft.com, avec un mot de passe très long gardé hors ligne, au cas où.', 'Moins il y a d’admins généraux, moins il y a de risques.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { if (Math.random() < 0.5) t.find(v.u2.upn).roles.push('Administrateur général'); });
    const n = T.users.filter((u) => u.roles.includes('Administrateur général')).length;
    return wrap(m3Desk({ S, v, T, sites: ['admin'] }).el, ex(S, [
      { id: 'ask', kind: 'ask', title: '🗝️ Les administrateurs généraux', questions: [{ q: 'Combien de comptes ont le rôle Administrateur général ?', a: [String(n)], ph: 'un nombre', why: 'Rôles › Administrateur général : la liste « Attribué à ».' }] },
      { id: 'choose', kind: 'choose', title: '🔑 Le plus petit rôle', questions: [
        { q: 'Le stagiaire doit réinitialiser les mots de passe des collègues.', options: [{ t: 'Administrateur du support technique', ok: true, f: 'Oui : mots de passe des non-admins, rien de plus.' }, { t: 'Administrateur général', f: 'Non : beaucoup trop puissant.' }] },
        { q: 'Il doit créer des boîtes partagées.', options: [{ t: 'Administrateur Exchange', ok: true, f: 'Oui : les boîtes aux lettres.' }, { t: 'Administrateur d’utilisateurs', f: 'Non : il gère les comptes, pas les boîtes.' }] },
        { q: 'Il doit seulement regarder les réglages pour un audit.', options: [{ t: 'Lecteur général', ok: true, f: 'Oui : tout voir, rien modifier.' }, { t: 'Administrateur de facturation', f: 'Non : ça permet d’acheter.' }] }] }]));
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'admin', 'Menu de gauche : « Rôles ».')) return; if (e.type === 'm3-role') S.coach('On ne donne pas de rôle aujourd’hui : on regarde seulement.'); },
  objectives: [goObj('admin', 'roles', 'Rôles'), exObj('ask', 'Compte les administrateurs généraux.', 'Touche « Administrateur général ».'), exObj('choose', 'Choisis le plus petit rôle pour chaque tâche.', 'Support technique ; Exchange ; Lecteur général.')],
  lesson: () => ['Admin général : 2 à 4 comptes.', 'Au quotidien : le plus petit rôle utile.'],
  flemme: () => 'Administrateur général : le moins possible. Sinon, un rôle ciblé.',
});

// ========== 5. Le centre d'administration ==========
const centre = mission({
  id: 'm365-z0-centre', island: 'm365', zone: 0, n: 5, minutes: 10,
  title: 'La fiche d’un utilisateur',
  words: ['upn', 'licence'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `Infos sur ${v.u2.full}`, `Avant d’appeler ${v.u2.full}, regarde sa fiche dans le centre d’administration : son nom d’utilisateur, sa licence et ses groupes.`, 'Trouver un utilisateur et lire sa fiche.', 'Tu sais lire la fiche d’un compte.'),
  intro: () => '🧭 Utilisateurs › Utilisateurs actifs : la liste des comptes. Touche un nom pour ouvrir sa FICHE : onglet Compte (nom d’utilisateur, groupes, rôles, sessions), Licences et applications, Courrier, OneDrive. C’est là qu’on fait 80 % du travail.',
  schema: () => flow([['👥', 'Utilisateurs actifs', ''], ['👤', 'La fiche', ''], ['📑', 'Les onglets', '']], 1),
  kid: () => 'Le Centre d’administration (admin.microsoft.com) liste tous les comptes. Chaque compte a une fiche avec ses licences, ses groupes et sa boîte aux lettres. C’est la page qu’on ouvre pour la plupart des demandes d’utilisateurs.',
  compare: () => [
    ['👥', 'Utilisateurs actifs', 'La liste des comptes. Menu Utilisateurs.'],
    ['📄', 'La fiche', 'Onglets : Compte, Licences et applications, Courrier, OneDrive.'],
  ],
  paths: () => [pathOf('admin', 'users', ['Utilisateurs actifs'])],
  notes: () => ['La recherche trouve par nom ou par adresse.', 'Le nom d’utilisateur (UPN) ressemble à une adresse e-mail.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.groups.find((g) => g.name === 'Licence Premium').members.push(v.u2.upn); t.applyGroups(); });
    const u = T.find(v.u2.upn);
    return wrap(m3Desk({ S, v, T, sites: ['admin'] }).el, ex(S, [{ id: 'ask', kind: 'ask', title: '👤 La fiche', questions: [{ q: `Le nom d’utilisateur de ${v.u2.full} :`, a: [u.upn], ph: 'prenom.nom@…', why: 'Onglet Compte.' }, { q: 'Sa licence Premium vient de quel groupe ?', a: ['Licence Premium'], ph: 'nom du groupe', why: 'Onglet « Licences et applications » : « attribuée par le groupe… ».' }] }]));
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'admin', `Utilisateurs actifs, puis ${v.u2.full}.`)) return; if (e.type === 'm3-user' && e.upn !== v.u2.upn) S.coach(`Ce n’est pas ${v.u2.full}.`); if (e.type === 'm3-user' && e.upn === v.u2.upn) S.coach('Regarde les onglets Compte et Licences et applications.'); },
  objectives: [goObj('admin', 'users', 'Utilisateurs actifs'), { text: (v) => `Ouvre la fiche de ${v.u2.full}.`, solution: (v) => `Utilisateurs actifs › ${v.u2.full}.`, hints: ['Touche son nom dans la liste.'], done: (e, v) => e.type === 'm3-user' && e.upn === v.u2.upn }, { text: 'Ouvre l’onglet « Licences et applications ».', solution: 'Onglet « Licences et applications ».', hints: ['Les onglets sous les boutons.'], done: (e, v) => e.type === 'm3-tab' && e.upn === v.u2.upn && e.tab === 'licences' }, exObj('ask', 'Note son nom d’utilisateur et le groupe de sa licence.', 'Onglets Compte et Licences.')],
  lesson: () => ['Utilisateurs actifs › la fiche.', 'Onglets : Compte, Licences, Courrier, OneDrive.'],
  flemme: () => 'Utilisateurs actifs › le nom.',
});

// ========== 6. Boss : premier jour dans le nuage ==========
const boss = mission({
  id: 'm365-z0-boss', island: 'm365', zone: 0, n: 6, minutes: 13, boss: true,
  title: 'Premier jour dans le nuage',
  words: ['tenant', 'licence', 'roleadmin'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Les demandes du matin', 'Six demandes sont arrivées ce matin. Dis où il faut aller pour chacune. Et plusieurs collègues disent qu’Outlook ne reçoit plus rien : vérifie si c’est Microsoft (Santé du service) et note le numéro de l’incident.', 'Aiguiller les demandes, trouver l’incident.', 'Tu sais où aller pour chaque demande.'),
  intro: () => '👑 Le bon réflexe : savoir OÙ aller. Et quand beaucoup de monde a le même problème au même moment, on regarde d’abord la Santé du service : si Microsoft a un incident, on prévient les collègues au lieu de chercher une panne chez nous.',
  schema: () => flow([['📨', 'La demande', ''], ['🧭', 'Le bon centre', ''], ['❤️', 'Santé ?', '']], 1),
  kid: () => 'Quand toute l’entreprise a la même panne Microsoft 365, la cause est peut-être chez Microsoft. On regarde la page « État des services » avant de toucher aux réglages. Si un incident est annoncé, on prévient les utilisateurs et on attend.',
  compare: () => [
    ['📊', 'Tout le monde en panne', 'Centre d’administration › Intégrité › État des services.'],
    ['📢', 'Prévenir', 'Un message clair évite des dizaines de tickets.'],
  ],
  paths: () => [pathOf('admin', 'health', ['Santé du service'])],
  notes: () => ['Un incident a un numéro (EX…, TM…) : on le note dans le ticket.', 'On prévient les collègues avec ce numéro.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { Object.assign(t.health[0], { status: 'bad', detail: 'Retards dans la réception des e-mails.', more: 'Microsoft a identifié la cause ; retour à la normale en cours.' }); });
    const id = T.health[0].id;
    return wrap(m3Desk({ S, v, T, sites: ['admin'] }).el, ex(S, [
      { id: 'choose', kind: 'choose', title: '🧭 Où aller ?', questions: [
        { q: 'Un nouvel arrivant a besoin d’un compte.', options: [{ t: 'Centre d’administration Microsoft 365 › Utilisateurs actifs', ok: true, f: 'Oui.' }, { t: 'Teams', f: 'Non : Teams n’a pas les comptes.' }] },
        { q: 'Une boîte partagée pour le service client.', options: [{ t: 'Centre d’administration Exchange', ok: true, f: 'Oui : les boîtes aux lettres.' }, { t: 'SharePoint', f: 'Non : SharePoint, ce sont les fichiers.' }] },
        { q: 'Voir pourquoi une connexion a été refusée.', options: [{ t: 'Entra › Journaux de connexion', ok: true, f: 'Oui : chaque connexion avec son code d’erreur.' }, { t: 'Facturation', f: 'Non.' }] },
        { q: 'Libérer un mail bloqué en quarantaine.', options: [{ t: 'Microsoft Defender', ok: true, f: 'Oui : la quarantaine est dans Defender.' }, { t: 'Exchange › Règles', f: 'Non : les règles ne libèrent pas un mail.' }] }] },
      { id: 'ask', kind: 'ask', title: '❤️ L’incident', questions: [{ q: 'Le numéro de l’incident Exchange :', a: [id], ph: 'EX…', why: 'Santé du service : touche la ligne dégradée.' }] }]));
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'admin', 'Menu de gauche : « Santé du service ».')) return; if (e.type === 'm3-health') S.coach('Note le numéro : c’est Microsoft, pas nous. On prévient les collègues.'); },
  objectives: [exObj('choose', 'Aiguille les quatre demandes.', 'Comptes : Microsoft 365 ; boîtes : Exchange ; connexions : Entra ; quarantaine : Defender.'), goObj('admin', 'health', 'Santé du service'), { text: 'Ouvre l’incident en cours.', solution: 'Santé du service › la ligne « Service dégradé ».', hints: ['Touche la ligne en rouge.'], done: (e) => e.type === 'm3-health' }, exObj('ask', 'Note le numéro de l’incident.', 'EX… dans le détail.')],
  lesson: () => ['Chaque demande a son centre.', 'Tout le monde en panne : Santé du service d’abord.'],
  flemme: () => 'Santé du service d’abord.',
});

export const M365_Z0 = [tenantM, licences, services, roles, centre, boss];
