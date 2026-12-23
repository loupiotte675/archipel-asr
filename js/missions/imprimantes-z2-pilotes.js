// Île Imprimantes · Zone 2 · Les pilotes : PCL ou PostScript, le pilote universel, 32 ou 64 bits,
// les pages de symboles, supprimer un vieux pilote, et le boss « le parc mélangé ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { PATHS } from './common.js';
import { h, plVariant, plDevices, plDesk, pcPrinter, openPrinters, openPs, plCoach, testOk, dname, flow, exObj } from './imprimantes-common.js';

const W = 'Ton PC de technicien';
const sim2 = (v, S, o, ex) => { const d = plDesk({ S, v, devs: structuredClone(v.devs), ...o }); S.st.desk = d; return ex ? h('div', {}, d.el, exercises(S, ex).el) : d.el; };
const OPEN = { printers: '« Périphériques et imprimantes »' };
const PATH_DRV = { goal: 'Changer le pilote d’une imprimante', clic: ['Périphériques et imprimantes', 'l’imprimante (deux fois)', 'Propriétés de l’imprimante…', 'Avancé', 'Nouveau pilote…'], raccourci: ['⊞ Windows + R', 'control printers', 'l’imprimante › Propriétés › Avancé › Nouveau pilote…'] };
const PATH_SRV = { goal: 'Ouvrir les propriétés du serveur d’impression', clic: ['Périphériques et imprimantes', 'Propriétés du serveur d’impression (barre du haut)', 'Pilotes'], raccourci: ['⊞ Windows + R', 'printui /s', 'OK'] };
const drvObj = (text, devId, ok, sol) => ({ text, solution: sol, hints: ['L’imprimante (deux fois) › Propriétés de l’imprimante… › onglet Avancé.', '« Nouveau pilote… » : choisis le fabricant, puis le pilote, OK, puis OK.'], done: (e) => e.type === 'pl-driver-set' && e.printer.dev === devId && ok(e.driver) });
const coachDrv = (e, S) => {
  if (e.type === 'pl-printed' && e.kind === 'garbage') { S.coach('Des pages de symboles bizarres : l’imprimante ne comprend pas la langue de ce pilote.'); return true; }
  if (e.type === 'pl-printed' && e.kind === 'text') { S.coach('Du texte brut, sans mise en page : « Generic / Text Only » ne sert qu’aux vieilles imprimantes à tickets.'); return true; }
  if (e.type === 'pl-printed' && e.kind === 'basic') { S.coach('Ça sort, mais le pilote de base de Microsoft n’a pas les options (bacs, couleur, recto verso…).'); return true; }
  return false;
};

