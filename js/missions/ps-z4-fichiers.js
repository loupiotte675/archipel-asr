// Île PowerShell · Zone 4 · Fichiers et CSV : chercher des fichiers, lire la fin d'un journal, écrire un rapport,
// lire un CSV, fabriquer un CSV, et le boss « le ménage des vieux journaux ».
import { pick, rint, shuffle, flow, exObj, pmission, psWorld, psSim, openPs, psCoach, run, did, cmdIs, lineHas, addFile, readFile, tk, PATH_PS, psPath, NOW, DAY } from './ps-common.js';

const CAT = 'Fichiers et CSV';

// ========== 1. Chercher des fichiers ==========
const chercher = pmission({
  id: 'ps-z4-chercher', zone: 4, n: 1, minutes: 10,
  title: 'Fouiller les sous-dossiers',
  words: ['powershell'],
  variant: () => ({ a: rint(1, 3), b: rint(1, 3), c: rint(0, 2) }),
  ticket: (v) => tk(v, CAT, 'Où sont les journaux ?', 'L’éditeur demande tous les fichiers .log de C:\\Applis, Y COMPRIS dans les sous-dossiers. Combien y en a-t-il ?', 'Chercher avec -Recurse et -Filter.', 'Les journaux sont trouvés.'),
  intro: () => '🧭 Get-ChildItem liste un dossier. -Recurse descend dans TOUS les sous-dossiers. -Filter *.log garde seulement les .log. Ensemble : Get-ChildItem C:\\Applis -Recurse -Filter *.log. Pour compter : ajoute | Measure-Object, ou entoure de ( ).Count.',
  schema: () => flow([['📁', 'C:\\Applis', ''], ['⤵️', '-Recurse', 'tous les sous-dossiers'], ['🔎', '-Filter *.log', '']], -1),
  kid: () => 'Get-ChildItem liste le contenu d’un dossier. Avec -Recurse, il cherche aussi dans tous les sous-dossiers. -Filter garde seulement les noms voulus. Des erreurs « Accès refusé » sur certains dossiers sont normales sans droits d’administrateur.',
  compare: () => [
    ['⤵️', '-Recurse', 'Cherche dans tous les sous-dossiers.'],
    ['🔎', '-Filter', '*.log : seulement les fichiers qui finissent par .log.'],
  ],
  paths: () => [PATH_PS, psPath('Chercher partout', ['Get-ChildItem C:\\Applis -Recurse -Filter *.log'])],
  notes: () => ['Sur un gros disque, -Recurse peut être long : vise le bon dossier de départ.'],
  sim(v, S) { const E = psWorld(v); let k = 0; for (const [dir, n] of [['C:\\Applis\\Compta\\Logs', v.a], ['C:\\Applis\\Paie', v.b], ['C:\\Applis', v.c]]) for (let i = 0; i < n; i++) addFile(E, `${dir}\\journal-${++k}.log`, 'ok\n'.repeat(k * 9), NOW - k * DAY); addFile(E, 'C:\\Applis\\Compta\\config.ini', '[base]\n'); addFile(E, 'C:\\Applis\\Paie\\lisezmoi.txt', 'texte'); const n = v.a + v.b + v.c; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🔎 Trouvés', questions: [{ q: 'Combien de .log en tout ?', a: [String(n)], ph: 'nombre', why: String(n) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-run' && cmdIs(e, 'get-childitem') && /applis/i.test(e.line) && !/-r/i.test(e.line) && !st.cR) { st.cR = true; S.coach('Sans -Recurse, tu ne vois que le premier niveau. Ajoute -Recurse.'); } },
  objectives: [openPs, run('Cherche tous les .log de C:\\Applis et ses sous-dossiers.', 'Get-ChildItem C:\\Applis -Recurse -Filter *.log', (e, v) => cmdIs(e, 'get-childitem') && lineHas(e, /-r/i) && (e.out.filter((x) => /\.log$/i.test(x.Name || '')).length === v.a + v.b + v.c || e.out[0]?.Count === v.a + v.b + v.c || e.out[0] === v.a + v.b + v.c)), exObj('q', 'Réponds.', 'Compte les .log.')],
  lesson: () => ['-Recurse = partout.', '-Filter *.log.'],
  flemme: () => 'Get-ChildItem -Recurse -Filter *.log',
});

