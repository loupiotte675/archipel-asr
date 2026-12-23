// Île Imprimantes · Zone 0 · Les bases : laser ou jet d'encre, le multifonction, pilote/port/file,
// le spouleur, locale/réseau/partagée, et le boss « premier jour à l'atelier ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { PATHS } from './common.js';
import { h, plVariant, plDevices, plDesk, pcPrinter, openPrinters, openPs, ewsObj, plCoach, testOk, dname, flow, exObj, PATH_EWS } from './imprimantes-common.js';

const W = 'Ton PC de technicien';
const sim2 = (v, S, o, ex) => { const d = plDesk({ S, v, devs: structuredClone(v.devs), ...o }); S.st.desk = d; return ex ? h('div', {}, d.el, exercises(S, ex).el) : d.el; };
const OPEN = { printers: '« Périphériques et imprimantes »' };

// ========== 1. Laser ou jet d'encre ? ==========
const laser = mission({
  id: 'imprimantes-z0-laser', island: 'imprimantes', zone: 0, n: 1, minutes: 9,
  title: 'Laser ou jet d’encre ?',
  words: ['laser', 'jetencre', 'toner'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', hp: 'm404' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Imprimantes › Conseil', subject: 'Quelle imprimante acheter ?', message: 'On hésite entre une laser et une jet d’encre pour le service. Et au fait, celle qu’on a déjà, c’est laquelle ?', short: 'Trier 8 situations, puis imprimer une page sur la laser du bureau.', solved: 'Tu sais choisir entre laser et jet d’encre.' }),
  intro: () => '🧭 LASER : une poudre (le toner) collée par la lumière puis cuite. Rapide, pas chère à la page, parfaite au bureau. JET D’ENCRE : des gouttes d’encre liquide. Belles photos, mais l’encre sèche si on imprime peu.',
  schema: () => flow([['🔆', 'Laser', 'toner, bureau'], ['💧', 'Jet d’encre', 'photos, peu de pages']], 1),
  kid: () => 'Une imprimante laser fixe une poudre, le toner, sur la feuille en la chauffant. Une jet d’encre projette de l’encre liquide. Au bureau, on choisit presque toujours la laser : rapide, moins chère à la page, et rien ne sèche si on ne s’en sert pas.',
  compare: () => [
    ['💧', 'Jet d’encre', 'Belles photos. Panne typique : l’encre a séché et bouche les têtes d’impression.'],
    ['⚡', 'Laser', 'Rapide, texte net. Pannes typiques : toner vide, traces sur la feuille, bourrage.'],
  ],
  paths: () => [PATHS.printers],
  notes: () => ['En entreprise, presque tout est laser.', 'Le toner est une poudre ; l’encre est liquide.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { printers: [pcPrinter(v.devs.office), pcPrinter(v.devs.hp)] }, [{ id: 'sort', kind: 'sort', title: '🔆 ou 💧 ?', cats: [{ id: 'l', label: '🔆 Laser' }, { id: 'j', label: '💧 Jet d’encre' }], items: [
      { t: '2 000 pages par mois au service compta', cat: 'l', why: 'Beaucoup de pages : la laser coûte moins cher à la page.' }, { t: 'Des photos de produits en haute qualité', cat: 'j', why: 'Les photos sont plus belles en jet d’encre.' },
      { t: 'Une imprimante qu’on utilise une fois par mois', cat: 'l', why: 'L’encre sècherait ; la poudre, non.' }, { t: 'Imprimer vite 50 factures', cat: 'l', why: 'La laser est rapide.' },
      { t: 'Une petite imprimante à la maison pour les photos de vacances', cat: 'j', why: 'Pour les photos, le jet d’encre.' }, { t: 'Le copieur de l’étage', cat: 'l', why: 'Les copieurs de bureau sont laser.' },
      { t: 'Elle utilise des cartouches TK-3160 (toner)', cat: 'l', why: 'Toner = laser.' }, { t: 'Elle utilise des cartouches d’encre liquide', cat: 'j', why: 'Encre liquide = jet d’encre.' }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, { printers: OPEN.printers })) return;
    if (e.type === 'dp-open') S.coach(`Touche « ${dname(v.devs.office)} » deux fois : son menu s’ouvre. Puis « Imprimer une page de test ».`);
    if (e.type === 'pl-printed' && e.printer.dev === 'office') S.coach('La page sort : c’est une laser (une Kyocera ECOSYS, au toner).');
  },
  objectives: [exObj('sort', 'Range les 8 situations.', 'Beaucoup de pages, bureau, toner = laser ; photos, encre = jet d’encre.'), openPrinters(), testOk('la Kyocera du bureau', (e) => e.printer.dev === 'office')],
  lesson: () => ['Laser = toner, rapide, pas cher à la page : le bureau.', 'Jet d’encre = encre liquide, belles photos, sèche si on imprime peu.'],
  flemme: () => 'Bureau = laser.',
});

