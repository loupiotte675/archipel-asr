// Île Virtualisation · Zone 0 · Les bases : l'hôte et ses VM, les types d'hyperviseurs, les ressources partagées,
// les fichiers d'une VM, pourquoi virtualiser, et le boss « le tour du serveur ».
import { h, pick, rint, flow, exObj, wrap, ex, tk, vmission, hvServer, hvHost, baseVMs, openHv, hvCoach, PATH_HV, mkVM } from './virt-common.js';

const CAT = 'Les bases';
// Le parc du jour : les VM de fond, certaines éteintes au hasard, le nom du commutateur au hasard.
const fleet = (v) => { const H = hvHost({ switches: [{ name: v.sw, type: 'external', nic: 'Ethernet' }] }); H.vms = baseVMs(); H.vms.forEach((x) => { x.nic.sw = v.sw; }); if (v.off) H.find('SRV-APP01').state = 'off'; return H; };
const fv = () => ({ sw: pick(['LAN', 'Externe', 'vSwitch-LAN']), off: Math.random() < 0.5, ...{} });
const running = (H) => H.vms.filter((x) => x.state === 'running');
const freeGo = (H) => Math.max(0, H.freeRam()) / 1024;
const sim = (v, S, H, exs) => { S.st.H = H; return wrap(exs ? ex(S, exs) : null, hvServer({ S, H }).el); };

