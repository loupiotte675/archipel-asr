// Île Microsoft 365 · Zone 2 · Mots de passe et MFA : réinitialiser, couper l'accès tout de suite, la MFA,
// le téléphone perdu, les journaux de connexion, et le boss « personne ne peut se connecter ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { h, flow, exObj, pick, rint, m3Variant, m3Tenant, m3Desk, goObj, m3Coach, tk, W_TECH, pathOf, urlOf } from './m365-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => exercises(S, list).el;
const CAT = 'Mots de passe et MFA';
const PS = { goal: 'Avec PowerShell', clic: ['(le portail, en cliquant)'], raccourci: ['⊞ Windows + R', 'powershell', 'Connect-MgGraph', 'la commande'] };
const hm = () => `${String(rint(7, 11)).padStart(2, '0')}:${String(rint(0, 59)).padStart(2, '0')}`;
let sid = 0;
const sg = (upn, code, o = {}) => ({ id: ++sid, date: `22/12 ${o.at || hm()}`, upn, app: o.app || pick(['Outlook', 'Microsoft Teams', 'Office 365']), ip: o.ip || `86.${rint(200, 250)}.${rint(1, 254)}.${rint(1, 254)}`, city: o.city || pick(['Nantes', 'Rennes', 'Angers']), country: o.country || 'France', code, mfa: o.mfa || (code === 500121 ? 'Échec : pas de réponse sur le téléphone' : code ? '—' : 'Réussie (Authenticator)'), ca: o.ca });
const normal = (v, n = 6) => Array.from({ length: n }, () => sg(pick(v.users).upn, 0));
const sortLogs = (a) => a.sort((x, y) => (x.date < y.date ? 1 : -1));

// Objectif « ouvrir l'outil » : clic = le portail ; raccourci = PowerShell et Connect-MgGraph.
const toolObj = (page, label) => {
  const g = goObj('admin', page, label);
  return {
    text: (v) => (v.route === 'clic' ? g.text(v) : 'Sur ton PC : ouvre PowerShell (⊞ Windows + R › powershell) et connecte-toi : Connect-MgGraph'),
    solution: (v) => (v.route === 'clic' ? g.solution(v) : '⊞ Windows + R › powershell › OK, puis : Connect-MgGraph'),
    hints: [(v) => (v.route === 'clic' ? 'Edge, puis le favori « ★ Admin Microsoft 365 ».' : 'Sous le bureau : « ⊞ Windows » puis « R », tape powershell.'), (v) => (v.route === 'clic' ? `Menu de gauche : ${label}.` : 'Connect-MgGraph ouvre la connexion au tenant.')],
    done: (e, v, st) => (v.route === 'clic' ? g.done(e, v, st) : e.type === 'ps-mg'),
  };
};
const psCoach = (e, v, st, S) => {
  if (v.route !== 'raccourci') return false;
  if (e.type === 'app-open' && e.id === 'edge') { S.coach('Aujourd’hui, on s’entraîne avec PowerShell : ⊞ Windows + R › powershell.'); return true; }
  if (e.type === 'app-open' && e.id === 'ps' && !st.psSaid) { st.psSaid = true; S.coach('Première chose : Connect-MgGraph (la connexion au tenant).'); return true; }
  if (e.type === 'ps-mg') { S.coach('Connecté ✓ Les commandes Graph prennent -UserId adresse@entreprise.fr'); return true; }
  return false;
};
const viaOk = (e, v) => (v.route === 'clic' ? e.via === 'admin' || e.via === 'entra' : e.via === 'ps');
const RESET_PS = (u) => `Update-MgUser -UserId ${u.upn} -PasswordProfile @{Password="Nouveau2026!"; ForceChangePasswordNextSignIn=$true}`;

