// Île PowerShell · Zone 1 · Se débrouiller seul : Get-Help, Get-Command, les verbes, Get-Member, lire un objet,
// et le boss « trouver la commande inconnue ».
import { pick, rint, flow, exObj, pmission, psWorld, psSim, openPs, psCoach, run, cmdIs, lineHas, tk, PATH_PS, psPath } from './ps-common.js';

const CAT = 'L’aide';

// ========== 1. Get-Help ==========
const help = pmission({
  id: 'ps-z1-help', zone: 1, n: 1, minutes: 9,
  title: 'Le mode d’emploi',
  words: ['cmdlet'],
  ticket: (v) => tk(v, CAT, 'Comment on filtre Get-Service ?', 'Je veux voir seulement les services dont le nom commence par « Win ». Regarde les exemples de l’aide de Get-Service : quel paramètre faut-il ? Puis fais-le.', 'Lire l’aide et ses exemples.', 'Tu sais lire l’aide.'),
  intro: () => '🧭 Personne ne connaît toutes les commandes par cœur. Le réflexe : Get-Help. « Get-Help Get-Service » résume la commande ; avec -Examples, on voit des EXEMPLES prêts à copier. Le joker * veut dire « n’importe quoi » : Win* = tout ce qui commence par Win.',
  schema: () => flow([['❓', 'Get-Help', 'Get-Service'], ['📖', '-Examples', 'des exemples'], ['✅', 'Je copie', 'et j’adapte']], -1),
  kid: () => 'Le mode d’emploi d’un jeu de société : on ne le lit pas en entier, on regarde les exemples de partie.',
  compare: () => [['📖', 'Get-Help', 'Le mode d’emploi.'], ['🃏', '*', 'Le joker.']],
  paths: () => [PATH_PS, psPath('L’aide puis le filtre', ['Get-Help Get-Service -Examples', 'Get-Service -Name Win*'])],
  notes: () => ['Sur un vrai serveur, Update-Help télécharge l’aide complète (il faut Internet).'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '📖 Dans l’aide', questions: [{ q: 'Quel paramètre filtre par nom ?', a: ['-Name', 'Name'], ph: '-…', why: '-Name.' }, { q: 'Combien de services commencent par « Win » ?', a: ['1'], ph: 'nombre', why: 'Un seul : WinRM.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Lis les exemples : Get-Help Get-Service -Examples.', 'Get-Help Get-Service -Examples', (e) => cmdIs(e, 'get-help') && lineHas(e, /get-service/i) && lineHas(e, /-ex/i)), run('Affiche les services qui commencent par Win.', 'Get-Service -Name Win*', (e) => cmdIs(e, 'get-service') && lineHas(e, /win\*/i)), exObj('q', 'Réponds.', '-Name ; 1 (WinRM).')],
  lesson: () => ['Get-Help … -Examples.', '* = joker.'],
  flemme: () => 'Le mode d’emploi.',
});

// ========== 2. Get-Command ==========
const command = pmission({
  id: 'ps-z1-command', zone: 1, n: 2, minutes: 9,
  title: 'Chercher la bonne commande',
  words: ['cmdlet'],
  ticket: (v) => tk(v, CAT, 'Quelle commande pour les comptes ?', 'On va bientôt gérer les comptes Active Directory en PowerShell. Cherche toutes les commandes qui parlent d’ADUser. Laquelle CRÉE un compte ? Laquelle le MODIFIE ?', 'Trouver une commande avec Get-Command.', 'Tu sais chercher une commande.'),
  intro: () => '🧭 Get-Command liste les commandes. Avec le joker : Get-Command *ADUser* (tout ce qui contient ADUser), ou par morceau : Get-Command -Noun ADUser (le nom) / Get-Command -Verb New (le verbe). Ensuite, on lit le verbe pour savoir ce que fait chacune.',
  schema: () => flow([['🔍', 'Get-Command', '*ADUser*'], ['📋', 'La liste', 'Get-, New-, Set-'], ['🔤', 'Le verbe', 'dit l’action']], -1),
  kid: () => 'Chercher un livre à la bibliothèque : on tape un mot dans l’ordinateur, il donne tous les livres qui en parlent.',
  compare: () => [['🔍', 'Get-Command', 'Le moteur de recherche de la bibliothèque.']],
  paths: () => [PATH_PS, psPath('Chercher', ['Get-Command *ADUser*'])],
  notes: () => ['Get-Command -Module ActiveDirectory liste tout le module AD.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🔍 Trouvé ?', questions: [{ q: 'La commande qui CRÉE un compte :', a: ['New-ADUser'], ph: 'Verbe-Nom', why: 'New = créer.' }, { q: 'Celle qui le MODIFIE :', a: ['Set-ADUser'], ph: 'Verbe-Nom', why: 'Set = changer.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Cherche les commandes ADUser.', 'Get-Command *ADUser*', (e) => cmdIs(e, 'get-command') && e.out.some((x) => /aduser/i.test(x.Name || ''))), exObj('q', 'Réponds.', 'New-ADUser ; Set-ADUser.')],
  lesson: () => ['Get-Command *mot*.', '-Noun, -Verb.'],
  flemme: () => 'La bibliothèque.',
});

// ========== 3. Les verbes ==========
const verbes = pmission({
  id: 'ps-z1-verbes', zone: 1, n: 3, minutes: 10,
  title: 'Deviner la commande',
  words: ['cmdlet'],
  variant: () => ({ svc: pick(['Spooler', 'W32Time']) }),
  ticket: (v) => tk(v, CAT, `Relancer ${v.svc}`, `Le service ${v.svc} fait des siennes : il faut le REDÉMARRER. Je ne te donne pas la commande : devine-la avec la règle Verbe-Nom, vérifie avec Get-Command, et lance-la.`, 'Deviner une commande avec Verbe-Nom.', `${v.svc} a redémarré.`),
  intro: () => '🧭 Avec la règle Verbe-Nom, on DEVINE souvent la commande : redémarrer (Restart) un service (Service) → Restart-Service. Pour vérifier : Get-Command -Noun Service montre toutes les commandes des services (Get, Start, Stop, Restart, Set…).',
  schema: () => flow([['🤔', 'Redémarrer', '→ Restart'], ['⚙️', 'un service', '→ Service'], ['✅', 'Restart-Service', '']], -1),
  kid: () => 'Si « relancer la balle » se dit Relance-Balle, alors relancer le service se dit Relance-Service !',
  compare: () => [['🧩', 'Verbe-Nom', 'Un jeu de construction : on assemble deux pièces.']],
  paths: (v) => [PATH_PS, psPath('Vérifier puis lancer', ['Get-Command -Noun Service', `Restart-Service -Name ${v.svc}`])],
  notes: () => ['Get-Verb liste tous les verbes autorisés de PowerShell.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'sort', kind: 'sort', title: '🧩 Assemble', cats: [{ id: 'start', label: '▶️ Start-Service' }, { id: 'stop', label: '⏹ Stop-Service' }, { id: 'restart', label: '🔁 Restart-Service' }], items: [{ t: 'Démarrer un service arrêté', cat: 'start', why: 'Start.' }, { t: 'Arrêter puis redémarrer', cat: 'restart', why: 'Restart.' }, { t: 'Arrêter un service', cat: 'stop', why: 'Stop.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [exObj('sort', 'Assemble les verbes.', 'Démarrer = Start, Arrêter = Stop, les deux = Restart.'), openPs, run('Vérifie la liste : Get-Command -Noun Service.', 'Get-Command -Noun Service', (e) => cmdIs(e, 'get-command') && e.out.some((x) => x.Name === 'Restart-Service')), { text: (v) => `Redémarre ${v.svc}.`, solution: (v) => `Restart-Service -Name ${v.svc}`, type: 'cmd', hints: ['Restart + Service.', 'Restart-Service -Name …'], done: (e, v) => e.type === 'ps-svc' && e.action === 'restart' && e.name === v.svc }],
  lesson: () => ['On devine avec Verbe-Nom.', 'On vérifie avec Get-Command.'],
  flemme: () => 'Relance-Balle.',
});

// ========== 4. Get-Member ==========
const member = pmission({
  id: 'ps-z1-member', zone: 1, n: 4, minutes: 10,
  title: 'Que contient la boîte ?',
  words: ['objetps', 'pipeline'],
  ticket: (v) => tk(v, CAT, 'Quelles infos sur un service ?', 'Je voudrais savoir quelles propriétés a un service, pour faire un rapport. Utilise Get-Member : quelle propriété dit si le service démarre tout seul ?', 'Découvrir les propriétés avec Get-Member.', 'Tu connais Get-Member.'),
  intro: () => '🧭 Get-Member (gm) affiche ce qu’il y a DANS les objets : leurs propriétés (Property) et ce qu’on peut leur faire (Method). On l’utilise après un pipeline : Get-Service | Get-Member. C’est la carte au trésor pour écrire ensuite Where-Object ou Select-Object.',
  schema: () => flow([['⚙️', 'Get-Service', ''], ['|', 'pipeline', ''], ['🔬', 'Get-Member', 'les étiquettes']], -1),
  kid: () => 'Ouvrir la boîte du nouveau jouet pour voir toutes les pièces avant de construire.',
  compare: () => [['🔬', 'Get-Member', 'Ouvrir la boîte du jouet.']],
  paths: () => [PATH_PS, psPath('Les propriétés', ['Get-Service | Get-Member'])],
  notes: () => ['La 1re ligne « TypeName » dit quel genre d’objet c’est.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🔬 Dans la boîte', questions: [{ q: 'La propriété du type de démarrage :', a: ['StartType'], ph: 'nom', why: 'StartType.' }, { q: 'Une méthode (Method) d’un service :', a: ['Start', 'Stop'], ph: 'méthode', why: 'Start ou Stop.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Affiche les propriétés d’un service.', 'Get-Service | Get-Member', (e) => cmdIs(e, 'get-service', 'get-member')), exObj('q', 'Réponds.', 'StartType ; Start (ou Stop).')],
  lesson: () => ['| Get-Member = le contenu.', 'Property et Method.'],
  flemme: () => 'La boîte du jouet.',
});

// ========== 5. Lire un objet ==========
const lire = pmission({
  id: 'ps-z1-lire', zone: 1, n: 5, minutes: 10,
  title: 'Le programme qui mange la mémoire',
  words: ['objetps'],
  variant: () => ({ ws: rint(380, 900), id: rint(4000, 9000) }),
  ticket: (v) => tk(v, CAT, 'Le serveur rame', 'Le programme MsMpEng (l’antivirus) semble lourd. Donne-moi son numéro de processus (Id) et la mémoire qu’il utilise (WS, en Mo).', 'Lire les propriétés d’un processus.', 'Le ticket a les chiffres.'),
  intro: () => '🧭 Get-Process liste les programmes qui tournent (comme le Gestionnaire des tâches). Get-Process -Name MsMpEng affiche une ligne ; ses colonnes sont des propriétés : Id (le numéro), CPU (le temps de processeur), WS (la mémoire utilisée, ici en Mo).',
  schema: () => flow([['🧠', 'Get-Process', '-Name …'], ['🏷️', 'Id, CPU, WS', '']], -1),
  kid: () => 'La fiche d’un élève à la cantine : son numéro, et combien de parts il a mangées.',
  compare: () => [['🧾', 'Get-Process', 'Le Gestionnaire des tâches en texte.']],
  paths: () => [PATH_PS, psPath('Un processus', ['Get-Process -Name MsMpEng'])],
  notes: () => ['L’Id change à chaque démarrage du programme : on ne l’écrit jamais en dur dans un script.'],
  sim(v, S) { const E = psWorld(v); const p = E.processes.find((x) => x.Name === 'MsMpEng'); p.WS = v.ws; p.Id = v.id; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🧠 MsMpEng', questions: [{ q: 'Son Id :', a: [String(v.id)], ph: 'Id', why: String(v.id) }, { q: 'Sa mémoire WS (Mo) :', a: [String(v.ws)], ph: 'Mo', why: String(v.ws) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Affiche le processus MsMpEng.', 'Get-Process -Name MsMpEng', (e) => cmdIs(e, 'get-process') && e.out.some((x) => x.Name === 'MsMpEng')), exObj('q', 'Réponds.', (v) => `${v.id} ; ${v.ws}.`)],
  lesson: () => ['Get-Process.', 'Id, CPU, WS.'],
  flemme: () => 'La cantine.',
});

// ========== 6. Boss : la commande inconnue ==========
const boss = pmission({
  id: 'ps-z1-boss', zone: 1, n: 6, minutes: 13, boss: true,
  title: 'La commande inconnue',
  words: ['cmdlet'],
  ticket: (v) => tk(v, CAT, 'Déverrouiller en PowerShell ?', 'Un collègue jure qu’on peut DÉVERROUILLER un compte AD en PowerShell, mais ne se souvient plus de la commande. Trouve-la (Get-Command), lis ses exemples (Get-Help) et dis-moi quel paramètre donne le compte visé.', 'Trouver et comprendre une commande inconnue.', 'La commande est trouvée.'),
  intro: () => '🧭 La méthode du pro face à l’inconnu : 1) Get-Command *mot* pour TROUVER (ici : un compte = Account, déverrouiller = Unlock), 2) Get-Help … -Examples pour COMPRENDRE, 3) essayer.',
  schema: () => flow([['🔍', 'Get-Command', '*Account*'], ['📖', 'Get-Help', '-Examples'], ['🎯', 'Le paramètre', '']], -1),
  kid: () => 'Le détective : il cherche des indices (Get-Command), lit le dossier (Get-Help), puis conclut.',
  compare: () => [['🕵️', 'Get-Command + Get-Help', 'Le détective.']],
  paths: () => [PATH_PS, psPath('Trouver et lire', ['Get-Command *Account*', 'Get-Help Unlock-ADAccount -Examples'])],
  notes: () => ['Un « Identity » accepte le login (SamAccountName), le nom complet ou le DN.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🕵️ L’enquête', questions: [{ q: 'La commande qui déverrouille :', a: ['Unlock-ADAccount'], ph: 'Verbe-Nom', why: 'Unlock-ADAccount.' }, { q: 'Le paramètre du compte visé :', a: ['-Identity', 'Identity'], ph: '-…', why: '-Identity.' }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Trouve la commande.', 'Get-Command *Account*', (e) => cmdIs(e, 'get-command') && e.out.some((x) => x.Name === 'Unlock-ADAccount')), run('Lis ses exemples.', 'Get-Help Unlock-ADAccount -Examples', (e) => cmdIs(e, 'get-help') && lineHas(e, /unlock-adaccount/i)), exObj('q', 'Conclus.', 'Unlock-ADAccount ; -Identity.')],
  lesson: () => ['Trouver : Get-Command.', 'Comprendre : Get-Help.', 'Puis essayer.'],
  flemme: () => 'Le détective.',
});

export const PS_Z1 = [help, command, verbes, member, lire, boss];
