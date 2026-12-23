// Île Windows & GPO · Zone 4 · Mots de passe et verrouillages : réinitialiser proprement, la stratégie du domaine,
// qui verrouille (événement 4740), le compte de service. (La mission 1 « compte verrouillé » est windows-verrouille.js.)
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { openObj, deskCoach, viaOk, PATHS } from './common.js';
import { SAM, DOMAIN, winVariant, dcServer, baseDir, secLog, GPO_DEFAULTS, people, shuffle } from './windows-common.js';
import { h, pick, rint } from '../ui.js';

const low = (s) => String(s || '').toLowerCase();
const exObj = (id, text, solution, hints) => ({ text, solution, hints: hints || ['Chaque erreur affiche une explication : lis-la.', 'Relis ce que tu as vu sur le serveur.'], done: (e) => e.type === 'ex-done' && e.id === id });
const SRV = () => 'Serveur SRV-DC01 · tu pars du bureau du serveur';
const W = { dir: null };
const U = (login) => W.dir?.nodes.find((n) => n.kind === 'user' && low(n.login) === low(login));
const adEv = (e) => /^(ad-|ps-)/.test(e.type);
const toolObj = (o) => ({
  text: (v) => (v.route === 'clic' ? `Ouvre ${o.clic} en cliquant (Gestionnaire de serveur › Outils).` : `Ouvre ${o.rac} avec le raccourci ⊞ Windows + R.`),
  solution: (v) => (v.route === 'clic' ? `Outils › ${o.clicName}` : `⊞ + R › ${o.racRun} › OK`),
  hints: [(v) => (v.route === 'clic' ? 'Le menu « Outils », en haut à droite du Gestionnaire de serveur.' : 'Touche « ⊞ Windows » puis « R ».'), (v) => (v.route === 'clic' ? `Outils › ${o.clicName}` : `Tape ${o.racRun}, puis OK.`)],
  done: (e, v, st) => { const ok = e.type === 'app-open' && e.id === (v.route === 'clic' ? o.clicApp : o.racApp) && viaOk(e.via, v.route); if (ok) (st.opened ||= {})[e.id] = true; return ok; },
});
const sch = (v, st, who, line) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: 'Entreprise', depth: 0, kind: 'ou' }, { text: v.svc.name, depth: 1, kind: 'ou' }, { text: who, depth: 2, kind: 'user', hl: st.ok ? null : 'bad' }], pcs: [{ name: v.host, login: v.user.login, state: st.ok ? 'ok' : 'bad', line: st.ok ? 'réglé ✓' : line }] });
function mkDir(v, { extra = [], locked = false, policy } = {}) {
  const team = v.people.slice(0, 3).map((p, i) => ({ id: `p${i}`, parent: `ou-${v.svc.code}`, ...p, memberOf: [] }));
  const me = { id: 'me', parent: `ou-${v.svc.code}`, ...v.user, locked, memberOf: [] };
  const dir = baseDir(v, { services: [v.svc], users: [me, ...team, ...extra] });
  if (policy) dir.policy = policy;
  W.dir = dir;
  return dir;
}