// ========== 2. Le multifonction ==========
const mfp = mission({
  id: 'imprimantes-z0-mfp', island: 'imprimantes', zone: 0, n: 2, minutes: 10,
  title: 'Le couteau suisse de l’étage',
  words: ['multifonction'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { copier: 'ta2553' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Imprimantes › Question', subject: 'Le copieur sait scanner ?', message: 'Le gros copieur de l’étage, il sait aussi scanner ? Et c’est quoi son adresse, pour le technicien du loueur ?', short: 'Relier les besoins aux fonctions, lire l’état du copieur, ouvrir sa page web.', solved: 'Tu connais le copieur de l’étage.' }),
  intro: () => '🧭 Un MULTIFONCTION (MFP) : imprimer, copier, scanner, parfois faxer, dans un seul appareil. Il a un écran tactile, et une page web pour le régler depuis ton PC.',
  schema: () => flow([['🖨️', 'Imprimer', 'depuis le PC'], ['📄', 'Copier', 'sur place'], ['📤', 'Scanner', 'vers e-mail ou dossier']], 2),
  kid: () => 'Un copieur multifonction (MFP) imprime, copie et scanne. On s’en sert sur place avec son écran, et on le règle à distance avec sa page web. Pour le dépanner, on commence par lire son écran et noter son adresse IP.',
  compare: () => [
    ['🖨️', 'Le multifonction', 'Un seul appareil, relié au réseau : impression, copie, scan, parfois fax.'],
    ['📱', 'L’écran tactile', 'Pour copier et scanner. Il affiche aussi les pannes et l’adresse IP.'],
    ['🌐', 'La page web', 'On tape son adresse IP dans le navigateur : réglages, toners, compteurs.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['L’écran : « État / Annul. tâche » montre l’adresse IP et les compteurs.'],
  start: () => 'Aller au copieur →',
  where: () => 'Devant le copieur de l’étage, et ton PC',
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { panels: ['copier'] }, [
      { id: 'sort', kind: 'sort', title: '🔪 Quelle fonction ?', cats: [{ id: 'p', label: '🖨️ Imprimer' }, { id: 'c', label: '📄 Copier' }, { id: 's', label: '📤 Scanner' }], items: [
        { t: 'Envoyer un contrat signé par e-mail', cat: 's', why: 'On scanne, et le copieur l’envoie.' }, { t: 'Faire 30 exemplaires d’une affiche papier', cat: 'c', why: 'Du papier vers du papier : copier.' },
        { t: 'Sortir un fichier Word', cat: 'p', why: 'Du PC vers le papier : imprimer.' }, { t: 'Ranger une facture papier dans un dossier du serveur', cat: 's', why: 'Scanner vers dossier.' },
        { t: 'Photocopier une carte d’identité', cat: 'c', why: 'Copier.' }, { t: 'Sortir un PDF depuis Outlook', cat: 'p', why: 'Imprimer.' }] },
      { id: 'ask', kind: 'ask', title: '📊 L’état du copieur', questions: [{ q: 'L’adresse IP du copieur :', a: [v.devs.copier.ip], ph: 'x.x.x.x', why: 'Écran du copieur › État / Annul. tâche.' }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'machine' && e.m === 'copier' && !st.st) S.coach('Voici l’écran tactile. Touche « État / Annul. tâche ».');
    if (e.type === 'kp-status') { st.st = true; S.coach('Note l’adresse IP. Ensuite, retourne sur ton PC et ouvre sa page web.'); }
    if (e.type === 'web-go' && e.ok && e.site === 'copier') S.coach('La page web du copieur : les mêmes compteurs que l’écran, mais depuis ton PC.');
  },
  objectives: [exObj('sort', 'Relie chaque besoin à sa fonction.', 'Papier → papier = copier ; PC → papier = imprimer ; papier → fichier = scanner.'),
    { text: 'Sur l’écran du copieur, ouvre « État / Annul. tâche ».', solution: 'Onglet du copieur › État / Annul. tâche.', hints: ['L’onglet « 🖨️ Le copieur » en haut.', 'La tuile 📊.'], done: (e) => e.type === 'kp-status' },
    exObj('ask', 'Note son adresse IP.', (v) => v.devs.copier.ip), ewsObj('copier', 'la page web du copieur')],
  lesson: () => ['Un multifonction : imprimer, copier, scanner.', 'L’écran tactile sur place, la page web depuis le PC.'],
  flemme: () => 'État / Annul. tâche, puis http://IP.',
});

// ========== 3. Pilote, port, file d'attente ==========
const pilote = mission({
  id: 'imprimantes-z0-pilote', island: 'imprimantes', zone: 0, n: 3, minutes: 10,
  title: 'Pilote, port, file d’attente',
  words: ['pilote', 'porttcp', 'fileattente'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', hp: 'm404' }); return v; },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Formation', subject: 'Les trois mots', message: `Sur le PC ${v.host}, va voir l’imprimante HP de l’accueil : note son pilote et son port.`, short: 'Lire le pilote (onglet Avancé) et le port (onglet Ports).', solved: 'Tu sais où lire le pilote et le port.' }),
  intro: () => '🧭 Trois mots : le PILOTE traduit le document dans la langue de l’imprimante. Le PORT, c’est l’adresse où on l’envoie. La FILE D’ATTENTE, c’est la liste des documents qui attendent leur tour.',
  schema: () => flow([['📝', 'Document', 'Word'], ['🗣️', 'Pilote', 'traduit'], ['📮', 'Port', 'adresse IP'], ['⏳', 'File', 'chacun son tour']], 3),
  kid: () => 'Pour imprimer, Windows a besoin de trois choses. Le pilote convertit le document pour ce modèle. Le port dit à quelle adresse l’envoyer. La file d’attente garde les documents dans l’ordre. Chaque élément a sa panne.',
  compare: () => [
    ['💿', 'Pilote', 'Onglet « Avancé ». Panne : symboles bizarres ou options absentes.'],
    ['🔌', 'Port', 'Onglet « Ports » : l’adresse IP de l’imprimante. Panne : ancienne adresse, rien ne sort.'],
    ['🧾', 'File d’attente', 'La fenêtre de l’imprimante. Panne : un document en erreur bloque les autres.'],
  ],
  paths: () => [PATHS.printers],
  notes: () => ['Propriétés de l’imprimante › Avancé : le pilote.', 'Propriétés › Ports : le port (souvent l’adresse IP).'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { printers: [pcPrinter(v.devs.office, { default: true }), pcPrinter(v.devs.hp)] }, [{ id: 'ask', kind: 'ask', title: '🗣️📮 Ce que tu as lu', questions: [
      { q: 'Le pilote de la HP :', a: [v.devs.hp.driver], ph: 'HP …', why: 'Propriétés › Avancé › Pilote.' }, { q: 'Son port (adresse) :', a: [v.devs.hp.ip], ph: 'x.x.x.x', why: 'Propriétés › Ports : la ligne cochée.' }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, { printers: OPEN.printers })) return;
    if (e.type === 'dp-open') S.coach('Touche la HP deux fois, puis « Propriétés de l’imprimante… ».');
    if (e.type === 'pl-props' && e.tab === 'gen') S.coach('Les onglets en haut : « Ports », puis « Avancé ».');
  },
  objectives: [openPrinters(),
    { text: 'Ouvre l’onglet « Ports » des propriétés de la HP.', solution: 'HP › Propriétés de l’imprimante… › Ports.', hints: ['Touche la HP deux fois : son menu.', '« Propriétés de l’imprimante… », onglet Ports.'], done: (e) => e.type === 'pl-props' && e.tab === 'ports' && e.printer.dev === 'hp' },
    { text: 'Puis l’onglet « Avancé ».', solution: 'Onglet Avancé : la liste « Pilote ».', hints: ['Les onglets en haut.', '« Avancé ».'], done: (e) => e.type === 'pl-props' && e.tab === 'adv' && e.printer.dev === 'hp' },
    exObj('ask', 'Note le pilote et le port.', (v) => `${v.devs.hp.driver} · ${v.devs.hp.ip}`)],
  lesson: () => ['Pilote = convertit le document pour l’imprimante (onglet Avancé).', 'Port = adresse (onglet Ports).', 'File = les documents qui attendent.'],
  flemme: () => 'Propriétés › Ports, puis Avancé.',
});

// ========== 4. Le spouleur ==========
const spouleur = mission({
  id: 'imprimantes-z0-spouleur', island: 'imprimantes', zone: 0, n: 4, minutes: 9,
  title: 'Le secrétaire des impressions',
  words: ['spouleur', 'fileattente'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Mes documents attendent', message: 'Mes deux documents restent « en attente ». Hier, un collègue a touché à l’imprimante sur mon PC…', short: 'Ouvrir la file, voir qu’elle est suspendue, reprendre.', solved: 'Les documents sont sortis.' }),
  intro: () => '🧭 Le SPOULEUR est le service Windows qui range les documents dans la file et les envoie un par un. Dans la file, on peut SUSPENDRE l’impression (tout attend) puis la REPRENDRE.',
  schema: (v, st) => flow([['📝', '2 documents', ''], ['🗂️', 'Spouleur', 'les range'], ['⏸️', 'File', st.ok ? 'reprise' : 'suspendue'], ['🖨️', 'Sortie', st.out ? '✓' : '']], st.out ? 3 : 1, st.ok ? -1 : 2),
  kid: () => 'Le spouleur est le service Windows qui garde les documents et les envoie à l’imprimante. Une file peut aussi être « suspendue », souvent par un clic malheureux. Tout s’empile alors sans aucun message d’erreur. On la relance dans le menu Imprimante.',
  compare: () => [
    ['⚙️', 'Spouleur', 'Service nommé Spooler, visible dans services.msc.'],
    ['⏸️', 'Suspendre l’impression', 'Une coche dans le menu « Imprimante » de la file. Cochée = rien ne part.'],
  ],
  paths: () => [PATHS.printers],
  notes: () => ['File d’attente : menu « Imprimante » › Suspendre l’impression (la coche ✓ = suspendue).'],
  start: () => 'Aller au bureau →',
  where: (v) => `Sur le PC ${v.host}`,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { printers: [pcPrinter(v.devs.office, { default: true, paused: true, queue: [{ doc: 'Devis client.docx', owner: v.u.login || 'user', pages: 2 }, { doc: 'Planning.xlsx', owner: v.u.login || 'user', pages: 1 }] })] }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, { printers: OPEN.printers })) return;
    if (e.type === 'dp-open') S.coach('Elle dit « Suspendue ». Touche-la deux fois, puis « Voir ce qui s’imprime ».');
    if (e.type === 'pl-queue') S.coach('Menu « Imprimante » : la ligne « ✓ Suspendre l’impression » est cochée. Touche-la pour décocher.');
    if (e.type === 'pl-pause') { if (!e.paused) { st.ok = true; S.coach('La file reprend : les documents sortent.'); } else S.coach('Tu viens de la suspendre à nouveau : décoche.'); }
    if (e.type === 'pl-printed') st.out = true;
  },
  objectives: [openPrinters(),
    { text: 'Ouvre sa file d’attente (« Voir ce qui s’imprime »).', solution: 'Touche l’imprimante deux fois › Voir ce qui s’imprime.', hints: ['Touche l’imprimante deux fois : son menu.', '« Voir ce qui s’imprime ».'], done: (e) => e.type === 'pl-queue' },
    { text: 'Reprends l’impression.', solution: 'Menu « Imprimante » › décocher « Suspendre l’impression ».', hints: ['Le menu « Imprimante » de la file.', 'La ligne avec la coche ✓.'], done: (e) => e.type === 'pl-pause' && !e.paused }],
  quizzes: [{ after: 2, q: () => 'Si le service Spouleur est ARRÊTÉ, que se passe-t-il ?', options: () => [{ t: 'Plus rien ne s’imprime sur ce PC', ok: true, f: 'Oui : sans le spouleur, aucun document ne part.' }, { t: 'Seule une imprimante s’arrête', f: 'Non : le spouleur sert toutes les imprimantes du PC.' }] }],
  lesson: () => ['Le spouleur range et envoie les documents.', 'Suspendue = tout attend : on reprend dans la file.'],
  flemme: () => 'File › Imprimante › décocher Suspendre.',
});

// ========== 5. Locale, réseau, partagée ==========
const sortes = mission({
  id: 'imprimantes-z0-sortes', island: 'imprimantes', zone: 0, n: 5, minutes: 10,
  title: 'Locale, réseau, partagée',
  words: ['impsortes', 'serveurimp'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', copier: 'ta2553' }); v.share = `IMP-${v.code}-1`; return v; },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Formation', subject: 'Trois sortes d’imprimantes', message: `Sur le PC ${v.host}, il y a les trois sortes. Range les exemples, puis tape Get-Printer dans PowerShell : laquelle vient du serveur ?`, short: 'Trier, puis Get-Printer.', solved: 'Tu reconnais les trois sortes.' }),
  intro: () => '🧭 LOCALE : branchée en USB sur un seul PC. RÉSEAU : elle a sa propre adresse IP. PARTAGÉE : un serveur d’impression la prête à tout le monde (\\\\SRV-PRINT01\\nom). En entreprise : réseau + partagée par le serveur.',
  schema: () => flow([['🔌', 'Locale', 'USB, un PC'], ['🌐', 'Réseau', 'son adresse IP'], ['🗄️', 'Partagée', 'par le serveur']], 2),
  kid: () => 'Une imprimante locale est branchée au PC par USB. Une imprimante réseau a sa propre adresse IP. Une imprimante partagée passe par un serveur. Savoir laquelle c’est dit où chercher la panne : le câble, le réseau ou le serveur.',
  compare: () => [
    ['🔌', 'Locale', 'Câble USB sur un PC. Si ce PC est éteint, personne d’autre ne peut s’en servir.'],
    ['🌐', 'Réseau', 'Le PC lui parle directement avec son adresse IP.'],
    ['🗄️', 'Partagée', 'Elle s’appelle \\\\serveur\\nom. Si le serveur s’arrête, plus d’impression.'],
  ],
  paths: () => [PATHS.ps],
  notes: () => ['Get-Printer : colonne Type « Connection » = elle vient d’un serveur.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    const shared = { name: `\\\\SRV-PRINT01\\${v.share}`, dev: 'copier', server: 'SRV-PRINT01', port: { name: `\\\\SRV-PRINT01\\${v.share}`, type: 'share' }, driver: v.devs.copier.driver, default: true, prefs: { duplex: 'long', color: 'bw', tray: 'auto', code: '' }, queue: [] };
    const usb = { name: 'HP LaserJet P2035 (USB)', dev: null, port: { name: 'USB001', type: 'local' }, driver: 'HP LaserJet P2030 Series PCL 5', default: false, prefs: { duplex: 'none', color: 'bw', tray: 'auto' }, queue: [] };
    return sim2(v, S, { printers: [pcPrinter(v.devs.office), shared, usb], world: (w) => { w.servers = { 'SRV-PRINT01': { reach: true } }; } }, [
      { id: 'sort', kind: 'sort', title: '🔌🌐🗄️', cats: [{ id: 'l', label: '🔌 Locale' }, { id: 'r', label: '🌐 Réseau' }, { id: 's', label: '🗄️ Partagée' }], items: [
        { t: 'Branchée en USB sur le PC du directeur', cat: 'l', why: 'Un câble USB, un seul PC.' }, { t: 'Installée par son adresse 192.168.x.x', cat: 'r', why: 'Elle a sa propre adresse IP.' },
        { t: '\\\\SRV-PRINT01\\IMP-RH-1', cat: 's', why: 'Le chemin \\\\serveur\\nom : partagée par le serveur.' }, { t: 'Si le PC est éteint, personne d’autre ne peut imprimer dessus', cat: 'l', why: 'Elle dépend de ce PC.' },
        { t: 'Le serveur gère les pilotes et les droits pour tous', cat: 's', why: 'C’est tout l’intérêt du serveur d’impression.' }, { t: 'Port TCP/IP standard sur le PC', cat: 'r', why: 'Le PC parle directement à son adresse IP.' }] },
      { id: 'ask', kind: 'ask', title: '🗄️ Get-Printer', questions: [{ q: 'Le nom de l’imprimante qui vient du serveur :', a: [`\\\\srv-print01\\${v.share.toLowerCase()}`, v.share.toLowerCase(), `\\\\SRV-PRINT01\\${v.share}`], ph: '\\\\SRV-…', why: 'Get-Printer : Type « Connection », ComputerName SRV-PRINT01.' }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'ps') S.coach('Tape Get-Printer puis Entrée.');
    if (e.type === 'ps-printer' && e.cmd === 'get-printer') S.coach('Regarde la colonne « Type » : Local, ou Connection (elle vient d’un serveur).');
  },
  objectives: [exObj('sort', 'Range les exemples.', 'USB = locale ; adresse IP = réseau ; \\\\serveur\\nom = partagée.'), openPs(),
    { text: 'Tape Get-Printer.', solution: 'Get-Printer', hints: ['Dans PowerShell.', 'Get-Printer puis Entrée.'], done: (e) => e.type === 'ps-printer' && e.cmd === 'get-printer' }, exObj('ask', 'Note celle qui vient du serveur.', (v) => `\\\\SRV-PRINT01\\${v.share}`)],
  lesson: () => ['Locale = USB ; réseau = son IP ; partagée = par le serveur.', 'Get-Printer : Type Connection = du serveur.'],
  flemme: () => 'Get-Printer, colonne Type.',
});

// ========== 6. 👑 Premier jour à l'atelier ==========
const boss = mission({
  id: 'imprimantes-z0-boss', island: 'imprimantes', zone: 0, n: 6, minutes: 13, boss: true,
  title: 'Premier jour à l’atelier',
  words: ['impsortes', 'spouleur', 'pilote'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', hp: 'm404' }, { office: { online: false } }); return v; },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Formation', subject: 'Où regarder ?', message: `Six demandes ce matin : pour chacune, où regarder en premier ? Puis sur le PC ${v.host}, trouve laquelle des deux imprimantes est « Hors connexion », et imprime une page sur l’autre.`, short: 'Trier 6 demandes, trouver l’imprimante hors connexion, une page de test.', solved: 'Tu sais où regarder.' }),
  intro: () => '🧭 Avant de réparer : où est le problème ? L’IMPRIMANTE (papier, toner, écran), le PC (pilote, file, spouleur), le SERVEUR (file partagée, droits), ou le RÉSEAU (adresse, câble).',
  schema: () => flow([['🖨️', 'Imprimante', 'papier, toner'], ['💻', 'PC', 'pilote, file'], ['🗄️', 'Serveur', 'partage, droits'], ['🌐', 'Réseau', 'adresse, câble']], 3),
  kid: () => 'La première question est toujours : qui est touché ? Une seule personne, on regarde son PC. Tout le monde sur une imprimante, on regarde l’imprimante. Toutes les imprimantes en même temps, on regarde le serveur.',
  compare: () => [
    ['🖨️', 'Une seule personne touchée', 'souvent le PC.'],
    ['👥', 'Tout le monde, une imprimante', 'souvent l’imprimante ou le serveur.'],
  ],
  paths: () => [PATHS.printers],
  notes: () => ['Qui est touché ? Une personne = son PC. Tout le monde = l’imprimante, le serveur ou le réseau.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { printers: [pcPrinter(v.devs.office), pcPrinter(v.devs.hp, { default: true })] }, [
      { id: 'sort', kind: 'sort', title: '🔎 Où regarder ?', cats: [{ id: 'i', label: '🖨️ L’imprimante' }, { id: 'p', label: '💻 Le PC' }, { id: 's', label: '🗄️ Le serveur' }, { id: 'n', label: '🌐 Le réseau' }], items: [
        { t: '« Bourrage papier » sur l’écran', cat: 'i', why: 'C’est l’appareil.' }, { t: 'Une seule personne a des pages de symboles bizarres', cat: 'p', why: 'Son pilote, sur son PC.' },
        { t: 'Plus personne n’imprime sur les files \\\\SRV-PRINT01', cat: 's', why: 'Toutes les files du serveur : le serveur.' }, { t: 'L’imprimante a changé d’adresse après une coupure', cat: 'n', why: 'L’adresse : le réseau.' },
        { t: 'Le service Spouleur s’est arrêté sur un PC', cat: 'p', why: 'Un service du PC.' }, { t: '« Toner vide »', cat: 'i', why: 'L’appareil.' }] },
      { id: 'ask', kind: 'ask', title: '🔌 Laquelle ?', questions: [{ q: 'L’imprimante « Hors connexion » :', a: [dname(v.devs.office), 'kyocera', 'ecosys', 'p3145dn', 'kyocera ecosys p3145dn'], ph: 'marque modèle', why: 'Le petit texte sous chaque imprimante.' }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, { printers: OPEN.printers })) return;
    if (e.type === 'dp-open') S.coach('Lis le petit texte sous chaque imprimante.');
    if (e.type === 'pl-test' && e.printer.dev === 'office') S.coach('Elle est hors connexion : le document attend. Imprime plutôt sur l’autre.');
  },
  objectives: [exObj('sort', 'Range les 6 demandes.', 'Écran = imprimante ; une personne = PC ; toutes les files = serveur ; adresse = réseau.'), openPrinters(), exObj('ask', 'Note celle qui est hors connexion.', (v) => dname(v.devs.office)), testOk('la HP de l’accueil', (e) => e.printer.dev === 'hp')],
  lesson: () => ['D’abord : où est le problème ?', 'Une personne = PC ; tout le monde = imprimante, serveur ou réseau.'],
  flemme: () => 'Qui est touché ? Puis où regarder.',
});

export const IMPR_Z0 = [laser, mfp, pilote, spouleur, sortes, boss];
