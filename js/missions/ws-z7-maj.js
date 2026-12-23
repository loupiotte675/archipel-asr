// Île Windows Server · Zone 7 · Mises à jour : rechercher, installer et redémarrer, vérifier un correctif (Get-HotFix),
// les heures d'activité, le redémarrage en attente, et le boss « la maintenance du mardi soir ».
import { pick, rint, shuffle, flow, exObj, wmission, wsWorld, wsSim, openTool, act, look, tk, paths, KB_LIST, R } from './ws-common.js';

const CAT = 'Mises à jour';
const upd = (kb, title, size, state = 'pending') => ({ kb, title, size, state });
const MONTH = () => { const k = shuffle(KB_LIST.slice(4)); return [upd(k[0], 'Mise à jour cumulative pour Windows Server (sécurité)', '812 Mo'), upd(k[1], 'Mise à jour de sécurité pour .NET Framework', '64 Mo'), upd(k[2], 'Mise à jour du renseignement de sécurité de Microsoft Defender', '91 Mo')]; };
const PSWU = 'Le module PSWindowsUpdate (installé par l’équipe) ajoute Get-WindowsUpdate, Install-WindowsUpdate et Get-WURebootStatus.';

// ========== 1. Rechercher ==========
const check = wmission({
  id: 'ws-z7-check', zone: 7, n: 1, minutes: 9,
  title: 'Le serveur est-il à jour ?',
  words: ['windowsupdate', 'correctif'],
  variant: () => ({ n: rint(1, 3) }),
  ticket: (v) => tk(v, CAT, 'Patch Tuesday', 'Microsoft a publié ses mises à jour du mois (le « Patch Tuesday », 2e mardi). Combien de mises à jour attendent sur SRV-DC01 ?', 'Rechercher les mises à jour.', 'On sait ce qui attend.'),
  intro: () => `🧭 Serveur local › « Dernière recherche de mises à jour » ouvre Windows Update › Rechercher des mises à jour. En PowerShell : Get-WindowsUpdate liste ce qui attend. ${PSWU}`,
  schema: () => flow([['📅', 'Patch Tuesday', '2e mardi'], ['🔎', 'Rechercher', ''], ['📋', 'La liste', 'ce qui attend']], -1),
  kid: () => 'Sur un serveur, on vérifie les mises à jour sans les installer tout de suite. On note leur nom et leur numéro KB, puis on choisit une date. Un serveur jamais mis à jour garde des failles connues, que des pirates savent utiliser.',
  compare: () => [
    ['🔍', 'Rechercher', 'Paramètres › Windows Update.'],
    ['🩹', 'Une mise à jour', 'Identifiée par un numéro KB.'],
  ],
  paths: () => paths('wu', ['Rechercher des mises à jour', 'Compter'], ['Get-WindowsUpdate']),
  notes: () => ['Dans une entreprise, les mises à jour sont souvent pilotées par l’outil de gestion (NinjaOne, WSUS) : on vérifie quand même à la main sur un serveur important.'],
  sim(v, S) { const { E, W } = wsWorld(v); W.updates = MONTH().slice(0, v.n).map((u) => ({ ...u, state: 'hidden' })); return wsSim(S, E, W, [], [{ id: 'q', kind: 'ask', title: '📬 Le courrier', questions: [{ q: 'Nombre de mises à jour disponibles :', a: [String(v.n)], ph: 'nombre', why: String(v.n) }] }]); },
  objectives: [openTool('wu'), act('Recherche les mises à jour.', ['Windows Update › Rechercher des mises à jour.', 'Get-WindowsUpdate'], 'wu-check', () => true, 'La recherche se lance d’un bouton (ou d’une commande).'), exObj('q', 'Compte-les.', (v) => String(v.n))],
  lesson: () => ['Patch Tuesday = 2e mardi.', 'Rechercher, puis lire la liste.'],
  flemme: () => 'Rechercher, noter, planifier.',
});

