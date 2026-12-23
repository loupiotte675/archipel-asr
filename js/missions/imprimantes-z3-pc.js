// Île Imprimantes · Zone 3 · Installer à la main sur un PC : ajouter par l'adresse IP, WSD ou TCP/IP,
// l'imprimante par défaut, les préférences, et le boss « le PC du stagiaire ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { PATHS } from './common.js';
import { h, plVariant, plDevices, plDesk, pcPrinter, openPrinters, plCoach, testOk, dname, flow, exObj } from './imprimantes-common.js';

const W = 'Le PC de l’utilisateur';
const sim2 = (v, S, o, ex) => { const d = plDesk({ S, v, devs: structuredClone(v.devs), ...o }); S.st.desk = d; return ex ? h('div', {}, d.el, exercises(S, ex).el) : d.el; };
const OPEN = { printers: '« Périphériques et imprimantes »' };
const PATH_ADD = { goal: 'Ajouter une imprimante par son adresse IP', clic: ['Périphériques et imprimantes', 'Ajouter une imprimante', 'L’imprimante que je veux n’est pas répertoriée', 'adresse TCP/IP', 'l’adresse', 'le pilote', 'un nom'], raccourci: ['⊞ Windows + R', 'control printers', 'Ajouter une imprimante', '…'] };
const fits = (dev, drv) => drv === dev.driver || new RegExp(`${dev.brand} (Classic Universaldriver PCL6|Universal Printing PCL 6)`).test(drv);
const addedObj = (key, label) => ({ text: `Ajoute ${label} par son adresse IP (TCP/IP), avec un pilote de sa marque.`, solution: (v) => `Ajouter une imprimante › L’imprimante que je veux n’est pas répertoriée › adresse TCP/IP › ${v.devs[key].ip} › pilote ${v.devs[key].driver} › Suivant.`, hints: ['« Ajouter une imprimante », puis le lien « L’imprimante que je veux n’est pas répertoriée ».', (v) => `3ᵉ choix (adresse TCP/IP), puis ${v.devs[key].ip}. Le pilote : ${v.devs[key].brand}.`], done: (e, v) => e.type === 'pl-added' && e.via === 'tcp' && e.printer.dev === key && fits(v.devs[key], e.printer.driver) });
const coachAdd = (e, v, st, S) => {
  if (e.type === 'pl-wiz' && e.page === 0 && !st.w0) { st.w0 = true; S.coach('Windows cherche tout seul (WSD)… En entreprise, on ne s’y fie pas : touche « L’imprimante que je veux n’est pas répertoriée ».'); return true; }
  if (e.type === 'pl-added' && e.via === 'wsd') { S.coach('Ajoutée par WSD, avec le pilote de base : fragile et sans options. Supprime-la et passe par l’adresse IP.'); return true; }
  if (e.type === 'pl-added' && e.via === 'tcp' && !fits(v.devs[e.printer.dev] || {}, e.printer.driver)) { S.coach(`Ajoutée, mais avec le pilote « ${e.printer.driver} » : ce n’est pas celui de sa marque/son modèle. Change-le (Propriétés › Avancé) ou supprime et recommence.`); return true; }
  if (e.type === 'pl-ip-bad') { S.coach('Personne à cette adresse : relis l’adresse IP (écran de l’imprimante).'); return true; }
  return false;
};

