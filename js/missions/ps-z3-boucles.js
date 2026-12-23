// Île PowerShell · Zone 3 · Variables et boucles : $variable, les listes, foreach, if, le compteur +=,
// et le boss « relancer une liste de services ».
import { pick, rint, shuffle, flow, exObj, pmission, psWorld, psSim, openPs, psCoach, run, did, cmdIs, lineHas, addFile, tk, PATH_PS, psPath, NOW, DAY } from './ps-common.js';

const CAT = 'Variables et boucles';

// ========== 1. Une variable ==========
const variable = pmission({
  id: 'ps-z3-variable', zone: 3, n: 1, minutes: 10,
  title: 'La boîte à étiquette',
  words: ['variable'],
  variant: () => ({ svc: pick(['Spooler', 'W32Time', 'WinRM']) }),
  ticket: (v) => tk(v, CAT, 'Garder un service sous la main', `Range le service ${v.svc} dans une variable $s, puis affiche juste son état ($s.Status) et son nom affiché ($s.DisplayName).`, 'Créer une variable et lire ses propriétés.', 'Tu sais utiliser une variable.'),
  intro: () => '🧭 Une VARIABLE garde un résultat pour plus tard. Son nom commence par $ : $s = Get-Service -Name Spooler. Ensuite, $s contient l’objet : $s.Status donne son état, $s.DisplayName son nom affiché (le point . ouvre la boîte). Taper juste $s affiche tout.',
  schema: () => flow([['📦', '$s =', 'on range'], ['⚙️', 'Get-Service …', ''], ['🔍', '$s.Status', 'on lit']], -1),
  kid: () => 'Une variable garde un résultat en mémoire sous un nom qui commence par $. On peut le réutiliser sans relancer la commande. Attention : la variable garde l’état du moment. Si le service change ensuite, il faut relire.',
  compare: () => [
    ['🏷️', '$s', 'Le nom de la variable. $s = Get-Service Spooler y met le résultat.'],
    ['🔍', '.Status', 'Lit une propriété de ce qui est dedans : $s.Status.'],
  ],
  paths: (v) => [PATH_PS, psPath('Ranger puis lire', [`$s = Get-Service -Name ${v.svc}`, '$s.Status', '$s.DisplayName'])],
  notes: () => ['Une variable disparaît quand on ferme PowerShell.'],
  sim(v, S) { const E = psWorld(v); const s = E.services.find((x) => x.Name === v.svc); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '📦 Dans la boîte', questions: [{ q: 'Le DisplayName :', a: [s.DisplayName, s.DisplayName.replace(/’/g, "'")], ph: 'DisplayName', why: s.DisplayName }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run((v) => `Range ${v.svc} dans $s.`, (v) => `$s = Get-Service -Name ${v.svc}`, (e, v, st) => lineHas(e, /\$s\s*=/i) && st.E.vars.s?.Name === v.svc), run('Affiche $s.Status.', '$s.Status', (e) => lineHas(e, /\$s\.status/i)), run('Affiche $s.DisplayName.', '$s.DisplayName', (e) => lineHas(e, /\$s\.displayname/i)), exObj('q', 'Réponds.', 'Le DisplayName affiché.')],
  lesson: () => ['$nom = … range.', '$nom.Propriété lit.'],
  flemme: () => '$s = commande, puis $s.Propriété.',
});

// ========== 2. Une liste ==========
const liste = pmission({
  id: 'ps-z3-liste', zone: 3, n: 2, minutes: 10,
  title: 'La liste de courses',
  words: ['variable'],
  variant: () => ({ srvs: shuffle(['SRV-FIC01', 'SRV-APP01', 'SRV-IMP01', 'SRV-SQL01', 'SRV-RDS01', 'SRV-WSUS01']).slice(0, rint(3, 6)) }),
  ticket: (v) => tk(v, CAT, 'Combien de serveurs ?', 'Le fichier C:\\Scripts\\serveurs.txt contient la liste de nos serveurs (un par ligne). Charge-le dans une variable $serveurs. Combien y en a-t-il, et quel est le PREMIER ?', 'Charger une liste et la compter.', 'Tu sais manier une liste.'),
  intro: () => '🧭 Get-Content lit un fichier texte : chaque ligne devient un élément d’une LISTE. $serveurs = Get-Content C:\\Scripts\\serveurs.txt. Puis $serveurs.Count compte les éléments, et $serveurs[0] donne le premier (on compte à partir de 0 !), $serveurs[-1] le dernier.',
  schema: () => flow([['📄', 'serveurs.txt', 'une ligne = un serveur'], ['📦', '$serveurs', 'la liste'], ['🔢', '.Count / [0]', '']], -1),
  kid: () => 'Une liste contient plusieurs valeurs. On peut les compter ou en lire une par son numéro. Le premier élément porte le numéro 0, pas 1. C’est une source d’erreur très courante au début.',
  compare: () => [
    ['📝', 'La liste', '$postes = "PC-01", "PC-02", "PC-03"'],
    ['0️⃣', '[0]', 'Le premier élément. [1] est donc le deuxième.'],
  ],
  paths: () => [PATH_PS, psPath('Lire la liste', ['$serveurs = Get-Content C:\\Scripts\\serveurs.txt', '$serveurs.Count', '$serveurs[0]'])],
  notes: () => ['On peut aussi écrire une liste à la main : $l = "SRV-FIC01", "SRV-APP01".'],
  sim(v, S) { const E = psWorld(v); addFile(E, 'C:\\Scripts\\serveurs.txt', v.srvs.join('\n') + '\n', NOW - 9 * DAY); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '📝 La liste', questions: [{ q: 'Nombre de serveurs :', a: [String(v.srvs.length)], ph: 'Count', why: String(v.srvs.length) }, { q: 'Le premier ([0]) :', a: [v.srvs[0]], ph: 'nom', why: v.srvs[0] }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Charge le fichier dans $serveurs.', '$serveurs = Get-Content C:\\Scripts\\serveurs.txt', (e, v, st) => cmdIs(e, 'get-content') && Array.isArray(st.E.vars.serveurs) && st.E.vars.serveurs.length === v.srvs.length), run('Compte la liste.', '$serveurs.Count', (e) => lineHas(e, /\$serveurs\.count/i)), exObj('q', 'Réponds.', (v) => `${v.srvs.length} ; ${v.srvs[0]}.`)],
  lesson: () => ['Get-Content → une liste.', '.Count, [0], [-1].'],
  flemme: () => '.Count compte, [0] lit le premier.',
});

// ========== 3. foreach ==========
const foreach = pmission({
  id: 'ps-z3-foreach', zone: 3, n: 3, minutes: 12,
  title: 'Un par un',
  words: ['boucle'],
  variant: () => ({ srvs: shuffle(['SRV-FIC01', 'SRV-APP01', 'SRV-IMP01', 'SRV-SQL01']), down: pick(['SRV-APP01', 'SRV-IMP01', 'SRV-SQL01']) }),
  ticket: (v) => tk(v, CAT, 'Lequel ne répond pas ?', 'Un utilisateur dit qu’« un serveur » ne répond plus. Pour chaque serveur de C:\\Scripts\\serveurs.txt, fais un test de connexion (Test-Connection … -Count 1 -Quiet) et trouve celui qui répond False.', 'Répéter une commande avec foreach.', 'Le serveur muet est trouvé.'),
  intro: () => '🧭 Une BOUCLE refait la même chose pour chaque élément d’une liste : foreach ($s in $serveurs) { … } — à chaque tour, $s prend la valeur suivante. Pour voir le nom ET le résultat : foreach ($s in $serveurs) { "$s : $(Test-Connection $s -Count 1 -Quiet)" } (dans des guillemets doubles, $s est remplacé par sa valeur, et $( … ) lance une commande).',
  schema: () => flow([['📝', '$serveurs', '4 noms'], ['🔁', 'foreach', '$s = chacun'], ['📡', 'Test-Connection $s', 'True / False']], -1),
  kid: () => 'foreach répète les mêmes commandes pour chaque élément d’une liste. On écrit l’action une fois, et elle s’exécute pour 3 ou 300 PC. On teste d’abord avec une petite liste : une erreur se répète aussi 300 fois.',
  compare: () => [
    ['🔁', 'foreach', 'foreach ($s in $liste) { action }'],
    ['👉', '$s', 'L’élément traité à ce tour.'],
  ],
  paths: () => [PATH_PS, psPath('L’appel des serveurs', ['$serveurs = Get-Content C:\\Scripts\\serveurs.txt', 'foreach ($s in $serveurs) { "$s : $(Test-Connection $s -Count 1 -Quiet)" }'])],
  notes: () => ['-Quiet fait répondre Test-Connection par True (répond) ou False (ne répond pas).'],
  sim(v, S) { const E = psWorld(v); addFile(E, 'C:\\Scripts\\serveurs.txt', v.srvs.join('\n') + '\n', NOW - 9 * DAY); E.computers = v.srvs.map((h) => ({ host: h, online: h !== v.down, winrm: true, services: [] })); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '📡 L’appel', questions: [{ q: 'Le serveur qui ne répond pas :', a: [v.down], ph: 'nom', why: v.down }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Teste chaque serveur avec une boucle foreach.', 'foreach ($s in (Get-Content C:\\Scripts\\serveurs.txt)) { "$s : $(Test-Connection $s -Count 1 -Quiet)" }', (e) => lineHas(e, /foreach/i) && cmdIs(e, 'test-connection'), 'Il faut d’abord la liste ($serveurs = Get-Content …), puis foreach ($s in $serveurs) { … }.'), exObj('q', 'Réponds.', (v) => v.down)],
  lesson: () => ['foreach ($x in $liste) { … }.', '"$x" remplace par la valeur.'],
  flemme: () => 'foreach ($x in $liste) { … }',
});

// ========== 4. if ==========
const si = pmission({
  id: 'ps-z3-if', zone: 3, n: 4, minutes: 11,
  title: 'Seulement si…',
  words: ['boucle'],
  variant: () => ({ svc: pick(['Spooler', 'W32Time']), off: Math.random() < 0.7 }),
  ticket: (v) => tk(v, CAT, 'Une ligne prudente', `On veut une ligne qui démarre ${v.svc} SEULEMENT s’il est arrêté (pour la mettre plus tard dans un script). Écris-la avec if et lance-la. Puis vérifie l’état.`, 'Décider avec if.', `${v.svc} tourne.`),
  intro: () => '🧭 if (« si ») fait quelque chose SEULEMENT si une condition est vraie : if ((Get-Service Spooler).Status -ne \'Running\') { Start-Service Spooler }. Les parenthèses (Get-Service Spooler) font d’abord la commande, puis .Status lit l’état. On peut ajouter else { … } (« sinon »).',
  schema: () => flow([['❓', 'if (arrêté ?)', ''], ['✅', 'oui', 'Start-Service'], ['➖', 'non', 'rien']], -1),
  kid: () => 'if exécute une action seulement si une condition est vraie. Exemple : démarrer un service seulement s’il est arrêté. else donne l’action à faire dans l’autre cas. Sans condition, le script agit même quand ce n’est pas utile.',
  compare: () => [
    ['❓', 'if ( … )', 'La condition à vérifier.'],
    ['▶️', '{ … }', 'Ce qui est fait si elle est vraie.'],
  ],
  paths: (v) => [PATH_PS, psPath('La ligne prudente', [`if ((Get-Service ${v.svc}).Status -ne 'Running') { Start-Service ${v.svc} }`])],
  notes: () => ['Écrire des lignes « prudentes » évite les erreurs quand le script tourne sur 50 serveurs différents.'],
  sim(v, S) { const E = psWorld(v); if (v.off) E.services.find((x) => x.Name === v.svc).Status = 'Stopped'; return psSim(S, E, [{ id: 'q', kind: 'choose', title: '☔ Et si…', questions: [{ q: 'Si le service tourne déjà, que fait la ligne ?', options: [{ t: 'Rien du tout', ok: true, f: 'Oui : la condition est fausse, le bloc { } est sauté.' }, { t: 'Elle le redémarre', f: 'Non : il n’y a que Start-Service, et seulement si arrêté.' }, { t: 'Une erreur', f: 'Non : c’est justement le but du if.' }] }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run((v) => `Lance la ligne avec if pour ${v.svc}.`, (v) => `if ((Get-Service ${v.svc}).Status -ne 'Running') { Start-Service ${v.svc} }`, (e, v, st) => lineHas(e, /^\s*if\s*\(/i) && lineHas(e, new RegExp(v.svc, 'i')) && st.E.services.find((x) => x.Name === v.svc).Status === 'Running'), run('Vérifie l’état.', (v) => `Get-Service ${v.svc}`, (e, v) => cmdIs(e, 'get-service') && e.out.some((x) => x.Name === v.svc && x.Status === 'Running')), exObj('q', 'Réponds.', 'Rien du tout.')],
  lesson: () => ['if (condition) { action }.', 'else = sinon.'],
  flemme: () => 'if (condition) { action } else { autre action }',
});

// ========== 5. Le compteur ==========
const compteur = pmission({
  id: 'ps-z3-compteur', zone: 3, n: 5, minutes: 12,
  title: 'Le compteur',
  words: ['boucle', 'variable'],
  variant: () => ({ sizes: Array.from({ length: rint(5, 8) }, () => rint(1, 30) * 100) }),
  ticket: (v) => tk(v, CAT, 'Les gros fichiers', 'Combien de fichiers de C:\\Logs dépassent 1 KB (1024 octets) ? Fais-le avec une boucle et un compteur $n.', 'Compter avec += dans une boucle.', 'Le compte est bon.'),
  intro: () => '🧭 Un COMPTEUR : on part de $n = 0, et dans la boucle on ajoute 1 quand c’est le cas : $n += 1 (« ajoute 1 à $n »). $n = 0; foreach ($f in Get-ChildItem C:\\Logs) { if ($f.Length -gt 1KB) { $n += 1 } }; $n. Le point-virgule ; sépare plusieurs commandes sur une ligne.',
  schema: () => flow([['0️⃣', '$n = 0', ''], ['🔁', 'pour chaque fichier', 'if > 1KB'], ['➕', '$n += 1', ''], ['🔢', '$n', 'le total']], -1),
  kid: () => 'Pour compter dans une boucle, on part d’une variable à 0 et on ajoute 1 à chaque fois que la condition est vraie. À la fin, elle contient le total. Si on remet la variable à 0 dans la boucle, le résultat est faux.',
  compare: () => [
    ['➕', '+=', '$n += 1 : ajoute 1 à la variable.'],
    ['❓', 'if', 'On n’ajoute que si la condition est vraie.'],
  ],
  paths: () => [PATH_PS, psPath('Le compteur', ['$n = 0; foreach ($f in Get-ChildItem C:\\Logs) { if ($f.Length -gt 1KB) { $n += 1 } }; $n'])],
  notes: () => ['Ici, Where-Object + .Count marcherait aussi : (Get-ChildItem C:\\Logs | Where-Object Length -gt 1KB).Count. Le compteur sert quand il y a plusieurs choses à compter dans la même boucle.'],
  sim(v, S) { const E = psWorld(v); v.sizes.forEach((n, i) => addFile(E, `C:\\Logs\\trace-${i + 1}.log`, 'x'.repeat(n), NOW - i * DAY)); const n = v.sizes.filter((x) => x > 1024).length; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🔢 Le compte', questions: [{ q: 'Fichiers de plus de 1 KB :', a: [String(n)], ph: 'nombre', why: String(n) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Compte les fichiers de plus de 1 KB avec une boucle et $n += 1.', '$n = 0; foreach ($f in Get-ChildItem C:\\Logs) { if ($f.Length -gt 1KB) { $n += 1 } }; $n', (e, v, st) => lineHas(e, /\+=/) && lineHas(e, /foreach|%|foreach-object/i) && st.E.vars.n === v.sizes.filter((x) => x > 1024).length), exObj('q', 'Réponds.', 'Le nombre affiché par $n.')],
  lesson: () => ['$n = 0 puis $n += 1.', '; sépare les commandes.'],
  flemme: () => '$n = 0, puis $n += 1 dans la boucle.',
});

// ========== 6. Boss : la liste des services ==========
const boss = pmission({
  id: 'ps-z3-boss', zone: 3, n: 6, minutes: 15, boss: true,
  title: 'Le réveil des services',
  words: ['boucle', 'variable'],
  variant: () => { const all = ['Spooler', 'W32Time', 'NinjaRMMAgent', 'LanmanServer', 'WinRM']; const list = shuffle(all).slice(0, 4); return { list, off: list.slice(0, rint(1, 3)) }; },
  ticket: (v) => tk(v, CAT, 'Après la coupure de courant', 'Après la coupure, certains services importants ne sont pas repartis. Leur liste est dans C:\\Scripts\\services.txt. Avec une seule ligne : pour chacun, s’il n’est pas Running, démarre-le. Combien as-tu dû en démarrer ?', 'foreach + if + Start-Service.', 'Tous les services importants tournent.'),
  intro: () => '🧭 On assemble tout : la liste (Get-Content), la boucle (foreach), la condition (if) et l’action (Start-Service). foreach ($n in Get-Content C:\\Scripts\\services.txt) { if ((Get-Service $n).Status -ne \'Running\') { Start-Service $n; "$n démarré" } }',
  schema: () => flow([['📄', 'services.txt', ''], ['🔁', 'foreach', ''], ['❓', 'if pas Running', ''], ['▶️', 'Start-Service', '']], -1),
  kid: () => 'On assemble une liste, une boucle et une condition. Pour chaque service de la liste, on regarde son état, et on démarre ceux qui sont arrêtés. C’est le modèle de la plupart des petits scripts d’administration.',
  compare: () => [
    ['🔁', 'foreach', 'Prendre chaque service de la liste.'],
    ['❓', 'if', 'S’il n’est pas en cours, le démarrer.'],
  ],
  paths: () => [PATH_PS, psPath('Le tour des services', ["foreach ($n in Get-Content C:\\Scripts\\services.txt) { if ((Get-Service $n).Status -ne 'Running') { Start-Service $n; \"$n démarré\" } }"])],
  notes: () => ['Le texte "$n démarré" dans la boucle sert de compte rendu : on voit ce que la boucle a fait.'],
  sim(v, S) { const E = psWorld(v); addFile(E, 'C:\\Scripts\\services.txt', v.list.join('\n') + '\n', NOW - 20 * DAY); for (const s of E.services) if (v.off.includes(s.Name)) s.Status = 'Stopped'; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '⏰ Le réveil', questions: [{ q: 'Combien de services as-tu démarrés ?', a: [String(v.off.length)], ph: 'nombre', why: `${v.off.length} : ${v.off.join(', ')}.` }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-svc' && e.action === 'start' && !lineHas(st.lastLine || {}, /foreach/i)) st.manual = true; if (e.type === 'ps-run') st.lastLine = e; },
  objectives: [openPs, run('Lis la liste : Get-Content C:\\Scripts\\services.txt.', 'Get-Content C:\\Scripts\\services.txt', (e) => cmdIs(e, 'get-content') && lineHas(e, /services\.txt/i)),
    run('Démarre ceux qui sont arrêtés, avec foreach + if.', "foreach ($n in Get-Content C:\\Scripts\\services.txt) { if ((Get-Service $n).Status -ne 'Running') { Start-Service $n; \"$n démarré\" } }", (e, v, st) => lineHas(e, /foreach|%|foreach-object/i) && cmdIs(e, 'start-service') && v.list.every((n) => st.E.services.find((s) => s.Name === n).Status === 'Running')), exObj('q', 'Réponds.', (v) => String(v.off.length))],
  lesson: () => ['Liste + boucle + condition + action.', 'Un compte rendu dans la boucle.'],
  flemme: () => 'foreach + if + Start-Service.',
});

export const PS_Z3 = [variable, liste, foreach, si, compteur, boss];