// ========== 1. Réinitialiser un mot de passe ==========
const reset = mission({
  id: 'm365-z2-reset', island: 'm365', zone: 2, n: 1, minutes: 11,
  title: 'Le mot de passe oublié',
  words: ['upn'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Mot de passe oublié', `Je rentre de vacances et j’ai oublié mon mot de passe Microsoft 365. Je l’ai déjà essayé plusieurs fois… (Sam a vérifié mon identité en me rappelant sur mon poste.)`, 'Réinitialiser le mot de passe, à changer à la connexion.', 'Mot de passe provisoire donné, changé à la connexion.', v.u),
  intro: () => '🧭 Réinitialiser un mot de passe : fiche de l’utilisateur › Réinitialiser le mot de passe. Toujours cocher « changer à la première connexion » : le technicien ne doit pas connaître le mot de passe définitif. Et on vérifie l’IDENTITÉ avant (rappel sur son poste, son manager) : un pirate peut appeler en se faisant passer pour un collègue.',
  schema: (v, st) => flow([['☎️', 'Vérifier l’identité', ''], ['🔑', 'Réinitialiser', st.ok ? '✓' : ''], ['🔁', 'Changer à la connexion', st.ok ? '✓' : '']], st.ok ? 2 : 0),
  kid: () => 'Réinitialiser un mot de passe donne un accès complet au compte. On vérifie donc d’abord l’identité de la personne, par exemple en la rappelant à un numéro connu. On donne un mot de passe provisoire, qu’elle doit changer à la connexion.',
  compare: () => [
    ['🔑', 'Mot de passe provisoire', 'Transmis de vive voix, jamais par mail.'],
    ['🔁', 'Changer à la connexion', 'La case à garder cochée : le technicien ne connaît pas le mot de passe final.'],
  ],
  paths: (v) => [pathOf('admin', 'users', ['Utilisateurs actifs', v.u.full, '🔑 Réinitialiser le mot de passe']), PS],
  notes: () => ['Jamais de mot de passe provisoire envoyé par mail à la personne : elle ne peut pas lire ses mails !', 'En PowerShell : Update-MgUser -PasswordProfile @{…ForceChangePasswordNextSignIn=$true}.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v, (T) => { T.signins = sortLogs([...normal(v), sg(v.u.upn, 50126), sg(v.u.upn, 50126)]); }), sites: ['admin'] }).el; },
  react(e, v, st, S) {
    if (psCoach(e, v, st, S)) return;
    if (v.route === 'clic' && m3Coach(e, v, st, S, 'admin', `Utilisateurs actifs › ${v.u.full}.`)) return;
    if (e.type === 'm3-reset' && e.upn === v.u.upn) { if (!e.mustChange) S.coach('Il faut cocher « changer à la première connexion » : recommence.'); else { st.ok = true; S.coach('Mot de passe réinitialisé ✓ On le donne de vive voix (ou au manager), jamais par mail.'); } }
    if (e.type === 'm3-reset' && e.upn !== v.u.upn) S.coach(`Ce n’est pas ${v.u.full} !`);
  },
  objectives: [toolObj('users', 'Utilisateurs actifs'), {
    text: (v) => (v.route === 'clic' ? `Réinitialise le mot de passe de ${v.u.full} (à changer à la connexion).` : `Réinitialise le mot de passe de ${v.u.full} avec Update-MgUser (à changer à la connexion).`),
    solution: (v) => (v.route === 'clic' ? `${v.u.full} › 🔑 Réinitialiser le mot de passe › cocher « Exiger… » › Réinitialiser.` : RESET_PS(v.u)),
    hints: [(v) => (v.route === 'clic' ? 'Touche son nom, puis le bouton 🔑.' : `-UserId ${v.u.upn}`), (v) => (v.route === 'clic' ? 'Laisse cochée la case « Exiger que cet utilisateur change son mot de passe ».' : 'ForceChangePasswordNextSignIn=$true')],
    done: (e, v) => e.type === 'm3-reset' && e.upn === v.u.upn && e.mustChange && viaOk(e, v),
  }],
  lesson: () => ['Vérifier l’identité d’abord.', 'Provisoire + changer à la connexion.', 'Jamais par mail.'],
  flemme: () => 'Identité vérifiée, réinitialiser, case cochée.',
});

// ========== 2. Couper l'accès tout de suite ==========
const couper = mission({
  id: 'm365-z2-couper', island: 'm365', zone: 2, n: 2, minutes: 12,
  title: 'Couper l’accès tout de suite',
  words: ['sessions'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `URGENT : accès de ${v.u2.full}`, `La direction vient de licencier ${v.u2.full}. Son accès à Microsoft 365 doit être coupé MAINTENANT, y compris sur son téléphone, où Outlook est encore ouvert.`, 'Bloquer, réinitialiser le mot de passe, déconnecter toutes les sessions.', 'Plus aucun accès, même sur le téléphone.'),
  intro: () => '🧭 Bloquer la connexion empêche les NOUVELLES connexions… mais un téléphone déjà connecté peut garder l’accès jusqu’à 24 h ! Pour couper tout de suite : 1) bloquer, 2) réinitialiser le mot de passe, 3) déconnecter TOUTES les sessions (révoquer).',
  schema: (v, st) => flow([['🚫', 'Bloquer', st.b ? '✓' : ''], ['🔑', 'Mot de passe', st.r ? '✓' : ''], ['📴', 'Sessions', st.s ? '✓' : '']], [st.b, st.r, st.s].filter(Boolean).length - 1),
  kid: () => 'Bloquer un compte empêche les nouvelles connexions. Mais les appareils déjà connectés peuvent continuer un moment. Il faut aussi changer le mot de passe et révoquer les sessions, pour obliger chaque appareil à se reconnecter.',
  compare: () => [
    ['🚫', 'Bloquer', 'Plus aucune nouvelle connexion possible.'],
    ['🔑', 'Nouveau mot de passe', 'L’ancien, peut-être connu d’un autre, ne sert plus.'],
    ['📴', 'Révoquer les sessions', 'Déconnecte les appareils. L’effet peut prendre jusqu’à une heure environ.'],
  ],
  paths: (v) => [pathOf('admin', 'users', ['Utilisateurs actifs', v.u2.full, 'Bloquer / Réinitialiser / Se déconnecter de toutes les sessions']), { goal: 'Avec PowerShell', clic: ['(le portail)'], raccourci: ['Connect-MgGraph', 'Update-MgUser -AccountEnabled:$false', 'Update-MgUser -PasswordProfile', 'Revoke-MgUserSignInSession'] }],
  notes: () => ['La déconnexion peut prendre quelques minutes sur certaines applis.', 'Même procédure en cas de compte piraté.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return m3Desk({ S, v, T: m3Tenant(v, (T) => { T.find(v.u2.upn).sessions = 3; }), sites: ['admin'] }).el; },
  react(e, v, st, S) {
    if (psCoach(e, v, st, S)) return;
    if (v.route === 'clic' && m3Coach(e, v, st, S, 'admin', `Utilisateurs actifs › ${v.u2.full}.`)) return;
    if (![e.upn].includes(v.u2.upn)) { if (['m3-block', 'm3-reset', 'm3-signout'].includes(e.type)) S.coach(`Attention : ce n’est pas ${v.u2.full} !`); return; }
    if (e.type === 'm3-block' && e.blocked) { st.b = true; S.coach('Bloqué ✓ Mais son téléphone est encore connecté : continue.'); }
    if (e.type === 'm3-reset') { st.r = true; S.coach('Mot de passe changé ✓'); }
    if (e.type === 'm3-signout') { st.s = true; S.coach('Sessions coupées ✓ Le téléphone est déconnecté.'); }
  },
  objectives: [toolObj('users', 'Utilisateurs actifs'),
    { text: (v) => `Bloque la connexion de ${v.u2.full}.`, solution: (v) => (v.route === 'clic' ? `${v.u2.full} › 🚫 Bloquer la connexion.` : `Update-MgUser -UserId ${v.u2.upn} -AccountEnabled:$false`), hints: [(v) => (v.route === 'clic' ? 'Le bouton 🚫 sur sa fiche.' : '-AccountEnabled:$false')], done: (e, v) => e.type === 'm3-block' && e.upn === v.u2.upn && e.blocked && viaOk(e, v) },
    { text: 'Réinitialise son mot de passe.', solution: (v) => (v.route === 'clic' ? '🔑 Réinitialiser le mot de passe › Réinitialiser.' : RESET_PS(v.u2)), hints: [(v) => (v.route === 'clic' ? 'Le bouton 🔑.' : 'Update-MgUser -PasswordProfile @{…}')], done: (e, v) => e.type === 'm3-reset' && e.upn === v.u2.upn && viaOk(e, v) },
    { text: 'Déconnecte toutes ses sessions.', solution: (v) => (v.route === 'clic' ? 'Onglet Compte › « Se déconnecter de toutes les sessions ».' : `Revoke-MgUserSignInSession -UserId ${v.u2.upn}`), hints: [(v) => (v.route === 'clic' ? 'Onglet Compte, ligne « Sessions ».' : 'Revoke-MgUserSignInSession')], done: (e, v) => e.type === 'm3-signout' && e.upn === v.u2.upn && viaOk(e, v) }],
  lesson: () => ['Bloquer : jusqu’à 24 h.', 'Bloquer + mot de passe + sessions = coupé tout de suite.'],
  flemme: () => 'Bloquer + mot de passe + sessions.',
});

// ========== 3. La MFA ==========
const mfa = mission({
  id: 'm365-z2-mfa', island: 'm365', zone: 2, n: 3, minutes: 10,
  title: 'La double vérification',
  words: ['mfa', 'entra'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, `MFA de ${v.n1.full}`, `${v.n1.full} est arrivé·e hier. Avant de l’appeler pour l’aider à installer Microsoft Authenticator, regarde dans Entra quelles méthodes d’authentification sont déjà enregistrées sur son compte.`, 'Comprendre la MFA, lire les méthodes d’un compte.', 'Tu sais ce qu’est la MFA.'),
  intro: () => '🧭 La MFA (authentification multifacteur) : prouver qui on est avec DEUX choses différentes. Ce que je SAIS (le mot de passe) + ce que j’AI (le téléphone avec Microsoft Authenticator). Un pirate qui vole le mot de passe reste bloqué : il n’a pas le téléphone. Entra › Utilisateurs › la personne › Méthodes d’authentification.',
  schema: () => flow([['🔤', 'Ce que je sais', 'mot de passe'], ['📱', 'Ce que j’ai', 'téléphone'], ['✅', 'Connexion', '']], 1),
  kid: () => 'Le MFA (authentification multifacteur) demande deux preuves différentes, par exemple un mot de passe et une validation sur le téléphone. Un pirate qui a volé le mot de passe reste bloqué. C’est l’une des protections les plus efficaces pour un compte.',
  compare: () => [
    ['🔢', 'Ce que je sais', 'Le mot de passe, un code PIN.'],
    ['📱', 'Ce que j’ai', 'Le téléphone avec Microsoft Authenticator, ou une clé de sécurité.'],
    ['👆', 'Ce que je suis', 'L’empreinte digitale ou le visage.'],
  ],
  paths: () => [{ goal: 'Ouvrir Entra › Utilisateurs', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori ★ Entra', 'Utilisateurs'], raccourci: ['⊞ Windows + R', urlOf('entra', 'users'), 'OK'] }],
  notes: () => ['L’enregistrement se fait par la personne : aka.ms/mfasetup, ou à sa première connexion.', 'Le SMS marche, mais Authenticator est plus sûr.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.addUser({ first: v.n1.first, last: v.n1.last, login: v.n1.login, service: v.u.service, mfa: [] }); });
    return wrap(m3Desk({ S, v, T, sites: ['admin', 'entra'] }).el, ex(S, [
      { id: 'sort', kind: 'sort', title: '🔐 Deux facteurs ?', cats: [{ id: 'y', label: '✅ Vraie MFA (2 choses différentes)' }, { id: 'n', label: '❌ Pas une MFA' }], items: [
        { t: 'Mot de passe + notification Authenticator sur le téléphone', cat: 'y', why: 'Je sais + j’ai.' }, { t: 'Mot de passe + code reçu par SMS', cat: 'y', why: 'Je sais + j’ai (moins sûr, mais c’est une MFA).' },
        { t: 'Mot de passe + empreinte digitale (Windows Hello)', cat: 'y', why: 'Je sais + je suis.' }, { t: 'Deux mots de passe différents', cat: 'n', why: 'Deux fois « je sais » : un seul facteur.' },
        { t: 'Mot de passe + question secrète', cat: 'n', why: 'La question aussi, c’est « je sais ».' }, { t: 'Mot de passe très long', cat: 'n', why: 'Toujours un seul facteur.' }] },
      { id: 'ask', kind: 'ask', title: '📱 Son compte', questions: [{ q: `Combien de méthodes ${v.n1.first} a-t-il/elle enregistrées ?`, a: ['0', 'zéro', 'aucune'], ph: 'un nombre', why: 'Méthodes d’authentification : « Aucune méthode enregistrée ».' }] },
      { id: 'flow', kind: 'choose', title: '🧭 L’aider à s’enregistrer', questions: [
        { q: 'Que doit-il/elle installer sur son téléphone ?', options: [{ t: 'Microsoft Authenticator', ok: true, f: 'Oui : l’appli de Microsoft.' }, { t: 'Teams', f: 'Non : Teams ne sert pas à la MFA.' }] },
        { q: 'Où va-t-il/elle sur le PC pour ajouter la méthode ?', options: [{ t: 'aka.ms/mfasetup (Mes informations de sécurité)', ok: true, f: 'Oui : on y scanne le QR code avec Authenticator.' }, { t: 'Le centre d’administration', f: 'Non : c’est pour les administrateurs.' }] }] }]));
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'entra', 'Utilisateurs, puis la personne, puis « Méthodes d’authentification ».')) return; if (e.type === 'm3-en-tab' && e.tab === 'auth' && e.upn.startsWith(v.n1.login)) S.coach('Aucune méthode : à sa prochaine connexion, Microsoft lui demandera d’enregistrer Authenticator.'); },
  objectives: [exObj('sort', 'Range : vraie MFA ou pas ?', 'Mot de passe + téléphone ou empreinte : oui. Deux choses « que je sais » : non.'), goObj('entra', 'users', 'Utilisateurs'), { text: (v) => `Ouvre les méthodes d’authentification de ${v.n1.full}.`, solution: (v) => `Utilisateurs › ${v.n1.full} › Méthodes d’authentification.`, hints: ['Touche son nom, puis l’onglet.'], done: (e, v) => e.type === 'm3-en-tab' && e.tab === 'auth' && e.upn === `${v.n1.login}@entreprise.fr` }, exObj('ask', 'Note combien de méthodes sont enregistrées.', '0.'), exObj('flow', 'Prépare l’aide à l’enregistrement.', 'Authenticator ; aka.ms/mfasetup.')],
  lesson: () => ['MFA : je sais + j’ai.', 'Entra › Méthodes d’authentification.', 'Authenticator, aka.ms/mfasetup.'],
  flemme: () => 'Deux preuves de types différents.',
});

// ========== 4. Le téléphone perdu ==========
const perdu = mission({
  id: 'm365-z2-perdu', island: 'm365', zone: 2, n: 4, minutes: 11,
  title: 'Le téléphone perdu',
  words: ['mfa', 'sessions'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Téléphone perdu', `J’ai perdu mon téléphone dans le train hier. J’ai un nouveau téléphone, mais je ne peux plus me connecter : Microsoft envoie la demande de validation sur l’ancien !`, 'Vérifier l’identité, exiger un nouvel enregistrement MFA, révoquer les sessions.', 'Nouvel Authenticator enregistré, l’ancien téléphone ne sert plus à rien.', v.u3),
  intro: () => '🧭 Téléphone perdu : 1) VÉRIFIER L’IDENTITÉ (rappel sur son poste fixe, ou par son manager) : un pirate pourrait demander la même chose ! 2) Entra › la personne › Méthodes d’authentification › « Exiger un nouvel enregistrement de la MFA ». 3) Révoquer les sessions : l’ancien téléphone, peut-être volé, est déconnecté.',
  schema: (v, st) => flow([['☎️', 'Identité', st.id ? '✓' : ''], ['📱', 'Nouvel enregistrement', st.m ? '✓' : ''], ['📴', 'Sessions', st.s ? '✓' : '']], [st.id, st.m, st.s].filter(Boolean).length - 1),
  kid: () => 'Le téléphone sert de deuxième preuve pour se connecter. S’il est perdu, la personne est bloquée. On vérifie son identité, on supprime l’ancienne méthode, on lui fait enregistrer le nouveau téléphone. Un pirate utilise souvent ce prétexte : la vérification est indispensable.',
  compare: () => [
    ['☎️', 'Vérifier l’identité', 'Rappeler à un numéro connu ou demander au responsable.'],
    ['📱', 'Nouvel enregistrement', 'Entra › Méthodes d’authentification : on oblige à enregistrer à nouveau le MFA.'],
    ['📴', 'Révoquer', 'L’ancien téléphone est déconnecté.'],
  ],
  paths: (v) => [{ goal: 'Entra › la personne', clic: ['Edge', 'favori ★ Entra', 'Utilisateurs', v.u3.full, 'Méthodes d’authentification'], raccourci: ['⊞ Windows + R', urlOf('entra', 'users'), v.u3.full, 'Méthodes d’authentification'] }],
  notes: () => ['À sa prochaine connexion, la personne scanne le QR code avec Authenticator sur le nouveau téléphone.', 'Si le téléphone était un téléphone d’entreprise : on l’efface aussi (Intune, zone 8).'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.find(v.u3.upn).mfa = ['Microsoft Authenticator (Ancien téléphone)', 'SMS +33 6 •• •• •• 12']; t.signins = sortLogs([...normal(v), sg(v.u3.upn, 500121), sg(v.u3.upn, 500121)]); });
    return wrap(ex(S, [{ id: 'id', kind: 'choose', title: '☎️ D’abord : qui appelle ?', questions: [{ q: 'Avant de toucher à sa MFA, que fais-tu ?', options: [{ t: 'Je le/la rappelle sur son poste fixe (ou je demande à son manager)', ok: true, f: 'Oui : on vérifie l’identité par un autre chemin.' }, { t: 'Je fais confiance : il/elle connaît son nom d’utilisateur', f: 'Non : un pirate le connaît aussi.' }, { t: 'Je lui demande son ancien mot de passe', f: 'Non : on ne demande jamais un mot de passe.' }] }] }]), m3Desk({ S, v, T, sites: ['entra'] }).el);
  },
  react(e, v, st, S) {
    if (e.type === 'ex-done' && e.id === 'id') st.id = true;
    if (m3Coach(e, v, st, S, 'entra', `Utilisateurs › ${v.u3.full} › Méthodes d’authentification.`)) return;
    if (e.type === 'm3-mfa-reset' && e.upn === v.u3.upn) { st.m = true; S.coach('Nouvel enregistrement exigé ✓ Révoque aussi les sessions : l’ancien téléphone est peut-être entre de mauvaises mains.'); }
    if (e.type === 'm3-signout' && e.upn === v.u3.upn) { st.s = true; S.coach('Sessions révoquées ✓'); }
    if ((e.type === 'm3-mfa-reset' || e.type === 'm3-signout') && e.upn !== v.u3.upn) S.coach(`Ce n’est pas ${v.u3.full} !`);
  },
  objectives: [exObj('id', 'Vérifie d’abord son identité.', 'Rappel sur son poste fixe, ou par son manager.'), goObj('entra', 'users', 'Utilisateurs'),
    { text: (v) => `Exige un nouvel enregistrement de la MFA pour ${v.u3.full}.`, solution: (v) => `${v.u3.full} › Méthodes d’authentification › « Exiger un nouvel enregistrement de l’authentification multifacteur ».`, hints: ['Onglet « Méthodes d’authentification ».'], done: (e, v) => e.type === 'm3-mfa-reset' && e.upn === v.u3.upn },
    { text: 'Révoque ses sessions.', solution: '« Révoquer les sessions » sur la même page.', hints: ['Le bouton à côté.'], done: (e, v) => e.type === 'm3-signout' && e.upn === v.u3.upn }],
  lesson: () => ['Identité d’abord.', 'Exiger un nouvel enregistrement MFA.', 'Révoquer les sessions.'],
  flemme: () => 'Identité, MFA, sessions.',
});

// ========== 5. Les journaux de connexion ==========
const COUNTRY = [['Lagos', 'Nigeria'], ['Bucarest', 'Roumanie'], ['Hanoï', 'Viêt Nam'], ['Lima', 'Pérou']];
const journaux = mission({
  id: 'm365-z2-journaux', island: 'm365', zone: 2, n: 5, minutes: 12,
  title: 'Les journaux de connexion',
  words: ['journalconnexion', 'mfa'],
  variant: () => ({ ...m3Variant(), far: pick(COUNTRY), code: pick([50126, 500121]) }),
  ticket: (v) => tk(v, CAT, `Connexion suspecte sur le compte de ${v.u2.full}`, `${v.u2.full} a reçu une alerte « tentative de connexion inhabituelle » ce matin. Regarde dans les journaux de connexion d’Entra : d’où venait la tentative, et pourquoi a-t-elle échoué ?`, 'Lire la connexion refusée : quand, d’où, pourquoi.', 'Tu sais lire un journal de connexion.'),
  intro: () => '🧭 Entra › Journaux de connexion : chaque connexion, réussie ou non, avec la date, l’application, l’adresse IP, le PAYS et le CODE D’ERREUR. 50126 : mauvais mot de passe. 50053 : compte verrouillé. 50057 : compte bloqué. 50055 : mot de passe expiré. 500121 : MFA échouée. 53003 : bloqué par l’accès conditionnel.',
  schema: () => flow([['📜', 'Journaux', ''], ['🔎', 'La ligne en échec', ''], ['🧾', 'Le code', '']], 2),
  kid: () => 'Entra enregistre chaque tentative de connexion : la date, le lieu, l’appareil et le résultat. Un échec a un code qui donne la raison exacte. On lit ce code avant de réinitialiser quoi que ce soit.',
  compare: () => [
    ['📒', 'Les journaux', 'Entra › Journaux de connexion, filtrés sur la personne.'],
    ['🔢', 'Le code d’erreur', 'Exemple : 50126 = mauvais identifiant ou mot de passe.'],
  ],
  paths: () => [{ goal: 'Entra › Journaux de connexion', clic: ['Edge', 'favori ★ Entra', 'Journaux de connexion'], raccourci: ['⊞ Windows + R', urlOf('entra', 'signins'), 'OK'] }],
  notes: () => ['Échec 500121 depuis l’étranger = le pirate a le bon mot de passe ! Il faut le changer tout de suite.', 'Échec 50126 = mauvais mot de passe : la MFA n’a même pas été demandée.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.signins = sortLogs([...normal(v, 7), sg(v.u2.upn, 0), sg(v.u2.upn, v.code, { city: v.far[0], country: v.far[1], ip: `41.${rint(50, 220)}.${rint(1, 254)}.${rint(1, 254)}`, app: 'Office 365', at: '06:12' })]); });
    return wrap(m3Desk({ S, v, T, sites: ['entra'] }).el, ex(S, [
      { id: 'ask', kind: 'ask', title: '📜 La tentative', questions: [{ q: 'Le pays de la tentative :', a: [v.far[1]], ph: 'pays', why: 'Colonne Lieu.' }, { q: 'Le code d’erreur :', a: [String(v.code)], ph: 'un nombre', why: 'Détails de l’activité : « Code d’erreur de connexion ».' }] },
      { id: 'what', kind: 'choose', title: '🧠 Et maintenant ?', questions: [{ q: v.code === 500121 ? 'Code 500121 : le pirate a passé le mot de passe, la MFA l’a arrêté. Que fais-tu ?' : 'Code 50126 : le pirate n’avait pas le bon mot de passe. Que fais-tu ?', options: v.code === 500121 ? [{ t: 'Changer le mot de passe tout de suite et révoquer les sessions', ok: true, f: 'Oui : le mot de passe est connu du pirate.' }, { t: 'Rien : la MFA a bloqué', f: 'Non : le pirate connaît le mot de passe, il réessaiera.' }] : [{ t: 'Prévenir la personne, vérifier que la MFA est bien active, surveiller', ok: true, f: 'Oui : rien n’est passé, mais on reste attentif.' }, { t: 'Supprimer le compte', f: 'Non : beaucoup trop !' }] }] }]));
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'entra', 'Journaux de connexion : cherche la ligne en échec.')) return; if (e.type === 'm3-signin' && e.upn === v.u2.upn && e.code) S.coach('Lis le lieu, le code et la raison.'); },
  objectives: [goObj('entra', 'signins', 'Journaux de connexion'), { text: (v) => `Ouvre la connexion en échec de ${v.u2.full}.`, solution: 'Touche la ligne « Échec » à son nom.', hints: ['La colonne État.'], done: (e, v) => e.type === 'm3-signin' && e.upn === v.u2.upn && e.code }, exObj('ask', 'Note le pays et le code d’erreur.', 'Dans le détail de la ligne.'), exObj('what', 'Décide de la suite.', '500121 : changer le mot de passe ; 50126 : prévenir et surveiller.')],
  lesson: () => ['Journaux : quand, d’où, pourquoi.', '50126 mot de passe, 500121 MFA, 50057 bloqué, 50055 expiré.'],
  flemme: () => 'Journaux de connexion › le code d’erreur.',
});

