// Île PowerShell · Zone 2 · Le pipeline : Where-Object (filtrer), Select-Object (choisir), Sort-Object (trier),
// Measure-Object (compter), Group-Object (regrouper), et le boss « les services automatiques arrêtés ».
import { pick, rint, shuffle, flow, exObj, pmission, psWorld, psSim, openPs, psCoach, run, did, cmdIs, lineHas, addFile, tk, PATH_PS, psPath, NOW, DAY } from './ps-common.js';

const CAT = 'Le pipeline';
const EXTRA = ['BITS', 'wuauserv', 'Spooler', 'W32Time', 'NinjaRMMAgent', 'LanmanServer'];

// ========== 1. Where-Object ==========
const where = pmission({
  id: 'ps-z2-where', zone: 2, n: 1, minutes: 10,
  title: 'Le tamis',
  words: ['pipeline'],
  variant: () => ({ off: shuffle(['Spooler', 'W32Time', 'NinjaRMMAgent', 'LanmanServer']).slice(0, rint(1, 3)) }),
  ticket: (v) => tk(v, CAT, 'Quels services sont arrêtés ?', 'Je veux la liste des services ARRÊTÉS de SRV-DC01, et seulement eux. Combien y en a-t-il ?', 'Filtrer avec Where-Object.', 'La liste est faite.'),
  intro: () => '🧭 Le pipeline | fait passer les objets d’une commande à la suivante. Where-Object est un TAMIS : il ne laisse passer que les objets qui respectent une condition. Get-Service | Where-Object { $_.Status -eq \'Stopped\' } — $_ = « l’objet qui passe », -eq = « est égal à ». Forme courte : Get-Service | Where-Object Status -eq Stopped.',
  schema: () => flow([['⚙️', 'Get-Service', 'tous'], ['🥅', 'Where-Object', 'Status -eq Stopped'], ['📋', 'Les arrêtés', 'seulement']], -1),
  kid: () => 'Where-Object ne garde que les objets qui remplissent une condition. Le signe | envoie le résultat d’une commande à la suivante. $_ désigne l’objet en cours d’examen. Oublier les accolades ou le $_ est l’erreur la plus fréquente.',
  compare: () => [
    ['🔎', 'Where-Object', 'Get-Service | Where-Object { $_.Status -eq "Stopped" }'],
    ['👉', '$_', 'L’objet examiné à cet instant.'],
    ['🟰', '-eq', '« est égal à ». Le signe = ne sert pas à comparer.'],
  ],
  paths: () => [PATH_PS, psPath('Filtrer', ["Get-Service | Where-Object { $_.Status -eq 'Stopped' }"])],
  notes: () => ['-eq égal, -ne différent, -gt plus grand, -lt plus petit, -like ressemble (avec *).'],
  sim(v, S) { const E = psWorld(v); for (const s of E.services) if (v.off.includes(s.Name)) s.Status = 'Stopped'; const n = E.services.filter((s) => s.Status === 'Stopped').length; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🥅 Ce qui reste dans le tamis', questions: [{ q: 'Nombre de services arrêtés :', a: [String(n)], ph: 'nombre', why: `${n}.` }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Affiche seulement les services arrêtés.', "Get-Service | Where-Object { $_.Status -eq 'Stopped' }", (e) => cmdIs(e, 'get-service', 'where-object') && e.out.length > 0 && e.out.every((x) => x.Status === 'Stopped')), exObj('q', 'Réponds.', 'Compte les lignes affichées.')],
  lesson: () => ['| passe les objets.', 'Where-Object filtre.', '$_ = l’objet qui passe.'],
  flemme: () => 'Where-Object { $_.Propriété -eq valeur }.',
});