// ========== 2. Réinitialiser proprement ==========
const GOOD = [
  { t: 'Vérifier que c’est bien la personne (la rappeler sur son poste)', cat: 'ok', why: 'Sinon, un pirate peut se faire passer pour elle au téléphone.' },
  { t: 'Un mot de passe provisoire + « doit changer à la prochaine ouverture »', cat: 'ok', why: 'Le technicien ne connaîtra pas le vrai mot de passe.' },
  { t: 'Donner le provisoire de vive voix, ou par SMS', cat: 'ok', why: 'Pas par un e-mail qui reste dans une boîte.' },
  { t: 'Envoyer le mot de passe par e-mail', cat: 'ko', why: 'L’e-mail reste dans la boîte… et elle ne peut justement pas la lire !' },
  { t: 'Le même provisoire pour tout le monde (Bienvenue1)', cat: 'ko', why: 'Tout le monde le devine : c’est une porte ouverte.' },
  { t: 'Noter les mots de passe des utilisateurs dans un fichier', cat: 'ko', why: 'Le technicien ne doit jamais connaître les vrais mots de passe.' },
];
const reinit = mission({
  id: 'windows-z4-reinit', island: 'windows', zone: 4, n: 2, minutes: 12,
  title: 'Réinitialiser proprement',
  words: ['reinitmdp'],
  variant: () => winVariant(),
  ticket: (v) => ({ from: `${v.user.first} ${v.user.last}`, service: v.svc.name, host: v.host, category: 'Comptes › Accès', subject: 'Mot de passe oublié', message: `Bonjour, je reviens de trois semaines de congés et j’ai complètement oublié mon mot de passe. Vous pouvez m’en donner un nouveau ? (je suis au poste ${v.host})`, short: `Mot de passe provisoire pour ${v.user.first} ${v.user.last}, à changer à la connexion.`, solved: `${v.user.first} se connecte et choisit son mot de passe.` }),
  intro: () => '🧭 Réinitialiser, c’est facile. Le faire PROPREMENT, c’est : un mot de passe provisoire, et l’obligation de le changer tout de suite.',
  schema: (v, st) => sch(v, st, `${v.user.first} ${v.user.last}`, 'mot de passe oublié'),
  kid: () => 'Quand une personne a oublié son mot de passe, on lui en donne un provisoire. On coche « L’utilisateur doit changer le mot de passe à la prochaine ouverture de session ». Ainsi, le technicien ne connaît pas le mot de passe définitif. Avant tout, on vérifie que c’est bien elle qui demande.',
  compare: () => [
    ['🔑', 'Mot de passe provisoire', 'Choisi par le technicien, il ne sert qu’à la première connexion.'],
    ['🔁', '« Doit changer à la prochaine ouverture »', 'Windows oblige à choisir le sien dès la connexion.'],
    ['🕵️', 'Vérifier l’identité', 'Un pirate peut appeler en se faisant passer pour quelqu’un.'],
  ],
  paths: () => [PATHS.aduc, PATHS.adps, { goal: 'Réinitialiser', clic: ['le compte (deux touches)', 'Réinitialiser le mot de passe…', 'provisoire ×2', 'cocher « doit changer »', 'OK'], raccourci: ['PowerShell', 'Set-ADAccountPassword login -Reset -NewPassword (ConvertTo-SecureString "Provisoire-42" -AsPlainText -Force)', 'Set-ADUser login -ChangePasswordAtLogon $true'] }],
  notes: () => ['En PowerShell, ce sont deux commandes : une pour le mot de passe, une pour l’obligation de le changer.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = mkDir(v);
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co', 'co-users'] });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🕵️ Bonne ou mauvaise pratique ?', cats: [{ id: 'ok', label: '✅ Bonne pratique' }, { id: 'ko', label: '⛔ À ne jamais faire' }], items: shuffle(GOOD) }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, v.route === 'clic' ? { aduc: '« Utilisateurs et ordinateurs Active Directory »' } : { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`Trouve ${v.user.first} ${v.user.last} dans ${v.svc.name}, puis son menu › « Réinitialiser le mot de passe… ».`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`Set-ADAccountPassword ${v.user.login} -Reset -NewPassword (ConvertTo-SecureString "Provisoire-42" -AsPlainText -Force)`);
    if (e.type === 'ad-pwd-weak') S.coach('Mot de passe refusé : au moins 7 caractères, 3 sortes, pas le nom de la personne.');
    if (e.type === 'ad-pwd-reset' && e.user.login === v.user.login) S.coach(e.mustChange ? 'Parfait : provisoire + obligation de le changer.' : (e.ps ? `Mot de passe changé. Maintenant l’obligation : Set-ADUser ${v.user.login} -ChangePasswordAtLogon $true` : 'Mot de passe changé… mais tu n’as pas coché « doit changer » !'));
  },
  objectives: [
    { ...toolObj({ clic: 'l’annuaire', rac: 'Windows PowerShell', clicName: 'Utilisateurs et ordinateurs Active Directory', clicApp: 'aduc', racApp: 'ps', racRun: 'powershell' }) },
    { type: 'cmd', text: (v) => `Donne un mot de passe provisoire à ${v.user.login}.`, solution: (v) => (v.route === 'clic' ? 'le compte › Réinitialiser le mot de passe…' : `Set-ADAccountPassword ${v.user.login} -Reset -NewPassword (ConvertTo-SecureString "Provisoire-42" -AsPlainText -Force)`), hints: ['Le provisoire doit respecter les règles (7 caractères, 3 sortes).', (v) => (v.route === 'clic' ? 'Menu du compte › « Réinitialiser le mot de passe… ».' : 'Set-ADAccountPassword … -Reset -NewPassword (ConvertTo-SecureString "…" -AsPlainText -Force)')], done: (e, v, st) => { const ok = e.type === 'ad-pwd-reset' && e.user.login === v.user.login; if (ok) st.reset = true; return ok; } },
    { type: 'cmd', text: 'Oblige-la à le changer à la prochaine ouverture de session.', solution: (v) => (v.route === 'clic' ? 'cocher « L’utilisateur doit changer le mot de passe… »' : `Set-ADUser ${v.user.login} -ChangePasswordAtLogon $true`), hints: ['C’est une case (console) ou -ChangePasswordAtLogon (PowerShell).', (v) => `Set-ADUser ${v.user.login} -ChangePasswordAtLogon $true`], done: (e, v, st) => adEv(e) && !!st.reset && !!U(v.user.login)?.mustChange },
    exObj('sort', 'Range les bonnes et mauvaises pratiques.', 'Vérifier l’identité, provisoire + doit changer, jamais par e-mail.'),
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi cocher « doit changer le mot de passe » ?', options: () => [{ t: 'Pour que le technicien ne connaisse pas le mot de passe définitif', ok: true, f: 'Oui : chacun est seul à connaître son mot de passe.' }, { t: 'Pour que le compte soit plus rapide', f: 'Non.' }, { t: 'C’est obligatoire pour Windows', f: 'Non, c’est une bonne pratique.' }] }],
  lesson: () => ['Réinitialiser : un provisoire qui respecte les règles.', 'Toujours « doit changer à la prochaine ouverture ».', 'Vérifier l’identité, et ne jamais envoyer de mot de passe par e-mail.'],
  flemme: () => 'Réinitialiser + cocher « doit changer ».',
});

