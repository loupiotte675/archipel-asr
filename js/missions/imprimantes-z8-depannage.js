// Île Imprimantes · Zone 8 · Le dépannage : (n°1 « Rien ne sort ! », mission existante), « Hors connexion » à cause du SNMP,
// le bourrage papier, le bon toner, le spouleur qui plante à cause d'un vieux pilote, et le boss « rien ne sort à l'accueil ».
import { mission } from '../engine.js';
import { h, plVariant, plDevices, plDesk, pcPrinter, ewsObj, plCoach, openPrinters, openPs, testOk, dname, flow, pick, PATH_EWS } from './imprimantes-common.js';
import { PATHS } from './common.js';
import { shuffle } from '../ui.js';

const W = 'Ton PC, et l’appareil';
const apps = (keys) => Object.fromEntries(keys.map((k) => [k, { printers: '« Périphériques et imprimantes »', ps: 'Windows PowerShell' }[k]]));
const DOCS = ['Contrat signé.pdf', 'Planning semaine.xlsx', 'Devis client.docx', 'Bon de commande.pdf', 'Compte rendu.docx'];
const JAM = { code: 'J0511', text: 'Bourrage papier dans le magasin 1.', steps: ['Ouvre le magasin 1', 'Retire doucement la feuille froissée', 'Referme le magasin'] };
const pr = (v, k, o) => ({ ...pcPrinter(v.devs[k]), ...o });
const sim2 = (v, S, o) => { const d = plDesk({ S, v, devs: structuredClone(v.devs), ...o }); S.st.devs = d.world.devices; S.st.pc = d.pc; return d.el; };
const devOf = (st, id) => st.devs?.find((x) => x.id === id);

// ========== 2. « Hors connexion » mais allumée ==========
const horsligne = mission({
  id: 'imprimantes-z8-horsligne', island: 'imprimantes', zone: 8, n: 2, minutes: 12,
  title: 'Allumée, mais « Hors connexion »',
  words: ['snmp', 'porttcp'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', copier: 'ta2553' }, { office: { proto: { raw: true, lpd: true, ipp: true, ipps: true, wsd: true, snmp: false, smb: false, smtp: false } } }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Imprimante hors connexion', message: `Sur mon PC (${v.host}), l’imprimante du bureau (${v.devs.office.ip}) est marquée « Hors connexion » et mes documents attendent. Pourtant elle est allumée et son écran dit « Prêt » !`, short: 'Le port demande l’état SNMP, mais le SNMP est coupé sur l’imprimante.', solved: 'L’imprimante est « Prête » et imprime.' }),
  intro: () => '🧭 Windows demande régulièrement à l’imprimante « ça va ? » avec le protocole SNMP (case « État SNMP activé » du port). Si l’imprimante a le SNMP COUPÉ, elle ne répond pas : Windows la croit « Hors connexion » et garde les documents. Solution : rallumer le SNMP sur l’imprimante (ou, à défaut, décocher l’état SNMP du port).',
  schema: () => flow([['💻', 'Windows', '« ça va ? » (SNMP)'], ['🖨️', 'Imprimante', 'SNMP coupé : muette'], ['❓', 'Windows', '« hors connexion »']], 1),
  kid: () => 'Windows demande régulièrement son état à l’imprimante avec un protocole nommé SNMP. Si l’imprimante n’y répond pas, Windows l’affiche « Hors connexion », même si elle marche. On rétablit SNMP sur l’imprimante, ou on décoche « État SNMP activé » dans le port.',
  compare: () => [
    ['📡', 'SNMP', 'Protocole qui sert à lire l’état d’un appareil réseau (toner, erreurs).'],
    ['🔕', 'SNMP coupé', 'L’imprimante répond au ping mais s’affiche hors connexion.'],
  ],
  paths: () => [PATHS.printers, PATH_EWS],
  notes: () => ['Propriétés de l’imprimante › Ports › Configurer le port › État SNMP activé.', 'Page web › Réseau › Protocoles › SNMP.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { printers: [pr(v, 'office', { default: true, queue: [{ doc: pick(DOCS), owner: v.u.login, pages: 2 }] }), pr(v, 'copier')] }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, apps(['printers']))) return;
    if (e.type === 'pl-port-cfg') S.coach(e.port.snmp ? 'Le port demande l’état SNMP. L’imprimante répond-elle ? Regarde ses protocoles sur sa page web.' : 'État SNMP décoché : Windows ne demande plus. Ça marche, mais il vaut mieux rallumer le SNMP sur l’imprimante.');
    if (e.type === 'kx-page' && e.page === 'proto') S.coach('Regarde la ligne SNMP…');
    if (e.type === 'kx-proto') S.coach(e.proto.snmp ? 'SNMP rallumé ✓ Imprime une page de test.' : 'Le SNMP est toujours coupé.');
  },
  objectives: [openPrinters(),
    { text: 'Trouve pourquoi Windows la croit hors connexion, et répare.', solution: 'Page web › Réseau › Protocoles › ☑ SNMP › Envoyer (ou : port › décocher État SNMP).', hints: ['Propriétés › Ports › Configurer le port : « État SNMP activé » est coché.', 'Sur la page web de l’imprimante : Réseau › Protocoles.'], done: (e) => (e.type === 'kx-proto' && e.proto.snmp) || (e.type === 'pl-port-cfg' && !e.port.snmp) },
    testOk('l’imprimante du bureau', (e, v) => e.printer.dev === 'office')],
  lesson: () => ['« Hors connexion » alors qu’elle est allumée : souvent le SNMP.', 'Rallumer le SNMP sur l’imprimante.'],
  flemme: () => 'Protocoles › SNMP.',
});

