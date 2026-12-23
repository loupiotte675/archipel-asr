// Île Virtualisation · Zone 1 · Installer Hyper-V : les prérequis, le rôle, découvrir le Gestionnaire, démarrer
// et arrêter proprement, le dossier des disques, et le boss « le nouvel hôte ».
import { h, pick, flow, exObj, wrap, ex, tk, vmission, hvServer, hvHost, baseVMs, openHv, hvCoach, act, PATH_HV, PATH_ROLE, mkVM, fmtMB } from './virt-common.js';

const CAT = 'Installer Hyper-V';
const sim = (v, S, H, exs) => { S.st.H = H; return wrap(exs ? ex(S, exs) : null, hvServer({ S, H }).el); };
const fleet = () => { const H = hvHost(); H.vms = baseVMs(); return H; };
const bare = () => hvHost({ role: false, vms: [], switches: [], vhdPath: 'C:\\ProgramData\\Microsoft\\Windows\\Virtual Hard Disks' });
const roleObj = {
  text: (v) => (v.route === 'clic' ? 'Installe le rôle Hyper-V (Gestionnaire de serveur › Gérer › Ajouter des rôles et des fonctionnalités), avec les outils de gestion.' : 'Installe le rôle en PowerShell : Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart'),
  solution: (v) => (v.route === 'clic' ? 'Gérer › Ajouter des rôles et des fonctionnalités › Suivant (×3) › cocher Hyper-V › Suivant › cocher « Inclure les outils de gestion » › Installer.' : 'Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart'),
  hints: [(v) => (v.route === 'clic' ? 'Le menu « Gérer », en haut à droite du Gestionnaire de serveur.' : '⊞ Windows + R › powershell, puis Install-WindowsFeature.'), 'Sans les outils de gestion, pas de Gestionnaire Hyper-V ni de commandes PowerShell.'],
  done: (e, v) => e.type === 'role-add' && e.role === 'hyperv' && e.tools && (v.route === 'clic' ? e.via === 'wizard' : e.via === 'ps'),
};
const roleCoach = (e, v, st, S) => {
  if (e.type === 'smgr-manage' && v.route === 'raccourci') { S.coach('L’assistant marche aussi, mais aujourd’hui on s’entraîne avec PowerShell : ⊞ Windows + R › powershell.'); return true; }
  if (e.type === 'smgr-tools' && v.route === 'clic') { S.coach('Les rôles ne s’ajoutent pas dans « Outils » mais dans le menu « Gérer ».'); return true; }
  if (e.type === 'role-wiz' && e.step === 3) { S.coach('Coche « Hyper-V ».'); return true; }
  if (e.type === 'role-add' && e.role === 'hyperv' && !e.tools) { S.coach('Installé, mais SANS les outils de gestion : pas de Gestionnaire Hyper-V ! Recommence en cochant « Inclure les outils de gestion » (ou -IncludeManagementTools).'); return true; }
  return false;
};
const pathObj = {
  text: (v) => (v.route === 'clic' ? 'Change le dossier par défaut des disques virtuels en D:\\Hyper-V (Paramètres Hyper-V…).' : 'Change le dossier par défaut : Set-VMHost -VirtualHardDiskPath D:\\Hyper-V'),
  solution: (v) => (v.route === 'clic' ? 'Gestionnaire Hyper-V › Paramètres Hyper-V… › Disques durs virtuels : D:\\Hyper-V › OK.' : 'Set-VMHost -VirtualHardDiskPath D:\\Hyper-V'),
  hints: [(v) => (v.route === 'clic' ? 'Dans les actions de l’hôte : « Paramètres Hyper-V… ».' : 'Set-VMHost -VirtualHardDiskPath …')],
  done: (e, v) => e.type === 'hv-hostset' && e.what === 'vhdpath' && /^d:\\hyper-v\\?$/i.test(e.value) && (v.route === 'clic' ? e.via === 'gui' : e.via === 'ps'),
};