// ========== 2. Installer et redémarrer ==========
const install = wmission({
  id: 'ws-z7-install', zone: 7, n: 2, minutes: 11,
  title: 'Installer, puis redémarrer',
  words: ['windowsupdate', 'rebootpending'],
  ticket: (v) => tk(v, CAT, 'Créneau de maintenance', 'Il est 19 h, tout le monde est parti : c’est le créneau prévu. Installe les mises à jour en attente sur SRV-DC01, puis redémarre-le pour finir.', 'Installer et redémarrer.', 'Le serveur est à jour.'),
  intro: () => `🧭 Windows Update › Installer maintenant, puis « Redémarrer maintenant » quand il le demande. En PowerShell : Install-WindowsUpdate -AcceptAll (tout, sans questions), puis Restart-Computer (ou -AutoReboot pour redémarrer tout seul). Sur un serveur : TOUJOURS en dehors des heures de travail. ${PSWU}`,
  schema: () => flow([['📥', 'Installer', ''], ['🔄', 'Redémarrer', 'pour finir'], ['✅', 'À jour', '']], -1),
  kid: () => 'Beaucoup de mises à jour ne sont actives qu’après un redémarrage. Avant, on prévient, on vérifie la sauvegarde et on choisit une heure calme. Après, on contrôle que les services sont revenus. Une mise à jour en attente de redémarrage ne protège pas encore.',
  compare: () => [
    ['🩹', 'Mise à jour', 'Installée, mais pas encore active.'],
    ['🔄', 'Redémarrage', 'Termine l’installation.'],
  ],
  paths: () => paths('wu', ['Installer maintenant', 'Redémarrer maintenant'], ['Install-WindowsUpdate -AcceptAll', 'Restart-Computer']),
  notes: () => ['Deux contrôleurs de domaine ? On les redémarre l’un APRÈS l’autre, jamais les deux en même temps.'],
  sim(v, S) { const { E, W } = wsWorld(v); W.updates = MONTH(); W.lastCheck = 'il y a 10 min'; return wsSim(S, E, W, []); },
  objectives: [openTool('wu'), act('Installe les mises à jour.', ['Windows Update › Installer maintenant.', 'Install-WindowsUpdate -AcceptAll'], 'wu-install', (e) => e.kbs.length > 0, 'Un bouton, ou -AcceptAll en PowerShell.'), act('Redémarre pour finir.', ['Redémarrer maintenant.', 'Restart-Computer'], 'wu-restart', (e, v, st) => st.W.updates.every((u) => st.W.hotfix.some((x) => x.kb === u.kb)), 'Les mises à jour ne sont finies qu’après le redémarrage.')],
  lesson: () => ['Installer puis redémarrer.', 'Hors heures de travail.', 'Un DC après l’autre.'],
  flemme: () => 'Installer, redémarrer, vérifier.',
});

