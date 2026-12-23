// Île Virtualisation · Zone 2 · Créer une machine virtuelle : la génération, l'assistant, l'ISO d'installation,
// un disque déjà prêt, se connecter à la VM, et le boss « le serveur de la compta ».
import { h, pick, rint, flow, exObj, wrap, ex, tk, vmission, hvServer, hvHost, baseVMs, openHv, hvCoach, act, PATH_HV, mkVM, fmtMB } from './virt-common.js';

const CAT = 'Créer une VM';
const sim = (v, S, H, exs) => { S.st.H = H; return wrap(exs ? ex(S, exs) : null, hvServer({ S, H }).el); };
const fleet = (more = []) => { const H = hvHost(); H.vms = [...baseVMs(), ...more]; return H; };
const viaOk = (e, v) => (v.route === 'clic' ? e.via === 'gui' : e.via === 'ps');
const newObj = (text, test, clic, ps) => ({ text, solution: (v) => (v.route === 'clic' ? clic(v) : ps(v)), hints: [(v) => (v.route === 'clic' ? 'Actions de l’hôte (à droite) : « Nouveau › Ordinateur virtuel… ».' : 'New-VM -Name … -Generation 2 -MemoryStartupBytes …'), 'Relis le ticket : toutes les valeurs y sont.'], done: (e, v, st) => e.type === 'hv-new' && viaOk(e, v) && test(e, v, st) });
const newCoach = (e, v, st, S, want) => { if (e.type !== 'hv-new') return false; const bad = want(e, v); if (bad) { S.coach(`La VM est créée, mais ${bad} Supprime-la (« Supprimer… » ou Remove-VM) et recommence.`); return true; } return false; };
const SIZES = [40, 60, 80, 100];