// ========== 1. Ajouter par l'adresse IP ==========
const ajout = mission({
  id: 'imprimantes-z3-ajout', island: 'imprimantes', zone: 3, n: 1, minutes: 12,
  title: 'Ajouter une imprimante par son adresse',
  words: ['porttcp', 'pilote'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', hp: 'm404' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Imprimantes › Installation', subject: 'Il me manque l’imprimante', message: `Je n’ai pas la ${dname(v.devs.office)} sur mon PC (${v.host}). Elle est juste à côté de moi.`, short: 'Lire son adresse, l’ajouter par TCP/IP avec le bon pilote, page de test.', solved: 'L’imprimante est installée et imprime.' }),
  intro: () => '🧭 Ajouter une imprimante réseau : par son ADRESSE IP (port TCP/IP standard) et avec le PILOTE de sa marque. La recherche automatique de Windows (WSD) est pratique à la maison, mais fragile en entreprise.',
  schema: (v, st) => flow([['🏠', 'Son adresse', 'écran'], ['🧭', 'Assistant', 'TCP/IP'], ['🗣️', 'Pilote', 'sa marque'], ['📄', 'Page de test', st.out ? '✓' : '']], st.out ? 3 : 1),
  kid: () => 'Windows peut chercher les imprimantes tout seul, mais la connexion créée ainsi (WSD) est fragile. En entreprise, on choisit « L’imprimante que je veux n’est pas répertoriée » et on tape son adresse IP. Il reste à choisir le bon pilote.',
  compare: () => [
    ['🔢', 'TCP/IP', 'On donne l’adresse IP exacte. Connexion stable.'],
    ['📡', 'WSD', 'Découverte automatique de Windows. Pratique, mais l’imprimante peut passer « hors connexion » sans raison.'],
  ],
  paths: () => [PATH_ADD],
  notes: () => ['Ajouter une imprimante › « L’imprimante que je veux n’est pas répertoriée » › adresse TCP/IP.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { printers: [pcPrinter(v.devs.hp, { default: true })], panels: ['office'], pcMod: (pc) => { pc.drivers = [v.devs.hp.driver, 'Microsoft PCL6 Class Driver', 'Microsoft Print To PDF']; } }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, OPEN)) return;
    if (coachAdd(e, v, st, S)) return;
    if (e.type === 'machine' && e.m === 'office') S.coach('Touche « État / Annul. tâche » : son adresse IP.');
    if (e.type === 'pl-added' && e.via === 'tcp') S.coach('Ajoutée par l’adresse ✓ Imprime une page de test.');
    if (e.type === 'pl-printed' && e.kind === 'ok' && e.printer.dev === 'office') st.out = true;
  },
  objectives: [openPrinters(), addedObj('office', 'la Kyocera'), testOk('la Kyocera', (e) => e.printer.dev === 'office')],
  lesson: () => ['Ajouter par l’adresse IP (TCP/IP).', 'Le pilote de sa marque.', 'Une page de test pour finir.'],
  flemme: () => 'Pas répertoriée › TCP/IP › IP › pilote.',
});

