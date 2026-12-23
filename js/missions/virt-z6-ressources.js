// Île Virtualisation · Zone 6 · Mémoire et processeurs : la mémoire dynamique, l'avertissement mémoire,
// les processeurs virtuels, le démarrage automatique, la VM gourmande, et le boss « plus de place pour la nouvelle VM ».
import { h, pick, rint, flow, exObj, wrap, ex, tk, vmission, hvServer, hvHost, baseVMs, openHv, hvCoach, act, mkVM, fmtMB } from './virt-common.js';

const CAT = 'Mémoire et processeurs';
const sim = (v, S, H, exs) => { S.st.H = H; return wrap(exs ? ex(S, exs) : null, hvServer({ S, H }).el); };
const fleet = (mod) => { const H = hvHost(); H.vms = baseVMs(); if (mod) mod(H); return H; };
const setHint = (page, ps) => [`Sélectionne la VM › Paramètres… › page « ${page} ».`, ps];

// ========== 1. La mémoire dynamique ==========
const memdyn = vmission({
  id: 'virt-z6-memdyn', zone: 6, n: 1, minutes: 12,
  title: 'La mémoire qui s’adapte',
  words: ['memdyn'],
  variant: () => ({ min: pick([512, 1024]), max: pick([6144, 8192]) }),
  ticket: (v) => tk(v, CAT, 'Optimiser SRV-TEST01', `SRV-TEST01 a 4 Go fixes, mais elle n’en utilise presque jamais autant. Active la mémoire dynamique : démarrage 4096 Mo, minimum ${v.min} Mo, maximum ${v.max} Mo. (Elle est éteinte.)`, 'Activer la mémoire dynamique avec les bonnes valeurs.', 'SRV-TEST01 prend seulement la mémoire dont elle a besoin.'),
  intro: () => '🧭 MÉMOIRE DYNAMIQUE : au lieu d’une quantité fixe, la VM reçoit ce dont elle a besoin, entre un MINIMUM et un MAXIMUM. Hyper-V reprend la mémoire inutilisée pour la donner à d’autres VM. Trois chiffres : DÉMARRAGE (au boot), MINIMUM, MAXIMUM. Ça se règle VM éteinte.',
  schema: () => flow([['⬇️', 'Minimum', ''], ['🚀', 'Démarrage', ''], ['⬆️', 'Maximum', '']], -1),
  kid: () => 'Avec la mémoire dynamique, une VM reçoit plus ou moins de mémoire selon son besoin. On fixe un minimum, un maximum et une valeur de démarrage. L’hôte peut ainsi faire tourner plus de VM. Certains logiciels, comme les bases de données, préfèrent une mémoire fixe.',
  compare: () => [
    ['↕️', 'La mémoire dynamique', 'Paramètres › Mémoire.'],
    ['🔝', 'Le maximum', 'La VM ne le dépassera jamais.'],
  ],
  paths: (v) => [{ goal: 'Mémoire dynamique', clic: ['Gestionnaire Hyper-V', 'SRV-TEST01', 'Paramètres…', 'Mémoire', 'Activer la mémoire dynamique', `${v.min} / ${v.max}`], raccourci: ['PowerShell', `Set-VMMemory -VMName SRV-TEST01 -DynamicMemoryEnabled $true -StartupBytes 4GB -MinimumBytes ${v.min}MB -MaximumBytes ${v.max}MB`] }],
  notes: () => ['Pas de mémoire dynamique pour certains logiciels (bases de données SQL, Exchange) : l’éditeur le précise.'],
  sim(v, S) { return sim(v, S, fleet()); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, act((v) => `Active la mémoire dynamique de SRV-TEST01 (${v.min} à ${v.max} Mo).`, (v) => `SRV-TEST01 › Paramètres… › Mémoire › cocher « Activer la mémoire dynamique » › ${v.min} / ${v.max} › OK.`, (v) => `Set-VMMemory -VMName SRV-TEST01 -DynamicMemoryEnabled $true -MinimumBytes ${v.min}MB -MaximumBytes ${v.max}MB`, (e, v, st) => e.type === 'hv-set' && e.name === 'SRV-TEST01' && (({ dyn, min, max, ram }) => dyn && min === v.min && max === v.max && ram === 4096)(st.H.find('SRV-TEST01')), setHint('Mémoire', 'Set-VMMemory -VMName … -DynamicMemoryEnabled $true -MinimumBytes … -MaximumBytes …'))],
  lesson: () => ['Minimum, démarrage, maximum.', 'Se règle VM éteinte.'],
  flemme: () => 'Démarrage, minimum, maximum.',
});

