// Île Windows & GPO · Zone 7 · Les profils : où est le profil, le profil temporaire, le dossier de base (H:),
// la redirection de dossiers, et le boss « nouveau PC, rien ne suit ».
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { deskCoach, viaOk, PATHS } from './common.js';
import { SAM, DOMAIN, winVariant, dcServer, domainPC, baseDir, shuffle, GPO_DEFAULTS } from './windows-common.js';
import { machines } from './telephonie-common.js';
import { h, pick } from '../ui.js';

const low = (s) => String(s || '').toLowerCase();
const W = { dir: null };
const U = (login) => W.dir?.nodes.find((n) => n.kind === 'user' && low(n.login) === low(login));
const adEv = (e) => /^(ad-|ps-)/.test(e.type);
const exObj = (id, text, solution, hints) => ({ text, solution, hints: hints || ['Chaque erreur affiche une explication : lis-la.', 'Relis ce que tu as vu.'], done: (e) => e.type === 'ex-done' && e.id === id });
const sysObj = (who) => ({
  text: (v) => (v.route === 'clic' ? 'Ouvre les Propriétés système en cliquant (Panneau de configuration).' : 'Ouvre les Propriétés système avec ⊞ Windows + R.'),
  solution: (v) => (v.route === 'clic' ? '⊞ › Système Windows › Panneau de configuration › Système et sécurité › Système' : '⊞ + R › sysdm.cpl › OK'),
  hints: [(v) => (v.route === 'clic' ? 'Panneau de configuration › Système et sécurité.' : 'Touche ⊞ puis R.'), (v) => (v.route === 'clic' ? '« Système », puis « Paramètres système avancés ».' : 'Tape sysdm.cpl')],
  done: (e, v) => e.type === 'app-open' && e.id === 'sysdm' && viaOk(e.via, v.route),
});
const profObj = { text: 'Ouvre la liste des profils (onglet Paramètres système avancés › Profils des utilisateurs › Paramètres…).', solution: 'Profils des utilisateurs › Paramètres…', hints: ['Dans les Propriétés système, le cadre « Profils des utilisateurs ».', 'Bouton « Paramètres… » de ce cadre.'], done: (e) => e.type === 'sys-profiles' };
const PERSO = (login) => `\\\\SRV-FS01\\Perso$\\${login}`;
const pcSch = (v, st, line) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: 'C:\\Users', depth: 0, kind: 'folder' }, { text: v.user.login, depth: 1, kind: 'folder', hl: st.ok ? null : 'bad' }], pcs: [{ name: v.host, login: v.user.login, state: st.ok ? 'ok' : 'bad', line: st.ok ? 'réglé ✓' : line }] });
const profs = (v, { broken = false, current = true } = {}) => [
  { name: `ENTREPRISE\\${v.user.login}`, size: '3,8 Go', type: 'Local', state: broken ? 'Endommagé' : 'Local', current: current && !broken },
  { name: `ENTREPRISE\\${v.people[0].login}`, size: '1,2 Go', type: 'Local', state: 'Local' },
  { name: 'ENTREPRISE\\admin.tech', size: '240 Mo', type: 'Local', state: 'Local', current: !current || broken },
];

