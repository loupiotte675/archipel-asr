// Île Windows Server · Zone 4 · Contrôleurs de domaine : les maîtres d'opérations, le bilan de réplication, forcer
// la réplication, dcdiag, l'heure du domaine, et le boss « la réplication cassée ».
import { pick, rint, flow, exObj, wmission, wsWorld, wsSim, openTool, openPs, act, look, ran, usedCmd, tk, paths, psPaths, DOM } from './ws-common.js';

const CAT = 'Contrôleurs de domaine';
const dcx = (name, ip, o = {}) => ({ name, ip, site: 'Siege', gc: true, ok: true, last: `il y a ${rint(2, 9)} min`, ...o });
const DCS = () => [dcx('SRV-DC01', '192.168.10.10'), dcx('SRV-DC02', '192.168.10.11'), dcx('SRV-DC03', '192.168.30.10', { site: 'Agence-Grenoble' })];

// ========== 1. FSMO ==========
const fsmo = wmission({
  id: 'ws-z4-fsmo', zone: 4, n: 1, minutes: 10,
  title: 'Les cinq chefs',
  words: ['fsmo', 'dc'],
  variant: () => ({ pdc: pick(['SRV-DC01', 'SRV-DC02']), rid: pick(['SRV-DC01', 'SRV-DC02']) }),
  ticket: (v) => tk(v, CAT, 'Avant d’éteindre un DC', 'On va arrêter un contrôleur de domaine pour le remplacer. Avant, dis-moi quel serveur tient le rôle d’émulateur PDC, et lequel est maître RID.', 'Trouver les maîtres d’opérations.', 'On sait quel DC est spécial.'),
  intro: () => '🧭 Tous les contrôleurs de domaine sont égaux… sauf pour 5 rôles spéciaux, les maîtres d’opérations (FSMO), tenus chacun par UN seul DC. Le plus important au quotidien : l’émulateur PDC (l’heure du domaine, les changements de mot de passe, les verrouillages). En PowerShell (ou invite de commandes) : netdom query fsmo. À la souris : Sites et services › Maîtres d’opérations.',
  schema: () => flow([['🏛️', 'Tous les DC', 'égaux'], ['👑', '5 rôles FSMO', 'un seul DC chacun'], ['⏰', 'Émulateur PDC', 'l’heure, les mots de passe']], -1),
  kid: () => 'Les contrôleurs de domaine font presque tous le même travail. Mais cinq tâches appartiennent chacune à un seul serveur : les rôles FSMO, ou maîtres d’opérations. Avant d’arrêter un DC pour de bon, on vérifie s’il en a un et on le transfère. Sinon, certaines actions finissent par échouer.',
  compare: () => [
    ['🔢', 'Maître RID', 'Fournit les numéros qui servent à créer comptes et groupes.'],
    ['🕐', 'Émulateur PDC', 'L’heure du domaine, les mots de passe, les verrouillages.'],
  ],
  paths: () => paths('sites', ['Maîtres d’opérations', 'Lire'], ['netdom query fsmo']),
  notes: () => ['Avant d’éteindre pour de bon un DC qui tient des rôles FSMO, on les transfère (Move-ADDirectoryServerOperationMasterRole).'],
  sim(v, S) { const { E, W } = wsWorld(v, { w: { dcs: DCS(), fsmo: { pdc: v.pdc, rid: v.rid, infra: 'SRV-DC01', schema: 'SRV-DC01', naming: 'SRV-DC01' } } }); return wsSim(S, E, W, ['sites'], [{ id: 'q', kind: 'ask', title: '👑 Les chefs', questions: [{ q: 'Émulateur PDC :', a: [v.pdc], ph: 'SRV-…', why: v.pdc }, { q: 'Maître RID :', a: [v.rid], ph: 'SRV-…', why: v.rid }] }]); },
  objectives: [openTool('sites'), look('Affiche les maîtres d’opérations.', ['Sites et services › Maîtres d’opérations.', 'netdom query fsmo'], 'ad-fsmo', ['netdom', 'get-addomaincontroller']), exObj('q', 'Réponds.', (v) => `${v.pdc} · ${v.rid}`)],
  lesson: () => ['5 rôles FSMO.', 'Émulateur PDC = l’heure et les mots de passe.', 'netdom query fsmo.'],
  flemme: () => 'netdom query fsmo',
});