// ========== 3. Le bourrage papier ==========
const bourrage = mission({
  id: 'imprimantes-z8-bourrage', island: 'imprimantes', zone: 8, n: 3, minutes: 10,
  title: 'Le bourrage papier',
  words: ['bourrage', 'fileattente'],
  variant: () => { const v = plVariant(); v.doc = pick(DOCS); v.devs = plDevices(v, { copier: 'ta2553' }, { copier: { alert: { ...JAM, steps: [...JAM.steps] } } }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Le copieur clignote', message: `Mon document « ${v.doc} » ne sort pas, et le copieur de l’étage affiche un message orange.`, short: 'Suivre les étapes du bourrage sur l’écran, puis redémarrer le document.', solved: 'Le document est sorti.' }),
  intro: () => '🧭 Un BOURRAGE : une feuille est coincée. L’écran du copieur donne le CODE et les ÉTAPES (quel capot ouvrir). Le document reste en « Erreur » dans la file : une fois le papier retiré, on le REDÉMARRE (clic droit sur le document › Redémarrer).',
  schema: () => flow([['🖨️', 'Écran', 'J0511 + étapes'], ['📄', 'Feuille', 'retirée'], ['🔁', 'File d’attente', 'Redémarrer']], 2),
  kid: () => 'Un bourrage, c’est une feuille coincée dans l’imprimante. L’écran montre où ouvrir et dans quel ordre. On tire doucement, dans le sens du papier, sans laisser de morceau. Ensuite, on relance le document resté dans la file.',
  compare: () => [
    ['📄', 'Bourrage', 'Causes fréquentes : papier humide, bac trop rempli, rouleaux usés. S’il revient, on appelle la maintenance.'],
  ],
  paths: () => [PATHS.printers],
  notes: () => ['Ne jamais tirer fort sur la feuille : suivre les étapes de l’écran.', 'File d’attente › Document › Redémarrer.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { panels: ['copier'], printers: [pr(v, 'copier', { default: true, queue: [{ doc: v.doc, owner: v.u.login, pages: 3, stuck: true }] })] }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, apps(['printers']))) return;
    if (e.type === 'pl-queue') S.coach(devOf(st, 'copier').alert.fixed ? 'Touche le document, puis le menu « Document › Redémarrer ».' : 'Le document est en Erreur. Va voir l’écran du copieur (son onglet).');
    if (e.type === 'machine' && e.m === 'copier') S.coach('Suis les étapes, une par une.');
    if (e.type === 'kp-alert-step' && e.done >= 3) S.coach('Papier retiré ✓ Retourne sur ton PC : la file d’attente › le document › Redémarrer.');
  },
  objectives: [openPrinters(),
    { text: 'Sur l’écran du copieur, retire le papier coincé.', solution: 'Onglet du copieur › les 3 étapes.', hints: ['L’onglet « 🖨️ Le copieur ».', 'Touche « fait » après chaque étape.'], done: (e) => e.type === 'kp-alert-step' && e.done >= 3 },
    { text: 'Redémarre le document dans la file d’attente.', solution: 'Imprimante › Voir ce qui s’imprime › le document › Document › Redémarrer.', hints: ['Touche l’imprimante deux fois › « Voir ce qui s’imprime ».', 'Touche le document, puis le menu « Document ».'], done: (e, v) => e.type === 'pl-printed' && e.kind === 'ok' && e.doc?.doc === v.doc }],
  lesson: () => ['Bourrage : suivre les étapes de l’écran.', 'Puis Redémarrer le document.'],
  flemme: () => 'Étapes › Redémarrer.',
});

// ========== 4. Le bon toner ==========
const toner = mission({
  id: 'imprimantes-z8-toner', island: 'imprimantes', zone: 8, n: 4, minutes: 9,
  title: 'Le bon toner dans le placard',
  words: ['toner'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { copier: 'm2540' }, { copier: { toner: { K: 0 }, alert: { code: 'Toner', text: 'Toner noir vide. Remplacez la cartouche de toner.', steps: [], ask: shuffle(['TK-1170', 'TK-3160', 'TK-8345K', 'CF259A']), right: 'TK-1170' } } }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Plus de toner', message: `Le copieur (${v.devs.copier.ip}) dit « toner vide ». Il y a plein de cartons de toner dans le placard, mais lequel est le bon ?`, short: 'Lire la référence du toner sur la page web, puis choisir le bon carton.', solved: 'Le bon toner est en place.' }),
  intro: () => '🧭 Chaque modèle a SA RÉFÉRENCE de toner (TK-…, CF…). Un autre toner ne rentre pas. La référence est sur la page web (Consommables), sur l’écran d’état, et sur l’ancienne cartouche.',
  schema: () => flow([['🌐', 'Page web', 'référence'], ['📦', 'Placard', 'le bon carton'], ['🖨️', 'Copieur', 'prêt']], 1),
  kid: () => 'Chaque modèle d’imprimante a sa propre référence de toner. Deux cartouches peuvent se ressembler sans être compatibles. On lit la référence dans la page web ou sur l’ancienne cartouche avant d’ouvrir un carton neuf.',
  compare: () => [
    ['🏷️', 'Référence du toner', 'Page web › Consommables, ou étiquette de la cartouche.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Page web › Accueil › Consommables : la référence entre parenthèses.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { panels: ['copier'] }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'web-go' && e.ok && e.site === 'copier') S.coach('Consommables : la référence est entre parenthèses. Puis va sur l’onglet du copieur.');
  },
  objectives: [ewsObj('copier', 'la page web du copieur'), { text: 'Sur l’écran du copieur, choisis le bon toner.', solution: 'Onglet du copieur › TK-1170.', hints: ['La référence est sur la page web, dans « Consommables ».', 'L’onglet « 🖨️ Le copieur » : touche le bon carton.'], done: (e) => e.type === 'kp-toner' && e.ok }],
  lesson: () => ['Chaque modèle a sa référence de toner.', 'Elle est sur la page web (Consommables).'],
  flemme: () => 'Consommables › référence.',
});

// ========== 5. Le spouleur qui plante ==========
const OLD = 'Kyocera FS-Series GX (ancien)';
const spouleur = mission({
  id: 'imprimantes-z8-spouleur', island: 'imprimantes', zone: 8, n: 5, minutes: 14,
  title: 'Le spouleur s’arrête tout seul',
  words: ['spouleur', 'pilote'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Plus aucune imprimante', message: `Sur mon PC (${v.host}), toutes les imprimantes ont disparu ! Un collègue a redémarré le spouleur hier : ça a marché jusqu’à ma première impression, puis tout a disparu à nouveau.`, short: 'Journal des évènements : le module qui plante ; redémarrer le spouleur ; changer de pilote ; tester.', solved: 'Le spouleur tient bon.' }),
  intro: () => '🧭 Quand le SPOULEUR S’ARRÊTE dès qu’on imprime, c’est souvent un PILOTE abîmé ou trop vieux qui le fait planter. Le JOURNAL DES ÉVÈNEMENTS dit lequel (évènements 7031 et 808). Redémarrer ne suffit pas : il faut CHANGER le pilote.',
  schema: () => flow([['📜', 'Get-WinEvent', 'le coupable'], ['🔄', 'Restart-Service', 'spouleur'], ['🔧', 'Pilote', 'le bon'], ['🧪', 'Test', '✓']], 2),
  kid: () => 'Un spouleur qui s’arrête sans cesse a une cause, souvent un pilote défectueux. Le redémarrer ne règle rien durablement. Le journal d’événements donne l’heure de l’arrêt et le fichier responsable : on remplace ce pilote.',
  compare: () => [
    ['📜', 'Journal des évènements', 'Get-WinEvent ou eventvwr.msc. Le nom du fichier en faute indique le pilote.'],
  ],
  paths: () => [PATHS.ps, PATHS.printers],
  notes: () => ['Get-WinEvent -LogName System (ici : Get-WinEvent suffit).', 'Restart-Service Spooler.', 'Propriétés › Avancé › Pilote.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { printers: [pr(v, 'office', { default: true, driver: OLD })], drivers: [OLD, v.devs.office.driver], pcMod: (pc) => {
      pc.spooler = 'off';
      pc.events = [{ id: 7031, src: 'Service Control Manager', text: 'Le service Spouleur d’impression s’est arrêté de façon inattendue.' }, { id: 808, src: 'PrintService', text: `Le spouleur d’impression n’a pas pu charger un module : KXGXMON.DLL (pilote ${OLD}).` }];
    } });
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, apps(['ps']))) return;
    if (e.type === 'ps-printer' && e.cmd === 'events') S.coach('L’évènement 808 donne le pilote coupable. Redémarre le spouleur : Restart-Service Spooler.');
    if (e.type === 'spooler' && e.state === 'on') S.coach('Spouleur relancé. Avant d’imprimer : change le pilote (Propriétés › Avancé).');
    if (e.type === 'pl-crash') S.coach('Il a encore planté : c’est toujours le vieux pilote ! Restart-Service Spooler, puis change le pilote AVANT d’imprimer.');
    if (e.type === 'pl-driver-set') S.coach(e.driver === OLD ? 'C’est le pilote coupable.' : 'Nouveau pilote ✓ Imprime une page de test.');
  },
  objectives: [openPs(),
    { text: 'Lis le journal des évènements.', solution: 'Get-WinEvent', hints: ['Dans PowerShell.', 'Get-WinEvent'], done: (e) => e.type === 'ps-printer' && e.cmd === 'events' },
    { text: 'Redémarre le spouleur.', solution: 'Restart-Service Spooler', hints: ['Dans PowerShell.', 'Restart-Service Spooler'], done: (e) => e.type === 'spooler' && e.state === 'on' },
    { text: 'Remplace le vieux pilote par le bon.', solution: (v) => `Périphériques et imprimantes › l’imprimante › Propriétés › Avancé › Pilote : ${v.devs.office.driver} › OK.`, hints: ['Propriétés de l’imprimante › onglet Avancé.', 'Le pilote qui porte le nom exact du modèle.'], done: (e) => e.type === 'pl-driver-set' && e.driver !== OLD },
    testOk('l’imprimante du bureau')],
  lesson: () => ['Spouleur qui plante : un pilote abîmé.', 'Journal (808) › redémarrer › changer le pilote.'],
  flemme: () => 'Get-WinEvent › Restart-Service › pilote.',
});

