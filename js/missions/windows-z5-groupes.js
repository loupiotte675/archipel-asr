// Île Windows & GPO · Zone 5 · OU et groupes : étendues (global / domaine local), AGDLP, qui a vraiment accès,
// délégation de contrôle, et le boss « nouveau projet ». (La mission 1 « le nouveau service » est windows-ou-groupes.js.)
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { deskCoach, viaOk, PATHS } from './common.js';
import { SAM, DOMAIN, SERVICES, winVariant, dcServer, baseDir, people, shuffle } from './windows-common.js';
import { h, pick } from '../ui.js';

const low = (s) => String(s || '').toLowerCase();
const SRV = () => 'Serveur SRV-DC01 · tu pars du bureau du serveur';
const GROUPS_DN = 'OU=Groupes,OU=Entreprise,DC=entreprise,DC=local';
const RESET = 'Réinitialiser les mots de passe utilisateur et forcer le changement de mot de passe à la prochaine ouverture de session';
const READ = 'Lire toutes les informations sur l’utilisateur';
const MEMBERS = 'Modifier l’appartenance d’un groupe';
const SHARES = ['PROJETS', 'ARCHIVES', 'DEVIS', 'PLANNING', 'QUALITE'];
const W = { dir: null };
const G = (name) => W.dir?.nodes.find((n) => n.kind === 'group' && low(n.name) === low(name));
const inG = (child, parent) => !!G(child) && !!G(parent) && (G(child).memberOf || []).includes(G(parent).id);
const adEv = (e) => /^(ad-|ps-)/.test(e.type);
const exObj = (id, text, solution, hints) => ({ text, solution, hints: hints || ['Chaque erreur affiche une explication : lis-la.', 'Relis ce que tu as vu sur le serveur.'], done: (e) => e.type === 'ex-done' && e.id === id });
const toolObj = (o) => ({
  text: (v) => (v.route === 'clic' ? `Ouvre ${o.clic} en cliquant (Gestionnaire de serveur › Outils).` : `Ouvre ${o.rac} avec le raccourci ⊞ Windows + R.`),
  solution: (v) => (v.route === 'clic' ? `Outils › ${o.clicName}` : `⊞ + R › ${o.racRun} › OK`),
  hints: [(v) => (v.route === 'clic' ? 'Le menu « Outils », en haut à droite du Gestionnaire de serveur.' : 'Touche « ⊞ Windows » puis « R ».'), (v) => (v.route === 'clic' ? `Outils › ${o.clicName}` : `Tape ${o.racRun}, puis OK.`)],
  done: (e, v) => e.type === 'app-open' && e.id === (v.route === 'clic' ? o.clicApp : o.racApp) && viaOk(e.via, v.route),
});
const ADUC_PS = { clic: 'l’annuaire', rac: 'Windows PowerShell', clicName: 'Utilisateurs et ordinateurs Active Directory', clicApp: 'aduc', racApp: 'ps', racRun: 'powershell' };
const ADUC_BOTH = { clic: 'l’annuaire', rac: 'l’annuaire', clicName: 'Utilisateurs et ordinateurs Active Directory', clicApp: 'aduc', racApp: 'aduc', racRun: 'dsa.msc' };
const coachTool = (e, v, st, S, both) => deskCoach(e, v, st, S, v.route === 'clic' || both ? { aduc: '« Utilisateurs et ordinateurs Active Directory »' } : { ps: 'Windows PowerShell' });

// Deux services, trois personnes chacun, leurs groupes globaux. more = groupes en plus.
function wv() {
  const v = winVariant();
  const [a, b] = shuffle(SERVICES.slice(0, 5)).slice(0, 2);
  const ps = people(7);
  return { ...v, sa: a, sb: b, pa: ps.slice(0, 3), pb: ps.slice(3, 6), solo: ps[6], share: pick(SHARES) };
}
function world(v, { groups = [], ggMembers = true, extraUsers = [] } = {}) {
  const users = [...v.pa.map((p, i) => ({ id: `a${i}`, parent: `ou-${v.sa.code}`, ...p, memberOf: ggMembers ? ['gg-a'] : [] })), ...v.pb.map((p, i) => ({ id: `b${i}`, parent: `ou-${v.sb.code}`, ...p, memberOf: ggMembers ? ['gg-b'] : [] })), ...extraUsers];
  const dir = baseDir(v, { services: [v.sa, v.sb], users, groups: [{ id: 'gg-a', name: `GG_${v.sa.code}`, desc: `Tout le service ${v.sa.name}` }, { id: 'gg-b', name: `GG_${v.sb.code}`, desc: `Tout le service ${v.sb.name}` }, ...groups] });
  W.dir = dir;
  return dir;
}
const sch = (v, st, extra = []) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: 'Entreprise › Groupes', depth: 0, kind: 'ou' }, { text: `GG_${v.sa.code}`, depth: 1, kind: 'group' }, ...extra], pcs: [{ name: `\\\\SRV-FS01\\${v.share}`, login: '', state: st.ok ? 'ok' : 'neutral', line: st.ok ? 'accès réglé ✓' : 'à régler' }] });

