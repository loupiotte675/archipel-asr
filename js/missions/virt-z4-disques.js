// Île Virtualisation · Zone 4 · Les disques virtuels : dynamique ou fixe, ajouter un disque, agrandir un disque,
// un disque fixe pour la base de données, la VM génération 1, et le boss « le serveur de fichiers déborde ».
import { h, pick, rint, flow, exObj, wrap, ex, tk, vmission, hvServer, hvHost, baseVMs, openHv, hvCoach, act, mkVM } from './virt-common.js';

const CAT = 'Disques virtuels';
const sim = (v, S, H, exs) => { S.st.H = H; return wrap(exs ? ex(S, exs) : null, hvServer({ S, H }).el); };
const fleet = (more = []) => { const H = hvHost(); H.vms = [...baseVMs(), ...more]; return H; };
const DATA = 'D:\\Hyper-V\\SRV-FIC01-Donnees.vhdx';
const addObj = (text, test, clic, ps) => act(text, clic, ps, (e, v, st) => e.type === 'hv-disk-add' && test(e, v, st), ['La VM › Paramètres… › page « Disque dur » : « Ajouter un disque ».', 'New-VHD -Path … -SizeBytes …GB -Dynamic, puis Add-VMHardDiskDrive -VMName … -Path …']);
const resObj = (text, test, clic, ps) => act(text, clic, ps, (e, v) => e.type === 'hv-resize' && e.ok && test(e, v), ['Actions de l’hôte : « Modifier le disque… » › Développer.', 'Resize-VHD -Path … -SizeBytes …GB']);
const resCoach = (e, v, st, S) => { if (e.type === 'hv-resize' && !e.ok) { S.coach('Raté : lis le message rouge du Gestionnaire (ou de PowerShell), il dit pourquoi.'); return true; } return false; };
const sqlVM = () => mkVM({ name: 'SRV-SQL01', state: 'running', ram: 16384, cpu: 4, ip: '192.168.10.16', disks: [{ path: 'D:\\Hyper-V\\SRV-SQL01.vhdx', size: 80, used: 30, kind: 'dyn', os: true }, { path: 'D:\\Hyper-V\\SRV-SQL01-Data.vhdx', size: 200, used: 200, kind: 'fixed' }] });