// ========== 6. 👑 Rien ne sort à l'accueil ==========
const boss = mission({
  id: 'imprimantes-z8-boss', island: 'imprimantes', zone: 8, n: 6, minutes: 16, boss: true,
  title: 'Rien ne sort, et c’est urgent',
  words: ['snmp', 'bourrage', 'fileattente'],
  variant: () => { const v = plVariant(); v.doc = pick(DOCS); v.devs = plDevices(v, { office: 'p3145' }, { office: { alert: { ...JAM, steps: [...JAM.steps] }, proto: { raw: true, lpd: true, ipp: true, ipps: true, wsd: true, snmp: false, smb: false, smtp: false } } }); return v; },
  ticket: (v) => ({ from: `Responsable ${v.svcName}`, service: v.svcName, host: v.host, category: 'Impression', subject: 'URGENT : rien ne sort', message: `Le document « ${v.doc} » doit partir dans 10 minutes et rien ne sort de l’imprimante du bureau (${v.devs.office.ip}) ! Un stagiaire a « essayé des trucs » sur mon PC (${v.host}).`, short: 'File suspendue, SNMP coupé, bourrage : tout réparer, puis faire sortir le document.', solved: 'Le document est sorti à temps.' }),
  intro: () => '🧭 Méthode : du PC vers l’imprimante. 1) La FILE D’ATTENTE (suspendue ? hors connexion ?). 2) Le RÉSEAU (le port, le SNMP). 3) L’IMPRIMANTE elle-même (son écran). Puis on fait sortir LE document.',
  schema: (v, st) => flow([['⏸️', 'File', st.q ? '✓' : '?'], ['📡', 'SNMP', st.s ? '✓' : '?'], ['📄', 'Bourrage', st.j ? '✓' : '?'], ['🖨️', 'Document', st.ok ? '✓' : '']], [st.q, st.s, st.j, st.ok].filter(Boolean).length),
  kid: () => 'Trois causes peuvent bloquer la même imprimante : une file en erreur, un faux état « hors connexion », un bourrage. On les règle dans l’ordre et on teste après chacune. Sinon, on ne sait pas ce qui a marché.',
  compare: () => [
    ['🔁', 'Plusieurs pannes', 'Corriger une chose, tester, passer à la suivante.'],
  ],
  paths: () => [PATHS.printers, PATH_EWS],
  notes: () => ['File : Imprimante › Suspendre l’impression.', 'SNMP : Protocoles.', 'Écran : les étapes.', 'Document › Redémarrer.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { panels: ['office'], printers: [pr(v, 'office', { default: true, paused: true, queue: [{ doc: v.doc, owner: v.u.login, pages: 4 }] })] }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, apps(['printers']))) return;
    const d = devOf(st, 'office'), p = st.pc?.printers[0]; if (!d || !p) return;
    st.q = !p.paused && !p.offline; st.s = d.proto.snmp || !p.port.snmp; st.j = !!d.alert?.fixed;
    if (e.type === 'pl-queue') S.coach(p.paused ? 'Regarde le menu « Imprimante » de la file : quelque chose est coché…' : 'La file n’est plus suspendue.');
    if (e.type === 'pl-pause' && !e.paused) S.coach('Impression reprise ✓ Mais Windows la dit encore hors connexion ? Regarde le SNMP.');
    if (e.type === 'pl-stuck') S.coach(e.why === 'alert' ? `L’imprimante signale ${e.code} : va voir son écran.` : 'Windows ne la trouve pas (hors connexion). Le SNMP ?');
    if (e.type === 'kx-proto' && e.proto.snmp) S.coach('SNMP ✓');
    if (e.type === 'kp-alert-step' && e.done >= 3) S.coach('Papier retiré ✓ Le document : Redémarrer (ou relancer).');
    if (e.type === 'pl-printed' && e.kind === 'ok') { st.ok = true; S.coach('Le document est sorti ✓'); }
  },
  objectives: [openPrinters(),
    { text: 'Reprends l’impression de la file.', solution: 'File d’attente › Imprimante › décocher « Suspendre l’impression ».', hints: ['Touche l’imprimante deux fois › Voir ce qui s’imprime.', 'Le menu « Imprimante » : « Suspendre l’impression » est coché.'], done: (e, v, st) => e.type === 'pl-pause' && !e.paused },
    { text: 'Fais revenir l’imprimante « en ligne ».', solution: 'Page web › Réseau › Protocoles › ☑ SNMP (ou port : décocher État SNMP).', hints: ['Statut « Hors connexion » alors qu’elle est allumée…', 'Le SNMP de l’imprimante.'], done: (e) => (e.type === 'kx-proto' && e.proto.snmp) || (e.type === 'pl-port-cfg' && !e.port.snmp) },
    { text: 'Débloque le papier sur l’imprimante.', solution: 'Onglet de l’imprimante › les 3 étapes.', hints: ['L’onglet « 🖨️ L’imprimante ».', 'Les étapes, une par une.'], done: (e) => e.type === 'kp-alert-step' && e.done >= 3 },
    { text: 'Fais sortir le document.', solution: 'File d’attente › le document › Document › Redémarrer.', hints: ['La file d’attente.', 'Document › Redémarrer.'], done: (e, v) => e.type === 'pl-printed' && e.kind === 'ok' && e.doc?.doc === v.doc }],
  lesson: () => ['Du PC vers l’imprimante : file, réseau, appareil.', 'Puis on fait sortir le document.'],
  flemme: () => 'File › SNMP › bourrage › Redémarrer.',
});

export const IMPR_Z8 = [horsligne, bourrage, toner, spouleur, boss];
