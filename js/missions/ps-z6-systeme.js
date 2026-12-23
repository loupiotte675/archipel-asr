// Île PowerShell · Zone 6 · Services, processus, journaux : redémarrer un service, le type de démarrage,
// tuer un programme bloqué, lire les journaux, l'espace disque, et le boss « le serveur après la mise à jour ».
import { pick, rint, flow, exObj, pmission, psWorld, psSim, openPs, psCoach, run, did, cmdIs, lineHas, tk, PATH_PS, psPath, ev, NOW, DAY } from './ps-common.js';

const CAT = 'Services et journaux';

// ========== 1. Redémarrer un service ==========
const restart = pmission({
  id: 'ps-z6-restart', zone: 6, n: 1, minutes: 9,
  title: 'Le spouleur coincé',
  words: ['spouleur'],
  ticket: (v) => tk(v, CAT, 'Plus personne n’imprime', 'Toutes les impressions sont bloquées dans la file. Le service d’impression (Spooler) tourne, mais il est coincé. Redémarre-le en PowerShell, puis vérifie qu’il est Running.', 'Redémarrer un service.', 'Les impressions repartent.'),
  intro: () => '🧭 Restart-Service -Name Spooler arrête puis redémarre le service en une commande. C’est la même chose que « Redémarrer » dans services.msc, mais plus rapide, et faisable à distance. Ensuite Get-Service Spooler pour vérifier.',
  schema: () => flow([['🧊', 'Spooler coincé', ''], ['🔁', 'Restart-Service', ''], ['✅', 'Get-Service', 'Running']], -1),
  kid: () => 'Le spouleur est le service Windows qui gère les impressions. Quand il est bloqué, les documents restent en attente. Restart-Service l’arrête et le relance en une ligne. Il faut ouvrir PowerShell en administrateur, sinon la commande est refusée.',
  compare: () => [
    ['🔁', 'Restart-Service', '-Name Spooler. On vérifie ensuite avec Get-Service.'],
  ],
  paths: () => [PATH_PS, psPath('Redémarrer', ['Restart-Service -Name Spooler', 'Get-Service -Name Spooler'])],
  notes: () => ['-PassThru affiche le service après l’action : pas besoin de Get-Service ensuite.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, did('Redémarre le Spooler.', 'Restart-Service -Name Spooler', 'ps-svc', (e) => e.action === 'restart' && e.name === 'Spooler'), run('Vérifie son état.', 'Get-Service -Name Spooler', (e) => (cmdIs(e, 'get-service') || cmdIs(e, 'restart-service')) && e.out.some((x) => x.Name === 'Spooler' && x.Status === 'Running'))],
  lesson: () => ['Restart-Service.', 'Vérifier avec Get-Service.'],
  flemme: () => 'Restart-Service Spooler',
});

// ========== 2. Le type de démarrage ==========
const startup = pmission({
  id: 'ps-z6-startup', zone: 6, n: 2, minutes: 10,
  title: 'Le service désactivé',
  words: ['servicesmsc'],
  ticket: (v) => tk(v, CAT, 'BITS refuse de démarrer', 'Le logiciel de mise à jour de l’éditeur dit : « le service BITS doit tourner ». Mais Start-Service BITS échoue. Trouve pourquoi, mets-le en démarrage Manuel, et démarre-le.', 'Changer le type de démarrage.', 'BITS tourne.'),
  intro: () => '🧭 Un service a un TYPE DE DÉMARRAGE (StartType) : Automatic (démarre avec Windows), Manual (démarre quand on le demande), Disabled (interdit de démarrer). Un service Disabled refuse Start-Service. On change le type avec Set-Service -Name BITS -StartupType Manual, puis on peut le démarrer.',
  schema: () => flow([['⛔', 'Disabled', 'refuse'], ['✏️', 'Set-Service', '-StartupType Manual'], ['▶️', 'Start-Service', '']], -1),
  kid: () => 'Un service au démarrage « Disabled » est désactivé : Start-Service renvoie une erreur. On change d’abord son type de démarrage avec Set-Service, puis on le démarre. Avant, on se demande pourquoi il a été désactivé.',
  compare: () => [
    ['⛔', 'Disabled', 'Le service ne peut pas démarrer.'],
    ['✏️', 'Set-Service', '-StartupType Automatic : il démarrera avec le PC.'],
  ],
  paths: () => [PATH_PS, psPath('Débloquer et démarrer', ['Get-Service BITS | Select-Object Name, Status, StartType', 'Set-Service -Name BITS -StartupType Manual', 'Start-Service -Name BITS'])],
  notes: () => ['Un service désactivé l’est souvent exprès (sécurité) : demande avant de le réactiver sur un vrai serveur.'],
  sim(v, S) { const E = psWorld(v); const b = E.services.find((s) => s.Name === 'BITS'); b.StartType = 'Disabled'; b.Status = 'Stopped'; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🔒 Pourquoi ?', questions: [{ q: 'Le StartType de BITS au départ :', a: ['Disabled', 'désactivé', 'desactive'], ph: 'StartType', why: 'Disabled.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, did('Mets BITS en démarrage Manuel.', 'Set-Service -Name BITS -StartupType Manual', 'ps-svc', (e) => e.action === 'startup' && e.name === 'BITS' && e.value === 'Manual', 'Set-Service -Name … -StartupType Manual'), did('Démarre BITS.', 'Start-Service -Name BITS', 'ps-svc', (e) => e.action === 'start' && e.name === 'BITS'), exObj('q', 'Réponds.', 'Disabled.')],
  lesson: () => ['Automatic, Manual, Disabled.', 'Set-Service -StartupType.'],
  flemme: () => 'Set-Service -StartupType Automatic, puis Start-Service.',
});

// ========== 3. Le programme bloqué ==========
const tuer = pmission({
  id: 'ps-z6-tuer', zone: 6, n: 3, minutes: 10,
  title: 'Le programme figé',
  words: ['taskmgr'],
  variant: () => ({ id: rint(5000, 9800), app: pick(['compta', 'gestcom', 'paie']) }),
  ticket: (v) => tk(v, CAT, `${v.app}.exe ne répond plus`, `Sur le serveur, le programme ${v.app} est figé et mange tout le processeur. L’éditeur dit : « arrêtez-le de force, il redémarrera tout seul ». Donne-moi son Id, puis arrête-le.`, 'Trouver et arrêter un processus.', 'Le programme est arrêté.'),
  intro: () => '🧭 Get-Process -Name compta montre le programme et son Id. Stop-Process -Name compta (ou -Id 1234) l’arrête de force, comme « Fin de tâche » dans le Gestionnaire des tâches. ⚠️ Le travail non enregistré est perdu.',
  schema: () => flow([['🧊', 'Figé', ''], ['🔎', 'Get-Process', 'Id'], ['🛑', 'Stop-Process', '']], -1),
  kid: () => 'Un programme figé ne répond plus et bloque parfois un fichier. Stop-Process l’arrête de force. Le travail non enregistré est perdu : on prévient la personne. On cible le bon programme par son nom ou son numéro (Id).',
  compare: () => [
    ['🛑', 'Stop-Process', '-Name arrête TOUS les programmes de ce nom. -Id n’en arrête qu’un.'],
  ],
  paths: (v) => [PATH_PS, psPath('Arrêter', [`Get-Process -Name ${v.app}`, `Stop-Process -Name ${v.app}`])],
  notes: () => ['Ne jamais arrêter lsass, csrss ou svchost au hasard : Windows plante.'],
  sim(v, S) { const E = psWorld(v); E.processes.push({ __t: 'Process', Name: v.app, Id: v.id, CPU: 812.4, WS: 940 }); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🛑 Le figé', questions: [{ q: `L’Id de ${v.app} :`, a: [String(v.id)], ph: 'Id', why: String(v.id) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-proc' && e.name !== v.app) S.coach(`Attention : tu as arrêté ${e.name}, pas ${v.app} !`); },
  objectives: [openPs, run((v) => `Affiche le processus ${v.app}.`, (v) => `Get-Process -Name ${v.app}`, (e, v) => cmdIs(e, 'get-process') && e.out.some((x) => x.Name === v.app)), did((v) => `Arrête ${v.app}.`, (v) => `Stop-Process -Name ${v.app}`, 'ps-proc', (e, v) => e.action === 'stop' && e.name === v.app), exObj('q', 'Réponds.', (v) => String(v.id))],
  lesson: () => ['Get-Process.', 'Stop-Process -Name / -Id.'],
  flemme: () => 'Stop-Process -Name nom',
});