// ========== 2. Global ou domaine local ? ==========
const etendues = mission({
  id: 'windows-z5-etendues', island: 'windows', zone: 5, n: 2, minutes: 12,
  title: 'Global ou domaine local ?',
  words: ['groupe', 'gg', 'dl', 'etendue'],
  variant: () => wv(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Comptes › Groupes', subject: `Nouveau dossier partagé ${v.share}`, message: `On ouvre le dossier partagé \\\\SRV-FS01\\${v.share}. Prépare les deux groupes, dans l’OU « Groupes » :\n• le groupe GLOBAL des personnes du service ${v.sa.name} (règle de nom : GG_ + code du service, ici ${v.sa.code}) ;\n• le groupe de DOMAINE LOCAL qui portera le droit « modifier » sur le dossier (règle : DL_ + nom du dossier + _RW).`, short: `Créer GG_${v.sa.code} (globale) et DL_${v.share}_RW (domaine local) dans « Groupes ».`, solved: 'Les deux groupes sont prêts.' }),
  intro: () => '🧭 Deux sortes de groupes : le groupe GLOBAL rassemble des PERSONNES (un service). Le groupe de DOMAINE LOCAL porte un DROIT sur une ressource (un dossier, une imprimante).',
  schema: (v, st) => sch(v, st, [{ text: `DL_${v.share}_RW`, depth: 1, kind: 'group', hl: st.ok ? null : 'bad' }]),
  kid: () => 'Dans Active Directory, un groupe a une étendue, qui dit à quoi il sert. Le groupe global rassemble des personnes. Le groupe de domaine local porte un droit sur une ressource, comme un dossier. On met le premier dans le second. Attention au type : un groupe de distribution ne donne aucun droit.',
  compare: () => [
    ['👥', 'Globale (GG_)', 'Les personnes : un service, une équipe.'],
    ['🔑', 'Domaine local (DL_)', 'Un droit sur une ressource : « modifier le dossier Projets ».'],
    ['🌍', 'Universelle', 'Pour plusieurs domaines d’une même forêt (rare dans une PME).'],
    ['📧', 'Distribution', 'Juste une liste d’e-mails : elle ne donne AUCUN droit.'],
  ],
  paths: () => [PATHS.aduc, PATHS.adps, { goal: 'Créer un groupe', clic: ['OU Groupes', 'Nouveau › Groupe', 'nom', 'Étendue : Globale ou Domaine local', 'Type : Sécurité', 'OK'], raccourci: ['PowerShell', `New-ADGroup -Name … -GroupScope Global|DomainLocal -GroupCategory Security -Path "${GROUPS_DN}"`] }],
  notes: () => ['Type « Sécurité » pour donner des droits. « Distribution » ne sert qu’aux listes d’e-mails.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = world(v, { ggMembers: false });
    dir.nodes = dir.nodes.filter((n) => n.id !== 'gg-a');
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co', 'co-groups'] });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🧺 Quelle étendue ?', cats: [{ id: 'g', label: '👥 Globale' }, { id: 'dl', label: '🔑 Domaine local' }, { id: 'd', label: '📧 Distribution' }], items: shuffle([
      { t: `Tous les comptables`, cat: 'g', why: 'Des personnes d’un service : groupe global.' },
      { t: 'L’équipe du projet Alpha', cat: 'g', why: 'Des personnes : global.' },
      { t: 'Lire le dossier Archives', cat: 'dl', why: 'Un droit sur une ressource : domaine local.' },
      { t: 'Imprimer sur l’imprimante couleur', cat: 'dl', why: 'Un droit sur une ressource : domaine local.' },
      { t: 'La liste « newsletter » (juste des e-mails)', cat: 'd', why: 'Aucun droit, juste des e-mails : distribution.' },
    ]) }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coachTool(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach('Entreprise › Groupes, puis son menu › Nouveau › Groupe.');
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`New-ADGroup -Name GG_${v.sa.code} -GroupScope Global -GroupCategory Security -Path "${GROUPS_DN}"`);
    if (e.type === 'ad-group-created') {
      const g = e.group, wantDL = low(g.name) === low(`DL_${v.share}_RW`), wantGG = low(g.name) === low(`GG_${v.sa.code}`);
      if (g.parent !== 'co-groups') S.coach('Ce groupe n’est pas dans l’OU « Groupes ». Range-le avec les autres (menu › Déplacer…).');
      else if (wantGG && g.scope !== 'Globale') S.coach(`${g.name} rassemble des personnes : il doit être GLOBAL. Supprime-le (menu › Supprimer, ou Remove-ADGroup ${g.name}) et recommence.`);
      else if (wantDL && g.scope !== 'Domaine local') S.coach(`${g.name} porte un droit : il doit être de DOMAINE LOCAL. Supprime-le (menu › Supprimer, ou Remove-ADGroup ${g.name}) et recommence.`);
      else if (g.gtype === 'Distribution') S.coach('Distribution ne donne aucun droit : il faut « Sécurité ».');
      else if (wantGG || wantDL) S.coach('Bien rangé, bonne étendue ✓');
      else S.coach('Ce nom ne suit pas la règle du ticket. Relis-la.');
    }
    st.ok = ok(v, 'gg') && ok(v, 'dl');
  },
  objectives: [
    toolObj(ADUC_PS),
    { type: 'cmd', text: (v) => `Crée le groupe GLOBAL du service ${v.sa.name}.`, solution: (v) => (v.route === 'clic' ? `Groupes › Nouveau › Groupe › GG_${v.sa.code} › Globale › Sécurité` : `New-ADGroup -Name GG_${v.sa.code} -GroupScope Global -GroupCategory Security -Path "${GROUPS_DN}"`), hints: ['Règle : GG_ + code du service.', 'Étendue « Globale », type « Sécurité », dans l’OU Groupes.'], done: (e, v) => adEv(e) && ok(v, 'gg') },
    { type: 'cmd', text: (v) => `Crée le groupe de DOMAINE LOCAL du dossier ${v.share}.`, solution: (v) => (v.route === 'clic' ? `Groupes › Nouveau › Groupe › DL_${v.share}_RW › Domaine local` : `New-ADGroup -Name DL_${v.share}_RW -GroupScope DomainLocal -GroupCategory Security -Path "${GROUPS_DN}"`), hints: ['Règle : DL_ + dossier + _RW.', (v) => (v.route === 'clic' ? 'Étendue « Domaine local ».' : '-GroupScope DomainLocal')], done: (e, v) => adEv(e) && ok(v, 'dl') },
    exObj('sort', 'Range chaque besoin dans la bonne étendue.', 'Personnes = globale ; droit = domaine local ; e-mails = distribution.'),
  ],
  quizzes: [{ after: 3, q: () => 'Un groupe « Distribution » peut-il donner le droit d’ouvrir un dossier ?', options: () => [{ t: 'Non, il sert seulement aux e-mails', ok: true, f: 'Exact : pour des droits, il faut « Sécurité ».' }, { t: 'Oui', f: 'Non : seul un groupe de sécurité donne des droits.' }, { t: 'Seulement s’il est universel', f: 'Non.' }] }],
  lesson: () => ['GG_ (globale) = des personnes.', 'DL_ (domaine local) = un droit sur une ressource.', 'Type « Sécurité » pour les droits ; « Distribution » = e-mails seulement.'],
  flemme: () => 'New-ADGroup -Name … -GroupScope Global|DomainLocal -GroupCategory Security -Path "OU=Groupes,…"',
});
function ok(v, which) {
  const g = which === 'gg' ? G(`GG_${v.sa.code}`) : G(`DL_${v.share}_RW`);
  return !!g && g.parent === 'co-groups' && g.scope === (which === 'gg' ? 'Globale' : 'Domaine local') && g.gtype !== 'Distribution';
}