// ========== 2. Bilan de réplication ==========
const repl = wmission({
  id: 'ws-z4-repl', zone: 4, n: 2, minutes: 10,
  title: 'Les photocopies sont-elles à jour ?',
  words: ['replication', 'repadmin'],
  variant: () => ({ bad: pick(['SRV-DC02', 'SRV-DC03']) }),
  ticket: (v) => tk(v, CAT, 'Comptes pas partout pareils', 'À l’agence, un compte créé hier n’existe pas encore. Je pense que la réplication est en panne. Lequel de nos contrôleurs de domaine est en échec ?', 'Lire le bilan de réplication.', 'Le DC malade est trouvé.'),
  intro: () => '🧭 La RÉPLICATION recopie chaque changement d’annuaire (nouveau compte, mot de passe) vers tous les DC. Le bilan : repadmin /replsummary (une ligne par DC, « échecs/total »). À la souris : Sites et services, la colonne Réplication. Un échec qui dure = des comptes différents selon le DC qui répond.',
  schema: () => flow([['🏛️', 'SRV-DC01', 'nouveau compte'], ['🔁', 'Réplication', 'recopie'], ['❓', 'Les autres DC', 'à jour ?']], -1),
  kid: () => 'La réplication copie les changements d’un contrôleur de domaine à l’autre. Si elle est en panne, un mot de passe changé sur l’un ne marche pas sur l’autre. repadmin /replsummary montre en une page les réussites et les échecs.',
  compare: () => [
    ['🔁', 'Réplication', 'Automatique, souvent en moins d’une minute sur le même site.'],
    ['📋', '/replsummary', 'Colonne « échecs » : elle doit être à 0.'],
  ],
  paths: () => paths('sites', ['Sites', 'Colonne Réplication'], ['repadmin /replsummary']),
  notes: () => ['« plus grand delta » = le temps depuis la dernière réplication réussie. Plus d’une heure : à regarder.'],
  sim(v, S) { const dcs = DCS(); const b = dcs.find((d) => d.name === v.bad); b.ok = false; b.last = 'il y a 3 jours'; const { E, W } = wsWorld(v, { w: { dcs } }); return wsSim(S, E, W, ['sites'], [{ id: 'q', kind: 'ask', title: '🔁 Le malade', questions: [{ q: 'DC en échec de réplication :', a: [v.bad], ph: 'SRV-…', why: v.bad }] }]); },
  objectives: [openTool('sites'), look('Affiche le bilan de réplication.', ['Sites et services › Sites.', 'repadmin /replsummary'], 'ad-dcs', 'repadmin'), exObj('q', 'Réponds.', (v) => v.bad)],
  lesson: () => ['Réplication = recopie entre DC.', 'repadmin /replsummary.'],
  flemme: () => 'repadmin /replsummary',
});