// ========== 2. WSD ou TCP/IP ? ==========
const wsd = mission({
  id: 'imprimantes-z3-wsd', island: 'imprimantes', zone: 3, n: 2, minutes: 11,
  title: 'L’imprimante qui disparaît',
  words: ['wsd', 'porttcp'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { copier: 'm2540' }, { copier: { proto: { raw: true, lpd: true, ipp: true, ipps: true, wsd: false, snmp: true, smb: true, smtp: true } } }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Hors connexion un jour sur deux', message: `Le copieur ${dname(v.devs.copier)} est « Hors connexion » sur mon PC un jour sur deux. Mes collègues n’ont pas le souci.`, short: 'Voir le port WSD, créer un port TCP/IP, le choisir, tester.', solved: 'Le copieur passe par son adresse : fini les disparitions.' }),
  intro: () => '🧭 Un port WSD dépend de l’imprimante qui « se présente » sur le réseau : après une mise en veille ou une mise à jour, elle ne se présente plus… et Windows la croit partie. Le PORT TCP/IP standard, lui, vise directement son adresse.',
  schema: (v, st) => flow([['📣', 'Port WSD', st.port ? 'remplacé' : 'elle ne répond plus'], ['📦', 'Port TCP/IP', st.port ? v.devs.copier.ip : 'à créer'], ['🖨️', 'Copieur', st.out ? '✓' : '']], st.out ? 2 : st.port ? 1 : 0),
  kid: () => 'Avec WSD (Web Services for Devices), le PC retrouve l’imprimante grâce aux annonces qu’elle envoie sur le réseau. Si une annonce se perd, elle s’affiche hors connexion alors qu’elle marche. On remplace ce port par un port TCP/IP, qui utilise son adresse IP.',
  compare: () => [
    ['📡', 'WSD', 'Port nommé « WSD-… » dans l’onglet Ports.'],
    ['🔢', 'TCP/IP', 'Port nommé avec l’adresse IP. Il ne dépend pas des annonces.'],
  ],
  paths: () => [{ goal: 'Changer le port d’une imprimante', clic: ['Périphériques et imprimantes', 'l’imprimante › Propriétés de l’imprimante…', 'Ports', 'Ajouter un port…', 'son adresse IP', 'OK'], raccourci: ['⊞ Windows + R', 'control printers', 'Propriétés › Ports › Ajouter un port…'] }],
  notes: () => ['Propriétés › Ports : la ligne cochée « Port WSD » = le problème.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { printers: [pcPrinter(v.devs.copier, { default: true, port: { name: 'WSD-6c1f', type: 'wsd' } })], panels: ['copier'] }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, OPEN)) return;
    if (e.type === 'pl-props' && e.tab === 'ports') S.coach('Coché : « Port WSD ». Touche « Ajouter un port… » et donne-lui l’adresse IP du copieur (sur son écran).');
    if (e.type === 'pl-port-added') S.coach(e.ok ? 'Port créé ✓ Il est coché : touche OK pour l’enregistrer.' : 'Personne à cette adresse : relis l’écran du copieur.');
    if (e.type === 'pl-port-set') { st.port = e.port.type === 'tcp'; S.coach(st.port ? 'Le copieur passe maintenant par son adresse ✓ Page de test !' : 'Ce n’est pas un port TCP/IP.'); }
    if (e.type === 'pl-printed' && e.kind === 'ok') st.out = true;
  },
  objectives: [openPrinters(),
    { text: 'Regarde son port (Propriétés › Ports).', solution: 'Copieur › Propriétés de l’imprimante… › Ports.', hints: ['Touche le copieur deux fois : son menu.', 'Propriétés, onglet Ports.'], done: (e) => e.type === 'pl-props' && e.tab === 'ports' },
    { text: 'Crée un port TCP/IP vers son adresse et garde-le.', solution: (v) => `Ports › Ajouter un port… › ${v.devs.copier.ip} › Suivant › OK.`, hints: ['L’adresse : onglet du copieur › État.', '« Ajouter un port… », l’adresse, puis OK en bas.'], done: (e, v) => e.type === 'pl-port-set' && e.port.type === 'tcp' && e.port.host === v.devs.copier.ip },
    testOk('le copieur')],
  lesson: () => ['WSD : pratique, mais fragile.', 'En entreprise : port TCP/IP standard vers l’adresse fixe.'],
  flemme: () => 'Ports › Ajouter un port › IP.',
});

// ========== 3. L'imprimante par défaut ==========
const defaut = mission({
  id: 'imprimantes-z3-defaut', island: 'imprimantes', zone: 3, n: 3, minutes: 9,
  title: 'L’imprimante par défaut qui change toute seule',
  words: ['impdefaut'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', hp: 'm404' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Ça part à l’accueil !', message: `Mes impressions partent à l’accueil (HP) au lieu de ma ${dname(v.devs.office)} ! Je la remets, et le lendemain ça recommence.`, short: 'Désactiver « Laisser Windows gérer », puis mettre la Kyocera par défaut.', solved: 'La Kyocera reste par défaut.' }),
  intro: () => '🧭 L’IMPRIMANTE PAR DÉFAUT, c’est celle que Windows choisit quand on fait « Imprimer » (la coche verte). L’option « Laisser Windows gérer mon imprimante par défaut » la change toute seule : la dernière utilisée devient celle par défaut.',
  schema: () => flow([['⚙️', 'Laisser Windows gérer', 'à décocher'], ['✔️', 'Par défaut', 'la Kyocera']], 1),
  kid: () => 'L’imprimante par défaut est celle que les logiciels utilisent si on ne choisit rien. Une option de Windows la remplace par la dernière utilisée. D’où des documents qui sortent à un autre étage. On décoche l’option, puis on choisit la bonne imprimante.',
  compare: () => [
    ['✔️', 'Par défaut', 'Marquée d’une coche verte dans « Périphériques et imprimantes ».'],
    ['⚙️', 'Laisser Windows gérer', 'Paramètres › Imprimantes et scanners : « Autoriser Windows à gérer mon imprimante par défaut ».'],
  ],
  paths: () => [PATHS.printers],
  notes: () => ['Périphériques et imprimantes › ⚙ Imprimantes et scanners › décocher « Laisser Windows gérer… ».'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { printers: [pcPrinter(v.devs.office), pcPrinter(v.devs.hp, { default: true })], pcMod: (pc) => { pc.letWindows = true; } }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, OPEN)) return;
    if (e.type === 'dp-open') S.coach('La coche verte est sur la HP. D’abord, la cause : « ⚙ Imprimantes et scanners » dans la barre du haut.');
    if (e.type === 'pl-letwin') S.coach(e.on ? 'Tu l’as recochée : décoche.' : 'Windows ne change plus rien tout seul ✓ Mets la Kyocera par défaut.');
    if (e.type === 'pl-default') S.coach(e.printer.dev === 'office' ? 'Coche verte sur la Kyocera ✓' : 'Ce n’est pas la Kyocera.');
  },
  objectives: [openPrinters(),
    { text: 'Décoche « Laisser Windows gérer mon imprimante par défaut ».', solution: 'Barre du haut › ⚙ Imprimantes et scanners › décocher.', hints: ['La barre en haut de Périphériques et imprimantes.', '« ⚙ Imprimantes et scanners ».'], done: (e) => e.type === 'pl-letwin' && !e.on },
    { text: 'Mets la Kyocera par défaut.', solution: 'Kyocera (deux fois) › Définir comme imprimante par défaut.', hints: ['Touche la Kyocera deux fois : son menu.', '« Définir comme imprimante par défaut ».'], done: (e) => e.type === 'pl-default' && e.printer.dev === 'office' }],
  lesson: () => ['Par défaut = la coche verte.', '« Laisser Windows gérer » la change : on décoche en entreprise.'],
  flemme: () => 'Décocher, puis Définir par défaut.',
});

