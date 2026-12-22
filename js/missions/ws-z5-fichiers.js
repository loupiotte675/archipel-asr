// Île Windows Server · Zone 5 · Serveur de fichiers : un partage, un quota, un filtre de fichiers, un dossier DFS,
// les clichés instantanés, et le boss « le dossier du nouveau service ».
import { pick, rint, flow, exObj, wmission, wsWorld, wsSim, openTool, act, tk, paths } from './ws-common.js';

const CAT = 'Serveur de fichiers';
const low = (t) => String(t || '').toLowerCase().replace(/\\+$/, '');
const DEPS = ['Achats', 'Qualite', 'Juridique', 'Projets'];
const SG = ['Fichiers audio et vidéo', 'Fichiers exécutables'];
const fWorld = (v, o = {}) => { const { E, W } = wsWorld(v, { host: o.host || 'SRV-FIC01', roles: ['fs', 'fsrm', 'dfs'], w: { ip: '192.168.10.12', ...(o.w || {}) } }); return { E, W }; };

// ========== 1. Un partage ==========
const share = wmission({
  id: 'ws-z5-share', zone: 5, n: 1, minutes: 11,
  title: 'Un dossier pour le service',
  words: ['partage', 'smb'],
  variant: () => ({ dep: pick(DEPS) }),
  ticket: (v) => tk(v, CAT, 'Nouveau partage', `Le service ${v.dep} veut son dossier partagé sur SRV-FIC01. Crée le partage « ${v.dep} » sur le dossier D:\\Partages\\${v.dep}, avec le droit Modifier pour le groupe GG_${v.dep}.`, 'Créer un partage SMB.', 'Le service a son dossier.'),
  intro: () => '🧭 Un PARTAGE rend un dossier du serveur accessible par le réseau : \\\\SRV-FIC01\\Nom. Gestionnaire de serveur › Services de fichiers et de stockage › Partages › Nouveau partage. En PowerShell : New-SmbShare -Name … -Path D:\\Partages\\… -ChangeAccess "GG_…". On donne les droits à un GROUPE, jamais à une personne.',
  schema: () => flow([['📁', 'D:\\Partages\\…', 'le dossier'], ['🔗', 'Partage', '\\\\SRV-FIC01\\…'], ['👥', 'GG_…', 'Modifier']], -1),
  kid: () => 'Le casier de la classe : on écrit dessus le nom de la classe, et seuls ses élèves ont la clé.',
  compare: () => [['🗄️', 'Partage', 'Le casier.'], ['👥', 'Groupe', 'Les élèves de la classe.']],
  paths: () => paths('fsm', ['Partages › Nouveau partage…', 'Nom, chemin, groupe', 'Créer'], ['New-SmbShare -Name … -Path D:\\Partages\\… -ChangeAccess "GG_…"']),
  notes: () => ['Les droits NTFS du dossier comptent aussi : le plus restrictif des deux gagne.'],
  sim(v, S) { const { E, W } = fWorld(v); return wsSim(S, E, W, ['fsm']); },
  objectives: [openTool('fsm'), act('Crée le partage.', ['Nouveau partage… › nom, chemin, groupe › Créer.', 'New-SmbShare -Name … -Path … -ChangeAccess "GG_…"'], 'fs-share', (e, v) => low(e.name) === low(v.dep) && low(e.path) === low(`D:\\Partages\\${v.dep}`) && low(e.group) === low(`GG_${v.dep}`), 'Nom, chemin et groupe sont dans le ticket.')],
  lesson: () => ['Partage = dossier par le réseau.', 'Droits à un groupe.', 'New-SmbShare.'],
  flemme: () => 'Le casier de la classe.',
});

