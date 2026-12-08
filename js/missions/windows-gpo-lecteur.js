// Île Windows & GPO · Zone 3 · « Un lecteur réseau pour tout le service » : GPO + préférence « Lecteur mappé » + gpupdate /force.
import { mission } from '../engine.js';
import { gpoSchema } from '../schema.js';
import { baseDirectory } from '../sim/aduc.js';
import { gpmc, appliedGpos, GPO_DEFAULTS } from '../sim/gpmc.js';
import { winPC } from '../sim/winpc.js';
import { people } from './common.js';
import { h, pick, rint } from '../ui.js';

const SVCS = [
  { code: 'COMPTA', name: 'Comptabilité', share: 'Compta', files: ['Factures 2026', 'Banque', 'Bilan 2025.xlsx', 'Notes de frais.xlsx'] },
  { code: 'RH', name: 'Ressources humaines', share: 'RH', files: ['Contrats', 'Plannings', 'Registre du personnel.xlsx'] },
  { code: 'COM', name: 'Commercial', share: 'Commercial', files: ['Devis', 'Clients', 'Tarifs 2026.pdf'] },
];
const low = (s) => s.trim().toLowerCase().replace(/\\+$/, '');

export default mission({
  id: 'windows-z3-gpo-lecteur',
  island: 'windows', zone: 2, minutes: 9,
  title: 'Un lecteur réseau pour tout le service',
  words: ['gpo', 'lecteurmappe', 'gpupdate', 'unc'],

  variant() {
    const [boss, u, c2, o] = people(4);
    const svc = pick(SVCS), other = pick(SVCS.filter((s) => s !== svc));
    const letter = pick(['S:', 'P:', 'T:', 'G:']);
    return { boss, u, c2, o, svc, other, letter, path: `\\\\SRV-FS01\\${svc.share}`, gpoName: `Lecteur ${letter[0]} - ${svc.share}`, ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.boss.full, service: v.svc.name, category: 'Postes › Lecteurs réseau',
    subject: `Lecteur ${v.letter} pour tout le service`,
    message: [`Bonjour, au service ${v.svc.name}, chacun doit retrouver le dossier partagé du service en lecteur ${v.letter} sur son PC. Et pour les futurs arrivants aussi, sans qu’on te redemande à chaque fois. Merci !`, fiche(v)],
    short: `GPO liée à l’OU ${v.svc.name} avec un lecteur ${v.letter} → ${v.path}, puis gpupdate /force.`,
    solved: `Tout le service ${v.svc.name} a le lecteur ${v.letter}.`,
  }),
  intro: () => '🧭 Cette fois, il y a deux machines : le serveur (pour créer la règle) et le PC d’un collègue (pour vérifier).',
  schema: (v, st) => gpoSchema({
    dc: 'SRV-DC01', fs: 'SRV-FS01', share: `\\${v.svc.share}`, gpoLabel: `« ${v.gpoName} »`, ouName: v.svc.name, linked: !!st.linkedOk,
    pcs: [
      { name: `PC de ${v.u.first}`, inOu: true, drive: st.pcOk ? v.letter : null, line: st.pcOk ? `lecteur ${v.letter} ✓` : 'pas de lecteur' },
      { name: `PC de ${v.c2.first}`, inOu: true, drive: st.pcOk ? v.letter : null, line: st.pcOk ? `lecteur ${v.letter} ✓` : 'pas de lecteur' },
      { name: `PC de ${v.o.first}`, inOu: false, drive: null, line: 'rien (pas concerné)' },
    ],
  }),
  kid: (v) => `Une GPO, c’est une règle écrite une seule fois sur le serveur, qui s’applique toute seule à tous les comptes rangés dans une OU. Ici, la règle dit : « Mets le dossier ${v.svc.share} en lecteur ${v.letter} ». On la pose sur l’OU ${v.svc.name} : tous ceux du service l’ont, même les nouveaux. Les autres services ne sont pas touchés.`,
  notes: (v) => [
    `La GPO se crée dans « Gestion de stratégie de groupe », directement sur l’OU ${v.svc.name}.`,
    `On la « modifie » pour ajouter un lecteur mappé : ${v.letter} → ${v.path}. Ce chemin s’appelle un chemin UNC : \\\\serveur\\partage.`,
    'Les PC lisent les GPO à l’ouverture de session (et toutes les 90 minutes environ). Pour ne pas attendre : gpupdate /force.',
  ],
  start: () => 'Aller sur le serveur →',
  where: () => 'Serveur SRV-DC01, puis le PC d’un collègue',
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const users = [
      { id: 'u', parent: `ou-${v.svc.code}`, first: v.u.first, last: v.u.last, login: v.u.login },
      { id: 'c2', parent: `ou-${v.svc.code}`, first: v.c2.first, last: v.c2.last, login: v.c2.login },
      { id: 'o', parent: `ou-${v.other.code}`, first: v.o.first, last: v.o.last, login: v.o.login },
    ];
    const dir = baseDirectory({ services: [v.svc, v.other].map((s) => ({ code: s.code, name: s.name })), users, groups: [{ id: 'gs', name: `GG_${v.svc.code}` }] });
    const gpos = GPO_DEFAULTS(dir);
    st.dir = dir; st.gpos = gpos;
    const srv = gpmc({ S, dir, gpos, open: ['co', 'co-users'] });

    const pc = { host: `PC-${v.svc.code}-${String(rint(1, 20)).padStart(2, '0')}`, user: v.u.login, domain: 'ENTREPRISE', drives: [] };
    let applied = appliedGpos(dir, gpos, `ou-${v.svc.code}`), last = new Date();
    const shares = { [low(v.path)]: v.svc.files, [low(`\\\\SRV-FS01\\${v.other.share}`)]: v.other.files };
    const commands = {
      async gpupdate(args, io) {
        if (args && !/^\/force$|^\/target:user( \/force)?$|^\/force \/target:user$/.test(args)) return io.print('Syntaxe : gpupdate [/target:{computer | user}] [/force]\nExemple : gpupdate /force\n');
        io.print('Mise à jour de la stratégie...\n\n');
        await io.wait(1400);
        applied = appliedGpos(dir, gpos, `ou-${v.svc.code}`); last = new Date();
        let n = 0;
        pc.drives = [];
        for (const g of applied) for (const d of g.user.drives) {
          if (d.action === 'Supprimer') continue;
          const letter = d.letter.startsWith('(') ? 'E:' : d.letter;
          const files = shares[low(d.path)];
          pc.drives = pc.drives.filter((x) => x.letter !== letter);
          pc.drives.push({ letter, label: d.label, path: d.path, ok: !!files, files, why: `Windows ne trouve pas « ${d.path} ». Vérifie l’orthographe du chemin dans la GPO.` });
          n++;
        }
        io.print(`${args.includes('user') ? '' : 'La mise à jour de la stratégie d’ordinateur s’est terminée sans erreur.\n\n'}La mise à jour de la stratégie utilisateur s’est terminée sans erreur.\n`);
        win.refresh();
        S.emit('gpupdate', { force: args.includes('/force'), drives: pc.drives, applied: applied.map((g) => g.name), mapped: n });
      },
      async gpresult(args, io) {
        if (!/\/r\b/.test(args)) return io.print('Pour un résumé, tape : gpresult /r\n');
        await io.wait(700);
        const ouPath = `OU=${v.svc.name},OU=Utilisateurs,OU=Entreprise,DC=entreprise,DC=local`;
        io.print(`\nOutil de résultat du système d’exploitation Microsoft (R) Windows (R) v2.0\n© Microsoft Corporation. Tous droits réservés.\n\nDonnées RSOP pour ENTREPRISE\\${v.u.login} sur ${pc.host} : mode journalisation\n\nPARAMÈTRES UTILISATEUR\n----------------------\n    CN=${v.u.full},${ouPath}\n    Dernière application de la stratégie de groupe : ${last.toLocaleDateString('fr-FR')} à ${last.toLocaleTimeString('fr-FR')}\n    Stratégie de groupe appliquée depuis :      SRV-DC01.entreprise.local\n\n    Objets Stratégie de groupe appliqués\n    -------------------------------------\n${[...applied].reverse().map((g) => `        ${g.name}\n`).join('')}\n`);
        S.emit('gpresult', { applied: applied.map((g) => g.name) });
      },
    };
    const win = winPC({ S, pc, commands, apps: ['cmd', 'explorer'] });

    // Deux machines : on passe de l'une à l'autre avec les onglets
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
    st.showMachine = showMachine;
    return wrap;
  },
  react(e, v, st, S) {
    const svcOu = `ou-${v.svc.code}`;
    const ours = () => st.gpos.find((g) => g.links.some((l) => l.ou === svcOu && l.enabled) && g.id !== 'ddp');
    const driveOk = (g) => g && g.user.drives.some((d) => low(d.path) === low(v.path) && d.letter === v.letter && d.action !== 'Supprimer');
    st.linkedOk = !!ours();
    if (e.type === 'gp-select' && e.ou === svcOu && !st.linkedOk) S.coach(`Tu es sur l’OU ${v.svc.name}. Touche-la encore : « Créer un objet GPO dans ce domaine, et le lier ici… ».`);
    if (e.type === 'gp-new-open') {
      if (e.ou === svcOu) S.coach(`Donne-lui un nom clair : ${v.gpoName}.`);
      else if (e.ou === 'dom') S.coach('Attention : liée au domaine entier, la règle toucherait TOUT le monde. Annule et choisis l’OU du service.');
      else if (e.ou === 'co-groups') S.coach('Attention : une GPO s’applique aux comptes rangés dans l’OU. Dans « Groupes », il n’y a pas de comptes ! Choisis l’OU du service.');
      else S.coach(`Ce n’est pas l’OU ${v.svc.name}. Annule et choisis la bonne.`);
    }
    if (e.type === 'gp-created' || e.type === 'gp-linked') {
      if (e.ou.id === svcOu) S.coach('GPO créée et liée ✓ Elle est vide. Touche-la encore › « Modifier… ».');
      else S.coach(`Cette GPO est liée à « ${e.ou.name} », pas à ${v.svc.name}. Supprime ce lien (menu du lien › Supprimer) et lie-la au bon endroit.`);
    }
    if (e.type === 'gp-edit') S.coach('Dans l’éditeur : Configuration utilisateur › Préférences › Paramètres Windows › Mappages de lecteurs.');
    if (e.type === 'gpe-select' && e.id === 'drives') S.coach('Touche encore « Mappages de lecteurs » : Nouveau › Lecteur mappé.');
    if (e.type === 'gpe-select' && (e.id === 'pc-pref' || e.id === 'pc-pref-win')) S.coach('Ça, c’est la partie « ordinateur ». Un lecteur réseau se donne à l’UTILISATEUR : va dans Configuration utilisateur.');
    if (e.type === 'gpe-new-drive') S.coach(`Action « Mettre à jour », Emplacement ${v.path}, coche Reconnecter, Nommer « ${v.svc.share} », lettre ${v.letter}.`);
    if (e.type === 'gp-drive-saved') {
      const d = e.drive;
      if (low(d.path) !== low(v.path)) S.coach(`Le chemin doit être exactement ${v.path} (deux barres obliques \\\\ au début).`);
      else if (d.letter !== v.letter) S.coach(`La lettre demandée est ${v.letter}. Ouvre le lecteur (double-touche) pour corriger.`);
      else if (d.action === 'Supprimer') S.coach('« Supprimer » enlèverait le lecteur ! Choisis « Mettre à jour ».');
      else if (!e.gpo.links.some((l) => l.ou === svcOu)) S.coach('Le lecteur est bon, mais cette GPO n’est pas liée à l’OU du service.');
      else S.coach(`Lecteur prêt ✓ Ferme l’éditeur, puis passe sur « 💻 PC de ${v.u.first} » (en haut) et tape gpupdate /force.`);
    }
    st.gpoReady = driveOk(ours());
    if (e.type === 'machine' && e.m === 'pc' && !st.gpoReady) S.coach('Le PC ne recevra rien tant que la GPO n’est pas prête sur le serveur.');
    if (e.type === 'gpupdate') {
      st.pcOk = e.drives.some((d) => d.letter === v.letter && d.ok);
      if (st.pcOk) S.coach(`C’est appliqué ✓ Ouvre l’« Explorateur » (barre des tâches) : le lecteur ${v.letter} est là.`);
      else if (e.drives.some((d) => !d.ok)) S.coach('Le lecteur arrive, mais le chemin est faux. Corrige-le dans la GPO sur le serveur, puis refais gpupdate /force.');
      else S.coach(st.gpoReady ? 'Hmm, rien reçu. La GPO est-elle bien liée et le lien activé ?' : 'Rien de nouveau : la GPO n’est pas encore prête sur le serveur.');
    }
    if (e.type === 'drive-open' && e.ok) S.coach(`Les fichiers du service sont là ✓ Et ${v.c2.first} aura la même chose à sa prochaine connexion.`);
  },
  objectives: [
    {
      text: 'Serveur : crée une GPO liée à l’OU du service.',
      solution: (v) => `Gestion de stratégie de groupe › entreprise.local › Entreprise › Utilisateurs › ${v.svc.name} › menu › « Créer un objet GPO dans ce domaine, et le lier ici… » › Nom : ${v.gpoName} › OK.`,
      hints: [(v) => `Dans l’arbre, ouvre Entreprise › Utilisateurs, puis touche « ${v.svc.name} ».`, 'Touche-la encore : « Créer un objet GPO dans ce domaine, et le lier ici… ».'],
      done: (e, v, st) => (e.type === 'gp-created' || e.type === 'gp-linked') && st.linkedOk,
    },
    {
      text: 'Modifie la GPO : ajoute le lecteur mappé.',
      solution: (v) => `Menu de la GPO › Modifier… › Configuration utilisateur › Préférences › Paramètres Windows › Mappages de lecteurs › Nouveau › Lecteur mappé : Mettre à jour, ${v.path}, Reconnecter, « ${v.svc.share} », ${v.letter} › OK.`,
      hints: ['Touche la GPO (sous l’OU), puis encore une fois : « Modifier… ».', 'Configuration utilisateur › Préférences › Paramètres Windows › Mappages de lecteurs › Nouveau › Lecteur mappé.'],
      done: (e, v, st) => e.type === 'gp-drive-saved' && st.gpoReady,
    },
    {
      type: 'cmd',
      text: 'Sur le PC : force la mise à jour des GPO.',
      solution: 'gpupdate /force',
      hints: [(v) => `Passe sur « 💻 PC de ${v.u.first} » avec le bouton tout en haut du simulateur.`, 'Dans l’invite de commandes, la commande est gpupdate, avec l’option /force.'],
      done: (e, v, st) => e.type === 'gpupdate' && st.pcOk,
    },
    {
      text: 'Ouvre l’Explorateur et le lecteur réseau.',
      solution: (v) => `Barre des tâches › Explorateur › « ${v.svc.share} (\\\\SRV-FS01) (${v.letter}) ».`,
      hints: ['En bas, dans la barre des tâches : l’icône dossier jaune (Explorateur).', (v) => `Dans « Emplacements réseau », touche le lecteur ${v.letter}.`],
      done: (e) => e.type === 'drive-open' && e.ok,
    },
  ],
  quizzes: [
    {
      after: 0,
      q: () => 'Sur quoi faut-il lier la GPO pour qu’elle touche seulement le service ?',
      options: (v) => [
        { t: `Sur l’OU « ${v.svc.name} »`, ok: true, f: 'Oui : une GPO s’applique aux comptes rangés dans l’OU où elle est liée (et dans les OU en dessous).' },
        { t: 'Sur le domaine entreprise.local', f: 'Là, elle toucherait TOUT le monde dans l’entreprise. Trop large !' },
        { t: `Sur le groupe GG_${v.svc.code}`, f: 'Piège classique : une GPO se lie à une OU (ou au domaine), pas à un groupe.' },
      ],
    },
    {
      after: 2,
      q: () => 'À quoi sert « /force » dans gpupdate /force ?',
      options: () => [
        { t: 'À relire et réappliquer TOUTES les règles maintenant, sans attendre', ok: true, f: 'Exactement. Sinon, le PC attend la prochaine ouverture de session (ou ~90 minutes).' },
        { t: 'À redémarrer le PC de force', f: 'Non, le PC ne redémarre pas. Il relit juste les GPO.' },
        { t: 'À supprimer les anciennes règles', f: 'Non : il réapplique toutes les règles, anciennes et nouvelles.' },
      ],
    },
  ],
  lesson: (v) => [
    `Gestion de stratégie de groupe : « Créer un objet GPO… et le lier ici » sur l’OU ${v.svc.name}.`,
    `Modifier › Configuration utilisateur › Préférences › Mappages de lecteurs : ${v.letter} → ${v.path}.`,
    'Sur le PC : gpupdate /force pour l’appliquer tout de suite (gpresult /r pour vérifier).',
  ],
  flemme: (v) => `GPO liée à l’OU › Mappages de lecteurs ${v.letter} → ${v.path} › gpupdate /force sur le PC.`,
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 La règle à créer'),
    [['OU', `Entreprise › Utilisateurs › ${v.svc.name}`], ['Nom de la GPO', v.gpoName], ['Lettre', v.letter], ['Chemin (UNC)', v.path], ['Nommer en tant que', v.svc.share]]
      .map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))));
}
