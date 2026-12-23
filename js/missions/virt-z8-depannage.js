// Île Virtualisation · Zone 8 · Dépannage : mémoire insuffisante, disque introuvable, hôte plein (pause critique),
// Linux et le démarrage sécurisé, la VM sans réseau, et le boss « le lundi matin après la coupure ».
import { h, pick, rint, flow, exObj, wrap, ex, tk, vmission, hvServer, hvHost, baseVMs, openHv, hvCoach, act, mkVM, fmtMB } from './virt-common.js';

const CAT = 'Dépannage';
const sim = (v, S, H, exs) => { S.st.H = H; return wrap(exs ? ex(S, exs) : null, hvServer({ S, H }).el); };
const fleet = (mod) => { const H = hvHost(); H.vms = baseVMs(); if (mod) mod(H); return H; };
const startObj = (vm, extra = () => true) => act((v) => `Démarre ${vm(v)}.`, 'Démarrer (ou Reprendre).', (v) => `Start-VM -Name ${vm(v)}`, (e, v, st) => e.type === 'hv-start' && e.name === vm(v) && e.ok && extra(e, v, st), ['Le bouton Démarrer (ou Reprendre) de la VM.', 'Start-VM -Name …']);
const failCoach = (e, v, st, S) => { if (e.type === 'hv-start' && !e.ok) { S.coach({ ram: '❌ Mémoire insuffisante : lis les chiffres du message (demandé / disponible).', vhd: '❌ Fichier de disque introuvable : le chemin dans les paramètres ne correspond plus au fichier.', space: '❌ Le disque de l’hôte est plein : il faut libérer de la place.' }[e.why] || '❌ Lis le message d’erreur.'); return true; } return false; };