// ========== 2. Un quota ==========
const quota = wmission({
  id: 'ws-z5-quota', zone: 5, n: 2, minutes: 11,
  title: 'Pas plus de place que prévu',
  words: ['quota', 'fsrm'],
  variant: () => ({ gb: pick([10, 20, 50]), dir: pick(['Commun', 'Scans']) }),
  ticket: (v) => tk(v, CAT, 'Le disque se remplit', `Le dossier D:\\Partages\\${v.dir} grossit sans arrêt. Limite-le STRICTEMENT à ${v.gb} Go : au-delà, impossible d’enregistrer.`, 'Créer un quota strict.', 'Le dossier ne peut plus déborder.'),
  intro: () => '🧭 Un QUOTA limite la place d’un dossier. Le Gestionnaire de ressources du serveur de fichiers (FSRM) › Quotas › Créer un quota. Quota STRICT (inconditionnel) = on bloque au-delà ; quota CONDITIONNEL = on prévient seulement. En PowerShell : New-FsrmQuota -Path D:\\Partages\\… -Size 20GB (strict par défaut ; -SoftLimit pour seulement prévenir).',
  schema: () => flow([['📁', 'Dossier', 'grossit'], ['📏', 'Quota', 'limite'], ['⛔', 'Strict', 'bloque au-delà']], -1),
  kid: () => 'La boîte à jouets : quand elle est pleine, le couvercle ne ferme plus, alors on n’en rajoute pas.',
  compare: () => [['📦', 'Quota strict', 'La boîte qui ne ferme plus.'], ['📣', 'Quota conditionnel', 'Maman qui prévient « c’est plein ! ».']],
  paths: () => paths('fsrm', ['Quotas › Créer un quota…', 'Chemin, limite, strict', 'Créer'], ['New-FsrmQuota -Path D:\\Partages\\… -Size …GB']),
  notes: () => ['On ajoute souvent un seuil d’alerte à 85 % : un mail à l’équipe avant que ça bloque.'],
  sim(v, S) { const { E, W } = fWorld(v); return wsSim(S, E, W, ['fsrm']); },
  objectives: [openTool('fsrm'), act('Crée le quota strict.', ['Quotas › Créer un quota… › chemin, limite, strict.', 'New-FsrmQuota -Path … -Size …GB'], 'fsrm-quota', (e, v) => low(e.path) === low(`D:\\Partages\\${v.dir}`) && Math.round(e.limit) === v.gb && e.hard, 'Chemin et taille dans le ticket ; strict = inconditionnel.')],
  lesson: () => ['Quota = limite de place.', 'Strict bloque, conditionnel prévient.', 'New-FsrmQuota.'],
  flemme: () => 'La boîte à jouets.',
});

// ========== 3. Filtre de fichiers ==========
const screen = wmission({
  id: 'ws-z5-screen', zone: 5, n: 3, minutes: 10,
  title: 'Pas de films sur le serveur',
  words: ['filtrefichiers', 'fsrm'],
  variant: () => ({ g: pick(SG) }),
  ticket: (v) => tk(v, CAT, 'Fichiers interdits', v.g === SG[0] ? 'Des vidéos de vacances remplissent D:\\Partages\\Commun. Bloque les fichiers audio et vidéo dans ce dossier.' : 'Des programmes (.exe) traînent dans D:\\Partages\\Commun : risque de virus. Bloque les fichiers exécutables dans ce dossier.', 'Créer un filtre de fichiers.', 'Les fichiers interdits sont refusés.'),
  intro: () => '🧭 Un FILTRE DE FICHIERS refuse certains types de fichiers dans un dossier. FSRM › Filtres de fichiers › Créer un filtre, puis choisir un groupe de fichiers (Fichiers audio et vidéo, Fichiers exécutables…). En PowerShell : New-FsrmFileScreen -Path D:\\Partages\\Commun -IncludeGroup "Fichiers audio et vidéo".',
  schema: () => flow([['🎬', 'Fichier .mp4', 'enregistrer'], ['🚧', 'Filtre', 'audio et vidéo'], ['⛔', 'Refusé', '']], -1),
  kid: () => 'À l’entrée de la piscine : pas de chaussures. Le maître-nageur te les fait enlever.',
  compare: () => [['🏊', 'Filtre de fichiers', 'Le maître-nageur.'], ['👟', 'Le fichier interdit', 'Les chaussures.']],
  paths: () => paths('fsrm', ['Filtres de fichiers › Créer un filtre…', 'Chemin, groupe', 'Créer'], ['New-FsrmFileScreen -Path D:\\Partages\\Commun -IncludeGroup "…"']),
  notes: () => ['Le filtre se base sur l’extension (.mp4, .exe) : renommer le fichier le contourne. C’est une règle, pas un antivirus.'],
  sim(v, S) { const { E, W } = fWorld(v); return wsSim(S, E, W, ['fsrm']); },
  objectives: [openTool('fsrm'), act('Crée le filtre.', ['Filtres de fichiers › Créer un filtre… › chemin, groupe.', 'New-FsrmFileScreen -Path … -IncludeGroup "…"'], 'fsrm-screen', (e, v) => low(e.path) === low('D:\\Partages\\Commun') && e.group === v.g, 'Le dossier et le type de fichiers sont dans le ticket.')],
  lesson: () => ['Filtre = types de fichiers interdits.', 'Basé sur l’extension.'],
  flemme: () => 'Le maître-nageur.',
});

