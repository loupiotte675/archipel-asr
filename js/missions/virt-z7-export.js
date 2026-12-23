// Île Virtualisation · Zone 7 · Export, import et réplication : exporter une VM, importer celle d'un éditeur,
// la copie de test (même ID), activer la réplication, le basculement planifié, et le boss « le plan de secours ».
import { h, pick, rint, flow, exObj, wrap, ex, tk, vmission, hvServer, hvHost, baseVMs, openHv, hvCoach, act, mkVM } from './virt-common.js';

const CAT = 'Export, import, réplication';
const sim = (v, S, H, exs) => { S.st.H = H; return wrap(exs ? ex(S, exs) : null, hvServer({ S, H }).el); };
const fleet = (mod) => { const H = hvHost(); H.vms = baseVMs(); if (mod) mod(H); return H; };
const expObj = (vm) => act((v) => `Exporte ${vm(v)} dans E:\\Export.`, (v) => `${vm(v)} › Exporter… › E:\\Export › Exporter.`, (v) => `Export-VM -Name ${vm(v)} -Path E:\\Export`, (e, v) => e.type === 'hv-export' && e.name === vm(v) && /^e:\\export/i.test(e.path), ['Sélectionne la VM › « Exporter… ».', 'Export-VM -Name … -Path E:\\Export']);
const replObj = (vm) => act((v) => `Active la réplication de ${vm(v)} vers SRV-HV02.`, (v) => `${vm(v)} › Activer la réplication… › SRV-HV02 › Terminer.`, (v) => `Enable-VMReplication -VMName ${vm(v)} -ReplicaServerName SRV-HV02`, (e, v) => e.type === 'hv-repl' && e.ok && e.name === vm(v), ['Sélectionne la VM › « Activer la réplication… ».', 'Enable-VMReplication -VMName … -ReplicaServerName SRV-HV02']);
const impHint = ['Actions de l’hôte : « Importer un ordinateur virtuel… ».', 'Import-VM -Path … (ajoute -Copy -GenerateNewId pour une copie avec un nouvel ID).'];

// ========== 1. Exporter ==========
const exporter = vmission({
  id: 'virt-z7-exporter', zone: 7, n: 1, minutes: 10,
  title: 'Mettre une VM dans un carton',
  words: ['vm'],
  variant: () => ({ vm: pick(['SRV-APP01', 'SRV-TEST01']) }),
  ticket: (v) => tk(v, CAT, `Archiver ${v.vm}`, `On remplace le logiciel de ${v.vm}. Avant, exporte la VM complète dans E:\\Export (le disque d’archives), pour pouvoir la remettre en route un jour si besoin.`, 'Exporter la VM.', `${v.vm} est archivée dans E:\\Export.`),
  intro: () => '🧭 EXPORTER une VM, c’est copier TOUT ce qui la compose (configuration, disques .vhdx, points de contrôle) dans un dossier. Ce dossier peut être rangé, déplacé, puis IMPORTÉ sur n’importe quel serveur Hyper-V. On peut exporter une VM allumée.',
  schema: () => flow([['📦', 'La VM', ''], ['📤', 'Exporter', ''], ['🗂️', 'E:\\Export\\…', 'un dossier complet']], -1),
  kid: () => 'Exporter une VM crée une copie complète dans un dossier : disques, réglages, points de contrôle. On pourra la remettre en route sur un autre hôte. On vérifie la place libre avant. Un export est une copie à un instant, pas une sauvegarde régulière.',
  compare: () => [
    ['📦', 'L’export', 'Clic droit › Exporter, vers un autre disque.'],
  ],
  paths: (v) => [{ goal: 'Exporter', clic: ['Gestionnaire Hyper-V', v.vm, 'Exporter…', 'E:\\Export'], raccourci: ['PowerShell', `Export-VM -Name ${v.vm} -Path E:\\Export`] }],
  notes: () => ['Un export n’est pas une vraie stratégie de sauvegarde (pas automatique, pas d’historique) : on verra les sauvegardes sur leur île.'],
  sim(v, S) { return sim(v, S, fleet()); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, expObj((v) => v.vm)],
  lesson: () => ['Exporter = tout copier dans un dossier.', 'On peut le réimporter partout.'],
  flemme: () => 'Clic droit › Exporter › disque d’archives.',
});