// ========== 3. Get-HotFix ==========
const hotfix = wmission({
  id: 'ws-z7-hotfix', zone: 7, n: 3, minutes: 9,
  title: 'Le correctif est-il là ?',
  words: ['kb', 'correctif'],
  variant: () => ({ i: rint(1, 6) }),
  ticket: (v) => tk(v, CAT, 'Alerte de sécurité', `L’éditeur de notre logiciel de compta demande d’avoir le correctif ${KB_LIST[v.i]} sur le serveur. Est-il installé sur SRV-DC01 ?`, 'Vérifier un KB.', 'On sait si le correctif est là.'),
  intro: () => '🧭 Chaque mise à jour a un numéro KB (KB5051979). Pour savoir si un correctif est installé : Windows Update › Historique des mises à jour, ou en PowerShell Get-HotFix (Get-HotFix -Id KB… pour un seul).',
  schema: () => flow([['🔢', 'KB…', 'le numéro'], ['📜', 'Historique', 'Get-HotFix'], ['✅', 'Là ou pas', '']], -1),
  kid: () => 'On demande si un correctif précis est installé, souvent après l’annonce d’une faille. On cherche son numéro KB avec Get-HotFix. S’il est absent, ce n’est pas toujours un problème : une mise à jour cumulative plus récente peut le contenir.',
  compare: () => [
    ['🔢', 'KB', 'Le numéro du correctif : KB suivi de sept chiffres.'],
    ['📋', 'Get-HotFix', 'La liste des correctifs installés, avec leur date.'],
  ],
  paths: () => paths('wu', ['Historique des mises à jour', 'Chercher le KB'], ['Get-HotFix']),
  notes: () => ['Get-HotFix -ComputerName SRV-FIC01 regarde un autre serveur.'],
  sim(v, S) { const { E, W } = wsWorld(v); const has = W.hotfix.some((x) => x.kb === KB_LIST[v.i]); return wsSim(S, E, W, [], [{ id: 'q', kind: 'choose', title: '💉 Le carnet', questions: [{ q: `${KB_LIST[v.i]} est-il installé ?`, options: [{ t: 'Oui', ok: has, f: 'Relis bien la liste.' }, { t: 'Non', ok: !has, f: 'Relis bien la liste.' }] }] }]); },
  objectives: [openTool('wu'), look('Affiche les correctifs installés.', ['Windows Update › Historique des mises à jour.', 'Get-HotFix'], 'wu-history', 'get-hotfix'), exObj('q', 'Réponds.', 'Regarde la liste.')],
  lesson: () => ['KB = numéro de mise à jour.', 'Get-HotFix.'],
  flemme: () => 'Get-HotFix -Id KB…',
});

// ========== 4. Heures d'activité ==========
const openSettings = {
  text: (v) => R(v, 'Ouvre Windows Update depuis Serveur local.', 'Ouvre Windows Update avec ⊞ Windows + R › ms-settings:windowsupdate.'),
  solution: (v) => R(v, 'Gestionnaire de serveur › Serveur local › « Dernière recherche de mises à jour ».', '⊞ Windows + R › ms-settings:windowsupdate › OK.'),
  hints: [(v) => R(v, 'Serveur local, à gauche dans le Gestionnaire de serveur : le lien des mises à jour.', 'Les pages des Paramètres s’ouvrent avec ms-settings: + leur nom.'), 'C’est la page Windows Update des Paramètres.'],
  done: (e, v) => e.type === 'app-open' && e.id === 'wu' && (v.route === 'clic' ? e.via !== 'run' : e.via === 'run'),
};
const hours = wmission({
  id: 'ws-z7-hours', zone: 7, n: 4, minutes: 9,
  title: 'Pas de redémarrage pendant le travail',
  words: ['heuresactivite'],
  variant: () => ({ a: pick([6, 7]), b: pick([19, 20]) }),
  ticket: (v) => tk(v, CAT, 'Redémarrage surprise', `Le serveur a redémarré tout seul à 17 h pour une mise à jour ! Les équipes travaillent de ${v.a} h à ${v.b} h : règle les heures d’activité pour qu’il ne redémarre jamais dans ce créneau.`, 'Régler les heures d’activité.', 'Plus de redémarrage surprise.'),
  intro: () => '🧭 Les HEURES D’ACTIVITÉ sont le créneau où Windows Update ne redémarre jamais tout seul. Windows Update › Heures d’activité › début et fin (18 heures au plus). On y arrive par Serveur local, ou directement avec ⊞ Windows + R › ms-settings:windowsupdate.',
  schema: () => flow([['🏢', `Heures de travail`, 'pas touche'], ['🌙', 'Le reste', 'redémarrage permis'], ['⚙️', 'Heures d’activité', 'début, fin']], -1),
  kid: () => 'Les heures d’activité disent à Windows quand ne pas redémarrer tout seul. On les règle sur les heures de travail. C’est une protection simple. Pour un vrai parc de serveurs, on utilise plutôt une fenêtre de maintenance planifiée.',
  compare: () => [
    ['🕗', 'Heures d’activité', 'Windows Update › Modifier les heures d’activité.'],
  ],
  paths: () => [{ goal: 'Ouvrir Windows Update', clic: ['Gestionnaire de serveur', 'Serveur local', 'Dernière recherche de mises à jour'], raccourci: ['⊞ Windows + R', 'ms-settings:windowsupdate', 'OK'] }, { goal: 'Régler', clic: ['Heures d’activité', 'Début, fin', 'OK'], raccourci: ['Heures d’activité', 'Début, fin', 'OK'] }],
  notes: () => ['Dans l’entreprise, une stratégie de groupe (GPO) peut imposer ces heures sur tous les serveurs.'],
  sim(v, S) { const { E, W } = wsWorld(v); W.hours = [8, 17]; return wsSim(S, E, W, []); },
  objectives: [openSettings, act('Règle les heures d’activité.', ['Heures d’activité › début et fin.', 'Heures d’activité › début et fin.'], 'wu-hours', (e, v) => e.start === v.a && e.end === v.b, 'Les heures sont dans le ticket.')],
  lesson: () => ['Heures d’activité = pas de redémarrage auto.', '18 h maximum.'],
  flemme: () => 'Heures d’activité = heures de travail.',
});