// ========== 2. L'avertissement mémoire ==========
const avert = vmission({
  id: 'virt-z6-avertissement', zone: 6, n: 2, minutes: 11,
  title: 'La VM qui étouffe',
  words: ['memdyn'],
  variant: () => ({ demand: pick([9200, 10100, 11300]) }),
  ticket: (v) => tk(v, CAT, 'SRV-APP01 très lent', 'Les utilisateurs disent que le logiciel sur SRV-APP01 rame depuis qu’on a ajouté des utilisateurs. Regarde son état mémoire, et donne-lui un maximum assez grand (en Mo, au moins ce qu’elle demande). Elle doit rester allumée.', 'Lire la mémoire demandée, augmenter le maximum.', 'SRV-APP01 a assez de mémoire.'),
  intro: () => '🧭 Avec la mémoire dynamique, si la VM DEMANDE plus que son MAXIMUM, Hyper-V affiche « Avertissement » dans la colonne État mémoire : la VM étouffe et devient lente. Bonne nouvelle : on peut augmenter le maximum pendant qu’elle tourne.',
  schema: () => flow([['📈', 'Demandée', 'plus que le max'], ['⚠️', 'Avertissement', ''], ['⬆️', 'Monter le max', 'à chaud']], -1),
  kid: () => 'Une VM en état « Avertissement » demande plus de mémoire qu’elle n’en reçoit. Elle ralentit. On regarde son maximum : s’il est trop bas, on l’augmente, à condition que l’hôte ait de la mémoire libre. On vérifie ensuite que l’état repasse à OK.',
  compare: () => [
    ['⚠️', 'Le maximum trop bas', 'La demande dépasse ce qui est autorisé.'],
  ],
  paths: () => [{ goal: 'Monter le maximum', clic: ['Gestionnaire Hyper-V', 'SRV-APP01 (État mémoire)', 'Paramètres…', 'Mémoire', 'RAM maximale'], raccourci: ['PowerShell', 'Get-VMMemory -VMName SRV-APP01', 'Set-VMMemory -VMName SRV-APP01 -MaximumBytes …MB'] }],
  notes: () => ['Baisser le maximum, lui, n’est pas toujours possible à chaud.'],
  sim(v, S) { return sim(v, S, fleet((H) => { const x = H.find('SRV-APP01'); x.demand = v.demand; x.max = 8192; }), [{ id: 'q', kind: 'ask', title: '📈 La demande', questions: [{ q: 'Mémoire demandée par SRV-APP01 (en Mo) :', a: [String(v.demand)], ph: 'Mo', why: `${v.demand} Mo, plus que son maximum (8192).` }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-set' && e.name === 'SRV-APP01' && e.what === 'max' && e.value < v.demand) S.coach(`Encore trop petit : elle demande ${v.demand} Mo.`); },
  objectives: [openHv, exObj('q', 'Lis la mémoire demandée.', 'Le détail de SRV-APP01 (Mémoire demandée), ou Get-VMMemory (Demand).'),
    act('Monte le maximum de SRV-APP01 au-dessus de sa demande.', 'SRV-APP01 › Paramètres… › Mémoire › RAM maximale › OK.', (v) => `Set-VMMemory -VMName SRV-APP01 -MaximumBytes ${Math.ceil(v.demand / 1024) * 1024}MB`, (e, v) => e.type === 'hv-set' && e.name === 'SRV-APP01' && e.what === 'max' && e.value >= v.demand, setHint('Mémoire', 'Set-VMMemory -VMName SRV-APP01 -MaximumBytes …MB'))],
  lesson: () => ['Demande > maximum = Avertissement.', 'Le maximum se monte à chaud.'],
  flemme: () => 'Demande plus haute que le maximum : l’augmenter.',
});

// ========== 3. Les processeurs virtuels ==========
const cpu = vmission({
  id: 'virt-z6-cpu', zone: 6, n: 3, minutes: 12,
  title: 'Plus de processeurs',
  words: ['vm'],
  variant: () => ({ n: pick([6, 8]) }),
  ticket: (v) => tk(v, CAT, 'SRV-SQL01 à 100 %', `La base de données SRV-SQL01 est tout le temps à 100 % de processeur. L’éditeur conseille ${v.n} processeurs virtuels (elle en a 4). Fais le changement ce soir (tu peux l’arrêter), puis redémarre-la.`, 'Arrêter, changer les processeurs, redémarrer.', `SRV-SQL01 a ${v.n} processeurs.`),
  intro: () => '🧭 Les PROCESSEURS VIRTUELS d’une VM se partagent les processeurs de l’hôte. On en donne selon le besoin (pas « le maximum pour être tranquille » : trop de processeurs peut même ralentir). Changer leur nombre demande d’ARRÊTER la VM.',
  schema: () => flow([['⏹', 'Arrêter', ''], ['🧮', 'Processeurs', '4 → plus'], ['▶️', 'Redémarrer', '']], -1),
  kid: () => 'On peut donner plus de processeurs virtuels à une VM si le sien est toujours au maximum. Il faut l’arrêter pour changer ce nombre. En donner trop à toutes les VM ne sert à rien : elles attendent toutes les mêmes processeurs réels.',
  compare: () => [
    ['⚙️', 'Un processeur virtuel', 'Du temps de calcul pris sur un processeur de l’hôte.'],
  ],
  paths: (v) => [{ goal: 'Changer les processeurs', clic: ['SRV-SQL01', 'Arrêter…', 'Paramètres…', 'Processeur', String(v.n), 'Démarrer'], raccourci: ['Stop-VM -Name SRV-SQL01', `Set-VMProcessor -VMName SRV-SQL01 -Count ${v.n}`, 'Start-VM -Name SRV-SQL01'] }],
  notes: () => ['Règle simple : jamais plus de processeurs virtuels dans UNE VM que de processeurs logiques sur l’hôte.'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.vms.push(mkVM({ name: 'SRV-SQL01', state: 'running', ram: 16384, cpu: 4, cpuUse: 100, ip: '192.168.10.16' })); })); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, act((v) => `Passe SRV-SQL01 à ${v.n} processeurs virtuels.`, (v) => `SRV-SQL01 › Arrêter… › Paramètres… › Processeur › ${v.n} › OK.`, (v) => `Stop-VM -Name SRV-SQL01 puis Set-VMProcessor -VMName SRV-SQL01 -Count ${v.n}`, (e, v) => e.type === 'hv-set' && e.name === 'SRV-SQL01' && e.what === 'cpu' && e.value === v.n, setHint('Processeur', 'Stop-VM d’abord, puis Set-VMProcessor -VMName … -Count …')),
    act('Redémarre SRV-SQL01.', 'Démarrer.', 'Start-VM -Name SRV-SQL01', (e, v, st) => e.type === 'hv-start' && e.name === 'SRV-SQL01' && e.ok && st.H.find('SRV-SQL01').cpu === v.n)],
  lesson: () => ['Processeurs : selon le besoin.', 'Arrêter pour changer.'],
  flemme: () => 'Arrêter la VM, changer le nombre, redémarrer.',
});

// ========== 4. Le démarrage automatique ==========
const auto = vmission({
  id: 'virt-z6-auto', zone: 6, n: 4, minutes: 12,
  title: 'Après la coupure de courant',
  words: ['vm', 'hote'],
  variant: () => ({ delay: pick([60, 120, 180]) }),
  ticket: (v) => tk(v, CAT, 'Rien n’a redémarré !', `Après la coupure de courant de cette nuit, l’hôte a redémarré mais pas toutes les VM. Règle : SRV-DC01 démarre TOUJOURS automatiquement, tout de suite (0 s). SRV-APP01 démarre TOUJOURS automatiquement aussi, mais ${v.delay} secondes après (elle a besoin de SRV-DC01).`, 'Régler l’action de démarrage automatique et le délai.', 'Les VM redémarreront seules, dans le bon ordre.'),
  intro: () => '🧭 L’ACTION DE DÉMARRAGE AUTOMATIQUE dit ce que fait chaque VM quand l’hôte redémarre : « Ne rien faire », « Redémarrer s’il était en cours d’exécution », ou « Toujours démarrer ». Le DÉLAI permet de faire démarrer d’abord les serveurs dont les autres ont besoin (le contrôleur de domaine en premier).',
  schema: () => flow([['🔌', 'L’hôte redémarre', ''], ['🏛️', 'SRV-DC01', '0 s'], ['📦', 'SRV-APP01', 'après un délai']], -1),
  kid: () => 'Après une coupure de courant, l’hôte redémarre et relance ses VM. On règle pour chacune l’action de démarrage et un délai. Le contrôleur de domaine passe en premier, car les autres serveurs ont besoin de lui pour vérifier les comptes.',
  compare: () => [
    ['1️⃣', 'SRV-DC01', 'Le contrôleur de domaine : démarrage automatique, sans délai.'],
    ['2️⃣', 'SRV-APP01', 'L’application : avec un délai de quelques minutes.'],
  ],
  paths: (v) => [{ goal: 'Démarrage automatique', clic: ['La VM', 'Paramètres…', 'Action de démarrage automatique', 'Toujours démarrer', `délai`], raccourci: ['Set-VM -Name SRV-DC01 -AutomaticStartAction Start -AutomaticStartDelay 0', `Set-VM -Name SRV-APP01 -AutomaticStartAction Start -AutomaticStartDelay ${v.delay}`] }],
  notes: () => ['Le contrôleur de domaine (Active Directory, DNS) démarre toujours en premier : les autres serveurs en ont besoin.'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.find('SRV-DC01').auto = 'Nothing'; H.find('SRV-APP01').auto = 'Nothing'; })); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, act('SRV-DC01 : toujours démarrer, délai 0.', 'SRV-DC01 › Paramètres… › Action de démarrage automatique › Toujours démarrer automatiquement.', 'Set-VM -Name SRV-DC01 -AutomaticStartAction Start -AutomaticStartDelay 0', (e, v, st) => e.type === 'hv-set' && e.name === 'SRV-DC01' && st.H.find('SRV-DC01').auto === 'Start' && st.H.find('SRV-DC01').delay === 0, setHint('Action de démarrage automatique', 'Set-VM -Name … -AutomaticStartAction Start -AutomaticStartDelay …')),
    act((v) => `SRV-APP01 : toujours démarrer, délai ${v.delay} s.`, (v) => `SRV-APP01 › Paramètres… › Action de démarrage automatique › Toujours démarrer › délai ${v.delay}.`, (v) => `Set-VM -Name SRV-APP01 -AutomaticStartAction Start -AutomaticStartDelay ${v.delay}`, (e, v, st) => e.type === 'hv-set' && e.name === 'SRV-APP01' && st.H.find('SRV-APP01').auto === 'Start' && st.H.find('SRV-APP01').delay === v.delay, setHint('Action de démarrage automatique', 'Set-VM -Name … -AutomaticStartAction Start -AutomaticStartDelay …'))],
  lesson: () => ['Toujours démarrer / s’il tournait / rien.', 'Le délai fait l’ordre.', 'Le DC en premier.'],
  flemme: () => 'Domaine d’abord, applications ensuite.',
});