// ========== 2. Importer la VM de l'éditeur ==========
const importer = vmission({
  id: 'virt-z7-importer', zone: 7, n: 2, minutes: 12,
  title: 'La VM livrée par l’éditeur',
  words: ['vm', 'commutateur'],
  variant: () => ({ vm: pick(['SRV-GTA01', 'SRV-PLAN01', 'SRV-BADGE01']) }),
  ticket: (v) => tk(v, CAT, `Installer ${v.vm}`, `L’éditeur du logiciel de badges nous a livré sa VM toute prête, copiée dans E:\\Import\\${v.vm}. Importe-la en COPIE (nouvel ID, ses fichiers rangés chez nous), branche-la sur notre commutateur LAN (chez l’éditeur, il s’appelait autrement) et démarre-la.`, 'Importer en copie, brancher, démarrer.', `${v.vm} tourne chez nous.`),
  intro: () => '🧭 IMPORTER, c’est l’inverse d’exporter. Trois choix : INSCRIRE sur place (utilise les fichiers là où ils sont), RESTAURER (les copie, garde le même ID), COPIER (les copie avec un NOUVEL ID : le plus sûr pour une VM venue d’ailleurs). Après l’import, on vérifie la carte réseau : le commutateur d’origine n’existe pas chez nous.',
  schema: () => flow([['📥', 'Importer', 'en copie'], ['🔌', 'Carte réseau', '→ LAN'], ['▶️', 'Démarrer', '']], -1),
  kid: () => 'Importer remet en route une VM exportée ailleurs. Le commutateur réseau n’a pas toujours le même nom ici : l’assistant demande lequel utiliser, ou la carte reste « Non connecté ». On vérifie le réseau avant de démarrer.',
  compare: () => [
    ['📥', 'L’import', 'Gestionnaire Hyper-V › Importer un ordinateur virtuel.'],
    ['🔀', 'Le commutateur', 'Choisir celui de cet hôte.'],
  ],
  paths: (v) => [{ goal: 'Importer', clic: ['Gestionnaire Hyper-V', 'Importer un ordinateur virtuel…', `E:\\Import\\${v.vm}`, 'Copier', `${v.vm} › Paramètres… › Carte réseau › LAN`, 'Démarrer'], raccourci: [`Import-VM -Path E:\\Import\\${v.vm} -Copy -GenerateNewId`, `Connect-VMNetworkAdapter -VMName ${v.vm} -SwitchName LAN`, `Start-VM -Name ${v.vm}`] }],
  notes: () => ['Avec « Inscrire sur place », la VM tournerait directement depuis E:\\Import : pas idéal si ce disque sert de transit.'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.imports = [{ name: v.vm, path: `E:\\Import\\${v.vm}`, id: 'ed17a0b2', ram: 4096, os: 'Windows Server 2022', ip: '192.168.10.71', nic: { sw: 'vSwitch-Editeur', vlan: 0, mac: '00-15-5D-7E-00-11' }, disks: [{ path: `D:\\Hyper-V\\${v.vm}.vhdx`, size: 60, used: 22, kind: 'dyn', os: true }] }]; })); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-import' && e.ok && e.mode !== 'copy') S.coach('Importée… mais pas en COPIE comme demandé. Le ticket voulait un nouvel ID et les fichiers rangés chez nous.'); if (e.type === 'hv-import' && e.ok) S.coach(`Importée ✓ Regarde sa carte réseau : « vSwitch-Editeur » n’existe pas chez nous.`); },
  objectives: [openHv, act((v) => `Importe ${v.vm} en copie (nouvel ID).`, (v) => `Importer un ordinateur virtuel… › E:\\Import\\${v.vm} › Copier l’ordinateur virtuel › Terminer.`, (v) => `Import-VM -Path E:\\Import\\${v.vm} -Copy -GenerateNewId`, (e, v) => e.type === 'hv-import' && e.ok && e.mode === 'copy', impHint),
    act((v) => `Branche ${v.vm} sur LAN.`, (v) => `${v.vm} › Paramètres… › Carte réseau › LAN.`, (v) => `Connect-VMNetworkAdapter -VMName ${v.vm} -SwitchName LAN`, (e, v) => e.type === 'hv-nic' && e.name === v.vm && e.sw === 'LAN'),
    act((v) => `Démarre ${v.vm}.`, 'Démarrer.', (v) => `Start-VM -Name ${v.vm}`, (e, v, st) => e.type === 'hv-start' && e.name === v.vm && e.ok && st.H.find(v.vm).nic.sw === 'LAN')],
  lesson: () => ['Import en copie = nouvel ID.', 'Vérifier le commutateur après.'],
  flemme: () => 'Importer, choisir le commutateur, démarrer.',
});

