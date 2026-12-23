// Île PowerShell · Zone 7 · À distance : tester un serveur, tester un port, Invoke-Command, Enter-PSSession,
// activer WinRM, et le boss « l'espace disque de tous les serveurs ».
import { pick, rint, shuffle, flow, exObj, pmission, psWorld, psSim, openPs, psCoach, run, did, cmdIs, lineHas, addFile, tk, PATH_PS, psPath, srv, NOW, DAY } from './ps-common.js';

const CAT = 'À distance';

// ========== 1. Tester un serveur ==========
const tester = pmission({
  id: 'ps-z7-tester', zone: 7, n: 1, minutes: 10,
  title: 'Allô, le serveur ?',
  words: ['ping'],
  variant: () => ({ ip: `192.168.10.${rint(20, 80)}` }),
  ticket: (v) => tk(v, CAT, 'SRV-APP01 répond ?', 'Avant de faire quoi que ce soit à distance : vérifie que SRV-APP01 répond, et donne-moi son adresse IP.', 'Tester un serveur avec Test-Connection / Test-NetConnection.', 'Le serveur répond.'),
  intro: () => '🧭 Test-Connection est le « ping » de PowerShell : Test-Connection SRV-APP01 -Count 2. Test-NetConnection SRV-APP01 en dit plus : l’adresse IP (RemoteAddress) et si le ping marche (PingSucceeded). C’est toujours la 1re étape avant de travailler à distance.',
  schema: () => flow([['📡', 'Test-NetConnection', 'SRV-APP01'], ['📍', 'RemoteAddress', 'l’IP'], ['✅', 'PingSucceeded', 'True']], -1),
  kid: () => 'Avant d’agir sur un serveur à distance, on vérifie qu’il répond. Test-Connection envoie un ping. Test-NetConnection donne aussi son adresse IP et peut tester un service. Pas de réponse au ping ne veut pas toujours dire éteint : un pare-feu peut le bloquer.',
  compare: () => [
    ['📣', 'Test-Connection', 'Le ping de PowerShell.'],
    ['🌐', 'Test-NetConnection', 'Ping + adresse IP, et test d’un port avec -Port.'],
  ],
  paths: () => [PATH_PS, psPath('Tester', ['Test-NetConnection SRV-APP01'])],
  notes: () => ['Un pare-feu peut bloquer le ping alors que le serveur marche : ne conclus pas trop vite.'],
  sim(v, S) { const E = psWorld(v); E.computers.find((c) => c.host === 'SRV-APP01').ip = v.ip; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '📍 L’adresse', questions: [{ q: 'IP de SRV-APP01 :', a: [v.ip], ph: '192.168.…', why: v.ip }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, did('Teste SRV-APP01.', 'Test-NetConnection SRV-APP01', 'ps-remote', (e) => ['ping', 'port'].includes(e.action) && /srv-app01/i.test(e.computer) && e.ok), run('Lis son adresse IP (Test-NetConnection).', 'Test-NetConnection SRV-APP01', (e) => cmdIs(e, 'test-netconnection') && lineHas(e, /srv-app01/i)), exObj('q', 'Réponds.', (v) => v.ip)],
  lesson: () => ['Test-Connection = ping.', 'Test-NetConnection = IP + ping.'],
  flemme: () => 'Test-Connection, puis Test-NetConnection.',
});

// ========== 2. Tester un port ==========
const port = pmission({
  id: 'ps-z7-port', zone: 7, n: 2, minutes: 11,
  title: 'La bonne porte',
  words: ['port', 'winrm'],
  ticket: (v) => tk(v, CAT, 'Pourquoi le distant échoue sur SRV-IMP01 ?', 'Le serveur d’impression SRV-IMP01 répond au ping, mais la gestion à distance PowerShell échoue. Teste le port de WinRM (5985) sur SRV-IMP01, et aussi le partage de fichiers (445).', 'Tester un port avec Test-NetConnection -Port.', 'Le problème est localisé.'),
  intro: () => '🧭 L’adresse IP désigne le serveur, le PORT désigne un service sur ce serveur. 445 = partage de fichiers (SMB), 3389 = bureau à distance (RDP), 5985 = WinRM (PowerShell à distance). Test-NetConnection SRV-IMP01 -Port 5985 dit si le port est ouvert (TcpTestSucceeded : True).',
  schema: () => flow([['🏢', 'SRV-IMP01', 'l’immeuble'], ['🚪', '-Port 5985', 'la porte WinRM'], ['❓', 'TcpTestSucceeded', 'True / False']], -1),
  kid: () => 'Un serveur a une adresse IP, et chacun de ses services écoute sur un numéro de port. PowerShell à distance utilise le port 5985. Si le ping répond mais que ce port est fermé, le serveur marche, mais on ne peut pas le piloter à distance.',
  compare: () => [
    ['🌐', 'L’IP', 'Désigne le serveur.'],
    ['🔌', 'Le port', 'Désigne le service. 5985 = WinRM, le service de PowerShell à distance.'],
  ],
  paths: () => [PATH_PS, psPath('Tester les portes', ['Test-NetConnection SRV-IMP01 -Port 5985', 'Test-NetConnection SRV-IMP01 -Port 445'])],
  notes: () => ['5986 = WinRM chiffré (HTTPS).'],
  sim(v, S) { const E = psWorld(v); const c = E.computers.find((x) => x.host === 'SRV-IMP01'); c.ports = [135, 445, 3389]; c.winrm = false; return psSim(S, E, [
    { id: 'sort', kind: 'sort', title: '🚪 Quelle porte ?', cats: [{ id: '445', label: '445' }, { id: '3389', label: '3389' }, { id: '5985', label: '5985' }], items: [{ t: 'Partage de fichiers (SMB)', cat: '445', why: '445.' }, { t: 'Bureau à distance (RDP)', cat: '3389', why: '3389.' }, { t: 'PowerShell à distance (WinRM)', cat: '5985', why: '5985.' }] },
    { id: 'q', kind: 'ask', title: '🚪 Les résultats', questions: [{ q: 'Port 5985 ouvert ? (oui / non)', a: ['non', 'False'], ph: 'oui ou non', why: 'Non : TcpTestSucceeded False.' }, { q: 'Port 445 ouvert ? (oui / non)', a: ['oui', 'True'], ph: 'oui ou non', why: 'Oui.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [exObj('sort', 'Associe les portes.', '445 SMB, 3389 RDP, 5985 WinRM.'), openPs, did('Teste le port 5985 de SRV-IMP01.', 'Test-NetConnection SRV-IMP01 -Port 5985', 'ps-remote', (e) => e.action === 'port' && e.port === 5985 && /srv-imp01/i.test(e.computer)), did('Teste le port 445.', 'Test-NetConnection SRV-IMP01 -Port 445', 'ps-remote', (e) => e.action === 'port' && e.port === 445 && /srv-imp01/i.test(e.computer)), exObj('q', 'Réponds.', '5985 : non ; 445 : oui.')],
  lesson: () => ['IP = le serveur, port = le service.', 'Test-NetConnection -Port.', '5985 = WinRM.'],
  flemme: () => 'Test-NetConnection serveur -Port 5985',
});

// ========== 3. Invoke-Command ==========
const invoke = pmission({
  id: 'ps-z7-invoke', zone: 7, n: 3, minutes: 11,
  title: 'La télécommande',
  words: ['winrm'],
  variant: () => ({ st: pick(['Running', 'Stopped']) }),
  ticket: (v) => tk(v, CAT, 'Et le spouleur de SRV-FIC01 ?', 'Sans te déplacer ni ouvrir de bureau à distance : quel est l’état du service Spooler sur SRV-FIC01 ? Utilise Invoke-Command.', 'Lancer une commande sur un autre serveur.', 'L’état est connu.'),
  intro: () => '🧭 Invoke-Command lance des commandes SUR un autre ordinateur et rapporte le résultat : Invoke-Command -ComputerName SRV-FIC01 -ScriptBlock { Get-Service Spooler }. Le bloc { } est ce qui s’exécute là-bas. Le résultat a une colonne de plus : PSComputerName (d’où ça vient). Il faut WinRM actif sur la cible.',
  schema: () => flow([['🖥️', 'SRV-DC01', 'toi'], ['📨', 'Invoke-Command', '{ Get-Service … }'], ['🖥️', 'SRV-FIC01', 'exécute et répond']], -1),
  kid: () => 'Invoke-Command exécute une commande sur un autre ordinateur et renvoie le résultat ici. On l’utilise pour vérifier un service sur un serveur sans ouvrir de session dessus. Il faut être administrateur de la machine distante, et que l’accès à distance y soit activé.',
  compare: () => [
    ['🖥️', 'Invoke-Command', '-ComputerName dit sur quelle machine.'],
    ['{ }', 'Le ScriptBlock', 'Entre accolades : ce qui s’exécute là-bas.'],
  ],
  paths: () => [PATH_PS, psPath('À distance', ['Invoke-Command -ComputerName SRV-FIC01 -ScriptBlock { Get-Service Spooler }'])],
  notes: () => ['-ComputerName accepte plusieurs noms : la même commande sur 10 serveurs d’un coup.'],
  sim(v, S) { const E = psWorld(v); E.computers.find((c) => c.host === 'SRV-FIC01').services.find((s) => s.Name === 'Spooler').Status = v.st; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '📺 Là-bas', questions: [{ q: 'État de Spooler sur SRV-FIC01 :', a: [v.st, v.st === 'Running' ? 'démarré' : 'arrêté'], ph: 'Status', why: v.st }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-run' && cmdIs(e, 'get-service') && !cmdIs(e, 'invoke-command') && !st.cI) { st.cI = true; S.coach('Ça, c’est le Spooler de SRV-DC01 (ici). Pour SRV-FIC01 : Invoke-Command -ComputerName SRV-FIC01 -ScriptBlock { … }.'); } },
  objectives: [openPs, run('Lis l’état du Spooler de SRV-FIC01 à distance.', 'Invoke-Command -ComputerName SRV-FIC01 -ScriptBlock { Get-Service Spooler }', (e) => cmdIs(e, 'invoke-command') && e.out.some((x) => x.PSComputerName === 'SRV-FIC01' && x.Name === 'Spooler')), exObj('q', 'Réponds.', (v) => v.st)],
  lesson: () => ['Invoke-Command -ComputerName -ScriptBlock { }.', 'PSComputerName.'],
  flemme: () => 'Invoke-Command -ComputerName X -ScriptBlock { … }',
});

// ========== 4. Enter-PSSession ==========
const session = pmission({
  id: 'ps-z7-session', zone: 7, n: 4, minutes: 12,
  title: 'Entrer chez le voisin',
  words: ['winrm'],
  ticket: (v) => tk(v, CAT, 'Le logiciel de gestion est figé', 'Le service GestComSrv du logiciel de gestion est figé sur SRV-APP01. Ouvre une session PowerShell sur SRV-APP01, redémarre ce service, puis ressors proprement.', 'Travailler dans une session à distance.', 'Le logiciel de gestion repart.'),
  intro: () => '🧭 Enter-PSSession -ComputerName SRV-APP01 ouvre une session INTERACTIVE : l’invite devient [SRV-APP01]: PS …> et chaque commande tapée s’exécute là-bas. Quand on a fini : Exit-PSSession pour revenir chez soi. Pratique pour plusieurs commandes de suite sur UN serveur.',
  schema: () => flow([['🚪', 'Enter-PSSession', 'SRV-APP01'], ['⌨️', 'Les commandes', 'là-bas'], ['🏠', 'Exit-PSSession', 'retour']], -1),
  kid: () => 'Enter-PSSession ouvre une session PowerShell sur un autre ordinateur. Tout ce qu’on tape s’exécute là-bas, et son nom s’affiche entre crochets devant la ligne. On sort avec Exit-PSSession. Oublier de sortir, c’est lancer la commande suivante sur le mauvais serveur.',
  compare: () => [
    ['➡️', 'Enter-PSSession', '[SRV-APP01] s’affiche : on est sur ce serveur.'],
    ['⬅️', 'Exit-PSSession', 'Retour sur son propre PC.'],
  ],
  paths: () => [PATH_PS, psPath('La session', ['Enter-PSSession -ComputerName SRV-APP01', 'Restart-Service -Name GestComSrv', 'Exit-PSSession'])],
  notes: () => ['Regarde toujours l’invite : [SRV-APP01] devant = tu es sur le serveur distant ! Une erreur ici touche SON serveur.'],
  sim(v, S) { const E = psWorld(v); E.computers.find((c) => c.host === 'SRV-APP01').services.push({ __t: 'Service', Name: 'GestComSrv', DisplayName: 'Service du logiciel de gestion', Status: 'Running', StartType: 'Automatic' }); return psSim(S, E, [{ id: 'q', kind: 'choose', title: '🚪 L’invite', questions: [{ q: 'L’invite affiche « [SRV-APP01]: PS … ». Tu tapes Restart-Computer. Quel serveur redémarre ?', options: [{ t: 'SRV-APP01', ok: true, f: 'Oui : dans la session, tout se passe là-bas. Attention !' }, { t: 'SRV-DC01', f: 'Non : tu es encore sur le serveur distant.' }] }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-run' && e.err && /GestComSrv/i.test(e.line) && e.host === 'SRV-DC01') S.coach('GestComSrv n’existe pas ici : il est sur SRV-APP01. Entre d’abord : Enter-PSSession -ComputerName SRV-APP01.'); },
  objectives: [openPs, did('Entre sur SRV-APP01.', 'Enter-PSSession -ComputerName SRV-APP01', 'ps-remote', (e) => e.action === 'enter' && e.ok && e.computer === 'SRV-APP01'), did('Redémarre GestComSrv (là-bas).', 'Restart-Service -Name GestComSrv', 'ps-svc', (e) => e.action === 'restart' && e.name === 'GestComSrv' && e.host === 'SRV-APP01'), did('Ressors de la session.', 'Exit-PSSession', 'ps-remote', (e) => e.action === 'exit'), exObj('q', 'Réponds.', 'SRV-APP01.')],
  lesson: () => ['Enter-PSSession / Exit-PSSession.', 'Regarder l’invite.'],
  flemme: () => 'Enter-PSSession, travailler, Exit-PSSession.',
});

// ========== 5. Activer WinRM ==========
const winrm = pmission({
  id: 'ps-z7-winrm', zone: 7, n: 5, minutes: 11,
  title: 'Ouvrir la porte',
  words: ['winrm'],
  where: () => 'Le serveur SRV-IMP01 (salle serveur)',
  ticket: (v) => tk(v, CAT, 'Activer la gestion à distance', 'Tu es devant le serveur SRV-IMP01 (le serveur d’impression). La gestion à distance PowerShell n’y a jamais été activée. Active-la, puis vérifie que la porte 5985 est ouverte (sur localhost = cet ordinateur).', 'Activer WinRM avec Enable-PSRemoting.', 'SRV-IMP01 se gère à distance.'),
  intro: () => '🧭 Enable-PSRemoting -Force active WinRM sur l’ordinateur où on le tape : il démarre le service WinRM, le met en Automatique et ouvre le pare-feu sur le port 5985. Sur Windows Server récent, c’est activé par défaut ; sur un vieux serveur ou un PC, il faut le faire (ou par GPO pour tout le parc).',
  schema: () => flow([['🔒', 'WinRM fermé', ''], ['🔑', 'Enable-PSRemoting', '-Force'], ['🚪', 'Port 5985', 'ouvert']], -1),
  kid: () => 'WinRM est le service Windows qui accepte les commandes PowerShell à distance. Il est actif par défaut sur les serveurs récents, pas sur les PC. Enable-PSRemoting le démarre et ouvre le pare-feu. On l’active seulement si on en a besoin.',
  compare: () => [
    ['⚙️', 'Enable-PSRemoting', 'À lancer en administrateur, sur la machine à piloter.'],
  ],
  paths: () => [PATH_PS, psPath('Activer', ['Enable-PSRemoting -Force', 'Test-NetConnection localhost -Port 5985'])],
  notes: () => ['Pour tout le parc d’un coup : une GPO « Autoriser la gestion à distance via WinRM ».'],
  sim(v, S) { const E = psWorld(v); E.host = 'SRV-IMP01'; E.winrm = false; E.computers.push(srv('localhost', { ip: '127.0.0.1', ports: [135, 445, 3389] }), srv('SRV-DC01', { ip: '192.168.10.10' })); return psSim(S, E, [{ id: 'q', kind: 'choose', title: '🔔 Où ?', questions: [{ q: 'Enable-PSRemoting s’applique à :', options: [{ t: 'L’ordinateur où on le tape', ok: true, f: 'Oui : on le lance SUR la machine à ouvrir.' }, { t: 'Tous les ordinateurs du domaine', f: 'Non : pour tout le parc, c’est une GPO.' }] }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-remote' && e.action === 'enable') { const lh = st.E.computers.find((c) => c.host === 'localhost'); lh.ports.push(5985); } },
  objectives: [openPs, did('Active la gestion à distance.', 'Enable-PSRemoting -Force', 'ps-remote', (e) => e.action === 'enable'), did('Vérifie le port 5985 sur localhost.', 'Test-NetConnection localhost -Port 5985', 'ps-remote', (e) => e.action === 'port' && e.port === 5985 && e.ok), exObj('q', 'Réponds.', 'L’ordinateur où on le tape.')],
  lesson: () => ['Enable-PSRemoting -Force.', 'Sur la machine elle-même (ou GPO).'],
  flemme: () => 'Enable-PSRemoting -Force, sur la machine distante.',
});

// ========== 6. Boss : tous les serveurs ==========
const boss = pmission({
  id: 'ps-z7-boss', zone: 7, n: 6, minutes: 15, boss: true,
  title: 'La tournée des disques',
  words: ['winrm', 'boucle'],
  variant: () => { const hosts = shuffle(['SRV-FIC01', 'SRV-APP01', 'SRV-IMP01', 'SRV-SQL01']); const free = hosts.map(() => rint(15, 70)); const low = rint(0, 3); free[low] = rint(3, 9); return { hosts, free, low }; },
  ticket: (v) => tk(v, CAT, 'Quel serveur va manquer de place ?', 'Le directeur veut savoir, pour TOUS les serveurs de C:\\Scripts\\serveurs.txt, l’espace libre du disque C: en Go. Une seule commande, pas quatre ! Lequel est le plus juste ?', 'Une commande sur plusieurs serveurs.', 'Le rapport des disques est fait.'),
  intro: () => '🧭 Invoke-Command accepte une LISTE d’ordinateurs : -ComputerName (Get-Content C:\\Scripts\\serveurs.txt). Le même ScriptBlock s’exécute partout EN MÊME TEMPS, et chaque résultat porte son PSComputerName. Ajoute la colonne calculée en Go pour lire facilement.',
  schema: () => flow([['📄', 'serveurs.txt', '4 serveurs'], ['📨', 'Invoke-Command', '-ComputerName (liste)'], ['📋', 'PSComputerName + Go', '']], -1),
  kid: () => 'Invoke-Command accepte plusieurs ordinateurs à la fois. La même question part vers tous, et chaque réponse contient le nom du serveur. On contrôle ainsi les disques de tout le parc en une ligne. Un serveur éteint renvoie une erreur, les autres répondent quand même.',
  compare: () => [
    ['🖥️', 'Invoke-Command (liste)', 'PSComputerName indique qui a répondu.'],
  ],
  paths: () => [PATH_PS, psPath('La tournée', ["Invoke-Command -ComputerName (Get-Content C:\\Scripts\\serveurs.txt) -ScriptBlock { Get-CimInstance Win32_LogicalDisk } | Select-Object PSComputerName, DeviceID, @{n='Libre(Go)'; e={[int]($_.FreeSpace / 1GB)}}"])],
  notes: () => ['Sur 200 serveurs, cette commande prend quelques secondes : c’est tout l’intérêt de PowerShell.'],
  sim(v, S) { const E = psWorld(v); addFile(E, 'C:\\Scripts\\serveurs.txt', v.hosts.join('\n') + '\n', NOW - 9 * DAY); E.computers = v.hosts.map((h, i) => srv(h, { disks: [{ DeviceID: 'C:', Size: 100, FreeSpace: v.free[i] }] })); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '💽 Le rapport', questions: [{ q: 'Le serveur avec le moins de place sur C: :', a: [v.hosts[v.low]], ph: 'nom', why: `${v.hosts[v.low]} (${v.free[v.low]} Go).` }, { q: 'Combien de Go libres lui reste-t-il ?', a: [String(v.free[v.low])], ph: 'Go', why: String(v.free[v.low]) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Interroge tous les serveurs en une commande.', "Invoke-Command -ComputerName (Get-Content C:\\Scripts\\serveurs.txt) -ScriptBlock { Get-CimInstance Win32_LogicalDisk } | Select-Object PSComputerName, DeviceID, @{n='Libre(Go)'; e={[int]($_.FreeSpace / 1GB)}}", (e, v) => cmdIs(e, 'invoke-command') && new Set(e.out.map((x) => x.PSComputerName)).size === v.hosts.length, '-ComputerName (Get-Content C:\\Scripts\\serveurs.txt) -ScriptBlock { Get-CimInstance Win32_LogicalDisk }'), exObj('q', 'Réponds.', (v) => `${v.hosts[v.low]} ; ${v.free[v.low]}.`)],
  lesson: () => ['-ComputerName (liste).', 'Tout en parallèle.', 'PSComputerName.'],
  flemme: () => 'Invoke-Command -ComputerName A,B,C { … }',
});

export const PS_Z7 = [tester, port, invoke, session, winrm, boss];