// ========== 1. PCL ou PostScript ? ==========
const langue = mission({
  id: 'imprimantes-z2-langue', island: 'imprimantes', zone: 2, n: 1, minutes: 11,
  title: 'PCL ou PostScript ?',
  words: ['pcl', 'postscript', 'pilote'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: 'Communication', host: v.host, category: 'Impression › Qualité', subject: 'Nos plans sortent mal', message: `Les plaquettes et les plans du service Communication sortent avec des traits décalés sur la ${dname(v.devs.office)}. Le graphiste dit : « il faut du PostScript ».`, short: 'Trier PCL / PS, puis passer cette imprimante sur le pilote PostScript (KPDL).', solved: 'Les plans sortent nets en PostScript.' }),
  intro: () => '🧭 Le pilote traduit le document dans une LANGUE que l’imprimante comprend. PCL (de HP) : rapide, parfait pour la bureautique. POSTSCRIPT (PS ; chez Kyocera, ça s’appelle KPDL) : très précis pour les dessins et la mise en page.',
  schema: () => flow([['📝', 'Document', ''], ['🗣️', 'PCL', 'bureautique'], ['✒️', 'PostScript', 'dessins, PAO']], 2),
  kid: () => 'Le pilote envoie le document à l’imprimante dans un langage précis. Le PCL est rapide et suffit pour les documents de bureau. Le PostScript est plus fidèle pour les plans et la mise en page. Si l’imprimante ne connaît pas le langage reçu, elle imprime des symboles.',
  compare: () => [
    ['📝', 'PCL', 'Créé par HP. Bureautique : courriers, tableaux.'],
    ['📐', 'PostScript (PS)', 'Créé par Adobe. Plans, brochures. Chez Kyocera : KPDL.'],
  ],
  paths: () => [PATH_DRV],
  notes: () => ['Kyocera : « KX » = PCL ; « KPDL » = PostScript.', 'Toutes les imprimantes ne parlent pas PostScript !'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { printers: [pcPrinter(v.devs.office, { default: true })] }, [{ id: 'sort', kind: 'sort', title: '💬 ou 📐 ?', cats: [{ id: 'p', label: '💬 PCL' }, { id: 's', label: '📐 PostScript' }], items: [
      { t: 'Des factures Word et des tableaux Excel', cat: 'p', why: 'La bureautique : PCL, rapide.' }, { t: 'Des plans d’architecte (PDF vectoriels)', cat: 's', why: 'Des traits précis : PostScript.' },
      { t: 'Une plaquette faite avec un logiciel de PAO', cat: 's', why: 'La mise en page pro : PostScript.' }, { t: 'Imprimer vite 200 courriers', cat: 'p', why: 'Vitesse : PCL.' },
      { t: 'Kyocera « KPDL »', cat: 's', why: 'KPDL = le PostScript de Kyocera.' }, { t: 'Kyocera « KX » / « PCL6 »', cat: 'p', why: 'KX = PCL.' }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, OPEN)) return;
    if (coachDrv(e, S)) return;
    if (e.type === 'pl-props' && e.tab === 'adv') S.coach('« Nouveau pilote… » : Kyocera, puis « Kyocera Classic Universaldriver KPDL ».');
    if (e.type === 'pl-driver-set') S.coach(/KPDL/.test(e.driver) ? 'Pilote PostScript ✓ Imprime une page de test.' : 'Ce n’est pas le pilote PostScript (KPDL).');
  },
  objectives: [exObj('sort', 'Range : PCL ou PostScript ?', 'Bureautique = PCL ; dessins, PAO = PostScript (KPDL).'), openPrinters(), drvObj('Passe l’imprimante sur le pilote PostScript (KPDL).', 'office', (d) => /KPDL/.test(d), 'Propriétés › Avancé › Nouveau pilote… › Kyocera › Kyocera Classic Universaldriver KPDL › OK › OK.'), testOk('l’imprimante')],
  lesson: () => ['PCL : bureautique, rapide.', 'PostScript (KPDL chez Kyocera) : dessins, PAO.'],
  flemme: () => 'Avancé › Nouveau pilote › KPDL.',
});