// ========== 3. La stratégie de mots de passe ==========
const strategie = mission({
  id: 'windows-z4-strategie', island: 'windows', zone: 4, n: 3, minutes: 11,
  title: 'Les règles du domaine',
  words: ['strategiemdp', 'verrouillage', 'gpo'],
  variant: () => ({ ...winVariant(), pol: { minLen: pick([8, 10, 12]), maxAge: pick([60, 90, 180]), minAge: 1, history: 24, complex: true, lockAt: pick([5, 6, 10]), lockDur: pick([15, 30]), lockWin: 15 } }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Windows › Mots de passe', subject: 'Les règles des mots de passe', message: 'Un utilisateur demande « pourquoi mon mot de passe est refusé ? » et « au bout de combien d’erreurs je suis bloqué ? ». Va lire les règles du domaine, et réponds-lui.', short: 'Lire la stratégie de mots de passe du domaine.', solved: 'Tu connais les règles du domaine.' }),
  intro: () => '🧭 Les règles des mots de passe (longueur, durée, verrouillage) sont dans la GPO « Default Domain Policy ». Elles valent pour tout le domaine.',
  schema: (v, st) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: DOMAIN, depth: 0, kind: 'domain' }, { text: 'Default Domain Policy', depth: 1, kind: 'folder', hl: true }], pcs: [{ name: 'tout le domaine', login: '', state: st.ok ? 'ok' : 'neutral', line: 'mêmes règles pour tous' }] }),
  kid: () => 'La stratégie de mot de passe fixe les règles pour tout le domaine : longueur, durée de vie, verrouillage. Elle se règle dans la GPO « Default Domain Policy ». Un technicien la consulte pour expliquer un refus de mot de passe ou un compte qui se verrouille.',
  compare: () => [
    ['📏', 'Longueur minimale', 'Le nombre de caractères minimum.'],
    ['⏳', 'Durée de vie maximale', 'Au bout de combien de jours Windows oblige à changer.'],
    ['🔢', 'Seuil de verrouillage', 'Combien d’erreurs avant que le compte se bloque.'],
    ['⏲️', 'Durée de verrouillage', 'Combien de temps le compte reste bloqué (sauf si un technicien le débloque).'],
  ],
  paths: () => [PATHS.gpmc, PATHS.adps, { goal: 'Lire les règles', clic: ['Gestion de stratégie de groupe', 'entreprise.local', 'Default Domain Policy', 'onglet Paramètres'], raccourci: ['PowerShell', 'Get-ADDefaultDomainPasswordPolicy'] }],
  notes: () => ['On ne crée PAS une autre GPO pour les mots de passe : c’est la Default Domain Policy qui compte pour les comptes du domaine.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = mkDir(v, { policy: v.pol });
    const gpos = GPO_DEFAULTS(dir); gpos[0].computer.pwd = v.pol;
    const srv = dcServer(v, S, { dir, gpos, apps: ['gpmc', 'ps'], open: ['co'] });
    const ex = exercises(S, [{ id: 'read', kind: 'ask', title: '📏 Les règles du domaine', questions: [
      { q: 'Longueur minimale (caractères) :', a: [String(v.pol.minLen)], ph: 'un nombre', why: 'Longueur minimale du mot de passe (MinPasswordLength).', ok: 'Un mot de passe plus court est refusé.' },
      { q: 'Il faut changer de mot de passe tous les … jours :', a: [String(v.pol.maxAge)], ph: 'un nombre', why: 'Durée de vie maximale (MaxPasswordAge).', ok: 'Après, Windows oblige à en choisir un nouveau.' },
      { q: 'Nombre d’erreurs avant verrouillage :', a: [String(v.pol.lockAt)], ph: 'un nombre', why: 'Seuil de verrouillage du compte (LockoutThreshold).', ok: 'C’est ce qui protège contre les pirates qui essaient au hasard.' },
      { q: 'Le compte reste verrouillé … minutes :', a: [String(v.pol.lockDur)], ph: 'un nombre', why: 'Durée de verrouillage (LockoutDuration).', ok: 'Après, il se débloque tout seul.' }] },
      { id: 'pw', kind: 'choose', title: '🔐 Accepté ?', questions: [{ q: `Avec ces règles, « Soleil26! » (9 caractères) est-il accepté ?`, options: v.pol.minLen <= 9 ? [{ t: 'Oui', ok: true, f: `9 ≥ ${v.pol.minLen} et 4 sortes de caractères.` }, { t: 'Non', f: `Si : 9 caractères suffisent (minimum ${v.pol.minLen}).` }] : [{ t: 'Non, trop court', ok: true, f: `Il faut ${v.pol.minLen} caractères minimum.` }, { t: 'Oui', f: `Non : minimum ${v.pol.minLen} caractères.` }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, v.route === 'clic' ? { gpmc: '« Gestion de stratégie de groupe »' } : { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'gpmc') S.coach('Sous entreprise.local, touche « Default Domain Policy », puis l’onglet « Paramètres ».');
    if (e.type === 'app-open' && e.id === 'ps') S.coach('Get-ADDefaultDomainPasswordPolicy');
    if ((e.type === 'gp-tab' && e.tab === 'Paramètres' && e.gpo?.id === 'ddp') || e.type === 'ps-pwdpolicy') { st.ok = true; S.coach('Voici les règles. Réponds sous le serveur.'); }
  },
  objectives: [
    toolObj({ clic: 'la console des GPO', rac: 'Windows PowerShell', clicName: 'Gestion de stratégie de groupe', clicApp: 'gpmc', racApp: 'ps', racRun: 'powershell' }),
    { type: 'cmd', text: 'Affiche la stratégie de mots de passe du domaine.', solution: (v) => (v.route === 'clic' ? 'Default Domain Policy › onglet Paramètres' : 'Get-ADDefaultDomainPasswordPolicy'), hints: [(v) => (v.route === 'clic' ? 'C’est la GPO liée au domaine.' : 'Get-AD… DefaultDomain… PasswordPolicy'), (v) => (v.route === 'clic' ? 'Default Domain Policy › onglet « Paramètres ».' : 'Get-ADDefaultDomainPasswordPolicy')], done: (e) => (e.type === 'gp-tab' && e.tab === 'Paramètres' && e.gpo?.id === 'ddp') || e.type === 'ps-pwdpolicy' },
    exObj('read', 'Écris les quatre règles.', (v) => `${v.pol.minLen} caractères · ${v.pol.maxAge} jours · ${v.pol.lockAt} erreurs · ${v.pol.lockDur} minutes`),
    exObj('pw', 'Réponds : ce mot de passe est-il accepté ?', 'Compare sa longueur à la longueur minimale.'),
  ],
  quizzes: [{ after: 2, q: () => 'Où modifie-t-on ces règles ?', options: () => [{ t: 'Dans la Default Domain Policy (Configuration ordinateur › Stratégies de comptes)', ok: true, f: 'Oui, et seulement là pour les comptes du domaine.' }, { t: 'Dans les propriétés de chaque utilisateur', f: 'Non : la règle est la même pour tout le domaine.' }, { t: 'Sur chaque PC', f: 'Non : c’est le domaine qui décide.' }] }],
  lesson: () => ['Les règles des mots de passe : Default Domain Policy.', 'Longueur, durée de vie, complexité, verrouillage.', 'PowerShell : Get-ADDefaultDomainPasswordPolicy.'],
  flemme: () => 'Get-ADDefaultDomainPasswordPolicy',
});

// ========== 4. Qui verrouille ? (4740) ==========
const qui = mission({
  id: 'windows-z4-4740', island: 'windows', zone: 4, n: 4, minutes: 13,
  title: 'D’où viennent les erreurs ?',
  words: ['verrouillage', 'id4740'],
  variant: () => { const v = winVariant(); return { ...v, caller: `PC-${v.svc.code}-${String(rint(30, 45))}` }; },
  ticket: (v) => ({ from: `${v.user.first} ${v.user.last}`, service: v.svc.name, host: v.host, category: 'Comptes › Accès', subject: 'Bloquée alors que je n’ai rien fait !', message: `Bonjour, mon compte est verrouillé, mais je n’ai fait AUCUNE erreur de mot de passe ce matin, promis ! Je suis sur mon PC habituel ${v.host}.`, short: 'Trouver de quel ordinateur viennent les erreurs (événement 4740).', solved: 'Tu as trouvé le PC qui envoie les mauvais mots de passe.' }),
  intro: () => '🧭 Quand un compte se verrouille, le contrôleur de domaine l’écrit dans son journal Sécurité : événement 4740, avec le nom de l’ordinateur d’où venaient les erreurs.',
  schema: (v, st) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: 'Journal Sécurité', depth: 0, kind: 'folder' }, { text: '4740 : compte verrouillé', depth: 1, kind: 'folder', hl: true }], pcs: [{ name: v.host, login: v.user.login, state: 'neutral', line: 'son PC (innocent ?)' }, { name: st.ok ? v.caller : '???', login: v.user.login, state: st.ok ? 'bad' : 'neutral', line: st.ok ? 'le coupable' : 'à trouver' }] }),
  kid: () => 'Quand un compte se verrouille sans arrêt, un appareil envoie un ancien mot de passe quelque part. Le contrôleur de domaine note chaque verrouillage dans son journal Sécurité, avec le nom de l’ordinateur concerné. C’est là qu’on trouve d’où vient le problème.',
  compare: () => [
    ['📓', 'Journal Sécurité', 'Dans eventvwr.msc, sur le contrôleur de domaine.'],
    ['4625', 'Échec d’ouverture de session', 'Un mauvais mot de passe.'],
    ['4740', 'Compte verrouillé', 'Avec « Nom de l’ordinateur appelant » : d’où venaient les erreurs.'],
  ],
  paths: () => [PATHS.eventvwr, { goal: 'Trouver le 4740', clic: ['Journaux Windows › Sécurité', 'Filtrer le journal actuel…', '4740', 'OK', 'lire « Nom de l’ordinateur appelant »'], raccourci: ['même chemin dans la console'] }],
  notes: () => ['Le coupable est souvent un vieil appareil qui garde l’ANCIEN mot de passe : un autre PC resté connecté, un téléphone, un lecteur réseau…'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = mkDir(v, { locked: true });
    const me = v.user.login, o = v.people;
    const list = [{ id: 4624, user: o[0].login, pc: `PC-${v.svc.code}-02`, min: 95 }, { id: 4624, user: me, pc: v.host, min: 80 }, { id: 4625, user: o[1].login, pc: `PC-${v.svc.code}-05`, min: 60 }, { id: 4624, user: o[1].login, pc: `PC-${v.svc.code}-05`, min: 59 }];
    for (let i = 0; i < 5; i++) list.push({ id: 4625, user: me, pc: v.caller, min: 30 - i * 2 });
    list.push({ id: 4740, user: me, pc: v.caller, min: 21 }, { id: 4624, user: o[2].login, pc: `PC-${v.svc.code}-11`, min: 10 }, { id: 4740, user: o[0].login, pc: `PC-${v.svc.code}-02`, min: 140 });
    const srv = dcServer(v, S, { dir, logs: { Sécurité: secLog(list), Système: [], Application: [] }, apps: ['eventvwr', 'aduc'] });
    const ex = exercises(S, [{ id: 'who', kind: 'ask', title: '📓 Le journal Sécurité', questions: [
      { q: `L’ordinateur d’où venaient les erreurs pour ${me} :`, a: [v.caller], ph: 'PC-…', why: `Événement 4740 de ${me} › « Nom de l’ordinateur appelant ».`, ok: `Ce n’est pas ${v.host} : ${v.user.first} disait vrai !` }] },
      { id: 'next', kind: 'choose', title: '🔧 Et maintenant ?', questions: [{ q: 'Que faire en premier ?', options: [{ t: `Aller voir ${v.caller} : une session ou un lecteur réseau avec l’ancien mot de passe`, ok: true, f: 'Oui : sinon le compte se re-verrouillera dans quelques minutes.' }, { t: 'Juste déverrouiller le compte', f: 'Il se re-verrouillera : l’appareil coupable continue d’envoyer l’ancien mot de passe.' }, { t: 'Supprimer le compte', f: 'Beaucoup trop !' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { eventvwr: 'l’Observateur d’événements' })) return;
    if (e.type === 'app-open' && e.id === 'eventvwr') S.coach('Journaux Windows › Sécurité. Il y a beaucoup de lignes : filtre sur l’ID 4740.');
    if (e.type === 'ev-filter' && (e.ids || []).includes(4740)) S.coach('Touche la ligne de ' + v.user.login + ' : lis « Nom de l’ordinateur appelant ».');
    if (e.type === 'ev-select' && e.ev.id === 4740 && e.ev.user === v.user.login) { st.ok = true; S.coach('Trouvé. Écris-le sous le serveur.'); }
    if (e.type === 'ev-select' && e.ev.id === 4740 && e.ev.user !== v.user.login) S.coach('Ce verrouillage concerne quelqu’un d’autre. Regarde le « Nom du compte ».');
  },
  objectives: [
    openObj('eventvwr', 'l’Observateur d’événements', PATHS.eventvwr),
    { text: 'Filtre le journal Sécurité sur l’ID 4740.', solution: 'Sécurité › Filtrer le journal actuel… › 4740 › OK', hints: ['Journaux Windows › Sécurité.', '« Filtrer le journal actuel… », puis 4740.'], done: (e) => e.type === 'ev-filter' && (e.ids || []).includes(4740) },
    { text: (v) => `Ouvre le verrouillage de ${v.user.login}.`, solution: 'Touche la bonne ligne, lis le détail en bas.', hints: ['Il y a deux verrouillages : vérifie le nom du compte.'], done: (e, v) => e.type === 'ev-select' && e.ev.id === 4740 && e.ev.user === v.user.login },
    exObj('who', 'Écris le nom de l’ordinateur coupable.', (v) => v.caller),
    exObj('next', 'Que faire ensuite ?', 'Corriger l’appareil coupable avant de déverrouiller.'),
  ],
  quizzes: [{ after: 3, q: () => 'Sur quel serveur lit-on les événements 4740 ?', options: () => [{ t: 'Sur le contrôleur de domaine', ok: true, f: 'Oui : c’est lui qui verrouille les comptes.' }, { t: 'Sur le PC de l’utilisateur', f: 'Non : le PC ne sait pas qui a verrouillé.' }, { t: 'Sur la box', f: 'Non.' }] }],
  lesson: () => ['Journal Sécurité du contrôleur : 4625 = échec, 4740 = verrouillé.', '« Nom de l’ordinateur appelant » = d’où venaient les erreurs.', 'On corrige l’appareil coupable, puis on déverrouille.'],
  flemme: () => 'eventvwr › Sécurité › filtre 4740 › « ordinateur appelant ».',
});

// ========== 5. Le compte de service ==========
const service = mission({
  id: 'windows-z4-service', island: 'windows', zone: 4, n: 5, minutes: 11,
  title: 'La sauvegarde ne tourne plus',
  words: ['comptesvc', 'strategiemdp'],
  variant: () => ({ ...winVariant(), svcAcc: pick(['svc.sauvegarde', 'svc.backup', 'svc.save']) }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Windows › Comptes de service', subject: 'Sauvegarde en échec', message: `La sauvegarde de cette nuit a échoué : « Échec d’ouverture de session pour ${v.svcAcc} : le mot de passe a expiré ». C’est un compte de SERVICE (utilisé par un logiciel, pas par une personne). Fais en sorte que son mot de passe n’expire plus. Le mot de passe lui-même ne change pas (il est noté dans le gestionnaire de mots de passe).`, short: `${v.svcAcc} : le mot de passe n’expire jamais, et pas de changement obligatoire.`, solved: 'La sauvegarde repart.' }),
  intro: () => '🧭 Un logiciel ne sait pas changer son mot de passe tout seul. Pour un compte de service, on coche « Le mot de passe n’expire jamais »… et on lui donne un mot de passe très long.',
  schema: (v, st) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: 'Entreprise', depth: 0, kind: 'ou' }, { text: 'Comptes de service', depth: 1, kind: 'ou' }, { text: v.svcAcc, depth: 2, kind: 'user', hl: st.ok ? null : 'bad' }], pcs: [{ name: 'SRV-SAUVEGARDE', login: v.svcAcc, state: st.ok ? 'ok' : 'bad', line: st.ok ? 'sauvegarde OK ✓' : 'mot de passe expiré' }] }),
  kid: () => 'Un compte de service est utilisé par un logiciel, pas par une personne. Si son mot de passe expire, le logiciel ne peut pas en choisir un autre et s’arrête. C’est une cause classique de sauvegarde ou de scan qui tombe en panne d’un jour à l’autre.',
  compare: () => [
    ['🤖', 'Compte de service', 'Un compte utilisé par un logiciel (sauvegarde, scanner…).'],
    ['♾️', 'N’expire jamais', 'Le mot de passe reste valable : le logiciel continue de marcher.'],
    ['🔐', 'En échange', 'Un mot de passe très long (20 caractères ou plus), gardé dans un gestionnaire de mots de passe.'],
  ],
  paths: () => [PATHS.aduc, PATHS.adps, { goal: 'N’expire jamais', clic: ['Comptes de service › le compte', 'Propriétés › onglet Compte', 'cocher « Le mot de passe n’expire jamais »', 'décocher « doit changer »', 'OK'], raccourci: ['PowerShell', 'Set-ADUser COMPTE -PasswordNeverExpires $true -ChangePasswordAtLogon $false'] }],
  notes: () => ['Search-ADAccount -PasswordNeverExpires liste tous les comptes réglés comme ça : à surveiller.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const acc = { id: 'svc', parent: 'ou-svc', first: '', last: '', name: v.svcAcc, login: v.svcAcc, desc: 'Compte de service — ne pas supprimer', mustChange: true, memberOf: [] };
    const dir = mkDir(v, { extra: [acc] });
    dir.nodes.push({ id: 'ou-svc', kind: 'ou', name: 'Comptes de service', parent: 'co', protected: true });
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co'] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🤖 Compte de service', questions: [
      { q: 'Quel mot de passe pour un compte de service qui n’expire jamais ?', options: [{ t: 'Très long (20+ caractères) et gardé dans un gestionnaire de mots de passe', ok: true, f: 'Oui : il ne change jamais, donc il doit être impossible à deviner.' }, { t: 'Le même que l’administrateur', f: 'Jamais ! Un mot de passe par compte.' }, { t: 'Le nom du logiciel', f: 'Bien trop facile à deviner.' }] },
      { q: 'Ce réglage, on le met…', options: [{ t: 'Seulement aux comptes de service', ok: true, f: 'Oui : les personnes, elles, changent leur mot de passe.' }, { t: 'À tout le monde, c’est plus simple', f: 'Non : ce serait affaiblir tout le domaine.' }, { t: 'Aux administrateurs', f: 'Surtout pas : ce sont les comptes les plus visés.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, v.route === 'clic' ? { aduc: '« Utilisateurs et ordinateurs Active Directory »' } : { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`Entreprise › Comptes de service › ${v.svcAcc} › Propriétés › onglet « Compte ».`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`Set-ADUser ${v.svcAcc} -PasswordNeverExpires $true -ChangePasswordAtLogon $false`);
    if (adEv(e)) { const u = U(v.svcAcc); if (u?.neverExpires && !u.mustChange && !st.ok) { st.ok = true; S.coach('La sauvegarde pourra se connecter cette nuit ✓.'); } }
  },
  objectives: [
    toolObj({ clic: 'l’annuaire', rac: 'Windows PowerShell', clicName: 'Utilisateurs et ordinateurs Active Directory', clicApp: 'aduc', racApp: 'ps', racRun: 'powershell' }),
    { type: 'cmd', text: (v) => `${v.svcAcc} : « Le mot de passe n’expire jamais ».`, solution: (v) => (v.route === 'clic' ? 'Propriétés › Compte › cocher « Le mot de passe n’expire jamais »' : `Set-ADUser ${v.svcAcc} -PasswordNeverExpires $true`), hints: ['Onglet « Compte » (console) ou -PasswordNeverExpires (PowerShell).', (v) => `Set-ADUser ${v.svcAcc} -PasswordNeverExpires $true`], done: (e, v) => adEv(e) && !!U(v.svcAcc)?.neverExpires },
    { type: 'cmd', text: 'Et pas de changement obligatoire.', solution: (v) => (v.route === 'clic' ? 'décocher « doit changer le mot de passe »' : `Set-ADUser ${v.svcAcc} -ChangePasswordAtLogon $false`), hints: ['Un logiciel ne sait pas changer de mot de passe.', (v) => `-ChangePasswordAtLogon $false`], done: (e, v) => adEv(e) && !!U(v.svcAcc) && !U(v.svcAcc).mustChange },
    exObj('q', 'Réponds aux questions.', 'Long mot de passe dans un gestionnaire ; seulement pour les comptes de service.'),
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi la sauvegarde a-t-elle échoué ?', options: () => [{ t: 'Le mot de passe du compte a expiré, et le logiciel ne sait pas le changer', ok: true, f: 'Oui.' }, { t: 'Le disque est plein', f: 'Pas ici : le message parle du mot de passe.' }, { t: 'Le serveur est éteint', f: 'Non.' }] }],
  lesson: () => ['Compte de service = utilisé par un logiciel.', '« N’expire jamais » + pas de changement obligatoire.', 'En échange : mot de passe très long, dans un gestionnaire de mots de passe.'],
  flemme: () => 'Set-ADUser svc -PasswordNeverExpires $true -ChangePasswordAtLogon $false',
});

// ========== 6. 👑 Boss : verrouillé toutes les 10 minutes ==========
const CAUSES = [
  { pc: 'PC-REUNION-02', what: 'session', fix: 'Fermer la session restée ouverte sur le PC de la salle de réunion (elle utilise l’ancien mot de passe)', bad: ['Changer encore son mot de passe', 'Augmenter le seuil de verrouillage à 1000'] },
  { pc: 'SRV-WIFI', what: 'wifi', fix: 'Mettre le nouveau mot de passe dans le Wi-Fi de son téléphone (il se connecte avec l’ancien)', bad: ['Changer encore son mot de passe', 'Désactiver le verrouillage pour tout le monde'] },
];
const boss = mission({
  id: 'windows-z4-boss', island: 'windows', zone: 4, n: 9, boss: true, minutes: 16,
  title: 'Verrouillé toutes les 10 minutes',
  words: ['verrouillage', 'id4740'],
  variant: () => ({ ...winVariant(), cause: pick(CAUSES) }),
  ticket: (v) => ({ from: `${v.user.first} ${v.user.last}`, service: v.svc.name, host: v.host, category: 'Comptes › Accès', subject: 'Bloqué EN BOUCLE !!!', message: `J’ai changé mon mot de passe hier comme Windows le demandait. Depuis, mon compte se bloque toutes les 10 minutes ! On me débloque, et 10 minutes après ça recommence. Aidez-moi !`, short: 'Trouver la cause du verrouillage en boucle, puis débloquer.', solved: `${v.user.first} n’est plus bloqué.` }),
  intro: () => '👑 Le boss des mots de passe : un verrouillage qui revient sans cesse. Débloquer ne suffit pas : il faut trouver le coupable.',
  schema: (v, st) => sch(v, st, `${v.user.first} ${v.user.last} 🔒`, 'verrouillé en boucle'),
  kid: () => 'Déverrouiller le compte ne suffit pas si un appareil continue d’envoyer l’ancien mot de passe : il se verrouille à nouveau quelques minutes après. On cherche d’abord l’appareil avec l’événement 4740, on corrige, puis on déverrouille.',
  compare: () => [
    ['📓', 'Événement 4740', 'Il donne l’ordinateur d’où viennent les mauvais mots de passe.'],
    ['🔓', 'Déverrouiller', 'Après avoir trouvé la cause.'],
    ['📱', 'Les coupables classiques', 'Ancienne session, téléphone (Wi-Fi, mails), lecteur réseau, tâche planifiée.'],
  ],
  paths: () => [PATHS.eventvwr, PATHS.aduc, PATHS.adps],
  notes: () => ['SRV-WIFI est le serveur qui vérifie les mots de passe du Wi-Fi d’entreprise : si c’est lui l’appelant, c’est un appareil en Wi-Fi.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = mkDir(v, { locked: true });
    const me = v.user.login, list = [];
    for (let k = 0; k < 4; k++) { const t = 70 - k * 12; for (let i = 0; i < 3; i++) list.push({ id: 4625, user: me, pc: v.cause.pc, min: t + i }); list.push({ id: 4740, user: me, pc: v.cause.pc, min: t - 1 }); if (k < 3) list.push({ id: 4767, user: me, pc: 'SRV-DC01', min: t - 4 }); }
    list.push({ id: 4624, user: me, pc: v.host, min: 75 }, { id: 4624, user: v.people[0].login, pc: `PC-${v.svc.code}-03`, min: 50 });
    const srv = dcServer(v, S, { dir, logs: { Sécurité: secLog(list), Système: [], Application: [] }, apps: ['eventvwr', 'aduc', 'ps'] });
    const ex = exercises(S, [
      { id: 'who', kind: 'ask', title: '📓 Le coupable', questions: [{ q: 'L’ordinateur appelant des verrouillages :', a: [v.cause.pc], ph: '…', why: 'Filtre 4740 › « Nom de l’ordinateur appelant ».', ok: 'Toujours le même : c’est lui.' }] },
      { id: 'fix', kind: 'choose', title: '🔧 La vraie solution', questions: [{ q: 'Que faut-il faire pour que ça s’arrête ?', options: shuffle([{ t: v.cause.fix, ok: true, f: 'Oui : on arrête la source des mauvais mots de passe.' }, ...v.cause.bad.map((t) => ({ t, f: 'Non : l’appareil coupable continuerait avec l’ancien mot de passe (ou on affaiblirait la sécurité).' }))]) }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'ev-filter' && (e.ids || []).includes(4740)) S.coach('Plusieurs verrouillages, toujours depuis le même ordinateur ?');
    if ((e.type === 'ad-unlocked' || (e.type === 'ad-user-saved' && e.unlocked) || (e.type === 'ad-pwd-reset' && e.unlocked)) && !st.found) S.coach('Débloqué… mais sans trouver la cause, ça recommencera dans 10 minutes !');
    if (e.type === 'ex-done' && e.id === 'who') st.found = true;
  },
  objectives: [
    { text: 'Trouve d’où viennent les verrouillages (événement 4740).', solution: 'Observateur › Sécurité › filtre 4740 › Nom de l’ordinateur appelant', hints: ['L’Observateur d’événements, journal Sécurité.', 'Filtre sur 4740.'], done: (e, v) => e.type === 'ev-select' && e.ev.id === 4740 && e.ev.user === v.user.login },
    exObj('who', 'Écris le nom de l’ordinateur appelant.', (v) => v.cause.pc),
    exObj('fix', 'Choisis la vraie solution.', (v) => v.cause.fix),
    { text: (v) => `Déverrouille le compte de ${v.user.login}.`, solution: (v) => `Propriétés › Compte › Déverrouiller (ou Unlock-ADAccount ${v.user.login})`, hints: ['Onglet « Compte » : la case « Déverrouiller le compte ».', (v) => `Unlock-ADAccount ${v.user.login}`], done: (e, v) => adEv(e) && U(v.user.login) && !U(v.user.login).locked },
  ],
  quizzes: [{ after: 4, q: () => 'Quel est le réflexe face à un verrouillage qui revient ?', options: () => [{ t: 'Lire le 4740 pour trouver l’appareil qui garde l’ancien mot de passe', ok: true, f: 'Oui : c’est LA méthode.' }, { t: 'Débloquer toutes les 10 minutes', f: 'Épuisant… et ça ne règle rien.' }, { t: 'Désactiver le verrouillage', f: 'Ce serait ouvrir la porte aux pirates.' }] }],
  lesson: () => ['Verrouillage en boucle = un appareil garde l’ancien mot de passe.', '4740 › ordinateur appelant = le coupable.', 'On corrige l’appareil, PUIS on déverrouille.'],
  flemme: () => '4740 › ordinateur appelant › corriger › déverrouiller.',
});

export const WINDOWS_Z4 = [reinit, strategie, qui, service, boss];
