// Île PowerShell · Zone 0 · Les bases : ouvrir PowerShell, le verbe-nom, des objets (pas du texte), les alias,
// les messages rouges, et le boss « premier état des lieux du serveur ».
import { pick, rint, flow, exObj, pmission, psWorld, psSim, openPs, psCoach, run, cmdIs, lineHas, addFile, tk, PATH_PS, psPath, NOW, DAY } from './ps-common.js';

const CAT = 'Les bases';
const stopSome = (E, names) => { for (const s of E.services) if (names.includes(s.Name)) s.Status = 'Stopped'; };

// ========== 1. Ouvrir PowerShell ==========
const ouvrir = pmission({
  id: 'ps-z0-ouvrir', zone: 0, n: 1, minutes: 8,
  title: 'La fenêtre bleue',
  words: ['powershell', 'cmdlet'],
  ticket: (v) => tk(v, CAT, 'Premier jour sur le serveur', 'Bienvenue ! Pour commencer : ouvre PowerShell sur le serveur et dis-moi le nom exact de cet ordinateur et la date qu’il affiche. On vérifiera qu’il est à l’heure.', 'Ouvrir PowerShell, lire le nom du serveur.', 'Tu sais ouvrir PowerShell.'),
  intro: () => '🧭 PowerShell, c’est la « fenêtre bleue » où l’on TAPE des ordres à Windows au lieu de cliquer. Chaque ordre s’appelle une cmdlet (« commande-lette »). Avantage : on peut refaire la même chose sur 100 comptes ou 50 serveurs en une ligne. Pour commencer : hostname (le nom de l’ordinateur) et Get-Date (la date).',
  schema: () => flow([['⌨️', 'Tu tapes', 'Get-Date'], ['⚙️', 'PowerShell exécute', ''], ['📋', 'Il répond', 'en dessous']], -1),
  kid: () => 'PowerShell est une fenêtre de Windows où l’on tape des commandes. Ce qu’on fait en vingt clics tient en une ligne, et on peut la relancer sur 100 PC. On l’ouvre depuis le menu Démarrer. Certaines commandes demandent de l’ouvrir en administrateur.',
  compare: () => [
    ['🖱️', 'Cliquer', 'Pratique une fois, long à répéter.'],
    ['⌨️', 'PowerShell', 'Une ligne à garder, à relancer, à partager. Panne typique : « Accès refusé » si la fenêtre n’est pas en administrateur.'],
  ],
  paths: () => [PATH_PS, psPath('Nom et date', ['hostname', 'Get-Date'])],
  notes: () => ['Windows Server 2022 a Windows PowerShell 5.1. PowerShell 7 (pwsh) existe aussi : les commandes de base sont les mêmes.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🔎 Ce que dit PowerShell', questions: [{ q: 'Le nom exact du serveur :', a: ['SRV-DC01', 'srv-dc01'], ph: 'hostname', why: 'hostname répond SRV-DC01.' }, { q: 'L’année affichée par Get-Date :', a: [String(new Date(NOW).getFullYear())], ph: 'année', why: `Get-Date affiche ${new Date(NOW).getFullYear()}.` }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Tape hostname pour lire le nom du serveur.', 'hostname', (e) => cmdIs(e, 'hostname') || lineHas(e, /\$env:computername/i)), run('Tape Get-Date.', 'Get-Date', (e) => cmdIs(e, 'get-date')), exObj('q', 'Réponds avec ce que tu as lu.', 'SRV-DC01 et l’année affichée.')],
  lesson: () => ['PowerShell = taper des ordres.', 'Une commande = une cmdlet.', 'hostname, Get-Date.'],
  flemme: () => 'Démarrer › PowerShell. Une ligne au lieu de vingt clics.',
});

// ========== 2. Verbe-Nom ==========
const verbe = pmission({
  id: 'ps-z0-verbe', zone: 0, n: 2, minutes: 9,
  title: 'Verbe-Nom',
  words: ['cmdlet'],
  variant: () => ({ off: pick(['BITS', 'wuauserv']) }),
  ticket: (v) => tk(v, CAT, 'Un service est-il arrêté ?', `On pense que le service ${v.off} est arrêté sur SRV-DC01. Vérifie avec PowerShell et dis-moi son état.`, 'Lire l’état d’un service.', 'Tu sais lire un service.'),
  intro: () => '🧭 Toutes les cmdlets suivent la même règle : VERBE-NOM. Le verbe dit l’action (Get = lire, Set = changer, New = créer, Remove = supprimer, Start/Stop = démarrer/arrêter). Le nom dit sur quoi (Service, Process, ADUser…). Donc pour LIRE les SERVICES : Get-Service. Pour un seul : Get-Service -Name Spooler.',
  schema: () => flow([['🔤', 'Get', 'le verbe'], ['➖', '-', ''], ['📦', 'Service', 'le nom']], -1),
  kid: () => 'Une commande PowerShell s’écrit toujours Verbe-Nom, avec un tiret. Le verbe dit l’action, le nom dit sur quoi. Get-Service affiche les services, Restart-Service en redémarre un. Avec cette règle, on devine beaucoup de commandes.',
  compare: () => [
    ['🔤', 'Le verbe', 'L’action : Get (lire), Set (modifier), New (créer), Remove (supprimer).'],
    ['📦', 'Le nom', 'L’élément visé : Service, Process, ADUser. Toujours au singulier.'],
  ],
  paths: (v) => [PATH_PS, psPath('L’état d’un service', [`Get-Service -Name ${v.off}`])],
  notes: () => ['Les majuscules ne comptent pas : get-service marche aussi.', 'Les paramètres commencent par un tiret : -Name.'],
  sim(v, S) { const E = psWorld(v); const s = E.services.find((x) => x.Name === v.off); s.Status = 'Stopped'; return psSim(S, E, [
    { id: 'sort', kind: 'sort', title: '🔤 Que fait le verbe ?', cats: [{ id: 'read', label: '👀 Lire' }, { id: 'change', label: '✏️ Changer / créer' }], items: [{ t: 'Get-Service', cat: 'read', why: 'Get = lire.' }, { t: 'Set-Service', cat: 'change', why: 'Set = changer.' }, { t: 'New-ADUser', cat: 'change', why: 'New = créer.' }, { t: 'Get-Process', cat: 'read', why: 'Get = lire.' }, { t: 'Remove-Item', cat: 'change', why: 'Remove = supprimer.' }] },
    { id: 'q', kind: 'ask', title: '🔎 Le service', questions: [{ q: `État du service ${v.off} (Running / Stopped) :`, a: ['Stopped', 'arrêté', 'arrete'], ph: 'Status', why: 'Stopped = arrêté.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [exObj('sort', 'Range les verbes.', 'Get = lire ; Set, New, Remove = changer.'), openPs, run((v) => `Affiche le service ${v.off} avec Get-Service.`, (v) => `Get-Service -Name ${v.off}`, (e, v) => cmdIs(e, 'get-service') && e.out.some((x) => x.Name === v.off)), exObj('q', 'Réponds.', 'Stopped.')],
  lesson: () => ['Verbe-Nom.', 'Get lit, Set change, New crée.', 'Get-Service -Name …'],
  flemme: () => 'Verbe-Nom : l’action, puis l’élément visé.',
});

// ========== 3. Des objets, pas du texte ==========
const objets = pmission({
  id: 'ps-z0-objets', zone: 0, n: 3, minutes: 10,
  title: 'Des boîtes, pas des phrases',
  words: ['objetps'],
  variant: () => ({ svc: pick([['W32Time', 'Temps Windows'], ['LanmanServer', 'Serveur'], ['EventLog', 'Journal d’événements Windows']]) }),
  ticket: (v) => tk(v, CAT, 'Le nom complet d’un service', `Dans la doc, on parle du service « ${v.svc[0]} ». Quel est son nom affiché (DisplayName) et son type de démarrage (StartType) ?`, 'Voir toutes les propriétés d’un objet.', 'Tu as lu les propriétés.'),
  intro: () => '🧭 PowerShell ne renvoie pas du texte, mais des OBJETS, chacun avec ses informations (des PROPRIÉTÉS). Un service a un Name, un DisplayName, un Status, un StartType… Le tableau affiché n’en montre que quelques-unes. Pour TOUT voir : Get-Service -Name W32Time | Format-List * (le | envoie l’objet à la commande suivante).',
  schema: () => flow([['📦', 'Un objet', 'Service'], ['🏷️', 'Des propriétés', 'Name, Status, StartType…'], ['📋', 'Format-List *', 'tout afficher']], -1),
  kid: () => 'PowerShell ne renvoie pas du simple texte, mais des objets. Un objet a des propriétés : un service a un nom, un état, un type de démarrage. L’écran n’en montre que quelques-unes. Si une information semble manquer, on demande à tout afficher.',
  compare: () => [
    ['📦', 'L’objet', 'Un élément complet : un service, un compte, un fichier.'],
    ['🏷️', 'Une propriété', 'Une information de l’objet : Status, Name, StartType.'],
    ['📋', 'Format-List *', 'Affiche toutes les propriétés.'],
  ],
  paths: (v) => [PATH_PS, psPath('Toutes les propriétés', [`Get-Service -Name ${v.svc[0]} | Format-List *`])],
  notes: () => ['Format-List (fl) = en liste ; Format-Table (ft) = en tableau.', 'Le | s’appelle le pipeline : il envoie le résultat à la commande suivante.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🏷️ Les propriétés', questions: [{ q: `DisplayName de ${v.svc[0]} :`, a: [v.svc[1], v.svc[1].replace('’', "'")], ph: 'DisplayName', why: v.svc[1] }, { q: 'Son StartType :', a: ['Automatic', 'automatique'], ph: 'StartType', why: 'Automatic.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run((v) => `Affiche toutes les propriétés de ${v.svc[0]} (| Format-List *).`, (v) => `Get-Service -Name ${v.svc[0]} | Format-List *`, (e, v) => cmdIs(e, 'get-service', 'format-list') && lineHas(e, new RegExp(v.svc[0], 'i'))), exObj('q', 'Réponds.', (v) => `${v.svc[1]}, Automatic.`)],
  lesson: () => ['Un objet a des propriétés.', '| envoie à la suite.', 'Format-List * montre tout.'],
  flemme: () => 'Un objet a des propriétés. Format-List * les montre toutes.',
});

// ========== 4. Les alias ==========
const alias = pmission({
  id: 'ps-z0-alias', zone: 0, n: 4, minutes: 9,
  title: 'Les surnoms',
  words: ['aliasps'],
  variant: () => ({ n: rint(2, 4) }),
  ticket: (v) => tk(v, CAT, 'Qu’y a-t-il dans C:\\Scripts ?', 'Va dans le dossier C:\\Scripts et liste ce qu’il contient. Tu peux utiliser les vieilles commandes cd et dir : elles marchent dans PowerShell. Combien de fichiers ?', 'Utiliser cd et dir, découvrir les alias.', 'Tu connais les alias.'),
  intro: () => '🧭 Les vieilles commandes (cd, dir, cls, copy…) marchent dans PowerShell, car ce sont des ALIAS : des surnoms des vraies cmdlets. dir = Get-ChildItem (lister), cd = Set-Location (aller dans un dossier), cls = Clear-Host. Get-Alias dir dit qui se cache derrière. Dans un script, on écrit plutôt le vrai nom : c’est plus clair.',
  schema: () => flow([['🏷️', 'dir', 'l’alias'], ['➡️', '', ''], ['📛', 'Get-ChildItem', 'le vrai nom']], -1),
  kid: () => 'Un alias est un nom court pour une commande. dir et ls lancent tous les deux Get-ChildItem. C’est pratique au clavier. Dans un script, on écrit la commande complète, pour que les collègues la comprennent.',
  compare: () => [
    ['🏷️', 'L’alias', 'Nom court : dir, ls, cd.'],
    ['⌨️', 'La cmdlet', 'Le vrai nom de la commande PowerShell : Get-ChildItem, Set-Location.'],
  ],
  paths: () => [PATH_PS, psPath('Lister un dossier', ['cd C:\\Scripts', 'dir', 'Get-Alias dir'])],
  notes: () => ['ls marche aussi (alias de Get-ChildItem), pour ceux qui viennent de Linux.'],
  sim(v, S) { const E = psWorld(v); const names = ['inventaire.ps1', 'sauvegarde.ps1', 'liste-postes.csv', 'notes.txt'].slice(0, v.n); names.forEach((n, i) => addFile(E, `C:\\Scripts\\${n}`, 'x'.repeat(200 + i * 50), NOW - (i + 2) * DAY)); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🏷️ Les surnoms', questions: [{ q: 'Combien de fichiers dans C:\\Scripts ?', a: [String(v.n + 1)], ph: 'nombre', why: `${v.n + 1} fichiers.` }, { q: 'dir est l’alias de quelle cmdlet ?', a: ['Get-ChildItem'], ph: 'Verbe-Nom', why: 'Get-ChildItem.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Va dans C:\\Scripts (cd).', 'cd C:\\Scripts', (e, v, st) => cmdIs(e, 'set-location') && /^c:\\scripts$/i.test(st.E.cwd)), run('Liste le dossier (dir).', 'dir', (e, v, st) => cmdIs(e, 'get-childitem') && e.out.some((x) => /serveurs\.txt/i.test(x.Name || ''))), run('Demande qui se cache derrière dir : Get-Alias dir.', 'Get-Alias dir', (e) => cmdIs(e, 'get-alias')), exObj('q', 'Réponds.', (v) => `${v.n + 1} ; Get-ChildItem.`)],
  lesson: () => ['Alias = nom court d’une commande.', 'dir = Get-ChildItem, cd = Set-Location.', 'Get-Alias.'],
  flemme: () => 'dir = ls = Get-ChildItem. Get-Alias donne le vrai nom.',
});

// ========== 5. Le message rouge ==========
const rouge = pmission({
  id: 'ps-z0-rouge', zone: 0, n: 5, minutes: 9,
  title: 'Le message rouge',
  words: ['cmdlet'],
  ticket: (v) => tk(v, CAT, 'PowerShell me dit non', 'Un collègue a tapé « Get-Servise -Name Spooler » et a eu un gros message rouge. Il a cru que le serveur était cassé ! Refais son erreur, lis le message, puis tape la bonne commande.', 'Lire un message d’erreur et corriger.', 'Tu n’as plus peur du rouge.'),
  intro: () => '🧭 Un message rouge, ce n’est PAS une panne : c’est PowerShell qui explique ce qui ne va pas. « n’est pas reconnu » = la commande est mal écrite (faute de frappe). « impossible de trouver » = le nom après -Name n’existe pas. On lit, on corrige, on recommence. Astuce : la flèche ↑ du clavier rappelle la commande précédente pour la corriger.',
  schema: () => flow([['🟥', 'Message rouge', ''], ['👀', 'Lire', 'la 1re ligne'], ['✏️', 'Corriger', '']], -1),
  kid: () => 'Un message rouge veut dire que la commande a échoué, pas que le PC est abîmé. Il donne la raison : faute de frappe, droit manquant, élément introuvable. On lit la première ligne et on corrige.',
  compare: () => [
    ['🟥', 'L’erreur', '« n’est pas reconnu » = nom mal écrit. « Accès refusé » = ouvrir en administrateur. « Impossible de trouver » = l’élément n’existe pas.'],
  ],
  paths: () => [PATH_PS, psPath('Se tromper puis corriger', ['Get-Servise -Name Spooler', 'Get-Service -Name Spooler'])],
  notes: () => ['Copie le message d’erreur dans le ticket : il aide beaucoup le collègue qui reprend.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'choose', title: '🟥 Que dit le message ?', questions: [{ q: '« Le terme Get-Servise n’est pas reconnu… » veut dire :', options: [{ t: 'La commande est mal écrite', ok: true, f: 'Oui : Servise au lieu de Service.' }, { t: 'Le serveur est en panne', f: 'Non : PowerShell marche, il ne connaît juste pas ce mot.' }, { t: 'Le service Spooler est arrêté', f: 'Non : la commande n’a même pas été lancée.' }] }, { q: '« Impossible de trouver un service assorti du nom Spoler » veut dire :', options: [{ t: 'Le nom après -Name n’existe pas (faute)', ok: true, f: 'Oui : Spoler au lieu de Spooler.' }, { t: 'Il faut redémarrer le serveur', f: 'Non, il faut corriger le nom.' }] }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-run' && e.err) st.red = true; },
  objectives: [openPs, { text: 'Tape la commande du collègue (avec la faute) et lis le message rouge.', solution: 'Get-Servise -Name Spooler', hints: ['Écris exactement Get-Servise (avec un s).', 'Le message rouge est voulu ici : c’est l’exercice.'], done: (e) => e.type === 'ps-run' && !!e.err && /servi/i.test(e.line) },
    run('Tape la bonne commande.', 'Get-Service -Name Spooler', (e, v, st) => st.red && cmdIs(e, 'get-service') && e.out.some((x) => x.Name === 'Spooler')), exObj('q', 'Réponds aux questions.', 'Mal écrite ; le nom n’existe pas.')],
  lesson: () => ['Le rouge explique.', 'Lire la 1re ligne.', '↑ pour corriger.'],
  flemme: () => 'Lire la première ligne rouge.',
});

// ========== 6. Boss : l'état des lieux ==========
const boss = pmission({
  id: 'ps-z0-boss', zone: 0, n: 6, minutes: 13, boss: true,
  title: 'L’état des lieux',
  words: ['powershell', 'cmdlet', 'aliasps'],
  variant: () => ({ off: pick(['BITS', 'wuauserv', 'Spooler']), n: rint(3, 6) }),
  ticket: (v) => tk(v, CAT, 'État des lieux de SRV-DC01', `Pour la fiche du serveur, j’ai besoin de 3 infos : 1) son nom exact, 2) l’état du service ${v.off}, 3) le nombre d’éléments dans C:\\Logs. Tout en PowerShell, merci !`, 'Trois infos en PowerShell.', 'La fiche du serveur est remplie.'),
  intro: () => '🧭 Révision : ouvrir PowerShell, hostname, Get-Service -Name …, cd et dir (Get-ChildItem). Astuce pour compter : (Get-ChildItem C:\\Logs).Count — les parenthèses font d’abord la commande, puis .Count compte les éléments.',
  schema: () => flow([['🖥️', 'hostname', ''], ['⚙️', 'Get-Service', ''], ['📁', 'Get-ChildItem', '.Count']], -1),
  kid: () => 'Un état des lieux relève quelques informations sur un PC : son nom, l’état d’un service, le contenu d’un dossier. Avec PowerShell, on obtient des réponses exactes, à copier dans le ticket.',
  compare: () => [
    ['📋', 'Les trois commandes', 'hostname, Get-Service, Get-ChildItem.'],
  ],
  paths: (v) => [PATH_PS, psPath('Les 3 infos', ['hostname', `Get-Service -Name ${v.off}`, '(Get-ChildItem C:\\Logs).Count'])],
  notes: () => ['(commande).Count compte ce que renvoie la commande.'],
  sim(v, S) { const E = psWorld(v); E.services.find((x) => x.Name === v.off).Status = 'Stopped'; for (let i = 1; i <= v.n; i++) addFile(E, `C:\\Logs\\journal-${i}.log`, 'ligne\n'.repeat(i * 7), NOW - i * DAY); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '📋 La fiche', questions: [{ q: 'Nom du serveur :', a: ['SRV-DC01'], ph: 'nom', why: 'SRV-DC01.' }, { q: `État de ${v.off} :`, a: ['Stopped', 'arrêté', 'arrete'], ph: 'Status', why: 'Stopped.' }, { q: 'Nombre d’éléments dans C:\\Logs :', a: [String(v.n)], ph: 'nombre', why: `${v.n}.` }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Le nom du serveur.', 'hostname', (e) => cmdIs(e, 'hostname') || lineHas(e, /\$env:computername/i)), run((v) => `L’état de ${v.off}.`, (v) => `Get-Service -Name ${v.off}`, (e, v) => cmdIs(e, 'get-service') && e.out.some((x) => x.Name === v.off)), run('Le contenu de C:\\Logs.', '(Get-ChildItem C:\\Logs).Count', (e) => cmdIs(e, 'get-childitem') && lineHas(e, /logs/i)), exObj('q', 'Remplis la fiche.', (v) => `SRV-DC01 ; Stopped ; ${v.n}.`)],
  lesson: () => ['hostname, Get-Service, Get-ChildItem.', '(…).Count pour compter.'],
  flemme: () => 'hostname, Get-Service, Get-ChildItem.',
});

export const PS_Z0 = [ouvrir, verbe, objets, alias, rouge, boss];