// ========== 1. Dynamique ou fixe ==========
const types = vmission({
  id: 'virt-z4-types', zone: 4, n: 1, minutes: 10,
  title: 'Dynamique ou fixe ?',
  words: ['vhdx'],
  ticket: (v) => tk(v, CAT, 'Quel type de disque ?', 'Pour l’audit : le disque de données de SRV-SQL01 (D:\\Hyper-V\\SRV-SQL01-Data.vhdx) est-il dynamique ou fixe ? Et quelle est sa taille ?', 'Lire le type et la taille du disque.', 'L’audit a ses réponses.'),
  intro: () => '🧭 Deux sortes de disques .vhdx. DYNAMIQUE : le fichier commence petit et grandit au fur et à mesure (économise la place, mais attention à ne pas remplir l’hôte). FIXE : toute la taille est réservée tout de suite (un peu plus rapide, prévisible : pour les bases de données).',
  schema: () => flow([['🎈', 'Dynamique', 'grandit au besoin'], ['🧱', 'Fixe', 'tout réservé tout de suite']], -1),
  kid: () => 'Un disque virtuel dynamique grandit au fur et à mesure qu’on écrit dedans. Un disque fixe prend toute sa taille tout de suite. Le dynamique économise de la place, mais plusieurs disques qui grandissent peuvent remplir l’hôte par surprise.',
  compare: () => [
    ['📈', 'Dynamique', 'Le fichier grandit jusqu’au maximum choisi. À surveiller.'],
    ['📦', 'Fixe', 'Toute la place est prise dès le départ. Pas de surprise.'],
  ],
  paths: () => [{ goal: 'Le type d’un disque', clic: ['Gestionnaire Hyper-V', 'SRV-SQL01', 'Paramètres…', 'Disque dur'], raccourci: ['PowerShell', 'Get-VHD -Path D:\\Hyper-V\\SRV-SQL01-Data.vhdx'] }],
  notes: () => ['Un disque dynamique de 500 Go peut ne prendre que 40 Go sur l’hôte… jusqu’au jour où il se remplit.'],
  sim(v, S) { return sim(v, S, fleet([sqlVM()]), [
    { id: 'sort', kind: 'sort', title: '💽 Quel type ?', cats: [{ id: 'dyn', label: '🎈 Dynamique' }, { id: 'fixed', label: '📦 Fixe' }], items: [{ t: 'La base de données très sollicitée', cat: 'fixed', why: 'Performances prévisibles.' }, { t: 'Un serveur de test', cat: 'dyn', why: 'Économise la place.' }, { t: 'Le disque système d’un petit serveur', cat: 'dyn', why: 'Le choix par défaut.' }] },
    { id: 'q', kind: 'ask', title: '🔎 Le disque de SRV-SQL01', questions: [{ q: 'Type du disque SRV-SQL01-Data.vhdx (dynamique / fixe) :', a: ['fixe', 'fixed'], ph: 'dynamique ou fixe', why: 'Fixe (Fixed).' }, { q: 'Sa taille (en Go) :', a: ['200', '200 go'], ph: 'Go', why: '200 Go.' }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [exObj('sort', 'Range les besoins.', 'Base de données : fixe ; le reste : dynamique.'), openHv,
    { text: (v) => (v.route === 'clic' ? 'Ouvre la page « Disque dur » des paramètres de SRV-SQL01.' : 'Get-VHD -Path D:\\Hyper-V\\SRV-SQL01-Data.vhdx'), solution: (v) => (v.route === 'clic' ? 'SRV-SQL01 › Paramètres… › Disque dur.' : 'Get-VHD -Path D:\\Hyper-V\\SRV-SQL01-Data.vhdx'), hints: ['La ligne du disque dit « fixe » ou « dynamique » (VhdType).'], done: (e, v) => (v.route === 'clic' ? e.type === 'hv-setpage' && e.name === 'SRV-SQL01' && e.page === 'disk' : e.type === 'cmd' && /get-vhd/i.test(e.line) && /sql01-data/i.test(e.line)) },
    exObj('q', 'Réponds.', 'Fixe, 200 Go.')],
  lesson: () => ['Dynamique = grandit.', 'Fixe = tout réservé.', 'Get-VHD.'],
  flemme: () => 'Dynamique = grandit. Fixe = tout de suite.',
});

// ========== 2. Ajouter un disque ==========
const ajouter = vmission({
  id: 'virt-z4-ajouter', zone: 4, n: 2, minutes: 12,
  title: 'Un deuxième disque',
  words: ['vhdx'],
  variant: () => ({ vm: pick(['SRV-APP01', 'SRV-DC01']), size: pick([50, 100, 150]), nm: pick(['Logs', 'Donnees', 'Archives']) }),
  ticket: (v) => tk(v, CAT, `Un disque pour ${v.vm}`, `${v.vm} a besoin d’un disque séparé pour ses ${v.nm.toLowerCase()} : ${v.size} Go, dynamique, fichier D:\\Hyper-V\\${v.vm}-${v.nm}.vhdx.`, 'Créer et attacher un nouveau disque.', `${v.vm} a son nouveau disque.`),
  intro: () => '🧭 Pour donner un disque de plus à une VM : on CRÉE un nouveau fichier .vhdx et on l’ATTACHE à la VM. Dans le Gestionnaire, les deux en une fois (Paramètres › Disque dur). En PowerShell, deux commandes : New-VHD puis Add-VMHardDiskDrive. Ensuite, dans la VM, on initialise le disque (Gestion des disques).',
  schema: () => flow([['🆕', 'Créer le .vhdx', ''], ['🔗', 'L’attacher', 'à la VM'], ['🪟', 'L’initialiser', 'dans Windows']], -1),
  kid: () => 'Pour ajouter un disque à une VM, il y a trois étapes. Créer le fichier .vhdx, l’attacher à la VM, puis l’initialiser dans Windows avec la Gestion des disques. Si on oublie la dernière étape, le disque n’apparaît pas dans l’Explorateur.',
  compare: () => [
    ['🆕', 'New-VHD', 'Crée le fichier.'],
    ['🔗', 'Add-VMHardDiskDrive', 'L’attache à la VM.'],
  ],
  paths: (v) => [{ goal: 'Ajouter un disque', clic: ['Gestionnaire Hyper-V', v.vm, 'Paramètres…', 'Disque dur', 'Nouveau disque (chemin) + taille + type', 'OK'], raccourci: ['PowerShell', `New-VHD -Path D:\\Hyper-V\\${v.vm}-${v.nm}.vhdx -SizeBytes ${v.size}GB -Dynamic`, `Add-VMHardDiskDrive -VMName ${v.vm} -Path D:\\Hyper-V\\${v.vm}-${v.nm}.vhdx`] }],
  notes: () => ['Sur une VM génération 2, on peut ajouter un disque pendant qu’elle tourne (disque SCSI).'],
  sim(v, S) { return sim(v, S, fleet()); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-vhd-new') S.coach('Disque créé ✓ Il n’est pas encore attaché : Add-VMHardDiskDrive (ou Paramètres de la VM › Disque dur).'); if (e.type === 'hv-disk-add' && e.name === v.vm && (e.size !== v.size || e.kind !== 'dyn')) S.coach(`Ce disque ne correspond pas au ticket (${v.size} Go, dynamique).`); },
  objectives: [openHv, addObj((v) => `Ajoute à ${v.vm} le disque de ${v.size} Go (dynamique).`, (e, v) => e.name === v.vm && e.size === v.size && e.kind === 'dyn' && e.path.toLowerCase() === `d:\\hyper-v\\${v.vm}-${v.nm}.vhdx`.toLowerCase(), (v) => `${v.vm} › Paramètres… › Disque dur › D:\\Hyper-V\\${v.vm}-${v.nm}.vhdx, ${v.size}, dynamique › OK.`, (v) => `New-VHD -Path D:\\Hyper-V\\${v.vm}-${v.nm}.vhdx -SizeBytes ${v.size}GB -Dynamic puis Add-VMHardDiskDrive -VMName ${v.vm} -Path D:\\Hyper-V\\${v.vm}-${v.nm}.vhdx`)],
  lesson: () => ['Créer puis attacher.', 'New-VHD + Add-VMHardDiskDrive.'],
  flemme: () => 'Créer, attacher, initialiser dans Windows.',
});

// ========== 3. Agrandir un disque ==========
const agrandir = vmission({
  id: 'virt-z4-agrandir', zone: 4, n: 3, minutes: 12,
  title: 'Pousser les murs',
  words: ['vhdx'],
  variant: () => ({ size: pick([600, 700, 800]) }),
  ticket: (v) => tk(v, CAT, 'Le disque des données est plein', `Le lecteur des données de SRV-FIC01 est presque plein. Agrandis son disque (${DATA}) à ${v.size} Go. La VM peut rester allumée.`, 'Agrandir le disque virtuel.', `Le disque fait ${v.size} Go.`),
  intro: () => '🧭 On peut AGRANDIR un disque .vhdx (« Développer ») : Actions de l’hôte › « Modifier le disque… », ou Resize-VHD. Sur une VM génération 2, même allumée. Mais ATTENTION : ensuite, DANS la VM, il faut agrandir la partition (Gestion des disques › Étendre le volume), sinon Windows ne voit pas la nouvelle place.',
  schema: () => flow([['💽', '500 Go', ''], ['↔️', 'Développer', 'le .vhdx'], ['🪟', 'Étendre le volume', 'dans la VM']], -1),
  kid: () => 'Agrandir un disque virtuel se fait en deux temps. D’abord sur l’hôte : on augmente la taille du .vhdx. Ensuite dans la VM : on étend le volume avec la Gestion des disques. Sans la seconde étape, Windows affiche encore l’ancienne taille.',
  compare: () => [
    ['📦', 'Développer le .vhdx', 'Sur l’hôte : Modifier le disque, ou Resize-VHD.'],
    ['↔️', 'Étendre le volume', 'Dans la VM : diskmgmt.msc.'],
  ],
  paths: (v) => [{ goal: 'Agrandir', clic: ['Gestionnaire Hyper-V', 'Modifier le disque…', 'SRV-FIC01-Donnees.vhdx', 'Développer', `${v.size}`, 'Terminer'], raccourci: ['PowerShell', `Resize-VHD -Path ${DATA} -SizeBytes ${v.size}GB`] }],
  notes: () => ['Réduire un disque, c’est risqué et rare : on ne le fait pas.'],
  sim(v, S) { return sim(v, S, fleet(), [{ id: 'q', kind: 'choose', title: '🪟 Et ensuite ?', questions: [{ q: 'Après l’agrandissement, Windows (dans la VM) voit encore 500 Go. Pourquoi ?', options: [{ t: 'Il faut étendre le volume dans la VM (Gestion des disques)', ok: true, f: 'Oui : la nouvelle place est « non allouée ».' }, { t: 'L’agrandissement a raté', f: 'Non : le disque est bien plus grand, mais la partition non.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); resCoach(e, v, st, S); },
  objectives: [openHv, resObj((v) => `Agrandis le disque des données à ${v.size} Go.`, (e, v) => e.path.toLowerCase() === DATA.toLowerCase() && e.size === v.size, (v) => `Modifier le disque… › ${DATA} › ${v.size} › Terminer.`, (v) => `Resize-VHD -Path ${DATA} -SizeBytes ${v.size}GB`), exObj('q', 'Réponds à la question.', 'Étendre le volume dans la VM.')],
  lesson: () => ['Développer le .vhdx.', 'Puis étendre le volume dans la VM.'],
  flemme: () => 'D’abord le .vhdx, puis le volume dans la VM.',
});

// ========== 4. Un disque fixe ==========
const fixe = vmission({
  id: 'virt-z4-fixe', zone: 4, n: 4, minutes: 12,
  title: 'Le disque de la base de données',
  words: ['vhdx'],
  variant: () => ({ size: pick([100, 150, 250]) }),
  ticket: (v) => tk(v, CAT, 'Disque pour les journaux SQL', `L’éditeur du logiciel exige un disque de TAILLE FIXE de ${v.size} Go pour les journaux de la base de SRV-SQL01 : D:\\Hyper-V\\SRV-SQL01-Logs.vhdx. Ajoute-le.`, 'Ajouter un disque fixe.', 'La base a son disque fixe.'),
  intro: () => '🧭 Un disque FIXE réserve toute sa taille tout de suite sur l’hôte : la création prend la place d’un coup (vérifie qu’il y en a assez), mais ensuite il ne grandit plus et reste rapide. Dans le Gestionnaire : « Taille fixe ». En PowerShell : New-VHD … -Fixed.',
  schema: () => flow([['📦', 'Fixe', `toute la place`], ['🔗', 'Attaché', 'SRV-SQL01']], -1),
  kid: () => 'Une base de données écrit sans arrêt. Avec un disque fixe, toute la place est réservée d’avance : pas de ralentissement quand le fichier grandit, pas de risque d’hôte plein. En échange, la création est plus longue et la place est prise même si elle est vide.',
  compare: () => [
    ['📦', 'Le disque fixe', 'Choisi pour les bases de données et les gros serveurs.'],
  ],
  paths: (v) => [{ goal: 'Disque fixe', clic: ['SRV-SQL01', 'Paramètres…', 'Disque dur', 'Type : Taille fixe'], raccourci: [`New-VHD -Path D:\\Hyper-V\\SRV-SQL01-Logs.vhdx -SizeBytes ${v.size}GB -Fixed`, 'Add-VMHardDiskDrive -VMName SRV-SQL01 -Path D:\\Hyper-V\\SRV-SQL01-Logs.vhdx'] }],
  notes: () => ['Sans -Fixed, New-VHD crée un disque dynamique.'],
  sim(v, S) { return sim(v, S, fleet([sqlVM()])); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-disk-add' && e.name === 'SRV-SQL01' && e.kind !== 'fixed') S.coach('Ce disque est dynamique : l’éditeur veut une TAILLE FIXE (Taille fixe / -Fixed). Ajoute le bon disque (avec un autre nom).'); },
  objectives: [openHv, addObj((v) => `Ajoute à SRV-SQL01 un disque FIXE de ${v.size} Go.`, (e, v) => e.name === 'SRV-SQL01' && e.kind === 'fixed' && e.size === v.size, (v) => `SRV-SQL01 › Paramètres… › Disque dur › D:\\Hyper-V\\SRV-SQL01-Logs.vhdx, ${v.size}, Taille fixe › OK.`, (v) => `New-VHD -Path D:\\Hyper-V\\SRV-SQL01-Logs.vhdx -SizeBytes ${v.size}GB -Fixed puis Add-VMHardDiskDrive -VMName SRV-SQL01 -Path D:\\Hyper-V\\SRV-SQL01-Logs.vhdx`)],
  lesson: () => ['Fixe = place réservée.', 'New-VHD -Fixed.'],
  flemme: () => 'Base de données : disque fixe.',
});

// ========== 5. La vieille VM génération 1 ==========
const gen1 = vmission({
  id: 'virt-z4-gen1', zone: 4, n: 5, minutes: 12,
  title: 'La vieille VM refuse',
  words: ['vhdx', 'generation'],
  variant: () => ({ size: pick([60, 80]) }),
  ticket: (v) => tk(v, CAT, 'Agrandir SRV-OLD01', `Le vieux logiciel de gestion sur SRV-OLD01 (génération 1) manque de place. Agrandis son disque (D:\\Hyper-V\\SRV-OLD01.vhdx) à ${v.size} Go. Le service est prévenu : tu peux l’arrêter quelques minutes, mais redémarre-la après.`, 'Agrandir le disque d’une VM génération 1.', 'SRV-OLD01 a plus de place et tourne.'),
  intro: () => '🧭 Sur une VM GÉNÉRATION 1, le disque système est en IDE : impossible de l’agrandir pendant qu’elle tourne. Il faut : ARRÊTER la VM proprement, agrandir le disque, puis la REDÉMARRER. (En génération 2, pas besoin d’arrêter.)',
  schema: () => flow([['⏹', 'Arrêter', ''], ['↔️', 'Agrandir', ''], ['▶️', 'Redémarrer', '']], -1),
  kid: () => 'On ne peut pas tout modifier pendant qu’une VM tourne. Sur une génération 1, le disque système est branché en IDE, une ancienne connexion qui ne permet pas de l’agrandir à chaud. On prévient les gens, on arrête la VM, on agrandit et on redémarre.',
  compare: () => [
    ['🕰️', 'La VM génération 1', 'Disque IDE : il faut arrêter la VM.'],
  ],
  paths: (v) => [{ goal: 'Agrandir (génération 1)', clic: ['SRV-OLD01', 'Arrêter…', 'Modifier le disque…', `${v.size}`, 'Démarrer'], raccourci: ['Stop-VM -Name SRV-OLD01', `Resize-VHD -Path D:\\Hyper-V\\SRV-OLD01.vhdx -SizeBytes ${v.size}GB`, 'Start-VM -Name SRV-OLD01'] }],
  notes: () => ['Lis toujours le message d’erreur : il dit souvent exactement quoi faire.'],
  sim(v, S) { return sim(v, S, fleet([mkVM({ name: 'SRV-OLD01', gen: 1, state: 'running', os: 'Windows Server 2012 R2', ram: 2048, ip: '192.168.10.60', disks: [{ path: 'D:\\Hyper-V\\SRV-OLD01.vhdx', size: 40, used: 37, kind: 'dyn', os: true }] })])); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-resize' && !e.ok) S.coach('Refusé : génération 1 = disque IDE. Arrête d’abord SRV-OLD01 proprement.'); },
  objectives: [openHv, resObj((v) => `Agrandis le disque de SRV-OLD01 à ${v.size} Go.`, (e, v) => /srv-old01\.vhdx$/i.test(e.path) && e.size === v.size, (v) => `Arrêter… puis Modifier le disque… › D:\\Hyper-V\\SRV-OLD01.vhdx › ${v.size}.`, (v) => `Stop-VM -Name SRV-OLD01 puis Resize-VHD -Path D:\\Hyper-V\\SRV-OLD01.vhdx -SizeBytes ${v.size}GB`),
    act('Redémarre SRV-OLD01.', 'SRV-OLD01 › Démarrer.', 'Start-VM -Name SRV-OLD01', (e, v, st) => e.type === 'hv-start' && e.name === 'SRV-OLD01' && e.ok && st.H.find('SRV-OLD01').disks[0].size === v.size)],
  lesson: () => ['Génération 1 : arrêter d’abord.', 'Agrandir, redémarrer.'],
  flemme: () => 'Génération 1 : arrêter, agrandir, redémarrer.',
});

// ========== 6. Boss : le serveur de fichiers déborde ==========
const boss = vmission({
  id: 'virt-z4-boss', zone: 4, n: 6, minutes: 15, boss: true,
  title: 'Le serveur de fichiers déborde',
  words: ['vhdx'],
  variant: () => ({ size: pick([700, 800]), arch: pick([200, 300, 400]) }),
  ticket: (v) => tk(v, CAT, 'Plus de place sur SRV-FIC01', `Le serveur de fichiers déborde. 1) Agrandis le disque des données (${DATA}) à ${v.size} Go. 2) Ajoute-lui un disque d’archives dynamique de ${v.arch} Go : D:\\Hyper-V\\SRV-FIC01-Archives.vhdx. 3) Vérifie qu’il reste assez de place sur le D: de l’hôte et note-la.`, 'Agrandir, ajouter, vérifier la place.', 'SRV-FIC01 a de la place pour des années.'),
  intro: () => '👑 Gérer la place d’un serveur : AGRANDIR le disque existant, AJOUTER un disque, et surtout VÉRIFIER l’espace libre sur l’hôte (Get-Volume, ou l’Explorateur) : des disques dynamiques peuvent promettre plus que ce que l’hôte possède !',
  schema: (v, st) => flow([['↔️', 'Agrandir', st.r ? '✓' : ''], ['➕', 'Ajouter', st.a ? '✓' : ''], ['🗄️', 'Place sur D:', st.f ? '✓' : '']], [st.r, st.a, st.f].filter(Boolean).length - 1),
  kid: () => 'Le serveur de fichiers n’a plus de place. On agrandit un disque, on en ajoute un autre, mais on vérifie d’abord la place libre sur l’hôte. Donner plus que ce que l’hôte possède peut mettre toutes ses VM en pause.',
  compare: () => [
    ['💽', 'Le D: de l’hôte', 'Le disque réel où sont rangés tous les .vhdx.'],
  ],
  paths: (v) => [{ goal: 'Plus de place', clic: ['Modifier le disque…', 'SRV-FIC01 › Paramètres… › Disque dur', 'la place libre : ligne du haut / Explorateur'], raccourci: [`Resize-VHD -Path ${DATA} -SizeBytes ${v.size}GB`, `New-VHD … ${v.arch}GB -Dynamic`, 'Add-VMHardDiskDrive …', 'Get-Volume'] }],
  notes: () => ['Règle de prudence : la somme des tailles maximales des disques dynamiques ne doit pas dépasser la place de l’hôte.'],
  sim(v, S) { const H = fleet(); S.st.H = H; return sim(v, S, H, [{ id: 'free', kind: 'ask', title: '🗄️ La place', questions: [{ q: 'Espace libre sur le D: de l’hôte (en Go) :', a: [String(H.vols['D:'].free), `${H.vols['D:'].free} go`, `${H.vols['D:'].free} gb`], ph: 'Go', why: `${H.vols['D:'].free} Go (les disques dynamiques ne prennent pas tout de suite leur taille).` }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); resCoach(e, v, st, S); if (e.type === 'hv-resize' && e.ok) st.r = true; if (e.type === 'hv-disk-add') st.a = true; if (e.type === 'ex-done') st.f = true; },
  objectives: [openHv, resObj((v) => `Agrandis le disque des données à ${v.size} Go.`, (e, v) => e.path.toLowerCase() === DATA.toLowerCase() && e.size === v.size, (v) => `Modifier le disque… › ${DATA} › ${v.size}.`, (v) => `Resize-VHD -Path ${DATA} -SizeBytes ${v.size}GB`),
    addObj((v) => `Ajoute le disque d’archives de ${v.arch} Go (dynamique).`, (e, v) => e.name === 'SRV-FIC01' && e.size === v.arch && e.kind === 'dyn' && /archives\.vhdx$/i.test(e.path), (v) => `SRV-FIC01 › Paramètres… › Disque dur › D:\\Hyper-V\\SRV-FIC01-Archives.vhdx, ${v.arch}, dynamique.`, (v) => `New-VHD -Path D:\\Hyper-V\\SRV-FIC01-Archives.vhdx -SizeBytes ${v.arch}GB -Dynamic puis Add-VMHardDiskDrive -VMName SRV-FIC01 -Path D:\\Hyper-V\\SRV-FIC01-Archives.vhdx`),
    exObj('free', 'Note l’espace libre sur D:.', 'Get-Volume (ou l’Explorateur de fichiers › Ce PC).')],
  lesson: () => ['Agrandir, ajouter.', 'Toujours vérifier la place de l’hôte.'],
  flemme: () => 'Vérifier l’hôte avant d’agrandir.',
});

export const VIRT_Z4 = [types, ajouter, agrandir, fixe, gen1, boss];