// ========== 1. Les prérequis ==========
const prerequis = vmission({
  id: 'virt-z1-prerequis', zone: 1, n: 1, minutes: 10,
  title: 'Est-ce que ce serveur peut ?',
  words: ['hyperviseur', 'hote'],
  ticket: (v) => tk(v, CAT, 'Nouveau serveur SRV-HV01', 'On a reçu le nouveau serveur SRV-HV01, Windows Server est installé. Avant d’y mettre Hyper-V, vérifie les prérequis et regarde si le rôle est déjà là.', 'Connaître les prérequis, vérifier le rôle.', 'On sait ce qu’il faut pour Hyper-V.'),
  intro: () => '🧭 Pour Hyper-V, le serveur doit avoir : un processeur 64 bits avec la VIRTUALISATION activée dans le BIOS/UEFI (Intel VT-x ou AMD-V), assez de MÉMOIRE (pour lui + toutes les VM) et de DISQUE. Ensuite on installe le RÔLE Hyper-V. On vérifie d’abord s’il est déjà installé.',
  schema: () => flow([['🔧', 'BIOS', 'virtualisation activée'], ['🧠', 'Mémoire et disque', 'assez pour tout'], ['📦', 'Le rôle', 'Hyper-V']], -1),
  kid: () => 'Pour utiliser Hyper-V, il faut un processeur compatible, assez de mémoire et une édition Professionnel, Entreprise ou Serveur de Windows. La virtualisation doit aussi être activée dans le BIOS, les réglages de démarrage du PC. C’est souvent elle qui manque.',
  compare: () => [
    ['⚙️', 'La virtualisation dans le BIOS', 'Intel VT-x ou AMD-V. Visible dans le Gestionnaire des tâches › Processeur.'],
    ['🧠', 'La mémoire', '4 Go au minimum, beaucoup plus pour de vraies VM.'],
  ],
  paths: () => [{ goal: 'Voir si le rôle est installé', clic: ['Gestionnaire de serveur', 'Gérer', 'Ajouter des rôles et des fonctionnalités', 'Rôles de serveurs'], raccourci: ['⊞ Windows + R', 'powershell', 'Get-WindowsFeature Hyper-V'] }],
  notes: () => ['Si la virtualisation est désactivée dans le BIOS, l’installation du rôle refuse de se faire.'],
  sim(v, S) { return sim(v, S, bare(), [
    { id: 'pre', kind: 'sort', title: '✅ Prérequis ou pas ?', cats: [{ id: 'y', label: '✅ Nécessaire' }, { id: 'n', label: '➖ Pas nécessaire' }], items: [{ t: 'La virtualisation activée dans le BIOS (VT-x / AMD-V)', cat: 'y', why: 'Sinon Hyper-V ne peut pas s’installer.' }, { t: 'Un processeur 64 bits', cat: 'y', why: 'Obligatoire.' }, { t: 'Assez de mémoire pour l’hôte et les VM', cat: 'y', why: 'Chaque VM prend sa part.' }, { t: 'Une carte graphique de jeu', cat: 'n', why: 'Inutile pour des serveurs.' }, { t: 'Un écran tactile', cat: 'n', why: 'Inutile.' }] },
    { id: 'etat', kind: 'ask', title: '🔎 Le rôle', questions: [{ q: 'Le rôle Hyper-V est-il déjà installé ? (oui / non)', a: ['non'], ph: 'oui ou non', why: 'Non : « Available » / pas coché.' }] }]); },
  react(e, v, st, S) { roleCoach(e, v, st, S); },
  objectives: [exObj('pre', 'Trie les prérequis.', 'BIOS, 64 bits, mémoire.'), { text: (v) => (v.route === 'clic' ? 'Regarde la liste des rôles (Gérer › Ajouter des rôles et des fonctionnalités › Rôles de serveurs).' : 'Regarde l’état du rôle : Get-WindowsFeature Hyper-V'), solution: (v) => (v.route === 'clic' ? 'Gérer › Ajouter des rôles… › Suivant jusqu’à « Rôles de serveurs ».' : 'Get-WindowsFeature Hyper-V'), hints: [(v) => (v.route === 'clic' ? 'Le menu « Gérer » en haut à droite.' : '⊞ Windows + R › powershell.')], done: (e, v) => (v.route === 'clic' ? e.type === 'role-wiz' && e.step === 3 : e.type === 'cmd' && /get-windowsfeature/i.test(e.line)) }, exObj('etat', 'Réponds : installé ?', 'Non.')],
  lesson: () => ['BIOS : virtualisation activée.', '64 bits, mémoire, disque.', 'Puis le rôle.'],
  flemme: () => 'Processeur, mémoire, édition, BIOS.',
});

