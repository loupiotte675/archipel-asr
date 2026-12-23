// Île Microsoft 365 · Zone 8 · Le départ d'un salarié : le jour du départ, la boîte partagée pour le responsable,
// le OneDrive, les appareils (Intune), supprimer et restaurer, et le boss « le départ complet ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { h, flow, exObj, pick, m3Variant, m3Tenant, m3Desk, goObj, m3Coach, tk, W_TECH, pathOf } from './m365-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => exercises(S, list).el;
const CAT = 'Départ d’un salarié';
const viaOk = (e, v) => (v.route === 'clic' ? e.via === 'admin' || e.via === 'entra' : e.via === 'ps');
const viaX = (e, v) => (v.route === 'clic' ? e.via === 'eac' || !e.via : e.via === 'ps');
const RESET_PS = (u) => `Update-MgUser -UserId ${u.upn} -PasswordProfile @{Password="…"; ForceChangePasswordNextSignIn=$true}`;
// Couper l'accès (bloquer, mot de passe, sessions) : clic = portail admin ; raccourci = PowerShell Graph.
const cutObjs = (who) => [
  { text: (v) => (v.route === 'clic' ? `Admin Microsoft 365 › Utilisateurs actifs › ${who(v).full} : bloque la connexion.` : `PowerShell (Connect-MgGraph) : bloque la connexion de ${who(v).first}.`), solution: (v) => (v.route === 'clic' ? `Edge › ★ Admin Microsoft 365 › Utilisateurs actifs › ${who(v).full} › 🚫 Bloquer la connexion.` : `⊞ Windows + R › powershell › Connect-MgGraph puis Update-MgUser -UserId ${who(v).upn} -AccountEnabled:$false`), hints: [(v) => (v.route === 'clic' ? 'Le bouton 🚫 sur sa fiche.' : '-AccountEnabled:$false')], done: (e, v) => e.type === 'm3-block' && e.upn === who(v).upn && e.blocked && viaOk(e, v) },
  { text: 'Change son mot de passe.', solution: (v) => (v.route === 'clic' ? '🔑 Réinitialiser le mot de passe › Réinitialiser.' : RESET_PS(who(v))), hints: [(v) => (v.route === 'clic' ? 'Le bouton 🔑.' : 'Update-MgUser -PasswordProfile @{…}')], done: (e, v) => e.type === 'm3-reset' && e.upn === who(v).upn && viaOk(e, v) },
  { text: 'Déconnecte toutes ses sessions.', solution: (v) => (v.route === 'clic' ? 'Onglet Compte › Se déconnecter de toutes les sessions.' : `Revoke-MgUserSignInSession -UserId ${who(v).upn}`), hints: [(v) => (v.route === 'clic' ? 'Onglet Compte, ligne « Sessions ».' : 'Revoke-MgUserSignInSession')], done: (e, v) => e.type === 'm3-signout' && e.upn === who(v).upn && viaOk(e, v) },
];
// Convertir en boîte partagée + Accès total au responsable : clic = centre Exchange ; raccourci = PowerShell Exchange.
const boxObjs = (who, boss) => [
  { text: (v) => `Convertis la boîte de ${who(v).first} en boîte partagée.`, solution: (v) => (v.route === 'clic' ? `Edge › ★ Exchange › Boîtes aux lettres › ${who(v).full} › onglet Autres › Convertir.` : `Connect-ExchangeOnline puis Set-Mailbox -Identity ${who(v).upn} -Type Shared`), hints: [(v) => (v.route === 'clic' ? 'Sa fiche, onglet « Autres ».' : 'Set-Mailbox -Type Shared')], done: (e, v) => e.type === 'x-convert' && e.upn === who(v).upn && viaX(e, v) },
  { text: (v) => `Donne l’Accès total à ${boss(v).full}.`, solution: (v) => (v.route === 'clic' ? `Onglet Délégation › Accès total › ${boss(v).full} › Ajouter.` : `Add-MailboxPermission -Identity ${who(v).upn} -User ${boss(v).upn} -AccessRights FullAccess`), hints: [(v) => (v.route === 'clic' ? 'Onglet « Délégation », carte « Accès total ».' : 'Add-MailboxPermission … -AccessRights FullAccess')], done: (e, v) => e.type === 'x-deleg' && e.upn === who(v).upn && e.right === 'full' && e.who === boss(v).upn && e.on },
];
const odObj = (who, boss) => ({ text: (v) => `Donne à ${boss(v).first} l’accès aux fichiers OneDrive de ${who(v).first}.`, solution: (v) => (v.route === 'clic' ? `Admin › Utilisateurs actifs › ${who(v).full} › onglet OneDrive › ${boss(v).full} › Créer le lien vers les fichiers.` : `⊞ Windows + R › https://admin.microsoft.com/#/users › ${who(v).full} › onglet OneDrive › Créer le lien vers les fichiers.`), hints: ['Sa fiche, onglet « OneDrive ».'], done: (e, v) => e.type === 'm3-od' && e.upn === who(v).upn && e.who === boss(v).upn });
const licObj = (who) => ({ text: (v) => `Retire la licence de ${who(v).first} (une boîte partagée n’en a pas besoin).`, solution: (v) => `Admin › ${who(v).full} › Licences et applications › décocher la licence › Enregistrer les modifications.`, hints: ['Onglet « Licences et applications ».', 'On convertit AVANT de retirer la licence, sinon la boîte est effacée.'], done: (e, v, st) => e.type === 'm3-lic' && e.upn === who(v).upn && !e.lic.length && st.T.find(who(v).upn)?.kind === 'shared' });
const devObj = (kind, label, pick) => ({ text: (v) => `${label(v)}`, solution: (v) => `Intune › Appareils › ${pick(v).name} › ${kind === 'wipe' ? '🧹 Réinitialiser' : '🚪 Mettre hors service'} › Oui.`, hints: [kind === 'wipe' ? 'Appareil de l’ENTREPRISE : on peut tout effacer.' : 'Appareil PERSONNEL : on retire seulement les données de l’entreprise.'], done: (e, v) => e.type === 'i-wipe' && e.id === pick(v).id && e.kind === kind });
const devicesFor = (v, u) => [{ id: 'pc', name: `PC-PORT-${String(u.host || 'PC-01').replace(/\D/g, '').padStart(2, '0')}`, user: u.upn, owner: 'corp', os: 'Windows 11', seen: '22/12 08:50' }, { id: 'tel', name: `iPhone de ${u.first}`, user: u.upn, owner: 'perso', os: 'iOS 18', seen: '22/12 09:10' }, { id: 'pc2', name: 'PC-PORT-31', user: v.u3.upn, owner: 'corp', os: 'Windows 11', seen: '22/12 09:02' }, { id: 'tel2', name: `Android de ${v.u3.first}`, user: v.u3.upn, owner: 'perso', os: 'Android 15', seen: '21/12 18:40' }];
const ORDER = { id: 'ordre', kind: 'sort', title: '📋 Le jour du départ', cats: [{ id: 'j', label: '📅 Le jour du départ' }, { id: 'apres', label: '⏳ Plus tard (30 jours après)' }], items: [
  { t: 'Bloquer la connexion, changer le mot de passe, couper les sessions', cat: 'j', why: 'Tout de suite : plus aucun accès.' },
  { t: 'Convertir la boîte en partagée pour le responsable', cat: 'j', why: 'Les mails des clients continuent d’arriver quelque part.' },
  { t: 'Supprimer le compte', cat: 'apres', why: 'On attend : le responsable doit d’abord récupérer ce dont il a besoin.' }] };

