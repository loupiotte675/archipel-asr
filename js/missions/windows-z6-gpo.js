// Île Windows & GPO · Zone 6 · Les GPO : qui gagne (LSDOU), ordinateur ou utilisateur, gpupdate/gpresult,
// filtrage de sécurité, bloquer l'héritage / Appliqué, et le boss « le lecteur fantôme ».
// (La mission 1 « un lecteur pour le service » est windows-gpo-lecteur.js.)
import { mission } from '../engine.js';
import { adSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { deskCoach, viaOk, PATHS } from './common.js';
import { SAM, DOMAIN, SERVICES, winVariant, dcServer, domainPC, baseDir, people, shuffle, GPO_DEFAULTS, appliedGpos, gpPrecedence, gpFiltered } from './windows-common.js';
import { machines } from './telephonie-common.js';
import { h, pick } from '../ui.js';

const low = (s) => String(s || '').toLowerCase();
const SRV = () => 'Serveur SRV-DC01 · tu pars du bureau du serveur';
const DC = 'DC=entreprise,DC=local';
const ouDn = (name) => `OU=${name},OU=Utilisateurs,OU=Entreprise,${DC}`;
const W = { dir: null, gpos: null };
const GP = (name) => W.gpos?.find((g) => low(g.name) === low(name));
const linked = (name, ou) => !!GP(name)?.links.some((l) => l.ou === ou);
const gpEv = (e) => /^(gp-|ps-)/.test(e.type);
const exObj = (id, text, solution, hints) => ({ text, solution, hints: hints || ['Chaque erreur affiche une explication : lis-la.', 'Relis ce que tu as vu sur le serveur.'], done: (e) => e.type === 'ex-done' && e.id === id });
const GPMC_PS = { clic: 'la console des GPO', rac: 'Windows PowerShell', clicName: 'Gestion de stratégie de groupe', clicApp: 'gpmc', racApp: 'ps', racRun: 'powershell' };
const toolObj = (o) => ({
  text: (v) => (v.route === 'clic' ? `Ouvre ${o.clic} en cliquant (Gestionnaire de serveur › Outils).` : `Ouvre ${o.rac} avec le raccourci ⊞ Windows + R.`),
  solution: (v) => (v.route === 'clic' ? `Outils › ${o.clicName}` : `⊞ + R › ${o.racRun} › OK`),
  hints: [(v) => (v.route === 'clic' ? 'Le menu « Outils », en haut à droite du Gestionnaire de serveur.' : 'Touche « ⊞ Windows » puis « R ».'), (v) => (v.route === 'clic' ? `Outils › ${o.clicName}` : `Tape ${o.racRun}, puis OK.`)],
  done: (e, v) => e.type === 'app-open' && e.id === (v.route === 'clic' ? o.clicApp : o.racApp) && viaOk(e.via, v.route),
});
const coachTool = (e, v, st, S) => deskCoach(e, v, st, S, v.route === 'clic' ? { gpmc: '« Gestion de stratégie de groupe »' } : { ps: 'Windows PowerShell' });
const drive = (letter, path, label) => ({ letter, action: 'Mettre à jour', path, label });
const gpo = (id, name, ou, { drives = [], printers = [], enforced = false, enabled = true, filter } = {}) => ({ id, name, links: [{ ou, enabled, enforced }], user: { drives, printers }, computer: {}, ...(filter ? { filter } : {}) });

function wv() {
  const v = winVariant();
  const [sa, sb] = shuffle(SERVICES.slice(0, 5)).slice(0, 2);
  const ps = people(6);
  return { ...v, sa, sb, pa: ps.slice(0, 3), pb: ps.slice(3, 6), user: { ...ps[0], full: `${ps[0].first} ${ps[0].last}` }, host: `PC-${sa.code}-${String(10 + (ps[0].first.length % 9)).padStart(2, '0')}` };
}
function world(v, { svcB = v.sb, extra = [] } = {}) {
  const users = [...v.pa.map((p, i) => ({ id: `a${i}`, parent: `ou-${v.sa.code}`, ...p, memberOf: ['gg-a'] })), ...v.pb.map((p, i) => ({ id: `b${i}`, parent: `ou-${svcB.code}`, ...p, memberOf: ['gg-b'] })), ...extra];
  const dir = baseDir(v, { services: [v.sa, svcB], users, groups: [{ id: 'gg-a', name: `GG_${v.sa.code}` }, { id: 'gg-b', name: `GG_${svcB.code}` }] });
  W.dir = dir;
  return dir;
}
const sch = (v, st, tree) => adSchema({ dc: 'SRV-DC01', domain: DOMAIN, tree: [{ text: DOMAIN, depth: 0, kind: 'domain' }, ...tree], pcs: [{ name: v.host, login: v.user.login, state: st.ok ? 'ok' : 'neutral', line: st.ok ? 'règle reçue ✓' : 'à vérifier' }] });

/* Le côté PC des GPO : gpupdate et gpresult, calculés sur le vrai état de la console. */
function gpClient(S, { dir, gpos, ou, login, host, stale = null }) {
  const u = () => dir.nodes.find((n) => n.kind === 'user' && low(n.login) === low(login));
  const who = () => ({ names: [login, u()?.name, 'Utilisateurs du domaine', ...(u()?.memberOf || []).map((id) => dir.nodes.find((n) => n.id === id)?.name)].filter(Boolean) });
  const snap = () => ({ applied: appliedGpos(dir, gpos, ou, who()), filtered: gpPrecedence(dir, gpos, ou).filter((x) => x.link.enabled && gpFiltered(x.gpo, who())).map((x) => x.gpo) });
  let cur = stale ? { applied: stale.map((id) => gpos.find((g) => g.id === id)).filter(Boolean), filtered: [] } : snap();
  let last = new Date(Date.now() - (stale ? 26 * 3600e3 : 0));
  return {
    async gpupdate(args, io) {
      if (args && !/^(\/force|\/target:(user|computer))( \/force| \/target:(user|computer))?$/.test(args.trim())) return io.print('Syntaxe : gpupdate [/target:{computer | user}] [/force]\nExemple : gpupdate /force\n');
      io.print('Mise à jour de la stratégie...\n\n'); await io.wait(1200);
      cur = snap(); last = new Date();
      io.print('La mise à jour de la stratégie d’ordinateur s’est terminée sans erreur.\n\nLa mise à jour de la stratégie utilisateur s’est terminée sans erreur.\n');
      S.emit('gpupdate', { force: /\/force/.test(args), applied: cur.applied.map((g) => g.name) });
    },
    async gpresult(args, io) {
      if (!/\/r\b/i.test(args)) return io.print('Pour un résumé, tape : gpresult /r\n');
      await io.wait(600);
      const user = u(), parent = dir.nodes.find((n) => n.id === ou);
      io.print(`\nOutil de résultat du système d’exploitation Microsoft (R) Windows (R) v2.0\n\nDonnées RSOP pour ENTREPRISE\\${login} sur ${host} : mode journalisation\n\nPARAMÈTRES UTILISATEUR\n----------------------\n    CN=${user?.name},OU=${parent?.name},OU=Utilisateurs,OU=Entreprise,${DC}\n    Dernière application de la stratégie de groupe : ${last.toLocaleDateString('fr-FR')} à ${last.toLocaleTimeString('fr-FR')}\n    Stratégie de groupe appliquée depuis :      SRV-DC01.entreprise.local\n\n    Objets Stratégie de groupe appliqués\n    -------------------------------------\n${[...cur.applied].reverse().map((g) => `        ${g.name}\n`).join('') || '        N/A\n'}\n${cur.filtered.length ? `    Les objets GPO suivants n’ont pas été appliqués car ils ont été filtrés\n    -------------------------------------------------------------------------\n${cur.filtered.map((g) => `        ${g.name}\n            Filtrage :  Refusé (Sécurité)\n`).join('')}\n` : ''}    L’utilisateur est membre des groupes de sécurité suivants\n    ---------------------------------------------------------\n${who().names.slice(2).map((n) => `        ${n}\n`).join('')}`);
      S.emit('gpresult', { applied: cur.applied.map((g) => g.name), filtered: cur.filtered.map((g) => g.name) });
    },
  };
}

// ========== 2. Qui gagne ? (LSDOU) ==========
const lsdou = mission({
  id: 'windows-z6-lsdou', island: 'windows', zone: 6, n: 2, minutes: 12,
  title: 'Deux règles, un seul gagnant',
  words: ['gpo', 'lsdou', 'heritagegpo'],
  variant: () => wv(),
  ticket: (v) => ({ from: v.user.full, service: v.sa.name, host: v.host, category: 'Windows › GPO', subject: 'Mon lecteur Z: a changé', message: `Bonjour, mon lecteur Z: n’affiche plus le dossier « Commun » mais un autre dossier. Il y a deux règles qui donnent un Z: : laquelle gagne pour moi (service ${v.sa.name}) ?`, short: `Lire l’héritage des GPO sur l’OU ${v.sa.name}.`, solved: 'Tu sais quelle règle gagne, et pourquoi.' }),
  intro: () => '🧭 Windows applique les GPO dans l’ordre L-S-D-OU : Local, Site, Domaine, puis les OU de la plus haute à la plus proche. La DERNIÈRE appliquée gagne.',
  schema: (v, st) => sch(v, st, [{ text: 'Lecteurs communs (Z: = Commun)', depth: 1, kind: 'folder' }, { text: 'Entreprise › Utilisateurs', depth: 1, kind: 'ou' }, { text: `${v.sa.name}  ←  Lecteurs ${v.sa.name} (Z: = ${v.sa.code})`, depth: 2, kind: 'ou', hl: true }]),
  kid: () => 'Un PC peut recevoir plusieurs GPO qui règlent la même chose différemment. Windows les applique dans un ordre fixe : Local, Site, Domaine, puis OU. La dernière appliquée remplace les précédentes, donc celle de l’OU l’emporte. C’est la réponse à « pourquoi ma GPO ne marche pas ? ».',
  compare: () => [
    ['💻', 'L - Local', 'Les réglages du PC lui-même (gpedit.msc). Appliqués en premier.'],
    ['🗺️', 'S - Site', 'Les réglages liés à un lieu, défini par ses adresses IP. Peu utilisé en PME.'],
    ['🏢', 'D - Domaine', 'Les réglages de toute l’entreprise.'],
    ['📁', 'OU', 'Les réglages du service : appliqués en dernier, ils l’emportent.'],
  ],
  paths: () => [PATHS.gpmc, PATHS.adps, { goal: 'Lire l’héritage', clic: ['Gestion de stratégie de groupe', `OU ${'du service'}`, 'onglet « Héritage de stratégie de groupe »'], raccourci: ['PowerShell', `Get-GPInheritance -Target "OU=…,OU=Utilisateurs,OU=Entreprise,${DC}"`] }],
  notes: () => [`Le chemin d’une OU s’écrit à l’envers, du plus petit au plus grand : OU=Service,OU=Utilisateurs,OU=Entreprise,${DC}.`],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = world(v);
    const gpos = GPO_DEFAULTS(dir);
    gpos.push(gpo('gcom', 'Lecteurs communs', 'dom', { drives: [drive('Z:', '\\\\SRV-FS01\\Commun', 'Commun')] }), gpo('gimp', 'Imprimantes', 'co-users', { printers: [{ action: 'Mettre à jour', path: '\\\\SRV-PRN01\\Copieur', default: true }] }), gpo('gsvc', `Lecteurs ${v.sa.name}`, `ou-${v.sa.code}`, { drives: [drive('Z:', `\\\\SRV-FS01\\${v.sa.code}`, v.sa.name)] }));
    W.gpos = gpos;
    const srv = dcServer(v, S, { dir, gpos, apps: ['gpmc', 'ps'], open: ['co', 'co-users'] });
    const ex = exercises(S, [
      { id: 'win', kind: 'ask', title: '🏆 Le gagnant', questions: [
        { q: `Sur l’OU ${v.sa.name}, quelle GPO a la priorité 1 ?`, a: [`Lecteurs ${v.sa.name}`], ph: 'nom de la GPO', why: 'C’est la GPO liée à l’OU elle-même : la plus proche.', ok: 'Oui : la plus proche gagne.' },
        { q: `Le lecteur Z: de ${v.user.first} pointe donc vers :`, a: [`\\\\SRV-FS01\\${v.sa.code}`, `SRV-FS01\\${v.sa.code}`, `\\SRV-FS01\\${v.sa.code}`], ph: '\\\\serveur\\dossier', why: `Lecteurs ${v.sa.name} donne Z: = \\\\SRV-FS01\\${v.sa.code} (onglet Paramètres de la GPO).`, ok: 'Exact.' }] },
      { id: 'order', kind: 'choose', title: '📚 L’ordre', questions: [{ q: 'Dans quel ordre Windows applique-t-il les GPO ?', options: [{ t: 'Local, Site, Domaine, OU — la dernière gagne', ok: true, f: 'Oui : L-S-D-OU.' }, { t: 'OU, Domaine, Site, Local — la première gagne', f: 'Non : c’est l’inverse.' }, { t: 'Par ordre alphabétique', f: 'Non !' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coachTool(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'gpmc') S.coach(`Entreprise › Utilisateurs › ${v.sa.name}, puis l’onglet « Héritage de stratégie de groupe ».`);
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`Get-GPInheritance -Target "${ouDn(v.sa.name)}"`);
    if ((e.type === 'gp-tab' && e.tab === 'Héritage de stratégie de groupe' && e.ou?.id === `ou-${v.sa.code}`) || (e.type === 'ps-gpinheritance' && e.ou.id === `ou-${v.sa.code}`)) { st.ok = true; S.coach('La priorité 1 est en haut. Réponds sous le serveur.'); }
  },
  objectives: [
    toolObj(GPMC_PS),
    { type: 'cmd', text: (v) => `Affiche l’héritage des GPO sur l’OU ${v.sa.name}.`, solution: (v) => (v.route === 'clic' ? `OU ${v.sa.name} › onglet Héritage de stratégie de groupe` : `Get-GPInheritance -Target "${ouDn(v.sa.name)}"`), hints: [(v) => (v.route === 'clic' ? 'Touche l’OU, puis le 2e onglet à droite.' : 'Get-GPInheritance -Target "OU=…"'), (v) => (v.route === 'clic' ? '« Héritage de stratégie de groupe »' : `-Target "${ouDn(v.sa.name)}"`)], done: (e, v) => (e.type === 'gp-tab' && e.tab === 'Héritage de stratégie de groupe' && e.ou?.id === `ou-${v.sa.code}`) || (e.type === 'ps-gpinheritance' && e.ou.id === `ou-${v.sa.code}`) },
    exObj('win', 'Trouve la GPO gagnante et le vrai Z:.', (v) => `Lecteurs ${v.sa.name} · \\\\SRV-FS01\\${v.sa.code}`),
    exObj('order', 'Réponds : dans quel ordre ?', 'L-S-D-OU, la dernière gagne.'),
  ],
  quizzes: [{ after: 3, q: () => 'Pourquoi la GPO de l’OU gagne-t-elle sur celle du domaine ?', options: () => [{ t: 'Elle est appliquée en dernier et écrase la précédente', ok: true, f: 'Oui.' }, { t: 'Elle est plus récente', f: 'Non : la date ne compte pas.' }, { t: 'Elle a un nom plus long', f: 'Non !' }] }],
  lesson: () => ['L-S-D-OU : Local, Site, Domaine, OU.', 'La dernière appliquée (la plus proche) gagne.', 'Onglet « Héritage » ou Get-GPInheritance pour le voir.'],
  flemme: () => 'Get-GPInheritance -Target "OU=…"',
});

// ========== 3. Ordinateur ou utilisateur ? ==========
const cible = mission({
  id: 'windows-z6-cible', island: 'windows', zone: 6, n: 3, minutes: 12,
  title: 'Ordinateur ou utilisateur ?',
  words: ['gpo', 'configordi'],
  variant: () => ({ ...wv(), letter: pick(['P:', 'S:', 'T:']) }),
  ticket: (v) => ({ from: v.user.full, service: v.sa.name, host: v.host, category: 'Windows › GPO', subject: 'Toujours pas de lecteur', message: `Bonjour, on m’a dit qu’une règle allait me donner le lecteur ${v.letter} « Projets ». Ça fait 3 jours, et rien !\n\n(Note de Sam : la GPO « Lecteur Projets » a été liée par un collègue… mais je crois qu’il s’est trompé d’OU.)`, short: `Lier « Lecteur Projets » à l’OU ${v.sa.name}, et enlever le mauvais lien.`, solved: `${v.user.first} aura son lecteur ${v.letter}.` }),
  intro: () => '🧭 Une GPO a deux moitiés : « Configuration ordinateur » (pour les PC) et « Configuration utilisateur » (pour les personnes). Une règle UTILISATEUR ne marche que si la GPO est liée à l’OU où sont les COMPTES des personnes.',
  schema: (v, st) => sch(v, st, [{ text: 'Entreprise › Ordinateurs  ←  Lecteur Projets ?', depth: 1, kind: 'ou', hl: st.ok ? null : 'bad' }, { text: `Entreprise › Utilisateurs › ${v.sa.name}`, depth: 1, kind: 'ou' }]),
  kid: () => 'Une GPO a deux moitiés : une pour les ordinateurs, une pour les utilisateurs. Si le réglage est côté utilisateur, il faut lier la GPO à l’OU qui contient les comptes, pas les PC. Se tromper ne donne aucune erreur : il ne se passe simplement rien.',
  compare: () => [
    ['💻', 'Configuration ordinateur', 'Pour le PC, quel que soit qui se connecte : pare-feu, logiciels, mots de passe.'],
    ['👤', 'Configuration utilisateur', 'Pour la personne, sur n’importe quel PC : lecteurs, imprimantes, fond d’écran.'],
    ['🔗', 'Le lien', 'Il doit viser l’OU où se trouvent les bons objets.'],
  ],
  paths: () => [PATHS.gpmc, PATHS.adps, { goal: 'Changer le lien', clic: ['OU du service', 'Lier un objet de stratégie de groupe existant…', 'Lecteur Projets', 'puis le lien sur Ordinateurs › Supprimer'], raccourci: ['New-GPLink -Name "Lecteur Projets" -Target "OU=…"', 'Remove-GPLink -Name "Lecteur Projets" -Target "OU=Ordinateurs,OU=Entreprise,…"'] }],
  notes: () => ['Supprimer un LIEN ne supprime pas la GPO : elle reste dans « Objets de stratégie de groupe ».'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = world(v);
    const gpos = GPO_DEFAULTS(dir);
    gpos.push(gpo('gproj', 'Lecteur Projets', 'co-pcs', { drives: [drive(v.letter, '\\\\SRV-FS01\\Projets', 'Projets')] }));
    W.gpos = gpos;
    const srv = dcServer(v, S, { dir, gpos, apps: ['gpmc', 'ps'], open: ['co', 'co-users'] });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '💻 ou 👤 ?', cats: [{ id: 'pc', label: '💻 Configuration ordinateur' }, { id: 'u', label: '👤 Configuration utilisateur' }], items: shuffle([
      { t: 'Un lecteur réseau', cat: 'u', why: 'Il suit la personne.' }, { t: 'Le fond d’écran', cat: 'u', why: 'Chaque personne le voit.' }, { t: 'Une imprimante partagée', cat: 'u', why: 'Elle suit la personne (ici).' },
      { t: 'Les règles du pare-feu', cat: 'pc', why: 'Elles protègent la machine.' }, { t: 'Installer un logiciel sur le PC', cat: 'pc', why: 'Pour la machine, quel que soit l’utilisateur.' }, { t: 'La longueur des mots de passe', cat: 'pc', why: 'Stratégie de comptes : configuration ordinateur (Default Domain Policy).' }]) }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coachTool(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'gpmc') S.coach('Regarde d’abord où « Lecteur Projets » est lié (Entreprise › Ordinateurs), puis ouvre l’onglet « Paramètres » : quelle moitié est remplie ?');
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`New-GPLink -Name "Lecteur Projets" -Target "${ouDn(v.sa.name)}"`);
    if ((e.type === 'gp-linked') && e.ou.id !== `ou-${v.sa.code}`) S.coach(`Lié à « ${e.ou.name || e.ou.id} »… ce n’est pas l’OU des comptes du service ${v.sa.name}.`);
    if (linked('Lecteur Projets', `ou-${v.sa.code}`) && !st.l1) { st.l1 = true; S.coach('Bon lien ✓ Enlève maintenant celui sur « Ordinateurs ».'); }
    st.ok = linked('Lecteur Projets', `ou-${v.sa.code}`) && !linked('Lecteur Projets', 'co-pcs');
  },
  objectives: [
    toolObj(GPMC_PS),
    { type: 'cmd', text: (v) => `Lie « Lecteur Projets » à l’OU ${v.sa.name}.`, solution: (v) => (v.route === 'clic' ? `OU ${v.sa.name} › Lier un objet de stratégie de groupe existant… › Lecteur Projets` : `New-GPLink -Name "Lecteur Projets" -Target "${ouDn(v.sa.name)}"`), hints: ['C’est une règle UTILISATEUR : elle va sur l’OU des comptes.', (v) => (v.route === 'clic' ? 'Menu de l’OU › « Lier un objet de stratégie de groupe existant… ».' : 'New-GPLink -Name … -Target …')], done: (e, v) => gpEv(e) && linked('Lecteur Projets', `ou-${v.sa.code}`) },
    { type: 'cmd', text: 'Supprime le lien inutile sur « Ordinateurs ».', solution: (v) => (v.route === 'clic' ? 'Ordinateurs › le lien « Lecteur Projets » › Supprimer' : `Remove-GPLink -Name "Lecteur Projets" -Target "OU=Ordinateurs,OU=Entreprise,${DC}"`), hints: ['Le lien sous « Ordinateurs ».', (v) => (v.route === 'clic' ? 'Touche le lien deux fois › Supprimer.' : 'Remove-GPLink -Name … -Target "OU=Ordinateurs,…"')], done: (e) => gpEv(e) && !linked('Lecteur Projets', 'co-pcs') && !!GP('Lecteur Projets') },
    exObj('sort', 'Range chaque réglage dans la bonne moitié.', 'Personne : lecteur, fond, imprimante. Machine : pare-feu, logiciel, mots de passe.'),
  ],
  quizzes: [{ after: 3, q: () => 'Une règle « Configuration ordinateur » liée à l’OU des utilisateurs…', options: () => [{ t: 'Ne s’applique pas : il n’y a pas de PC dans cette OU', ok: true, f: 'Exact : c’est le même piège, dans l’autre sens.' }, { t: 'S’applique à leurs PC', f: 'Non : seulement aux ordinateurs rangés dans l’OU liée.' }, { t: 'S’applique à tout le domaine', f: 'Non.' }] }],
  lesson: () => ['Configuration utilisateur → OU des comptes.', 'Configuration ordinateur → OU des PC.', 'Supprimer un lien ne supprime pas la GPO.'],
  flemme: () => 'New-GPLink -Name … -Target "OU=…" ; Remove-GPLink …',
});

// ========== 4. gpupdate / gpresult ==========
const resultat = mission({
  id: 'windows-z6-gpresult', island: 'windows', zone: 6, n: 4, minutes: 11,
  title: 'Le PC a-t-il reçu la règle ?',
  words: ['gpupdate', 'gpresult'],
  variant: () => wv(),
  ticket: (v) => ({ from: v.user.full, service: v.sa.name, host: v.host, category: 'Windows › GPO', subject: 'La nouvelle règle ?', message: `Bonjour, Sam a créé ce matin une règle pour mon service (${v.sa.name}). Moi je ne vois rien de nouveau. Tu peux vérifier sur mon PC ?`, short: 'Voir les GPO reçues (gpresult), forcer la mise à jour (gpupdate), revérifier.', solved: `Le PC de ${v.user.first} a reçu la nouvelle règle.` }),
  intro: () => '🧭 Un PC relit les GPO au démarrage, à l’ouverture de session, puis toutes les 90 minutes environ. gpresult /r montre ce qu’il a reçu ; gpupdate /force l’oblige à relire tout de suite.',
  schema: (v, st) => sch(v, st, [{ text: `Entreprise › Utilisateurs › ${v.sa.name}  ←  nouvelle GPO`, depth: 1, kind: 'ou', hl: true }]),
  kid: () => 'Une GPO modifiée sur le serveur n’arrive pas tout de suite sur les PC. gpresult montre les GPO que le PC a vraiment reçues. gpupdate l’oblige à les relire immédiatement. On lance toujours les deux avant de conclure qu’une GPO est cassée.',
  compare: () => [
    ['📋', 'gpresult /r', 'La liste des GPO appliquées, et de celles qui ont été refusées.'],
    ['🔄', 'gpupdate /force', 'Relit et réapplique toutes les GPO tout de suite.'],
    ['⏱️', '90 minutes', 'Le délai normal entre deux lectures, avec jusqu’à 30 minutes de décalage au hasard.'],
  ],
  paths: () => [PATHS.cmd, { goal: 'Vérifier', clic: ['Invite de commandes', 'gpresult /r', 'gpupdate /force', 'gpresult /r'], raccourci: ['⊞ + R › cmd', 'gpresult /r', 'gpupdate /force', 'gpresult /r'] }],
  notes: () => ['Certaines règles (installer un logiciel, rediriger des dossiers) demandent même de fermer la session ou de redémarrer.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `PC ${v.host} de ${v.user.first} · tu pars du bureau`,
  sim(v, S) {
    const dir = world(v);
    const gpos = GPO_DEFAULTS(dir);
    v.newName = `${pick(['Lecteur', 'Imprimante', 'Raccourcis'])} ${v.sa.name}`;
    gpos.push(gpo('gnew', v.newName, `ou-${v.sa.code}`, { drives: [drive('S:', `\\\\SRV-FS01\\${v.sa.code}`, v.sa.name)] }));
    W.gpos = gpos;
    const gp = gpClient(S, { dir, gpos, ou: `ou-${v.sa.code}`, login: v.user.login, host: v.host, stale: ['ddp'] });
    const pc = domainPC(v, S, { gp, show: ['cmd'] });
    const ex = exercises(S, [{ id: 'q', kind: 'ask', title: '📬 Le résultat', questions: [{ q: 'Le nom de la GPO arrivée après gpupdate :', a: [v.newName], ph: 'nom de la GPO', why: 'Elle apparaît dans « Objets Stratégie de groupe appliqués » au 2e gpresult.', ok: 'Oui !' }] },
      { id: 'why', kind: 'choose', title: '🤔 Pourquoi', questions: [{ q: 'Pourquoi n’était-elle pas là au début ?', options: [{ t: 'Le PC n’avait pas encore relu les GPO depuis hier', ok: true, f: 'Oui : regarde « Dernière application » dans le 1er gpresult.' }, { t: 'La GPO était cassée', f: 'Non : après gpupdate, elle est arrivée sans rien changer.' }, { t: 'Il fallait redémarrer le serveur', f: 'Non : c’est le PC qui relit les règles.' }] }] }]);
    return h('div', {}, pc.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd') S.coach('Regarde d’abord ce que le PC a reçu : gpresult /r');
    if (e.type === 'gpresult') { if (e.applied.includes(v.newName)) { st.ok = true; S.coach('La voilà ✓'); } else if (!st.upd) S.coach('Regarde « Dernière application » : c’était hier ! Force la mise à jour : gpupdate /force'); }
    if (e.type === 'gpupdate') { st.upd = true; S.coach('Mise à jour faite. Revérifie : gpresult /r'); }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre l’invite de commandes en cliquant (menu Démarrer).' : 'Ouvre l’invite de commandes avec ⊞ Windows + R.'), solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Système Windows › Invite de commandes' : '⊞ + R › cmd › OK'), hints: [(v) => (v.route === 'clic' ? 'Le menu Démarrer, dossier « Système Windows ».' : 'Touche ⊞ puis R, tape cmd.')], done: (e, v) => e.type === 'app-open' && e.id === 'cmd' && viaOk(e.via, v.route) },
    { type: 'cmd', text: 'Regarde les GPO reçues par le PC.', solution: 'gpresult /r', hints: ['gpresult avec l’option du résumé.', 'gpresult /r'], done: (e) => e.type === 'gpresult' },
    { type: 'cmd', text: 'Force le PC à relire les GPO.', solution: 'gpupdate /force', hints: ['gpupdate avec l’option qui force.', 'gpupdate /force'], done: (e) => e.type === 'gpupdate' && e.force },
    { type: 'cmd', text: 'Revérifie avec gpresult.', solution: 'gpresult /r', hints: ['La même commande qu’au début.'], done: (e, v) => e.type === 'gpresult' && e.applied.includes(v.newName) },
    exObj('q', 'Écris le nom de la GPO arrivée.', (v) => v.newName),
    exObj('why', 'Explique pourquoi.', 'Le PC n’avait pas encore relu.'),
  ],
  quizzes: [{ after: 4, q: () => 'Que montre gpresult /r ?', options: () => [{ t: 'Les GPO que le PC et l’utilisateur ont VRAIMENT reçues', ok: true, f: 'Oui : c’est la preuve, côté PC.' }, { t: 'Toutes les GPO du domaine', f: 'Non : seulement celles reçues.' }, { t: 'Les mots de passe', f: 'Non !' }] }],
  lesson: () => ['gpresult /r : ce que le PC a reçu.', 'gpupdate /force : relire tout de suite.', 'Sinon : démarrage, ouverture de session, ou toutes les ~90 minutes.'],
  flemme: () => 'gpresult /r ; gpupdate /force ; gpresult /r',
});

// ========== 5. Filtrage de sécurité ==========
const DIRSVC = SERVICES.find((s) => s.code === 'DIR');
const filtrage = mission({
  id: 'windows-z6-filtrage', island: 'windows', zone: 6, n: 5, minutes: 12,
  title: 'Seulement pour la direction',
  words: ['filtragesecu', 'gpo'],
  variant: () => wv(),
  ticket: (v) => ({ from: v.pb[0].first + ' ' + v.pb[0].last, service: 'Direction', host: 'PC-DIR-01', category: 'Windows › GPO', subject: 'L’imprimante couleur', message: `Bonjour, la GPO « Imprimante Direction » installe notre imprimante couleur… chez TOUT LE MONDE ! Elle est liée à l’OU « Utilisateurs ». Elle doit servir uniquement au groupe GG_DIR. Merci !`, short: '« Imprimante Direction » : filtrage de sécurité = GG_DIR seulement.', solved: 'Seule la direction reçoit l’imprimante couleur.' }),
  intro: () => '🧭 Par défaut, une GPO s’applique à « Utilisateurs authentifiés » (tout le monde). Le FILTRAGE DE SÉCURITÉ permet de la réserver à un groupe, sans déplacer personne.',
  schema: (v, st) => sch(v, st, [{ text: 'Entreprise › Utilisateurs  ←  Imprimante Direction', depth: 1, kind: 'ou' }, { text: st.ok ? 'filtrage : GG_DIR ✓' : 'filtrage : Utilisateurs authentifiés', depth: 2, kind: 'group', hl: st.ok ? null : 'bad' }]),
  kid: () => 'Par défaut, une GPO s’applique à tous les comptes de l’OU où elle est liée. Le filtrage de sécurité la réserve à un groupe. Attention : le groupe « Utilisateurs authentifiés » doit garder le droit de LIRE la GPO, sinon elle ne s’applique plus à personne.',
  compare: () => [
    ['👥', 'Utilisateurs authentifiés', 'Tous les comptes et PC du domaine : c’est le filtrage par défaut.'],
    ['🎫', 'Filtrage de sécurité', 'La liste des groupes qui reçoivent la GPO.'],
    ['📁', 'Le lien', 'Il reste sur l’OU : on ne déplace personne.'],
  ],
  paths: () => [PATHS.gpmc, PATHS.adps, { goal: 'Filtrer', clic: ['GPO Imprimante Direction', 'onglet Étendue', 'Filtrage de sécurité : Ajouter… GG_DIR', 'Supprimer « Utilisateurs authentifiés »'], raccourci: ['Set-GPPermission -Name "Imprimante Direction" -TargetName GG_DIR -TargetType Group -PermissionLevel GpoApply', 'Set-GPPermission -Name "Imprimante Direction" -TargetName "Utilisateurs authentifiés" -TargetType Group -PermissionLevel GpoRead -Replace'] }],
  notes: () => ['En vrai, garde « Utilisateurs authentifiés » en LECTURE (onglet Délégation), sinon la GPO ne peut plus être lue du tout.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = world(v, { svcB: DIRSVC });
    const gpos = GPO_DEFAULTS(dir);
    gpos.push(gpo('gdir', 'Imprimante Direction', 'co-users', { printers: [{ action: 'Mettre à jour', path: '\\\\SRV-PRN01\\Direction-Couleur', default: false }] }));
    W.gpos = gpos;
    const srv = dcServer(v, S, { dir, gpos, apps: ['gpmc', 'ps'], open: ['co', 'co-users'] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🎫 Et maintenant ?', questions: [
      { q: `Le compte de ${v.pa[0].first} ${v.pa[0].last} (service ${v.sa.name}) reçoit-il encore l’imprimante ?`, options: [{ t: 'Non : son compte n’est pas dans GG_DIR', ok: true, f: 'Exact.' }, { t: 'Oui : son compte est dans l’OU Utilisateurs', f: 'Le lien est là, mais le filtrage l’écarte.' }] },
      { q: 'Une nouvelle directrice arrive. Que faire ?', options: [{ t: 'La mettre dans GG_DIR', ok: true, f: 'Oui : elle reçoit l’imprimante automatiquement.' }, { t: 'Créer une nouvelle GPO', f: 'Inutile.' }, { t: 'Changer le lien', f: 'Inutile : c’est le groupe qui compte.' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coachTool(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'gpmc') S.coach('Entreprise › Utilisateurs › le lien « Imprimante Direction », onglet « Étendue » : en bas, le filtrage de sécurité.');
    if (e.type === 'app-open' && e.id === 'ps') S.coach('Set-GPPermission -Name "Imprimante Direction" -TargetName GG_DIR -TargetType Group -PermissionLevel GpoApply');
    if (e.type === 'gp-filter') {
      const f = e.filter.map(low);
      if (!f.length) S.coach('Plus personne dans la liste : la GPO ne s’applique plus à personne ! Ajoute GG_DIR.');
      else if (f.includes('gg_dir') && f.includes('utilisateurs authentifiés')) S.coach('GG_DIR ajouté ✓ Mais « Utilisateurs authentifiés » est encore là : tout le monde la reçoit. Retire-le.');
      else if (f.includes('gg_dir')) { st.ok = true; S.coach('Seule la direction la recevra ✓'); }
    }
  },
  objectives: [
    toolObj(GPMC_PS),
    { type: 'cmd', text: 'Ajoute GG_DIR au filtrage de sécurité.', solution: (v) => (v.route === 'clic' ? 'Étendue › Filtrage de sécurité › Ajouter… › GG_DIR' : 'Set-GPPermission -Name "Imprimante Direction" -TargetName GG_DIR -TargetType Group -PermissionLevel GpoApply'), hints: [(v) => (v.route === 'clic' ? 'Onglet « Étendue » du lien, bouton Ajouter…' : 'Set-GPPermission … -PermissionLevel GpoApply')], done: (e) => gpEv(e) && (GP('Imprimante Direction')?.filter || []).includes('GG_DIR') },
    { type: 'cmd', text: 'Retire « Utilisateurs authentifiés » du filtrage.', solution: (v) => (v.route === 'clic' ? 'sélectionne « Utilisateurs authentifiés » › Supprimer › OK' : 'Set-GPPermission -Name "Imprimante Direction" -TargetName "Utilisateurs authentifiés" -TargetType Group -PermissionLevel GpoRead -Replace'), hints: ['Sinon, tout le monde la reçoit encore.', (v) => (v.route === 'clic' ? 'Touche la ligne, puis Supprimer.' : '-PermissionLevel GpoRead -Replace (il garde la lecture, perd l’application).')], done: (e) => gpEv(e) && !!GP('Imprimante Direction')?.filter && !GP('Imprimante Direction').filter.includes('Utilisateurs authentifiés') && GP('Imprimante Direction').filter.length > 0 },
    exObj('q', 'Réponds aux deux questions.', 'Non ; la mettre dans GG_DIR.'),
  ],
  quizzes: [{ after: 3, q: () => 'Le filtrage de sécurité, c’est…', options: () => [{ t: 'La liste des comptes et groupes qui reçoivent la GPO', ok: true, f: 'Oui.' }, { t: 'Un antivirus', f: 'Non !' }, { t: 'L’endroit où la GPO est liée', f: 'Non : ça, c’est le lien.' }] }],
  lesson: () => ['Par défaut : « Utilisateurs authentifiés » = tout le monde.', 'Filtrage : réserver la GPO à un groupe.', 'Garder « Utilisateurs authentifiés » en lecture (Délégation).'],
  flemme: () => 'Set-GPPermission … GG_DIR GpoApply ; … « Utilisateurs authentifiés » GpoRead -Replace',
});

// ========== 6. Bloquer l'héritage / Appliqué ==========
const SEC = 'Sécurité - Verrouillage écran';
const heritage = mission({
  id: 'windows-z6-heritage', island: 'windows', zone: 6, n: 6, minutes: 13,
  title: 'Le labo à part',
  words: ['bloquerheritage', 'applique', 'heritagegpo'],
  variant: () => wv(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-DC01', category: 'Windows › GPO', subject: 'L’OU Labo', message: `On teste des choses dans l’OU « Labo » : elle ne doit recevoir AUCUNE GPO venant d’au-dessus (lecteurs, imprimantes…).\nSAUF une : « ${SEC} », qui est liée au domaine. Elle doit s’appliquer PARTOUT, même dans le Labo, et même si quelqu’un bloque.`, short: `Bloquer l’héritage sur Labo, et mettre « ${SEC} » en « Appliqué ».`, solved: 'Le Labo est isolé, sauf la règle de sécurité.' }),
  intro: () => '🧭 « Bloquer l’héritage » (sur une OU) : les GPO d’au-dessus ne descendent plus. « Appliqué » (sur un lien) : cette GPO passe quand même, et gagne toujours.',
  schema: (v, st) => sch(v, st, [{ text: `${SEC}  (domaine)`, depth: 1, kind: 'folder', hl: true }, { text: 'Entreprise › Utilisateurs › Labo', depth: 1, kind: 'ou', hl: st.ok ? null : 'bad' }]),
  kid: () => 'Une OU reçoit aussi les GPO liées au-dessus d’elle : c’est l’héritage. On peut le bloquer pour une OU particulière, comme un labo de test. Mais une GPO marquée « Appliqué » passe quand même, et l’emporte sur toutes les autres. On l’utilise pour les règles de sécurité obligatoires.',
  compare: () => [
    ['⛔', 'Bloquer l’héritage', 'Réglage sur l’OU : les GPO du dessus ne s’appliquent plus. Un point d’exclamation bleu s’affiche dans gpmc.msc.'],
    ['📌', 'Appliqué', 'Réglage sur le lien de la GPO : elle ignore le blocage et l’emporte toujours.'],
    ['⚠️', 'À utiliser rarement', 'Trop de blocages = plus personne ne comprend qui reçoit quoi.'],
  ],
  paths: () => [PATHS.gpmc, PATHS.adps, { goal: 'Bloquer + Appliqué', clic: ['OU Labo › Bloquer l’héritage', `domaine › lien « ${SEC} » › Appliqué`], raccourci: [`Set-GPInheritance -Target "${ouDn('Labo')}" -IsBlocked Yes`, `Set-GPLink -Name "${SEC}" -Target "${DC}" -Enforced Yes`] }],
  notes: () => ['Sur un vrai serveur, l’OU bloquée a un petit point d’exclamation bleu. Ici : ❗.'],
  start: () => 'Aller sur le serveur →',
  where: SRV,
  sim(v, S) {
    const dir = world(v, { extra: [{ id: 'tst', parent: 'ou-labo', first: 'Test', last: 'Labo', login: 'test.labo', memberOf: [] }] });
    dir.nodes.push({ id: 'ou-labo', kind: 'ou', name: 'Labo', parent: 'co-users' });
    const gpos = GPO_DEFAULTS(dir);
    gpos.push(gpo('gsec', SEC, 'dom'), gpo('gcom', 'Lecteurs communs', 'dom', { drives: [drive('Z:', '\\\\SRV-FS01\\Commun', 'Commun')] }), gpo('gimp', 'Imprimantes', 'co-users', { printers: [{ action: 'Mettre à jour', path: '\\\\SRV-PRN01\\Copieur', default: true }] }));
    W.gpos = gpos;
    const srv = dcServer(v, S, { dir, gpos, apps: ['gpmc', 'ps'], open: ['co', 'co-users'] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🚪 Le résultat', questions: [
      { q: 'Après tes réglages, quelles GPO venant d’au-dessus reçoit le Labo ?', options: [{ t: `Seulement « ${SEC} »`, ok: true, f: 'Oui : elle est « Appliqué », elle passe le blocage.' }, { t: 'Aucune', f: `« ${SEC} » est « Appliqué » : elle passe quand même.` }, { t: 'Toutes', f: 'Non : le blocage arrête les autres.' }] },
      { q: `Si l’OU Labo avait sa propre GPO qui contredit « ${SEC} », qui gagne ?`, options: [{ t: `« ${SEC} », car elle est Appliqué`, ok: true, f: 'Oui : un lien Appliqué gagne même contre l’OU la plus proche.' }, { t: 'La GPO du Labo, car elle est plus proche', f: 'Normalement oui… sauf contre un lien « Appliqué ».' }] }] }]);
    return h('div', {}, srv.el, ex.el);
  },
  react(e, v, st, S) {
    if (coachTool(e, v, st, S)) return;
    if (e.type === 'app-open' && e.id === 'gpmc') S.coach('Commence par l’OU Labo (Entreprise › Utilisateurs › Labo) : son menu › « Bloquer l’héritage ».');
    if (e.type === 'app-open' && e.id === 'ps') S.coach(`Set-GPInheritance -Target "${ouDn('Labo')}" -IsBlocked Yes`);
    if (e.type === 'gp-block') S.coach(e.ou.id === 'ou-labo' ? (e.on ? `Labo bloqué ✓ Maintenant le lien « ${SEC} » sur le domaine : « Appliqué ».` : 'Tu as débloqué le Labo.') : `Attention : tu as changé « ${e.ou.name} », pas le Labo.`);
    if (e.type === 'gp-enforce') S.coach(e.gpo.id === 'gsec' ? (e.on ? 'Appliqué ✓ Vérifie l’héritage du Labo (onglet « Héritage », ou Get-GPInheritance).' : 'Tu as enlevé « Appliqué ».') : `Ce n’est pas « ${SEC} » : enlève « Appliqué » sur ce lien.`);
    const lab = W.dir.nodes.find((n) => n.id === 'ou-labo');
    st.ok = !!lab?.blockInh && !!GP(SEC)?.links.find((l) => l.ou === 'dom')?.enforced;
  },
  objectives: [
    toolObj(GPMC_PS),
    { type: 'cmd', text: 'Bloque l’héritage sur l’OU Labo.', solution: (v) => (v.route === 'clic' ? 'Labo › Bloquer l’héritage' : `Set-GPInheritance -Target "${ouDn('Labo')}" -IsBlocked Yes`), hints: [(v) => (v.route === 'clic' ? 'Menu de l’OU Labo.' : 'Set-GPInheritance … -IsBlocked Yes')], done: (e) => gpEv(e) && !!W.dir.nodes.find((n) => n.id === 'ou-labo')?.blockInh },
    { type: 'cmd', text: (v) => `Mets le lien « ${SEC} » en « Appliqué ».`, solution: (v) => (v.route === 'clic' ? `entreprise.local › ${SEC} › Appliqué` : `Set-GPLink -Name "${SEC}" -Target "${DC}" -Enforced Yes`), hints: ['Le lien est sous le domaine (entreprise.local).', (v) => (v.route === 'clic' ? 'Menu du lien › « Appliqué ».' : `-Target "${DC}" -Enforced Yes`)], done: (e) => gpEv(e) && !!GP(SEC)?.links.find((l) => l.ou === 'dom')?.enforced },
    { text: 'Vérifie l’héritage du Labo.', solution: (v) => (v.route === 'clic' ? 'Labo › onglet Héritage de stratégie de groupe' : `Get-GPInheritance -Target "${ouDn('Labo')}"`), hints: ['L’onglet « Héritage » ou Get-GPInheritance.'], done: (e, v, st) => !!st.ok && ((e.type === 'gp-tab' && e.tab === 'Héritage de stratégie de groupe' && e.ou?.id === 'ou-labo') || (e.type === 'ps-gpinheritance' && e.ou.id === 'ou-labo')) },
    exObj('q', 'Réponds aux questions.', `Seulement ${SEC} ; ${SEC} gagne.`),
  ],
  quizzes: [{ after: 4, q: () => 'Faut-il bloquer l’héritage souvent ?', options: () => [{ t: 'Non, rarement : ça rend tout plus difficile à comprendre', ok: true, f: 'Oui : on préfère bien ranger les OU.' }, { t: 'Oui, partout', f: 'Non !' }, { t: 'Seulement le vendredi', f: 'Non !' }] }],
  lesson: () => ['Bloquer l’héritage : sur une OU, rien ne descend d’au-dessus.', '« Appliqué » : sur un lien, passe le blocage et gagne toujours.', 'À utiliser rarement.'],
  flemme: () => 'Set-GPInheritance -IsBlocked Yes ; Set-GPLink -Enforced Yes',
});

// ========== 7. 👑 Boss : le lecteur fantôme ==========
const CAUSES = {
  link: { label: 'Le lien de la GPO était désactivé', fix: 'Réactiver le lien (« Lien activé »)' },
  block: { label: 'L’OU du service bloquait l’héritage', fix: 'Enlever le blocage (ou mettre le lien en « Appliqué »)' },
  filter: { label: 'Le filtrage de sécurité n’incluait pas le groupe du service', fix: 'Ajouter le groupe du service au filtrage' },
};
const boss = mission({
  id: 'windows-z6-boss', island: 'windows', zone: 6, n: 9, boss: true, minutes: 18,
  title: 'Le lecteur fantôme',
  words: ['gpresult', 'gpupdate', 'heritagegpo', 'filtragesecu'],
  variant: () => ({ ...wv(), cause: /[?&]cause=(link|block|filter)/.exec(location.search)?.[1] || pick(Object.keys(CAUSES)) }),
  ticket: (v) => ({ from: v.user.full, service: v.sa.name, host: v.host, category: 'Windows › GPO', subject: 'Pas de lecteur P:', message: `Bonjour, tous les services ont le lecteur P: « Projets »… sauf nous (${v.sa.name}) ! J’ai redémarré deux fois. Merci !`, short: 'Trouver pourquoi la GPO « Lecteur Projets » ne s’applique pas, corriger, vérifier sur le PC.', solved: `${v.user.first} a son lecteur P:.` }),
  intro: () => '👑 Le boss des GPO. La méthode : 1) gpresult sur le PC, 2) la console sur le serveur, 3) corriger, 4) gpupdate + gpresult pour prouver.',
  schema: (v, st) => sch(v, st, [{ text: 'Entreprise › Utilisateurs  ←  Lecteur Projets', depth: 1, kind: 'ou' }, { text: v.sa.name, depth: 2, kind: 'ou', hl: st.ok ? null : 'bad' }]),
  kid: () => 'Quand une GPO n’arrive pas, trois causes reviennent : le lien est désactivé, l’héritage est bloqué, ou le groupe n’est pas dans le filtrage. On part du PC avec gpresult pour voir ce qui manque, puis on vérifie ces trois points dans la console.',
  compare: () => [
    ['🔗', 'Le lien', 'Activé ?'],
    ['⛔', 'L’héritage', 'Bloqué sur l’OU ?'],
    ['🎫', 'Le filtrage', 'Le groupe est sur la liste ?'],
  ],
  paths: () => [PATHS.cmd, PATHS.gpmc, PATHS.adps],
  notes: () => ['gpresult indique parfois la raison : « Filtrage : Refusé (Sécurité) ». S’il ne dit rien, la GPO n’atteint même pas le PC : regarde le lien et l’héritage.'],
  start: () => 'Aller sur les machines →',
  where: () => 'Deux machines · tu pars du PC',
  sim(v, S) {
    const dir = world(v);
    const gpos = GPO_DEFAULTS(dir);
    const g = gpo('gproj', 'Lecteur Projets', 'co-users', { drives: [drive('P:', '\\\\SRV-FS01\\Projets', 'Projets')] });
    if (v.cause === 'link') g.links = [{ ou: `ou-${v.sa.code}`, enabled: false }, { ou: `ou-${v.sb.code}`, enabled: true }];
    if (v.cause === 'block') dir.nodes.find((n) => n.id === `ou-${v.sa.code}`).blockInh = true;
    if (v.cause === 'filter') g.filter = [`GG_${v.sb.code}`, 'GG_COMPTA', 'GG_RH', 'GG_COM', 'GG_LOG', 'GG_ACCUEIL'].filter((x, i, a) => x !== `GG_${v.sa.code}` && a.indexOf(x) === i);
    gpos.push(g);
    W.gpos = gpos;
    const srv = dcServer(v, S, { dir, gpos, apps: ['gpmc', 'ps'], open: ['co', 'co-users'] });
    const gp = gpClient(S, { dir, gpos, ou: `ou-${v.sa.code}`, login: v.user.login, host: v.host });
    const pc = domainPC(v, S, { gp, show: ['cmd'] });
    const m = machines(S, [{ id: 'pc', label: `💻 PC de ${v.user.first}`, el: pc.el }, { id: 'srv', label: '🖥️ Serveur SRV-DC01', el: srv.el }], 'pc');
    const ex = exercises(S, [{ id: 'cause', kind: 'choose', title: '🔎 Le diagnostic', questions: [{ q: 'Quelle était la cause ?', options: shuffle(Object.entries(CAUSES).map(([k, c]) => ({ t: c.label, ok: k === v.cause, f: k === v.cause ? `Oui. Correction : ${c.fix}.` : 'Non : ce n’est pas ce que tu as corrigé.' }))) }] }]);
    return h('div', {}, m.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'gpresult' && !e.applied.includes('Lecteur Projets')) S.coach(e.filtered.includes('Lecteur Projets') ? '« Filtrage : Refusé (Sécurité) » : regarde l’onglet Étendue de la GPO sur le serveur.' : 'La GPO n’arrive même pas. Sur le serveur : regarde l’onglet « Héritage » de l’OU du service, et le lien.');
    if (e.type === 'gpresult' && e.applied.includes('Lecteur Projets')) { st.ok = true; S.coach('Lecteur Projets appliquée ✓'); }
    const ok = appliedGpos(W.dir, W.gpos, `ou-${v.sa.code}`, { names: [`GG_${v.sa.code}`] }).some((g) => g.id === 'gproj');
    if (ok && !st.fixed && gpEv(e)) { st.fixed = true; S.coach('Côté serveur, c’est réparé. Sur le PC : gpupdate /force, puis gpresult /r.'); }
  },
  objectives: [
    { type: 'cmd', text: 'Sur le PC : regarde ce qu’il a reçu.', solution: 'gpresult /r', hints: ['L’invite de commandes du PC.', 'gpresult /r'], done: (e) => e.type === 'gpresult' },
    { text: 'Sur le serveur : corrige ce qui bloque la GPO « Lecteur Projets ».', solution: (v) => ({ link: 'Le lien sur l’OU du service › Lien activé', block: 'OU du service › Bloquer l’héritage (décocher)', filter: `Étendue › Filtrage › Ajouter… GG_${v.sa.code}` })[v.cause], hints: ['Onglet « Héritage » de l’OU du service : la GPO y est-elle ? Lien désactivé ?', 'Puis l’onglet « Étendue » de la GPO : le filtrage.'], done: (e, v) => gpEv(e) && appliedGpos(W.dir, W.gpos, `ou-${v.sa.code}`, { names: [`GG_${v.sa.code}`] }).some((g) => g.id === 'gproj') },
    { type: 'cmd', text: 'Sur le PC : force la mise à jour.', solution: 'gpupdate /force', hints: ['gpupdate /force'], done: (e, v, st) => e.type === 'gpupdate' && e.force && !!st.fixed },
    { type: 'cmd', text: 'Prouve-le avec gpresult.', solution: 'gpresult /r', hints: ['« Lecteur Projets » doit être dans la liste.'], done: (e) => e.type === 'gpresult' && e.applied.includes('Lecteur Projets') },
    exObj('cause', 'Nomme la cause.', (v) => CAUSES[v.cause].label),
  ],
  quizzes: [{ after: 5, q: () => 'Une GPO ne s’applique pas. Tu vérifies…', options: () => [{ t: 'Le lien (activé, bonne OU), l’héritage, le filtrage, puis gpresult', ok: true, f: 'Oui : c’est la checklist.' }, { t: 'Tu recrées la GPO', f: 'Non : on trouve d’abord la cause.' }, { t: 'Tu redémarres le serveur', f: 'Non.' }] }],
  lesson: () => ['Checklist GPO : lien, héritage, filtrage.', 'gpresult /r pour voir, gpupdate /force pour relire.', 'Toujours prouver sur le PC.'],
  flemme: () => 'gpresult /r → console → corriger → gpupdate /force → gpresult /r',
});

export const WINDOWS_Z6 = [lsdou, cible, resultat, filtrage, heritage, boss];