// ========== 1. Où est mon profil ? ==========
const ou = mission({
  id: 'windows-z7-ou', island: 'windows', zone: 7, n: 1, minutes: 10,
  title: 'Où est rangé mon profil ?',
  words: ['profil'],
  variant: () => winVariant(),
  ticket: (v) => ({ from: `${v.user.first} ${v.user.last}`, service: v.svc.name, host: v.host, category: 'Windows › Profils', subject: 'Mon disque est plein', message: `Bonjour, mon disque C: est presque plein. Un collègue dit que c’est « mon profil ». C’est quoi, et où est-il ?`, short: 'Trouver où est rangé le profil, et ce qu’il contient.', solved: `${v.user.first} sait ce qu’est son profil.` }),
  intro: () => '🧭 Le PROFIL, c’est le dossier personnel d’une personne SUR UN PC : son Bureau, ses Documents, ses réglages. Un dossier par personne qui s’est connectée, dans C:\\Users.',
  schema: (v, st) => pcSch(v, st, 'disque presque plein'),
  kid: () => 'Le profil est le dossier qui contient tout ce qui appartient à une personne sur un PC : son Bureau, ses Documents, ses réglages. Il est créé à sa première connexion, dans C:\\Users. S’il est abîmé ou trop gros, la session est lente ou s’ouvre mal.',
  compare: () => [
    ['🗄️', 'Le profil', 'Un dossier par personne : C:\\Users\\nom.'],
    ['📄', 'NTUSER.DAT', 'Fichier caché qui contient ses réglages Windows (fond d’écran, options…).'],
    ['🧳', 'AppData', 'Dossier caché où les logiciels gardent leurs données. Souvent très gros.'],
  ],
  paths: () => [PATHS.sysdm, { goal: 'Voir les profils', clic: ['Panneau de configuration › Système', 'Paramètres système avancés', 'Profils des utilisateurs › Paramètres…'], raccourci: ['⊞ + R › sysdm.cpl', 'onglet Paramètres système avancés', 'Profils › Paramètres…'] }],
  notes: () => ['En ligne de commande : echo %USERPROFILE% donne le chemin du profil de la personne connectée.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `PC ${v.host} · tu pars du bureau`,
  sim(v, S) {
    const pc = domainPC(v, S, { profiles: profs(v), show: ['cmd'] });
    const ex = exercises(S, [
      { id: 'ask', kind: 'ask', title: '🗄️ Le casier', questions: [{ q: `Le chemin du profil de ${v.user.first} :`, a: [`C:\\Users\\${v.user.login}`, `C:\\Users\\${v.user.login}\\`], ph: 'C:\\…', why: 'Tous les profils sont dans C:\\Users, un dossier par compte.', ok: 'Oui.' }, { q: 'Combien de profils sont rangés sur ce PC ?', a: ['3'], ph: 'un nombre', why: 'Regarde la liste « Profils stockés sur cet ordinateur ».', ok: 'Un par personne qui s’est connectée sur ce PC.' }] },
      { id: 'sort', kind: 'sort', title: '🧺 Dans le profil ?', cats: [{ id: 'in', label: '🗄️ Dans le profil' }, { id: 'out', label: '💽 Ailleurs sur le PC' }], items: shuffle([
        { t: 'Le Bureau et les Documents', cat: 'in', why: 'Ils sont dans C:\\Users\\nom.' }, { t: 'Le fond d’écran choisi', cat: 'in', why: 'Un réglage personnel (NTUSER.DAT).' }, { t: 'AppData (caches des logiciels)', cat: 'in', why: 'Dossier caché du profil.' },
        { t: 'Le dossier Windows', cat: 'out', why: 'C:\\Windows : le système, commun à tous.' }, { t: 'Les logiciels installés (Program Files)', cat: 'out', why: 'Communs à tous les utilisateurs.' }]) }]);
    return h('div', {}, pc.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { sysdm: 'les Propriétés système' })) return;
    if (e.type === 'app-open' && e.id === 'sysdm') S.coach('Onglet « Paramètres système avancés », puis dans « Profils des utilisateurs » : Paramètres…');
    if (e.type === 'sys-profiles') { st.ok = true; S.coach('Voici les casiers de ce PC. Réponds sous le PC.'); }
  },
  objectives: [sysObj(), profObj, exObj('ask', 'Trouve le chemin et le nombre de profils.', (v) => `C:\\Users\\${v.user.login} · 3`), exObj('sort', 'Range : dans le profil ou ailleurs ?', 'Bureau, Documents, réglages, AppData : dans le profil.')],
  quizzes: [{ after: 2, q: () => 'Si la personne se connecte sur un AUTRE PC, retrouve-t-elle son Bureau ?', options: () => [{ t: 'Non : le profil local reste sur le premier PC', ok: true, f: 'Oui : d’où l’intérêt du dossier de base et de la redirection (la suite !).' }, { t: 'Oui, toujours', f: 'Non : un profil LOCAL est rangé sur un seul PC.' }] }],
  lesson: () => ['Profil = C:\\Users\\nom, un par personne connectée.', 'Il contient Bureau, Documents, réglages, AppData.', 'Il est LOCAL : il ne suit pas la personne sur un autre PC.'],
  flemme: () => 'sysdm.cpl › Paramètres système avancés › Profils',
});