// ========== 2. Installer le rôle ==========
const role = vmission({
  id: 'virt-z1-role', zone: 1, n: 2, minutes: 10,
  title: 'Installer Hyper-V',
  words: ['hyperviseur'],
  ticket: (v) => tk(v, CAT, 'Installer Hyper-V sur SRV-HV01', 'Les prérequis sont bons. Installe le rôle Hyper-V sur SRV-HV01, avec ses outils de gestion (sinon on ne pourra pas le gérer).', 'Installer le rôle avec les outils.', 'Hyper-V est installé.'),
  intro: () => '🧭 Sur Windows Server, on ajoute des RÔLES (Hyper-V, DHCP, DNS…) avec l’assistant du Gestionnaire de serveur (menu « Gérer ») ou en PowerShell avec Install-WindowsFeature. Les OUTILS DE GESTION, c’est le Gestionnaire Hyper-V et les commandes PowerShell : il les faut ! Un redémarrage est nécessaire.',
  schema: () => flow([['🧙', 'Assistant / PowerShell', ''], ['☑️', 'Hyper-V + outils', ''], ['🔄', 'Redémarrage', '']], -1),
  kid: () => 'Sur Windows Server, Hyper-V est un rôle à ajouter. Il faut aussi installer ses outils de gestion : sans eux, le rôle marche mais la console n’est pas là. Un redémarrage est nécessaire. On prévient donc avant de le faire sur un serveur utilisé.',
  compare: () => [
    ['📦', 'Le rôle', 'Ce qui fait tourner les VM.'],
    ['🧰', 'Les outils de gestion', 'Le Gestionnaire Hyper-V et les commandes PowerShell.'],
  ],
  paths: () => [PATH_ROLE],
  notes: () => ['-Restart redémarre tout seul à la fin. Sinon, on redémarre quand on peut (le soir, pour un serveur déjà en service).'],
  sim(v, S) { return sim(v, S, bare()); },
  react(e, v, st, S) { roleCoach(e, v, st, S); if (e.type === 'role-add' && e.role !== 'hyperv') S.coach('Ce n’est pas le bon rôle : on veut Hyper-V.'); },
  objectives: [roleObj],
  lesson: () => ['Rôle = Gérer › Ajouter des rôles.', 'Ou Install-WindowsFeature.', 'Toujours les outils de gestion.'],
  flemme: () => 'Rôle + outils + redémarrage.',
});