// ========== 3. Forcer la réplication ==========
const sync = wmission({
  id: 'ws-z4-sync', zone: 4, n: 3, minutes: 10,
  title: 'Pas le temps d’attendre',
  words: ['replication', 'repadmin'],
  variant: () => ({ to: pick(['SRV-DC02', 'SRV-DC03']) }),
  ticket: (v) => tk(v, CAT, 'Nouveau compte, tout de suite', `Je viens de créer le compte d’une nouvelle sur SRV-DC01. Elle se connecte dans 2 minutes, et son PC parle à ${v.to}. Force la réplication vers ${v.to}, sans attendre.`, 'Forcer la réplication.', 'Le compte est partout.'),
  intro: () => '🧭 La réplication se fait toute seule (vite dans un site, toutes les 15 minutes ou plus entre sites). Pour ne pas attendre : Sites et services › le DC de destination › NTDS Settings › Répliquer maintenant. En ligne de commande : repadmin /syncall /AdeP (tous les DC, dans tous les sens).',
  schema: () => flow([['🏛️', 'SRV-DC01', 'le compte'], ['⚡', 'Répliquer maintenant', '/syncall'], ['🏛️', 'Destination', 'à jour']], -1),
  kid: () => 'Entre deux sites, la réplication peut attendre jusqu’à trois heures avec les réglages par défaut. Quand un changement est urgent, comme un compte à bloquer, on la lance à la main. On vérifie ensuite sur l’autre serveur que le changement est arrivé.',
  compare: () => [
    ['⏱️', 'Réplication auto', 'Selon l’horaire prévu.'],
    ['▶️', 'Répliquer maintenant', 'Console Sites et services, ou repadmin /syncall.'],
  ],
  paths: () => paths('sites', ['Le DC de destination › NTDS Settings', 'Répliquer maintenant depuis SRV-DC01'], ['repadmin /syncall /AdeP']),
  notes: () => ['/A = toutes les partitions, /e = tous les sites, /d = noms lisibles, /P = pousser les changements.'],
  sim(v, S) { const dcs = DCS(); dcs.find((d) => d.name === v.to).last = 'il y a 14 min'; const { E, W } = wsWorld(v, { w: { dcs } }); return wsSim(S, E, W, ['sites']); },
  objectives: [openTool('sites'), act('Force la réplication vers le bon DC.', ['Le DC › NTDS Settings › Répliquer maintenant depuis SRV-DC01.', 'repadmin /syncall /AdeP'], 'ad-repl', (e, v) => e.ok && e.to === v.to, 'Destination = le DC auquel parle son PC.')],
  lesson: () => ['Répliquer maintenant.', 'repadmin /syncall /AdeP.'],
  flemme: () => 'repadmin /syncall, puis vérifier.',
});

// ========== 4. dcdiag ==========
const diag = wmission({
  id: 'ws-z4-dcdiag', zone: 4, n: 4, minutes: 10,
  title: 'Le bilan de santé',
  words: ['dcdiag', 'dc'],
  variant: () => ({ fail: pick(['Replications', 'Services']) }),
  ticket: (v) => tk(v, CAT, 'Contrôle mensuel', 'C’est le contrôle du mois : lance le bilan de santé du contrôleur de domaine SRV-DC01 et dis-moi quel test échoue.', 'Lancer dcdiag.', 'Le contrôle est fait.'),
  intro: () => '🧭 dcdiag fait le bilan de santé d’un contrôleur de domaine : connexion, réplication, services (NTDS, DNS, Netlogon…), SYSVOL. On le lance dans PowerShell (ou l’invite de commandes) : dcdiag. Chaque test dit « a réussi » ou « a échoué ». On lit SURTOUT les échecs.',
  schema: () => flow([['🩺', 'dcdiag', 'le bilan'], ['✅', 'a réussi', 'ok'], ['❌', 'a échoué', 'à réparer']], -1),
  kid: () => 'dcdiag lance une série de tests sur un contrôleur de domaine : DNS, réplication, services, partages. Chaque test affiche réussi ou échoué. On lit surtout les échecs. On le lance avant et après une intervention, pour savoir si on a cassé quelque chose.',
  compare: () => [
    ['📋', 'dcdiag', 'En administrateur, sur le DC. dcdiag /q n’affiche que les erreurs.'],
  ],
  paths: () => psPaths(['dcdiag']),
  notes: () => ['dcdiag /q n’affiche QUE les erreurs : pratique sur un long bilan.'],
  sim(v, S) { const dcs = DCS(); if (v.fail === 'Replications') dcs[1].ok = false; const { E, W } = wsWorld(v, { w: { dcs, ntdsDown: v.fail === 'Services' } }); return wsSim(S, E, W, [], [{ id: 'q', kind: 'choose', title: '🩺 Le résultat', questions: [{ q: 'Quel test a échoué ?', options: [{ t: 'Replications', ok: v.fail === 'Replications', f: 'Relis les lignes « a échoué ».' }, { t: 'Services', ok: v.fail === 'Services', f: 'Relis les lignes « a échoué ».' }, { t: 'Connectivity', f: 'Celui-là a réussi.' }] }] }]); },
  objectives: [openPs, ran('Lance le bilan de santé.', 'dcdiag', (e) => e.cmds.includes('dcdiag'), 'Le nom de l’outil suffit : dcdiag.'), exObj('q', 'Réponds.', (v) => v.fail)],
  lesson: () => ['dcdiag = bilan de santé.', 'Lire les échecs.'],
  flemme: () => 'dcdiag, lire les échecs.',
});