// ========== 1. Le jour du départ ==========
const jour = mission({
  id: 'm365-z8-jour', island: 'm365', zone: 8, n: 1, minutes: 11,
  title: 'Le dernier jour',
  words: ['sessions', 'tenant'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `Départ de ${v.u2.full}`, `${v.u2.full} quitte l’entreprise ce soir à 17 h. Coupe tous ses accès Microsoft 365 dès son départ. On ne supprime RIEN pour l’instant.`, 'Bloquer, changer le mot de passe, couper les sessions. Ne pas supprimer.', `${v.u2.first} n’a plus accès à rien.`, v.u),
  intro: () => '🧭 Le jour du départ, on COUPE sans rien effacer : 1) bloquer la connexion, 2) changer le mot de passe, 3) couper toutes les sessions (téléphone, PC…). On ne SUPPRIME pas : le responsable a souvent besoin des mails et des fichiers. La suppression viendra plus tard.',
  schema: () => flow([['🚫', 'Bloquer', ''], ['🔑', 'Mot de passe', ''], ['📴', 'Sessions', ''], ['⏳', 'Supprimer… plus tard', '']], -1),
  kid: () => 'Le dernier jour, on bloque la connexion, on change le mot de passe et on révoque les sessions. On ne supprime pas le compte : ses mails et ses fichiers peuvent encore servir. Un compte supprimé n’est récupérable que 30 jours.',
  compare: () => [
    ['🚫', 'Bloquer + mot de passe + sessions', 'L’accès s’arrête sur tous les appareils.'],
    ['🗄️', 'Ne pas supprimer', 'D’abord récupérer les mails et les fichiers.'],
  ],
  paths: () => [pathOf('admin', 'users', ['Utilisateurs actifs', '🚫 Bloquer', '🔑 Réinitialiser', 'Se déconnecter de toutes les sessions']), { goal: 'En PowerShell', clic: ['(le portail)'], raccourci: ['⊞ Windows + R', 'powershell', 'Connect-MgGraph', 'Update-MgUser -AccountEnabled:$false', 'Update-MgUser -PasswordProfile …', 'Revoke-MgUserSignInSession'] }],
  notes: () => ['Bloquer seul peut mettre jusqu’à 24 h à s’appliquer partout : c’est pour ça qu’on coupe aussi les sessions.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return wrap(ex(S, [ORDER]), m3Desk({ S, v, T: m3Tenant(v), sites: ['admin'] }).el); },
  react(e, v, st, S) {
    if (v.route === 'raccourci') { if (e.type === 'app-open' && e.id === 'edge') S.coach('Aujourd’hui, on s’entraîne avec PowerShell : ⊞ Windows + R › powershell.'); if (e.type === 'ps-mg') S.coach('Connecté ✓ -UserId adresse@entreprise.fr'); }
    else if (m3Coach(e, v, st, S, 'admin', 'Utilisateurs actifs, puis sa fiche.')) return;
    if (e.type === 'm3-delete') S.coach('Oh non : on ne devait RIEN supprimer ! (Il se restaure dans « Utilisateurs supprimés ».)');
  },
  objectives: [exObj('ordre', 'Trie : aujourd’hui ou plus tard ?', 'Couper et convertir aujourd’hui ; supprimer plus tard.'), ...cutObjs((v) => v.u2)],
  lesson: () => ['Couper : bloquer, mot de passe, sessions.', 'Ne pas supprimer le jour même.'],
  flemme: () => 'Couper l’accès, garder les données.',
});

// ========== 2. La boîte du partant ==========
const boite = mission({
  id: 'm365-z8-boite', island: 'm365', zone: 8, n: 2, minutes: 13,
  title: 'Les mails du partant',
  words: ['boitepartagee', 'licence'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `Les mails de ${v.u2.first}`, `${v.u2.full} a quitté l’entreprise hier (son compte est déjà bloqué). Je suis responsable de son équipe : je dois pouvoir lire ses mails et ceux qui continuent d’arriver. Et on veut récupérer sa licence.`, 'Convertir en boîte partagée, donner l’accès au responsable, PUIS retirer la licence.', `${v.u.first} lit les mails de ${v.u2.first}, la licence est libérée.`, v.u),
  intro: () => '🧭 L’astuce : CONVERTIR la boîte du partant en BOÎTE PARTAGÉE. Elle garde tous ses mails, continue de recevoir, et une boîte partagée n’a PAS besoin de licence (jusqu’à 50 Go). On donne l’Accès total au responsable, et SEULEMENT APRÈS on retire la licence. L’ordre compte : sans licence et sans conversion, la boîte serait effacée.',
  schema: (v, st) => flow([['🔄', 'Convertir', st.c ? '✓' : ''], ['🔓', 'Accès total', st.d ? '✓' : ''], ['🧾', 'Retirer la licence', st.l ? '✓' : '']], [st.c, st.d, st.l].filter(Boolean).length - 1),
  kid: () => 'On convertit la boîte de la personne partie en boîte partagée. Son responsable peut alors la consulter, et la licence redevient libre. Il faut convertir AVANT de retirer la licence, sinon la boîte est supprimée après 30 jours.',
  compare: () => [
    ['👥', 'Boîte partagée', 'Sans licence jusqu’à 50 Go.'],
    ['📂', 'Accès total', 'À donner au responsable.'],
    ['🧾', 'La licence libérée', 'Disponible pour un nouvel arrivant.'],
  ],
  paths: (v) => [pathOf('exo', 'mailboxes', [v.u2.full, 'Autres', 'Convertir', 'Délégation']), { goal: 'En PowerShell', clic: ['(le centre Exchange)'], raccourci: ['powershell', 'Connect-ExchangeOnline', `Set-Mailbox -Identity ${v.u2.upn} -Type Shared`, `Add-MailboxPermission -Identity ${v.u2.upn} -User ${v.u.upn} -AccessRights FullAccess`] }, pathOf('admin', 'users', [v.u2.full, 'Licences et applications'])],
  notes: () => ['Au-delà de 50 Go, ou avec un archivage, une boîte partagée a besoin d’une licence.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v, (t) => { t.find(v.u2.upn).blocked = true; }), sites: ['exo', 'admin'] }).el; },
  react(e, v, st, S) {
    if (v.route === 'clic' && m3Coach(e, v, st, S, 'exo', 'Boîtes aux lettres, puis sa boîte.')) return;
    if (e.type === 'm3-lic' && e.upn === v.u2.upn && !e.lic.length && st.T.find(v.u2.upn)?.kind !== 'shared') S.coach('⚠ Trop tôt ! Sans conversion, la boîte sera effacée dans 30 jours. Remets la licence, convertis d’abord.');
    if (e.type === 'x-convert') st.c = true; if (e.type === 'x-deleg' && e.right === 'full') st.d = true; if (e.type === 'm3-lic' && !e.lic.length && st.c) st.l = true;
  },
  objectives: [...boxObjs((v) => v.u2, (v) => v.u), licObj((v) => v.u2)],
  lesson: () => ['Partant → boîte partagée.', 'Accès total au responsable.', 'Licence retirée APRÈS la conversion.'],
  flemme: () => 'Convertir, donner l’accès, puis libérer la licence.',
});

// ========== 3. Les fichiers du partant ==========
const onedrive = mission({
  id: 'm365-z8-onedrive', island: 'm365', zone: 8, n: 3, minutes: 10,
  title: 'Les fichiers du partant',
  words: ['onedrive'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `Les fichiers de ${v.u2.first}`, `${v.u2.full} a quitté l’entreprise. Ses fichiers de travail sont dans son OneDrive, pas sur SharePoint. Je suis responsable de son équipe, il me les faut avant que le compte soit supprimé.`, 'Donner au responsable l’accès au OneDrive du partant.', `${v.u.first} a accès aux fichiers de ${v.u2.first}.`, v.u),
  intro: () => '🧭 Le ONEDRIVE, c’est l’espace de fichiers PERSONNEL de chaque compte. Quand quelqu’un part, on donne au responsable l’accès à ses fichiers (Admin › la fiche › onglet OneDrive). Après la suppression du compte, le OneDrive est gardé 30 jours seulement : il faut récupérer avant !',
  schema: () => flow([['👤', 'La fiche', ''], ['☁️', 'Onglet OneDrive', ''], ['🔗', 'Lien pour le responsable', '']], -1),
  kid: () => 'Le OneDrive d’une personne est supprimé quelque temps après son compte : 30 jours par défaut. Ses fichiers de travail doivent être copiés avant dans SharePoint. L’administrateur peut créer un lien d’accès depuis la fiche du compte.',
  compare: () => [
    ['☁️', 'OneDrive', 'Les fichiers personnels de travail. Onglet OneDrive de la fiche.'],
    ['🗂️', 'SharePoint', 'L’endroit durable, lié à l’équipe.'],
  ],
  paths: (v) => [pathOf('admin', 'users', [v.u2.full, 'OneDrive', 'Créer le lien vers les fichiers'])],
  notes: () => ['Le bon réflexe : ranger les fichiers d’équipe dans SharePoint/Teams, pas dans OneDrive.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return wrap(ex(S, [{ id: 'days', kind: 'ask', title: '⏳ Combien de temps ?', questions: [{ q: 'Après la suppression du compte, combien de jours le OneDrive est-il gardé ?', a: ['30', '30 jours'], ph: 'nombre', why: '30 jours, puis il est effacé.' }] }]), m3Desk({ S, v, T: m3Tenant(v, (t) => { t.find(v.u2.upn).blocked = true; }), sites: ['admin'] }).el); },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'admin', 'Utilisateurs actifs, puis la fiche du partant.')) return; if (e.type === 'm3-tab' && e.tab === 'onedrive') S.coach('Choisis le responsable, puis « Créer le lien vers les fichiers ».'); if (e.type === 'm3-od' && e.who !== v.u.upn) S.coach(`C’est ${v.u.first} (le responsable) qui doit avoir l’accès.`); },
  objectives: [goObj('admin', 'users', 'Utilisateurs actifs'), odObj((v) => v.u2, (v) => v.u), exObj('days', 'Combien de jours ?', '30 jours.')],
  lesson: () => ['OneDrive = fichiers perso.', 'Accès au responsable avant de supprimer.', '30 jours après suppression.'],
  flemme: () => 'OneDrive vers SharePoint, avant la suppression.',
});

// ========== 4. Les appareils (Intune) ==========
const appareils = mission({
  id: 'm365-z8-appareils', island: 'm365', zone: 8, n: 4, minutes: 11,
  title: 'Le PC et le téléphone',
  words: ['intune'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `Appareils de ${v.u2.first}`, `${v.u2.full} part ce soir. Son PC portable appartient à l’entreprise : il sera redonné à quelqu’un d’autre. Sur son téléphone personnel, ${v.u2.first} avait Outlook et Teams pour le travail : on doit retirer nos données, mais pas ses photos !`, 'PC de l’entreprise : réinitialiser. Téléphone perso : mettre hors service.', 'Les données de l’entreprise restent dans l’entreprise.', v.u),
  intro: () => '🧭 INTUNE gère les appareils. Deux boutons à ne pas confondre : 🧹 RÉINITIALISER = tout effacer, retour usine (pour un appareil de l’ENTREPRISE). 🚪 METTRE HORS SERVICE = retirer seulement les données et applis de l’entreprise (pour un appareil PERSONNEL : les photos restent).',
  schema: () => flow([['🏢', 'Entreprise', '🧹 tout effacer'], ['🏠', 'Personnel', '🚪 données pro seulement']], -1),
  kid: () => 'Intune gère les PC et les téléphones à distance. « Réinitialiser » efface tout l’appareil : on le fait sur un PC de l’entreprise. « Mettre hors service » retire seulement les données de travail : on le fait sur un téléphone personnel. Se tromper efface les photos de la personne.',
  compare: () => [
    ['🧹', 'Réinitialiser', 'Retour à l’état d’usine. Appareil de l’ENTREPRISE.'],
    ['🚪', 'Mettre hors service', 'Retire les applis et données de travail. Appareil PERSONNEL.'],
  ],
  paths: () => [pathOf('intune', 'devices', ['Appareils › Tous les appareils'])],
  notes: () => ['Réinitialiser un téléphone perso effacerait les photos de la personne : grosse faute !'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v, (t) => { t.devices = devicesFor(v, v.u2); }), sites: ['intune'] }).el; },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'intune', 'Menu : Appareils › Tous les appareils.')) return; if (e.type === 'i-wipe') { if (e.user !== v.u2.upn) S.coach(`Oups : cet appareil n’est pas celui de ${v.u2.first} !`); else if (e.owner === 'perso' && e.kind === 'wipe') S.coach('⚠ Tu viens d’effacer un téléphone PERSONNEL (ses photos !). Pour un appareil perso : « Mettre hors service ».'); else if (e.owner === 'corp' && e.kind === 'retire') S.coach('Le PC appartient à l’entreprise : on le réinitialise complètement pour le redonner.'); } },
  objectives: [goObj('intune', 'devices', 'Appareils › Tous les appareils'),
    devObj('wipe', (v) => `Réinitialise le PC de l’entreprise de ${v.u2.first}.`, (v) => devicesFor(v, v.u2)[0]),
    devObj('retire', (v) => `Mets hors service le téléphone personnel de ${v.u2.first}.`, (v) => devicesFor(v, v.u2)[1])],
  lesson: () => ['Entreprise → Réinitialiser.', 'Personnel → Mettre hors service.'],
  flemme: () => 'PC de l’entreprise : réinitialiser ; téléphone perso : mettre hors service.',
});