// ========== 6. Boss : personne ne peut se connecter ==========
const boss = mission({
  id: 'm365-z2-boss', island: 'm365', zone: 2, n: 6, minutes: 16, boss: true,
  title: 'Personne ne peut se connecter',
  words: ['journalconnexion', 'mfa', 'sessions'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Trois collègues bloqués', `Ce matin, ${v.u.full}, ${v.u2.full} et ${v.u3.full} n’arrivent pas à se connecter. Chacun a un problème différent. Lis les journaux de connexion dans Entra, trouve la cause de chacun et répare. (Les identités ont été vérifiées par téléphone.)`, 'Lire trois échecs, trois réparations différentes.', 'Les trois collègues travaillent.'),
  intro: () => '👑 Le bon réflexe : ne pas deviner. On lit le CODE dans les journaux, et chaque code a sa réparation. 50057 (désactivé) : débloquer. 500121 (MFA échouée, téléphone changé) : nouvel enregistrement MFA. 50055 (mot de passe expiré) : réinitialiser, à changer à la connexion.',
  schema: (v, st) => flow([['📜', 'Lire', ''], ['🔓', v.u.first, st.a ? '✓' : ''], ['📱', v.u2.first, st.b ? '✓' : ''], ['🔑', v.u3.first, st.c ? '✓' : '']], [st.a, st.b, st.c].filter(Boolean).length),
  kid: () => 'Trois personnes ne peuvent plus se connecter, avec trois codes différents. Chaque code correspond à une réparation. Réinitialiser le mot de passe de tout le monde ne réglerait qu’un seul cas.',
  compare: () => [
    ['🚫', '50057', 'Le compte est désactivé (bloqué).'],
    ['📱', '500121', 'La validation MFA a échoué : téléphone perdu, par exemple.'],
    ['📅', '50055', 'Le mot de passe a expiré.'],
  ],
  paths: () => [{ goal: 'Entra › Journaux de connexion', clic: ['Edge', 'favori ★ Entra', 'Journaux de connexion'], raccourci: ['⊞ Windows + R', urlOf('entra', 'signins'), 'OK'] }, pathOf('admin', 'users', ['Utilisateurs actifs', 'la personne'])],
  notes: () => ['Le déblocage et le mot de passe : centre d’administration (ou Entra). La MFA : Entra.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => {
      t.find(v.u.upn).blocked = true; t.find(v.u2.upn).mfa = ['Microsoft Authenticator (Ancien téléphone)']; t.find(v.u3.upn).extra.pwdExpired = true;
      t.signins = sortLogs([...normal(v, 6), sg(v.u.upn, 50057), sg(v.u2.upn, 500121), sg(v.u3.upn, 50055), sg(v.u.upn, 50057)]);
    });
    return m3Desk({ S, v, T, sites: ['admin', 'entra'] }).el;
  },
  react(e, v, st, S) {
    if (m3Coach(e, v, st, S, 'entra', 'Journaux de connexion : ouvre chaque échec et lis le code.')) return;
    if (e.type === 'm3-signin' && e.code) S.coach(`Code ${e.code} : ${{ 50057: 'compte désactivé → le débloquer (centre d’administration).', 500121: 'MFA échouée → exiger un nouvel enregistrement (Entra › Méthodes d’authentification).', 50055: 'mot de passe expiré → le réinitialiser.' }[e.code] || ''}`);
    if (e.type === 'm3-block' && e.upn === v.u.upn && !e.blocked) st.a = true;
    if (e.type === 'm3-block' && e.blocked && [v.u.upn, v.u2.upn, v.u3.upn].includes(e.upn)) S.coach('Oups : tu viens de BLOQUER ce compte. Débloque-le.');
    if (e.type === 'm3-mfa-reset' && e.upn === v.u2.upn) st.b = true;
    if (e.type === 'm3-reset' && e.upn === v.u3.upn && e.mustChange) st.c = true;
    if ((e.type === 'm3-mfa-reset' && e.upn !== v.u2.upn) || (e.type === 'm3-reset' && e.upn !== v.u3.upn)) S.coach('Ce n’est pas la bonne réparation pour ce compte : relis son code.');
  },
  objectives: [goObj('entra', 'signins', 'Journaux de connexion'),
    { text: (v) => `Répare le compte de ${v.u.full} (lis son code).`, solution: (v) => `Code 50057 : centre d’administration › ${v.u.full} › ✔ Débloquer la connexion.`, hints: ['Ouvre sa ligne en échec dans les journaux.', '50057 = désactivé.'], done: (e, v) => e.type === 'm3-block' && e.upn === v.u.upn && !e.blocked },
    { text: (v) => `Répare le compte de ${v.u2.full}.`, solution: (v) => `Code 500121 : Entra › Utilisateurs › ${v.u2.full} › Méthodes d’authentification › Exiger un nouvel enregistrement.`, hints: ['500121 = la MFA a échoué.'], done: (e, v) => e.type === 'm3-mfa-reset' && e.upn === v.u2.upn },
    { text: (v) => `Répare le compte de ${v.u3.full}.`, solution: (v) => `Code 50055 : centre d’administration › ${v.u3.full} › 🔑 Réinitialiser le mot de passe (à changer à la connexion).`, hints: ['50055 = mot de passe expiré.'], done: (e, v) => e.type === 'm3-reset' && e.upn === v.u3.upn && e.mustChange }],
  lesson: () => ['Lire le code avant d’agir.', '50057 débloquer, 500121 MFA, 50055 mot de passe.'],
  flemme: () => 'Un code, une réparation.',
});

export const M365_Z2 = [reset, couper, mfa, perdu, journaux, boss];
