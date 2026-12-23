// Île Windows & GPO · Zone 8 · Partages et NTFS : la plus stricte gagne, l'héritage, l'accès effectif (refus),
// le propriétaire, l'énumération basée sur l'accès, et le boss. (La mission 1 est windows-partage.js.)
import { mission } from '../engine.js';
import { shareSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { fileServer, fsPowerShell, effectiveRights, whoOf, NTFS } from '../sim/fileserver.js';
import { serverDesk } from '../sim/winadmin.js';
import { deskCoach, viaOk, PATHS } from './common.js';
import { SAM, SERVICES, winVariant, people, shuffle } from './windows-common.js';
import { h, pick } from '../ui.js';

const low = (s) => String(s || '').toLowerCase();
const MOD = ['Modification', 'Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture', 'Écriture'];
const RX = ['Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture'];
const ace = (who, allow, o = {}) => ({ who, allow: [...allow], deny: [], ...o });
const base = (inherited = true) => [ace('Administrateurs', NTFS, { inherited }), ace('Système', NTFS, { inherited })];
const exObj = (id, text, solution, hints) => ({ text, solution, hints: hints || ['Chaque erreur affiche une explication : lis-la.', 'Relis ce que tu as vu sur le serveur.'], done: (e) => e.type === 'ex-done' && e.id === id });
const SRV = () => 'Serveur de fichiers SRV-FS01 · tu pars du bureau du serveur';
const PATH_EX = { goal: 'Ouvrir l’Explorateur', clic: ['⊞ Démarrer', 'Système Windows', 'Explorateur de fichiers'], raccourci: ['⊞ Windows + R', 'powershell'] };
const toolObj = {
  text: (v) => (v.route === 'clic' ? 'Ouvre l’Explorateur de fichiers en cliquant (menu Démarrer).' : 'Ouvre Windows PowerShell avec ⊞ Windows + R.'),
  solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Système Windows › Explorateur de fichiers' : '⊞ + R › powershell › OK'),
  hints: [(v) => (v.route === 'clic' ? 'Menu Démarrer, dossier « Système Windows ».' : 'Touche ⊞ puis R.')],
  done: (e, v) => e.type === 'app-open' && e.id === (v.route === 'clic' ? 'explorer' : 'ps') && viaOk(e.via, v.route),
};
const coach = (e, v, st, S) => deskCoach(e, v, st, S, v.route === 'clic' ? { explorer: 'l’Explorateur de fichiers' } : { ps: 'Windows PowerShell' });

function wv() {
  const v = winVariant();
  const [sa, sb] = shuffle(SERVICES.slice(0, 5)).slice(0, 2);
  const ps = people(4);
  return { ...v, sa, sb, u: ps[0], o: ps[1], old: ps[2] };
}
/* Le modèle du serveur de fichiers. folders = [...], groups = noms de groupes en plus, memberOf = { login: [groupes] } */
function model(v, folders, { groups = [], users = [], memberOf = {} } = {}) {
  const g = [`GG_${v.sa.code}`, `GG_${v.sb.code}`, ...groups, 'Tout le monde', 'Utilisateurs authentifiés', 'Utilisateurs du domaine', 'Administrateurs', 'Admins du domaine', 'Système'];
  return { server: 'SRV-FS01', drive: 'D:', root: 'Partages', domain: 'ENTREPRISE', folders,
    principals: [...[...new Set(g)].map((name) => ({ name, kind: 'group' })), ...[v.u.login, v.o.login, ...users].map((name) => ({ name, kind: 'user' }))],
    memberOf: { [v.u.login]: [`GG_${v.sa.code}`], [v.o.login]: [`GG_${v.sb.code}`], ...memberOf } };
}
function server(S, m) {
  let F = null;
  const srv = serverDesk(S, [(host) => (F = fileServer({ S, model: m, desk: { host } })), () => ({ app: F.fsmApp }), () => fsPowerShell({ S, model: m, fs: F })]);
  return { ...srv, fs: F };
}
const can = (m, f, login, perm = 'Modification') => !!effectiveRights(f, whoOf(m, login)).find((x) => x.perm === perm)?.ok;
const sch = (o) => shareSchema({ server: 'SRV-FS01', user: o.user, group: o.group || '', folder: o.folder, share: { sub: o.share[0], state: o.share[1] }, ntfs: { sub: o.ntfs[0], state: o.ntfs[1] } });
const fsEv = (e) => /^(fs-|ps-)/.test(e.type);

// ========== 2. La plus stricte gagne ==========
const deuxportes = mission({
  id: 'windows-z8-deuxportes', island: 'windows', zone: 8, n: 2, minutes: 13,
  title: 'Je peux lire, pas enregistrer',
  words: ['partage', 'ntfs', 'acceseffectif'],
  variant: () => wv(),
  ticket: (v) => ({ from: `${v.u.first} ${v.u.last}`, service: v.sa.name, host: `PC-${v.sa.code}-04`, category: 'Fichiers › Droits', subject: `Dossier ${v.sa.name} en lecture seule`, message: `Bonjour, j’ouvre bien \\\\SRV-FS01\\${v.sa.code}, mais quand j’enregistre : « Accès refusé ». Pourtant mon service a le droit de modifier !`, short: `Trouver quelle porte bloque ${v.u.login} sur ${v.sa.code}, et la corriger.`, solved: `${v.u.first} peut enregistrer.` }),
  intro: () => '🧭 Depuis le réseau, il y a DEUX portes : le partage, puis NTFS. Le droit final, c’est le PLUS STRICT des deux. L’onglet « Accès effectif » le calcule pour toi.',
  schema: (v, st) => sch({ user: v.u.first, group: `GG_${v.sa.code}`, folder: v.sa.code, share: st.ok ? ['Modifier', 'ok'] : ['Lecture seule', 'bad'], ntfs: ['Modification', 'ok'] }),
  kid: () => 'Par le réseau, un dossier a deux listes de droits : celle du partage et celle de NTFS. C’est la plus stricte des deux qui compte. Si le partage est en « Lecture », la personne ne peut pas enregistrer, même avec le droit « Modification » en NTFS.',
  compare: () => [
    ['🚪', 'Partage', 'Onglet Partage. Compte seulement quand on passe par le réseau.'],
    ['🔐', 'NTFS', 'Onglet Sécurité. Compte toujours.'],
    ['⚖️', 'Le plus strict gagne', 'Lecture + Modification = Lecture.'],
    ['🧮', 'Accès effectif', 'Onglet de Windows qui calcule ce qu’une personne peut vraiment faire.'],
  ],
  paths: () => [PATH_EX, { goal: 'Diagnostiquer puis corriger', clic: ['dossier › Propriétés › Sécurité › Avancé', 'onglet Accès effectif › la personne', 'puis Partage › Partage avancé › Autorisations'], raccourci: [`Get-SmbShareAccess -Name …`, `Grant-SmbShareAccess -Name … -AccountName "Utilisateurs authentifiés" -AccessRight Change -Force`] }],
  notes: () => ['Bonne pratique : le partage large (Utilisateurs authentifiés : Modifier), et NTFS précis (les groupes). On règle finement à un seul endroit.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const f = { name: v.sa.code, shared: true, shareName: v.sa.code, share: [ace('Tout le monde', ['Lecture'])], ntfs: [...base(), ace(`GG_${v.sa.code}`, MOD)], files: [] };
    const m = model(v, [f, { name: v.sb.code, shared: true, shareName: v.sb.code, share: [ace('Utilisateurs authentifiés', ['Modifier', 'Lecture'])], ntfs: [...base(), ace(`GG_${v.sb.code}`, MOD)], files: [] }]);
    v.m = m; v.f = f;
    const srv = server(S, m);
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '⚖️ Le diagnostic', questions: [{ q: 'Quelle porte bloquait ?', options: [{ t: 'Le partage (Lecture seulement)', ok: true, f: 'Oui : NTFS donnait Modification, mais le partage limitait à Lecture.' }, { t: 'NTFS', f: `Non : NTFS donne Modification à GG_${v.sa.code}.` }, { t: 'Le mot de passe', f: 'Non.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coach(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'explorer') S.coach(`Dossier ${v.sa.code} › Propriétés › Sécurité › Avancé › onglet « Accès effectif ».`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`Regarde la 1re porte : Get-SmbShareAccess -Name ${v.sa.code}`);
    if (e.type === 'fs-effective' && low(e.who) === low(v.u.login)) S.coach('Regarde la colonne « Limité par » : c’est le partage !');
    if (e.type === 'ps-smbaccess') S.coach('Tout le monde : Read. C’est la porte qui bloque. Donne « Change » à Utilisateurs authentifiés.');
    const was = st.ok; st.ok = can(v.m, v.f, v.u.login);
    if (st.ok && !was && fsEv(e)) S.coach(`${v.u.first} peut enregistrer ✓ (les deux portes disent maintenant Modifier).`);
  },
  objectives: [
    toolObj,
    { text: (v) => `Trouve ce qui limite ${v.u.login}.`, solution: (v) => (v.route === 'clic' ? 'Sécurité › Avancé › Accès effectif › Sélectionner un utilisateur › Afficher' : `Get-SmbShareAccess -Name ${v.sa.code}`), hints: [(v) => (v.route === 'clic' ? 'Bouton « Avancé » de l’onglet Sécurité.' : 'Regarde les droits du PARTAGE.')], done: (e, v) => (e.type === 'fs-effective' && low(e.who) === low(v.u.login)) || (e.type === 'ps-smbaccess' && e.folder === v.f) },
    { type: 'cmd', text: (v) => `Corrige le partage pour que ${v.u.login} puisse enregistrer.`, solution: (v) => (v.route === 'clic' ? 'Partage › Partage avancé › Autorisations › Modifier' : `Grant-SmbShareAccess -Name ${v.sa.code} -AccountName "Utilisateurs authentifiés" -AccessRight Change -Force`), hints: ['C’est le partage, pas NTFS.', (v) => (v.route === 'clic' ? 'Coche « Modifier » dans les autorisations du partage.' : '-AccessRight Change')], done: (e, v) => fsEv(e) && can(v.m, v.f, v.u.login) },
    exObj('q', 'Dis quelle porte bloquait.', 'Le partage.'),
  ],
  quizzes: [{ after: 3, q: () => 'Partage : Modifier. NTFS : Lecture. Droit final ?', options: () => [{ t: 'Lecture', ok: true, f: 'Oui : le plus strict.' }, { t: 'Modifier', f: 'Non : NTFS limite à Lecture.' }, { t: 'Aucun', f: 'Non : les deux autorisent au moins la lecture.' }] }],
  lesson: () => ['Depuis le réseau : partage ET NTFS.', 'Le droit final = le plus strict.', 'Accès effectif (ou Get-SmbShareAccess) pour trouver la porte.'],
  flemme: () => 'Grant-SmbShareAccess -Name X -AccountName "Utilisateurs authentifiés" -AccessRight Change -Force',
});

// ========== 3. L'héritage : le sous-dossier Salaires ==========
const heritage = mission({
  id: 'windows-z8-heritage', island: 'windows', zone: 8, n: 3, minutes: 14,
  title: 'Le sous-dossier Salaires',
  words: ['heritagentfs', 'ntfs'],
  variant: () => wv(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-FS01', category: 'Fichiers › Droits', subject: 'Salaires visibles par tout le service', message: `Dans D:\\Partages\\RH, le sous-dossier « Salaires » est ouvert à tout GG_RH (il hérite des droits de RH). Il doit être réservé à GG_RH_PAIE (Modification). Les Administrateurs doivent garder l’accès.`, short: 'Salaires : couper l’héritage, enlever GG_RH, donner Modification à GG_RH_PAIE.', solved: 'Seule la paie voit les salaires.' }),
  intro: () => '🧭 Un sous-dossier HÉRITE des droits de son parent. Pour lui donner des droits différents : on coupe l’héritage, en gardant une COPIE des droits, puis on enlève ce qui est en trop.',
  schema: (v, st) => sch({ user: 'GG_RH', group: 'tout le service', folder: 'RH › Salaires', share: ['RH : Modifier', 'ok'], ntfs: st.ok ? ['GG_RH_PAIE seul', 'ok'] : ['hérité : GG_RH', 'bad'] }),
  kid: () => 'Un sous-dossier reçoit automatiquement les droits de son dossier parent : c’est l’héritage. Pour un dossier confidentiel, on désactive l’héritage en gardant une copie des droits, puis on retire ceux qui sont en trop. Sans ça, tout le service pourrait lire les salaires.',
  compare: () => [
    ['📂', 'Héritage', 'Dans l’onglet Sécurité, les droits hérités sont grisés : on ne peut pas les modifier directement.'],
    ['📋', 'Convertir', 'Garder une copie des droits, modifiables.'],
    ['🧹', 'Supprimer', 'Tout enlever : attention, les Administrateurs aussi !'],
  ],
  paths: () => [PATH_EX, { goal: 'Couper l’héritage', clic: ['Salaires › Propriétés › Sécurité › Avancé', 'Désactiver l’héritage › Convertir…', 'Modifier… : Supprimer GG_RH, Ajouter GG_RH_PAIE (Modification)'], raccourci: ['icacls "D:\\Partages\\RH\\Salaires" /inheritance:d', 'icacls "…" /remove "GG_RH"', 'icacls "…" /grant "GG_RH_PAIE:(OI)(CI)M"'] }],
  notes: () => ['« Supprimer toutes les autorisations héritées » enlève AUSSI les Administrateurs. On choisit presque toujours « Convertir ».'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const rhAcl = [...base(), ace('GG_RH', MOD, { inherited: true })];
    const rh = { name: 'RH', shared: true, shareName: 'RH', share: [ace('Utilisateurs authentifiés', ['Modifier', 'Lecture'])], ntfs: [...base(), ace('GG_RH', MOD)], files: [] };
    const sal = { name: 'Salaires', in: 'RH', shared: false, share: [], ntfs: rhAcl.map((a) => ({ ...a, allow: [...a.allow] })), parentAcl: rhAcl, viaShare: rh, files: [] };
    const m = model(v, [rh, sal], { groups: ['GG_RH', 'GG_RH_PAIE'] });
    v.sal = sal;
    const srv = server(S, m);
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '📋 Convertir ou supprimer ?', questions: [{ q: 'En coupant l’héritage, pourquoi choisir « Convertir » ?', options: [{ t: 'Pour garder les Administrateurs et Système', ok: true, f: 'Oui : sinon plus personne ne pourrait gérer le dossier.' }, { t: 'C’est plus rapide', f: 'Non : c’est surtout plus sûr.' }, { t: 'Pour supprimer GG_RH automatiquement', f: 'Non : il faut ensuite l’enlever toi-même.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coach(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'explorer') S.coach('Le dossier « RH › Salaires » › Propriétés › Sécurité › Avancé.');
    if (e.type === 'app-open' && e.id === 'ps') S.coach('Regarde d’abord : icacls "D:\\Partages\\RH\\Salaires"  — (I) veut dire « hérité ».');
    if (e.type === 'fs-inherit-off' && e.folder === v.sal) S.coach(e.mode === 'convert' ? 'Héritage coupé, droits copiés ✓ Enlève GG_RH, ajoute GG_RH_PAIE.' : 'Attention : tu as tout supprimé, même les Administrateurs ! Rajoute-les (Contrôle total).');
    const a = v.sal.ntfs;
    st.ok = !a.some((x) => x.inherited) && !a.some((x) => low(x.who) === 'gg_rh') && a.some((x) => low(x.who) === 'gg_rh_paie' && x.allow.includes('Modification')) && a.some((x) => low(x.who) === 'administrateurs' && x.allow.includes('Contrôle total'));
  },
  objectives: [
    toolObj,
    { type: 'cmd', text: 'Coupe l’héritage sur Salaires, en gardant une copie des droits.', solution: (v) => (v.route === 'clic' ? 'Avancé › Désactiver l’héritage › Convertir…' : 'icacls "D:\\Partages\\RH\\Salaires" /inheritance:d'), hints: [(v) => (v.route === 'clic' ? 'Bouton « Désactiver l’héritage » dans Avancé.' : '/inheritance:d (d = désactiver en copiant)')], done: (e, v) => e.type === 'fs-inherit-off' && e.folder === v.sal },
    { type: 'cmd', text: 'Enlève GG_RH de Salaires.', solution: (v) => (v.route === 'clic' ? 'Sécurité › Modifier… › GG_RH › Supprimer' : 'icacls "D:\\Partages\\RH\\Salaires" /remove "GG_RH"'), hints: ['Après avoir coupé l’héritage, c’est possible.'], done: (e, v) => fsEv(e) && !v.sal.ntfs.some((x) => x.inherited) && !v.sal.ntfs.some((x) => low(x.who) === 'gg_rh') },
    { type: 'cmd', text: 'Donne Modification à GG_RH_PAIE.', solution: (v) => (v.route === 'clic' ? 'Modifier… › Ajouter… GG_RH_PAIE › cocher Modification' : 'icacls "D:\\Partages\\RH\\Salaires" /grant "GG_RH_PAIE:(OI)(CI)M"'), hints: ['M = Modification.'], done: (e, v) => fsEv(e) && v.sal.ntfs.some((x) => low(x.who) === 'gg_rh_paie' && x.allow.includes('Modification')) },
    { text: 'Vérifie que les Administrateurs ont toujours Contrôle total.', solution: 'Ils doivent rester dans la liste.', hints: ['Si tu as choisi « Supprimer », rajoute-les.'], done: (e, v, st) => fsEv(e) && !!st.ok },
    exObj('q', 'Réponds à la question.', 'Convertir garde les Administrateurs.'),
  ],
  quizzes: [{ after: 4, q: () => 'Dans icacls, que veut dire (I) ?', options: () => [{ t: 'Hérité du dossier parent', ok: true, f: 'Oui : Inherited.' }, { t: 'Interdit', f: 'Non : un refus s’écrit DENY.' }, { t: 'Important', f: 'Non !' }] }],
  lesson: () => ['Les droits descendent du parent (héritage).', 'Couper l’héritage : « Convertir » (copie) presque toujours.', 'Puis enlever / ajouter les groupes.'],
  flemme: () => 'icacls … /inheritance:d ; /remove "GG_RH" ; /grant "GG_RH_PAIE:(OI)(CI)M"',
});

// ========== 4. Accès effectif : le refus ==========
const effectif = mission({
  id: 'windows-z8-effectif', island: 'windows', zone: 8, n: 4, minutes: 12,
  title: 'Le refus qui gagne',
  words: ['acceseffectif', 'refus'],
  variant: () => wv(),
  ticket: (v) => ({ from: `${v.u.first} ${v.u.last}`, service: v.sa.name, host: `PC-${v.sa.code}-07`, category: 'Fichiers › Droits', subject: 'Je ne peux pas enregistrer', message: `Bonjour, j’étais stagiaire, je viens d’être embauché·e au service ${v.sa.name} ! Mes collègues enregistrent dans \\\\SRV-FS01\\${v.sa.code}, moi non. Pourquoi ?`, short: `Trouver pourquoi ${v.u.login} ne peut pas écrire.`, solved: `Tu as trouvé le refus, et la solution.` }),
  intro: () => '🧭 Un REFUS (Deny) gagne toujours sur une autorisation. Si une personne est dans deux groupes, et que l’un des deux a un refus, elle est bloquée.',
  schema: (v, st) => sch({ user: v.u.first, group: `GG_${v.sa.code} + ?`, folder: v.sa.code, share: ['Modifier', 'ok'], ntfs: st.ok ? ['un REFUS !', 'bad'] : ['?', 'neutral'] }),
  kid: () => 'Les droits d’une personne s’additionnent à travers tous ses groupes. Une seule exception : un « Refuser » passe avant les « Autoriser » posés au même endroit. Panne typique : quelqu’un a le bon groupe mais reste bloqué, parce qu’un autre de ses groupes est refusé.',
  compare: () => [
    ['✅', 'Autoriser', 'S’ajoute d’un groupe à l’autre.'],
    ['⛔', 'Refuser', 'Passe avant les autorisations posées sur le même dossier. À utiliser rarement.'],
    ['🧮', 'Accès effectif', 'Avancé › Accès effectif : Windows fait le calcul pour une personne.'],
  ],
  paths: () => [PATH_EX, { goal: 'Diagnostiquer', clic: ['dossier › Propriétés › Sécurité › Avancé', 'Accès effectif › la personne › Afficher'], raccourci: [`icacls "D:\\Partages\\…"`, 'repérer (DENY)'] }],
  notes: () => ['On évite les refus : on préfère ne PAS donner le droit. Un refus oublié crée ce genre de ticket.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const f = { name: v.sa.code, shared: true, shareName: v.sa.code, share: [ace('Utilisateurs authentifiés', ['Modifier', 'Lecture'])], ntfs: [...base(), ace(`GG_${v.sa.code}`, MOD), { who: 'GG_STAGIAIRES', allow: [], deny: ['Écriture'] }], files: [] };
    const m = model(v, [f], { groups: ['GG_STAGIAIRES'], memberOf: { [v.u.login]: [`GG_${v.sa.code}`, 'GG_STAGIAIRES'] } });
    v.f = f;
    const srv = server(S, m);
    const ex = exercises(S, [
      { id: 'who', kind: 'ask', title: '⛔ Le coupable', questions: [{ q: 'Le groupe qui a un REFUS sur ce dossier :', a: ['GG_STAGIAIRES'], ph: 'GG_…', why: 'Dans la liste NTFS, ce groupe a « Refuser : Écriture ».', ok: 'Oui.' }] },
      { id: 'fix', kind: 'choose', title: '🔧 La solution', questions: [{ q: 'Que faire ?', options: [{ t: `Retirer ${v.u.first} du groupe GG_STAGIAIRES (dans l’annuaire)`, ok: true, f: 'Oui : il n’est plus stagiaire, le refus ne le concerne plus.' }, { t: 'Lui donner Contrôle total', f: 'Le refus gagnerait quand même !' }, { t: 'Supprimer le refus pour tous les stagiaires', f: 'Non : les stagiaires ne doivent toujours pas écrire.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coach(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'explorer') S.coach(`Dossier ${v.sa.code} › Propriétés › Sécurité › Avancé › Accès effectif, pour ${v.u.login}.`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`icacls "D:\\Partages\\${v.sa.code}"`);
    if ((e.type === 'fs-effective' && low(e.who) === low(v.u.login)) || (e.type === 'fs-acl-show' && e.folder === v.f)) { st.ok = true; S.coach('Écriture ❌, bloquée par NTFS… Regarde la liste : il y a un REFUS. Quel groupe ?'); }
  },
  objectives: [
    toolObj,
    { text: (v) => `Affiche les droits réels de ${v.u.login} (ou la liste NTFS).`, solution: (v) => (v.route === 'clic' ? 'Avancé › Accès effectif › Sélectionner un utilisateur › Afficher l’accès effectif' : `icacls "D:\\Partages\\${v.sa.code}"`), hints: [(v) => (v.route === 'clic' ? 'Onglet « Accès effectif » dans Avancé.' : 'icacls suivi du chemin entre guillemets.')], done: (e, v) => (e.type === 'fs-effective' && low(e.who) === low(v.u.login)) || (e.type === 'fs-acl-show' && e.folder === v.f) },
    exObj('who', 'Écris le groupe qui refuse.', 'GG_STAGIAIRES'),
    exObj('fix', 'Choisis la solution.', 'Le retirer du groupe stagiaires.'),
  ],
  quizzes: [{ after: 3, q: () => 'GG_A : Autoriser Modification. GG_B : Refuser Écriture. Une personne dans les deux peut-elle écrire ?', options: () => [{ t: 'Non, le refus gagne', ok: true, f: 'Oui.' }, { t: 'Oui, Modification est plus fort', f: 'Non : un refus gagne toujours.' }] }],
  lesson: () => ['Les autorisations s’additionnent entre groupes.', 'Un refus gagne toujours.', 'Accès effectif ou icacls pour le voir.'],
  flemme: () => 'Avancé › Accès effectif ; icacls',
});

// ========== 5. Le propriétaire ==========
const proprio = mission({
  id: 'windows-z8-proprio', island: 'windows', zone: 8, n: 5, minutes: 12,
  title: 'Le dossier orphelin',
  words: ['proprietaire', 'ntfs'],
  variant: () => ({ ...wv(), proj: pick(['Projet-Atlas', 'Projet-Orion', 'Projet-Delta']) }),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-FS01', category: 'Fichiers › Droits', subject: `${v.proj} inaccessible`, message: `${v.old.first} ${v.old.last} a quitté l’entreprise. Son dossier D:\\Partages\\${v.proj} n’est accessible qu’à son compte (${v.old.login}) : il en est le propriétaire et s’est mis seul dans les droits. Reprends la main : propriétaire = Administrateurs, puis donne Contrôle total aux Administrateurs.`, short: `${v.proj} : propriétaire Administrateurs + Contrôle total pour Administrateurs.`, solved: 'Le dossier est de nouveau géré par le support.' }),
  intro: () => '🧭 Chaque dossier a un PROPRIÉTAIRE. Le propriétaire peut TOUJOURS changer les droits. Un administrateur peut « prendre possession » d’un dossier, puis se redonner l’accès.',
  schema: (v, st) => sch({ user: 'Administrateurs', folder: v.proj, share: ['Modifier', 'ok'], ntfs: st.ok ? ['Contrôle total', 'ok'] : ['propriétaire parti', 'bad'] }),
  kid: () => 'Chaque dossier a un propriétaire, souvent la personne qui l’a créé. Le propriétaire peut toujours changer les droits, même s’il n’a plus accès au contenu. Quand il quitte l’entreprise et que personne d’autre n’a de droit, l’administrateur prend possession du dossier, puis remet les bons droits.',
  compare: () => [
    ['👑', 'Propriétaire', 'Celui qui peut toujours changer les droits.'],
    ['🗝️', 'Prendre possession', 'L’administrateur devient propriétaire.'],
    ['🔐', 'Puis les droits', 'Le propriétaire se redonne l’accès.'],
  ],
  paths: () => [PATH_EX, { goal: 'Reprendre la main', clic: ['dossier › Propriétés › Sécurité › Avancé', 'Propriétaire : Modifier › Administrateurs', 'Modifier… › Ajouter Administrateurs › Contrôle total'], raccourci: [`icacls "D:\\Partages\\…" /setowner "Administrateurs"`, 'icacls "…" /grant "Administrateurs:(OI)(CI)F"'] }],
  notes: () => ['Sur un vrai serveur, Windows dit d’abord « Vous n’avez pas l’autorisation d’afficher ces paramètres », mais propose quand même de changer le propriétaire.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const f = { name: v.proj, shared: true, shareName: v.proj, share: [ace('Utilisateurs authentifiés', ['Modifier', 'Lecture'])], ntfs: [ace(v.old.login, NTFS)], owner: v.old.login, noInherit: true, files: [] };
    const m = model(v, [f, { name: v.sa.code, shared: true, shareName: v.sa.code, share: [ace('Utilisateurs authentifiés', ['Modifier', 'Lecture'])], ntfs: [...base(), ace(`GG_${v.sa.code}`, MOD)], files: [] }], { users: [v.old.login] });
    v.f = f;
    const srv = server(S, m);
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '👑 Le propriétaire', questions: [{ q: 'Pourquoi changer le propriétaire AVANT les droits ?', options: [{ t: 'Parce que le propriétaire peut toujours modifier les droits', ok: true, f: 'Oui : une fois propriétaire, on peut se redonner l’accès.' }, { t: 'Parce que c’est par ordre alphabétique', f: 'Non !' }, { t: 'Ça ne change rien', f: 'Si : sans être propriétaire ni avoir de droits, on ne peut rien modifier.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coach(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'explorer') S.coach(`${v.proj} › Propriétés › Sécurité › Avancé : en haut, « Propriétaire ».`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`icacls "D:\\Partages\\${v.proj}" /setowner "Administrateurs"`);
    if (e.type === 'fs-owner' && e.folder === v.f) S.coach(low(e.owner) === 'administrateurs' ? 'Propriétaire = Administrateurs ✓ Donne-leur maintenant Contrôle total.' : 'Choisis plutôt le groupe « Administrateurs » (pas une personne).');
    st.ok = low(v.f.owner) === 'administrateurs' && v.f.ntfs.some((a) => low(a.who) === 'administrateurs' && a.allow.includes('Contrôle total'));
  },
  objectives: [
    toolObj,
    { type: 'cmd', text: 'Mets « Administrateurs » propriétaire du dossier.', solution: (v) => (v.route === 'clic' ? 'Avancé › Propriétaire : Modifier › Administrateurs' : `icacls "D:\\Partages\\${v.proj}" /setowner "Administrateurs"`), hints: [(v) => (v.route === 'clic' ? 'Le lien « Modifier » à côté de Propriétaire.' : '/setowner')], done: (e, v) => fsEv(e) && low(v.f.owner) === 'administrateurs' },
    { type: 'cmd', text: 'Donne Contrôle total aux Administrateurs.', solution: (v) => (v.route === 'clic' ? 'Sécurité › Modifier… › Ajouter… Administrateurs › Contrôle total' : `icacls "D:\\Partages\\${v.proj}" /grant "Administrateurs:(OI)(CI)F"`), hints: ['F = Full = Contrôle total.'], done: (e, v) => fsEv(e) && v.f.ntfs.some((a) => low(a.who) === 'administrateurs' && a.allow.includes('Contrôle total')) },
    exObj('q', 'Réponds à la question.', 'Le propriétaire peut toujours changer les droits.'),
  ],
  quizzes: [{ after: 3, q: () => 'Qui devrait être propriétaire des dossiers partagés ?', options: () => [{ t: 'Le groupe Administrateurs', ok: true, f: 'Oui : jamais une personne qui peut partir.' }, { t: 'Le chef du service', f: 'Non : s’il part, même problème.' }, { t: 'Tout le monde', f: 'Surtout pas !' }] }],
  lesson: () => ['Le propriétaire peut toujours changer les droits.', 'Reprendre la main : propriétaire, puis droits.', 'icacls /setowner puis /grant.'],
  flemme: () => 'icacls … /setowner "Administrateurs" ; /grant "Administrateurs:(OI)(CI)F"',
});

// ========== 6. Énumération basée sur l'accès ==========
const abe = mission({
  id: 'windows-z8-abe', island: 'windows', zone: 8, n: 6, minutes: 10,
  title: 'Ne montrer que ses dossiers',
  words: ['abe'],
  variant: () => wv(),
  ticket: (v) => ({ from: `${v.u.first} ${v.u.last}`, service: v.sa.name, host: `PC-${v.sa.code}-03`, category: 'Fichiers › Partages', subject: 'Trop de dossiers', message: `Dans \\\\SRV-FS01\\Services, je vois les dossiers de TOUS les services. Je ne peux pas les ouvrir (accès refusé), mais ça m’embrouille. On peut ne montrer que le mien ?`, short: 'Activer l’énumération basée sur l’accès sur le partage Services.', solved: `${v.u.first} ne voit plus que les dossiers qu’il ou elle peut ouvrir.` }),
  intro: () => '🧭 L’énumération basée sur l’accès (ABE) cache les dossiers qu’une personne ne peut pas ouvrir. C’est un réglage du PARTAGE.',
  schema: (v, st) => sch({ user: v.u.first, group: `GG_${v.sa.code}`, folder: 'Services', share: st.ok ? ['ABE activé', 'ok'] : ['tout visible', 'neutral'], ntfs: ['un dossier par service', 'ok'] }),
  kid: () => 'L’énumération basée sur l’accès (ABE) cache les dossiers que la personne n’a pas le droit d’ouvrir. C’est un réglage du partage, sur le serveur. Elle rend la liste plus claire, mais ne protège rien : ce sont les droits NTFS qui bloquent l’accès.',
  compare: () => [
    ['👀', 'Sans ABE', 'On voit tout, même ce qu’on ne peut pas ouvrir.'],
    ['🙈', 'Avec ABE', 'On ne voit que ce qu’on peut ouvrir.'],
    ['🔐', 'La sécurité', 'Ce sont toujours les droits NTFS qui protègent.'],
  ],
  paths: () => [{ goal: 'Activer ABE', clic: ['Gestionnaire de serveur', 'Services de fichiers et de stockage', 'Partages › Services › Propriétés', 'Paramètres › cocher « Activer l’énumération basée sur l’accès »'], raccourci: ['⊞ + R › powershell', 'Set-SmbShare -Name Services -FolderEnumerationMode AccessBased -Force'] }],
  notes: () => ['ABE ne protège rien de plus : c’est du confort. La protection, ce sont les droits NTFS.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const svc = { name: 'Services', shared: true, shareName: 'Services', share: [ace('Utilisateurs authentifiés', ['Modifier', 'Lecture'])], ntfs: [...base(), ace('Utilisateurs authentifiés', ['Affichage du contenu du dossier'])], files: [] };
    const subs = [v.sa, v.sb].map((s) => ({ name: s.name, in: 'Services', shared: false, share: [], viaShare: svc, ntfs: [...base(), ace(`GG_${s.code}`, MOD)], noInherit: true, files: [] }));
    const m = model(v, [svc, ...subs]);
    v.svcF = svc;
    const srv = server(S, m);
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🙈 Et maintenant ?', questions: [
      { q: `Après, ${v.u.first} (${v.sa.name}) voit dans Services…`, options: [{ t: `Seulement le dossier ${v.sa.name}`, ok: true, f: 'Oui : le seul qu’il ou elle peut ouvrir.' }, { t: 'Tous les dossiers', f: 'Non : ABE cache les autres.' }, { t: 'Aucun dossier', f: 'Non : ceux qu’on peut ouvrir restent visibles.' }] },
      { q: 'ABE rend-il les dossiers plus sûrs ?', options: [{ t: 'Non, c’est du confort : ce sont les droits NTFS qui protègent', ok: true, f: 'Exact.' }, { t: 'Oui, c’est une protection', f: 'Non : sans les droits NTFS, le dossier serait ouvert.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'app-open' && e.id === 'fsm') S.coach('Touche le partage « Services », puis encore : Propriétés › Paramètres.');
    if (e.type === 'app-open' && e.id === 'ps') S.coach('Set-SmbShare -Name Services -FolderEnumerationMode AccessBased -Force');
    if (e.type === 'fs-abe') { st.ok = !!v.svcF.abe; S.coach(e.on ? 'ABE activé ✓' : 'Tu as désactivé ABE.'); }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre « Services de fichiers et de stockage » depuis le Gestionnaire de serveur.' : 'Ouvre Windows PowerShell avec ⊞ Windows + R.'), solution: (v) => (v.route === 'clic' ? 'Gestionnaire de serveur › Services de fichiers et de stockage (à gauche)' : '⊞ + R › powershell'), hints: [(v) => (v.route === 'clic' ? 'Dans la colonne de gauche du Gestionnaire de serveur.' : 'Tape powershell.')], done: (e, v) => e.type === 'app-open' && e.id === (v.route === 'clic' ? 'fsm' : 'ps') && (v.route === 'clic' || viaOk(e.via, v.route)) },
    { type: 'cmd', text: 'Active l’énumération basée sur l’accès sur le partage Services.', solution: (v) => (v.route === 'clic' ? 'Partages › Services › Propriétés › Paramètres › cocher ABE › OK' : 'Set-SmbShare -Name Services -FolderEnumerationMode AccessBased -Force'), hints: [(v) => (v.route === 'clic' ? 'Page « Paramètres » des propriétés du partage.' : '-FolderEnumerationMode AccessBased')], done: (e, v) => fsEv(e) && !!v.svcF.abe },
    exObj('q', 'Réponds aux questions.', 'Seulement son dossier ; c’est du confort.'),
  ],
  quizzes: [{ after: 2, q: () => 'ABE se règle…', options: () => [{ t: 'Sur le partage', ok: true, f: 'Oui.' }, { t: 'Sur chaque PC', f: 'Non.' }, { t: 'Dans une GPO', f: 'Non : sur le partage du serveur.' }] }],
  lesson: () => ['ABE = cacher ce qu’on ne peut pas ouvrir.', 'Réglage du partage (Services de fichiers, ou Set-SmbShare).', 'Ce n’est pas une protection : NTFS protège.'],
  flemme: () => 'Set-SmbShare -Name X -FolderEnumerationMode AccessBased -Force',
});

// ========== 7. 👑 Boss : Commandes inaccessible ==========
const CAUSES = { share: 'Le partage n’autorisait que la lecture', inherit: 'Le sous-dossier avait perdu son héritage (le groupe du service n’y était plus)' };
const boss = mission({
  id: 'windows-z8-boss', island: 'windows', zone: 8, n: 9, boss: true, minutes: 16,
  title: 'Le bon de commande',
  words: ['acceseffectif', 'heritagentfs', 'partage'],
  variant: () => ({ ...wv(), cause: /[?&]cause=(share|inherit)/.exec(location.search)?.[1] || pick(Object.keys(CAUSES)) }),
  ticket: (v) => ({ from: `${v.u.first} ${v.u.last}`, service: v.sa.name, host: `PC-${v.sa.code}-08`, category: 'Fichiers › Droits', subject: 'Impossible d’enregistrer une commande', message: `Bonjour, je dois enregistrer le bon de commande dans \\\\SRV-FS01\\${v.sa.code}\\Commandes, et j’ai « Accès refusé ». C’est urgent, le fournisseur attend !`, short: `${v.u.login} doit pouvoir modifier ${v.sa.code}\\Commandes.`, solved: `${v.u.first} enregistre ses commandes.` }),
  intro: () => '👑 Le boss des droits : partage ou NTFS ? Héritage ? Diagnostique avec l’accès effectif (ou icacls / Get-SmbShareAccess), puis corrige au BON endroit.',
  schema: (v, st) => sch({ user: v.u.first, group: `GG_${v.sa.code}`, folder: `${v.sa.code} › Commandes`, share: st.ok ? ['OK', 'ok'] : ['?', 'neutral'], ntfs: st.ok ? ['OK', 'ok'] : ['?', 'neutral'] }),
  kid: () => 'Le message « accès refusé » peut venir du partage, des droits NTFS ou d’un héritage coupé sur un sous-dossier. On regarde les trois avant de modifier quoi que ce soit. Ajouter des droits au hasard règle un cas et ouvre un trou ailleurs.',
  compare: () => [
    ['🚪', 'Partage', 'Get-SmbShareAccess affiche qui a droit au partage.'],
    ['🔐', 'NTFS', 'icacls affiche les droits du dossier.'],
    ['📂', 'Héritage', '(I) dans icacls = droit hérité du dossier parent.'],
  ],
  paths: () => [PATH_EX],
  notes: () => ['Le sous-dossier Commandes n’est pas partagé lui-même : on y arrive par le partage du service.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const top = { name: v.sa.code, shared: true, shareName: v.sa.code, share: [ace(v.cause === 'share' ? 'Tout le monde' : 'Utilisateurs authentifiés', v.cause === 'share' ? ['Lecture'] : ['Modifier', 'Lecture'])], ntfs: [...base(), ace(`GG_${v.sa.code}`, MOD)], files: [] };
    const parentAcl = [...base(), ace(`GG_${v.sa.code}`, MOD, { inherited: true })];
    const cmd = { name: 'Commandes', in: v.sa.code, shared: false, share: [], viaShare: top, parentAcl, files: [],
      ntfs: v.cause === 'inherit' ? base(false) : parentAcl.map((a) => ({ ...a, allow: [...a.allow] })), noInherit: v.cause === 'inherit' };
    const m = model(v, [top, cmd]);
    v.m = m; v.cmd = cmd;
    const srv = server(S, m);
    const ex = exercises(S, [{ id: 'cause', kind: 'choose', title: '🔎 Le diagnostic', questions: [{ q: 'Quelle était la cause ?', options: shuffle(Object.entries(CAUSES).map(([k, t]) => ({ t, ok: k === v.cause, f: k === v.cause ? 'Oui.' : 'Non : ce n’est pas ce que tu as corrigé.' }))) }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'fs-effective' && low(e.who) === low(v.u.login)) S.coach('Regarde la colonne « Limité par ».');
    st.ok = can(v.m, v.cmd, v.u.login);
    if (st.ok && !st.said && fsEv(e)) { st.said = true; S.coach(`${v.u.first} peut enregistrer ✓`); }
  },
  objectives: [
    { text: (v) => `Diagnostique : affiche les droits de ${v.u.login} sur Commandes (ou les droits du partage, ou icacls).`, solution: 'Avancé › Accès effectif — ou Get-SmbShareAccess / icacls', hints: ['Accès effectif : il dit QUELLE porte limite.'], done: (e, v) => (e.type === 'fs-effective' && low(e.who) === low(v.u.login)) || e.type === 'ps-smbaccess' || (e.type === 'fs-acl-show' && e.folder === v.cmd) },
    { type: 'cmd', text: (v) => `Corrige pour que ${v.u.login} puisse modifier Commandes.`, solution: (v) => (v.cause === 'share' ? `Partage ${v.sa.code} : Modifier pour Utilisateurs authentifiés` : `Commandes : réactiver l’héritage (ou ajouter GG_${v.sa.code} en Modification)`), hints: ['Corrige au bon endroit : partage OU NTFS.', 'icacls … /inheritance:e réactive l’héritage.'], done: (e, v) => fsEv(e) && can(v.m, v.cmd, v.u.login) },
    exObj('cause', 'Nomme la cause.', (v) => CAUSES[v.cause]),
  ],
  quizzes: [{ after: 3, q: () => 'Face à un « Accès refusé », tu vérifies…', options: () => [{ t: 'Le partage, NTFS, l’héritage et les refus', ok: true, f: 'Oui : la checklist des droits.' }, { t: 'Tu donnes Contrôle total à Tout le monde', f: 'Jamais !' }, { t: 'Tu redémarres le serveur', f: 'Non.' }] }],
  lesson: () => ['Checklist : partage, NTFS, héritage, refus.', 'Accès effectif = la calculatrice.', 'Corriger au bon endroit, sans tout ouvrir.'],
  flemme: () => 'Accès effectif › corriger partage ou NTFS',
});

export const WINDOWS_Z8 = [deuxportes, heritage, effectif, proprio, abe, boss];