// ========== 5. Redémarrage en attente ==========
const pending = wmission({
  id: 'ws-z7-pending', zone: 7, n: 5, minutes: 9,
  title: 'Le redémarrage oublié',
  words: ['rebootpending'],
  ticket: (v) => tk(v, CAT, 'Mises à jour à moitié', 'La semaine dernière, quelqu’un a installé des mises à jour sur SRV-DC01 sans redémarrer. Vérifie si un redémarrage est en attente, et si oui, fais-le (il est 20 h).', 'Vérifier et redémarrer.', 'Les mises à jour sont terminées.'),
  intro: () => `🧭 Une mise à jour installée mais pas « finie » attend un redémarrage : Serveur local l’affiche (⚠️ Redémarrage requis), comme Windows Update. En PowerShell : Get-WURebootStatus (RebootRequired = True). Tant qu’on ne redémarre pas, le serveur n’est PAS protégé. ${PSWU}`,
  schema: () => flow([['📥', 'Installée', ''], ['⏳', 'En attente', 'pas protégé'], ['🔄', 'Redémarrer', 'fini']], 1),
  kid: () => 'Un serveur peut attendre un redémarrage depuis des semaines. Pendant ce temps, le correctif n’est pas actif et d’autres installations peuvent être bloquées. On le voit dans Windows Update. On planifie le redémarrage au lieu de l’ignorer.',
  compare: () => [
    ['⏳', 'Mise à jour installée', '« Redémarrage requis ».'],
    ['🔄', 'Redémarrage', 'À planifier hors des heures de travail.'],
  ],
  paths: () => paths('local', ['Lire ⚠️ Redémarrage requis', 'Redémarrer maintenant'], ['Get-WURebootStatus', 'Restart-Computer']),
  notes: () => ['Les outils de supervision affichent souvent « reboot pending » pour tous les serveurs d’un coup.'],
  sim(v, S) { const { E, W } = wsWorld(v); W.updates = MONTH().map((u) => ({ ...u, state: 'installed' })); W.rebootPending = true; W.lastInstall = 'il y a 6 jours'; return wsSim(S, E, W, [], [{ id: 'q', kind: 'choose', title: '🎂 Le gâteau', questions: [{ q: 'Un redémarrage est-il en attente ?', options: [{ t: 'Oui', ok: true }, { t: 'Non', f: 'Regarde Serveur local, ou Get-WURebootStatus.' }] }] }]); },
  objectives: [openTool('local'), look('Vérifie le redémarrage en attente.', ['Serveur local : ⚠️ Redémarrage requis.', 'Get-WURebootStatus'], 'srv-local', 'get-wurebootstatus'), exObj('q', 'Réponds.', 'Oui.'), act('Redémarre le serveur.', ['Redémarrer maintenant.', 'Restart-Computer'], 'wu-restart', () => true)],
  lesson: () => ['Installée ≠ finie.', 'Get-WURebootStatus.', 'Redémarrer le soir.'],
  flemme: () => 'Redémarrage requis : le planifier.',
});

