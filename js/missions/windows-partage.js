// Île Windows & GPO · Zone 4 · « Un dossier pour le service » : partager un dossier (Partage avancé) et donner les droits NTFS au groupe.
// Règles : on part du bureau (serveur puis PC), deux chemins (Démarrer / ⊞+E ; Explorateur + barre d'adresse / ⊞+R \\serveur\partage),
// et c'est l'élève qui trouve le nom du groupe, le chemin réseau et le bon niveau de droit.
import { mission } from '../engine.js';
import { shareSchema } from '../schema.js';
import { fileServer, effective } from '../sim/fileserver.js';
import { winPC } from '../sim/winpc.js';
import { people, PATHS, openObj, deskCoach, viaOk } from './common.js';
import { h, pick, rint } from '../ui.js';

const SVCS = [['QUALITE', 'Qualité', 'Qualite'], ['MARKETING', 'Marketing', 'Marketing'], ['ACHATS', 'Achats', 'Achats'], ['JURIDIQUE', 'Juridique', 'Juridique']];
const RULE = 'GG_ puis le nom du service, en MAJUSCULES, sans accent ni espace';
const inh = (who) => ({ who, allow: ['Contrôle total', 'Modification', 'Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture', 'Écriture'], deny: [], inherited: true });
const baseNtfs = () => [inh('Administrateurs'), inh('Système'), { ...inh('CREATEUR PROPRIETAIRE') }];
const OPEN_SHARE = { goal: 'Ouvrir le dossier partagé depuis le PC', clic: ['⊞ Démarrer', 'Système Windows', 'Explorateur de fichiers', 'barre d’adresse : \\\\serveur\\partage', 'Entrée'], raccourci: ['⊞ Windows + R', 'taper \\\\serveur\\partage', 'OK'] };