// ========== 2. Le pilote universel ==========
const universel = mission({
  id: 'imprimantes-z2-universel', island: 'imprimantes', zone: 2, n: 2, minutes: 11,
  title: 'Un pilote pour les gouverner tous',
  words: ['piloteuniv'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', copier: 'm2540' }); return v; },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Imprimantes › Standard', subject: 'Un seul pilote Kyocera', message: `Règle de l’équipe : toutes les Kyocera du parc utilisent le même pilote, le « Kyocera Classic Universaldriver PCL6 ». Sur ${v.host}, passe les deux Kyocera dessus.`, short: 'Passer les deux Kyocera sur le pilote universel PCL6, puis tester.', solved: 'Les deux Kyocera utilisent le pilote universel.' }),
  intro: () => '🧭 Un PILOTE UNIVERSEL, c’est un seul pilote d’une marque qui parle à beaucoup de ses modèles (Kyocera Classic Universaldriver, HP Universal Printing). Moins de pilotes à installer et à mettre à jour. En échange, quelques options très spéciales peuvent manquer.',
  schema: () => flow([['🗝️', '1 pilote', 'universel'], ['🖨️', 'ECOSYS P', ''], ['🖨️', 'ECOSYS M', '']], 0),
  kid: () => 'Un pilote universel marche avec la plupart des modèles d’une même marque. Sur un serveur avec beaucoup d’imprimantes, il évite d’installer et de mettre à jour dix pilotes. En échange, certaines options propres à un modèle peuvent manquer.',
  compare: () => [
    ['💿', 'Pilote universel', 'Un seul pour toute la marque.'],
    ['🖨️', 'Pilote du modèle', 'Toutes les options (agrafage, bacs…), mais un par modèle.'],
  ],
  paths: () => [PATH_DRV],
  notes: () => ['Kyocera Classic Universaldriver PCL6 : toutes les Kyocera.', 'Un pilote universel HP ne parle pas aux Kyocera !'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { printers: [pcPrinter(v.devs.office, { default: true }), pcPrinter(v.devs.copier)] }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, OPEN)) return;
    if (coachDrv(e, S)) return;
    if (e.type === 'pl-driver-set') S.coach(/Kyocera Classic Universaldriver PCL6/.test(e.driver) ? 'Pilote universel ✓' : /HP/.test(e.driver) ? 'Un pilote HP sur une Kyocera : elle ne le comprendra pas !' : 'Ce n’est pas le pilote de la règle : « Kyocera Classic Universaldriver PCL6 ».');
  },
  objectives: [openPrinters(),
    drvObj('Passe la P3145dn sur le pilote universel PCL6.', 'office', (d) => d === 'Kyocera Classic Universaldriver PCL6', 'P3145dn › Propriétés › Avancé › Nouveau pilote… › Kyocera › Kyocera Classic Universaldriver PCL6.'),
    drvObj('Pareil pour la M2540dn.', 'copier', (d) => d === 'Kyocera Classic Universaldriver PCL6', 'M2540dn › Propriétés › Avancé › Kyocera Classic Universaldriver PCL6 (déjà installé : dans la liste).'),
    testOk('la M2540dn', (e) => e.printer.dev === 'copier')],
  quizzes: [{ after: 2, q: () => 'Une HP arrive dans le parc. Le pilote universel Kyocera suffit ?', options: () => [{ t: 'Non : il faut le pilote universel HP (ou celui du modèle)', ok: true, f: 'Oui : un pilote universel ne parle qu’à sa marque.' }, { t: 'Oui, universel veut dire toutes les marques', f: 'Non : universel = tous les modèles d’une même marque.' }] }],
  lesson: () => ['Pilote universel : une marque, beaucoup de modèles.', 'Moins de pilotes à gérer.'],
  flemme: () => 'Avancé › Classic Universaldriver PCL6.',
});