// ========== 2. La fin du journal ==========
const fin = pmission({
  id: 'ps-z4-fin', zone: 4, n: 2, minutes: 10,
  title: 'La dernière ligne',
  words: ['powershell'],
  variant: () => ({ code: pick(['0x80070005', '0x8007000E', '0x80004005', '0x80070020']), n: rint(40, 90) }),
  ticket: (v) => tk(v, CAT, 'La sauvegarde a échoué', 'La sauvegarde de cette nuit a échoué. Le journal est C:\\Logs\\sauvegarde.log (très long). Lis seulement les 5 dernières lignes : quel est le code d’erreur ?', 'Lire la fin d’un fichier avec -Tail.', 'Le code d’erreur est dans le ticket.'),
  intro: () => '🧭 Get-Content lit un fichier texte (alias : cat, type). Un journal peut faire des milliers de lignes, mais le problème est souvent À LA FIN : -Tail 5 lit les 5 dernières lignes. (-TotalCount 5 lit les 5 premières.)',
  schema: () => flow([['📄', 'sauvegarde.log', 'des centaines de lignes'], ['⏬', '-Tail 5', 'les 5 dernières'], ['🎯', 'Le code', '']], -1),
  kid: () => 'Un fichier journal peut avoir des milliers de lignes. Les plus récentes sont à la fin. Get-Content -Tail affiche seulement les dernières. En ajoutant -Wait, on voit les nouvelles lignes arriver pendant qu’on refait la panne.',
  compare: () => [
    ['⏬', '-Tail', '-Tail 5 : les 5 dernières lignes.'],
  ],
  paths: () => [PATH_PS, psPath('La fin du journal', ['Get-Content C:\\Logs\\sauvegarde.log -Tail 5'])],
  notes: () => ['Get-Content … -Wait suit le fichier en direct (comme tail -f sous Linux).'],
  sim(v, S) { const E = psWorld(v); const lines = []; for (let i = 0; i < v.n; i++) lines.push(`02:${String(i % 60).padStart(2, '0')} Copie du dossier ${i + 1} : OK`); lines.push('03:12 Copie de D:\\Partage\\Compta…', `03:12 ERREUR ${v.code} : accès refusé au fichier verrouillé`, '03:12 Sauvegarde interrompue', '03:13 Fin : ÉCHEC'); addFile(E, 'C:\\Logs\\sauvegarde.log', lines.join('\n') + '\n', NOW - 6 * 3600000); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🎯 Le code', questions: [{ q: 'Le code d’erreur :', a: [v.code, v.code.toLowerCase()], ph: '0x…', why: v.code }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Lis les 5 dernières lignes du journal.', 'Get-Content C:\\Logs\\sauvegarde.log -Tail 5', (e) => cmdIs(e, 'get-content') && lineHas(e, /-tail/i) && e.out.length <= 10), exObj('q', 'Réponds.', (v) => v.code)],
  lesson: () => ['Get-Content lit.', '-Tail = la fin.'],
  flemme: () => 'Get-Content fichier -Tail 5',
});

// ========== 3. Écrire un rapport ==========
const ecrire = pmission({
  id: 'ps-z4-ecrire', zone: 4, n: 3, minutes: 10,
  title: 'Le rapport dans un fichier',
  words: ['pipeline'],
  variant: () => ({ off: shuffle(['Spooler', 'W32Time', 'NinjaRMMAgent']).slice(0, rint(1, 2)) }),
  ticket: (v) => tk(v, CAT, 'Envoie-moi la liste', 'Je ne suis pas devant le serveur. Mets la liste des services arrêtés dans le fichier C:\\Temp\\arretes.txt, je le récupérerai.', 'Écrire un résultat dans un fichier avec Out-File.', 'Le fichier est prêt.'),
  intro: () => '🧭 Out-File envoie ce qui s’affiche dans un FICHIER au lieu de l’écran : … | Out-File C:\\Temp\\arretes.txt. (Set-Content écrit du texte simple ; Add-Content ajoute à la fin ; Out-File -Append aussi.) Ensuite, Get-Content pour vérifier.',
  schema: () => flow([['⚙️', 'Get-Service | Where…', ''], ['📝', 'Out-File', 'C:\\Temp\\arretes.txt'], ['👀', 'Get-Content', 'vérifier']], -1),
  kid: () => 'Out-File enregistre le résultat d’une commande dans un fichier texte. On peut le joindre à un ticket ou l’envoyer à un collègue. Attention : sans -Append, un fichier existant est remplacé sans avertissement.',
  compare: () => [
    ['📝', 'Out-File', 'Écrit dans un fichier texte.'],
    ['➕', '-Append', 'Ajoute à la fin, sans effacer.'],
  ],
  paths: () => [PATH_PS, psPath('Écrire puis vérifier', ["Get-Service | Where-Object Status -eq 'Stopped' | Out-File C:\\Temp\\arretes.txt", 'Get-Content C:\\Temp\\arretes.txt'])],
  notes: () => ['Out-File remplace le fichier s’il existe déjà (sauf avec -Append).'],
  sim(v, S) { const E = psWorld(v); for (const s of E.services) if (v.off.includes(s.Name)) s.Status = 'Stopped'; return psSim(S, E); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, did('Écris les services arrêtés dans C:\\Temp\\arretes.txt.', "Get-Service | Where-Object Status -eq 'Stopped' | Out-File C:\\Temp\\arretes.txt", 'ps-file', (e, v, st) => /^c:\\temp\\arretes\.txt$/i.test(e.path) && v.off.every((n) => (readFile(st.E, 'C:\\Temp\\arretes.txt') || '').includes(n)) && !(readFile(st.E, 'C:\\Temp\\arretes.txt') || '').includes('Running'), 'Filtre d’abord (Where-Object), puis | Out-File C:\\Temp\\arretes.txt.'),
    run('Vérifie le fichier.', 'Get-Content C:\\Temp\\arretes.txt', (e) => cmdIs(e, 'get-content') && lineHas(e, /arretes\.txt/i))],
  lesson: () => ['Out-File = vers un fichier.', 'Get-Content pour vérifier.'],
  flemme: () => '… | Out-File chemin (-Append pour ajouter).',
});