// ========== 4. Les journaux ==========
const journaux = pmission({
  id: 'ps-z6-journaux', zone: 6, n: 4, minutes: 12,
  title: 'Le carnet de bord',
  words: ['eventvwr'],
  variant: () => ({ svc: pick(['NinjaRMMAgent', 'Spouleur d’impression', 'Serveur DNS', 'Temps Windows']), h: rint(2, 9) }),
  ticket: (v) => tk(v, CAT, 'Un service s’est planté cette nuit', 'NinjaOne a vu un service s’arrêter brutalement cette nuit. Dans le journal Système, cherche les ERREURS récentes : quel service s’est arrêté de façon inattendue, et quel est le numéro (Id) de l’événement ?', 'Lire les journaux avec Get-WinEvent.', 'Le coupable est identifié.'),
  intro: () => '🧭 Les journaux d’événements (comme l’Observateur d’événements) se lisent avec Get-WinEvent. Les 20 derniers du journal Système : Get-WinEvent -LogName System -MaxEvents 20. Seulement les erreurs : Get-WinEvent -FilterHashtable @{LogName=\'System\'; Level=2} (Level 2 = Erreur, 3 = Avertissement). Le @{ … } est une table de critères.',
  schema: () => flow([['📒', 'Get-WinEvent', 'System'], ['🔴', 'Level=2', 'erreurs'], ['🎯', 'Message + Id', '']], -1),
  kid: () => 'Windows note les événements dans des journaux. Get-WinEvent les lit et peut filtrer par journal, niveau et date. On commence par les erreurs du journal Système à l’heure de la panne. Sans filtre, il y a des milliers de lignes.',
  compare: () => [
    ['📒', 'Le journal', 'System = matériel et services. Application = logiciels.'],
    ['🔴', 'Level 2', 'Les erreurs. 1 = critique, 3 = avertissement.'],
  ],
  paths: () => [PATH_PS, psPath('Les erreurs', ["Get-WinEvent -FilterHashtable @{LogName='System'; Level=2}"])],
  notes: () => ['Id 7034 = un service s’est arrêté de façon inattendue. 41 = redémarrage sans arrêt propre (coupure de courant ?). 4740 = compte verrouillé (journal Sécurité).'],
  sim(v, S) { const E = psWorld(v); E.events.push(ev('System', 7034, 'Erreur', 'Service Control Manager', `Le service ${v.svc} s’est arrêté de façon inattendue. Ceci s’est produit 1 fois.`, v.h * 3600000), ev('System', 10016, 'Avertissement', 'DistributedCOM', 'Paramètres d’autorisation propres à l’application.', 5 * 3600000)); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🔴 Le coupable', questions: [{ q: 'Le service arrêté (son nom affiché) :', a: [v.svc, v.svc.replace(/’/g, "'")], ph: 'nom', why: v.svc }, { q: 'L’Id de l’événement :', a: ['7034'], ph: 'Id', why: '7034.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Affiche les erreurs du journal Système.', "Get-WinEvent -FilterHashtable @{LogName='System'; Level=2}", (e) => (cmdIs(e, 'get-winevent') || cmdIs(e, 'get-eventlog')) ? e.out.some((x) => x.Id === 7034) : false, 'Get-WinEvent -LogName System -MaxEvents 20 marche aussi : cherche la ligne Erreur.'), exObj('q', 'Réponds.', (v) => `${v.svc} ; 7034.`)],
  lesson: () => ['Get-WinEvent -LogName / -FilterHashtable.', 'Level 2 = erreur.', '7034 = service planté.'],
  flemme: () => 'Get-WinEvent, journal System, niveau 2.',
});

// ========== 5. L'espace disque ==========
const disques = pmission({
  id: 'ps-z6-disques', zone: 6, n: 5, minutes: 12,
  title: 'Combien de place ?',
  words: ['powershell'],
  variant: () => ({ c: rint(6, 40), d: rint(50, 300) }),
  ticket: (v) => tk(v, CAT, 'Alerte espace disque', 'NinjaOne envoie une alerte « espace disque faible » sur SRV-DC01. Donne-moi l’espace LIBRE de C: et de D:, en Go (arrondi).', 'Lire l’espace disque et le convertir en Go.', 'L’alerte est analysée.'),
  intro: () => '🧭 Get-CimInstance Win32_LogicalDisk interroge Windows sur ses disques : DeviceID (la lettre), Size et FreeSpace… en OCTETS (des nombres énormes). Pour avoir des Go, on fabrique une colonne calculée : Select-Object DeviceID, @{n=\'Libre(Go)\'; e={[int]($_.FreeSpace / 1GB)}}. n = le nom de la colonne, e = le calcul, [int] arrondit.',
  schema: () => flow([['💽', 'Win32_LogicalDisk', 'en octets'], ['🧮', '@{n=…; e={…/1GB}}', 'colonne calculée'], ['📋', 'En Go', '']], -1),
  kid: () => 'PowerShell donne la taille des disques en octets, ce qui est difficile à lire. En divisant par 1GB, on obtient des gigaoctets. C’est la base d’un contrôle d’espace libre. Un disque système plein bloque les mises à jour et ralentit tout.',
  compare: () => [
    ['🔢', 'Les octets', 'L’unité de base : 80 000 000 000 octets = environ 74,5 Go au sens de Windows.'],
    ['🧮', '/1GB', 'Convertit en gigaoctets. [math]::Round(…, 1) arrondit.'],
  ],
  paths: () => [PATH_PS, psPath('L’espace libre en Go', ["Get-CimInstance Win32_LogicalDisk | Select-Object DeviceID, @{n='Libre(Go)'; e={[int]($_.FreeSpace / 1GB)}}"])],
  notes: () => ['Get-PSDrive -PSProvider FileSystem donne aussi Used et Free.', 'Get-Volume (module Storage) est une autre façon.'],
  sim(v, S) { const E = psWorld(v); E.disks = [{ __t: 'Disk', DeviceID: 'C:', Size: 127, FreeSpace: v.c }, { __t: 'Disk', DeviceID: 'D:', Size: 500, FreeSpace: v.d }]; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '💽 L’espace libre', questions: [{ q: 'Libre sur C: (Go) :', a: [String(v.c)], ph: 'Go', why: String(v.c) }, { q: 'Libre sur D: (Go) :', a: [String(v.d)], ph: 'Go', why: String(v.d) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-run' && cmdIs(e, 'get-ciminstance') && !/1gb/i.test(e.line) && !st.cG) { st.cG = true; S.coach('Ces nombres sont en octets. Divise par 1GB dans une colonne calculée : @{n=\'Libre(Go)\'; e={[int]($_.FreeSpace / 1GB)}}'); } },
  objectives: [openPs, run('Affiche l’espace libre de chaque disque en Go.', "Get-CimInstance Win32_LogicalDisk | Select-Object DeviceID, @{n='Libre(Go)'; e={[int]($_.FreeSpace / 1GB)}}", (e, v) => cmdIs(e, 'get-ciminstance') && lineHas(e, /1gb/i) && e.out.some((x) => Object.values(x).includes(v.c)), 'Commence par Get-CimInstance Win32_LogicalDisk, puis ajoute la colonne calculée.'), exObj('q', 'Réponds.', (v) => `${v.c} et ${v.d}.`)],
  lesson: () => ['Get-CimInstance Win32_LogicalDisk.', '@{n=…; e={…}} colonne calculée.', '/1GB.'],
  flemme: () => 'Taille / 1GB = gigaoctets.',
});

// ========== 6. Boss : après la mise à jour ==========
const boss = pmission({
  id: 'ps-z6-boss', zone: 6, n: 6, minutes: 15, boss: true,
  title: 'Le lendemain des mises à jour',
  words: ['eventvwr', 'servicesmsc'],
  variant: () => ({ svc: pick([['NinjaRMMAgent', 'NinjaRMMAgent'], ['W32Time', 'Temps Windows'], ['Spooler', 'Spouleur d’impression']]), days: rint(1, 3) }),
  ticket: (v) => tk(v, CAT, 'Bizarre depuis les mises à jour', 'Depuis les mises à jour, « quelque chose ne marche plus » sur SRV-DC01. Enquête : 1) quand le serveur a-t-il redémarré (LastBootUpTime) ? 2) quelle erreur 7034 dans le journal Système ? 3) répare : remets le service en route.', 'Enquêter puis réparer.', 'Le serveur est en ordre.'),
  intro: () => '🧭 L’enquête type après un redémarrage : (1) Get-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime — la date du dernier démarrage ; (2) les erreurs du journal Système depuis ce moment ; (3) l’action : Start-Service. Ensuite, Get-Service pour vérifier.',
  schema: () => flow([['⏰', 'LastBootUpTime', ''], ['📒', 'Get-WinEvent', 'Level=2'], ['▶️', 'Start-Service', ''], ['✅', 'Vérifier', '']], -1),
  kid: () => 'Après des mises à jour, un service ne marche plus. On cherche l’heure du redémarrage, puis les erreurs dans le journal à partir de cette heure. L’erreur 7034 donne le nom du service qui s’est arrêté. On le relance et on vérifie.',
  compare: () => [
    ['🔎', 'La méthode', 'Quand ? (LastBootUpTime) Quoi ? (erreur 7034) Puis Start-Service.'],
  ],
  paths: (v) => [PATH_PS, psPath('Enquêter et réparer', ['Get-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime', "Get-WinEvent -FilterHashtable @{LogName='System'; Level=2}", `Start-Service -Name ${v.svc[0]}`])],
  notes: () => ['Note toujours dans le ticket ce que tu as trouvé ET ce que tu as fait.'],
  sim(v, S) { const E = psWorld(v); E.os.LastBootUpTime = { __t: 'DateTime', v: NOW - v.days * DAY - 3 * 3600000 }; const s = E.services.find((x) => x.Name === v.svc[0]); s.Status = 'Stopped'; E.events.push(ev('System', 7034, 'Erreur', 'Service Control Manager', `Le service ${v.svc[1]} s’est arrêté de façon inattendue.`, v.days * DAY - 3600000), ev('System', 1074, 'Information', 'User32', 'Redémarrage pour l’installation des mises à jour.', v.days * DAY + 3 * 3600000)); const d = new Date(E.os.LastBootUpTime.v); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🕵️ L’enquête', questions: [{ q: 'Le jour du dernier démarrage (le numéro du jour dans le mois) :', a: [String(d.getDate()), String(d.getDate()).padStart(2, '0')], ph: 'jour', why: d.toLocaleDateString('fr-FR') }, { q: 'Le service arrêté (Name) :', a: [v.svc[0], v.svc[1]], ph: 'nom', why: v.svc[0] }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Trouve la date du dernier démarrage.', 'Get-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime', (e) => cmdIs(e, 'get-ciminstance') && lineHas(e, /win32_operatingsystem/i)), run('Cherche les erreurs du journal Système.', "Get-WinEvent -FilterHashtable @{LogName='System'; Level=2}", (e) => (cmdIs(e, 'get-winevent') || cmdIs(e, 'get-eventlog')) ? e.out.some((x) => x.Id === 7034) : false),
    did('Remets le service en route.', (v) => `Start-Service -Name ${v.svc[0]}`, 'ps-svc', (e, v) => ['start', 'restart'].includes(e.action) && e.name === v.svc[0]), exObj('q', 'Réponds.', (v) => v.svc[0])],
  lesson: () => ['Quand : LastBootUpTime.', 'Quoi : Get-WinEvent.', 'Réparer, puis vérifier.'],
  flemme: () => 'Heure du démarrage, erreur, service relancé.',
});

export const PS_Z6 = [restart, startup, tuer, journaux, disques, boss];