// ========== 4. Les préférences ==========
const prefs = mission({
  id: 'imprimantes-z3-prefs', island: 'imprimantes', zone: 3, n: 4, minutes: 10,
  title: 'Recto verso et noir et blanc',
  words: ['prefsimp'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { copier: 'ta2553' }); return v; },
  ticket: (v) => ({ from: 'La direction', service: 'Direction', host: v.host, category: 'Imprimantes › Réglages', subject: 'Économies de papier', message: `Sur le PC ${v.host} : le copieur ${dname(v.devs.copier)} doit imprimer par défaut en recto verso (bord long) et en noir et blanc. La couleur, seulement quand on la choisit.`, short: 'Régler les préférences d’impression du copieur.', solved: 'Recto verso et noir et blanc par défaut.' }),
  intro: () => '🧭 Les PRÉFÉRENCES D’IMPRESSION sont les réglages par défaut d’une imprimante sur ce PC : recto verso, couleur ou noir et blanc, bac. L’utilisateur peut toujours les changer pour un document.',
  schema: () => flow([['📄', 'Recto verso', 'bord long'], ['⚫', 'Noir et blanc', 'par défaut']], 1),
  kid: () => 'Les préférences d’impression sont les réglages de départ de chaque document : recto verso, noir et blanc, format. Bien réglées, elles économisent du papier et du toner sans effort. La personne peut toujours les changer pour un document précis.',
  compare: () => [
    ['⚙️', 'Préférences', 'Clic droit sur l’imprimante › Options d’impression. Ces réglages valent pour l’utilisateur du PC.'],
  ],
  paths: () => [PATHS.printers],
  notes: () => ['Le copieur (deux fois) › Préférences d’impression…'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { printers: [pcPrinter(v.devs.copier, { default: true, prefs: { duplex: 'none', color: 'color', tray: 'auto', code: '' } })] }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, OPEN)) return;
    if (e.type === 'pl-prefs') S.coach(e.prefs.duplex === 'long' && e.prefs.color === 'bw' ? 'Réglé ✓ Recto verso bord long, noir et blanc.' : `Pas encore : recto verso « Bord long » et « Noir et blanc ».`);
  },
  objectives: [openPrinters(),
    { text: 'Préférences : recto verso bord long, noir et blanc.', solution: 'Copieur › Préférences d’impression… › Recto verso : Bord long › Mode couleur : Noir et blanc › OK.', hints: ['Touche le copieur deux fois : « Préférences d’impression… ».', 'Bord long, Noir et blanc, puis OK.'], done: (e) => e.type === 'pl-prefs' && e.prefs.duplex === 'long' && e.prefs.color === 'bw' },
    testOk('le copieur')],
  quizzes: [{ after: 2, q: () => 'Bord long ou bord court ?', options: () => [{ t: 'Bord long : on tourne la page comme un livre', ok: true, f: 'Oui : c’est le réglage normal en portrait.' }, { t: 'Bord court : comme un livre', f: 'Non : bord court, c’est comme un bloc-notes (on tourne vers le haut).' }] }],
  lesson: () => ['Préférences = réglages par défaut sur ce PC.', 'Recto verso bord long, noir et blanc : économies.'],
  flemme: () => 'Préférences › Bord long, N&B.',
});