// ========== 3. 32 ou 64 bits ? ==========
const archi = mission({
  id: 'imprimantes-z2-archi', island: 'imprimantes', zone: 2, n: 3, minutes: 9,
  title: '32 ou 64 bits ?',
  words: ['archi'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', hp: 'm404' }); return v; },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Formation', subject: 'x86 ou x64 ?', message: `Sur ${v.host}, tape Get-PrinterDriver dans PowerShell : quel pilote est installé en deux versions ? Puis réponds à mes questions.`, short: 'Get-PrinterDriver, puis comprendre x86 / x64.', solved: 'Tu sais lire x86 et x64.' }),
  intro: () => '🧭 Un pilote est fait pour un type de Windows : x64 (64 bits, presque tous les PC d’aujourd’hui) ou x86 (32 bits, les vieux PC). Un SERVEUR d’impression 64 bits qui partage à de vieux PC 32 bits doit avoir les DEUX versions du pilote.',
  schema: () => flow([['🗄️', 'Serveur x64', 'pilote x64 + x86'], ['💻', 'PC 64 bits', 'prend x64'], ['🖥️', 'Vieux PC 32 bits', 'prend x86']], 0),
  kid: () => 'Un pilote est fait pour un type de Windows : 32 bits (x86) ou 64 bits (x64). Un serveur d’impression peut garder les deux et donner le bon à chaque PC. S’il manque, le PC demande un pilote ou refuse d’installer l’imprimante.',
  compare: () => [
    ['💻', 'x64 / x86', 'x64 = Windows 64 bits, presque tous les PC. x86 = 32 bits, de vieux postes.'],
    ['🗄️', 'Serveur', 'Onglet Partage › « Pilotes supplémentaires » : on y ajoute l’autre version.'],
  ],
  paths: () => [PATHS.ps],
  notes: () => ['Get-PrinterDriver : colonne PrinterEnvironment = Windows x64 ou Windows x86.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { printers: [pcPrinter(v.devs.office, { default: true }), pcPrinter(v.devs.hp)], pcMod: (pc) => { pc.drivers = [v.devs.office.driver, v.devs.hp.driver, 'Microsoft Print To PDF']; pc.driverEnv = { [v.devs.hp.driver]: ['x64', 'x86'] }; } }, [
      { id: 'ask', kind: 'ask', title: '🔌 Get-PrinterDriver', questions: [{ q: 'Le pilote installé en x64 ET en x86 :', a: [v.devs.hp.driver], ph: 'nom du pilote', why: 'Il apparaît deux fois : Windows x64 et Windows x86.' }] },
      { id: 'ch', kind: 'choose', title: '🧰 x86 ou x64 ?', questions: [
        { q: 'Un PC Windows 11 récent utilise…', options: [{ t: 'Le pilote x64', ok: true, f: 'Oui : Windows 11 n’existe qu’en 64 bits.' }, { t: 'Le pilote x86', f: 'Non : x86 = 32 bits, les vieux PC.' }] },
        { q: 'Le serveur d’impression (64 bits) partage à un vieux PC 32 bits. Il faut sur le serveur…', options: [{ t: 'Le pilote x64 ET le pilote x86', ok: true, f: 'Oui : le vieux PC télécharge la version x86 depuis le serveur.' }, { t: 'Seulement le x64', f: 'Le vieux PC ne pourra pas installer l’imprimante.' }] }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'ps') S.coach('Tape Get-PrinterDriver puis Entrée.');
    if (e.type === 'ps-printer' && e.cmd === 'get-printerdriver') S.coach('Un pilote apparaît deux fois : x64 et x86.');
  },
  objectives: [openPs(), { text: 'Tape Get-PrinterDriver.', solution: 'Get-PrinterDriver', hints: ['Dans PowerShell.', 'Get-PrinterDriver puis Entrée.'], done: (e) => e.type === 'ps-printer' && e.cmd === 'get-printerdriver' },
    exObj('ask', 'Note le pilote en deux versions.', (v) => v.devs.hp.driver), exObj('ch', 'Réponds aux questions x86 / x64.', 'Windows 11 = x64 ; serveur pour vieux PC = x64 + x86.')],
  lesson: () => ['x64 = 64 bits (aujourd’hui) ; x86 = 32 bits (vieux PC).', 'Un serveur qui sert de vieux PC : les deux versions.'],
  flemme: () => 'Get-PrinterDriver : PrinterEnvironment.',
});