// ========== 4. Lire un CSV ==========
const lireCsv = pmission({
  id: 'ps-z4-csv', zone: 4, n: 4, minutes: 12,
  title: 'Le tableau Excel',
  words: ['csv'],
  variant: () => { const pcs = Array.from({ length: 7 }, (_, i) => `PC-${pick(['COMPTA', 'RH', 'COM', 'LOG'])}-${String(i + 3).padStart(2, '0')}`); const etats = pcs.map(() => (Math.random() < 0.3 ? 'En panne' : 'OK')); if (!etats.includes('En panne')) etats[rint(0, 6)] = 'En panne'; return { pcs, etats }; },
  ticket: (v) => tk(v, CAT, 'Quels PC sont en panne ?', 'Le fichier d’inventaire C:\\Scripts\\materiel.csv (fait sous Excel) contient tous les PC. Affiche seulement ceux dont l’Etat est « En panne ». Combien y en a-t-il ?', 'Lire un CSV et le filtrer.', 'La liste des pannes est faite.'),
  intro: () => '🧭 Un CSV, c’est un tableau en texte : la 1re ligne donne les noms des colonnes, les autres les valeurs, séparées par des virgules… ou des POINTS-VIRGULES (Excel en français). Import-Csv transforme chaque ligne en OBJET, avec une propriété par colonne. Avec des ; il faut -Delimiter \';\'. Ensuite : Where-Object Etat -eq \'En panne\'.',
  schema: () => flow([['📊', 'materiel.csv', 'Nom;Etat;Service'], ['📥', 'Import-Csv', '-Delimiter ;'], ['🥅', 'Where-Object', 'Etat -eq En panne']], -1),
  kid: () => 'Un fichier CSV est un tableau en texte : une ligne par élément, des colonnes séparées par une virgule ou un point-virgule. Import-Csv transforme chaque ligne en objet. Avec Excel en français, le séparateur est souvent « ; » : il faut le préciser avec -Delimiter.',
  compare: () => [
    ['📊', 'Le CSV', 'La première ligne contient les noms des colonnes.'],
    ['📥', 'Import-Csv', 'Chaque colonne devient une propriété : $_.Nom.'],
  ],
  paths: () => [PATH_PS, psPath('Lire et filtrer', ["Import-Csv C:\\Scripts\\materiel.csv -Delimiter ';' | Where-Object Etat -eq 'En panne'"])],
  notes: () => ['Get-Content affiche le CSV brut : pratique pour voir le séparateur utilisé.'],
  sim(v, S) { const E = psWorld(v); addFile(E, 'C:\\Scripts\\materiel.csv', 'Nom;Etat;Service\n' + v.pcs.map((p, i) => `${p};${v.etats[i]};${p.split('-')[1]}`).join('\n') + '\n', NOW - 4 * DAY); const n = v.etats.filter((x) => x === 'En panne').length; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '📊 Les pannes', questions: [{ q: 'Combien de PC en panne ?', a: [String(n)], ph: 'nombre', why: String(n) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Affiche les PC « En panne » du CSV.', "Import-Csv C:\\Scripts\\materiel.csv -Delimiter ';' | Where-Object Etat -eq 'En panne'", (e) => cmdIs(e, 'import-csv', 'where-object') && e.out.length > 0 && e.out.every((x) => x.Etat === 'En panne')), exObj('q', 'Réponds.', 'Compte les lignes.')],
  lesson: () => ['Import-Csv : une ligne = un objet.', '-Delimiter \';\' pour Excel FR.'],
  flemme: () => 'Import-Csv fichier : une ligne = un objet.',
});

// ========== 5. Fabriquer un CSV ==========
const exportCsv = pmission({
  id: 'ps-z4-export', zone: 4, n: 5, minutes: 12,
  title: 'Un fichier pour Excel',
  words: ['csv'],
  ticket: (v) => tk(v, CAT, 'La liste des processus pour Excel', 'La direction veut ouvrir la liste des processus dans Excel : seulement les colonnes Name, Id et CPU, dans C:\\Temp\\processus.csv, avec des points-virgules, et sans la ligne #TYPE en haut.', 'Exporter en CSV propre.', 'Le CSV s’ouvre bien dans Excel.'),
  intro: () => '🧭 Export-Csv fait l’inverse d’Import-Csv : il écrit les objets dans un CSV. On choisit d’abord les colonnes (Select-Object), puis : Export-Csv C:\\Temp\\processus.csv -NoTypeInformation -Delimiter \';\'. -NoTypeInformation enlève la ligne « #TYPE » qui gêne Excel. ⚠️ Jamais Format-Table avant Export-Csv : Format-Table fabrique de l’AFFICHAGE, pas des données.',
  schema: () => flow([['🧠', 'Get-Process', ''], ['✂️', 'Select-Object', 'Name, Id, CPU'], ['📤', 'Export-Csv', '-NoTypeInformation -Delimiter ;']], -1),
  kid: () => 'Export-Csv enregistre des objets dans un tableau qu’Excel sait ouvrir. On choisit avant les colonnes avec Select-Object. Ne jamais mettre Format-Table avant : il prépare un affichage, et le fichier obtenu est inutilisable.',
  compare: () => [
    ['📤', 'Export-Csv', '-NoTypeInformation évite une ligne technique en haut du fichier.'],
    ['🚫', 'Format-Table', 'Seulement pour l’écran, toujours en dernier.'],
  ],
  paths: () => [PATH_PS, psPath('Exporter', ["Get-Process | Select-Object Name, Id, CPU | Export-Csv C:\\Temp\\processus.csv -NoTypeInformation -Delimiter ';'"])],
  notes: () => ['Sous PowerShell 7, -NoTypeInformation est le comportement par défaut.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'choose', title: '📤 Pourquoi ?', questions: [{ q: 'Pourquoi pas … | Format-Table | Export-Csv ?', options: [{ t: 'Format-Table produit de l’affichage, plus des données', ok: true, f: 'Oui : on formate toujours en DERNIER, seulement pour l’écran.' }, { t: 'C’est plus lent', f: 'Non, le problème est que le CSV serait faux.' }] }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-file' && e.action === 'csv' && /processus\.csv$/i.test(e.path)) { const t = readFile(st.E, e.path) || ''; if (t.startsWith('#TYPE')) S.coach('Il reste la ligne #TYPE en haut : ajoute -NoTypeInformation.'); else if (!t.includes(';')) S.coach('Séparateur : la virgule. Excel en français préfère -Delimiter \';\'.'); else if (e.cols.length !== 3) S.coach('Trop de colonnes : Select-Object Name, Id, CPU avant Export-Csv.'); } },
  objectives: [openPs, did('Exporte Name, Id et CPU dans C:\\Temp\\processus.csv (sans #TYPE, avec ;).', "Get-Process | Select-Object Name, Id, CPU | Export-Csv C:\\Temp\\processus.csv -NoTypeInformation -Delimiter ';'", 'ps-file', (e, v, st) => e.action === 'csv' && /^c:\\temp\\processus\.csv$/i.test(e.path) && e.cols.map((c) => c.toLowerCase()).sort().join() === 'cpu,id,name' && !(readFile(st.E, e.path) || '').startsWith('#TYPE') && (readFile(st.E, e.path) || '').split('\n')[0].includes(';'), 'Select-Object Name, Id, CPU | Export-Csv … -NoTypeInformation -Delimiter \';\''), exObj('q', 'Réponds.', 'Format-Table = de l’affichage.')],
  lesson: () => ['Select puis Export-Csv.', '-NoTypeInformation, -Delimiter \';\'.', 'Jamais Format-Table avant.'],
  flemme: () => 'Select-Object, puis Export-Csv -NoTypeInformation.',
});

// ========== 6. Boss : le ménage ==========
const boss = pmission({
  id: 'ps-z4-boss', zone: 4, n: 6, minutes: 15, boss: true,
  title: 'Le grand ménage',
  words: ['pipeline'],
  variant: () => ({ ages: shuffle([3, 8, 15, 22, 35, 41, 50, 64, 90, 120]).slice(0, rint(6, 9)) }),
  ticket: (v) => tk(v, CAT, 'Le disque se remplit', 'Le disque C: de SRV-DC01 se remplit à cause des vieux journaux de C:\\Logs\\Appli. Règle de l’entreprise : on garde 30 jours. Supprime les .log modifiés il y a PLUS de 30 jours, et pas les autres ! Combien en as-tu supprimé ?', 'Filtrer par date puis supprimer.', 'Le disque respire.'),
  intro: () => '🧭 La date d’un fichier : LastWriteTime. (Get-Date).AddDays(-30) = il y a 30 jours. Donc : Get-ChildItem C:\\Logs\\Appli -Filter *.log | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } (-lt = « plus petit », donc plus ANCIEN). ⚠️ Avant de supprimer, on AFFICHE d’abord la liste pour vérifier ; ensuite seulement on ajoute | Remove-Item.',
  schema: () => flow([['📁', 'Les .log', ''], ['📅', 'LastWriteTime -lt', 'il y a 30 jours'], ['👀', 'Vérifier', ''], ['🗑️', 'Remove-Item', '']], -1),
  kid: () => 'Pour supprimer de vieux fichiers, on filtre sur leur date de modification. On affiche d’abord la liste et on la lit. Ensuite seulement, on supprime. Remove-Item ne passe pas par la corbeille : une erreur est définitive.',
  compare: () => [
    ['📅', 'LastWriteTime', 'La date de dernière modification du fichier.'],
    ['👀', 'Afficher avant', 'Lancer sans Remove-Item, ou ajouter -WhatIf pour simuler.'],
  ],
  paths: () => [PATH_PS, psPath('Vérifier puis supprimer', ['Get-ChildItem C:\\Logs\\Appli -Filter *.log | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) }', 'Get-ChildItem C:\\Logs\\Appli -Filter *.log | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item'])],
  notes: () => ['-WhatIf sur Remove-Item montre ce qui SERAIT supprimé, sans rien faire : le meilleur ami du technicien prudent.'],
  sim(v, S) { const E = psWorld(v); v.ages.forEach((a, i) => addFile(E, `C:\\Logs\\Appli\\appli-${String(i + 1).padStart(2, '0')}.log`, 'x'.repeat(300), NOW - a * DAY)); addFile(E, 'C:\\Logs\\Appli\\config.xml', '<conf/>', NOW - 200 * DAY); const n = v.ages.filter((a) => a > 30).length; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🗑️ Le ménage', questions: [{ q: 'Combien de .log supprimés ?', a: [String(n)], ph: 'nombre', why: String(n) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-file' && e.action === 'remove') { const left = [...st.E.fs.values()].filter((f) => /\\logs\\appli\\/i.test(f.path)); if (!left.some((f) => /config\.xml$/i.test(f.path))) S.coach('Aïe : config.xml a été supprimé ! Le filtre devait garder seulement les .log.'); else if (left.filter((f) => /\.log$/i.test(f.path)).length < v.ages.filter((a) => a <= 30).length) S.coach('Aïe : des journaux récents ont été supprimés. Vérifie TOUJOURS la liste avant Remove-Item.'); } },
  objectives: [openPs, run('Affiche d’abord les .log de plus de 30 jours.', 'Get-ChildItem C:\\Logs\\Appli -Filter *.log | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) }', (e, v) => cmdIs(e, 'get-childitem', 'where-object') && !cmdIs(e, 'remove-item') && e.out.length === v.ages.filter((a) => a > 30).length),
    did('Supprime-les (et seulement eux).', 'Get-ChildItem C:\\Logs\\Appli -Filter *.log | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item', 'ps-file', (e, v, st) => { if (e.action !== 'remove') return false; const left = [...st.E.fs.values()].filter((f) => /\\logs\\appli\\/i.test(f.path)); return left.length === v.ages.filter((a) => a <= 30).length + 1 && left.some((f) => /config\.xml$/i.test(f.path)); }, 'Reprends la ligne qui affiche (flèche ↑) et ajoute | Remove-Item à la fin.'), exObj('q', 'Réponds.', (v) => String(v.ages.filter((a) => a > 30).length))],
  lesson: () => ['LastWriteTime et AddDays(-30).', 'Afficher AVANT de supprimer.', '-WhatIf.'],
  flemme: () => 'Filtrer, vérifier, puis Remove-Item.',
});

export const PS_Z4 = [chercher, fin, ecrire, lireCsv, exportCsv, boss];
