// Île Imprimantes · Zone 3 · « L'imprimante pour tout le service » : GPO liée à l'OU du service,
// préférence « Imprimante partagée » (\\SRV-PRINT01\IMP-…, par défaut), puis gpupdate /force sur le PC
// et vérification dans « Périphériques et imprimantes » (Panneau de configuration, ou ⊞ + R control printers).
import { mission } from '../engine.js';
import { gpoSchema } from '../schema.js';
import { baseDirectory } from '../sim/aduc.js';
import { gpmc, appliedGpos, GPO_DEFAULTS } from '../sim/gpmc.js';
import { winPC } from '../sim/winpc.js';
import { devPrinters } from '../sim/printing.js';
import { printVariant } from './imprimantes-serveur.js';
import { people, PATHS, openObj, deskCoach, viaOk } from './common.js';
import { h, pick, rint } from '../ui.js';

const OTHERS = [['Comptabilité', 'COMPTA'], ['Ressources humaines', 'RH'], ['Commercial', 'COM'], ['Logistique', 'LOG'], ['Accueil', 'ACCUEIL']];
const low = (s) => String(s || '').trim().toLowerCase().replace(/\\+$/, '');

export default mission({
  id: 'imprimantes-z3-gpo',
  island: 'imprimantes', zone: 5, n: 1, minutes: 10,
  title: 'L’imprimante pour tout le service',
  words: ['gpoimp', 'gpo', 'unc', 'gpupdate'],

  variant() {
    const b = printVariant();
    const [boss, u, c2, o] = people(4);
    const [oName, oCode] = pick(OTHERS.filter((x) => x[1] !== b.code));
    return { ...b, boss, u, c2, o, other: { name: oName, code: oCode }, path: `\\\\SRV-PRINT01\\${b.name}` };
  },
  ticket: (v) => ({
    from: v.boss.full, service: v.svcName, category: 'Impression › Déploiement',
    subject: 'La nouvelle imprimante sur tous nos PC',
    message: [`Bonjour, la nouvelle imprimante ${v.name} est sur le serveur. Peux-tu faire en sorte que TOUS les PC du service ${v.svcName} l’aient, et qu’elle soit l’imprimante par défaut ? Les futurs arrivants aussi, sans qu’on te redemande. Merci !`, fiche(v)],
    short: `GPO liée à l’OU ${v.svcName} avec l’imprimante partagée par défaut, puis gpupdate /force.`,
    solved: `Tout le service ${v.svcName} a l’imprimante ${v.name}, par défaut.`,
  }),
  intro: () => '🧭 Deux machines : le serveur SRV-DC01 (pour créer la règle) et le PC d’un collègue (pour vérifier). Sur les deux, tu pars du bureau.',
  schema: (v, st) => gpoSchema({
    dc: 'SRV-DC01', fs: 'SRV-PRINT01', share: `\\${v.name}`, gpoLabel: 'imprimante', ouName: v.svcName, linked: !!st.linkedOk,
    pcs: [
      { name: `PC de ${v.u.first}`, inOu: true, drive: st.pcOk ? '🖨️' : null, line: st.pcOk ? 'imprimante ✓' : 'pas d’imprimante' },
      { name: `PC de ${v.c2.first}`, inOu: true, drive: st.pcOk ? '🖨️' : null, line: st.pcOk ? 'imprimante ✓' : 'pas d’imprimante' },
      { name: `PC de ${v.o.first}`, inOu: false, drive: null, line: 'rien (pas concerné)' },
    ],
  }),
  kid: (v) => `Une GPO, c’est une règle écrite une fois sur le serveur, qui s’applique toute seule à tous les comptes rangés dans une OU. Ici, la règle dit : « Installe l’imprimante ${v.name} et mets-la par défaut ». On la pose sur l’OU ${v.svcName} : tous ceux du service l’ont, même les nouveaux.`,
  compare: () => [
    ['📌', 'Une GPO', 'Le règlement punaisé sur le panneau d’un étage : tous ceux qui travaillent à cet étage le suivent, même les nouveaux.'],
    ['🖨️', 'L’imprimante partagée dans la GPO', 'Une ligne du règlement : « chacun branche son PC sur l’imprimante du service ».'],
    ['✔️', 'Imprimante par défaut', 'La boîte aux lettres où vont tes lettres quand tu ne précises rien : c’est celle-là que Word choisit tout seul.'],
    ['📮', 'Le chemin \\\\serveur\\partage', 'L’adresse complète : d’abord le bâtiment (le serveur d’impression), puis la porte (le nom du partage).'],
    ['🔄', 'gpupdate /force', 'Aller relire le panneau tout de suite, au lieu d’attendre la prochaine ouverture de session.'],
  ],
  paths: () => [PATHS.gpmc, PATHS.cmd, PATHS.printers],
  notes: (v) => [
    'La GPO se crée dans « Gestion de stratégie de groupe », directement sur l’OU du service. À toi de la trouver.',
    'Dans la GPO : Configuration utilisateur › Préférences › Paramètres du Panneau de configuration › Imprimantes. Le chemin, c’est à toi de l’écrire avec la règle \\\\serveur\\partage.',
    'Ensuite, sur le PC d’un collègue : gpupdate /force, puis on vérifie dans « Périphériques et imprimantes ».',
  ],
  start: () => 'Aller sur le serveur →',
  where: (v) => `Serveur SRV-DC01, puis le PC de ${v.u.first}`,
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const users = [
      { id: 'u', parent: `ou-${v.code}`, first: v.u.first, last: v.u.last, login: v.u.login },
      { id: 'c2', parent: `ou-${v.code}`, first: v.c2.first, last: v.c2.last, login: v.c2.login },
      { id: 'o', parent: `ou-${v.other.code}`, first: v.o.first, last: v.o.last, login: v.o.login },
    ];
    const dir = baseDirectory({ services: [{ code: v.code, name: v.svcName }, v.other], users, groups: [{ id: 'gs', name: `GG_${v.code}` }] });
    const gpos = GPO_DEFAULTS(dir);
    st.dir = dir; st.gpos = gpos;
    const srv = gpmc({ S, dir, gpos, open: ['co', 'co-users'], desk: {} });

    const pc = { host: `PC-${v.code}-${String(rint(1, 20)).padStart(2, '0')}`, user: v.u.login, domain: 'ENTREPRISE', drives: [], printers: [] };
    const shares = { [low(v.path)]: true, ...Object.fromEntries(v.others.map((p) => [low(`\\\\SRV-PRINT01\\${p.share}`), true])) };
    const dp = devPrinters({ S, pc });
    const commands = {
      async gpupdate(args, io) {
        if (args && !/^\/force$|^\/target:user( \/force)?$|^\/force \/target:user$/.test(args)) return io.print('Syntaxe : gpupdate [/target:{computer | user}] [/force]\nExemple : gpupdate /force\n');
        io.print('Mise à jour de la stratégie...\n\n');
        await io.wait(1400);
        const applied = appliedGpos(dir, gpos, `ou-${v.code}`);
        const got = [], bad = [];
        for (const g of applied) for (const p of g.user.printers || []) {
          if (p.action === 'Supprimer') continue;
          if (!shares[low(p.path)]) { bad.push(p.path); continue; }
          const name = p.path.trim().split('\\').pop();
          got.push({ name, path: p.path, server: 'SRV-PRINT01', default: !!p.default });
        }
        pc.printers = got;
        if (got.some((p) => p.default)) pc.printers.forEach((p, i) => { p.default = p.default && i === got.findIndex((x) => x.default); });
        io.print(`${args.includes('user') ? '' : 'La mise à jour de la stratégie d’ordinateur s’est terminée sans erreur.\n\n'}La mise à jour de la stratégie utilisateur s’est terminée sans erreur.\n`);
        dp.refresh();
        S.emit('gpupdate', { force: args.includes('/force'), printers: got, bad });
      },
    };
    const win = winPC({ S, pc, commands, apps: ['cmd'], extraApps: [dp.app], desk: { run: { cmd: 'cmd', 'control printers': 'printers' }, links: { printers: 'printers' } } });

    const tabsBar = h('div', { class: 'machines' });
    const wrap = h('div', {}, tabsBar, srv.el, win.el);
    function showMachine(m) {
      srv.el.hidden = m !== 'srv'; win.el.hidden = m !== 'pc';
      tabsBar.replaceChildren(
        h('button', { class: m === 'srv' ? 'on' : '', onclick: () => showMachine('srv') }, '🖥️ Serveur SRV-DC01'),
        h('button', { class: m === 'pc' ? 'on' : '', onclick: () => showMachine('pc') }, `💻 PC de ${v.u.first}`));
      S.emit('machine', { m });
    }
    showMachine('srv');
    return wrap;
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { gpmc: '« Gestion de stratégie de groupe »', cmd: 'l’invite de commandes', printers: '« Périphériques et imprimantes »' })) return;
    const svcOu = `ou-${v.code}`;
    const ours = () => st.gpos.find((g) => g.links.some((l) => l.ou === svcOu && l.enabled) && g.id !== 'ddp');
    const prnOk = (g) => g && (g.user.printers || []).some((p) => low(p.path) === low(v.path) && p.default && p.action !== 'Supprimer');
    st.linkedOk = !!ours();
    st.gpoReady = prnOk(ours());
    if (e.type === 'app-open' && e.id === 'gpmc' && viaOk(e.via, v.route) && !st.linkedOk) S.coach(`Voici la console des GPO. Ouvre Entreprise › Utilisateurs et trouve l’OU du service ${v.svcName}.`);
    if (e.type === 'app-open' && e.id === 'cmd' && viaOk(e.via, v.route) && !st.pcOk) S.coach('Invite de commandes ouverte ✓ Demande au PC de relire les règles tout de suite (la commande des GPO, avec l’option qui force).');
    if (e.type === 'gp-select' && e.ou === svcOu && !st.linkedOk) S.coach(`Tu es sur l’OU ${v.svcName}. Touche-la encore : « Créer un objet GPO dans ce domaine, et le lier ici… ».`);
    if (e.type === 'gp-new-open') {
      if (e.ou === svcOu) S.coach('Bonne OU ✓ Donne-lui un nom clair : ce qu’elle fait + pour qui (par exemple « Imprimante - … »).');
      else if (e.ou === 'dom') S.coach('Attention : liée au domaine entier, la règle toucherait TOUT le monde. Annule et choisis l’OU du service.');
      else if (e.ou === 'co-groups') S.coach('Attention : une GPO s’applique aux comptes rangés dans l’OU. Dans « Groupes », il n’y a pas de comptes ! Choisis l’OU du service.');
      else S.coach(`Ce n’est pas l’OU ${v.svcName}. Annule et choisis la bonne.`);
    }
    if (e.type === 'gp-created' || e.type === 'gp-linked') {
      if (e.ou.id === svcOu) S.coach('GPO créée et liée ✓ Elle est vide. Touche-la encore › « Modifier… ».');
      else S.coach(`Cette GPO est liée à « ${e.ou.name} », pas à ${v.svcName}. Supprime ce lien (menu du lien › Supprimer) et lie-la au bon endroit.`);
    }
    if (e.type === 'gp-edit') S.coach('Dans l’éditeur : Configuration utilisateur › Préférences › Paramètres du Panneau de configuration › Imprimantes.');
    if (e.type === 'gpe-select' && e.id === 'printers') S.coach('Touche encore « Imprimantes » : Nouveau › Imprimante partagée.');
    if (e.type === 'gpe-select' && e.id === 'drives') S.coach('Ça, ce sont les lecteurs réseau. L’imprimante est dans « Paramètres du Panneau de configuration ».');
    if (e.type === 'gpe-select' && (e.id === 'pc-pref' || e.id === 'pc-pref-cp' || e.id === 'pc-pref-win')) S.coach('Ça, c’est la partie « ordinateur ». Ici, on donne l’imprimante à l’UTILISATEUR : va dans Configuration utilisateur.');
    if (e.type === 'gpe-new-printer') S.coach('Action « Mettre à jour ». Chemin : écris le chemin réseau de l’imprimante (\\\\serveur\\partage). Et le ticket demande qu’elle soit par défaut.');
    if (e.type === 'gp-printer-saved') {
      const p = e.printer;
      if (low(p.path) !== low(v.path)) S.coach(pathHelp(p.path, v));
      else if (p.action === 'Supprimer') S.coach('« Supprimer » enlèverait l’imprimante ! Choisis « Mettre à jour ».');
      else if (!p.default) S.coach('Le ticket demande qu’elle soit l’imprimante PAR DÉFAUT. Ouvre-la (double-touche) et coche la case.');
      else if (!e.gpo.links.some((l) => l.ou === svcOu)) S.coach('L’imprimante est bonne, mais cette GPO n’est pas liée à l’OU du service.');
      else S.coach(`Règle prête ✓ Ferme l’éditeur, puis passe sur « 💻 PC de ${v.u.first} » (en haut). Là aussi, tu pars du bureau.`);
    }
    if (e.type === 'machine' && e.m === 'pc' && !st.gpoReady) S.coach('Le PC ne recevra rien tant que la GPO n’est pas prête sur le serveur.');
    if (e.type === 'gpupdate') {
      const mine = e.printers.find((p) => low(p.path) === low(v.path));
      st.pcOk = !!(mine && mine.default);
      if (st.pcOk) S.coach(`C’est appliqué ✓ Ouvre « Périphériques et imprimantes » pour le voir (${v.route === 'clic' ? 'Panneau de configuration' : '⊞ Windows + R › control printers'}).`);
      else if (e.bad.length) S.coach(`Le PC n’a pas trouvé « ${e.bad[0]} ». Vérifie le chemin dans la GPO, puis refais gpupdate /force.`);
      else if (mine) S.coach('L’imprimante arrive, mais pas en « par défaut ». Coche la case dans la GPO, puis refais gpupdate /force.');
      else S.coach(st.gpoReady ? 'Hmm, rien reçu. La GPO est-elle bien liée et le lien activé ?' : 'Rien de nouveau : la GPO n’est pas encore prête sur le serveur.');
    }
    if (e.type === 'app-open' && e.id === 'printers' && viaOk(e.via, v.route)) S.coach(st.pcOk ? `La voilà, avec la coche verte ✔ : c’est l’imprimante par défaut. Touche-la deux fois › « Imprimer une page de test ».` : 'Pas encore d’imprimante du service ici : fais d’abord gpupdate /force.');
    if (e.type === 'dp-test') {
      st.tested = low(e.printer.path) === low(v.path);
      if (!st.tested) S.coach('Ce n’est pas l’imprimante du service.');
    }
  },
  objectives: [
    openObj('gpmc', '« Gestion de stratégie de groupe »', PATHS.gpmc),
    {
      text: 'Serveur : crée une GPO liée à l’OU du service.',
      solution: (v) => `Gestion de stratégie de groupe › entreprise.local › Entreprise › Utilisateurs › ${v.svcName} › menu › « Créer un objet GPO dans ce domaine, et le lier ici… » › Nom : Imprimante - ${v.svcName} › OK.`,
      hints: ['Dans l’arbre, ouvre Entreprise › Utilisateurs. Quel service a demandé l’imprimante ? Touche son OU.', 'Touche-la encore : « Créer un objet GPO dans ce domaine, et le lier ici… ». Donne un nom clair : ce qu’elle fait + pour qui.'],
      done: (e, v, st) => (e.type === 'gp-created' || e.type === 'gp-linked') && st.linkedOk,
    },
    {
      text: 'Modifie la GPO : ajoute l’imprimante partagée, par défaut (écris toi-même le chemin).',
      solution: (v) => `Menu de la GPO › Modifier… › Configuration utilisateur › Préférences › Paramètres du Panneau de configuration › Imprimantes › Nouveau › Imprimante partagée : Mettre à jour, ${v.path}, ☑ par défaut › OK.`,
      hints: ['Touche la GPO (sous l’OU), puis encore : « Modifier… ». Puis Configuration utilisateur › Préférences › Paramètres du Panneau de configuration › Imprimantes.', (v) => `Le chemin : deux barres \\\\, le nom du serveur d’impression, une barre \\, le nom du partage. Serveur SRV-PRINT01, partage ${v.name}.`],
      done: (e, v, st) => e.type === 'gp-printer-saved' && st.gpoReady,
    },
    { ...openObj('cmd', 'l’invite de commandes', PATHS.cmd), text: (v) => (v.route === 'clic' ? 'Sur le PC : ouvre l’invite de commandes en cliquant (menu Démarrer).' : 'Sur le PC : ouvre l’invite de commandes avec ⊞ Windows + R.') },
    {
      type: 'cmd',
      text: 'Sur le PC : force la mise à jour des GPO.',
      solution: 'gpupdate /force',
      hints: ['La commande des GPO commence par « gp » + « update » (mise à jour).', 'gpupdate, avec l’option /force.'],
      done: (e, v, st) => e.type === 'gpupdate' && st.pcOk,
    },
    { ...openObj('printers', '« Périphériques et imprimantes »', PATHS.printers), text: (v) => (v.route === 'clic' ? 'Sur le PC : ouvre « Périphériques et imprimantes » en cliquant (Panneau de configuration).' : 'Sur le PC : ouvre « Périphériques et imprimantes » avec ⊞ Windows + R.') },
    {
      text: 'Imprime une page de test depuis le PC.',
      solution: (v) => `Touche ${v.name} deux fois › « Imprimer une page de test ».`,
      hints: ['L’imprimante par défaut a une coche verte ✔.', 'Touche-la une 2ᵉ fois : son menu s’ouvre.'],
      done: (e, v, st) => e.type === 'dp-test' && st.tested,
    },
  ],
  quizzes: [
    {
      after: 2,
      q: () => 'Pourquoi passer par une GPO plutôt qu’installer l’imprimante PC par PC ?',
      options: () => [
        { t: 'Une seule règle, et tous les PC du service l’ont, même les futurs', ok: true, f: 'Oui ! Un nouvel arrivant rangé dans l’OU reçoit l’imprimante tout seul, à sa première connexion.' },
        { t: 'Parce que l’imprimante va plus vite', f: 'Non, la vitesse ne change pas. On gagne du temps d’installation.' },
        { t: 'Parce qu’on ne peut pas installer une imprimante à la main', f: 'On peut, mais sur 30 PC… et à refaire pour chaque nouveau !' },
      ],
    },
    {
      after: 4,
      q: () => 'Que veut dire « imprimante par défaut » ?',
      options: () => [
        { t: 'Celle qui est choisie toute seule quand on imprime sans rien préciser', ok: true, f: 'Exactement : sur le PC, elle a une coche verte ✔.' },
        { t: 'Celle qui est en panne', f: 'Non, « par défaut » veut dire « choisie automatiquement ».' },
        { t: 'La seule imprimante autorisée', f: 'Non : on peut toujours en choisir une autre au moment d’imprimer.' },
      ],
    },
  ],
  lesson: (v) => [
    `GPO liée à l’OU ${v.svcName} (Gestionnaire de serveur › Outils, ou ⊞ + R gpmc.msc).`,
    `Configuration utilisateur › Préférences › Paramètres du Panneau de configuration › Imprimantes › Imprimante partagée : ${v.path}, par défaut.`,
    'Sur le PC : gpupdate /force, puis « Périphériques et imprimantes » (Panneau de configuration, ou ⊞ + R control printers).',
  ],
  flemme: (v) => `GPO sur l’OU › Imprimantes › ${v.path} par défaut › gpupdate /force › control printers.`,
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 La règle à créer'),
    [['Service', v.svcName], ['Serveur d’impression', 'SRV-PRINT01'], ['Nom du partage', v.name]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'OU où lier la GPO'), h('code', {}, '? (celle du service)')),
    h('div', { class: 'q' }, h('span', {}, 'Chemin de l’imprimante'), h('code', {}, '? (règle : \\\\serveur\\partage)')));
}
// Explique ce qui cloche dans le chemin, sans donner la réponse.
function pathHelp(p, v) {
  const t = p.trim();
  if (!t.startsWith('\\\\')) return 'Un chemin réseau commence par DEUX barres « \\\\ » (la barre penchée vers la gauche), puis le nom du serveur.';
  if (t.includes('/')) return 'Attention au sens des barres : c’est « \\ » (penchée vers la gauche), pas « / ».';
  const [srv, share] = t.slice(2).split('\\');
  if ((srv || '').toLowerCase() !== 'srv-print01') return `Le serveur n’est pas le bon : « ${srv || '(vide)'} ». L’imprimante est partagée par le serveur d’impression (regarde la fiche).`;
  if (!share) return 'Il manque le nom du partage : après le serveur, une barre « \\ », puis le nom du partage.';
  return `Le partage « ${share} » n’est pas celui de l’imprimante du service. Regarde la fiche.`;
}