// ========== 5. 👑 Le PC du stagiaire ==========
const boss = mission({
  id: 'imprimantes-z3-boss', island: 'imprimantes', zone: 3, n: 5, minutes: 15, boss: true,
  title: 'Le PC du stagiaire',
  words: ['wsd', 'impdefaut', 'prefsimp'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { copier: 'ta2553', hp: 'm404' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Imprimantes › Installation', subject: 'Le stagiaire a « installé » le copieur', message: `Le stagiaire a installé le copieur ${dname(v.devs.copier)} sur ${v.host} : il disparaît, pas de recto verso, et tout part à l’accueil. Remets-le proprement : par son adresse, bon pilote, par défaut, noir et blanc.`, short: 'Supprimer l’installation WSD, réinstaller par l’adresse, par défaut, préférences, test.', solved: 'Le copieur est installé proprement.' }),
  intro: () => '🧭 Tout ce que tu sais : port TCP/IP (pas WSD), pilote de la marque (pas le pilote de base), par défaut sans « Laisser Windows gérer », préférences économiques.',
  schema: (v, st) => flow([['🗑️', 'Ancienne', st.rm ? '✓' : 'WSD'], ['📦', 'TCP/IP', st.add ? '✓' : ''], ['✔️', 'Par défaut', st.def ? '✓' : ''], ['⚫', 'N&B', st.pr ? '✓' : '']], [st.rm, st.add, st.def, st.pr].filter(Boolean).length),
  kid: () => 'Une imprimante mal installée cumule les défauts : port WSD, pilote générique, mauvaise imprimante par défaut. Plutôt que de corriger chaque point, on la supprime et on la réinstalle proprement, avec son adresse IP et le bon pilote.',
  compare: () => [
    ['✅', 'Installation propre', 'Port TCP/IP + pilote de la marque + page de test.'],
  ],
  paths: () => [PATH_ADD],
  notes: () => ['Supprimer le périphérique, puis Ajouter une imprimante › pas répertoriée › TCP/IP.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    const bad = pcPrinter(v.devs.copier, { name: dname(v.devs.copier) + ' (WSD)', port: { name: 'WSD-a41c', type: 'wsd' }, driver: 'Microsoft PCL6 Class Driver' });
    return sim2(v, S, { printers: [bad, pcPrinter(v.devs.hp, { default: true })], panels: ['copier'], pcMod: (pc) => { pc.letWindows = true; pc.drivers = ['Microsoft PCL6 Class Driver', v.devs.hp.driver]; } });
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, OPEN)) return;
    if (coachAdd(e, v, st, S)) return;
    if (e.type === 'pl-removed') { st.rm = st.rm || /WSD/.test(e.printer.name); S.coach(/WSD/.test(e.printer.name) ? 'L’installation du stagiaire est partie ✓ Ajoute le copieur par son adresse.' : 'Oups : ce n’était pas l’installation du stagiaire.'); }
    if (e.type === 'pl-added' && e.via === 'tcp' && e.printer.dev === 'copier' && fits(v.devs.copier, e.printer.driver)) { st.add = true; S.coach('Ajouté proprement ✓ Maintenant : par défaut (et que Windows ne le change plus).'); }
    if (e.type === 'pl-default' && e.printer.dev === 'copier') { st.def = true; S.coach('Par défaut ✓ Les préférences : recto verso bord long, noir et blanc.'); }
    if (e.type === 'pl-prefs' && e.printer.dev === 'copier' && e.prefs.duplex === 'long' && e.prefs.color === 'bw') { st.pr = true; S.coach('Préférences ✓ Une page de test pour finir.'); }
  },
  objectives: [openPrinters(),
    { text: 'Supprime l’installation WSD du stagiaire.', solution: 'Le copieur (WSD) › Supprimer le périphérique › Oui.', hints: ['Celle qui s’appelle « … (WSD) ».', 'Son menu › « Supprimer le périphérique ».'], done: (e) => e.type === 'pl-removed' && /WSD/.test(e.printer.name) },
    addedObj('copier', 'le copieur'),
    { text: 'Mets-le par défaut, pour de bon.', solution: 'Copieur › Définir comme imprimante par défaut (Windows propose d’arrêter de gérer : OK).', hints: ['Son menu › « Définir comme imprimante par défaut ».', 'Windows prévient qu’il arrête de gérer l’imprimante par défaut : c’est ce qu’on veut.'], done: (e, v, st) => e.type === 'pl-default' && e.printer.dev === 'copier' },
    { text: 'Préférences : recto verso bord long, noir et blanc.', solution: 'Préférences d’impression… › Bord long › Noir et blanc › OK.', hints: ['Son menu › « Préférences d’impression… ».', 'Bord long, Noir et blanc.'], done: (e) => e.type === 'pl-prefs' && e.printer.dev === 'copier' && e.prefs.duplex === 'long' && e.prefs.color === 'bw' },
    testOk('le copieur', (e) => e.printer.dev === 'copier')],
  lesson: () => ['Installer proprement : TCP/IP, pilote de la marque, par défaut, préférences.', 'Une page de test pour finir.'],
  flemme: () => 'Supprimer, puis tout refaire proprement.',
});

export const IMPR_Z3 = [ajout, wsd, defaut, prefs, boss];