// ========== 4. DFS ==========
const TG = [['Compta', 'SRV-FIC01'], ['RH', 'SRV-FIC01'], ['Commercial', 'SRV-FIC02'], ['Direction', 'SRV-FIC02']];
const dfs = wmission({
  id: 'ws-z5-dfs', zone: 5, n: 4, minutes: 12,
  title: 'Une seule adresse',
  words: ['dfs', 'unc'],
  variant: () => ({ t: pick(TG) }),
  ticket: (v) => tk(v, CAT, 'Les gens se perdent', `Personne ne sait sur quel serveur est quel dossier. Dans l’espace de noms \\\\entreprise.local\\Partages, ajoute le dossier « ${v.t[0]} » qui mène au partage ${v.t[0]} du serveur ${v.t[1]}.`, 'Ajouter un dossier DFS.', 'Une seule adresse pour tous.'),
  intro: () => '🧭 Un espace de noms DFS donne UNE adresse pour tous les partages : \\\\entreprise.local\\Partages\\Compta mène à \\\\SRV-FIC01\\Compta. Si un jour les fichiers changent de serveur, on change la cible : les utilisateurs ne voient rien. Console Gestion DFS › l’espace de noms › Nouveau dossier. En PowerShell : New-DfsnFolder -Path \\\\entreprise.local\\Partages\\Compta -TargetPath \\\\SRV-FIC01\\Compta.',
  schema: () => flow([['🧭', '\\\\entreprise.local\\Partages', 'une adresse'], ['📁', 'Dossier Compta', 'le lien'], ['🖥️', '\\\\SRV-FIC01\\Compta', 'la vraie place']], -1),
  kid: () => 'La boîte aux lettres de l’école : tu écris « École – Classe de CM2 », et le courrier arrive dans la bonne classe, même si elle a changé de salle.',
  compare: () => [['📮', 'Espace de noms', 'L’adresse de l’école.'], ['🚪', 'Cible', 'La salle de classe.']],
  paths: () => paths('dfs', ['L’espace de noms', 'Nouveau dossier…', 'Nom, cible \\\\SERVEUR\\Partage', 'OK'], ['New-DfsnFolder -Path \\\\entreprise.local\\Partages\\… -TargetPath \\\\SRV-…\\…']),
  notes: () => ['On mappe alors UN lecteur (par GPO) sur \\\\entreprise.local\\Partages, au lieu d’un lecteur par serveur.'],
  sim(v, S) { const { E, W } = fWorld(v); W.fsTargets = TG.map(([s, h]) => `${h}\\${s}`); W.fs.dfs.links.push(...TG.filter((x) => x !== v.t).slice(0, 1).map(([s, h]) => ({ name: s, target: `\\\\${h}\\${s}` }))); return wsSim(S, E, W, ['dfs']); },
  objectives: [openTool('dfs'), act('Ajoute le dossier DFS.', ['L’espace de noms › Nouveau dossier… › nom, cible.', 'New-DfsnFolder -Path … -TargetPath …'], 'dfs-link', (e, v) => low(e.name) === low(v.t[0]) && low(e.target) === low(`\\\\${v.t[1]}\\${v.t[0]}`), 'Cible : \\\\SERVEUR\\Partage, les deux sont dans le ticket.')],
  lesson: () => ['DFS = une seule adresse.', 'Changer la cible, pas les habitudes.'],
  flemme: () => 'La boîte aux lettres de l’école.',
});