// ========== 3. Découvrir le Gestionnaire ==========
const decouvrir = vmission({
  id: 'virt-z1-decouvrir', zone: 1, n: 3, minutes: 10,
  title: 'Lire la fiche d’une VM',
  words: ['vm', 'memdyn'],
  variant: () => ({ vm: pick(['SRV-DC01', 'SRV-FIC01', 'SRV-APP01']) }),
  ticket: (v) => tk(v, CAT, `Combien de mémoire pour ${v.vm} ?`, `L’éditeur du logiciel demande combien de mémoire de démarrage a la VM ${v.vm}, et combien de processeurs virtuels.`, 'Lire la mémoire et les processeurs de la VM.', 'L’éditeur a ses réponses.'),
  intro: () => '🧭 Dans le Gestionnaire Hyper-V, clique sur une VM : en dessous, son DÉTAIL (génération, mémoire, processeurs, carte réseau, disques). En PowerShell : Get-VMMemory -VMName <nom> pour la mémoire, Get-VM pour l’état.',
  schema: () => flow([['📋', 'La liste', ''], ['👆', 'Une VM', ''], ['🔎', 'Son détail', '']], -1),
  kid: () => 'Le Gestionnaire Hyper-V liste les VM avec leur état, leur mémoire et leur durée de marche. En cliquant sur une VM, on voit son détail en bas de l’écran. On le lit avant toute action, pour ne pas arrêter la mauvaise machine.',
  compare: () => [
    ['📋', 'Le détail d’une VM', 'Génération, mémoire, réseau, points de contrôle.'],
  ],
  paths: (v) => [PATH_HV, { goal: 'La mémoire', clic: ['Gestionnaire Hyper-V', v.vm, 'le détail'], raccourci: ['PowerShell', `Get-VMMemory -VMName ${v.vm}`, 'Get-VM'] }],
  notes: () => ['Mémoire de démarrage = ce que la VM reçoit en démarrant (et en continu si la mémoire dynamique est désactivée).'],
  sim(v, S) { const H = fleet(); const x = H.find(v.vm); return sim(v, S, H, [{ id: 'mem', kind: 'ask', title: '🔎 La fiche', questions: [{ q: `Mémoire de démarrage de ${v.vm} (en Go) :`, a: [String(x.ram / 1024), `${x.ram / 1024} go`, String(x.ram)], ph: 'en Go', why: fmtMB(x.ram) }, { q: `Nombre de processeurs virtuels de ${v.vm} :`, a: [String(x.cpu)], ph: 'nombre', why: String(x.cpu) }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, { text: (v) => (v.route === 'clic' ? `Sélectionne ${v.vm}.` : `Affiche sa mémoire : Get-VMMemory -VMName ${v.vm}`), solution: (v) => (v.route === 'clic' ? `Clique sur la ligne ${v.vm}.` : `Get-VMMemory -VMName ${v.vm}`), hints: ['Le détail apparaît sous la liste.'], done: (e, v) => (v.route === 'clic' ? e.type === 'hv-vm' && e.name === v.vm : e.type === 'hv-mem' && e.name === v.vm) }, exObj('mem', 'Réponds avec ce que tu lis.', 'Le détail de la VM (ou Get-VMMemory et Get-VM).')],
  lesson: () => ['Une VM sélectionnée = son détail.', 'Get-VMMemory, Get-VM.'],
  flemme: () => 'Cliquer sur la VM, lire le détail.',
});

// ========== 4. Démarrer et arrêter ==========
const demarrer = vmission({
  id: 'virt-z1-demarrer', zone: 1, n: 4, minutes: 11,
  title: 'Allumer, éteindre… proprement',
  words: ['vm'],
  ticket: (v) => tk(v, CAT, 'Test du soir', 'Ce soir on teste une mise à jour : démarre la VM SRV-TEST01. Et arrête PROPREMENT SRV-APP01 (les utilisateurs sont prévenus), sans la débrancher brutalement.', 'Démarrer SRV-TEST01, arrêter proprement SRV-APP01.', 'SRV-TEST01 tourne, SRV-APP01 est arrêtée proprement.'),
  intro: () => '🧭 Trois façons d’arrêter une VM. ARRÊTER : comme « Arrêter » dans Windows, propre. ÉTEINDRE : comme débrancher la prise : à éviter (risque de perte de données). ENREGISTRER : comme la mise en veille : la VM reprend exactement où elle en était.',
  schema: () => flow([['🟢', 'Démarrer', ''], ['⏹', 'Arrêter', 'propre'], ['🔌', 'Éteindre', 'brutal'], ['💤', 'Enregistrer', 'veille']], -1),
  kid: () => 'Une VM s’arrête de trois façons. Arrêter ferme Windows proprement. Éteindre coupe le courant : des données peuvent être abîmées. Enregistrer garde l’état en mémoire et reprend plus tard. On utilise Éteindre seulement si la VM ne répond plus.',
  compare: () => [
    ['⏹', 'Arrêter', 'Arrêt normal du système.'],
    ['⚠️', 'Éteindre', 'Coupure brutale, en dernier recours.'],
    ['⏸', 'Enregistrer', 'La VM reprend exactement où elle était.'],
  ],
  paths: () => [{ goal: 'Démarrer / arrêter', clic: ['Gestionnaire Hyper-V', 'la VM', 'Démarrer / Arrêter…'], raccourci: ['PowerShell', 'Start-VM -Name SRV-TEST01', 'Stop-VM -Name SRV-APP01'] }],
  notes: () => ['Stop-VM sans option = arrêt propre. -TurnOff = débrancher. -Save = enregistrer.'],
  sim(v, S) { return sim(v, S, fleet(), [{ id: 'stop', kind: 'choose', title: '⏹ Lequel ?', questions: [{ q: 'Une VM ne répond plus du tout depuis 10 minutes, même l’arrêt propre ne marche pas :', options: [{ t: 'Éteindre (en dernier recours)', ok: true, f: 'Oui : quand rien d’autre ne marche.' }, { t: 'Enregistrer', f: 'Non : elle resterait bloquée au réveil.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-stop' && e.name === 'SRV-APP01' && e.kind !== 'shutdown') S.coach('Pas comme ça : on voulait un arrêt PROPRE (« Arrêter… », ou Stop-VM sans option).'); },
  objectives: [openHv, act('Démarre SRV-TEST01.', 'SRV-TEST01 › Démarrer.', 'Start-VM -Name SRV-TEST01', (e) => e.type === 'hv-start' && e.name === 'SRV-TEST01' && e.ok), act('Arrête proprement SRV-APP01.', 'SRV-APP01 › Arrêter….', 'Stop-VM -Name SRV-APP01', (e) => e.type === 'hv-stop' && e.name === 'SRV-APP01' && e.kind === 'shutdown'), exObj('stop', 'Réponds à la question.', 'Éteindre en dernier recours.')],
  lesson: () => ['Arrêter = propre.', 'Éteindre = débrancher.', 'Enregistrer = veille.'],
  flemme: () => 'Arrêter, pas Éteindre.',
});

// ========== 5. Le dossier des disques ==========
const chemins = vmission({
  id: 'virt-z1-chemins', zone: 1, n: 5, minutes: 10,
  title: 'Pas sur le petit disque !',
  words: ['vhdx', 'hote'],
  ticket: (v) => tk(v, CAT, 'Où vont les disques des VM ?', 'Hyper-V vient d’être installé. Par défaut, il range les disques des VM sur C: (le petit disque du système). Fais en sorte qu’ils aillent dans D:\\Hyper-V (le gros disque prévu pour ça).', 'Changer le dossier par défaut des disques.', 'Les nouveaux disques iront sur D:.'),
  intro: () => '🧭 Par défaut, Hyper-V range les disques des VM dans C:\\ProgramData\\… : sur le disque du SYSTÈME, souvent petit. Si C: se remplit, le serveur entier plante. On change le dossier par défaut vers un disque de DONNÉES (ici D:\\Hyper-V).',
  schema: () => flow([['💾', 'C:', 'système (petit)'], ['➡️', '', ''], ['🗄️', 'D:\\Hyper-V', 'données (gros)']], -1),
  kid: () => 'Par défaut, Hyper-V range les VM sur le disque C: de l’hôte. Ce disque est souvent petit. S’il se remplit, l’hôte lui-même ne marche plus. On change donc les dossiers par défaut, dans les paramètres Hyper-V, avant de créer la première VM.',
  compare: () => [
    ['⚠️', 'C:', 'Le disque du système : à ne pas remplir.'],
    ['💽', 'D:\\Hyper-V', 'Le grand disque prévu pour les VM.'],
  ],
  paths: () => [{ goal: 'Le dossier par défaut', clic: ['Gestionnaire Hyper-V', 'Paramètres Hyper-V…', 'Disques durs virtuels'], raccourci: ['PowerShell', 'Set-VMHost -VirtualHardDiskPath D:\\Hyper-V'] }],
  notes: () => ['Ça ne déplace pas les disques déjà créés : seulement les nouveaux.'],
  sim(v, S) { const H = hvHost({ vhdPath: 'C:\\ProgramData\\Microsoft\\Windows\\Virtual Hard Disks' }); H.vms = baseVMs(); return sim(v, S, H, [{ id: 'why', kind: 'choose', title: '🧠 Pourquoi ?', questions: [{ q: 'Si les disques des VM remplissent C: :', options: [{ t: 'Le serveur entier (et toutes ses VM) peut planter', ok: true, f: 'Oui : Windows a besoin de place sur C:.' }, { t: 'Rien de grave', f: 'Non : un C: plein bloque tout le système.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, pathObj, exObj('why', 'Réponds : pourquoi ?', 'Un C: plein plante le serveur.')],
  lesson: () => ['Pas les VM sur C:.', 'Dossier par défaut : D:\\Hyper-V.'],
  flemme: () => 'Paramètres Hyper-V › dossiers sur D:.',
});

// ========== 6. Boss : le nouvel hôte ==========
const boss = vmission({
  id: 'virt-z1-boss', zone: 1, n: 6, minutes: 15, boss: true,
  title: 'Le nouvel hôte',
  words: ['hyperviseur', 'hote', 'vhdx'],
  ticket: (v) => tk(v, CAT, 'Préparer SRV-HV01', 'Le serveur SRV-HV01 est tout neuf. 1) Installe Hyper-V avec ses outils. 2) Les disques des VM doivent aller dans D:\\Hyper-V. 3) Note combien de processeurs logiques l’hôte a, pour la fiche.', 'Rôle, dossier des disques, fiche.', 'SRV-HV01 est prêt à recevoir des VM.'),
  intro: () => '👑 Préparer un hôte, dans l’ordre : le RÔLE Hyper-V (avec les outils), puis les RÉGLAGES de l’hôte (le dossier des disques sur le bon disque), puis la FICHE (processeurs, mémoire).',
  schema: (v, st) => flow([['📦', 'Rôle', st.r ? '✓' : ''], ['📁', 'Dossier', st.p ? '✓' : ''], ['📋', 'Fiche', st.f ? '✓' : '']], [st.r, st.p, st.f].filter(Boolean).length - 1),
  kid: () => 'Préparer un nouvel hôte suit un ordre : ajouter le rôle avec ses outils, redémarrer, puis régler les dossiers sur le grand disque. Si on crée des VM avant ce réglage, il faudra les déplacer ensuite.',
  compare: () => [
    ['📦', 'Le rôle', 'Hyper-V et ses outils.'],
    ['📁', 'Le dossier', 'D:\\Hyper-V avant la première VM.'],
  ],
  paths: () => [PATH_ROLE, { goal: 'Le dossier par défaut', clic: ['Gestionnaire Hyper-V', 'Paramètres Hyper-V…'], raccourci: ['Set-VMHost -VirtualHardDiskPath D:\\Hyper-V'] }, { goal: 'La fiche', clic: ['Gestionnaire Hyper-V', 'la ligne du haut'], raccourci: ['Get-VMHost'] }],
  notes: () => ['Après le rôle, le Gestionnaire Hyper-V apparaît dans Outils.'],
  sim(v, S) { const H = bare(); return sim(v, S, H, [{ id: 'cpu', kind: 'ask', title: '📋 La fiche', questions: [{ q: 'Nombre de processeurs logiques de SRV-HV01 :', a: [String(H.cpus)], ph: 'nombre', why: String(H.cpus) }] }]); },
  react(e, v, st, S) { if (roleCoach(e, v, st, S)) return; if (e.type === 'role-add' && e.role === 'hyperv' && e.tools) { st.r = true; S.coach(v.route === 'clic' ? 'Rôle installé ✓ Le Gestionnaire Hyper-V est maintenant dans Outils.' : 'Rôle installé ✓ Les commandes Hyper-V sont prêtes : Set-VMHost, Get-VMHost…'); } if (e.type === 'hv-hostset') st.p = true; if (e.type === 'ex-done') st.f = true; },
  objectives: [roleObj, pathObj, exObj('cpu', 'Remplis la fiche.', 'La ligne du haut du Gestionnaire, ou Get-VMHost.')],
  lesson: () => ['Rôle + outils.', 'Dossier sur D:.', 'La fiche de l’hôte.'],
  flemme: () => 'Rôle, redémarrage, dossiers.',
});

export const VIRT_Z1 = [prerequis, role, decouvrir, demarrer, chemins, boss];