// ========== 4. Des pages de symboles ==========
const symboles = mission({
  id: 'imprimantes-z2-symboles', island: 'imprimantes', zone: 2, n: 4, minutes: 11,
  title: 'Des pages de symboles bizarres',
  words: ['pilote', 'postscript'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { hp: 'p2035', office: 'p3145' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Des pages pleines de signes', message: `La vieille ${dname(v.devs.hp)} sort des dizaines de pages pleines de signes bizarres (%!PS…). Un stagiaire l’a réinstallée hier.`, short: 'Voir le mauvais pilote, mettre un pilote PCL qui lui va, tester.', solved: 'Les pages sortent normalement.' }),
  intro: () => '🧭 Des pages de SYMBOLES (« %!PS-Adobe… ») : l’imprimante reçoit une langue qu’elle ne parle pas. Ici : un pilote PostScript sur une imprimante qui ne connaît que le PCL. Remède : un pilote dans SA langue.',
  schema: (v, st) => flow([['📐', 'Pilote PS', st.fix ? 'remplacé' : 'installé'], ['🖨️', 'P2035', 'PCL seulement'], ['📄', st.ok ? 'Page propre' : '%!PS…', '']], 2, st.ok ? -1 : 2),
  kid: () => 'Des pages remplies de symboles veulent dire que l’imprimante ne comprend pas ce qu’elle reçoit. Le pilote utilise un langage qu’elle ne connaît pas, souvent PostScript au lieu de PCL. On change le pilote, pas l’imprimante.',
  compare: () => [
    ['🔣', 'Symboles', 'Des pages de caractères sans sens, parfois des dizaines. On vide la file d’abord.'],
    ['💿', 'Bon pilote', 'Celui du modèle exact, dans un langage que l’imprimante connaît.'],
  ],
  paths: () => [PATH_DRV],
  notes: () => ['« %!PS » en haut de la page = du PostScript reçu par une imprimante qui ne le parle pas.', 'HP LaserJet P2035 : PCL seulement.'],
  start: () => 'Aller au bureau →',
  where: (v) => `Sur le PC ${v.host}`,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { printers: [pcPrinter(v.devs.hp, { default: true, driver: 'HP Universal Printing PS' }), pcPrinter(v.devs.office)], pcMod: (pc) => { pc.drivers = ['HP Universal Printing PS', v.devs.office.driver]; } }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, OPEN)) return;
    if (e.type === 'pl-printed' && e.printer.dev === 'hp' && e.kind === 'ok') { st.ok = true; S.coach('Page propre ✓'); return; }
    if (coachDrv(e, S)) return;
    if (e.type === 'pl-props' && e.tab === 'adv') S.coach('Le pilote : « HP Universal Printing PS ». PS = PostScript. Cette imprimante ne parle que PCL : Nouveau pilote… › HP.');
    if (e.type === 'pl-driver-set' && e.printer.dev === 'hp') { st.fix = true; S.coach(/PS$/.test(e.driver) ? 'Encore du PostScript !' : 'Nouveau pilote ✓ Imprime une page de test.'); }
  },
  objectives: [openPrinters(),
    { text: 'Imprime une page de test pour voir le problème.', solution: 'P2035 › Imprimer une page de test.', hints: ['Touche la P2035 deux fois.', '« Imprimer une page de test ».'], done: (e) => e.type === 'pl-printed' && e.printer.dev === 'hp' && e.kind === 'garbage' },
    drvObj('Mets-lui un pilote PCL qui lui va.', 'hp', (d) => ['HP LaserJet P2030 Series PCL 5', 'HP Universal Printing PCL 6'].includes(d), 'Propriétés › Avancé › Nouveau pilote… › HP › HP LaserJet P2030 Series PCL 5 (ou HP Universal Printing PCL 6).'),
    testOk('la P2035', (e) => e.printer.dev === 'hp')],
  lesson: () => ['Pages de symboles = mauvaise langue (pilote).', 'Pilote PS sur une imprimante PCL seulement : symboles.'],
  flemme: () => 'Avancé › pilote PCL.',
});