// ========== 1. Un serveur qui en contient plusieurs ==========
const hote = vmission({
  id: 'virt-z0-hote', zone: 0, n: 1, minutes: 9,
  title: 'Un serveur, plusieurs serveurs',
  words: ['vm', 'hote', 'hyperviseur'],
  variant: () => ({ ...fv() }),
  ticket: (v) => tk(v, CAT, 'Découvrir SRV-HV01', 'Bienvenue dans l’équipe ! Notre salle serveur n’a qu’un seul gros serveur, SRV-HV01, mais il fait tourner plusieurs serveurs « virtuels ». Va voir combien sont allumés en ce moment.', 'Compter les machines virtuelles en cours d’exécution.', 'Tu sais ce qui tourne sur l’hôte.'),
  intro: () => '🧭 La VIRTUALISATION : un seul serveur physique (l’HÔTE) fait tourner plusieurs ordinateurs « en logiciel » : les MACHINES VIRTUELLES (VM). Chaque VM croit être un vrai serveur. Le logiciel qui partage tout s’appelle l’HYPERVISEUR (chez nous : Hyper-V).',
  schema: () => flow([['🖥️', 'Hôte', 'le vrai serveur'], ['⚙️', 'Hyper-V', 'hyperviseur'], ['📦📦📦', 'VM', 'serveurs virtuels']], -1),
  kid: () => 'Un serveur physique peut faire tourner plusieurs ordinateurs simulés par logiciel : des machines virtuelles, ou VM. Chacune a son propre Windows ou Linux, son nom et son adresse IP. Elles se partagent le processeur, la mémoire et les disques du serveur, appelé l’hôte. Si l’hôte tombe, toutes ses VM s’arrêtent.',
  compare: () => [
    ['🖥️', 'L’hôte', 'Le serveur physique, dans la baie.'],
    ['💻', 'Une VM', 'Un ordinateur complet, sans boîtier : on le voit dans la console Hyper-V.'],
    ['⚙️', 'L’hyperviseur', 'Le logiciel qui crée les VM et répartit les ressources : Hyper-V, VMware, Proxmox.'],
  ],
  paths: () => [PATH_HV],
  notes: () => ['Avantage : moins de serveurs physiques (moins de place, de courant, de pannes).', 'Risque : si l’hôte tombe, toutes ses VM tombent avec lui.'],
  sim(v, S) { const H = fleet(v); return sim(v, S, H, [{ id: 'nb', kind: 'ask', title: '🔢 Combien ?', questions: [{ q: 'Combien de machines virtuelles sont en cours d’exécution sur SRV-HV01 ?', a: [String(running(H).length)], ph: 'nombre', why: 'Colonne État = « Exécution » (ou State = Running dans Get-VM).' }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, { text: (v) => (v.route === 'clic' ? 'Regarde la liste des ordinateurs virtuels et leur colonne « État ».' : 'Liste les VM : Get-VM'), solution: (v) => (v.route === 'clic' ? 'La liste au milieu du Gestionnaire Hyper-V.' : 'Get-VM'), hints: ['L’état « Exécution » (Running) = allumée.'], done: (e, v) => (v.route === 'clic' ? e.type === 'app-open' && e.id === 'hyperv' : e.type === 'hv-list') }, exObj('nb', 'Réponds : combien de VM tournent ?', 'Compte les « Exécution ».')],
  lesson: () => ['Hôte = le vrai serveur.', 'VM = serveur en logiciel.', 'Hyperviseur = Hyper-V.'],
  flemme: () => 'Un hôte, un hyperviseur, plusieurs VM.',
});

// ========== 2. Les deux sortes d'hyperviseurs ==========
const types = vmission({
  id: 'virt-z0-types', zone: 0, n: 2, minutes: 9,
  title: 'Type 1 ou type 2 ?',
  words: ['hyperviseur'],
  variant: () => ({ ...fv() }),
  ticket: (v) => tk(v, CAT, 'Question de stagiaire', 'Notre stagiaire a installé VirtualBox sur son PC portable pour faire des tests, et il demande pourquoi on n’utilise pas « ça » pour nos serveurs. Aide-le à comprendre la différence.', 'Ranger les hyperviseurs, expliquer.', 'Le stagiaire a compris type 1 et type 2.'),
  intro: () => '🧭 Deux sortes d’hyperviseurs. TYPE 1 : installé directement sur le matériel du serveur (Hyper-V, VMware ESXi, Proxmox) : rapide et solide, pour la production. TYPE 2 : un logiciel lancé dans Windows ou macOS (VirtualBox, VMware Workstation) : pratique pour tester sur un PC.',
  schema: () => flow([['🔩', 'Matériel', ''], ['⚙️', 'Type 1', 'directement dessus'], ['🪟', 'Type 2', 'dans un Windows']], -1),
  kid: () => 'Un hyperviseur de type 1 s’installe directement sur le matériel : c’est celui des serveurs. Un type 2 s’installe comme un logiciel, sur un Windows ou un Linux déjà en place : il sert aux tests sur un PC. Mettre un serveur de production sur un type 2 le rend plus lent et plus fragile.',
  compare: () => [
    ['🖥️', 'Type 1', 'Hyper-V, VMware ESXi, Proxmox.'],
    ['💻', 'Type 2', 'VirtualBox, VMware Workstation.'],
  ],
  paths: () => [PATH_HV],
  notes: () => ['Hyper-V existe aussi sur Windows 11 Pro (pour tester), mais en entreprise il tourne sur Windows Server.'],
  sim(v, S) { const H = fleet(v); return sim(v, S, H, [
    { id: 'sort', kind: 'sort', title: '🗂 Range les hyperviseurs', cats: [{ id: 't1', label: '🏠 Type 1 (sur le matériel)' }, { id: 't2', label: '⛺ Type 2 (dans un système)' }], items: [
      { t: 'Hyper-V sur Windows Server', cat: 't1', why: 'Il s’installe sous Windows et prend la main sur le matériel.' }, { t: 'VMware ESXi', cat: 't1', why: 'Installé seul sur le serveur.' }, { t: 'Proxmox VE', cat: 't1', why: 'Un système complet dédié aux VM.' },
      { t: 'VirtualBox sur un PC portable', cat: 't2', why: 'Un logiciel lancé dans Windows.' }, { t: 'VMware Workstation', cat: 't2', why: 'Un logiciel pour tester sur un PC.' }] },
    { id: 'why', kind: 'choose', title: '🧠 Pour nos serveurs ?', questions: [{ q: 'Pour faire tourner les serveurs de l’entreprise 24 h/24 :', options: [{ t: 'Un hyperviseur de type 1', ok: true, f: 'Oui : rapide, stable, fait pour ça.' }, { t: 'VirtualBox sur un PC', f: 'Non : si quelqu’un éteint le PC, tous les serveurs s’arrêtent.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [exObj('sort', 'Range les hyperviseurs.', 'Type 1 : Hyper-V, ESXi, Proxmox. Type 2 : VirtualBox, Workstation.'), exObj('why', 'Réponds pour les serveurs.', 'Type 1.'), openHv],
  lesson: () => ['Type 1 = sur le matériel (production).', 'Type 2 = logiciel sur un PC (tests).'],
  flemme: () => 'Type 1 = serveurs. Type 2 = tests sur un PC.',
});

// ========== 3. Les ressources partagées ==========
const ressources = vmission({
  id: 'virt-z0-ressources', zone: 0, n: 3, minutes: 10,
  title: 'Combien reste-t-il ?',
  words: ['hote', 'vm'],
  variant: () => ({ ...fv() }),
  ticket: (v) => tk(v, CAT, 'Peut-on ajouter un serveur ?', 'On voudrait ajouter un nouveau serveur virtuel de 8 Go de mémoire sur SRV-HV01. Avant de dire oui, regarde combien de mémoire l’hôte a encore de libre pour les VM.', 'Trouver la mémoire libre de l’hôte.', 'On sait s’il y a de la place.'),
  intro: () => '🧭 Les VM se PARTAGENT les ressources de l’hôte : ses processeurs, sa mémoire (RAM) et ses disques. La mémoire est la plus précieuse : une VM allumée garde sa part. On laisse toujours un peu de mémoire à l’hôte lui-même (ici 4 Go).',
  schema: () => flow([['🧠', 'Mémoire de l’hôte', '64 Go'], ['📦', 'VM allumées', 'prennent leur part'], ['✅', 'Libre', 'pour une nouvelle VM']], -1),
  kid: () => 'Les VM se partagent la mémoire de l’hôte. Avant d’en créer une, on calcule ce qui reste : mémoire totale moins celle des VM allumées, moins celle de l’hôte lui-même. S’il n’y en a pas assez, la VM refuse de démarrer.',
  compare: () => [
    ['🧠', 'La mémoire de l’hôte', 'La limite que l’on atteint souvent en premier.'],
    ['💻', 'Une VM allumée', 'Elle occupe sa mémoire. Éteinte, elle ne prend que du disque.'],
  ],
  paths: () => [PATH_HV, { goal: 'La mémoire libre', clic: ['Gestionnaire Hyper-V', 'la ligne du haut (SRV-HV01 · … libre pour les VM)'], raccourci: ['PowerShell', 'Get-VMHost'] }],
  notes: () => ['Les processeurs, eux, se partagent mieux : plusieurs VM peuvent utiliser le même cœur à tour de rôle.'],
  sim(v, S) { const H = fleet(v); const g = freeGo(H); return sim(v, S, H, [{ id: 'free', kind: 'ask', title: '🧠 La mémoire libre', questions: [{ q: 'Combien de Go de mémoire sont encore libres pour les VM ?', a: [String(g), `${g} go`, `${g}go`], ph: 'en Go', why: 'Mémoire de l’hôte − 4 Go pour lui − la mémoire des VM allumées.' }, { q: 'Peut-on ajouter une VM de 8 Go ? (oui / non)', a: [g >= 8 ? 'oui' : 'non'], ph: 'oui ou non', why: g >= 8 ? 'Oui, il reste assez.' : 'Non, il ne reste pas assez.' }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, exObj('free', 'Trouve la mémoire libre et réponds.', 'Gestionnaire : la ligne du haut ; PowerShell : Get-VMHost.')],
  lesson: () => ['Les VM partagent la mémoire de l’hôte.', 'On garde une part pour l’hôte.', 'On vérifie avant d’ajouter.'],
  flemme: () => 'Mémoire totale - VM allumées - hôte = ce qui reste.',
});

// ========== 4. De quoi est faite une VM ==========
const fichiers = vmission({
  id: 'virt-z0-fichiers', zone: 0, n: 4, minutes: 10,
  title: 'Une VM, ce sont des fichiers',
  words: ['vhdx', 'vm'],
  variant: () => ({ ...fv() }),
  ticket: (v) => tk(v, CAT, 'Où sont les données ?', 'Le prestataire de sauvegarde demande le chemin exact du fichier du disque de DONNÉES de SRV-FIC01 (le serveur de fichiers). Trouve-le.', 'Trouver le chemin du disque de données.', 'Le prestataire a le chemin.'),
  intro: () => '🧭 Une VM, au fond, ce sont des FICHIERS sur le disque de l’hôte : un fichier .VHDX par disque dur virtuel, un fichier de configuration (.vmcx), et des fichiers .AVHDX quand il y a des points de contrôle. Copier ces fichiers, c’est copier la VM.',
  schema: () => flow([['💽', '.vhdx', 'les disques'], ['⚙️', '.vmcx', 'la configuration'], ['📍', '.avhdx', 'les points de contrôle']], -1),
  kid: () => 'Une VM est faite de fichiers sur l’hôte : un pour le disque, un pour les réglages. C’est pratique pour la copier ou la déplacer. Mais si quelqu’un déplace ou supprime un de ces fichiers à la main, la VM ne démarre plus.',
  compare: () => [
    ['💽', 'Le .vhdx', 'Le disque de la VM, avec son Windows et ses données.'],
    ['📋', 'Le .vmcx', 'Sa configuration : mémoire, processeurs, réseau.'],
  ],
  paths: () => [PATH_HV, { goal: 'Les disques d’une VM', clic: ['Gestionnaire Hyper-V', 'SRV-FIC01', 'le détail « Disques »'], raccourci: ['PowerShell', 'Get-VMHardDiskDrive -VMName SRV-FIC01'] }],
  notes: () => ['Un disque .vhdx dynamique grandit petit à petit : il faut surveiller la place sur l’hôte.'],
  sim(v, S) { const H = fleet(v); return sim(v, S, H, [
    { id: 'sort', kind: 'sort', title: '📁 Quel fichier ?', cats: [{ id: 'disk', label: '💽 Disque dur virtuel' }, { id: 'conf', label: '⚙️ Configuration' }, { id: 'cp', label: '📍 Point de contrôle' }], items: [{ t: 'SRV-FIC01.vhdx', cat: 'disk', why: 'Le disque système.' }, { t: 'SRV-FIC01-Donnees.vhdx', cat: 'disk', why: 'Un 2e disque.' }, { t: '5C1F…E2.vmcx', cat: 'conf', why: 'Les réglages de la VM.' }, { t: 'SRV-FIC01_8A2B….avhdx', cat: 'cp', why: 'Les changements depuis un point de contrôle.' }] },
    { id: 'path', kind: 'ask', title: '🔎 Le chemin', questions: [{ q: 'Chemin complet du disque de données de SRV-FIC01 :', a: ['D:\\Hyper-V\\SRV-FIC01-Donnees.vhdx', 'd:\\hyper-v\\srv-fic01-donnees.vhdx'], ph: 'D:\\…', why: 'D:\\Hyper-V\\SRV-FIC01-Donnees.vhdx' }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [exObj('sort', 'Range les fichiers.', '.vhdx disque, .vmcx configuration, .avhdx point de contrôle.'), { text: (v) => (v.route === 'clic' ? 'Sélectionne SRV-FIC01 dans le Gestionnaire Hyper-V.' : 'Affiche ses disques : Get-VMHardDiskDrive -VMName SRV-FIC01'), solution: (v) => (v.route === 'clic' ? 'Clique sur la ligne SRV-FIC01 : le détail apparaît en dessous.' : 'Get-VMHardDiskDrive -VMName SRV-FIC01'), hints: ['Le détail « Disques ».'], done: (e, v) => (v.route === 'clic' ? e.type === 'hv-vm' && e.name === 'SRV-FIC01' : e.type === 'cmd' && /get-vmharddiskdrive/i.test(e.line) && /srv-fic01/i.test(e.line)) }, exObj('path', 'Écris le chemin.', 'D:\\Hyper-V\\SRV-FIC01-Donnees.vhdx')],
  lesson: () => ['Une VM = des fichiers.', '.vhdx = disque.', 'Copier les fichiers = copier la VM.'],
  flemme: () => '.vhdx = le disque. .vmcx = les réglages.',
});

// ========== 5. Pourquoi virtualiser ==========
const pourquoi = vmission({
  id: 'virt-z0-pourquoi', zone: 0, n: 5, minutes: 9,
  title: 'Vrai ou faux ?',
  words: ['vm', 'pointcontrole'],
  variant: () => ({ ...fv() }),
  ticket: (v) => tk(v, CAT, 'Le directeur pose des questions', 'Le directeur a entendu dire que « la virtualisation, c’est magique, plus besoin de sauvegardes ». Démêle le vrai du faux avant la réunion.', 'Trier les avantages et les idées fausses.', 'Le directeur a les bonnes infos.', null),
  intro: () => '🧭 La virtualisation a de vrais avantages : moins de serveurs physiques, une VM se crée en quelques minutes, on la déplace ou on la copie facilement, on peut faire un point de contrôle avant une mise à jour. Mais elle ne remplace PAS les sauvegardes, et si l’hôte tombe, toutes ses VM tombent.',
  schema: () => flow([['✅', 'Moins de matériel', ''], ['⚡', 'Rapide à créer', ''], ['⚠️', 'Pas une sauvegarde', '']], -1),
  kid: () => 'La virtualisation économise du matériel, isole les services et accélère les créations. Elle ne remplace pas la sauvegarde. Toutes les VM dépendent du même hôte : s’il brûle ou s’il est chiffré par un pirate, on perd tout sans copie ailleurs.',
  compare: () => [
    ['🖥️', 'L’hôte', 'Un seul point de panne pour toutes ses VM.'],
    ['💾', 'La sauvegarde', 'Toujours nécessaire, sur un autre support.'],
  ],
  paths: () => [PATH_HV],
  notes: () => ['Avec deux hôtes (et la réplication), on évite que tout tombe d’un coup : on le verra en zone 7.'],
  sim(v, S) { const H = fleet(v); return sim(v, S, H, [{ id: 'vf', kind: 'sort', title: '✔ Vrai ou faux ?', cats: [{ id: 'v', label: '✅ Vrai' }, { id: 'f', label: '❌ Faux' }], items: [
    { t: 'On a besoin de moins de serveurs physiques', cat: 'v', why: 'Plusieurs VM sur un hôte.' }, { t: 'Une nouvelle VM se crée en quelques minutes', cat: 'v', why: 'Pas de matériel à commander.' }, { t: 'Un point de contrôle remplace la sauvegarde', cat: 'f', why: 'Il est sur le même disque : si le disque meurt, tout part.' }, { t: 'Si l’hôte tombe en panne, ses VM continuent', cat: 'f', why: 'Elles s’arrêtent toutes.' }, { t: 'On peut copier une VM en copiant ses fichiers', cat: 'v', why: 'Export / import.' }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [exObj('vf', 'Démêle le vrai du faux.', 'Point de contrôle ≠ sauvegarde ; hôte en panne = VM arrêtées.'), openHv],
  lesson: () => ['Moins de matériel, rapide.', 'Pas une sauvegarde.', 'Hôte en panne = tout s’arrête.'],
  flemme: () => 'Pratique, mais toujours une sauvegarde.',
});

// ========== 6. Boss : le tour du serveur ==========
const boss = vmission({
  id: 'virt-z0-boss', zone: 0, n: 6, minutes: 13, boss: true,
  title: 'Le tour du serveur',
  words: ['vm', 'hote', 'commutateur'],
  variant: () => ({ ...fv(), off: true }),
  ticket: (v) => tk(v, CAT, 'Fiche de l’hôte SRV-HV01', 'Remplis la fiche de SRV-HV01 pour la documentation : combien de processeurs logiques il a, le nom de son commutateur virtuel, combien de VM sont allumées, et le nom des VM éteintes.', 'Lire l’hôte, ses VM et son réseau.', 'La fiche de l’hôte est complète.'),
  intro: () => '👑 Tout ce qu’il faut savoir d’un hôte : ses PROCESSEURS et sa MÉMOIRE, ses VM (allumées ou non), et son COMMUTATEUR VIRTUEL (le switch « en logiciel » qui relie les VM au réseau). Dans le Gestionnaire : la ligne du haut, la liste, le détail d’une VM. En PowerShell : Get-VMHost, Get-VM, Get-VMSwitch.',
  schema: () => flow([['🖥️', 'L’hôte', 'CPU, mémoire'], ['📦', 'Les VM', 'allumées ?'], ['🔀', 'Le commutateur', 'réseau']], -1),
  kid: () => 'Faire le tour d’un hôte, c’est relever ses ressources, ses VM allumées et son réseau. Le commutateur virtuel relie les VM au réseau : c’est un switch simulé par logiciel. Cette liste sert avant toute intervention, pour savoir qui sera touché.',
  compare: () => [
    ['🔀', 'Le commutateur virtuel', 'Relie les cartes réseau des VM entre elles et au vrai réseau.'],
  ],
  paths: () => [PATH_HV, { goal: 'En PowerShell', clic: ['(le Gestionnaire)'], raccourci: ['Get-VMHost', 'Get-VM', 'Get-VMSwitch'] }],
  notes: () => ['Cette fiche sert le jour où il y a une panne : tout le monde sait ce qui tourne où.'],
  sim(v, S) { const H = fleet(v); const offs = H.vms.filter((x) => x.state === 'off').map((x) => x.name); return sim(v, S, H, [{ id: 'fiche', kind: 'ask', title: '📋 La fiche', questions: [
    { q: 'Nombre de processeurs logiques de l’hôte :', a: [String(H.cpus)], ph: 'nombre', why: `${H.cpus}.` },
    { q: 'Nom du commutateur virtuel :', a: [v.sw, v.sw.toLowerCase()], ph: 'nom', why: v.sw },
    { q: 'Nombre de VM allumées :', a: [String(running(H).length)], ph: 'nombre', why: String(running(H).length) },
    { q: `Les VM éteintes (séparées par une virgule) :`, a: [offs.join(', '), offs.join(','), [...offs].reverse().join(', '), [...offs].reverse().join(','), offs.join(', ').toLowerCase()], ph: 'SRV-…, SRV-…', why: offs.join(', ') }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, exObj('fiche', 'Remplis la fiche.', 'Ligne du haut / détail d’une VM (Carte réseau) / colonne État — ou Get-VMHost, Get-VMSwitch, Get-VM.')],
  lesson: () => ['Hôte : CPU, mémoire.', 'VM : état.', 'Commutateur : le réseau.'],
  flemme: () => 'Ressources, VM, commutateur.',
});

export const VIRT_Z0 = [hote, types, ressources, fichiers, pourquoi, boss];