// ========== 5. L'heure du domaine ==========
const time = wmission({
  id: 'ws-z4-time', zone: 4, n: 5, minutes: 11,
  title: 'L’horloge du domaine',
  words: ['w32time', 'kerberos'],
  variant: () => ({ skew: `+00:0${rint(6, 9)}:${rint(10, 59)}` }),
  ticket: (v) => tk(v, CAT, 'SRV-DC02 en retard', 'SRV-DC02 affiche une heure fausse de plusieurs minutes. Regarde sa source de temps et son décalage, puis remets-le à l’heure.', 'w32tm : lire, puis resynchroniser.', 'L’horloge est juste.'),
  intro: () => '🧭 Dans un domaine, l’heure est VITALE : Kerberos (les tickets de connexion) refuse tout au-delà de 5 minutes d’écart. Tout le monde se cale sur l’émulateur PDC. w32tm /query /status montre la source et le décalage ; w32tm /resync force la mise à l’heure.',
  schema: () => flow([['⏰', 'Émulateur PDC', 'l’heure de référence'], ['🏛️', 'Autres DC', 'se calent'], ['💻', 'PC', 'se calent']], -1),
  kid: () => 'Kerberos, le système qui vérifie les connexions du domaine, refuse un écart de plus de 5 minutes. Tous les PC suivent donc l’heure du domaine, donnée par l’émulateur PDC. Une horloge décalée provoque des « accès refusé » avec de bons mots de passe.',
  compare: () => [
    ['🕐', 'Émulateur PDC', 'La référence d’heure du domaine.'],
    ['🔄', 'w32tm /resync', 'Remet la machine à l’heure.'],
  ],
  paths: () => psPaths(['w32tm /query /status', 'w32tm /resync']),
  notes: () => ['Seul l’émulateur PDC se cale sur une horloge externe (un serveur NTP sur Internet).'],
  sim(v, S) { const { E, W } = wsWorld(v, { host: 'SRV-DC02', w: { ip: '192.168.10.11', dcs: DCS(), timeOk: false, skew: v.skew } }); return wsSim(S, E, W, [], [{ id: 'q', kind: 'ask', title: '⏰ L’horloge', questions: [{ q: 'Source de temps de SRV-DC02 :', a: [`SRV-DC01.${DOM}`, 'SRV-DC01'], ph: 'nom du serveur', why: `SRV-DC01.${DOM} (l’émulateur PDC)` }, { q: 'Écart maximum accepté par Kerberos (minutes) :', a: ['5'], ph: 'minutes', why: '5 minutes' }] }]); },
  objectives: [openPs, ran('Lis la source et le décalage.', 'w32tm /query /status', (e) => e.cmds.includes('w32tm') && /\/query|\/status|\/source/i.test(e.line), 'w32tm /query /status'), exObj('q', 'Réponds.', `SRV-DC01.${DOM} · 5`), act('Remets le serveur à l’heure.', 'w32tm /resync', 'w32-resync', (e) => e.ok, 'w32tm /resync')],
  lesson: () => ['Kerberos : 5 minutes max.', 'Tout le monde suit l’émulateur PDC.', 'w32tm /resync.'],
  flemme: () => 'Plus de 5 minutes d’écart = connexion refusée.',
});