// ========== 2. Le profil temporaire ==========
const temp = mission({
  id: 'windows-z7-temp', island: 'windows', zone: 7, n: 2, minutes: 12,
  title: 'Le bureau tout vide',
  words: ['profil', 'profiltemp'],
  variant: () => winVariant(),
  ticket: (v) => ({ from: `${v.user.first} ${v.user.last}`, service: v.svc.name, host: v.host, category: 'Windows › Profils', subject: 'Tout a disparu !!', message: `Au démarrage, Windows a affiché : « Vous êtes connecté avec un profil temporaire. Vous ne pouvez pas accéder à vos fichiers, et les fichiers créés dans ce profil seront supprimés quand vous vous déconnecterez. » Mon bureau est tout vide !\n\n(Note de Sam : ses fichiers sont toujours dans C:\\Users\\${v.user.login}, je les ai copiés sur le serveur ce matin. Tu peux supprimer le profil abîmé : Windows en recréera un propre.)`, short: `Supprimer le profil abîmé de ${v.user.login} (ses fichiers sont sauvegardés).`, solved: `${v.user.first} retrouve un profil normal.` }),
  intro: () => '🧭 Quand le profil est abîmé, Windows donne un profil TEMPORAIRE, vidé à la déconnexion. La réparation : sauvegarder les fichiers, supprimer le profil abîmé, et laisser Windows en créer un neuf.',
  schema: (v, st) => pcSch(v, st, 'profil temporaire'),
  kid: () => 'Quand Windows n’arrive pas à charger le profil d’une personne, il lui ouvre un profil temporaire, vide. Tout ce qu’elle y enregistre est perdu à la déconnexion. On sauvegarde d’abord ses fichiers, puis on supprime le profil abîmé : Windows en recrée un neuf à la connexion suivante.',
  compare: () => [
    ['🩹', 'Profil temporaire', 'Signe : Bureau vide et message « Vous avez ouvert une session avec un profil temporaire ».'],
    ['💾', 'Sauvegarder d’abord', 'Copier Bureau, Documents, Favoris sur le serveur.'],
    ['🗑️', 'Supprimer le profil', 'Par les Propriétés système (pas en effaçant le dossier à la main !).'],
  ],
  paths: () => [PATHS.sysdm, { goal: 'Supprimer le profil', clic: ['Propriétés système', 'Paramètres système avancés', 'Profils › Paramètres…', 'le profil abîmé', 'Supprimer'], raccourci: ['⊞ + R › sysdm.cpl', 'même chemin'] }],
  notes: () => ['On ne supprime JAMAIS le dossier C:\\Users\\nom à la main : Windows garderait une trace (dans le registre) et recommencerait le profil temporaire.', 'Tu es connecté avec ton compte admin.tech : on ne peut pas supprimer le profil de la personne connectée.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `PC ${v.host} · connecté en admin.tech`,
  sim(v, S) {
    const pc = domainPC(v, S, { user: 'admin.tech', profiles: profs(v, { broken: true }), show: ['cmd'] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🩹 La bonne méthode', questions: [
      { q: 'Quelle est la PREMIÈRE étape, avant de supprimer ?', options: [{ t: 'Sauvegarder les fichiers de la personne', ok: true, f: 'Oui : supprimer le profil efface Bureau et Documents.' }, { t: 'Redémarrer le serveur', f: 'Non.' }, { t: 'Changer son mot de passe', f: 'Rien à voir.' }] },
      { q: 'À la prochaine connexion de la personne, Windows…', options: [{ t: 'Crée un profil neuf et propre', ok: true, f: 'Oui : on remet ensuite ses fichiers sauvegardés.' }, { t: 'Refuse la connexion', f: 'Non.' }, { t: 'Redonne le profil temporaire', f: 'Non, plus maintenant : le profil abîmé n’existe plus.' }] }] }]);
    return h('div', {}, pc.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { sysdm: 'les Propriétés système' })) return;
    if (e.type === 'app-open' && e.id === 'sysdm') S.coach('Paramètres système avancés › Profils des utilisateurs › Paramètres…');
    if (e.type === 'sys-profiles') S.coach(`Repère le profil « Endommagé » de ${v.user.login}.`);
    if (e.type === 'sys-profile-del') {
      if (low(e.profile.name).endsWith(low(v.user.login))) { st.ok = true; S.coach('Profil abîmé supprimé ✓ À sa prochaine connexion, Windows en créera un neuf.'); }
      else S.coach(`Oups ! Tu as supprimé le profil de « ${e.profile.name} », pas celui de ${v.user.login}. Dans la vraie vie, ses fichiers seraient perdus.`);
    }
  },
  objectives: [sysObj(), profObj,
    { text: (v) => `Supprime le profil abîmé de ${v.user.login}.`, solution: (v) => `ENTREPRISE\\${v.user.login} › Supprimer › Oui`, hints: ['Celui marqué « Endommagé ».', 'Sélectionne-le, puis « Supprimer ».'], done: (e, v) => e.type === 'sys-profile-del' && low(e.profile.name).endsWith(low(v.user.login)) },
    exObj('q', 'Réponds aux deux questions.', 'Sauvegarder d’abord ; Windows recrée un profil neuf.')],
  quizzes: [{ after: 3, q: () => 'Pourquoi ne pas effacer C:\\Users\\nom à la main ?', options: () => [{ t: 'Windows garde une trace dans le registre et redonnerait un profil temporaire', ok: true, f: 'Oui : on passe par les Propriétés système.' }, { t: 'C’est interdit par la loi', f: 'Non !' }, { t: 'Le dossier est trop gros', f: 'Non.' }] }],
  lesson: () => ['Profil temporaire = profil abîmé : tout est vidé à la déconnexion.', 'Sauvegarder, puis supprimer le profil par les Propriétés système.', 'Windows recrée un profil neuf à la connexion suivante.'],
  flemme: () => 'Sauvegarde › sysdm.cpl › Profils › Supprimer',
});