// ========== 5. Clichés instantanés ==========
const shadow = wmission({
  id: 'ws-z5-shadow', zone: 5, n: 5, minutes: 10,
  title: 'La machine à remonter le temps',
  words: ['vss'],
  ticket: (v) => tk(v, CAT, 'Fichier écrasé', 'Chaque semaine, quelqu’un écrase un fichier par erreur et il faut ressortir la sauvegarde. Active les clichés instantanés sur le volume D: du serveur de fichiers, et prends un premier cliché.', 'Activer les clichés instantanés.', 'Les utilisateurs récupèrent seuls leurs fichiers.'),
  intro: () => '🧭 Les CLICHÉS INSTANTANÉS (VSS) prennent des « photos » du disque, plusieurs fois par jour. L’utilisateur fait clic droit › Propriétés › Versions précédentes sur son fichier, et le récupère SEUL. Services de fichiers et de stockage › Clichés instantanés › Activer. En ligne de commande : vssadmin create shadow /for=D: (et vssadmin list shadows pour voir). ATTENTION : ce n’est PAS une sauvegarde (même disque !).',
  schema: () => flow([['📸', 'Cliché 07:00', ''], ['📸', 'Cliché 12:00', ''], ['↩️', 'Versions précédentes', 'l’utilisateur seul']], -1),
  kid: () => 'Les photos de ton château de Lego à chaque étape : s’il tombe, tu regardes la photo pour le refaire.',
  compare: () => [['📸', 'Cliché', 'La photo du château.'], ['🔥', 'Le disque qui brûle', 'Les photos brûlent avec : ce n’est pas une sauvegarde.']],
  paths: () => paths('fsm', ['Clichés instantanés D:', 'Activer'], ['vssadmin create shadow /for=D:', 'vssadmin list shadows']),
  notes: () => ['Planning par défaut : 7 h et 12 h en semaine. On garde une vraie sauvegarde ailleurs (île Sauvegarde).'],
  sim(v, S) { const { E, W } = fWorld(v); return wsSim(S, E, W, ['fsm'], [{ id: 'q', kind: 'choose', title: '📸 Vrai ou faux ?', questions: [{ q: 'Les clichés instantanés remplacent-ils la sauvegarde ?', options: [{ t: 'Non : ils sont sur le même disque', ok: true }, { t: 'Oui, plus besoin de sauvegarde', f: 'Si le disque meurt, les clichés meurent avec.' }] }] }]); },
  objectives: [openTool('fsm'), act('Active les clichés et prends-en un.', ['Clichés instantanés › Activer.', 'vssadmin create shadow /for=D:'], 'fs-shadow', () => true, 'D: est le volume des partages.'), exObj('q', 'Réponds.', 'Non.')],
  lesson: () => ['VSS = photos du disque.', 'Versions précédentes.', 'Pas une sauvegarde.'],
  flemme: () => 'Les photos du château.',
});