// ========== 5. Supprimer un vieux pilote ==========
const supprimer = mission({
  id: 'imprimantes-z2-supprimer', island: 'imprimantes', zone: 2, n: 5, minutes: 11,
  title: 'Faire le ménage dans les pilotes',
  words: ['pilote'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', hp: 'p2035' }, { hp: { online: false } }); return v; },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Imprimantes › Ménage', subject: 'Vieille imprimante partie', message: `La ${dname(v.devs.hp)} est partie à la casse. Sur ${v.host}, supprime-la, et supprime aussi son pilote (« ${v.devs.hp.driver} »).`, short: 'Essayer de supprimer le pilote, comprendre le refus, supprimer l’imprimante, puis le pilote.', solved: 'Plus aucune trace de la vieille imprimante.' }),
  intro: () => '🧭 Les pilotes se gèrent dans les PROPRIÉTÉS DU SERVEUR D’IMPRESSION (onglet Pilotes). Windows REFUSE de supprimer un pilote encore utilisé par une imprimante : on supprime d’abord l’imprimante, puis le pilote.',
  schema: (v, st) => flow([['🖨️', 'Imprimante', st.rm ? 'supprimée' : 'utilise le pilote'], ['🗣️', 'Pilote', st.drv ? 'supprimé' : 'bloqué']], st.drv ? 1 : st.rm ? 1 : 0),
  kid: () => 'Un vieux pilote peut faire planter le spouleur et poser un problème de sécurité. Windows refuse de le supprimer tant qu’une imprimante l’utilise. On supprime donc d’abord l’imprimante, puis le pilote.',
  compare: () => [
    ['🖨️', 'L’imprimante', 'À supprimer en premier, ou à passer sur un autre pilote.'],
    ['💿', 'Le pilote', 'Ensuite, dans printmanagement.msc › Pilotes. Sinon : « le pilote est en cours d’utilisation ».'],
  ],
  paths: () => [PATH_SRV],
  notes: () => ['Clic : Périphériques et imprimantes › Propriétés du serveur d’impression.', 'Raccourci : ⊞ + R › printui /s.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { printers: [pcPrinter(v.devs.office, { default: true }), pcPrinter(v.devs.hp)] }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, OPEN)) return;
    if (e.type === 'pl-srvprops' && e.via && !st.srv) { st.srv = true; const good = v.route === 'clic' ? e.via === 'bar' : e.via === 'run'; S.coach(good ? 'Onglet Pilotes ✓ Touche le pilote de la P2035, puis « Supprimer… ».' : v.route === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui, on clique : « Propriétés du serveur d’impression » dans la barre de Périphériques et imprimantes.' : 'Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ + R › printui /s.'); if (!good) st.srv = false; }
    if (e.type === 'drv-remove' && !e.ok) S.coach('Refusé : le pilote est encore utilisé par l’imprimante. Ferme, supprime d’abord l’imprimante (son menu › Supprimer le périphérique), puis reviens.');
    if (e.type === 'pl-removed') { st.rm = e.printer.dev === 'hp'; S.coach(st.rm ? 'Imprimante supprimée ✓ Maintenant, le pilote.' : 'Oups, ce n’était pas la vieille imprimante !'); }
    if (e.type === 'drv-remove' && e.ok) { st.drv = e.driver === v.devs.hp.driver; S.coach(st.drv ? 'Pilote supprimé ✓ Plus aucune trace.' : 'Ce n’était pas le pilote de la vieille imprimante.'); }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre les propriétés du serveur d’impression en cliquant.' : 'Ouvre les propriétés du serveur d’impression avec ⊞ Windows + R.'), solution: (v) => (v.route === 'clic' ? 'Périphériques et imprimantes › Propriétés du serveur d’impression.' : '⊞ Windows + R › printui /s › OK.'), hints: [(v) => (v.route === 'clic' ? 'D’abord « Périphériques et imprimantes » (Panneau de configuration).' : 'Sous le bureau : « ⊞ Windows » puis « R ».'), (v) => (v.route === 'clic' ? 'La barre du haut : « Propriétés du serveur d’impression ».' : 'printui /s')], done: (e, v) => e.type === 'pl-srvprops' && (v.route === 'clic' ? e.via === 'bar' : e.via === 'run') },
    { text: 'Essaie de supprimer le pilote de la P2035.', solution: 'Onglet Pilotes › le pilote › Supprimer… › OK : refusé.', hints: ['Touche le pilote dans la liste.', '« Supprimer… », puis OK.'], done: (e, v) => e.type === 'drv-remove' && !e.ok && e.driver === v.devs.hp.driver },
    { text: 'Supprime d’abord l’imprimante P2035.', solution: 'P2035 (deux fois) › Supprimer le périphérique › Oui.', hints: ['Dans Périphériques et imprimantes.', 'Son menu › « Supprimer le périphérique ».'], done: (e, v, st) => e.type === 'pl-removed' && e.printer.dev === 'hp' },
    { text: 'Puis supprime son pilote.', solution: 'Propriétés du serveur › Pilotes › le pilote › Supprimer… › OK.', hints: ['Rouvre les propriétés du serveur d’impression.', 'Le pilote, « Supprimer… ».'], done: (e, v) => e.type === 'drv-remove' && e.ok && e.driver === v.devs.hp.driver },
  ],
  lesson: () => ['Pilotes : Propriétés du serveur d’impression (printui /s).', 'Pilote utilisé = refus : supprimer l’imprimante d’abord.'],
  flemme: () => 'Imprimante, puis pilote.',
});

// ========== 6. 👑 Le parc mélangé ==========
const boss = mission({
  id: 'imprimantes-z2-boss', island: 'imprimantes', zone: 2, n: 6, minutes: 14, boss: true,
  title: 'Le parc mélangé',
  words: ['pilote', 'piloteuniv', 'postscript'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { copier: 'm479', hp: 'p2035', office: 'p3145' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Trois imprimantes, trois soucis', message: `Sur ${v.host} : la ${dname(v.devs.copier)} n’imprime qu’en noir et blanc, la ${dname(v.devs.hp)} sort des symboles, et la Kyocera, elle, marche. Tu peux tout remettre d’aplomb ?`, short: 'Trouver le mauvais pilote de chaque imprimante, le remplacer, tester.', solved: 'Chaque imprimante a le bon pilote.' }),
  intro: () => '🧭 Trois imprimantes, trois pilotes. Regarde chaque pilote (Propriétés › Avancé) : le pilote de base Microsoft n’a pas les options (couleur !), un pilote PostScript sur une imprimante PCL donne des symboles.',
  schema: (v, st) => flow([['🎨', dname(v.devs.copier), st.c ? '✓' : 'pilote de base'], ['🈳', dname(v.devs.hp), st.h ? '✓' : 'pilote PS'], ['✅', 'Kyocera', 'OK']], 2),
  kid: () => 'Dans un parc avec plusieurs marques, chaque imprimante doit avoir son pilote. Un pilote trop général imprime mais cache des options. Un pilote dans le mauvais langage sort des symboles. Le symptôme indique l’erreur.',
  compare: () => [
    ['💿', 'Pilote de base', 'Ça imprime, mais sans couleur, recto verso ou agrafage.'],
    ['🔣', 'Mauvais langage', 'Des pages de symboles.'],
  ],
  paths: () => [PATH_DRV],
  notes: () => ['Microsoft PCL6 Class Driver : imprime, mais sans couleur ni options.', 'P2035 : PCL seulement.'],
  start: () => 'Aller au bureau →',
  where: (v) => `Sur le PC ${v.host}`,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { printers: [pcPrinter(v.devs.copier, { driver: 'Microsoft PCL6 Class Driver', default: true }), pcPrinter(v.devs.hp, { driver: 'HP Universal Printing PS' }), pcPrinter(v.devs.office)], pcMod: (pc) => { pc.drivers = ['Microsoft PCL6 Class Driver', 'HP Universal Printing PS', v.devs.office.driver]; } }, [
      { id: 'ask', kind: 'ask', title: '🔎 Les pilotes trouvés', questions: [{ q: `Le pilote de la ${v.devs.copier.model} au départ :`, a: ['Microsoft PCL6 Class Driver'], ph: 'Microsoft…', why: 'Propriétés › Avancé.' }, { q: `Celui de la ${v.devs.hp.model} au départ :`, a: ['HP Universal Printing PS'], ph: 'HP…', why: 'Propriétés › Avancé.' }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, OPEN)) return;
    if (e.type === 'pl-driver-set' && e.printer.dev === 'copier') { st.c = /M479|Universal Printing PCL 6/.test(e.driver); S.coach(st.c ? 'Bon pilote pour la couleur ✓' : 'Pas le bon : le pilote de son modèle (HP Color LaserJet Pro M479 PCL 6) ou HP Universal Printing PCL 6.'); return; }
    if (e.type === 'pl-driver-set' && e.printer.dev === 'hp') { st.h = /P2030|Universal Printing PCL 6/.test(e.driver); S.coach(st.h ? 'Bon pilote PCL ✓' : 'Il lui faut un pilote PCL.'); return; }
    if (coachDrv(e, S)) return;
  },
  objectives: [openPrinters(), exObj('ask', 'Note les deux pilotes de départ.', 'Microsoft PCL6 Class Driver · HP Universal Printing PS'),
    drvObj('Donne à la couleur un pilote complet.', 'copier', (d) => /M479|Universal Printing PCL 6/.test(d), 'Propriétés › Avancé › Nouveau pilote… › HP › HP Color LaserJet Pro M479 PCL 6.'),
    drvObj('Donne à la P2035 un pilote PCL.', 'hp', (d) => /P2030|Universal Printing PCL 6/.test(d), 'Propriétés › Avancé › Nouveau pilote… › HP › HP LaserJet P2030 Series PCL 5.'),
    testOk('la P2035', (e) => e.printer.dev === 'hp')],
  lesson: () => ['Chaque imprimante : un pilote de sa marque, dans sa langue.', 'Le pilote de base Microsoft : dépannage seulement.'],
  flemme: () => 'Avancé › pilote du modèle.',
});

export const IMPR_Z2 = [langue, universel, archi, symboles, supprimer, boss];