export default mission({
  id: 'windows-z4-partage',
  island: 'windows', zone: 8, n: 1, minutes: 10,
  title: 'Un dossier pour le service',
  words: ['partage', 'ntfs', 'droits', 'unc'],

  variant() {
    const [boss, u] = people(2);
    const [code, name, folder] = pick(SVCS);
    return { boss, u, code, name, folder, group: `GG_${code}`, path: `\\\\SRV-FS01\\${folder}`, ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.boss.full, service: v.name, category: 'Fichiers › Droits d’accès',
    subject: `Dossier partagé pour le service ${v.name}`,
    message: [`Bonjour, le dossier « ${v.folder} » a été créé sur le serveur de fichiers, mais personne ne peut l’ouvrir. Tout le service ${v.name} doit pouvoir y lire ET y enregistrer des fichiers. Les autres services, non. Merci !`, fiche(v)],
    short: `Partager le dossier ${v.folder}, puis donner le bon droit au groupe du service ${v.name}.`,
    solved: `Le service ${v.name} peut lire et écrire dans ${v.path}.`,
  }),
  intro: () => '🧭 Deux machines : le serveur de fichiers SRV-FS01 (pour régler), et le PC d’une personne du service (pour tester). Sur les deux, tu pars du bureau.',
  schema: (v, st) => shareSchema({
    user: `PC de ${v.u.first}`, group: st.ntfsOk ? v.group : 'GG_…', folder: v.folder, server: 'SRV-FS01',
    share: st.shareWrite ? { state: 'ok', sub: 'partagé, Modifier ✓' } : st.shared ? { state: 'half', sub: 'partagé, Lecture seule' } : { state: 'bad', sub: 'pas partagé' },
    ntfs: st.ntfsOk ? { state: 'ok', sub: `${v.group} : Modification ✓` } : { state: 'bad', sub: 'groupe absent' },
  }),
  kid: (v) => `Pour atteindre le dossier depuis son PC, ${v.u.first} doit passer deux portes. La 1re, c’est le PARTAGE : la porte d’entrée depuis le réseau. La 2e, c’est la sécurité NTFS : la serrure du dossier lui-même. Si une des deux portes dit « tu peux seulement regarder », alors on peut seulement regarder. C’est toujours la porte la plus stricte qui gagne.`,
  compare: () => [
    ['🚪', 'Le partage', 'La porte de l’immeuble, côté rue : sans elle, depuis le réseau, on ne voit même pas le dossier.'],
    ['🔐', 'La sécurité NTFS', 'La serrure de l’appartement : elle décide qui entre, et s’il peut seulement regarder ou aussi déposer des choses.'],
    ['⚖️', 'La plus stricte gagne', 'Si la porte de l’immeuble dit « regarde seulement », la clé de l’appartement ne sert à rien : on regarde seulement.'],
    ['🎫', 'Le groupe', 'Le badge du service : on règle la serrure pour le badge, pas pour chaque personne.'],
    ['📮', '\\\\SRV-FS01\\Dossier', 'L’adresse pour venir depuis un PC : d’abord l’immeuble (le serveur), puis la porte (le partage).'],
  ],
  paths: () => [PATHS.explorer, OPEN_SHARE],
  notes: (v) => [
    `Le dossier D:\\Partages\\${v.folder} existe sur SRV-FS01, mais il n’est pas partagé : depuis le réseau, il est invisible.`,
    'Piège : par défaut, un nouveau partage donne seulement « Lecture » à Tout le monde. Le ticket demande lire ET écrire : à toi de choisir le bon niveau.',
    `Ensuite, onglet Sécurité (NTFS) : on donne le droit au groupe du service. Règle de nommage : ${RULE}.`,
  ],
  start: () => 'Aller sur le serveur de fichiers →',
  where: () => 'Serveur de fichiers SRV-FS01, puis le PC d’une personne du service',
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const model = {
      server: 'SRV-FS01', drive: 'D:', root: 'Partages', domain: 'ENTREPRISE',
      folders: [
        { name: 'Compta', shared: true, shareName: 'Compta', share: [{ who: 'Tout le monde', allow: ['Contrôle total', 'Modifier', 'Lecture'], deny: [] }], ntfs: [...baseNtfs(), { who: 'GG_COMPTABILITE', allow: ['Modification', 'Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture', 'Écriture'], deny: [] }], files: ['Factures 2026', 'Bilan 2025.xlsx'] },
        { name: v.folder, shared: false, shareName: '', share: [], ntfs: baseNtfs(), files: [] },
        { name: 'Logistique', shared: true, shareName: 'Logistique', share: [{ who: 'Tout le monde', allow: ['Contrôle total', 'Modifier', 'Lecture'], deny: [] }], ntfs: [...baseNtfs(), { who: 'GG_LOGISTIQUE', allow: ['Modification', 'Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture', 'Écriture'], deny: [] }], files: ['Plannings', 'Inventaire.xlsx'] },
      ],
      principals: [v.group, 'GG_COMPTABILITE', 'GG_LOGISTIQUE', 'Tout le monde', 'Utilisateurs authentifiés', 'Utilisateurs du domaine', 'Administrateurs', 'Admins du domaine'].map((name) => ({ name, kind: 'group' }))
        .concat([{ name: v.u.login, kind: 'user' }, { name: v.boss.login, kind: 'user' }]),
    };
    st.model = model;
    const target = model.folders[1];
    st.target = target;
    const me = [v.u.login, v.group, 'Tout le monde', 'Utilisateurs authentifiés', 'Utilisateurs du domaine'];
    st.me = me;
    const srv = fileServer({ S, model, desk: {} });
    const pc = { host: `PC-${v.code.slice(0, 5)}-${String(rint(1, 9)).padStart(2, '0')}`, user: v.u.login, domain: 'ENTREPRISE', drives: [] };
    const openPath = (path) => {
      const m = /^\\\\([^\\]+)\\([^\\]+)\\?$/.exec(path.trim());
      if (!m || m[1].toLowerCase() !== 'srv-fs01') return { error: 'notfound' };
      const f = model.folders.find((x) => x.shared && x.shareName.toLowerCase() === m[2].toLowerCase());
      if (!f) return { error: 'notfound' };
      const e = effective(f, me);
      if (!e.read) return { error: 'denied' };
      return { files: f.files, writable: e.write };
    };
    const win = winPC({ S, pc, apps: ['explorer', 'cmd'], openPath, desk: {} });
    const tabsBar = h('div', { class: 'machines' });
    const wrap = h('div', {}, tabsBar, srv.el, win.el);
    function showMachine(m) {
      srv.el.hidden = m !== 'srv'; win.el.hidden = m !== 'pc';
      tabsBar.replaceChildren(
        h('button', { class: m === 'srv' ? 'on' : '', onclick: () => showMachine('srv') }, '🖥️ Serveur SRV-FS01'),
        h('button', { class: m === 'pc' ? 'on' : '', onclick: () => { showMachine('pc'); win.refresh(); } }, `💻 PC de ${v.u.first}`));
      S.emit('machine', { m });
    }
    showMachine('srv');
    return wrap;
  },
  react(e, v, st, S) {
    const f = st.target;
    const eff = effective(f, st.me);
    st.shared = f.shared && f.shareName.toLowerCase() === v.folder.toLowerCase();
    st.shareWrite = st.shared && eff.shareWrite;
    const g = f.ntfs.find((a) => a.who.toLowerCase() === v.group.toLowerCase());
    st.ntfsOk = !!g && g.allow.includes('Modification');
    const tooWide = f.ntfs.some((a) => /^(tout le monde|utilisateurs du domaine|utilisateurs authentifiés)$/i.test(a.who) && a.allow.some((p) => ['Modification', 'Contrôle total', 'Lecture', 'Lecture et exécution'].includes(p)));
    st.tooWide = tooWide;

    // Le PC : on retient par où l'Explorateur a été ouvert (en cliquant, ou ⊞+R \\serveur\partage).
    if (e.type === 'machine') st.machine = e.m;
    if (e.type === 'app-open' && e.id === 'explorer' && st.machine === 'pc') st.exVia = e.via;
    if (st.machine === 'pc' && e.type === 'sh-run' && e.ok && e.target === 'any') st.exVia = 'run';
    if (!st.serverOpen && deskCoach(e, v, st, S, { explorer: 'l’Explorateur de fichiers' })) return;
    if (e.type === 'app-open' && e.id === 'explorer' && !st.serverOpen && viaOk(e.via, v.route)) { st.serverOpen = true; S.coach(`Voici le disque D: du serveur. Trouve le dossier « ${v.folder} ».`); }

    if (e.type === 'fs-select' && e.folder !== f) S.coach(`Ce dossier-là est déjà réglé. C’est « ${v.folder} » qu’il faut partager.`);
    if (e.type === 'fs-select' && e.folder === f && !st.shared) S.coach('C’est le bon dossier. Touche-le encore › Propriétés › onglet « Partage ».');
    if (e.type === 'fs-props' && e.folder === f && e.tab === 'Partage' && !st.shared) S.coach('Clique sur « Partage avancé… ».');
    if (e.type === 'fs-share-adv' && !st.shared) S.coach('Coche « Partager ce dossier ». Le nom du partage se remplit tout seul. Puis regarde les « Autorisations ».');
    if (e.type === 'fs-share-perms-open') S.coach('Par défaut, « Tout le monde » a seulement « Lecture ». Le service doit lire ET écrire : quelle case faut-il cocher dans la colonne Autoriser ?');
    if (e.type === 'fs-shared' && e.folder === f) {
      if (!st.shared) S.coach(`Le nom du partage doit être celui du dossier : « ${v.folder} ».`);
      else if (!st.shareWrite) S.coach('Partagé ✓ mais en LECTURE seule : le service ne pourra pas enregistrer. Rouvre Partage avancé › Autorisations, et choisis le niveau qui permet d’écrire.');
      else S.coach('Partagé ✓ avec le droit d’écrire. Maintenant, la 2e porte : onglet « Sécurité » › Modifier… › Ajouter le groupe du service.');
    }
    if (e.type === 'fs-props' && e.tab === 'Sécurité' && e.folder === f && !st.ntfsOk) S.coach('Regarde : le groupe du service n’est pas dans la liste. Clique sur « Modifier… » pour l’ajouter.');
    if (e.type === 'fs-sec-edit') S.coach(`« Ajouter… », tape le nom du groupe (règle : ${RULE}), « Vérifier les noms », OK. Puis choisis le niveau qui permet de lire ET d’écrire.`);
    if (e.type === 'fs-add-principal' && /^(tout le monde|utilisateurs)/i.test(e.name)) S.coach(`Attention : « ${e.name} », c’est beaucoup trop de monde ! Le ticket dit : seulement le service. Prends le groupe du service.`);
    if (e.type === 'fs-ntfs-saved') {
      if (tooWide) S.coach('Il y a un groupe trop large (Tout le monde / Utilisateurs…). Les autres services pourraient entrer. Retire-le (Modifier… › Supprimer).');
      else if (st.ntfsOk) S.coach(`Les deux portes sont ouvertes pour ${v.group} ✓ Passe sur « 💻 PC de ${v.u.first} » pour tester. Là aussi, tu pars du bureau.`);
      else if (g) S.coach(`${v.group} est là, mais avec « Lecture » il pourra seulement regarder. Quel niveau permet aussi d’enregistrer ?`);
      else S.coach('Le groupe du service n’est toujours pas dans la liste. Vérifie son nom avec la règle.');
    }
    if (e.type === 'ex-open') {
      if (!e.ok && e.error === 'notfound') S.coach(st.shared ? pathHelp(e.path, v) : 'Introuvable : le dossier n’est pas encore partagé. Retourne sur le serveur.');
      if (!e.ok && e.error === 'denied') S.coach('« Accès refusé » : la porte NTFS est fermée pour ce groupe. Retourne sur le serveur, onglet Sécurité.');
      if (e.ok && !viaOk(st.exVia, v.route)) S.coach(v.route === 'clic'
        ? 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne en cliquant : ⊞ Démarrer › Système Windows › Explorateur de fichiers, puis la barre d’adresse.'
        : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R, puis tape le chemin réseau.');
      else if (e.ok) S.coach('Le dossier s’ouvre ✓ Essaie maintenant d’écrire : « 📁+ Nouveau dossier ».');
    }
    if (e.type === 'ex-write' && !e.ok) S.coach('Accès refusé pour écrire : une des deux portes est en « lecture seule ». Vérifie les autorisations du PARTAGE (Partage avancé › Autorisations).');
    if (e.type === 'ex-write' && e.ok) S.coach(`${v.u.first} peut lire et écrire ✓ Et une personne d’un autre service aurait « Accès refusé ».`);
  },
  objectives: [
    { ...openObj('explorer', 'l’Explorateur de fichiers', PATHS.explorer), text: (v) => (v.route === 'clic' ? 'Serveur : ouvre l’Explorateur de fichiers en cliquant (menu Démarrer).' : 'Serveur : ouvre l’Explorateur de fichiers avec ⊞ Windows + E.') },
    {
      text: 'Partage le dossier (Partage avancé).',
      solution: (v) => `Dossier ${v.folder} › Propriétés › Partage › Partage avancé… › coche « Partager ce dossier » › OK.`,
      hints: [(v) => `Touche le dossier « ${v.folder} », puis encore une fois : Propriétés.`, 'Onglet « Partage » › bouton « Partage avancé… » › coche « Partager ce dossier ».'],
      done: (e, v, st) => e.type === 'fs-shared' && st.shared,
    },
    {
      text: 'Autorisations du partage : choisis le niveau qui permet de lire ET d’écrire.',
      solution: 'Partage avancé… › Autorisations › Tout le monde › Autoriser « Modifier » › OK › OK.',
      hints: ['Le bouton « Autorisations » est dans la fenêtre « Partage avancé ».', 'Trois niveaux : Lecture (regarder), Modifier (regarder + enregistrer), Contrôle total (tout, même changer les droits). Le service a besoin du 2e.'],
      done: (e, v, st) => e.type === 'fs-shared' && st.shareWrite,
    },
    {
      text: 'Onglet Sécurité : donne le bon droit au groupe du service (trouve son nom avec la règle).',
      solution: (v) => `Propriétés › Sécurité › Modifier… › Ajouter… › ${v.group} › Vérifier les noms › OK › coche Autoriser « Modification » › OK.`,
      hints: [(v) => `Le nom du groupe : ${RULE}. Service « ${v.name} » → enlève les accents, tout en majuscules, GG_ devant.`, 'Onglet « Sécurité » › « Modifier… » › « Ajouter… ». Puis coche « Modification » (lire + écrire), pas « Contrôle total » (trop de pouvoir).'],
      done: (e, v, st) => e.type === 'fs-ntfs-saved' && st.ntfsOk && !st.tooWide,
    },
    {
      text: (v) => (v.route === 'clic' ? 'Sur le PC : ouvre le dossier partagé en cliquant (Explorateur + barre d’adresse).' : 'Sur le PC : ouvre le dossier partagé avec ⊞ Windows + R.'),
      solution: (v) => (v.route === 'clic' ? `PC de ${v.u.first} › ⊞ Démarrer › Système Windows › Explorateur de fichiers › barre d’adresse : ${v.path} › Entrée.` : `PC de ${v.u.first} › ⊞ Windows + R › ${v.path} › OK.`),
      hints: [(v) => `Passe sur « 💻 PC de ${v.u.first} » (bouton en haut). Le chemin réseau : deux barres \\\\, le serveur, une barre \\, le nom du partage.`, (v) => (v.route === 'clic' ? 'Ouvre l’Explorateur par le menu Démarrer, touche la barre d’adresse, tape le chemin, puis Entrée.' : 'Touche « ⊞ Windows » puis « R », tape le chemin réseau, puis OK.')],
      done: (e, v, st) => e.type === 'ex-open' && e.ok && viaOk(st.exVia, v.route),
    },
    {
      text: 'Crée un dossier dedans, pour vérifier qu’on peut écrire.',
      solution: '« 📁+ Nouveau dossier » dans le dossier partagé.',
      hints: ['En haut de l’Explorateur : « 📁+ Nouveau dossier ».'],
      done: (e) => e.type === 'ex-write' && e.ok,
    },
  ],
  quizzes: [
    {
      after: 2,
      q: (v) => `Imagine : le partage dit « Lecture », le NTFS dit « Modification ». Que peut faire ${v.u.first} ?`,
      options: () => [
        { t: 'Seulement lire', ok: true, f: 'Oui ! La porte la plus stricte gagne : ici, c’est le partage, en lecture.' },
        { t: 'Lire et écrire', f: 'Non : la porte du partage ne laisse que regarder. La plus stricte gagne.' },
        { t: 'Rien du tout', f: 'Si, lire est possible : les deux portes laissent au moins regarder.' },
      ],
    },
    {
      after: 5,
      q: (v) => `Pourquoi donner le droit au groupe ${v.group} plutôt qu’à chaque personne ?`,
      options: () => [
        { t: 'Quand quelqu’un arrive ou part, on change juste le groupe, pas le dossier', ok: true, f: 'Exactement. On règle le dossier une fois pour toutes ; ensuite on gère seulement qui est dans le groupe.' },
        { t: 'Parce que Windows refuse les personnes seules', f: 'Windows accepte une personne seule, mais c’est vite ingérable avec 20 dossiers et 50 personnes.' },
        { t: 'Pour que ce soit plus rapide à ouvrir', f: 'La vitesse ne change pas. C’est une question d’organisation.' },
      ],
    },
  ],
  lesson: (v) => [
    'Propriétés › Partage › Partage avancé : « Partager ce dossier », et Autorisations « Modifier » (par défaut : Lecture seule !).',
    `Propriétés › Sécurité › Modifier… › Ajouter ${v.group} › « Modification ».`,
    `Depuis un PC : Explorateur + barre d’adresse, ou ⊞ Windows + R › ${v.path}.`,
    'Partage + NTFS = deux portes : c’est la plus stricte qui gagne. On teste toujours depuis le PC.',
  ],
  flemme: (v) => `Partage avancé (Modifier) › Sécurité : ${v.group} en Modification › ⊞+R ${v.path}.`,
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 Ce qu’il faut faire'),
    [['Dossier', `D:\\Partages\\${v.folder}`], ['Serveur', 'SRV-FS01'], ['Nom du partage', v.folder], ['Besoin', 'lire + écrire, seulement le service']].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'Groupe du service'), h('code', {}, `? (règle : ${RULE})`)),
    h('div', { class: 'q' }, h('span', {}, 'Chemin réseau'), h('code', {}, '? (règle : \\\\serveur\\partage)')));
}
// Explique ce qui cloche dans un chemin réseau, sans donner la réponse.
function pathHelp(p, v) {
  const t = (p || '').trim();
  if (!t.startsWith('\\\\')) return 'Un chemin réseau commence par DEUX barres « \\\\ » (penchées vers la gauche), puis le nom du serveur.';
  const [srv, share] = t.slice(2).split('\\');
  if ((srv || '').toLowerCase() !== 'srv-fs01') return `Le serveur « ${srv || '(vide)'} » n’est pas le bon. Le dossier est sur le serveur de fichiers.`;
  if (!share) return 'Il manque le nom du partage : après le serveur, une barre « \\ », puis le nom du partage.';
  return `Le partage « ${share} » n’existe pas. Vérifie l’orthographe : c’est le nom du dossier du service ${v.name}.`;
}