// ========== 3. Le dossier de base (H:) ==========
const base = mission({
  id: 'windows-z7-base', island: 'windows', zone: 7, n: 3, minutes: 11,
  title: 'Le lecteur H: personnel',
  words: ['dossierbase', 'partagecache'],
  variant: () => ({ ...winVariant(), letter: pick(['H:', 'U:', 'P:']) }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Comptes › Profils', subject: 'Dossier personnel', message: `${v.user.first} ${v.user.last} (${v.svc.name}) doit avoir son dossier personnel sur le serveur, en lecteur ${v.letter}. Chemin : \\\\SRV-FS01\\Perso$\\ suivi de son identifiant. (Le dossier se crée tout seul quand tu valides.)`, short: `Dossier de base de ${v.user.login} : ${v.letter} → \\\\SRV-FS01\\Perso$\\${v.user.login}`, solved: `${v.user.first} a son lecteur ${v.letter} sur tous les PC.` }),
  intro: () => '🧭 Le DOSSIER DE BASE, c’est un dossier personnel rangé sur le SERVEUR, qui arrive en lettre de lecteur (H:) sur n’importe quel PC du domaine. Il est sauvegardé avec le serveur.',
  schema: (v, st) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: '\\\\SRV-FS01\\Perso$', depth: 0, kind: 'folder' }, { text: v.user.login, depth: 1, kind: 'folder', hl: st.ok ? null : 'bad' }], pcs: [{ name: 'tous les PC', login: v.user.login, state: st.ok ? 'ok' : 'neutral', line: st.ok ? `${v.letter} ✓` : `pas de ${v.letter}` }] }),
  kid: () => 'Le dossier de base est un dossier personnel sur le serveur, affiché sous une lettre comme H:. La personne le retrouve sur tous les PC, et il est sauvegardé avec le serveur. Les fichiers gardés seulement sur le PC, eux, sont perdus si le disque lâche.',
  compare: () => [
    ['🗄️', 'Dossier de base', 'Se règle dans la fiche AD, onglet « Profil ».'],
    ['🔤', 'La lettre (H:)', 'Le lecteur visible dans « Ce PC ».'],
    ['💲', 'Perso$', 'Le « $ » cache le partage dans la liste du réseau (on le trouve seulement si on connaît son nom).'],
    ['🪪', '%username%', 'Remplacé tout seul par l’identifiant de la personne.'],
  ],
  paths: () => [PATHS.aduc, PATHS.adps, { goal: 'Dossier de base', clic: ['le compte › Propriétés', 'onglet Profil', 'Dossier de base : Connecter', 'lettre + chemin', 'OK'], raccourci: [`Set-ADUser login -HomeDrive H: -HomeDirectory "\\\\SRV-FS01\\Perso$\\login"`] }],
  notes: () => ['Astuce : tape \\\\SRV-FS01\\Perso$\\%username% : Windows remplace %username% par l’identifiant. Pratique pour copier un modèle !'],
  start: () => 'Aller sur le serveur →',
  where: () => 'Serveur SRV-DC01 · tu pars du bureau du serveur',
  sim(v, S) {
    const dir = baseDir(v, { users: [{ id: 'me', parent: `ou-${v.svc.code}`, ...v.user }, ...v.people.slice(0, 2).map((p, i) => ({ id: `p${i}`, parent: `ou-${v.svc.code}`, ...p }))] });
    W.dir = dir;
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co', 'co-users'] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🏦 Le dossier de base', questions: [
      { q: 'À quoi sert le « $ » à la fin de Perso$ ?', options: [{ t: 'À cacher le partage dans la liste du réseau', ok: true, f: 'Oui : on ne le voit pas en parcourant le réseau, mais on y accède si on connaît le nom.' }, { t: 'À le rendre payant', f: 'Non !' }, { t: 'À le chiffrer', f: 'Non : « caché » ne veut pas dire « protégé ». Ce sont les droits NTFS qui protègent.' }] },
      { q: `${v.user.first} se connecte sur un AUTRE PC. Son ${v.letter} est-il là ?`, options: [{ t: 'Oui : il est sur le serveur', ok: true, f: 'Oui : c’est tout l’intérêt.' }, { t: 'Non', f: 'Si : le dossier est sur le serveur, pas sur le PC.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, v.route === 'clic' ? { aduc: '« Utilisateurs et ordinateurs Active Directory »' } : { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`${v.user.first} ${v.user.last} › Propriétés › onglet « Profil ».`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`Set-ADUser ${v.user.login} -HomeDrive ${v.letter} -HomeDirectory "\\\\SRV-FS01\\Perso$\\${v.user.login}"`);
    if (adEv(e)) {
      const u = U(v.user.login);
      if (u?.homeDir && low(u.homeDir) !== low(PERSO(v.user.login))) S.coach(`Le chemin n’est pas bon : il faut ${PERSO(v.user.login)}`);
      else if (u?.homeDir && u.homeDrive !== v.letter) S.coach(`La lettre n’est pas bonne : il faut ${v.letter}.`);
      st.ok = !!u && low(u.homeDir) === low(PERSO(v.user.login)) && u.homeDrive === v.letter;
    }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre l’annuaire en cliquant (Outils).' : 'Ouvre Windows PowerShell avec ⊞ Windows + R.'), solution: (v) => (v.route === 'clic' ? 'Outils › Utilisateurs et ordinateurs Active Directory' : '⊞ + R › powershell'), hints: [(v) => (v.route === 'clic' ? 'Gestionnaire de serveur › Outils.' : 'Tape powershell.')], done: (e, v) => e.type === 'app-open' && e.id === (v.route === 'clic' ? 'aduc' : 'ps') && viaOk(e.via, v.route) },
    { type: 'cmd', text: (v) => `Donne à ${v.user.login} son dossier de base en ${v.letter}.`, solution: (v) => (v.route === 'clic' ? `Propriétés › Profil › Connecter ${v.letter} à ${PERSO(v.user.login)}` : `Set-ADUser ${v.user.login} -HomeDrive ${v.letter} -HomeDirectory "${PERSO(v.user.login)}"`), hints: ['Onglet « Profil » (console) ou -HomeDirectory (PowerShell).', (v) => `Chemin : ${PERSO(v.user.login)}, lettre ${v.letter}.`], done: (e, v) => adEv(e) && !!U(v.user.login) && low(U(v.user.login).homeDir) === low(PERSO(v.user.login)) && U(v.user.login).homeDrive === v.letter },
    exObj('q', 'Réponds aux questions.', 'Le $ cache le partage ; oui, il suit la personne.'),
  ],
  quizzes: [{ after: 2, q: () => 'Que contient %username% quand Lucie Martin (lucie.martin) se connecte ?', options: () => [{ t: 'lucie.martin', ok: true, f: 'Oui : son identifiant.' }, { t: 'Lucie Martin', f: 'Non : l’identifiant, pas le nom affiché.' }, { t: '%username%', f: 'Non : Windows le remplace.' }] }],
  lesson: () => ['Dossier de base = dossier perso sur le serveur, en lettre (H:).', 'Il suit la personne sur tous les PC, et il est sauvegardé.', 'Perso$ : le $ cache le partage (ce n’est pas une protection).'],
  flemme: () => 'Set-ADUser login -HomeDrive H: -HomeDirectory "\\\\SRV-FS01\\Perso$\\login"',
});

// ========== 4. La redirection de dossiers ==========
const redirection = mission({
  id: 'windows-z7-redirection', island: 'windows', zone: 7, n: 4, minutes: 11,
  title: 'Les Documents sur le serveur',
  words: ['redirdossiers', 'dossierbase', 'profil'],
  variant: () => ({ ...winVariant(), share: pick(['Docs$', 'Utilisateurs$', 'Redir$']) }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Windows › Profils', subject: 'Où vont les Documents ?', message: `Un nouveau collègue demande : « Quand ${v.user.first} enregistre dans Documents, c’est sur le PC ou sur le serveur ? ». Une GPO « Redirection des dossiers » est liée à l’OU ${v.svc.name}. Va lire où elle envoie les Documents, puis explique-lui la différence entre profil, dossier de base et redirection.`, short: 'Lire la GPO de redirection, puis comparer les trois.', solved: 'Le collègue a compris.' }),
  intro: () => '🧭 La REDIRECTION de dossiers déplace un dossier du profil (Documents, Bureau…) sur le serveur. La personne clique sur « Documents » comme d’habitude… mais les fichiers sont sur le serveur.',
  schema: (v, st) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: `Entreprise › Utilisateurs › ${v.svc.name}`, depth: 0, kind: 'ou' }, { text: 'Redirection des dossiers', depth: 1, kind: 'folder', hl: true }], pcs: [{ name: v.host, login: v.user.login, state: st.ok ? 'ok' : 'neutral', line: 'Documents → serveur ?' }] }),
  kid: () => 'La redirection de dossiers enregistre « Documents » ou « Bureau » directement sur le serveur. Pour la personne, rien ne change à l’écran. Mais ses fichiers sont sauvegardés et la suivent d’un PC à l’autre. Panne typique : le serveur est injoignable, et les Documents semblent vides.',
  compare: () => [
    ['🗄️', 'Profil', 'Sur le PC, un par personne.'],
    ['🗄️', 'Dossier de base', 'Sur le serveur, sous la lettre H:. La personne doit penser à y enregistrer.'],
    ['↪️', 'Redirection', 'Une GPO envoie Documents ou Bureau sur le serveur, sans changer les habitudes.'],
  ],
  paths: () => [PATHS.gpmc, PATHS.adps, { goal: 'Lire la GPO', clic: ['Gestion de stratégie de groupe', `OU ${'du service'}`, 'Redirection des dossiers', 'onglet Paramètres'], raccourci: ['PowerShell', 'Get-GPOReport -Name "Redirection des dossiers" -ReportType Xml'] }],
  notes: () => ['La redirection se règle dans : Configuration utilisateur › Stratégies › Paramètres Windows › Redirection de dossiers.'],
  start: () => 'Aller sur le serveur →',
  where: () => 'Serveur SRV-DC01 · tu pars du bureau du serveur',
  sim(v, S) {
    const dir = baseDir(v, { users: [{ id: 'me', parent: `ou-${v.svc.code}`, ...v.user }] });
    W.dir = dir;
    const gpos = GPO_DEFAULTS(dir);
    v.target = `\\\\SRV-FS01\\${v.share}\\%USERNAME%\\Documents`;
    gpos.push({ id: 'gred', name: 'Redirection des dossiers', links: [{ ou: `ou-${v.svc.code}`, enabled: true }], user: { drives: [], printers: [], redirect: [{ folder: 'Documents', path: v.target }] }, computer: {} });
    const srv = dcServer(v, S, { dir, gpos, apps: ['gpmc', 'ps'], open: ['co', 'co-users'] });
    const ex = exercises(S, [
      { id: 'ask', kind: 'ask', title: '🪄 Où vont les Documents ?', questions: [{ q: 'Le partage où sont redirigés les Documents (\\\\SRV-FS01\\…) :', a: [v.share, `\\\\SRV-FS01\\${v.share}`, `SRV-FS01\\${v.share}`], ph: 'nom du partage', why: `La GPO dit : Documents → ${v.target}`, ok: 'Oui : c’est sur le serveur.' }] },
      { id: 'sort', kind: 'sort', title: '🧺 Profil, dossier de base ou redirection ?', cats: [{ id: 'p', label: '🗄️ Profil (sur le PC)' }, { id: 'b', label: '🏦 Dossier de base (H:)' }, { id: 'r', label: '🪄 Redirection' }], items: shuffle([
        { t: 'Le fond d’écran et les réglages des logiciels', cat: 'p', why: 'Ils restent dans le profil, sur le PC.' }, { t: 'AppData (caches)', cat: 'p', why: 'Dans le profil local.' },
        { t: 'Une lettre H: qui pointe vers le serveur', cat: 'b', why: 'C’est le dossier de base (onglet Profil du compte).' }, { t: 'Réglé dans l’onglet « Profil » du compte AD', cat: 'b', why: 'Dossier de base.' },
        { t: '« Documents » est en fait sur le serveur, sans lettre', cat: 'r', why: 'Redirection de dossiers.' }, { t: 'Réglé par une GPO (Configuration utilisateur)', cat: 'r', why: 'La redirection se fait par GPO.' }]) }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, v.route === 'clic' ? { gpmc: '« Gestion de stratégie de groupe »' } : { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'gpmc') S.coach(`Entreprise › Utilisateurs › ${v.svc.name} › « Redirection des dossiers » › onglet « Paramètres ».`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach('Get-GPOReport -Name "Redirection des dossiers" -ReportType Xml');
    if ((e.type === 'gp-tab' && e.tab === 'Paramètres' && e.gpo?.id === 'gred') || (e.type === 'ps-gporeport' && e.gpo.id === 'gred')) { st.ok = true; S.coach('Lis la ligne « Redirection de dossiers ». Réponds sous le serveur.'); }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre la console des GPO en cliquant (Outils).' : 'Ouvre Windows PowerShell avec ⊞ Windows + R.'), solution: (v) => (v.route === 'clic' ? 'Outils › Gestion de stratégie de groupe' : '⊞ + R › powershell'), hints: [(v) => (v.route === 'clic' ? 'Gestionnaire de serveur › Outils.' : 'Tape powershell.')], done: (e, v) => e.type === 'app-open' && e.id === (v.route === 'clic' ? 'gpmc' : 'ps') && viaOk(e.via, v.route) },
    { type: 'cmd', text: 'Affiche les paramètres de la GPO « Redirection des dossiers ».', solution: (v) => (v.route === 'clic' ? 'la GPO › onglet Paramètres' : 'Get-GPOReport -Name "Redirection des dossiers" -ReportType Xml'), hints: [(v) => (v.route === 'clic' ? 'Elle est liée à l’OU du service.' : 'Get-GPOReport -Name "…"')], done: (e) => (e.type === 'gp-tab' && e.tab === 'Paramètres' && e.gpo?.id === 'gred') || (e.type === 'ps-gporeport' && e.gpo.id === 'gred') },
    exObj('ask', 'Écris le partage cible.', (v) => v.share),
    exObj('sort', 'Range : profil, dossier de base ou redirection ?', 'Réglages = profil ; lettre H: = dossier de base ; Documents par GPO = redirection.'),
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi rediriger les Documents ?', options: () => [{ t: 'Ils sont sauvegardés avec le serveur et suivent la personne', ok: true, f: 'Oui : un PC qui tombe en panne ne perd plus rien.' }, { t: 'Pour qu’ils soient plus rapides', f: 'Non : c’est même un peu plus lent.' }, { t: 'Pour cacher les fichiers', f: 'Non.' }] }],
  lesson: () => ['Profil = sur le PC.', 'Dossier de base = sur le serveur, en lettre.', 'Redirection = Documents/Bureau sur le serveur, par GPO, sans changer les habitudes.'],
  flemme: () => 'Get-GPOReport -Name "Redirection des dossiers" -ReportType Xml',
});

// ========== 5. 👑 Boss : nouveau PC, rien ne suit ==========
const boss = mission({
  id: 'windows-z7-boss', island: 'windows', zone: 7, n: 9, boss: true, minutes: 16,
  title: 'Nouveau PC, rien ne suit',
  words: ['profiltemp', 'dossierbase'],
  variant: () => winVariant(),
  ticket: (v) => ({ from: `${v.user.first} ${v.user.last}`, service: v.svc.name, host: v.host, category: 'Windows › Profils', subject: 'Nouveau PC : catastrophe', message: `On m’a installé un nouveau PC (${v.host}). 1) Windows dit « profil temporaire » et mon bureau est vide. 2) Je n’ai pas de lecteur H: alors que mes collègues l’ont.\n\n(Note de Sam : son profil sur ce PC est abîmé, rien d’important dedans. Le H: de tout le monde : \\\\SRV-FS01\\Perso$\\identifiant.)`, short: `Supprimer le profil abîmé sur ${v.host} et donner H: à ${v.user.login}.`, solved: `${v.user.first} retrouve un bureau normal et son H:.` }),
  intro: () => '👑 Le boss des profils : deux problèmes, deux machines. Le PC (profil abîmé) et le serveur (dossier de base).',
  schema: (v, st) => pcSch(v, st, 'profil temporaire + pas de H:'),
  kid: () => 'Deux pannes se cumulent. Sur le nouveau PC, le profil est abîmé : Windows ouvre un profil temporaire. Et dans l’annuaire, le dossier de base H: n’est pas réglé, donc ses fichiers du serveur n’apparaissent pas. Il faut corriger les deux.',
  compare: () => [
    ['💻', 'Sur le PC', 'Supprimer le profil abîmé.'],
    ['🖥️', 'Sur le serveur', 'Dossier de base H:.'],
  ],
  paths: () => [PATHS.sysdm, PATHS.aduc, PATHS.adps],
  notes: () => ['Ordre libre : tu peux commencer par le PC ou par le serveur.'],
  start: () => 'Aller sur les machines →',
  where: () => 'Deux machines · tu pars du PC',
  sim(v, S) {
    const dir = baseDir(v, { users: [{ id: 'me', parent: `ou-${v.svc.code}`, ...v.user }, ...v.people.slice(0, 2).map((p, i) => ({ id: `p${i}`, parent: `ou-${v.svc.code}`, ...p, homeDrive: 'H:', homeDir: PERSO(p.login) }))] });
    W.dir = dir;
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co', 'co-users'] });
    const pc = domainPC(v, S, { user: 'admin.tech', profiles: profs(v, { broken: true }), show: ['cmd'] });
    const m = machines(S, [{ id: 'pc', label: `💻 PC ${v.host}`, el: pc.el }, { id: 'srv', label: '🖥️ Serveur SRV-DC01', el: srv.el }], 'pc');
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🔭 Pour la suite', questions: [{ q: 'Pour que le prochain changement de PC se passe sans perte, on…', options: [{ t: 'Redirige Documents et Bureau vers le serveur (GPO)', ok: true, f: 'Oui : les fichiers ne sont plus sur le PC.' }, { t: 'Interdit de changer de PC', f: 'Pas très réaliste !' }, { t: 'Copie le profil à la main à chaque fois', f: 'Long, et ça casse souvent les profils.' }] }] }]);
    return h('div', {}, m.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'sys-profile-del') S.coach(low(e.profile.name).endsWith(low(v.user.login)) ? 'Profil abîmé supprimé ✓' : `Ce n’est pas le profil de ${v.user.login} !`);
    if (adEv(e)) { const u = U(v.user.login); if (u?.homeDir && low(u.homeDir) !== low(PERSO(v.user.login))) S.coach(`Chemin attendu : ${PERSO(v.user.login)}`); }
  },
  objectives: [
    { text: (v) => `Sur le PC : supprime le profil abîmé de ${v.user.login}.`, solution: 'sysdm.cpl › Paramètres système avancés › Profils › Paramètres… › Supprimer', hints: ['Propriétés système › Profils des utilisateurs.', 'Celui marqué « Endommagé ».'], done: (e, v) => e.type === 'sys-profile-del' && low(e.profile.name).endsWith(low(v.user.login)) },
    { type: 'cmd', text: (v) => `Sur le serveur : donne H: à ${v.user.login}.`, solution: (v) => `Set-ADUser ${v.user.login} -HomeDrive H: -HomeDirectory "${PERSO(v.user.login)}"`, hints: ['Onglet Profil du compte, ou Set-ADUser -HomeDirectory.', (v) => `Chemin : ${PERSO(v.user.login)}`], done: (e, v) => adEv(e) && !!U(v.user.login) && low(U(v.user.login).homeDir) === low(PERSO(v.user.login)) && U(v.user.login).homeDrive === 'H:' },
    exObj('q', 'Réponds à la question.', 'Rediriger Documents et Bureau.'),
  ],
  quizzes: [{ after: 3, q: () => 'Le profil temporaire vient…', options: () => [{ t: 'D’un profil local abîmé sur ce PC', ok: true, f: 'Oui.' }, { t: 'Du serveur', f: 'Non : c’est le PC qui n’arrive pas à charger le profil.' }, { t: 'D’un mauvais mot de passe', f: 'Non.' }] }],
  lesson: () => ['Profil temporaire : supprimer le profil abîmé (après sauvegarde).', 'Dossier de base : onglet Profil ou Set-ADUser -HomeDirectory.', 'À long terme : redirection de dossiers.'],
  flemme: () => 'sysdm › Profils › Supprimer ; Set-ADUser -HomeDrive H: -HomeDirectory …',
});

export const WINDOWS_Z7 = [ou, temp, base, redirection, boss];