// ========== 3. La copie de test ==========
const copie = vmission({
  id: 'virt-z7-copie', zone: 7, n: 3, minutes: 12,
  title: 'Deux fois la même VM',
  words: ['vm'],
  ticket: (v) => tk(v, CAT, 'Une copie de test de SRV-APP01', 'On veut tester la nouvelle version du logiciel sur une COPIE de SRV-APP01, sans toucher la vraie. Un export d’hier est dans E:\\Export\\SRV-APP01. Importe-le, puis renomme la copie en SRV-APP01-TEST.', 'Importer en copie, renommer.', 'SRV-APP01-TEST existe à côté de la vraie.'),
  intro: () => '🧭 Chaque VM a un IDENTIFIANT UNIQUE (ID). Si on importe l’export d’une VM qui existe encore sur le même hôte en gardant son ID, Hyper-V refuse : deux VM ne peuvent pas avoir le même ID. Solution : « Copier l’ordinateur virtuel (créer un nouvel ID unique) ». Ensuite on la renomme.',
  schema: () => flow([['🆔', 'Même ID', 'refusé'], ['🆕', 'Nouvel ID', 'copie'], ['🏷️', 'Renommer', '-TEST']], -1),
  kid: () => 'Chaque VM a un identifiant unique. Pour importer une VM à côté de l’originale, on choisit « Copier » : une nouvelle identité est créée. Attention, le Windows à l’intérieur garde le même nom et la même adresse IP : on isole la copie avant de la démarrer.',
  compare: () => [
    ['🔢', 'L’ID de la VM', 'Deux VM avec le même ID ne peuvent pas être sur le même hôte.'],
  ],
  paths: () => [{ goal: 'La copie de test', clic: ['Importer un ordinateur virtuel…', 'E:\\Export\\SRV-APP01', 'Copier (nouvel ID)', 'Renommer…'], raccourci: ['Import-VM -Path E:\\Export\\SRV-APP01 -Copy -GenerateNewId', 'Rename-VM -Name "SRV-APP01 (copie)" -NewName SRV-APP01-TEST'] }],
  notes: () => ['La copie a la même adresse IP fixe que l’originale dans Windows : on la branche sur un réseau de test (ou on change son IP) avant de la démarrer.'],
  sim(v, S) { return sim(v, S, fleet((H) => { const x = H.find('SRV-APP01'); H.imports = [{ name: 'SRV-APP01', path: 'E:\\Export\\SRV-APP01', id: x.id, ram: 6144, ip: x.ip, nic: { sw: 'LAN', vlan: 0, mac: '00-15-5D-0A-1B-90' }, disks: [{ path: 'D:\\Hyper-V\\SRV-APP01-copie.vhdx', size: 60, used: 20, kind: 'dyn', os: true }] }]; }), [{ id: 'q', kind: 'choose', title: '🆔 Pourquoi refusé ?', questions: [{ q: 'Importer l’export de SRV-APP01 en « Inscrire sur place » est refusé parce que :', options: [{ t: 'Une VM avec le même ID existe déjà', ok: true, f: 'Oui : la vraie SRV-APP01.' }, { t: 'L’export est abîmé', f: 'Non : il suffit de créer un nouvel ID.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-import' && !e.ok && e.why === 'id') S.coach('Refusé : même ID que la vraie SRV-APP01. Choisis « Copier l’ordinateur virtuel (créer un nouvel ID unique) » (-Copy -GenerateNewId).'); },
  objectives: [openHv, act('Importe l’export de SRV-APP01 en copie (nouvel ID).', 'Importer un ordinateur virtuel… › E:\\Export\\SRV-APP01 › Copier (nouvel ID) › Terminer.', 'Import-VM -Path E:\\Export\\SRV-APP01 -Copy -GenerateNewId', (e) => e.type === 'hv-import' && e.ok && e.mode === 'copy', impHint),
    act('Renomme la copie en SRV-APP01-TEST.', '« SRV-APP01 (copie) » › Renommer… › SRV-APP01-TEST.', 'Rename-VM -Name "SRV-APP01 (copie)" -NewName SRV-APP01-TEST', (e) => e.type === 'hv-rename' && e.to === 'SRV-APP01-TEST' && e.name !== 'SRV-APP01', ['Sélectionne la copie › « Renommer… ».', 'Rename-VM -Name "…" -NewName …']),
    exObj('q', 'Réponds à la question.', 'Même ID.')],
  lesson: () => ['Un ID unique par VM.', 'Copie = nouvel ID.', 'Puis renommer.'],
  flemme: () => 'Importer › Copier (nouvel ID).',
});

// ========== 4. La réplication ==========
const replication = vmission({
  id: 'virt-z7-replication', zone: 7, n: 4, minutes: 11,
  title: 'Une copie sur l’autre serveur',
  words: ['replication'],
  variant: () => ({ vm: pick(['SRV-FIC01', 'SRV-APP01']) }),
  ticket: (v) => tk(v, CAT, `Protéger ${v.vm}`, `Si SRV-HV01 tombe en panne, ${v.vm} ne doit pas rester arrêtée des jours. On a un 2e hôte, SRV-HV02, déjà prêt à recevoir des réplicas. Active la réplication de ${v.vm} vers lui, puis vérifie son état.`, 'Activer la réplication, vérifier l’état.', `${v.vm} est répliquée sur SRV-HV02.`),
  intro: () => '🧭 La RÉPLICATION HYPER-V envoie une copie de la VM sur un autre hôte (le serveur de RÉPLICA), puis les changements toutes les 5 minutes. Si le premier hôte meurt, on démarre la copie sur l’autre en quelques minutes. Le serveur de réplica doit avoir été autorisé (Paramètres Hyper-V › Configuration du réplica).',
  schema: () => flow([['🖥️', 'SRV-HV01', 'principal'], ['🔁', 'Toutes les 5 min', ''], ['🖥️', 'SRV-HV02', 'réplica']], -1),
  kid: () => 'La réplication envoie en continu les changements d’une VM vers un second hôte. Si le premier tombe, on démarre la copie, avec quelques minutes de travail perdu au plus. Elle copie aussi les erreurs et les virus : elle ne remplace pas la sauvegarde.',
  compare: () => [
    ['🔁', 'Le réplica', 'Une copie éteinte, prête à démarrer sur l’autre hôte.'],
  ],
  paths: (v) => [{ goal: 'Répliquer', clic: ['Gestionnaire Hyper-V', v.vm, 'Activer la réplication…', 'SRV-HV02', 'le détail (Réplication)'], raccourci: ['PowerShell', `Enable-VMReplication -VMName ${v.vm} -ReplicaServerName SRV-HV02`, 'Get-VMReplication'] }],
  notes: () => ['En vrai, après Enable-VMReplication on lance la copie initiale (Start-VMInitialReplication) ; ici elle part tout de suite.'],
  sim(v, S) { return sim(v, S, fleet(), [{ id: 'q', kind: 'ask', title: '🔁 L’état', questions: [{ q: `Santé (Health) de la réplication de ${v.vm} :`, a: ['Normal', 'normal'], ph: 'mot', why: 'Normal.' }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, replObj((v) => v.vm), exObj('q', 'Lis la santé de la réplication.', 'Le détail de la VM (Réplication), ou Get-VMReplication.')],
  lesson: () => ['Réplica = copie sur un 2e hôte.', 'Mise à jour toutes les 5 minutes.'],
  flemme: () => 'Réplica = reprise rapide, pas une sauvegarde.',
});

// ========== 5. Le basculement planifié ==========
const bascule = vmission({
  id: 'virt-z7-basculement', zone: 7, n: 5, minutes: 12,
  title: 'Déménager pendant la maintenance',
  words: ['replication'],
  ticket: (v) => tk(v, CAT, 'Maintenance de SRV-HV01', 'Samedi, le technicien change une barrette de mémoire dans SRV-HV01. SRV-APP01 est déjà répliquée sur SRV-HV02. Fais un basculement PLANIFIÉ pour qu’elle tourne sur SRV-HV02 pendant l’intervention, sans perdre de données.', 'Arrêter la VM, basculer.', 'SRV-APP01 tourne sur SRV-HV02.'),
  intro: () => '🧭 Le BASCULEMENT PLANIFIÉ (pour une maintenance) : on ARRÊTE proprement la VM sur le serveur principal, Hyper-V envoie les derniers changements, puis la copie démarre sur le serveur de réplica. Zéro donnée perdue. (Le basculement NON planifié, c’est quand le principal est déjà mort : on perd les dernières minutes.)',
  schema: () => flow([['⏹', 'Arrêter', 'sur HV01'], ['🔁', 'Derniers changements', ''], ['▶️', 'Démarre', 'sur HV02']], -1),
  kid: () => 'Un basculement planifié déplace une VM vers son réplica avant une maintenance. On arrête la VM, les derniers changements sont envoyés, puis la copie démarre sur l’autre hôte. Rien n’est perdu. En cas de panne brutale, le basculement est différent et peut perdre quelques minutes.',
  compare: () => [
    ['➡️', 'Le basculement planifié', 'Arrêt propre, envoi des derniers changements, démarrage ailleurs.'],
  ],
  paths: () => [{ goal: 'Basculer', clic: ['SRV-APP01', 'Arrêter…', 'Réplication › Basculement planifié…'], raccourci: ['Stop-VM -Name SRV-APP01', 'Start-VMFailover -VMName SRV-APP01 -Prepare'] }],
  notes: () => ['Après la maintenance, on fait la même chose dans l’autre sens (réplication inverse).'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.find('SRV-APP01').repl = { to: 'SRV-HV02', state: 'Réplication activée', health: 'Normal', last: 'il y a 2 minutes' }; })); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'cmd' && /start-vmfailover/i.test(e.line) && st.H.find('SRV-APP01').state !== 'off') S.coach('Il faut d’abord arrêter SRV-APP01 proprement : c’est ce qui garantit zéro perte.'); },
  objectives: [openHv, act('Arrête SRV-APP01 proprement.', 'SRV-APP01 › Arrêter….', 'Stop-VM -Name SRV-APP01', (e) => e.type === 'hv-stop' && e.name === 'SRV-APP01' && e.kind === 'shutdown'),
    act('Fais le basculement planifié vers SRV-HV02.', 'SRV-APP01 › Réplication › Basculement planifié….', 'Start-VMFailover -VMName SRV-APP01 -Prepare', (e) => e.type === 'hv-failover' && e.name === 'SRV-APP01', ['Le bouton « Réplication › Basculement planifié… » (VM arrêtée).', 'Start-VMFailover -VMName SRV-APP01 -Prepare'])],
  lesson: () => ['Planifié = arrêter puis basculer.', 'Zéro perte.'],
  flemme: () => 'Arrêter, basculer, vérifier.',
});

// ========== 6. Boss : le plan de secours ==========
const boss = vmission({
  id: 'virt-z7-boss', zone: 7, n: 6, minutes: 15, boss: true,
  title: 'Le plan de secours',
  words: ['replication', 'vm'],
  ticket: (v) => tk(v, CAT, 'Plan de secours de SRV-HV01', 'Le directeur veut un plan de secours. 1) SRV-FIC01 et SRV-APP01 répliquées sur SRV-HV02. 2) Un export de SRV-TEST01 dans E:\\Export (on la supprime de l’hôte la semaine prochaine). 3) Donne le nombre de VM répliquées à la fin.', 'Deux réplications, un export, un bilan.', 'Le plan de secours est en place.'),
  intro: () => '👑 Un plan de secours mélange les outils : la RÉPLICATION pour les serveurs importants (redémarrage rapide sur l’autre hôte), l’EXPORT pour archiver une VM qu’on retire. Et à la fin, on VÉRIFIE (Get-VMReplication, ou le détail de chaque VM).',
  schema: (v, st) => flow([['🔁', 'SRV-FIC01', st.f ? '✓' : ''], ['🔁', 'SRV-APP01', st.a ? '✓' : ''], ['📤', 'Export TEST01', st.e ? '✓' : '']], [st.f, st.a, st.e].filter(Boolean).length - 1),
  kid: () => 'Toutes les VM n’ont pas besoin de la même protection. Une VM importante est répliquée sur un second hôte. Une ancienne VM qui ne sert plus est exportée puis retirée. On choisit selon la question : combien de temps peut-on s’en passer ?',
  compare: () => [
    ['🔁', 'La réplication', 'Pour repartir en quelques minutes.'],
    ['📦', 'L’export', 'Pour garder une archive.'],
  ],
  paths: () => [{ goal: 'Le plan de secours', clic: ['Activer la réplication… (×2)', 'Exporter…', 'le détail de chaque VM'], raccourci: ['Enable-VMReplication … (×2)', 'Export-VM -Name SRV-TEST01 -Path E:\\Export', 'Get-VMReplication'] }],
  notes: () => ['Un plan de secours qu’on n’a jamais testé ne vaut pas grand-chose : on fait un basculement de test de temps en temps.'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.find('SRV-DC01').repl = { to: 'SRV-HV02', state: 'Réplication activée', health: 'Normal', last: 'il y a 3 minutes' }; }), [{ id: 'q', kind: 'ask', title: '📋 Le bilan', questions: [{ q: 'Combien de VM sont répliquées sur SRV-HV02 à la fin ?', a: ['3'], ph: 'nombre', why: '3 : SRV-DC01 (déjà), SRV-FIC01 et SRV-APP01.' }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-repl' && e.ok) { if (e.name === 'SRV-FIC01') st.f = true; if (e.name === 'SRV-APP01') st.a = true; } if (e.type === 'hv-export' && e.name === 'SRV-TEST01') st.e = true; },
  objectives: [openHv, replObj(() => 'SRV-FIC01'), replObj(() => 'SRV-APP01'), expObj(() => 'SRV-TEST01'), exObj('q', 'Fais le bilan.', 'Get-VMReplication, ou le détail de chaque VM (une était déjà répliquée).')],
  lesson: () => ['Réplication pour les importants.', 'Export pour archiver.', 'Vérifier à la fin.'],
  flemme: () => 'Important : répliquer. Ancien : exporter.',
});

export const VIRT_Z7 = [exporter, importer, copie, replication, bascule, boss];