// ========== 1. Génération 1 ou 2 ==========
const generation = vmission({
  id: 'virt-z2-generation', zone: 2, n: 1, minutes: 10,
  title: 'Génération 1 ou 2 ?',
  words: ['generation', 'vm'],
  variant: () => ({ name: pick(['SRV-WEB01', 'SRV-IMP01', 'SRV-RDS01']) }),
  ticket: (v) => tk(v, CAT, `Créer la VM ${v.name}`, `Crée une VM vide nommée ${v.name}, en génération 2 (on installera Windows Server 2022 dessus plus tard). Les autres réglages, on les fera ensuite.`, 'Créer une VM génération 2.', `${v.name} existe en génération 2.`),
  intro: () => '🧭 À la création, Hyper-V demande la GÉNÉRATION de la VM, et on ne peut plus la changer après. Génération 2 : moderne (UEFI, démarrage sécurisé, démarrage plus rapide) : le bon choix pour Windows Server 2016+, Windows 10/11 et les Linux récents. Génération 1 : seulement pour les vieux systèmes.',
  schema: () => flow([['👴', 'Génération 1', 'BIOS, vieux systèmes'], ['🆕', 'Génération 2', 'UEFI, le choix normal']], 1),
  kid: () => 'À la création, on choisit une génération, et on ne peut plus la changer dans les réglages ensuite. La génération 2 est la version moderne : démarrage UEFI, disques plus grands, démarrage sécurisé. La génération 1 sert aux anciens systèmes. Windows 11 exige la génération 2.',
  compare: () => [
    ['✅', 'Génération 2', 'Le choix normal pour un système récent en 64 bits.'],
    ['🕰️', 'Génération 1', 'Anciens systèmes et systèmes en 32 bits.'],
  ],
  paths: (v) => [PATH_HV, { goal: 'Créer la VM', clic: ['Gestionnaire Hyper-V', 'Nouveau › Ordinateur virtuel…', 'Génération 2'], raccourci: ['PowerShell', `New-VM -Name ${v.name} -Generation 2`] }],
  notes: () => ['Attention : en PowerShell, sans -Generation 2, New-VM crée une génération 1 !'],
  sim(v, S) { return sim(v, S, fleet(), [{ id: 'gen', kind: 'sort', title: '🎮 Quelle génération ?', cats: [{ id: 'g2', label: '🆕 Génération 2' }, { id: 'g1', label: '👴 Génération 1' }], items: [{ t: 'Windows Server 2022', cat: 'g2', why: 'Récent.' }, { t: 'Windows 11 (il exige UEFI et TPM)', cat: 'g2', why: 'Obligatoire pour Windows 11.' }, { t: 'Debian 12', cat: 'g2', why: 'Linux récent : génération 2.' }, { t: 'Windows Server 2003 (vieux logiciel métier)', cat: 'g1', why: 'Trop vieux pour l’UEFI.' }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); newCoach(e, v, st, S, (e) => (e.gen !== 2 ? 'en génération 1 (en PowerShell, il faut -Generation 2).' : e.name !== v.name ? `pas avec le bon nom (${v.name}).` : '')); },
  objectives: [exObj('gen', 'Range les systèmes.', 'Tout en génération 2 sauf Windows Server 2003.'), openHv, newObj((v) => `Crée la VM ${v.name} en génération 2.`, (e, v) => e.name === v.name && e.gen === 2, (v) => `Nouveau › Ordinateur virtuel… › Nom : ${v.name} › Génération 2 › … › Terminer.`, (v) => `New-VM -Name ${v.name} -Generation 2`)],
  lesson: () => ['Génération 2 = le choix normal.', 'Ne se change pas après.', 'New-VM : -Generation 2.'],
  flemme: () => 'Système récent : génération 2.',
});

// ========== 2. L'assistant complet ==========
const assistant = vmission({
  id: 'virt-z2-assistant', zone: 2, n: 2, minutes: 12,
  title: 'La VM sur mesure',
  words: ['vm', 'vhdx', 'commutateur'],
  variant: () => ({ name: pick(['SRV-GED01', 'SRV-PAIE01', 'SRV-SQL01']), ram: pick([4096, 6144, 8192]), size: pick(SIZES) }),
  ticket: (v) => tk(v, CAT, `Nouvelle VM ${v.name}`, `Peux-tu créer ${v.name} ? Génération 2, ${v.ram / 1024} Go de mémoire de démarrage (sans mémoire dynamique), reliée au commutateur LAN, avec un nouveau disque de ${v.size} Go.`, 'Créer la VM avec les bonnes valeurs.', `${v.name} est créée comme demandé.`),
  intro: () => '🧭 L’assistant « Nouvel ordinateur virtuel » pose les questions dans l’ordre : NOM, GÉNÉRATION, MÉMOIRE de démarrage, RÉSEAU (quel commutateur), DISQUE DUR (nouveau, existant ou plus tard), puis l’installation. En PowerShell, tout tient en une ligne avec New-VM.',
  schema: () => flow([['🏷️', 'Nom', ''], ['🎮', 'Génération', ''], ['🧠', 'Mémoire', ''], ['🔀', 'Réseau', ''], ['💽', 'Disque', '']], -1),
  kid: () => 'L’assistant de création pose les questions une par une : nom, dossier, génération, mémoire, réseau, disque. La VM est alors créée, mais vide : il n’y a pas encore de Windows dedans. Le choix du réseau est souvent oublié, et la VM se retrouve sans connexion.',
  compare: () => [
    ['📝', 'L’assistant', 'Gestionnaire Hyper-V › Nouveau › Ordinateur virtuel.'],
  ],
  paths: (v) => [{ goal: 'Créer la VM', clic: ['Gestionnaire Hyper-V', 'Nouveau › Ordinateur virtuel…', 'Nom', 'Génération 2', `${v.ram} Mo`, 'LAN', `${v.size} Go`, 'Terminer'], raccourci: ['PowerShell', `New-VM -Name ${v.name} -Generation 2 -MemoryStartupBytes ${v.ram / 1024}GB -SwitchName LAN -NewVHDPath D:\\Hyper-V\\${v.name}.vhdx -NewVHDSizeBytes ${v.size}GB`] }],
  notes: () => ['En PowerShell, on écrit les tailles avec GB : 4GB, 60GB (PowerShell fait le calcul).'],
  sim(v, S) { return sim(v, S, fleet()); },
  react(e, v, st, S) { hvCoach(e, v, st, S); newCoach(e, v, st, S, (e) => (e.name !== v.name ? `pas avec le bon nom (${v.name}).` : e.gen !== 2 ? 'en génération 1.' : e.ram !== v.ram ? `avec ${fmtMB(e.ram)} de mémoire au lieu de ${fmtMB(v.ram)}.` : e.dyn ? 'avec la mémoire dynamique (le ticket dit sans).' : e.sw !== 'LAN' ? 'pas reliée au commutateur LAN.' : e.size !== v.size ? `avec un disque de ${e.size || 0} Go au lieu de ${v.size} Go.` : '')); },
  objectives: [openHv, newObj((v) => `Crée ${v.name} avec les valeurs du ticket.`, (e, v) => e.name === v.name && e.gen === 2 && e.ram === v.ram && !e.dyn && e.sw === 'LAN' && e.size === v.size, (v) => `Nouveau › Ordinateur virtuel… : ${v.name}, Génération 2, ${v.ram} Mo (mémoire dynamique décochée), LAN, nouveau disque de ${v.size} Go.`, (v) => `New-VM -Name ${v.name} -Generation 2 -MemoryStartupBytes ${v.ram / 1024}GB -SwitchName LAN -NewVHDPath D:\\Hyper-V\\${v.name}.vhdx -NewVHDSizeBytes ${v.size}GB`)],
  lesson: () => ['Nom, génération, mémoire, réseau, disque.', 'New-VM fait tout en une ligne.'],
  flemme: () => 'Nom, génération, mémoire, réseau, disque.',
});

// ========== 3. L'ISO d'installation ==========
const iso = vmission({
  id: 'virt-z2-iso', zone: 2, n: 3, minutes: 11,
  title: 'Insérer le DVD virtuel',
  words: ['vm'],
  variant: () => ({ name: pick(['SRV-WEB01', 'SRV-IMP01', 'SRV-RDS01']) }),
  ticket: (v) => tk(v, CAT, `Installer Windows sur ${v.name}`, `La VM ${v.name} est créée mais vide. Mets-lui l’ISO de Windows Server 2022 (dans D:\\ISO) dans son lecteur DVD, puis démarre-la pour lancer l’installation.`, 'Monter l’ISO et démarrer.', `L’installation de Windows démarre sur ${v.name}.`),
  intro: () => '🧭 Pour installer un système dans une VM, on lui met un fichier ISO (l’image d’un DVD d’installation) dans son LECTEUR DVD virtuel, puis on la démarre : elle démarre sur le DVD et l’installation commence. On regarde son écran avec « Se connecter… ».',
  schema: () => flow([['💿', 'L’ISO', 'D:\\ISO\\…'], ['📀', 'Lecteur DVD', 'de la VM'], ['▶️', 'Démarrer', ''], ['🖥️', 'Installation', '']], -1),
  kid: () => 'Un fichier ISO est la copie complète d’un DVD d’installation. On l’insère dans le lecteur virtuel de la VM, puis on la démarre pour installer Windows. Si la VM ne démarre pas dessus, on vérifie l’ordre de démarrage dans ses paramètres.',
  compare: () => [
    ['💿', 'Le fichier ISO', 'Téléchargé chez l’éditeur, rangé sur l’hôte.'],
    ['🖥️', 'Se connecter', 'Ouvre l’écran de la VM pour suivre l’installation.'],
  ],
  paths: (v) => [{ goal: 'Monter l’ISO', clic: ['Gestionnaire Hyper-V', v.name, 'Paramètres…', 'Lecteur DVD', 'WindowsServer2022.iso', 'OK'], raccourci: ['PowerShell', `Set-VMDvdDrive -VMName ${v.name} -Path D:\\ISO\\WindowsServer2022.iso`, `Start-VM -Name ${v.name}`] }],
  notes: () => ['Sans ISO ni système sur le disque, l’écran affiche « No operating system was loaded ».'],
  sim(v, S) { return sim(v, S, fleet([mkVM({ name: v.name, os: 'Aucun', disks: [{ path: `D:\\Hyper-V\\${v.name}.vhdx`, size: 60, used: 0, kind: 'dyn', os: true, installed: false }] })]), [{ id: 'q', kind: 'choose', title: '🧠 Sans ISO ?', questions: [{ q: 'On démarre une VM toute neuve sans ISO, son écran affiche :', options: [{ t: '« No operating system was loaded »', ok: true, f: 'Oui : le disque est vide, rien pour démarrer.' }, { t: 'Le bureau de Windows', f: 'Non : Windows n’est pas encore installé.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-start' && e.name === v.name && !S.st.H.find(v.name).dvd) S.coach('Elle démarre… sur un disque vide. Il fallait d’abord mettre l’ISO dans le lecteur DVD. Arrête-la, mets l’ISO, redémarre.'); },
  objectives: [openHv, act((v) => `Mets l’ISO de Windows Server 2022 dans le lecteur DVD de ${v.name}.`, (v) => `${v.name} › Paramètres… › Lecteur DVD › WindowsServer2022.iso › OK.`, (v) => `Set-VMDvdDrive -VMName ${v.name} -Path D:\\ISO\\WindowsServer2022.iso`, (e, v) => e.type === 'hv-dvd' && e.name === v.name && /windowsserver2022/i.test(e.iso || ''), ['Sélectionne la VM › Paramètres… › page « Lecteur DVD ».', 'Set-VMDvdDrive -VMName … -Path …']),
    act((v) => `Démarre ${v.name}.`, 'Démarrer.', (v) => `Start-VM -Name ${v.name}`, (e, v, st) => e.type === 'hv-start' && e.name === v.name && e.ok && /windowsserver2022/i.test(st.H?.find(v.name)?.dvd || '')), exObj('q', 'Réponds à la question.', '« No operating system was loaded ».')],
  lesson: () => ['L’ISO dans le lecteur DVD.', 'Puis démarrer.', 'Se connecter pour voir l’écran.'],
  flemme: () => 'Lecteur DVD › fichier ISO, puis démarrer.',
});

// ========== 4. Un disque déjà prêt ==========
const existant = vmission({
  id: 'virt-z2-existant', zone: 2, n: 4, minutes: 11,
  title: 'Partir d’un disque modèle',
  words: ['vhdx', 'vm'],
  variant: () => ({ name: pick(['SRV-TEST02', 'SRV-RECETTE01', 'SRV-LAB01']), tpl: pick(['D:\\Modeles\\Modele-WS2022.vhdx', 'D:\\Modeles\\WS2022-Prepare.vhdx']) }),
  ticket: (v) => tk(v, CAT, `VM de test ${v.name}`, `On a un disque modèle déjà prêt (Windows Server 2022 installé et préparé) dans D:\\Modeles. Crée la VM ${v.name} en génération 2, 4 Go de mémoire, sur LAN, en utilisant CE disque au lieu d’un disque vide : pas besoin de tout réinstaller.`, 'Créer une VM avec le disque existant.', `${v.name} démarre directement sur Windows.`),
  intro: () => '🧭 Au lieu d’un disque vide, on peut donner à une nouvelle VM un disque .vhdx DÉJÀ PRÊT (un « modèle » avec Windows installé). Dans l’assistant : « Utiliser un disque dur virtuel existant ». En PowerShell : New-VM … -VHDPath <chemin>. Gain : des heures d’installation.',
  schema: () => flow([['📦', 'Disque modèle', 'Windows déjà installé'], ['🆕', 'Nouvelle VM', 'utilise ce disque'], ['⚡', 'Prête', 'en quelques minutes']], -1),
  kid: () => 'Réinstaller Windows pour chaque VM est long. On peut partir d’un disque modèle déjà préparé : on en fait une copie, et la nouvelle VM l’utilise. On ne branche jamais le modèle lui-même, sinon il est modifié. Le modèle doit être préparé avec Sysprep pour être copié proprement.',
  compare: () => [
    ['💽', 'Le disque modèle', 'Un .vhdx prêt, à copier avant chaque utilisation.'],
  ],
  paths: (v) => [{ goal: 'VM avec disque existant', clic: ['Gestionnaire Hyper-V', 'Nouveau › Ordinateur virtuel…', 'Disque dur virtuel : existant', v.tpl.split('\\').pop()], raccourci: ['PowerShell', 'dir D:\\Modeles', `New-VM -Name ${v.name} -Generation 2 -MemoryStartupBytes 4GB -SwitchName LAN -VHDPath ${v.tpl}`] }],
  notes: () => ['Un modèle Windows se prépare avec « sysprep » pour que chaque copie ait sa propre identité.', 'Le disque est utilisé tel quel : pour plusieurs VM, on fait une COPIE du modèle pour chacune.'],
  sim(v, S) { const H = fleet(); H.vhds = [{ path: v.tpl, size: 60, used: 12, kind: 'dyn', osName: 'Windows Server 2022', installed: true }]; return sim(v, S, H); },
  react(e, v, st, S) { hvCoach(e, v, st, S); newCoach(e, v, st, S, (e) => (e.name !== v.name ? `pas avec le bon nom (${v.name}).` : !e.existing ? 'avec un disque VIDE : il fallait « Utiliser un disque dur virtuel existant » (ou -VHDPath).' : e.gen !== 2 ? 'en génération 1 : le modèle est en génération 2, elle ne démarrerait pas.' : '')); },
  objectives: [openHv, newObj((v) => `Crée ${v.name} avec le disque modèle.`, (e, v) => e.name === v.name && e.existing && e.gen === 2 && e.ram === 4096 && e.sw === 'LAN', (v) => `Nouveau › Ordinateur virtuel… : ${v.name}, Génération 2, 4096 Mo, LAN, « Utiliser un disque dur virtuel existant » : ${v.tpl}.`, (v) => `New-VM -Name ${v.name} -Generation 2 -MemoryStartupBytes 4GB -SwitchName LAN -VHDPath ${v.tpl}`),
    act((v) => `Démarre ${v.name}.`, 'Démarrer.', (v) => `Start-VM -Name ${v.name}`, (e, v) => e.type === 'hv-start' && e.name === v.name && e.ok)],
  lesson: () => ['Disque existant = pas de réinstallation.', 'New-VM -VHDPath.'],
  flemme: () => 'Copier le modèle, utiliser la copie.',
});

// ========== 5. Se connecter à la VM ==========
const connecter = vmission({
  id: 'virt-z2-connecter', zone: 2, n: 5, minutes: 10,
  title: 'Regarder l’écran de la VM',
  words: ['vm', 'commutateur'],
  variant: () => ({ name: pick(['SRV-GED01', 'SRV-PAIE01', 'SRV-SQL01']), ip: rint(40, 89) }),
  ticket: (v) => tk(v, CAT, `Adresse IP de ${v.name}`, `La VM ${v.name} vient d’être installée (elle est éteinte). Démarre-la et donne-moi l’adresse IP qu’elle a reçue, pour que je la mette dans la documentation.`, 'Démarrer la VM, lire son adresse IP.', 'L’adresse IP est notée.'),
  intro: () => '🧭 Une VM n’a pas d’écran à brancher : on la regarde avec « SE CONNECTER… » (la fenêtre de connexion d’Hyper-V : son écran, son clavier, sa souris). En PowerShell, Get-VMNetworkAdapter montre son commutateur et son adresse IP (quand elle tourne).',
  schema: () => flow([['▶️', 'Démarrer', ''], ['🖥️', 'Se connecter', 'son écran'], ['🌐', 'Son adresse IP', '']], -1),
  kid: () => 'Une VM n’a pas d’écran physique. Le bouton « Se connecter » ouvre une fenêtre avec son écran, son clavier et sa souris. Il marche même si la VM n’a pas de réseau, ce que le bureau à distance ne permet pas. C’est donc l’outil de dépannage.',
  compare: () => [
    ['🖥️', 'Se connecter…', 'Clic droit sur la VM, dans le Gestionnaire Hyper-V.'],
  ],
  paths: (v) => [{ goal: 'Voir l’IP', clic: ['Gestionnaire Hyper-V', v.name, 'Démarrer', 'Se connecter…'], raccourci: ['PowerShell', `Start-VM -Name ${v.name}`, `Get-VMNetworkAdapter -VMName ${v.name}`] }],
  notes: () => ['Une adresse en 169.254.x.x veut dire : pas de réseau (pas de DHCP). On verra ça en zone 3.'],
  sim(v, S) { const ip = `192.168.10.${v.ip}`; return sim(v, S, fleet([mkVM({ name: v.name, ip })]), [{ id: 'ip', kind: 'ask', title: '🌐 L’adresse', questions: [{ q: `Adresse IP de ${v.name} :`, a: [ip], ph: '192.168.…', why: ip }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, act((v) => `Démarre ${v.name}.`, 'Démarrer.', (v) => `Start-VM -Name ${v.name}`, (e, v) => e.type === 'hv-start' && e.name === v.name && e.ok),
    { text: (v) => (v.route === 'clic' ? `Connecte-toi à ${v.name} (Se connecter…).` : `Affiche sa carte réseau : Get-VMNetworkAdapter -VMName ${v.name}`), solution: (v) => (v.route === 'clic' ? `${v.name} › Se connecter….` : `Get-VMNetworkAdapter -VMName ${v.name}`), hints: ['Elle doit être démarrée pour avoir une adresse.'], done: (e, v, st) => (v.route === 'clic' ? e.type === 'hv-connect' && e.name === v.name && e.screen === 'ok' : e.type === 'hv-niclist' && e.name === v.name && st.H?.find(v.name)?.state === 'running') },
    exObj('ip', 'Écris l’adresse IP.', 'Sur l’écran de la VM, ou la colonne IPAddresses.')],
  lesson: () => ['Se connecter… = l’écran de la VM.', 'Get-VMNetworkAdapter = son réseau.'],
  flemme: () => 'Clic droit › Se connecter.',
});

// ========== 6. Boss : le serveur de la compta ==========
const boss = vmission({
  id: 'virt-z2-boss', zone: 2, n: 6, minutes: 15, boss: true,
  title: 'Le serveur de la compta',
  words: ['vm', 'generation', 'vhdx'],
  variant: () => ({ name: pick(['SRV-COMPTA01', 'SRV-CPT01']), ram: pick([4096, 8192]), size: pick([60, 80, 100]) }),
  ticket: (v) => tk(v, CAT, `Serveur ${v.name}`, `Le service comptabilité a besoin de son serveur : ${v.name}, génération 2, ${v.ram / 1024} Go de mémoire, sur LAN, nouveau disque de ${v.size} Go. Mets l’ISO de Windows Server 2022 et lance l’installation.`, 'Créer, monter l’ISO, démarrer.', `L’installation de Windows a démarré sur ${v.name}.`),
  intro: () => '👑 Toute la création d’un serveur : l’assistant (ou New-VM) avec les bonnes valeurs, l’ISO dans le lecteur DVD, puis Démarrer. Dans l’assistant, l’étape « Options d’installation » permet de mettre l’ISO tout de suite.',
  schema: (v, st) => flow([['🆕', 'Créer', st.n ? '✓' : ''], ['💿', 'ISO', st.i ? '✓' : ''], ['▶️', 'Démarrer', st.s ? '✓' : '']], [st.n, st.i, st.s].filter(Boolean).length - 1),
  kid: () => 'Pour créer un serveur virtuel complet, on enchaîne : créer la VM avec les bonnes valeurs, insérer l’ISO, démarrer. On relit la demande avant de valider. La génération est le seul choix qu’on ne peut pas corriger ensuite.',
  compare: () => [
    ['📝', 'Créer', 'Nom, génération, mémoire, réseau, disque.'],
    ['💿', 'L’ISO', 'Le système à installer.'],
  ],
  paths: (v) => [{ goal: 'Le serveur complet', clic: ['Gestionnaire Hyper-V', 'Nouveau › Ordinateur virtuel…', '… Options d’installation : ISO', 'Démarrer'], raccourci: ['New-VM … -Generation 2 …', 'Set-VMDvdDrive …', 'Start-VM …'] }],
  notes: () => ['Après l’installation, on enlève l’ISO du lecteur (sinon la VM peut redémarrer dessus).'],
  sim(v, S) { return sim(v, S, fleet()); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (newCoach(e, v, st, S, (e) => (e.name !== v.name ? `pas avec le bon nom (${v.name}).` : e.gen !== 2 ? 'en génération 1.' : e.ram !== v.ram ? `avec ${fmtMB(e.ram)} au lieu de ${fmtMB(v.ram)}.` : e.sw !== 'LAN' ? 'pas sur LAN.' : e.size !== v.size ? `avec un disque de ${e.size || 0} Go au lieu de ${v.size}.` : ''))) return; if (e.type === 'hv-new' && e.name === v.name) st.n = true; const x = st.H?.find(v.name); if (x?.dvd) st.i = true; if (e.type === 'hv-start' && e.name === v.name && e.ok) st.s = true; },
  objectives: [openHv, newObj((v) => `Crée ${v.name} avec les valeurs du ticket.`, (e, v) => e.name === v.name && e.gen === 2 && e.ram === v.ram && e.sw === 'LAN' && e.size === v.size, (v) => `Nouveau › Ordinateur virtuel… : ${v.name}, Génération 2, ${v.ram} Mo, LAN, ${v.size} Go.`, (v) => `New-VM -Name ${v.name} -Generation 2 -MemoryStartupBytes ${v.ram / 1024}GB -SwitchName LAN -NewVHDPath D:\\Hyper-V\\${v.name}.vhdx -NewVHDSizeBytes ${v.size}GB`),
    { text: (v) => `Démarre ${v.name} avec l’ISO de Windows Server 2022 dans son lecteur.`, solution: (v) => (v.route === 'clic' ? `Paramètres… › Lecteur DVD (ou l’étape « Options d’installation » de l’assistant), puis Démarrer.` : `Set-VMDvdDrive -VMName ${v.name} -Path D:\\ISO\\WindowsServer2022.iso puis Start-VM -Name ${v.name}`), hints: ['L’ISO d’abord, puis Démarrer.'], done: (e, v, st) => e.type === 'hv-start' && e.name === v.name && e.ok && viaOk(e, v) && /windowsserver2022/i.test(st.H?.find(v.name)?.dvd || '') }],
  lesson: () => ['Créer avec les bonnes valeurs.', 'ISO dans le lecteur.', 'Démarrer.'],
  flemme: () => 'Créer, ISO, démarrer.',
});

export const VIRT_Z2 = [generation, assistant, iso, existant, connecter, boss];