// ========== 6. 👑 Le nouveau service ==========
const boss = wmission({
  id: 'ws-z5-boss', zone: 5, n: 6, boss: true, minutes: 16,
  title: 'Le dossier du nouveau service',
  words: ['partage', 'quota', 'filtrefichiers', 'dfs'],
  variant: () => ({ dep: pick(DEPS), gb: pick([5, 10, 15]) }),
  ticket: (v) => tk(v, CAT, `Arrivée du service ${v.dep}`, `Le service ${v.dep} s’installe. Sur SRV-FIC01 : 1) partage « ${v.dep} » sur D:\\Partages\\${v.dep}, droit Modifier pour GG_${v.dep} ; 2) quota strict de ${v.gb} Go sur ce dossier ; 3) pas de fichiers audio et vidéo dedans ; 4) le dossier « ${v.dep} » dans l’espace de noms DFS, vers ce partage.`, 'Partage, quota, filtre, DFS.', 'Le service est installé.'),
  intro: () => '👑 Quatre outils : Services de fichiers (ou New-SmbShare), FSRM pour le quota (New-FsrmQuota) et le filtre (New-FsrmFileScreen), Gestion DFS (New-DfsnFolder). La cible DFS = \\\\SRV-FIC01\\le-partage.',
  schema: () => flow([['🔗', 'Partage', ''], ['📏', 'Quota + 🚧 filtre', ''], ['🧭', 'DFS', '']], -1),
  kid: () => 'Le nouveau club de l’école : une salle, une taille maximale, un règlement, et une flèche sur le plan.',
  compare: () => [['🚪', 'Partage', 'La salle.'], ['📏', 'Quota', 'La taille.'], ['📜', 'Filtre', 'Le règlement.'], ['🗺️', 'DFS', 'La flèche sur le plan.']],
  paths: () => paths('fsm', ['Nouveau partage', 'FSRM : quota, filtre', 'DFS : nouveau dossier'], ['New-SmbShare …', 'New-FsrmQuota …', 'New-FsrmFileScreen …', 'New-DfsnFolder …']),
  notes: () => ['Dans la vraie vie, on scripte tout ça une fois pour toutes (île PowerShell).'],
  sim(v, S) { const { E, W } = fWorld(v); return wsSim(S, E, W, ['fsm', 'fsrm', 'dfs']); },
  objectives: [openTool('fsm'), act('Crée le partage.', ['Services de fichiers › Nouveau partage.', 'New-SmbShare -Name … -Path … -ChangeAccess "GG_…"'], 'fs-share', (e, v) => low(e.name) === low(v.dep) && low(e.path) === low(`D:\\Partages\\${v.dep}`) && low(e.group) === low(`GG_${v.dep}`)), act('Pose le quota strict.', ['FSRM › Quotas › Créer.', 'New-FsrmQuota -Path … -Size …GB'], 'fsrm-quota', (e, v) => low(e.path) === low(`D:\\Partages\\${v.dep}`) && Math.round(e.limit) === v.gb && e.hard), act('Bloque l’audio et la vidéo.', ['FSRM › Filtres › Créer.', 'New-FsrmFileScreen -Path … -IncludeGroup "Fichiers audio et vidéo"'], 'fsrm-screen', (e, v) => low(e.path) === low(`D:\\Partages\\${v.dep}`) && e.group === SG[0]), act('Ajoute le dossier DFS.', ['Gestion DFS › Nouveau dossier.', 'New-DfsnFolder -Path \\\\entreprise.local\\Partages\\… -TargetPath \\\\SRV-FIC01\\…'], 'dfs-link', (e, v) => low(e.name) === low(v.dep) && low(e.target) === low(`\\\\SRV-FIC01\\${v.dep}`))],
  lesson: () => ['Partage, quota, filtre, DFS.', 'Toujours par groupe.'],
  flemme: () => 'Le nouveau club.',
});

export const WS_Z5 = [share, quota, screen, dfs, shadow, boss];