// ========== 5. La VM gourmande ==========
const gourmand = vmission({
  id: 'virt-z6-gourmand', zone: 6, n: 5, minutes: 10,
  title: 'Qui mange tout ?',
  words: ['vm', 'hote'],
  variant: () => ({ vm: pick(['SRV-FIC01', 'SRV-APP01', 'SRV-DC01']), use: rint(82, 97) }),
  ticket: (v) => tk(v, CAT, 'L’hôte rame', 'Toutes les VM de SRV-HV01 sont lentes depuis ce matin. Trouve quelle VM utilise le plus de processeur, et combien (en %).', 'Trouver la VM la plus gourmande.', 'On sait qui ralentit tout le monde.'),
  intro: () => '🧭 Quand tout l’hôte rame, on cherche la VM GOURMANDE : la colonne « Utilisation UC » du Gestionnaire Hyper-V (le processeur), et « Mémoire affectée ». En PowerShell : Get-VM affiche CPUUsage(%) et MemoryAssigned. Ensuite on regarde DANS cette VM ce qui tourne (Gestionnaire des tâches).',
  schema: () => flow([['🐌', 'Tout rame', ''], ['🔎', 'Utilisation UC', 'par VM'], ['🐷', 'La gourmande', '']], -1),
  kid: () => 'L’hôte n’a plus de mémoire libre. On trie les VM par mémoire utilisée pour trouver celle qui en prend le plus. Souvent, c’est une VM de test réglée trop haut. On réduit son maximum avant de penser à acheter de la mémoire.',
  compare: () => [
    ['📊', 'La VM gourmande', 'Colonne « Mémoire affectée » du Gestionnaire Hyper-V.'],
  ],
  paths: () => [{ goal: 'Trouver la gourmande', clic: ['Gestionnaire Hyper-V', 'colonne Utilisation UC'], raccourci: ['PowerShell', 'Get-VM'] }],
  notes: () => ['Souvent : une sauvegarde, un antivirus ou une mise à jour qui tourne au mauvais moment.'],
  sim(v, S) { return sim(v, S, fleet((H) => { H.find(v.vm).cpuUse = v.use; }), [{ id: 'q', kind: 'ask', title: '🐷 La gourmande', questions: [{ q: 'Quelle VM utilise le plus de processeur ?', a: [v.vm, v.vm.toLowerCase()], ph: 'SRV-…', why: v.vm }, { q: 'Combien (en %) ?', a: [String(v.use), `${v.use} %`, `${v.use}%`], ph: '%', why: `${v.use} %` }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, act('Affiche l’utilisation des VM.', 'La liste du Gestionnaire Hyper-V (colonne Utilisation UC).', 'Get-VM', (e, v) => (v.route === 'clic' ? false : e.type === 'hv-list'), ['La colonne « Utilisation UC ».', 'Get-VM']), exObj('q', 'Réponds.', 'La plus grosse valeur de la colonne UC (CPUUsage).')],
  lesson: () => ['Utilisation UC par VM.', 'Get-VM.', 'Puis regarder dans la VM.'],
  flemme: () => 'Trier par mémoire, corriger la plus grosse.',
});
gourmand.objectives[1] = { ...gourmand.objectives[1], done: (e, v) => (v.route === 'clic' ? e.type === 'app-open' && e.id === 'hyperv' : e.type === 'hv-list') };

// ========== 6. Boss : plus de place pour la nouvelle VM ==========
const boss = vmission({
  id: 'virt-z6-boss', zone: 6, n: 6, minutes: 15, boss: true,
  title: 'La nouvelle VM ne rentre pas',
  words: ['memdyn', 'hote'],
  ticket: (v) => tk(v, CAT, 'SRV-RDS01 ne démarre pas', 'La nouvelle VM SRV-RDS01 (bureaux à distance) a 16 Go fixes et refuse de démarrer. Elle n’a besoin de 16 Go qu’aux heures de pointe. Note combien de mémoire l’hôte a de libre, puis donne-lui la mémoire dynamique (démarrage 2048 Mo, minimum 2048 Mo, maximum 16384 Mo) et démarre-la.', 'Lire la mémoire libre, mémoire dynamique, démarrer.', 'SRV-RDS01 tourne sans prendre toute la mémoire.'),
  intro: () => '👑 Une VM ne démarre que si l’hôte a assez de mémoire LIBRE pour sa mémoire de démarrage. Avec la mémoire dynamique, elle démarre petit, puis grandit si besoin et si l’hôte en a. Méthode : lire le message d’erreur, regarder la mémoire libre de l’hôte, régler la VM.',
  schema: (v, st) => flow([['🧠', 'Mémoire libre', st.f ? '✓' : ''], ['🩳', 'Dynamique', st.d ? '✓' : ''], ['▶️', 'Démarrer', st.s ? '✓' : '']], [st.f, st.d, st.s].filter(Boolean).length - 1),
  kid: () => 'La nouvelle VM demande 16 Go d’un coup, et l’hôte ne les a pas. On utilise la mémoire dynamique : un démarrage bas, et un maximum pour les moments chargés. On vérifie que le total reste raisonnable pour l’hôte.',
  compare: () => [
    ['⚠️', '16 Go fixes', 'Réservés dès le démarrage : refusé.'],
    ['✅', 'Démarrage 2 Go dynamique', 'Démarre, puis augmente selon le besoin.'],
  ],
  paths: () => [{ goal: 'Faire rentrer la VM', clic: ['la ligne du haut (libre pour les VM)', 'SRV-RDS01 › Paramètres… › Mémoire', 'Démarrer'], raccourci: ['Get-VMHost', 'Set-VMMemory -VMName SRV-RDS01 -DynamicMemoryEnabled $true -StartupBytes 2GB -MinimumBytes 2GB -MaximumBytes 16GB', 'Start-VM -Name SRV-RDS01'] }],
  notes: () => ['Si même comme ça elle ne rentre pas : il faut plus de mémoire dans l’hôte, ou déplacer des VM vers un autre hôte.'],
  sim(v, S) { const H = fleet((H) => { H.vms.push(mkVM({ name: 'SRV-SQL01', state: 'running', ram: 16384, cpu: 4, ip: '192.168.10.16' }), mkVM({ name: 'SRV-RDS02', state: 'running', ram: 24576, cpu: 6, ip: '192.168.10.22' }), mkVM({ name: 'SRV-RDS01', ram: 16384, cpu: 6, ip: '192.168.10.21' })); }); const free = Math.max(0, H.freeRam()); return sim(v, S, H, [{ id: 'free', kind: 'ask', title: '🧠 La mémoire libre', questions: [{ q: 'Mémoire libre pour les VM sur l’hôte (en Mo) :', a: [String(free), `${free} mo`, `${free / 1024} go`, `${free / 1024}go`], ph: 'Mo', why: fmtMB(free) }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-start' && e.name === 'SRV-RDS01' && !e.ok) S.coach('Refusé : pas assez de mémoire libre. Lis le message, puis passe-la en mémoire dynamique (VM éteinte).'); if (e.type === 'ex-done') st.f = true; if (e.type === 'hv-set' && e.name === 'SRV-RDS01') st.d = st.H.find('SRV-RDS01').dyn; if (e.type === 'hv-start' && e.name === 'SRV-RDS01' && e.ok) st.s = true; },
  objectives: [openHv, exObj('free', 'Note la mémoire libre de l’hôte.', 'La ligne du haut du Gestionnaire, ou Get-VMHost.'),
    act('Donne à SRV-RDS01 la mémoire dynamique (2048 / 2048 / 16384).', 'SRV-RDS01 › Paramètres… › Mémoire › RAM 2048, cocher dynamique, min 2048, max 16384 › OK.', 'Set-VMMemory -VMName SRV-RDS01 -DynamicMemoryEnabled $true -StartupBytes 2GB -MinimumBytes 2GB -MaximumBytes 16GB', (e, v, st) => e.type === 'hv-set' && e.name === 'SRV-RDS01' && (({ dyn, ram, min, max }) => dyn && ram === 2048 && min === 2048 && max === 16384)(st.H.find('SRV-RDS01')), setHint('Mémoire', 'Set-VMMemory -VMName SRV-RDS01 -DynamicMemoryEnabled $true -StartupBytes 2GB -MinimumBytes 2GB -MaximumBytes 16GB')),
    act('Démarre SRV-RDS01.', 'Démarrer.', 'Start-VM -Name SRV-RDS01', (e) => e.type === 'hv-start' && e.name === 'SRV-RDS01' && e.ok)],
  lesson: () => ['Il faut la mémoire de démarrage libre.', 'Dynamique = démarrer petit.'],
  flemme: () => 'Démarrage bas, maximum adapté.',
});

export const VIRT_Z6 = [memdyn, avert, cpu, auto, gourmand, boss];