// ========== 2. Select-Object ==========
const select = pmission({
  id: 'ps-z2-select', zone: 2, n: 2, minutes: 10,
  title: 'Juste les colonnes utiles',
  words: ['pipeline'],
  variant: () => ({ svc: pick(['BITS', 'wuauserv']), type: pick(['Manual', 'Disabled']) }),
  ticket: (v) => tk(v, CAT, 'Nom et type de démarrage', `Pour l’audit, je veux un tableau avec SEULEMENT deux colonnes : le nom des services et leur type de démarrage (StartType). Et dis-moi le StartType de ${v.svc}.`, 'Choisir les colonnes avec Select-Object.', 'Le tableau est prêt.'),
  intro: () => '🧭 Select-Object choisit les PROPRIÉTÉS à garder (les colonnes) : Get-Service | Select-Object Name, StartType. Il sait aussi garder les premiers : -First 3, ou les derniers : -Last 3.',
  schema: () => flow([['⚙️', 'Get-Service', 'toutes les colonnes'], ['✂️', 'Select-Object', 'Name, StartType'], ['📋', '2 colonnes', '']], -1),
  kid: () => 'Select-Object choisit les propriétés à garder, ou un nombre de lignes. Le résultat est plus lisible et contient seulement ce qu’on demande. On l’utilise aussi avant un export vers Excel.',
  compare: () => [
    ['✂️', 'Select-Object', 'Name, Status : seulement ces colonnes. -First 5 : les 5 premières lignes.'],
  ],
  paths: () => [PATH_PS, psPath('Choisir les colonnes', ['Get-Service | Select-Object Name, StartType'])],
  notes: () => ['Where-Object enlève des LIGNES ; Select-Object enlève des COLONNES (ou garde les premières lignes).'],
  sim(v, S) { const E = psWorld(v); E.services.find((s) => s.Name === v.svc).StartType = v.type; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '✂️ Le tableau', questions: [{ q: `StartType de ${v.svc} :`, a: [v.type], ph: 'StartType', why: v.type }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Affiche seulement Name et StartType.', 'Get-Service | Select-Object Name, StartType', (e) => cmdIs(e, 'get-service', 'select-object') && e.out.length > 3 && e.out.every((x) => x.__h && x.__h.length === 2 && x.__h.map((k) => k.toLowerCase()).sort().join() === 'name,starttype')), exObj('q', 'Réponds.', (v) => v.type)],
  lesson: () => ['Select-Object = les colonnes.', '-First / -Last.'],
  flemme: () => 'Select-Object Name, Status.',
});

// ========== 3. Sort-Object ==========
const sort = pmission({
  id: 'ps-z2-sort', zone: 2, n: 3, minutes: 10,
  title: 'Le podium',
  words: ['pipeline'],
  variant: () => ({ top: pick(['explorer', 'svchost', 'NinjaRMMAgent', 'dns']), cpu: rint(150, 400) }),
  ticket: (v) => tk(v, CAT, 'Qui mange le processeur ?', 'Le serveur est lent. Fais-moi le podium : les 3 processus qui ont utilisé le plus de processeur (CPU), du plus gros au plus petit. Lequel est premier ?', 'Trier avec Sort-Object.', 'Le coupable est trouvé.'),
  intro: () => '🧭 Sort-Object TRIE : Sort-Object CPU trie du plus petit au plus grand ; ajoute -Descending pour l’inverse (le plus grand en premier). Avec Select-Object -First 3 derrière, on garde le podium : Get-Process | Sort-Object CPU -Descending | Select-Object -First 3.',
  schema: () => flow([['🧠', 'Get-Process', ''], ['↕️', 'Sort-Object', 'CPU -Descending'], ['🥇', 'Select -First 3', 'le podium']], -1),
  kid: () => 'Sort-Object trie selon une propriété. Par défaut, du plus petit au plus grand. Pour trouver les programmes les plus gourmands, on trie dans l’autre sens et on garde les premiers. Si on garde les premiers avant de trier, le résultat est faux.',
  compare: () => [
    ['↕️', 'Sort-Object', 'Trier selon une propriété : WS, CPU, Length…'],
    ['🔽', '-Descending', 'Du plus grand au plus petit.'],
  ],
  paths: () => [PATH_PS, psPath('Le podium', ['Get-Process | Sort-Object CPU -Descending | Select-Object -First 3'])],
  notes: () => ['On peut enchaîner autant de | qu’on veut : chaque commande travaille sur ce que donne la précédente.'],
  sim(v, S) { const E = psWorld(v); E.processes.find((p) => p.Name === v.top).CPU = v.cpu; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🥇 Le podium', questions: [{ q: 'Le processus n°1 :', a: [v.top], ph: 'Name', why: `${v.top} (${v.cpu}).` }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Affiche les 3 plus gros consommateurs de CPU.', 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 3', (e, v) => cmdIs(e, 'get-process', 'sort-object') && e.out.length === 3 && e.out[0].Name === v.top), exObj('q', 'Réponds.', (v) => v.top)],
  lesson: () => ['Sort-Object trie.', '-Descending = du plus grand.', 'Select -First 3.'],
  flemme: () => 'Sort-Object X -Descending, puis Select-Object -First 3.',
});

// ========== 4. Measure-Object ==========
const measure = pmission({
  id: 'ps-z2-measure', zone: 2, n: 4, minutes: 10,
  title: 'Combien ça pèse ?',
  words: ['pipeline'],
  variant: () => ({ sizes: Array.from({ length: rint(3, 5) }, () => rint(2, 9) * 100) }),
  ticket: (v) => tk(v, CAT, 'Les journaux prennent combien ?', 'Combien de fichiers dans C:\\Logs, et quelle taille au TOTAL (en octets) ? Ne les additionne pas à la main !', 'Compter et additionner avec Measure-Object.', 'Les chiffres sont dans le ticket.'),
  intro: () => '🧭 Measure-Object fait les calculs : il COMPTE toujours (Count) et, si on lui demande, additionne (-Sum), fait la moyenne (-Average), trouve le plus grand (-Maximum). Il faut lui dire quelle propriété : Get-ChildItem C:\\Logs | Measure-Object -Property Length -Sum (Length = la taille d’un fichier).',
  schema: () => flow([['📁', 'Get-ChildItem', 'les fichiers'], ['🧮', 'Measure-Object', 'Length -Sum'], ['🔢', 'Count, Sum', '']], -1),
  kid: () => 'Measure-Object compte des éléments et calcule une somme, une moyenne ou un maximum. On s’en sert pour connaître la taille d’un dossier : on additionne la propriété Length de chaque fichier. Le résultat est en octets.',
  compare: () => [
    ['🧮', 'Measure-Object', '-Property Length -Sum : la taille totale, en octets.'],
  ],
  paths: () => [PATH_PS, psPath('Compter et additionner', ['Get-ChildItem C:\\Logs | Measure-Object -Property Length -Sum'])],
  notes: () => ['1KB = 1024 octets, 1MB = 1024 KB, 1GB = 1024 MB : PowerShell comprend ces raccourcis.'],
  sim(v, S) { const E = psWorld(v); v.sizes.forEach((n, i) => addFile(E, `C:\\Logs\\app-${i + 1}.log`, 'x'.repeat(n), NOW - (i + 1) * DAY)); const sum = v.sizes.reduce((a, b) => a + b, 0); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🧮 La caisse', questions: [{ q: 'Nombre de fichiers :', a: [String(v.sizes.length)], ph: 'Count', why: String(v.sizes.length) }, { q: 'Taille totale (octets) :', a: [String(sum)], ph: 'Sum', why: String(sum) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Compte et additionne la taille des fichiers de C:\\Logs.', 'Get-ChildItem C:\\Logs | Measure-Object -Property Length -Sum', (e) => cmdIs(e, 'get-childitem', 'measure-object') && e.out[0]?.Sum != null), exObj('q', 'Réponds.', 'Count et Sum.')],
  lesson: () => ['Measure-Object compte.', '-Property … -Sum additionne.'],
  flemme: () => 'Measure-Object -Property Length -Sum.',
});

// ========== 5. Group-Object ==========
const group = pmission({
  id: 'ps-z2-group', zone: 2, n: 5, minutes: 10,
  title: 'Les tas par sorte',
  words: ['pipeline'],
  variant: () => ({ logs: rint(2, 5), txt: rint(1, 4), csv: rint(1, 3) }),
  ticket: (v) => tk(v, CAT, 'Quels genres de fichiers ?', 'Dans C:\\Partage\\Export, il y a de tout. Fais des tas par extension (.log, .txt, .csv…) et dis-moi combien de .log.', 'Regrouper avec Group-Object.', 'Les tas sont faits.'),
  intro: () => '🧭 Group-Object fait des TAS : il regroupe les objets qui ont la même valeur d’une propriété et compte chaque tas. Get-ChildItem C:\\Partage\\Export | Group-Object Extension → une ligne par extension, avec Count.',
  schema: () => flow([['📁', 'Les fichiers', ''], ['🗂️', 'Group-Object', 'Extension'], ['🔢', 'Un tas par sorte', 'avec Count']], -1),
  kid: () => 'Group-Object rassemble les objets qui ont la même valeur et les compte. Sur un journal, on voit tout de suite quelle erreur revient le plus. C’est souvent plus parlant qu’une liste de 500 lignes.',
  compare: () => [
    ['🗂️', 'Group-Object', 'Count = le nombre, Name = la valeur commune.'],
  ],
  paths: () => [PATH_PS, psPath('Regrouper', ['Get-ChildItem C:\\Partage\\Export | Group-Object Extension'])],
  notes: () => ['Très utile pour l’AD : Get-ADUser -Filter * -Properties Department | Group-Object Department.'],
  sim(v, S) { const E = psWorld(v); let k = 0; for (const [ext, n] of [['log', v.logs], ['txt', v.txt], ['csv', v.csv]]) for (let i = 0; i < n; i++) addFile(E, `C:\\Partage\\Export\\fichier-${++k}.${ext}`, 'x'.repeat(100 + k), NOW - k * DAY); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🗂️ Les tas', questions: [{ q: 'Combien de .log ?', a: [String(v.logs)], ph: 'nombre', why: String(v.logs) }, { q: 'Combien de .csv ?', a: [String(v.csv)], ph: 'nombre', why: String(v.csv) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Regroupe les fichiers par extension.', 'Get-ChildItem C:\\Partage\\Export | Group-Object Extension', (e) => cmdIs(e, 'get-childitem', 'group-object') && e.out.some((x) => x.Name === '.log')), exObj('q', 'Réponds.', 'Lis la colonne Count.')],
  lesson: () => ['Group-Object = des tas.', 'Count par tas.'],
  flemme: () => 'Group-Object propriété : combien de chaque.',
});

// ========== 6. Boss : les automatiques arrêtés ==========
const boss = pmission({
  id: 'ps-z2-boss', zone: 2, n: 6, minutes: 14, boss: true,
  title: 'Les endormis',
  words: ['pipeline'],
  variant: () => ({ bad: pick(['W32Time', 'NinjaRMMAgent', 'Spooler']) }),
  ticket: (v) => tk(v, CAT, 'Alerte de supervision', 'NinjaOne signale : « un service automatique est arrêté sur SRV-DC01 ». Trouve les services qui DEVRAIENT tourner (StartType Automatic) mais qui sont arrêtés, puis redémarre-le.', 'Filtrer sur deux conditions, puis agir.', 'L’alerte NinjaOne est verte.'),
  intro: () => '🧭 Deux conditions à la fois : -and (« et »). Get-Service | Where-Object { $_.StartType -eq \'Automatic\' -and $_.Status -ne \'Running\' }. -ne = « n’est pas égal ». Ensuite, on peut même envoyer le résultat directement à Start-Service par le pipeline.',
  schema: () => flow([['⚙️', 'Get-Service', ''], ['🥅', 'Automatic -and pas Running', ''], ['▶️', 'Start-Service', '']], -1),
  kid: () => 'Un service en démarrage automatique devrait tourner. S’il est arrêté, il y a souvent un problème. On cherche donc deux conditions à la fois : automatique ET pas en cours. Puis on démarre ceux qu’on a trouvés.',
  compare: () => [
    ['➕', '-and', 'Les deux conditions doivent être vraies.'],
    ['🚫', '-ne', '« est différent de ».'],
  ],
  paths: (v) => [PATH_PS, psPath('Trouver et réveiller', ["Get-Service | Where-Object { $_.StartType -eq 'Automatic' -and $_.Status -ne 'Running' }", `Start-Service -Name ${v.bad}`])],
  notes: () => ['wuauserv (Windows Update) est en Manual : arrêté, c’est normal. Il ne doit pas apparaître.'],
  sim(v, S) { const E = psWorld(v); E.services.find((s) => s.Name === v.bad).Status = 'Stopped'; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '😴 L’endormi', questions: [{ q: 'Le service automatique arrêté :', a: [v.bad], ph: 'Name', why: v.bad }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-svc' && e.action === 'start' && e.name !== v.bad) S.coach(`${e.name} n’était pas le bon : cherche celui en Automatic ET arrêté.`); },
  objectives: [openPs, run('Trouve les services Automatic qui ne tournent pas.', "Get-Service | Where-Object { $_.StartType -eq 'Automatic' -and $_.Status -ne 'Running' }", (e, v) => cmdIs(e, 'get-service', 'where-object') && e.out.length === 1 && e.out[0].Name === v.bad), exObj('q', 'Note le coupable.', (v) => v.bad),
    did((v) => `Redémarre ${v.bad}.`, (v) => `Start-Service -Name ${v.bad}`, 'ps-svc', (e, v) => e.action === 'start' && e.name === v.bad, 'Start-Service -Name …')],
  lesson: () => ['-and pour deux conditions.', '-ne = pas égal.', 'Puis agir.'],
  flemme: () => 'Automatic -and pas Running, puis Start-Service.',
});

export const PS_Z2 = [where, select, sort, measure, group, boss];