// ========== 1. Mémoire insuffisante ==========
const memoire = vmission({
  id: 'virt-z8-memoire', zone: 8, n: 1, minutes: 12,
  title: 'Mémoire insuffisante',
  words: ['vm', 'hote', 'memdyn'],
  ticket: (v) => tk(v, CAT, 'SRV-PAIE01 ne démarre pas', 'Ce matin, SRV-PAIE01 (la paie, urgent !) refuse de démarrer. Lis l’erreur et fais-la démarrer. Info : SRV-TEST01 tourne pour rien depuis des semaines, l’arrêter ne gêne personne.', 'Comprendre l’erreur, libérer de la mémoire, démarrer.', 'La paie tourne.'),
  intro: () => '🧭 « N’a pas pu démarrer : mémoire insuffisante » : l’hôte n’a pas assez de mémoire LIBRE pour la mémoire de démarrage de la VM. Trois solutions : arrêter une VM inutile, baisser la mémoire de démarrage, ou passer en mémoire dynamique. Toujours LIRE les chiffres de l’erreur.',
  schema: () => flow([['❌', 'Erreur', 'mémoire'], ['🔢', 'Demandé / disponible', ''], ['🧹', 'Libérer', ''], ['▶️', 'Démarrer', '']], -1),
  kid: () => '« Mémoire insuffisante » : l’hôte n’a plus assez de mémoire libre pour cette VM. On cherche une VM allumée qui ne sert pas, comme une machine de test, et on l’arrête. Ensuite, on revoit la répartition pour que cela n’arrive plus.',
  compare: () => [
    ['🔴', 'SRV-PAIE01', 'Le serveur utile, à démarrer.'],
    ['🧪', 'SRV-TEST01', 'La machine de test, à arrêter proprement.'],
  ],
  paths: () => [{ goal: 'Faire démarrer', clic: ['SRV-PAIE01 › Démarrer (lire l’erreur)', 'SRV-TEST01 › Arrêter…', 'SRV-PAIE01 › Démarrer'], raccourci: ['Start-VM -Name SRV-PAIE01', 'Stop-VM -Name SRV-TEST01', 'Start-VM -Name SRV-PAIE01'] }],
  notes: () => ['Si ça arrive souvent : l’hôte manque de mémoire, il faut en acheter (ou un 2e hôte).'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.find('SRV-TEST01').state = 'running'; H.vms.push(mkVM({ name: 'SRV-RDS02', state: 'running', ram: 24576, cpu: 6, ip: '192.168.10.22' }), mkVM({ name: 'SRV-SQL01', state: 'running', ram: 12288, cpu: 4, ip: '192.168.10.16' }), mkVM({ name: 'SRV-PAIE01', ram: 6144, ip: '192.168.10.18' })); }), [{ id: 'q', kind: 'choose', title: '🔎 La cause', questions: [{ q: 'Pourquoi SRV-PAIE01 refusait de démarrer ?', options: [{ t: 'L’hôte n’avait pas assez de mémoire libre', ok: true, f: 'Oui : 6 Go demandés, 4 Go disponibles.' }, { t: 'Son disque était introuvable', f: 'Non : le message parlait de mémoire.' }, { t: 'Windows était cassé dans la VM', f: 'Non : elle ne démarrait même pas.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); failCoach(e, v, st, S); },
  objectives: [openHv, startObj(() => 'SRV-PAIE01'), exObj('q', 'Explique la cause.', 'Mémoire insuffisante.')],
  lesson: () => ['Lire les chiffres de l’erreur.', 'Arrêter l’inutile ou baisser la mémoire.'],
  flemme: () => 'Arrêter la VM inutile, démarrer l’utile.',
});
memoire.objectives[1].hints = ['Démarre-la d’abord pour lire l’erreur. Puis arrête SRV-TEST01 (ou baisse sa mémoire de démarrage).', 'Start-VM -Name SRV-PAIE01, lis, puis Stop-VM -Name SRV-TEST01.'];

// ========== 2. Disque introuvable ==========
const vhd = vmission({
  id: 'virt-z8-vhd', zone: 8, n: 2, minutes: 12,
  title: 'Le disque a déménagé',
  words: ['vhdx'],
  variant: () => ({ vm: pick(['SRV-APP01', 'SRV-TEST01']), dir: pick(['Anciens', 'Deplaces', 'Archive']) }),
  ticket: (v) => tk(v, CAT, `${v.vm} : fichier introuvable`, `Hier, un collègue a « rangé » le dossier D:\\Hyper-V et déplacé des fichiers dans un sous-dossier. Depuis, ${v.vm} ne démarre plus. Retrouve son disque et répare.`, 'Retrouver le fichier, corriger le chemin, démarrer.', `${v.vm} démarre.`),
  intro: () => '🧭 La VM garde le CHEMIN de son disque .vhdx dans sa configuration. Si quelqu’un déplace le fichier, elle ne le trouve plus : « fichier introuvable ». On retrouve le fichier (Explorateur, dir), puis on corrige le chemin dans Paramètres › Disque dur (ou Set-VMHardDiskDrive).',
  schema: () => flow([['❌', 'Introuvable', 'ancien chemin'], ['🔎', 'Retrouver', 'le .vhdx'], ['✏️', 'Corriger', 'le chemin'], ['▶️', 'Démarrer', '']], -1),
  kid: () => 'La VM ne démarre pas : « fichier introuvable ». Quelqu’un a déplacé son disque .vhdx. Les réglages de la VM pointent encore vers l’ancien dossier. On cherche le fichier, puis on corrige le chemin dans les paramètres. On ne crée surtout pas un disque neuf.',
  compare: () => [
    ['📁', 'Le chemin du disque', 'Paramètres › Disque dur › Parcourir.'],
  ],
  paths: (v) => [{ goal: 'Réparer', clic: [v.vm, 'Paramètres…', 'Disque dur', 'Chemin du disque', `D:\\Hyper-V\\${v.dir}\\…`], raccourci: [`dir D:\\Hyper-V\\${v.dir}`, `Set-VMHardDiskDrive -VMName ${v.vm} -Path D:\\Hyper-V\\${v.dir}\\${v.vm}.vhdx`, `Start-VM -Name ${v.vm}`] }],
  notes: () => ['On ne déplace JAMAIS les fichiers d’une VM à la main. Pour déplacer une VM : « Déplacer… » ou Move-VMStorage.'],
  sim(v, S) { const np = `D:\\Hyper-V\\${v.dir}\\${v.vm}.vhdx`; return sim(v, S, fleet((H) => { const x = H.find(v.vm); x.state = 'off'; x.disks = [{ path: `D:\\Hyper-V\\${v.vm}.vhdx`, size: 60, used: 20, kind: 'dyn', os: true, missing: true }]; H.vhds = [{ path: np, size: 60, used: 20, kind: 'dyn' }]; }), [{ id: 'q', kind: 'ask', title: '🔎 Le nouveau chemin', questions: [{ q: `Où est maintenant le disque de ${v.vm} ? (chemin complet)`, a: [np, np.toLowerCase()], ph: 'D:\\…', why: np }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); failCoach(e, v, st, S); },
  objectives: [openHv, exObj('q', 'Retrouve le fichier.', 'Paramètres › Disque dur (la liste des chemins), ou dir D:\\Hyper-V\\…'),
    act((v) => `Corrige le chemin du disque de ${v.vm}.`, (v) => `${v.vm} › Paramètres… › Disque dur › Chemin du disque › le nouveau chemin › OK.`, (v) => `Set-VMHardDiskDrive -VMName ${v.vm} -Path D:\\Hyper-V\\${v.dir}\\${v.vm}.vhdx`, (e, v) => e.type === 'hv-set' && e.name === v.vm && e.what === 'diskpath', ['Paramètres… › page « Disque dur » › « Chemin du disque ».', 'Set-VMHardDiskDrive -VMName … -Path …']),
    startObj((v) => v.vm)],
  lesson: () => ['Fichier déplacé = introuvable.', 'Corriger le chemin.', 'Ne jamais déplacer à la main.'],
  flemme: () => 'Trouver le .vhdx, corriger le chemin.',
});

// ========== 3. L'hôte plein ==========
const plein = vmission({
  id: 'virt-z8-plein', zone: 8, n: 3, minutes: 13,
  title: 'En pause - critique',
  words: ['pointcontrole', 'vhdx'],
  ticket: (v) => tk(v, CAT, 'SRV-FIC01 figé !', 'Plus personne n’accède aux fichiers : SRV-FIC01 est marqué « En pause - critique ». Trouve pourquoi et remets-le en route. Indice du collègue : « J’ai fait plein de points de contrôle sur SRV-TEST01 pour mes tests… »', 'Trouver le disque plein, libérer, reprendre.', 'SRV-FIC01 fonctionne.'),
  intro: () => '🧭 « EN PAUSE - CRITIQUE » : le disque de l’HÔTE est plein. Les disques dynamiques et les points de contrôle ne peuvent plus grandir, alors Hyper-V met les VM en pause pour ne rien abîmer. Solution : libérer de la place sur l’hôte (supprimer de vieux points de contrôle, déplacer des fichiers), puis REPRENDRE la VM.',
  schema: () => flow([['🗄️', 'D: plein', '0 Go'], ['⏸️', 'Pause critique', ''], ['🧹', 'Libérer', 'points de contrôle'], ['▶️', 'Reprendre', '']], -1),
  kid: () => '« En pause - critique » apparaît quand le disque de l’hôte est plein. Hyper-V met les VM en pause pour protéger leurs données. On libère de la place : souvent, de vieux points de contrôle. Puis on reprend la VM. Arrêter brutalement la VM n’aide pas.',
  compare: () => [
    ['💽', 'Le D: de l’hôte', 'Plus de place pour écrire.'],
    ['📅', 'Les vieux points de contrôle', 'À supprimer dans la console.'],
  ],
  paths: () => [{ goal: 'Libérer et reprendre', clic: ['la ligne du haut (D: libre)', 'SRV-TEST01 › Points de contrôle › Supprimer', 'SRV-FIC01 › Reprendre'], raccourci: ['Get-Volume', 'Get-VMCheckpoint -VMName SRV-TEST01', 'Remove-VMCheckpoint -VMName SRV-TEST01 -Name *', 'Start-VM -Name SRV-FIC01'] }],
  notes: () => ['Prévention : une alerte quand le disque de l’hôte dépasse 85 % (on verra ça sur l’île Supervision).'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.vols['D:'].free = 0; H.find('SRV-FIC01').state = 'critical'; H.find('SRV-TEST01').cps = ['Test-1', 'Test-2', 'Test-3'].map((n, i) => ({ name: n, mark: 'normal', state: 'off', size: 60 + i * 10, date: `0${i + 2}/12/2026 1${i}:00:00` })); }), [{ id: 'q', kind: 'choose', title: '🔎 La cause', questions: [{ q: 'Pourquoi SRV-FIC01 est en pause critique ?', options: [{ t: 'Le disque D: de l’hôte est plein', ok: true, f: 'Oui : 0 Go libre, à cause des points de contrôle.' }, { t: 'SRV-FIC01 manque de mémoire', f: 'Non : c’est l’espace disque de l’hôte.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); failCoach(e, v, st, S); if (e.type === 'hv-cp-del') S.coach(`Place libérée : ${st.H.vols['D:'].free} Go sur D:. Tu peux reprendre SRV-FIC01.`); },
  objectives: [openHv, exObj('q', 'Trouve la cause.', 'La ligne du haut (D: libre : 0 Go) ou Get-Volume.'),
    act('Supprime les points de contrôle de SRV-TEST01.', 'SRV-TEST01 › chaque point de contrôle › Supprimer.', 'Remove-VMCheckpoint -VMName SRV-TEST01 -Name *', (e, v, st) => e.type === 'hv-cp-del' && e.name === 'SRV-TEST01' && st.H.find('SRV-TEST01').cps.length === 0, ['Sélectionne SRV-TEST01 : ses points de contrôle ont un bouton Supprimer.', 'Remove-VMCheckpoint -VMName SRV-TEST01 -Name *']),
    startObj(() => 'SRV-FIC01')],
  lesson: () => ['Pause critique = hôte plein.', 'Libérer puis reprendre.'],
  flemme: () => 'Libérer le disque de l’hôte, puis Reprendre.',
});

// ========== 4. Linux et le démarrage sécurisé ==========
const linux = vmission({
  id: 'virt-z8-linux', zone: 8, n: 4, minutes: 12,
  title: 'Linux refuse de démarrer',
  words: ['secureboot', 'generation'],
  variant: () => ({ vm: pick(['SRV-LNX01', 'SRV-WEB02', 'SRV-SUP01']) }),
  ticket: (v) => tk(v, CAT, `Installation de Debian sur ${v.vm}`, `J’ai créé ${v.vm} (génération 2) avec l’ISO de Debian, mais au démarrage l’écran dit que l’image n’est pas signée et rien ne se passe. Répare pour que l’installation de Debian démarre.`, 'Changer le modèle de démarrage sécurisé.', `L’installation de Debian démarre sur ${v.vm}.`),
  intro: () => '🧭 Une VM génération 2 a le DÉMARRAGE SÉCURISÉ (Secure Boot) activé, avec le modèle « Microsoft Windows » : seul Windows est accepté. Pour LINUX, on garde la sécurité mais on choisit le modèle « Autorité de certification UEFI Microsoft » (VM éteinte).',
  schema: () => flow([['🐧', 'Debian', 'ISO'], ['🔒', 'Modèle Windows', 'refusé'], ['🔑', 'Modèle UEFI CA', 'accepté']], -1),
  kid: () => 'Le démarrage sécurisé vérifie la signature du système avant de le lancer. Par défaut, il n’accepte que Windows. Pour une VM Linux de génération 2, on choisit le modèle « Autorité de certification UEFI Microsoft ». Le désactiver marche aussi, mais protège moins.',
  compare: () => [
    ['🔏', 'Le démarrage sécurisé', 'Paramètres › Sécurité.'],
    ['📋', 'Le modèle', 'La liste des signatures acceptées.'],
  ],
  paths: (v) => [{ goal: 'Le bon modèle', clic: [v.vm, 'Paramètres…', 'Microprogramme / Sécurité', 'Modèle : Autorité de certification UEFI Microsoft', 'Démarrer', 'Se connecter…'], raccourci: [`Set-VMFirmware -VMName ${v.vm} -SecureBootTemplate MicrosoftUEFICertificateAuthority`, `Start-VM -Name ${v.vm}`] }],
  notes: () => ['Désactiver complètement le démarrage sécurisé marche aussi, mais c’est moins sûr : on préfère changer le modèle.'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.vms.push(mkVM({ name: v.vm, os: 'Debian 12', dvd: 'D:\\ISO\\debian-12.9-amd64.iso', ip: '192.168.10.80', disks: [{ path: `D:\\Hyper-V\\${v.vm}.vhdx`, size: 40, used: 0, kind: 'dyn', os: true, installed: false }] })); })); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-connect' && e.screen === 'err') S.coach('L’image n’est pas signée pour le modèle « Microsoft Windows ». Éteins la VM, puis Paramètres › Microprogramme / Sécurité.'); if (e.type === 'hv-fw' && !e.secure) S.coach('Ça marchera, mais sans démarrage sécurisé. Mieux : le garder activé avec le modèle « Autorité de certification UEFI Microsoft ».'); },
  objectives: [openHv, act((v) => `Mets le modèle « Autorité de certification UEFI Microsoft » sur ${v.vm}.`, (v) => `${v.vm} (éteinte) › Paramètres… › Microprogramme / Sécurité › Modèle › OK.`, (v) => `Set-VMFirmware -VMName ${v.vm} -SecureBootTemplate MicrosoftUEFICertificateAuthority`, (e, v) => e.type === 'hv-fw' && e.name === v.vm && e.secure && e.tpl === 'MicrosoftUEFICertificateAuthority', ['Paramètres… › page « Microprogramme / Sécurité ».', 'Set-VMFirmware -VMName … -SecureBootTemplate MicrosoftUEFICertificateAuthority']),
    startObj((v) => v.vm, (e, v, st) => st.H.find(v.vm).tpl === 'MicrosoftUEFICertificateAuthority')],
  lesson: () => ['Linux en génération 2 : modèle UEFI CA.', 'Garder le démarrage sécurisé.'],
  flemme: () => 'Sécurité › modèle UEFI Microsoft pour Linux.',
});

// ========== 5. La VM sans réseau ==========
const reseau = vmission({
  id: 'virt-z8-reseau', zone: 8, n: 5, minutes: 11,
  title: 'L’adresse en 169.254',
  words: ['commutateur'],
  variant: () => ({ vm: pick(['SRV-GED01', 'SRV-PLAN01']) }),
  ticket: (v) => tk(v, CAT, `${v.vm} sans réseau`, `${v.vm} vient d’être créée par un stagiaire. Windows s’installe bien, mais elle a une adresse en 169.254 et ne joint rien. Trouve l’erreur et répare.`, 'Trouver le mauvais commutateur, corriger.', `${v.vm} a une vraie adresse.`),
  intro: () => '🧭 Adresse 169.254.x.x = la VM n’a reçu aucune réponse du DHCP. Dans Hyper-V, trois causes classiques : carte « Non connecté », mauvais VLAN, ou branchée sur un commutateur INTERNE ou PRIVÉ (qui ne sort pas sur le réseau, donc pas de DHCP).',
  schema: () => flow([['📦', 'La VM', '169.254'], ['🔀', 'Commutateur', 'interne ?'], ['🌍', 'LAN', 'externe']], 1, 1),
  kid: () => 'Une adresse en 169.254 veut dire que Windows n’a reçu aucune réponse du DHCP, le service qui donne les adresses. Ici, la VM est sur un commutateur interne, sans accès au réseau du bureau. On la met sur le commutateur externe, puis on demande une nouvelle adresse.',
  compare: () => [
    ['🔀', 'Le commutateur interne', 'Pas de lien avec le réseau : pas de DHCP.'],
  ],
  paths: (v) => [{ goal: 'Réparer le réseau', clic: [v.vm, 'le détail (Carte réseau)', 'Gestionnaire de commutateur virtuel…', 'Paramètres… › Carte réseau › LAN'], raccourci: [`Get-VMNetworkAdapter -VMName ${v.vm}`, 'Get-VMSwitch', `Connect-VMNetworkAdapter -VMName ${v.vm} -SwitchName LAN`] }],
  notes: () => ['169.254 = APIPA : Windows se donne une adresse tout seul quand personne ne lui en donne.'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.switches.push({ name: 'Interne', type: 'internal', nic: null }); H.vms.push(mkVM({ name: v.vm, state: 'running', ip: '192.168.10.83', nic: { sw: 'Interne', vlan: 0, mac: '00-15-5D-0A-1C-01' } })); }), [{ id: 'q', kind: 'choose', title: '🔎 L’erreur', questions: [{ q: `Pourquoi ${v.vm} n’a pas d’adresse ?`, options: [{ t: 'Elle est branchée sur un commutateur interne', ok: true, f: 'Oui : « Interne » ne sort pas sur le réseau.' }, { t: 'Le DHCP de l’entreprise est en panne', f: 'Non : les autres VM ont leur adresse.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, exObj('q', 'Trouve l’erreur.', 'Le commutateur de sa carte : « Interne ».'), act((v) => `Branche ${v.vm} sur LAN.`, (v) => `${v.vm} › Paramètres… › Carte réseau › LAN.`, (v) => `Connect-VMNetworkAdapter -VMName ${v.vm} -SwitchName LAN`, (e, v) => e.type === 'hv-nic' && e.name === v.vm && e.sw === 'LAN')],
  lesson: () => ['169.254 = pas de DHCP.', 'Vérifier le commutateur et le VLAN.'],
  flemme: () => '169.254 = pas de DHCP. Vérifier le commutateur.',
});

// ========== 6. Boss : le lundi matin ==========
const boss = vmission({
  id: 'virt-z8-boss', zone: 8, n: 6, minutes: 18, boss: true,
  title: 'Le lundi matin après la coupure',
  words: ['vm', 'vhdx', 'commutateur'],
  ticket: (v) => tk(v, CAT, 'Rien ne marche ce matin !', 'Coupure de courant ce week-end, et une intervention vendredi soir. Ce matin : impossible d’ouvrir une session (SRV-DC01 ?), plus d’accès aux fichiers (SRV-FIC01 ?) et le site intranet SRV-WEB01 ne répond pas. Remets tout en route, et fais en sorte que SRV-DC01 redémarre seul la prochaine fois.', 'Trois VM à réparer, une à régler.', 'Tout refonctionne, et SRV-DC01 redémarrera seul.'),
  intro: () => '👑 Méthode de dépannage : faire la LISTE des VM et de leur état, puis traiter UNE VM à la fois : essayer de démarrer, LIRE l’erreur, corriger, vérifier. Le contrôleur de domaine en premier (les autres en ont besoin).',
  schema: (v, st) => flow([['🏛️', 'SRV-DC01', st.d ? '✓' : ''], ['🗂️', 'SRV-FIC01', st.f ? '✓' : ''], ['🌐', 'SRV-WEB01', st.w ? '✓' : ''], ['🔁', 'Auto DC', st.a ? '✓' : '']], [st.d, st.f, st.w, st.a].filter(Boolean).length - 1),
  kid: () => 'Après une coupure, plusieurs VM sont en panne. On garde le même ordre : le contrôleur de domaine d’abord, puis les fichiers, puis le site web. Pour chacune, on lit l’état et le message avant d’agir. À la fin, on règle le démarrage automatique.',
  compare: () => [
    ['🔎', 'La méthode', 'État, message, cause, réparation, vérification.'],
  ],
  paths: () => [{ goal: 'Tout remettre en route', clic: ['la liste', 'SRV-DC01 › Démarrer + démarrage auto', 'SRV-FIC01 › chemin du disque', 'SRV-WEB01 › Carte réseau'], raccourci: ['Get-VM', 'Start-VM / Set-VM -AutomaticStartAction Start', 'Set-VMHardDiskDrive', 'Connect-VMNetworkAdapter'] }],
  notes: () => ['On note tout dans le ticket : ce qui était cassé, pourquoi, ce qu’on a fait. Le prochain technicien gagnera des heures.'],
  sim(v, S) { return sim(v, S, fleet((H) => { const dc = H.find('SRV-DC01'); dc.state = 'off'; dc.auto = 'Nothing'; const f = H.find('SRV-FIC01'); f.state = 'off'; f.disks[0] = { ...f.disks[0], missing: true }; H.vhds = [{ path: 'D:\\Hyper-V\\Rangement\\SRV-FIC01.vhdx', size: 80, used: 40, kind: 'dyn' }]; H.find('SRV-APP01').state = 'off'; H.vms.push(mkVM({ name: 'SRV-WEB01', state: 'running', ip: '192.168.10.40', nic: { sw: null, vlan: 0, mac: '00-15-5D-0A-1C-40' } })); })); },
  react(e, v, st, S) {
    hvCoach(e, v, st, S); failCoach(e, v, st, S);
    if (e.type === 'hv-start' && e.ok && e.name === 'SRV-DC01') st.d = true;
    if (e.type === 'hv-start' && e.ok && e.name === 'SRV-FIC01') st.f = true;
    if (e.type === 'hv-nic' && e.name === 'SRV-WEB01' && e.sw === 'LAN') st.w = true;
    if (e.type === 'hv-set' && e.name === 'SRV-DC01' && e.what === 'auto') st.a = e.value === 'Start';
  },
  objectives: [openHv, startObj(() => 'SRV-DC01'),
    act('SRV-DC01 doit toujours redémarrer seul.', 'SRV-DC01 › Paramètres… › Action de démarrage automatique › Toujours démarrer.', 'Set-VM -Name SRV-DC01 -AutomaticStartAction Start', (e) => e.type === 'hv-set' && e.name === 'SRV-DC01' && e.what === 'auto' && e.value === 'Start'),
    startObj(() => 'SRV-FIC01'),
    act('Rends le réseau à SRV-WEB01.', 'SRV-WEB01 › Paramètres… › Carte réseau › LAN.', 'Connect-VMNetworkAdapter -VMName SRV-WEB01 -SwitchName LAN', (e) => e.type === 'hv-nic' && e.name === 'SRV-WEB01' && e.sw === 'LAN')],
  lesson: () => ['La liste d’abord.', 'Une VM à la fois : démarrer, lire, corriger.', 'Le DC en premier.'],
  flemme: () => 'Domaine, fichiers, web, puis démarrage automatique.',
});
boss.objectives[3].hints = ['Démarre-la : l’erreur dit que le fichier du disque est introuvable. Il a été « rangé ».', 'Get-ChildItem D:\\Hyper-V\\Rangement, puis Set-VMHardDiskDrive -VMName SRV-FIC01 -Path …'];

export const VIRT_Z8 = [memoire, vhd, plein, linux, reseau, boss];