// ========== 3. AGDLP ==========
const agdlp = mission({
  id: 'windows-z5-agdlp', island: 'windows', zone: 5, n: 3, minutes: 12,
  title: 'La règle AGDLP',
  words: ['agdlp', 'gg', 'dl'],
  variant: () => wv(),
  ticket: (v) => ({ from: `${v.pa[0].first} ${v.pa[0].last}`, service: v.sa.name, host: `PC-${v.sa.code}-02`, category: 'Fichiers › Droits', subject: `Accès au dossier ${v.share}`, message: `Bonjour, tout notre service (${v.sa.name}) doit pouvoir MODIFIER les fichiers du dossier \\\\SRV-FS01\\${v.share}. Merci !\n\n(Note du support : sur le dossier, les droits sont déjà donnés à DL_${v.share}_R = lecture et DL_${v.share}_RW = modification.)`, short: `Mettre GG_${v.sa.code} dans DL_${v.share}_RW.`, solved: `Le service ${v.sa.name} peut modifier le dossier.` }),
  intro: () => '🧭 AGDLP : les comptes (A) vont dans un groupe Global (G), qui va dans un groupe de Domaine Local (DL), qui reçoit la Permission (P). On ne donne JAMAIS un droit directement à une personne.',
  schema: (v, st) => sch(v, st, [{ text: `   ↳ dans DL_${v.share}_RW ?`, depth: 2, kind: 'group', hl: st.ok ? null : 'bad' }, { text: `DL_${v.share}_RW  →  modifier ${v.share}`, depth: 1, kind: 'group' }]),
  kid: () => 'AGDLP est la méthode de Microsoft pour donner des droits proprement. Les comptes (A) vont dans un groupe global (G), qui va dans un groupe de domaine local (DL), qui a la permission (P) sur le dossier. Pour un nouvel arrivant, on l’ajoute seulement au groupe de son service.',
  compare: () => [
    ['A', 'Accounts', 'Les comptes des personnes.'],
    ['G', 'Global', 'Le groupe du service : GG_.'],
    ['DL', 'Domain Local', 'Le groupe du droit : DL_.'],
    ['P', 'Permission', 'Le droit posé sur le dossier.'],
  ],
  paths: () => [PATHS.aduc, PATHS.adps, { goal: 'Imbriquer', clic: [`DL_… › Propriétés`, 'onglet Membres', 'Ajouter…', 'GG_…', 'OK'], raccourci: ['PowerShell', 'Add-ADGroupMember -Identity DL_… -Members GG_…'] }],
  notes: () => ['Le sens compte : le GLOBAL entre DANS le DOMAINE LOCAL. Dans l’autre sens, Windows refuse.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = world(v, { groups: [{ id: 'dl-r', name: `DL_${v.share}_R`, scope: 'Domaine local', desc: `Lecture sur \\\\SRV-FS01\\${v.share}` }, { id: 'dl-rw', name: `DL_${v.share}_RW`, scope: 'Domaine local', desc: `Modification sur \\\\SRV-FS01\\${v.share}` }] });
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co', 'co-groups'] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🧩 AGDLP', questions: [
      { q: 'Demain, une nouvelle personne arrive au service. Que fais-tu pour qu’elle ait accès ?', options: [{ t: `Je la mets dans GG_${v.sa.code}, c’est tout`, ok: true, f: 'Oui ! Le groupe global est déjà dans le DL : elle hérite du droit.' }, { t: 'Je lui donne le droit sur le dossier', f: 'Non : jamais de droit à une personne. On la met dans le groupe.' }, { t: `Je la mets dans DL_${v.share}_RW`, f: 'Ça marcherait, mais ce n’est pas la règle : les personnes vont dans le GG.' }] },
      { q: 'Dans AGDLP, que veut dire « P » ?', options: [{ t: 'La permission posée sur la ressource', ok: true, f: 'Oui : le droit NTFS ou de partage.' }, { t: 'Le profil', f: 'Non.' }, { t: 'Le PC', f: 'Non.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coachTool(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`Entreprise › Groupes › DL_${v.share}_RW › Propriétés › onglet « Membres ».`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`Add-ADGroupMember -Identity DL_${v.share}_RW -Members GG_${v.sa.code}`);
    if (e.type === 'ad-nest-refused') S.coach('Refusé : c’est le GLOBAL qui entre dans le DOMAINE LOCAL, pas l’inverse.');
    if (e.type === 'ad-member-add' && e.user.kind === 'user' && e.group.id === 'dl-rw') S.coach('Une personne directement dans le DL : ça marche, mais ce n’est pas AGDLP. Mets plutôt le groupe du service.');
    if (adEv(e) && inG(`GG_${v.sa.code}`, `DL_${v.share}_R`) && !st.warnR) { st.warnR = true; S.coach('_R = lecture seulement. Le ticket demande de MODIFIER : c’est _RW.'); }
    st.ok = inG(`GG_${v.sa.code}`, `DL_${v.share}_RW`);
    if (st.ok && !st.said) { st.said = true; S.coach('Le groupe du service est dans le DL ✓ Vérifie maintenant qui est membre, en dépliant les groupes.'); }
  },
  objectives: [
    toolObj(ADUC_PS),
    { type: 'cmd', text: (v) => `Mets le groupe du service ${v.sa.name} dans le bon groupe de domaine local.`, solution: (v) => (v.route === 'clic' ? `DL_${v.share}_RW › Propriétés › Membres › Ajouter… › GG_${v.sa.code}` : `Add-ADGroupMember -Identity DL_${v.share}_RW -Members GG_${v.sa.code}`), hints: ['Le ticket dit « modifier » : c’est le DL qui finit par _RW.', 'Le GG entre DANS le DL.'], done: (e, v) => adEv(e) && inG(`GG_${v.sa.code}`, `DL_${v.share}_RW`) },
    { text: (v) => `Vérifie : qui est membre de DL_${v.share}_RW, en comptant les membres des groupes ?`, solution: (v) => (v.route === 'clic' ? `GG_${v.sa.code} › Propriétés › onglet Membre de` : `Get-ADGroupMember DL_${v.share}_RW -Recursive`), hints: [(v) => (v.route === 'clic' ? `Ouvre GG_${v.sa.code} › onglet « Membre de ».` : '-Recursive déplie les groupes.')], done: (e, v) => (e.type === 'ad-tab' && e.tab === 'Membre de' && e.id === 'gg-a') || (e.type === 'ad-tab' && e.tab === 'Membres' && e.id === 'dl-rw') || (e.type === 'ps-groupmember' && low(e.group.name) === low(`DL_${v.share}_RW`)) },
    exObj('q', 'Réponds aux questions AGDLP.', 'Nouvelle personne → dans le GG ; P = permission.'),
  ],
  quizzes: [{ after: 2, q: () => 'Peut-on mettre un groupe de domaine local DANS un groupe global ?', options: () => [{ t: 'Non, Windows refuse', ok: true, f: 'Oui : c’est le global qui entre dans le domaine local.' }, { t: 'Oui', f: 'Non : essaie, Windows refuse.' }, { t: 'Seulement en PowerShell', f: 'Non, c’est refusé partout.' }] }],
  lesson: () => ['A → G → DL → P.', 'Les personnes dans le GG, le GG dans le DL, le droit sur le DL.', 'Nouvelle personne = juste l’ajouter au GG.'],
  flemme: () => 'Add-ADGroupMember -Identity DL_X_RW -Members GG_SERVICE',
});

// ========== 4. Qui a vraiment accès ? ==========
const qui = mission({
  id: 'windows-z5-qui', island: 'windows', zone: 5, n: 4, minutes: 12,
  title: 'Qui a vraiment accès ?',
  words: ['agdlp', 'dl'],
  variant: () => wv(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Sécurité › Audit', subject: `Qui peut modifier ${v.share} ?`, message: `L’auditeur demande la liste de TOUTES les personnes qui peuvent modifier \\\\SRV-FS01\\${v.share}. Le droit est donné au groupe DL_${v.share}_RW. Attention : il contient des groupes, il faut les déplier !`, short: `Lister tous les membres de DL_${v.share}_RW, groupes dépliés.`, solved: 'La liste est prête pour l’auditeur.' }),
  intro: () => '🧭 Un groupe peut contenir des groupes. Pour savoir qui a VRAIMENT accès, il faut ouvrir chaque groupe… ou demander à PowerShell de tout déplier.',
  schema: (v, st) => sch(v, st, [{ text: `DL_${v.share}_RW  (contient des groupes)`, depth: 1, kind: 'group', hl: true }]),
  kid: () => 'Un groupe peut contenir d’autres groupes : on parle de groupes imbriqués. La liste des membres directs ne montre donc pas toutes les personnes qui ont accès. Pour répondre à « qui peut ouvrir ce dossier ? », il faut descendre jusqu’aux personnes.',
  compare: () => [
    ['👥', 'Groupes imbriqués', 'Des groupes membres d’un autre groupe. L’onglet « Membres » n’affiche que le premier niveau.'],
    ['🔍', '-Recursive', 'L’option PowerShell qui descend jusqu’aux personnes.'],
    ['⚠️', 'Membre direct', 'Une personne mise directement dans le DL : ça marche, mais c’est un oubli de la règle AGDLP.'],
  ],
  paths: () => [PATHS.aduc, PATHS.adps, { goal: 'Déplier', clic: [`DL_… › Propriétés › Membres`, 'puis chaque GG_… › Membres'], raccourci: ['PowerShell', 'Get-ADGroupMember DL_… -Recursive'] }],
  notes: () => ['Sans -Recursive, PowerShell montre seulement le premier niveau (les groupes, pas les personnes dedans).'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = world(v, { groups: [{ id: 'dl-rw', name: `DL_${v.share}_RW`, scope: 'Domaine local', desc: `Modification sur \\\\SRV-FS01\\${v.share}` }], extraUsers: [{ id: 'solo', parent: 'ou-' + v.sb.code, ...v.solo, memberOf: ['dl-rw'] }] });
    dir.nodes.find((n) => n.id === 'gg-a').memberOf = ['dl-rw'];
    dir.nodes.find((n) => n.id === 'gg-b').memberOf = ['dl-rw'];
    dir.nodes.find((n) => n.id === 'b2').memberOf = [];
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co', 'co-groups'] });
    const out = v.pb[2];
    const ex = exercises(S, [
      { id: 'count', kind: 'ask', title: '🪆 Le compte', questions: [{ q: 'Combien de PERSONNES peuvent modifier le dossier ?', a: ['6'], ph: 'un nombre', why: `3 dans GG_${v.sa.code} + 2 dans GG_${v.sb.code} + 1 membre direct = 6.`, ok: 'Exact : il fallait ouvrir les deux groupes.' },
        { q: 'Qui a été mis DIRECTEMENT dans le DL (contre la règle AGDLP) ? (prénom nom)', a: [`${v.solo.first} ${v.solo.last}`, `${v.solo.last} ${v.solo.first}`, v.solo.login], ph: 'Prénom Nom', why: 'C’est la seule personne parmi les membres directs du DL.', ok: 'Oui : à corriger plus tard (la mettre dans le GG de son service).' }] },
      { id: 'yn', kind: 'choose', title: '🔍 Et ce compte ?', questions: [{ q: `Le compte de ${out.first} ${out.last} (${v.sb.name}) peut-il modifier le dossier ?`, options: [{ t: 'Non : ce compte n’est pas dans GG_' + v.sb.code, ok: true, f: 'Exact : être dans l’OU du service ne suffit pas, il faut être dans le groupe.' }, { t: 'Oui, ce compte est dans l’OU du service', f: `Regarde les membres de GG_${v.sb.code} : ce compte n’y est pas.` }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coachTool(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`Entreprise › Groupes › DL_${v.share}_RW › Propriétés › onglet « Membres ». Puis ouvre aussi chaque GG_.`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`Get-ADGroupMember DL_${v.share}_RW -Recursive`);
    if (e.type === 'ps-groupmember' && !e.recursive) S.coach('Tu vois des groupes, pas les personnes. Ajoute -Recursive.');
  },
  objectives: [
    toolObj(ADUC_PS),
    { type: 'cmd', text: (v) => `Affiche tous les membres de DL_${v.share}_RW, groupes dépliés.`, solution: (v) => (v.route === 'clic' ? `DL_… › Membres, puis GG_${v.sa.code} › Membres et GG_${v.sb.code} › Membres` : `Get-ADGroupMember DL_${v.share}_RW -Recursive`), hints: [(v) => (v.route === 'clic' ? 'Ouvre le DL, puis chacun des deux GG (onglet Membres).' : '-Recursive')],
      done: (e, v, st) => { if (e.type === 'ps-groupmember' && e.recursive && low(e.group.name) === low(`DL_${v.share}_RW`)) return true; if (e.type === 'ad-tab' && e.tab === 'Membres') (st.seen ||= {})[e.id] = true; return !!(st.seen?.['dl-rw'] && st.seen?.['gg-a'] && st.seen?.['gg-b']); } },
    exObj('count', 'Compte les personnes et trouve le membre direct.', (v) => `6 · ${v.solo.first} ${v.solo.last}`),
    exObj('yn', 'Réponds pour cette personne.', 'Non : pas dans le groupe.'),
  ],
  quizzes: [{ after: 2, q: () => 'Que fait -Recursive ?', options: () => [{ t: 'Il ouvre les groupes qui sont dans le groupe', ok: true, f: 'Oui : toutes les poupées russes.' }, { t: 'Il supprime les groupes', f: 'Non, il ne fait que lire.' }, { t: 'Il trie par ordre alphabétique', f: 'Non.' }] }],
  lesson: () => ['Un groupe peut contenir des groupes.', 'Get-ADGroupMember … -Recursive = tout déplier.', 'Être dans l’OU ne donne pas les droits : c’est le groupe qui compte.'],
  flemme: () => 'Get-ADGroupMember DL_X -Recursive',
});

// ========== 5. Délégation ==========
const delegation = mission({
  id: 'windows-z5-delegation', island: 'windows', zone: 5, n: 5, minutes: 11,
  title: 'Juste ce qu’il faut',
  words: ['delegation', 'moindreprivilege'],
  variant: () => wv(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Comptes › Délégation', subject: 'Les stagiaires du support', message: `Les stagiaires du support (groupe GG_SUPPORT_N1) doivent pouvoir réinitialiser les mots de passe des personnes du service ${v.sa.name}. RIEN d’autre : pas créer, pas supprimer, et pas les autres services. Et surtout, on ne les met pas « Admins du domaine » !`, short: `Délégation sur l’OU ${v.sa.name} : GG_SUPPORT_N1 → réinitialiser les mots de passe.`, solved: 'Les stagiaires peuvent dépanner, sans plus.' }),
  intro: () => '🧭 La délégation donne à un groupe UN pouvoir précis, sur UNE OU. C’est le « moindre privilège » : juste ce qu’il faut pour son travail.',
  schema: (v, st) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: 'Entreprise › Utilisateurs', depth: 0, kind: 'ou' }, { text: v.sa.name, depth: 1, kind: 'ou', hl: st.ok ? null : 'bad' }, { text: v.sb.name, depth: 1, kind: 'ou' }], pcs: [{ name: 'GG_SUPPORT_N1', login: '', state: st.ok ? 'ok' : 'neutral', line: st.ok ? 'peut réinitialiser ✓' : 'aucun pouvoir' }] }),
  kid: () => 'La délégation donne à quelqu’un le droit de faire une tâche précise dans une OU, comme réinitialiser les mots de passe. C’est bien mieux que de le mettre dans « Admins du domaine », où il pourrait tout faire partout. Si ce compte est piraté, les dégâts restent limités.',
  compare: () => [
    ['🗝️', 'Délégation de contrôle', 'Clic droit sur l’OU dans dsa.msc : on choisit un groupe et une tâche.'],
    ['🔒', 'Moindre privilège', 'Règle de sécurité : donner seulement les droits nécessaires.'],
    ['👑', 'Admins du domaine', 'Tous les droits sur tous les PC et serveurs du domaine : jamais pour un stagiaire.'],
  ],
  paths: () => [PATHS.aduc, { goal: 'Déléguer', clic: ['OU du service', 'Délégation de contrôle…', 'Ajouter… GG_SUPPORT_N1', 'cocher seulement « Réinitialiser les mots de passe… »', 'Terminer'], raccourci: ['même assistant (ouvert avec dsa.msc)'] }],
  notes: () => ['L’assistant pose des droits sur l’OU. On le relance sur une autre OU si besoin.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = world(v, { groups: [{ id: 'gg-n1', name: 'GG_SUPPORT_N1', desc: 'Stagiaires du support' }] });
    const srv = dcServer(v, S, { dir, apps: ['aduc'], open: ['co', 'co-users'] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🔒 Moindre privilège', questions: [
      { q: 'Pourquoi ne pas mettre les stagiaires dans « Admins du domaine » ?', options: [{ t: 'Ils pourraient tout casser ou tout voir, sur tout le domaine', ok: true, f: 'Oui : un compte trop puissant est aussi une cible pour les pirates.' }, { t: 'Parce que c’est plus lent', f: 'Non.' }, { t: 'Parce que le groupe est plein', f: 'Non.' }] },
      { q: 'Un stagiaire part. Comment lui retirer ce pouvoir ?', options: [{ t: 'Le retirer du groupe GG_SUPPORT_N1', ok: true, f: 'Oui : la délégation est sur le groupe.' }, { t: 'Refaire la délégation', f: 'Inutile : il suffit de le sortir du groupe.' }, { t: 'Supprimer l’OU', f: 'Surtout pas !' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coachTool(e, v, st, S, true)) return;
    if (e.type === 'app-open' && e.id === 'aduc') S.coach(`Entreprise › Utilisateurs › ${v.sa.name}, puis son menu › « Délégation de contrôle… ».`);
    if (e.type === 'ad-deleg-open' && e.ou.id !== `ou-${v.sa.code}`) S.coach(`Attention : ce n’est pas l’OU ${v.sa.name}. Annule.`);
    if (e.type === 'ad-delegated') {
      const right = e.ou.id === `ou-${v.sa.code}`, grp = e.who.some((x) => x.name === 'GG_SUPPORT_N1'), only = e.tasks.every((t) => t === RESET || t === READ) && e.tasks.includes(RESET);
      if (!right) S.coach('Délégation posée sur la mauvaise OU. (Dans la vraie vie, il faudrait l’enlever.) Recommence sur la bonne.');
      else if (!grp) S.coach('Délègue au GROUPE GG_SUPPORT_N1, pas à une personne.');
      else if (!only) S.coach('Trop de pouvoirs ! Seulement « Réinitialiser les mots de passe… ». Recommence l’assistant.');
      else { st.ok = true; S.coach('Juste ce qu’il faut ✓'); }
    }
  },
  objectives: [
    toolObj(ADUC_BOTH),
    { text: (v) => `Lance la délégation sur l’OU ${v.sa.name}.`, solution: (v) => `${v.sa.name} › Délégation de contrôle…`, hints: ['Touche l’OU, puis encore : son menu.', '« Délégation de contrôle… », tout en haut.'], done: (e, v) => e.type === 'ad-deleg-open' && e.ou.id === `ou-${v.sa.code}` },
    { text: 'Donne à GG_SUPPORT_N1 seulement la réinitialisation des mots de passe.', solution: 'Ajouter… GG_SUPPORT_N1 › Suivant › cocher « Réinitialiser les mots de passe… » › Suivant › Terminer', hints: ['Ajouter… puis tape GG_SUPPORT et « Vérifier les noms ».', 'Une seule case : la 2e.'], done: (e, v, st) => e.type === 'ad-delegated' && !!st.ok },
    exObj('q', 'Réponds aux questions.', 'Admins = trop puissant ; on retire la personne du groupe.'),
  ],
  quizzes: [{ after: 3, q: () => 'Sur quoi pose-t-on une délégation ?', options: () => [{ t: 'Sur une OU, pour un groupe', ok: true, f: 'Oui.' }, { t: 'Sur un PC', f: 'Non : sur une OU de l’annuaire.' }, { t: 'Sur un mot de passe', f: 'Non.' }] }],
  lesson: () => ['Délégation de contrôle : un pouvoir précis, sur une OU, pour un groupe.', 'Moindre privilège : juste ce qu’il faut.', 'Jamais « Admins du domaine » pour dépanner.'],
  flemme: () => 'OU › Délégation de contrôle… › groupe › une seule tâche.',
});

// ========== 6. 👑 Boss : le nouveau projet ==========
const boss = mission({
  id: 'windows-z5-boss', island: 'windows', zone: 5, n: 9, boss: true, minutes: 18,
  title: 'Le projet commun',
  words: ['agdlp', 'delegation', 'etendue'],
  variant: () => wv(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Comptes › Groupes', subject: `Projet commun ${v.sa.name} + ${v.sb.name}`, message: `Les services ${v.sa.name} et ${v.sb.name} travaillent ensemble sur le dossier \\\\SRV-FS01\\${v.share}. Fais-le à la règle AGDLP :\n1. le groupe qui portera le droit « modifier » (règle : DL_ + dossier + _RW), dans l’OU Groupes ;\n2. les deux services dedans ;\n3. et le chef de projet (groupe GG_CHEFS_PROJET) doit pouvoir gérer lui-même les membres des groupes de l’OU « Groupes » — sans plus.`, short: `DL_${v.share}_RW + GG_${v.sa.code} et GG_${v.sb.code} dedans + délégation « appartenance » sur Groupes.`, solved: 'Le projet est prêt, et le chef de projet est autonome.' }),
  intro: () => '👑 Le boss des groupes : étendue, AGDLP et délégation, tout ensemble. Console ou PowerShell : à toi de choisir.',
  schema: (v, st) => sch(v, st, [{ text: `GG_${v.sb.code}`, depth: 1, kind: 'group' }, { text: `DL_${v.share}_RW ?`, depth: 1, kind: 'group', hl: st.ok ? null : 'bad' }]),
  kid: () => 'Deux services doivent travailler dans le même dossier. On crée un groupe de domaine local pour le droit, on y met les deux groupes de service, et on délègue la gestion des membres au responsable. Aucun droit n’est donné personne par personne.',
  compare: () => [
    ['🔑', 'DL_…_RW', 'Le droit, en domaine local.'],
    ['👥', 'GG_ ×2', 'Les deux services, dedans.'],
    ['🗝️', 'Délégation', '« Modifier l’appartenance d’un groupe » sur l’OU Groupes.'],
  ],
  paths: () => [PATHS.aduc, PATHS.adps],
  notes: () => ['La délégation se fait avec l’assistant de la console ; le reste, console ou PowerShell.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = world(v, { groups: [{ id: 'gg-chefs', name: 'GG_CHEFS_PROJET', desc: 'Chefs de projet' }] });
    const srv = dcServer(v, S, { dir, apps: ['aduc', 'ps'], open: ['co', 'co-groups'] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🧩 Vérification', questions: [{ q: `Un intérimaire arrive au service ${v.sb.name}. Il doit modifier ${v.share}. Que fait le chef de projet ?`, options: [{ t: `Il l’ajoute à GG_${v.sb.code}`, ok: true, f: 'Oui : et grâce à la délégation, il peut le faire lui-même.' }, { t: 'Il appelle le support pour un droit sur le dossier', f: 'Plus besoin : il peut gérer les membres.' }, { t: `Il l’ajoute à DL_${v.share}_RW`, f: 'Possible, mais contre AGDLP : les personnes vont dans le GG.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'ad-nest-refused') S.coach('Refusé : le GLOBAL entre DANS le DOMAINE LOCAL.');
    if (e.type === 'ad-group-created' && low(e.group.name) === low(`DL_${v.share}_RW`) && e.group.scope !== 'Domaine local') S.coach('Ce groupe porte un droit : étendue « Domaine local ». Supprime-le et recrée-le.');
    if (e.type === 'ad-delegated') {
      const okD = e.ou.id === 'co-groups' && e.who.some((x) => x.name === 'GG_CHEFS_PROJET') && e.tasks.length === 1 && e.tasks[0] === MEMBERS;
      if (okD) st.deleg = true; else S.coach('Délégation à revoir : OU « Groupes », groupe GG_CHEFS_PROJET, une seule tâche « Modifier l’appartenance d’un groupe ».');
    }
    const dl = G(`DL_${v.share}_RW`);
    st.ok = !!dl && dl.scope === 'Domaine local' && inG(`GG_${v.sa.code}`, dl.name) && inG(`GG_${v.sb.code}`, dl.name);
  },
  objectives: [
    { type: 'cmd', text: 'Crée le groupe qui portera le droit « modifier ».', solution: (v) => `DL_${v.share}_RW, Domaine local, Sécurité, dans Groupes`, hints: ['Règle : DL_ + dossier + _RW.', 'Étendue « Domaine local ».'], done: (e, v) => adEv(e) && !!G(`DL_${v.share}_RW`) && G(`DL_${v.share}_RW`).scope === 'Domaine local' && G(`DL_${v.share}_RW`).parent === 'co-groups' },
    { type: 'cmd', text: (v) => `Mets GG_${v.sa.code} dedans.`, solution: (v) => `Add-ADGroupMember DL_${v.share}_RW -Members GG_${v.sa.code}`, hints: ['Onglet Membres du DL, ou Add-ADGroupMember.'], done: (e, v) => adEv(e) && inG(`GG_${v.sa.code}`, `DL_${v.share}_RW`) },
    { type: 'cmd', text: (v) => `Mets GG_${v.sb.code} dedans.`, solution: (v) => `Add-ADGroupMember DL_${v.share}_RW -Members GG_${v.sb.code}`, hints: ['Pareil pour le deuxième service.'], done: (e, v) => adEv(e) && inG(`GG_${v.sb.code}`, `DL_${v.share}_RW`) },
    { text: 'Délègue la gestion des membres des groupes au chef de projet.', solution: 'OU Groupes › Délégation de contrôle… › GG_CHEFS_PROJET › « Modifier l’appartenance d’un groupe » › Terminer', hints: ['L’OU « Groupes », menu › Délégation de contrôle…', 'Une seule tâche : « Modifier l’appartenance d’un groupe ».'], done: (e, v, st) => e.type === 'ad-delegated' && !!st.deleg },
    exObj('q', 'Réponds à la question.', (v) => `Il l’ajoute à GG_${v.sb.code}.`),
  ],
  quizzes: [{ after: 5, q: () => 'Pourquoi un DL et pas deux droits séparés sur le dossier ?', options: () => [{ t: 'Un seul droit à gérer sur le dossier : on change les membres, pas les droits', ok: true, f: 'Oui : c’est toute la force d’AGDLP.' }, { t: 'Parce que le dossier n’accepte qu’un droit', f: 'Non.' }, { t: 'C’est plus joli', f: 'Non : c’est plus simple à gérer.' }] }],
  lesson: () => ['DL = le droit ; les GG des services dedans.', 'Délégation : un pouvoir précis sur une OU.', 'Résultat : moins de tickets pour le support !'],
  flemme: () => 'New-ADGroup DL_… DomainLocal ; Add-ADGroupMember ×2 ; Délégation sur Groupes.',
});

export const WINDOWS_Z5 = [etendues, agdlp, qui, delegation, boss];