// ========== 6. 👑 La réplication cassée ==========
const boss = wmission({
  id: 'ws-z4-boss', zone: 4, n: 6, boss: true, minutes: 15,
  title: 'La réplication cassée',
  words: ['replication', 'kerberos', 'w32time'],
  ticket: (v) => tk(v, CAT, 'SRV-DC02 ne reçoit plus rien', 'Depuis l’orage de la semaine dernière, SRV-DC02 ne reçoit plus les changements. Tu es connecté sur SRV-DC02. Trouve pourquoi la réplication échoue (lis bien le message d’erreur), répare la cause, puis relance la réplication.', 'Lire l’erreur, réparer, répliquer.', 'SRV-DC02 est à jour.'),
  intro: () => '👑 Méthode : 1) le bilan (repadmin /replsummary, ou Sites et services) et le MESSAGE d’erreur ; 2) réparer la cause (ici, pense à l’heure : w32tm /query /status puis w32tm /resync) ; 3) relancer la réplication (repadmin /syncall /AdeP, ou Répliquer maintenant) et vérifier.',
  schema: () => flow([['📋', 'Bilan', 'l’erreur'], ['🔧', 'La cause', 'réparer'], ['🔁', 'Répliquer', 'vérifier']], 1),
  kid: () => 'La réplication échoue. On lit le message exact avant d’agir : il donne la cause, par exemple une horloge décalée. On corrige cette cause, puis on relance la réplication. Relancer sans corriger redonne la même erreur.',
  compare: () => [
    ['📋', 'Le message', 'repadmin /showrepl ou /replsummary.'],
    ['🔧', 'La cause', 'Heure, DNS, réseau ou service arrêté.'],
    ['▶️', 'Relancer', 'repadmin /syncall, puis vérifier.'],
  ],
  paths: () => paths('sites', ['Sites › lire l’erreur', 'Démarrer › Windows PowerShell : w32tm /resync', 'Répliquer maintenant'], ['repadmin /replsummary', 'w32tm /query /status', 'w32tm /resync', 'repadmin /syncall /AdeP']),
  notes: () => ['Après une coupure de courant, l’horloge d’un serveur peut repartir à une heure fausse.'],
  sim(v, S) { const dcs = DCS(); Object.assign(dcs[1], { ok: false, last: 'il y a 6 jours', err: 'L’écart de temps entre les ordinateurs est trop important (Kerberos)' }); const { E, W } = wsWorld(v, { host: 'SRV-DC02', w: { ip: '192.168.10.11', dcs, timeOk: false, skew: '+00:11:42' } }); W.replBlock = () => !W.timeOk; return wsSim(S, E, W, ['sites'], [{ id: 'q', kind: 'choose', title: '📋 L’erreur', questions: [{ q: 'D’après le message, la cause est…', options: [{ t: 'L’heure : écart trop grand (Kerberos)', ok: true }, { t: 'Le disque est plein', f: 'Relis le message d’erreur.' }, { t: 'Le câble réseau', f: 'Relis le message d’erreur.' }] }] }]); },
  objectives: [openTool('sites'), look('Lis le bilan et le message d’erreur.', ['Sites et services › Sites (puis NTDS Settings de SRV-DC02).', 'repadmin /replsummary'], 'ad-dcs', 'repadmin'), exObj('q', 'Trouve la cause.', 'L’heure.'), act('Remets SRV-DC02 à l’heure.', ['Démarrer › Windows PowerShell › w32tm /resync.', 'w32tm /resync'], 'w32-resync', (e) => e.ok, 'w32tm /resync, dans PowerShell.'), act('Relance la réplication vers SRV-DC02.', ['SRV-DC02 › NTDS Settings › Répliquer maintenant.', 'repadmin /syncall /AdeP'], 'ad-repl', (e) => e.ok && e.to === 'SRV-DC02', 'Une fois l’heure juste, la réplication passe.')],
  lesson: () => ['Lire le message.', 'Réparer la cause.', 'Relancer et vérifier.'],
  flemme: () => 'Lire, corriger la cause, relancer.',
});

export const WS_Z4 = [fsmo, repl, sync, diag, time, boss];
