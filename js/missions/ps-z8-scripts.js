// Île PowerShell · Zone 8 · Les scripts : la stratégie d'exécution, écrire un script dans ISE, les paramètres,
// un script à paramètre fait maison, les scripts dans NinjaOne, et le boss « le script de l'audit ».
import { pick, rint, shuffle, flow, exObj, pmission, psWorld, psSim, openPs, openIse, psCoach, run, did, cmdIs, lineHas, addFile, readFile, tk, PATH_PS, psPath, NOW, DAY } from './ps-common.js';

const CAT = 'Scripts';
const PATH_ISE = { goal: 'Ouvrir l’éditeur de scripts', clic: ['⊞ Démarrer', 'Windows PowerShell ISE'], raccourci: ['⊞ Windows + R', 'powershell_ise', 'OK'] };
const INV = '# Inventaire rapide du serveur\n$os = Get-CimInstance Win32_OperatingSystem\n"Serveur : $env:COMPUTERNAME"\n"Système : $($os.Caption)"\n"Services arrêtés : $((Get-Service | Where-Object Status -eq Stopped).Count)"\n';

// ========== 1. La stratégie d'exécution ==========
const policy = pmission({
  id: 'ps-z8-policy', zone: 8, n: 1, minutes: 11,
  title: 'Le script interdit',
  words: ['script', 'ps1'],
  ticket: (v) => tk(v, CAT, 'Le script d’inventaire refuse de démarrer', 'Un collègue a déposé C:\\Scripts\\inventaire.ps1. Quand on le lance (.\\inventaire.ps1 depuis C:\\Scripts), un message rouge dit que « l’exécution de scripts est désactivée ». Lis la stratégie actuelle, passe-la en RemoteSigned, puis lance le script.', 'Comprendre et régler la stratégie d’exécution.', 'Le script d’inventaire tourne.'),
  intro: () => '🧭 Un script = un fichier .ps1 qui contient des commandes, lancées d’un coup. Par sécurité, Windows peut les bloquer : c’est la STRATÉGIE D’EXÉCUTION. Restricted = aucun script. RemoteSigned = les scripts écrits sur ce serveur passent ; ceux venus d’Internet doivent être signés (le bon réglage pour un serveur). Get-ExecutionPolicy la lit, Set-ExecutionPolicy RemoteSigned la change. Pour lancer un script du dossier courant : .\\nom.ps1 (le .\\ est obligatoire).',
  schema: () => flow([['🚫', 'Restricted', 'tout bloqué'], ['✏️', 'Set-ExecutionPolicy', 'RemoteSigned'], ['▶️', '.\\inventaire.ps1', '']], -1),
  kid: () => 'La stratégie d’exécution dit quels scripts Windows accepte de lancer. « Restricted » les refuse tous : c’est le réglage par défaut des PC. « RemoteSigned » accepte ceux créés sur place et demande une signature à ceux venus d’Internet. Elle évite des erreurs, elle n’arrête pas un pirate.',
  compare: () => [
    ['📜', 'La stratégie', 'Get-ExecutionPolicy pour lire, Set-ExecutionPolicy pour changer.'],
    ['🔏', 'Signé', 'Le script porte la signature numérique d’un éditeur de confiance.'],
  ],
  paths: () => [PATH_PS, psPath('Régler puis lancer', ['Get-ExecutionPolicy', 'Set-ExecutionPolicy RemoteSigned', 'cd C:\\Scripts', '.\\inventaire.ps1'])],
  notes: () => ['Unrestricted ou Bypass laissent tout passer : à éviter sur un serveur.', 'Sur un vrai serveur, Set-ExecutionPolicy demande une confirmation et des droits d’administrateur.'],
  sim(v, S) { const E = psWorld(v); E.policy = 'Restricted'; addFile(E, 'C:\\Scripts\\inventaire.ps1', INV, NOW - 3 * DAY); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🚪 Le videur', questions: [{ q: 'La stratégie au départ :', a: ['Restricted'], ph: 'nom', why: 'Restricted.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-run' && e.err && /n’est pas reconnu/.test(e.err) && /inventaire/i.test(e.line) && !st.cDot) { st.cDot = true; S.coach('Pour lancer un script du dossier courant, il faut .\\ devant : .\\inventaire.ps1 (et être dans C:\\Scripts).'); } if (e.type === 'ps-policy' && ['Unrestricted', 'Bypass'].includes(e.value)) S.coach(`${e.value} laisse passer TOUS les scripts : trop permissif pour un serveur. Préfère RemoteSigned.`); },
  objectives: [openPs, run('Lis la stratégie actuelle.', 'Get-ExecutionPolicy', (e) => cmdIs(e, 'get-executionpolicy')), did('Passe-la en RemoteSigned.', 'Set-ExecutionPolicy RemoteSigned', 'ps-policy', (e) => e.value === 'RemoteSigned'), did('Lance le script d’inventaire.', 'C:\\Scripts\\inventaire.ps1', 'ps-script', (e) => e.ok && /inventaire\.ps1$/i.test(e.path), 'cd C:\\Scripts puis .\\inventaire.ps1'), exObj('q', 'Réponds.', 'Restricted.')],
  lesson: () => ['Restricted bloque.', 'RemoteSigned pour un serveur.', '.\\script.ps1.'],
  flemme: () => 'Set-ExecutionPolicy RemoteSigned',
});

// ========== 2. Écrire un script dans ISE ==========
const ise = pmission({
  id: 'ps-z8-ise', zone: 8, n: 2, minutes: 13,
  title: 'Mon premier script',
  words: ['script', 'ps1'],
  ticket: (v) => tk(v, CAT, 'Un script de contrôle du matin', 'Écris un petit script C:\\Scripts\\controle.ps1 qui affiche : 1) les services arrêtés, 2) l’espace disque. Enregistre-le et exécute-le dans PowerShell ISE.', 'Écrire, enregistrer et lancer un script dans ISE.', 'Le script de contrôle existe.'),
  intro: () => '🧭 PowerShell ISE est l’ÉDITEUR de scripts livré avec Windows : on écrit en haut (une commande par ligne), on ENREGISTRE en .ps1, on lance avec F5 (« Exécuter le script ») et le résultat s’affiche en bas. Une ligne qui commence par # est un COMMENTAIRE (une note pour les humains, ignorée par PowerShell). Aujourd’hui on utilise aussi Visual Studio Code, mais ISE est sur tous les serveurs.',
  schema: () => flow([['✍️', 'Écrire', 'une commande par ligne'], ['💾', 'Enregistrer', 'controle.ps1'], ['▶️', 'F5', 'exécuter']], -1),
  kid: () => 'Un script est un fichier .ps1 qui contient des commandes PowerShell. On le relance quand on veut, et un collègue peut l’utiliser. Les lignes qui commencent par # sont des commentaires. Sans eux, on ne comprend plus son propre script six mois après.',
  compare: () => [
    ['📜', 'Le script', 'Un fichier texte en .ps1. On le lance avec .\\nom.ps1.'],
    ['#', 'Le commentaire', 'Ignoré par PowerShell, utile pour les humains.'],
  ],
  paths: () => [PATH_ISE, { goal: 'Le script', clic: ['Écrire les lignes', 'Fichier : C:\\Scripts\\controle.ps1', '💾 Enregistrer', '▶ Exécuter le script (F5)'], raccourci: ['Écrire les lignes', 'Fichier : C:\\Scripts\\controle.ps1', '💾 Enregistrer', 'F5'] }],
  notes: () => ['Un script = la même chose que taper les lignes une par une dans la console, mais réutilisable.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'sort', kind: 'sort', title: '📜 Dans un script', cats: [{ id: 'code', label: '⚙️ Exécuté' }, { id: 'com', label: '# Ignoré (commentaire)' }], items: [{ t: '# Contrôle du matin', cat: 'com', why: 'Commence par #.' }, { t: "Get-Service | Where-Object Status -eq 'Stopped'", cat: 'code', why: 'Une commande.' }, { t: '# Auteur : équipe technique', cat: 'com', why: 'Commence par #.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [exObj('sort', 'Range les lignes.', 'Les lignes en # sont des commentaires.'), openIse,
    { text: 'Écris le script (services arrêtés + disques) et enregistre-le en C:\\Scripts\\controle.ps1.', solution: "# Contrôle du matin\nGet-Service | Where-Object Status -eq 'Stopped'\nGet-CimInstance Win32_LogicalDisk", hints: ['Deux lignes : Get-Service | Where-Object … et Get-CimInstance Win32_LogicalDisk.', 'Le nom du fichier dans la case « Fichier », puis 💾 Enregistrer.'], done: (e) => e.type === 'ise-save' && e.ok && /^c:\\scripts\\controle\.ps1$/i.test(e.path) && /get-service/i.test(e.text) && /win32_logicaldisk/i.test(e.text) },
    { text: 'Exécute-le (F5).', solution: '▶ Exécuter le script (F5)', hints: ['Le bouton bleu « Exécuter le script (F5) ».', 'Le résultat s’affiche dans la partie du bas.'], done: (e) => e.type === 'ps-script' && e.ok && /controle\.ps1$/i.test(e.path) }],
  lesson: () => ['ISE : écrire, enregistrer, F5.', '# = commentaire.'],
  flemme: () => 'Fichier .ps1, commentaires avec #.',
});

// ========== 3. Les paramètres ==========
const param = pmission({
  id: 'ps-z8-param', zone: 8, n: 3, minutes: 11,
  title: 'Le script réglable',
  words: ['script', 'ps1'],
  variant: () => ({ srv: pick(['SRV-FIC01', 'SRV-APP01']) }),
  ticket: (v) => tk(v, CAT, 'Utiliser le script de diagnostic', `Le script C:\\Scripts\\diag.ps1 sert pour n’importe quel serveur : on lui donne le nom en PARAMÈTRE. Lis-le (Get-Content), puis lance-le pour ${v.srv}. Que dit la dernière ligne ?`, 'Lancer un script avec un paramètre.', 'Le diagnostic est fait.'),
  intro: () => '🧭 Un script devient RÉUTILISABLE avec param() en 1re ligne : param([string]$Serveur = "localhost"). Ensuite on le lance avec : .\\diag.ps1 -Serveur SRV-FIC01. Dans le script, $Serveur vaut alors SRV-FIC01. La valeur après = est celle par défaut, si on ne donne rien.',
  schema: () => flow([['📜', 'param($Serveur)', 'en haut du script'], ['⌨️', '.\\diag.ps1 -Serveur …', ''], ['🎯', 'Le script travaille', 'sur ce serveur']], -1),
  kid: () => 'Un paramètre permet de changer une valeur sans modifier le script. Par exemple, le nombre de jours à garder. On peut prévoir une valeur par défaut. Le bloc param doit être en haut du script, seulement précédé de commentaires, sinon il ne marche pas.',
  compare: () => [
    ['⚙️', 'Le paramètre', 'param([int]$Jours = 30)'],
    ['🔢', 'La valeur par défaut', 'Utilisée si on ne précise rien en lançant le script.'],
  ],
  paths: (v) => [PATH_PS, psPath('Lire puis lancer', ['Get-Content C:\\Scripts\\diag.ps1', `C:\\Scripts\\diag.ps1 -Serveur ${v.srv}`])],
  notes: () => ['[string] et [int] disent le type attendu : du texte ou un nombre.'],
  sim(v, S) { const E = psWorld(v); addFile(E, 'C:\\Scripts\\diag.ps1', '# Diagnostic rapide d’un serveur\nparam([string]$Serveur = "localhost")\n"Diagnostic de $Serveur"\n$ok = Test-Connection $Serveur -Count 1 -Quiet\nif ($ok) { "$Serveur répond : OK" } else { "$Serveur NE RÉPOND PAS" }\n', NOW - 12 * DAY); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🎛️ Le résultat', questions: [{ q: 'La dernière ligne affichée :', a: [`${v.srv} répond : OK`, `${v.srv} repond : OK`], ph: '…', why: `${v.srv} répond : OK` }, { q: 'La valeur par défaut de $Serveur :', a: ['localhost'], ph: 'valeur', why: 'localhost.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-script' && e.ok && /diag/i.test(e.path) && String(e.args?.serveur).toLowerCase() !== v.srv.toLowerCase()) S.coach(`Le script a tourné pour « ${e.args?.serveur} ». Donne le paramètre : -Serveur ${v.srv}.`); },
  objectives: [openPs, run('Lis le script.', 'Get-Content C:\\Scripts\\diag.ps1', (e) => cmdIs(e, 'get-content') && lineHas(e, /diag\.ps1/i)), did((v) => `Lance-le pour ${v.srv}.`, (v) => `C:\\Scripts\\diag.ps1 -Serveur ${v.srv}`, 'ps-script', (e, v) => e.ok && /diag\.ps1$/i.test(e.path) && String(e.args?.serveur).toLowerCase() === v.srv.toLowerCase(), 'cd C:\\Scripts puis .\\diag.ps1 -Serveur …'), exObj('q', 'Réponds.', (v) => `${v.srv} répond : OK ; localhost.`)],
  lesson: () => ['param() en haut.', '.\\script.ps1 -Nom valeur.'],
  flemme: () => 'param(…) en haut, puis .\\script.ps1 -Jours 7',
});

// ========== 4. Mon script à paramètre ==========
const maison = pmission({
  id: 'ps-z8-maison', zone: 8, n: 4, minutes: 15,
  title: 'L’outil de l’accueil',
  words: ['script', 'ps1', 'verrouillage'],
  ticket: (v) => tk(v, CAT, 'Un script pour déverrouiller', 'On déverrouille des comptes plusieurs fois par jour. Écris dans ISE un script C:\\Scripts\\deverrouiller.ps1 qui prend un paramètre $Login et déverrouille ce compte. Puis, depuis la console PowerShell, utilise-le pour le compte verrouillé du jour (cherche-le).', 'Écrire un script avec param() et l’utiliser.', 'L’outil existe et a servi.'),
  intro: () => '🧭 On assemble : 1re ligne param([string]$Login), 2e ligne Unlock-ADAccount -Identity $Login, et une 3e pour le compte rendu : "Compte $Login déverrouillé". On enregistre dans ISE, puis dans la console : Search-ADAccount -LockedOut pour trouver le login, et C:\\Scripts\\deverrouiller.ps1 -Login <login>.',
  schema: () => flow([['✍️', 'param([string]$Login)', ''], ['🔓', 'Unlock-ADAccount', '-Identity $Login'], ['▶️', '.\\deverrouiller.ps1', '-Login …']], -1),
  kid: () => 'Quand on tape souvent les mêmes commandes, on en fait un script pour l’équipe. Un nom clair, un paramètre, un résultat lisible. L’accueil peut alors l’utiliser sans connaître PowerShell.',
  compare: () => [
    ['📜', 'Ton script', 'Testé, commenté, rangé dans le dossier de l’équipe.'],
  ],
  paths: () => [PATH_ISE, { goal: 'Écrire puis utiliser', clic: ['ISE : param([string]$Login)', 'Unlock-ADAccount -Identity $Login', '💾 C:\\Scripts\\deverrouiller.ps1', 'Console : Search-ADAccount -LockedOut', 'C:\\Scripts\\deverrouiller.ps1 -Login …'], raccourci: ['powershell_ise : écrire', '💾 Enregistrer', 'powershell : Search-ADAccount -LockedOut', 'C:\\Scripts\\deverrouiller.ps1 -Login …'] }],
  notes: () => ['Dans NinjaOne, ce genre de script peut être mis à disposition des techniciens N1 avec un champ « Login » à remplir.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🔧 Le compte du jour', questions: [{ q: 'Le login déverrouillé avec ton script :', a: [E.odd.lock.SamAccountName], ph: 'login', why: E.odd.lock.SamAccountName }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ise-save' && e.ok && /deverrouiller/i.test(e.path) && !/param\s*\(/i.test(e.text)) S.coach('Il manque la ligne param([string]$Login) tout en haut.'); if (e.type === 'ps-ad' && e.action === 'unlock' && !st.E.inScript) S.coach('Le compte est déverrouillé… mais pas avec ton script. Lance C:\\Scripts\\deverrouiller.ps1 -Login …'); },
  objectives: [openIse,
    { text: 'Écris le script (param + Unlock-ADAccount) et enregistre-le en C:\\Scripts\\deverrouiller.ps1.', solution: 'param([string]$Login)\nUnlock-ADAccount -Identity $Login\n"Compte $Login déverrouillé"', hints: ['1re ligne : param([string]$Login). 2e : Unlock-ADAccount -Identity $Login.', 'Fichier : C:\\Scripts\\deverrouiller.ps1 puis 💾 Enregistrer.'], done: (e) => e.type === 'ise-save' && e.ok && /^c:\\scripts\\deverrouiller\.ps1$/i.test(e.path) && /param\s*\(/i.test(e.text) && /unlock-adaccount/i.test(e.text) && /\$login/i.test(e.text) },
    openPs,
    did('Utilise ton script pour le compte verrouillé.', (v) => 'C:\\Scripts\\deverrouiller.ps1 -Login <login trouvé>', 'ps-script', (e, v, st) => e.ok && /deverrouiller\.ps1$/i.test(e.path) && !st.E.odd.lock.LockedOut && String(e.args?.login).toLowerCase() === st.E.odd.lock.SamAccountName.toLowerCase(), 'Search-ADAccount -LockedOut donne le login, puis C:\\Scripts\\deverrouiller.ps1 -Login …'), exObj('q', 'Réponds.', 'Le login trouvé.')],
  lesson: () => ['param + commande = un outil.', 'Réutilisable par toute l’équipe.'],
  flemme: () => 'Un script clair, un paramètre, un résultat lisible.',
});

// ========== 5. NinjaOne ==========
const ninja = pmission({
  id: 'ps-z8-ninja', zone: 8, n: 5, minutes: 12,
  title: 'Le script sur tout le parc',
  words: ['script', 'rmm'],
  variant: () => ({ ages: shuffle([2, 5, 9, 12, 20, 31, 45, 60]).slice(0, rint(5, 8)) }),
  ticket: (v) => tk(v, CAT, 'Tester avant NinjaOne', 'On veut ajouter le script C:\\Scripts\\nettoyage.ps1 dans la bibliothèque de scripts NinjaOne, pour qu’il tourne chaque nuit sur tous les serveurs. D’abord, TESTE-le ici à la main avec -Jours 7. Combien de fichiers temporaires a-t-il supprimés ?', 'Tester un script avant de l’automatiser.', 'Le script est validé pour NinjaOne.'),
  intro: () => '🧭 Dans un RMM comme NinjaOne, on peut mettre ses scripts PowerShell dans une BIBLIOTHÈQUE, puis les lancer sur 1 ou 500 ordinateurs, à la main ou PLANIFIÉS (chaque nuit), avec des paramètres. Règle d’or : on TESTE d’abord le script à la main sur UNE machine. Un script raté lancé sur tout le parc… fait des dégâts partout.',
  schema: () => flow([['🧪', 'Tester ici', '1 serveur'], ['📚', 'Bibliothèque NinjaOne', ''], ['🌙', 'Planifier', 'tout le parc']], -1),
  kid: () => 'NinjaOne peut lancer un script sur tous les PC. Une erreur y est donc multipliée par le nombre de machines. On teste d’abord à la main sur une seule, on lit le résultat, puis on l’ajoute à la bibliothèque.',
  compare: () => [
    ['🧪', 'Le test', 'Une machine, avec le vrai paramètre.'],
    ['📚', 'La bibliothèque NinjaOne', 'Les scripts validés, à lancer ou à planifier.'],
  ],
  paths: () => [PATH_PS, psPath('Lire puis tester', ['Get-Content C:\\Scripts\\nettoyage.ps1', 'C:\\Scripts\\nettoyage.ps1 -Jours 7'])],
  notes: () => ['Dans NinjaOne, un script s’exécute en tant que SYSTEM : il a tous les droits sur la machine.'],
  sim(v, S) { const E = psWorld(v); v.ages.forEach((a, i) => addFile(E, `C:\\Temp\\tmp-${i + 1}.tmp`, 'x'.repeat(500), NOW - a * DAY)); addFile(E, 'C:\\Scripts\\nettoyage.ps1', '# Supprime les fichiers temporaires plus vieux que $Jours jours\nparam([int]$Jours = 30)\n$limite = (Get-Date).AddDays(-$Jours)\n$vieux = Get-ChildItem C:\\Temp -Filter *.tmp | Where-Object { $_.LastWriteTime -lt $limite }\n$vieux | Remove-Item\n"$($vieux.Count) fichier(s) supprimé(s)"\n', NOW - 20 * DAY); const n = v.ages.filter((a) => a > 7).length; return psSim(S, E, [
    { id: 'sort', kind: 'sort', title: '📚 NinjaOne ou à la main ?', cats: [{ id: 'auto', label: '🌙 Script planifié NinjaOne' }, { id: 'hand', label: '🧑‍🔧 À la main, une fois' }], items: [{ t: 'Nettoyer les fichiers temporaires chaque nuit', cat: 'auto', why: 'Répétitif : on automatise.' }, { t: 'Débloquer le compte d’un utilisateur au téléphone', cat: 'hand', why: 'Ponctuel.' }, { t: 'Vérifier l’espace disque de tous les serveurs chaque matin', cat: 'auto', why: 'Répétitif, sur tout le parc.' }] },
    { id: 'q', kind: 'ask', title: '🧪 Le test', questions: [{ q: 'Fichiers supprimés avec -Jours 7 :', a: [String(n)], ph: 'nombre', why: String(n) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-script' && e.ok && /nettoyage/i.test(e.path) && Number(e.args?.jours) !== 7) S.coach(`Le script a tourné avec -Jours ${e.args?.jours}. Le ticket demande -Jours 7.`); },
  objectives: [exObj('sort', 'Range les tâches.', 'Répétitif = NinjaOne ; ponctuel = à la main.'), openPs, run('Lis le script avant de le lancer.', 'Get-Content C:\\Scripts\\nettoyage.ps1', (e) => cmdIs(e, 'get-content') && lineHas(e, /nettoyage/i)), did('Teste-le avec -Jours 7.', 'C:\\Scripts\\nettoyage.ps1 -Jours 7', 'ps-script', (e) => e.ok && /nettoyage\.ps1$/i.test(e.path) && Number(e.args?.jours) === 7), exObj('q', 'Réponds.', 'Le nombre affiché par le script.')],
  lesson: () => ['Bibliothèque de scripts NinjaOne.', 'Toujours tester sur une machine d’abord.'],
  flemme: () => 'Tester sur une machine, puis déployer.',
});

// ========== 6. Boss : le script de l'audit ==========
const boss = pmission({
  id: 'ps-z8-boss', zone: 8, n: 6, minutes: 18, boss: true,
  title: 'Le script de l’audit',
  words: ['script', 'ps1', 'csv', 'ad'],
  ticket: (v) => tk(v, CAT, 'Un script pour l’audit mensuel', 'L’auditeur veut, chaque mois : la liste des comptes inactifs depuis $Jours jours (90 par défaut) dans C:\\Temp\\inactifs.csv, puis ces comptes désactivés. Écris C:\\Scripts\\audit.ps1 dans ISE (avec param), enregistre-le, et exécute-le.', 'Écrire un script complet : param, AD, CSV, action.', 'L’audit est automatisé.'),
  intro: () => '🧭 Tout ce que tu as appris dans un seul script :\nparam([int]$Jours = 90)\n$liste = Search-ADAccount -AccountInactive -TimeSpan $Jours -UsersOnly\n$liste | Select-Object Name, SamAccountName, LastLogonDate | Export-Csv C:\\Temp\\inactifs.csv -NoTypeInformation -Delimiter \';\'\n$liste | Disable-ADAccount\n"$($liste.Count) compte(s) désactivé(s)"\nOn exporte AVANT de désactiver : on garde la trace de ce qu’on a fait.',
  schema: () => flow([['🎛️', 'param($Jours)', ''], ['👻', 'Search-ADAccount', ''], ['📤', 'Export-Csv', 'la trace'], ['⛔', 'Disable-ADAccount', '']], -1),
  kid: () => 'Un script d’audit cherche les comptes inactifs, enregistre la liste dans un fichier, puis les désactive. Planifié chaque mois, il fait ce contrôle à la place du technicien. Le fichier garde la trace de ce qui a été fait.',
  compare: () => [
    ['📜', 'Le script', 'Un paramètre, une recherche, un export, une action.'],
    ['📤', 'Le CSV', 'La liste des comptes traités : la preuve en cas de question.'],
  ],
  paths: () => [PATH_ISE, { goal: 'Le script de l’audit', clic: ['Écrire les 5 lignes', 'Fichier : C:\\Scripts\\audit.ps1', '💾 Enregistrer', '▶ Exécuter (F5)'], raccourci: ['Écrire les 5 lignes', 'Fichier : C:\\Scripts\\audit.ps1', '💾 Enregistrer', 'F5'] }],
  notes: () => ['Ce script pourra ensuite aller dans la bibliothèque NinjaOne, planifié le 1er de chaque mois.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'choose', title: '📤 Dans quel ordre ?', questions: [{ q: 'Pourquoi exporter le CSV AVANT de désactiver ?', options: [{ t: 'Pour garder la trace de ce qui a été fait', ok: true, f: 'Oui : l’auditeur veut la liste, et on peut réactiver si erreur.' }, { t: 'Parce qu’Export-Csv est plus rapide', f: 'Non, c’est une question de trace.' }] }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ise-save' && e.ok && /audit/i.test(e.path) && !/param\s*\(/i.test(e.text)) S.coach('Le ticket demande un paramètre : param([int]$Jours = 90) tout en haut.'); },
  objectives: [openIse,
    { text: 'Écris le script (param, recherche, Export-Csv, Disable) et enregistre-le en C:\\Scripts\\audit.ps1.', solution: "param([int]$Jours = 90)\n$liste = Search-ADAccount -AccountInactive -TimeSpan $Jours -UsersOnly\n$liste | Select-Object Name, SamAccountName, LastLogonDate | Export-Csv C:\\Temp\\inactifs.csv -NoTypeInformation -Delimiter ';'\n$liste | Disable-ADAccount\n\"$($liste.Count) compte(s) désactivé(s)\"", hints: ['L’intro de la fiche contient le script complet, ligne par ligne.', 'N’oublie pas param([int]$Jours = 90) en 1re ligne.'], done: (e) => e.type === 'ise-save' && e.ok && /^c:\\scripts\\audit\.ps1$/i.test(e.path) && /param\s*\(/i.test(e.text) && /search-adaccount/i.test(e.text) && /export-csv/i.test(e.text) && /disable-adaccount/i.test(e.text) },
    { text: 'Exécute-le.', solution: '▶ Exécuter le script (F5)', hints: ['Le bouton bleu « Exécuter le script (F5) ».', 'Si un message rouge apparaît, lis-le et corrige la ligne.'], done: (e, v, st) => e.type === 'ps-script' && e.ok && /audit\.ps1$/i.test(e.path) && !st.E.odd.old.Enabled && (readFile(st.E, 'C:\\Temp\\inactifs.csv') || '').includes(st.E.odd.old.SamAccountName) }, exObj('q', 'Réponds.', 'La trace.')],
  lesson: () => ['Un script complet : param, chercher, tracer, agir.', 'Exporter avant d’agir.'],
  flemme: () => 'param, chercher, Export-Csv, désactiver.',
});

export const PS_Z8 = [policy, ise, param, maison, ninja, boss];