// ========== 6. 👑 La maintenance du mardi soir ==========
const boss = wmission({
  id: 'ws-z7-boss', zone: 7, n: 6, boss: true, minutes: 15,
  title: 'La maintenance du mardi soir',
  words: ['windowsupdate', 'kb', 'rebootpending'],
  ticket: (v) => tk(v, CAT, 'Maintenance mensuelle', 'Mardi soir, 20 h : maintenance de SRV-DC01. Recherche les mises à jour, installe-les, redémarre, puis vérifie que la mise à jour cumulative est bien dans la liste des correctifs installés, et donne-moi son numéro KB pour le compte rendu.', 'Le cycle complet.', 'Le compte rendu est prêt.'),
  intro: () => `👑 Le cycle complet : rechercher (Get-WindowsUpdate), installer (Install-WindowsUpdate -AcceptAll), redémarrer (Restart-Computer), vérifier (Historique, ou Get-HotFix). ${PSWU}`,
  schema: () => flow([['🔎', 'Rechercher', ''], ['📥', 'Installer', ''], ['🔄', 'Redémarrer', ''], ['✅', 'Vérifier', '']], -1),
  kid: () => 'Une maintenance suit toujours le même ordre : sauvegarde vérifiée, recherche, installation, redémarrage, contrôle des services. On note ce qui a été installé. Si un problème apparaît le lendemain, on saura quelle mise à jour regarder.',
  compare: () => [
    ['🔁', 'Le cycle', 'Rechercher, installer, redémarrer, vérifier.'],
  ],
  paths: () => paths('wu', ['Rechercher', 'Installer maintenant', 'Redémarrer maintenant', 'Historique'], ['Get-WindowsUpdate', 'Install-WindowsUpdate -AcceptAll', 'Restart-Computer', 'Get-HotFix']),
  notes: () => ['Le compte rendu (date, KB, redémarrage OK) va dans le ticket : c’est la preuve du travail fait.'],
  sim(v, S) { const { E, W } = wsWorld(v); W.updates = MONTH().map((u) => ({ ...u, state: 'hidden' })); const kb = W.updates[0].kb; return wsSim(S, E, W, [], [{ id: 'q', kind: 'ask', title: '📝 Le compte rendu', questions: [{ q: 'KB de la mise à jour cumulative :', a: [kb], ph: 'KB…', why: kb }] }]); },
  objectives: [openTool('wu'), act('Recherche les mises à jour.', ['Rechercher des mises à jour.', 'Get-WindowsUpdate'], 'wu-check', () => true), act('Installe-les.', ['Installer maintenant.', 'Install-WindowsUpdate -AcceptAll'], 'wu-install', (e) => e.kbs.length > 0), act('Redémarre.', ['Redémarrer maintenant.', 'Restart-Computer'], 'wu-restart', (e, v, st) => st.W.hotfix.some((x) => x.kb === st.W.updates[0].kb)), look('Vérifie la liste des correctifs.', ['Historique des mises à jour.', 'Get-HotFix'], 'wu-history', 'get-hotfix'), exObj('q', 'Note le KB.', 'Le numéro de la mise à jour cumulative.')],
  lesson: () => ['Rechercher, installer, redémarrer, vérifier.'],
  flemme: () => 'Rechercher, installer, redémarrer, vérifier.',
});

export const WS_Z7 = [check, install, hotfix, hours, pending, boss];