// ========== 5. Supprimer et restaurer ==========
const restaurer = mission({
  id: 'm365-z8-restaurer', island: 'm365', zone: 8, n: 5, minutes: 11,
  title: 'Oups, le mauvais compte',
  words: ['licence'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Compte supprimé par erreur !', `Hier, en faisant le ménage, un collègue a supprimé le compte de ${v.u3.full} au lieu de celui de ${v.u2.full} (parti il y a 2 mois, tout est déjà récupéré). ${v.u3.first} ne peut plus rien faire ! Répare, et supprime le bon compte.`, 'Restaurer le compte supprimé par erreur, supprimer le bon.', `${v.u3.first} retrouve tout, le compte de ${v.u2.first} est supprimé.`, v.u3),
  intro: () => '🧭 Un compte SUPPRIMÉ n’est pas perdu tout de suite : pendant 30 JOURS il est dans « Utilisateurs supprimés », et « Restaurer » le remet avec sa boîte et son OneDrive. Penser ensuite à vérifier sa licence. Après 30 jours, c’est définitif.',
  schema: (v, st) => flow([['♻️', 'Restaurer', st.r ? '✓' : ''], ['🗑', 'Supprimer le bon', st.d ? '✓' : '']], [st.r, st.d].filter(Boolean).length - 1),
  kid: () => 'Un compte supprimé par erreur reste 30 jours dans « Utilisateurs supprimés ». On peut le restaurer avec sa boîte, ses fichiers et ses groupes. Après 30 jours, il est perdu. Il faut une licence libre pour lui rendre ses services.',
  compare: () => [
    ['♻️', 'Utilisateurs supprimés', 'Centre d’administration › Utilisateurs › Utilisateurs supprimés.'],
    ['📅', '30 jours', 'Après ce délai, la suppression est définitive.'],
  ],
  paths: (v) => [pathOf('admin', 'deleted', ['Utilisateurs supprimés', 'Restaurer']), pathOf('admin', 'users', [v.u2.full, '🗑 Supprimer'])],
  notes: () => ['Avant de supprimer : vérifier le nom deux fois.', 'Restaurer redonne la boîte et le OneDrive.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v, (t) => { const u = t.find(v.u3.upn); t.users = t.users.filter((x) => x !== u); u.days = 1; t.deleted.push(u); const p = t.find(v.u2.upn); p.blocked = true; p.kind = 'shared'; p.converted = true; p.lic = []; }), sites: ['admin'] }).el; },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'admin', 'Menu de gauche : Utilisateurs supprimés.')) return; if (e.type === 'm3-restore' && e.upn === v.u3.upn) st.r = true; if (e.type === 'm3-delete') { if (e.upn === v.u2.upn) st.d = true; else S.coach('Pas celui-là ! Vérifie le nom deux fois.'); } },
  objectives: [goObj('admin', 'deleted', 'Utilisateurs supprimés'),
    { text: (v) => `Restaure le compte de ${v.u3.first}.`, solution: (v) => `Utilisateurs supprimés › ${v.u3.full} › Restaurer.`, hints: ['Le bouton « Restaurer » sur sa ligne.'], done: (e, v) => e.type === 'm3-restore' && e.upn === v.u3.upn },
    { text: (v) => `Supprime le compte de ${v.u2.first}.`, solution: (v) => `Utilisateurs actifs › ${v.u2.full} › 🗑 Supprimer › Supprimer.`, hints: ['Sa fiche, bouton 🗑.'], done: (e, v) => e.type === 'm3-delete' && e.upn === v.u2.upn }],
  lesson: () => ['Supprimé = 30 jours pour restaurer.', 'Vérifier le nom deux fois.'],
  flemme: () => 'Utilisateurs supprimés › Restaurer (30 jours).',
});

// ========== 6. Boss : le départ complet ==========
const boss = mission({
  id: 'm365-z8-boss', island: 'm365', zone: 8, n: 6, minutes: 22, boss: true,
  title: 'Le départ complet',
  words: ['boitepartagee', 'onedrive', 'intune', 'sessions'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `Départ de ${v.u2.full} : procédure complète`, `${v.u2.full} quitte l’entreprise ce soir. Son responsable est ${v.u.full}. À faire : 1) couper tous ses accès, 2) ses mails vont à ${v.u.first} (et on récupère la licence), 3) ses fichiers OneDrive aussi, 4) son PC portable (entreprise) sera redonné, son téléphone est personnel.`, 'Couper, boîte partagée + accès, OneDrive, appareils, licence.', `Le départ de ${v.u2.first} est terminé, proprement.`, v.u),
  intro: () => '👑 Toute la procédure de départ : COUPER (bloquer, mot de passe, sessions) → BOÎTE PARTAGÉE + Accès total au responsable → ONEDRIVE pour le responsable → APPAREILS (PC : réinitialiser ; téléphone perso : mettre hors service) → LICENCE retirée en dernier.',
  schema: (v, st) => flow([['✂️', 'Couper', st.cut ? '✓' : ''], ['📬', 'Boîte', st.box ? '✓' : ''], ['☁️', 'OneDrive', st.od ? '✓' : ''], ['📱', 'Appareils', st.dev ? '✓' : ''], ['🧾', 'Licence', st.lic ? '✓' : '']], [st.cut, st.box, st.od, st.dev, st.lic].filter(Boolean).length - 1),
  kid: () => 'Un départ complet suit une liste : couper l’accès, convertir la boîte, récupérer les fichiers, traiter les appareils, libérer la licence. L’ordre compte. La licence vient après la conversion, et la suppression du compte en dernier.',
  compare: () => [
    ['🚫', 'Couper', 'Bloquer, mot de passe, sessions.'],
    ['👥', 'Boîte partagée', 'Avant de retirer la licence.'],
    ['🧹', 'Intune', 'PC effacé, téléphone personnel seulement nettoyé.'],
  ],
  paths: (v) => [pathOf('admin', 'users', [v.u2.full]), pathOf('exo', 'mailboxes', [v.u2.full, 'Autres › Convertir', 'Délégation']), pathOf('intune', 'devices', ['Appareils'])],
  notes: () => ['La licence en DERNIER : après la conversion de la boîte.', 'Le compte sera supprimé dans un mois, quand le responsable aura tout récupéré.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v, (t) => { t.devices = devicesFor(v, v.u2); }), sites: ['admin', 'exo', 'intune'] }).el; },
  react(e, v, st, S) {
    if (v.route === 'clic' && m3Coach(e, v, st, S, 'admin', 'Commence par couper : Utilisateurs actifs, puis sa fiche.')) return;
    const u = st.T.find(v.u2.upn);
    if (e.type === 'm3-reset' && e.upn === v.u2.upn) st.rs = true; if (e.type === 'm3-signout' && e.upn === v.u2.upn) st.so = true;
    st.cut = !!(u?.blocked && st.rs && st.so); st.box = u?.kind === 'shared' && !!u?.box?.full?.includes(v.u.upn); st.od = u?.odTo === v.u.upn;
    st.dev = (st.T.devices || []).filter((d) => d.user === v.u2.upn).every((d) => d.action === (d.owner === 'corp' ? 'wipe' : 'retire')); st.lic = !u?.lic.length && u?.kind === 'shared';
    if (e.type === 'm3-lic' && e.upn === v.u2.upn && !e.lic.length && u?.kind !== 'shared') S.coach('⚠ Trop tôt : convertis d’abord la boîte en partagée, sinon elle sera effacée.');
    if (e.type === 'i-wipe' && e.owner === 'perso' && e.kind === 'wipe') S.coach('⚠ Téléphone PERSONNEL : « Mettre hors service », pas réinitialiser !');
  },
  objectives: [...cutObjs((v) => v.u2), ...boxObjs((v) => v.u2, (v) => v.u), odObj((v) => v.u2, (v) => v.u),
    devObj('wipe', (v) => `Intune : réinitialise son PC (entreprise).`, (v) => devicesFor(v, v.u2)[0]),
    devObj('retire', (v) => `Intune : mets hors service son téléphone (personnel).`, (v) => devicesFor(v, v.u2)[1]),
    licObj((v) => v.u2)],
  lesson: () => ['Couper → boîte → OneDrive → appareils → licence.', 'Supprimer plus tard.'],
  flemme: () => 'Accès, boîte, fichiers, appareils, licence.',
});

export const M365_Z8 = [jour, boite, onedrive, appareils, restaurer, boss];
