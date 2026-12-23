// Île Imprimantes · Zone 4 · Le serveur d'impression : (n°1 : l'imprimante sur le serveur, mission existante),
// les droits d'une file, deux files et la priorité, les horaires, le pool, et le boss « migration vers SRV-PRINT02 ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { printServer } from '../sim/printing.js';
import { PATHS, openObj, deskCoach, viaOk } from './common.js';
import { machines } from './telephonie-common.js';
import { RUN } from './imprimantes-serveur.js';
import { h, plVariant, flow, exObj, pick } from './imprimantes-common.js';

const W = 'Le serveur d’impression SRV-PRINT01';
const DRV = ['Kyocera ECOSYS P3145dn KX', 'Kyocera ECOSYS M2540dn KX', 'HP LaserJet Pro M404-M405 PCL 6', 'Kyocera TASKalfa 2553ci KX'];
const openPm = () => openObj('pm', '« Gestion de l’impression »', PATHS.pm);
const pmCoach = (e, v, st, S) => deskCoach(e, v, st, S, { pm: '« Gestion de l’impression »' });
const q = (name, ip, driver, o = {}) => ({ name, share: name, shared: true, driver, port: ip, ip, location: '', queue: [], ...o });
// Le serveur : quelques files déjà là, ses pilotes et ses services.
function srvModel(v, printers, o = {}) {
  const sp = { name: 'Spouleur d’impression', desc: 'Met les travaux d’impression en file d’attente et les envoie aux imprimantes.', state: RUN, start: 'Automatique' };
  return {
    server: o.server || 'SRV-PRINT01', printers, ports: o.ports || [], migrate: o.migrate || null,
    drivers: o.drivers || [...new Set([...printers.map((p) => p.driver), 'Microsoft Print To PDF'])],
    spooler: sp, services: [{ name: 'Serveur', desc: 'Partage les fichiers et les imprimantes.', state: RUN, start: 'Automatique' }, sp],
    reach: (ip) => (v.ips.includes(ip) ? { model: '?' } : null),
  };
}
const others = (v, n = 2) => v.svcs.slice(1, 1 + n).map(([, c], i) => q(`IMP-${c}-${i + 1}`, v.ips[5 + i], DRV[(i + 2) % DRV.length]));
const pmSim = (v, S, printers, o, ex) => { const model = srvModel(v, printers, o); S.st.model = model; const srv = printServer({ S, model }); return ex ? h('div', {}, srv.el, exercises(S, ex).el) : srv.el; };
const propsObj = (text, sol, hints, ok) => ({ text, solution: sol, hints, done: (e, v, st) => e.type === 'pm-props-saved' && ok(e.printer, v, st) });
const hello = (e, v, st, S, txt) => { if (e.type === 'app-open' && e.id === 'pm' && viaOk(e.via, v.route) && !st.hi) { st.hi = true; S.coach(txt); return true; } return false; };
const PROPS_H = 'Dans la console : touche « Imprimantes » (à gauche), puis touche la file deux fois : son menu › Propriétés…';

// ========== 2. Les droits d'une file ==========
const droits = mission({
  id: 'imprimantes-z4-droits', island: 'imprimantes', zone: 4, n: 2, minutes: 12,
  title: 'Qui a le droit d’imprimer ?',
  words: ['droitsimp', 'gg'],
  variant: () => { const v = plVariant(); v.queue = `IMP-${v.code}-1`; return v; },
  ticket: (v) => ({ from: `Responsable ${v.svcName}`, service: v.svcName, host: 'SRV-PRINT01', category: 'Imprimantes › Droits', subject: 'Notre imprimante, pour nous seulement', message: `Tout le monde imprime sur ${v.queue} (des documents confidentiels sortent au milieu de nos papiers). Seul le service ${v.svcName} (groupe GG_${v.code}) doit pouvoir imprimer dessus.`, short: 'Sécurité de la file : retirer « Tout le monde », ajouter GG_ du service avec « Imprimer ».', solved: 'Seul le service imprime sur sa file.' }),
  intro: () => '🧭 Une file partagée a un onglet SÉCURITÉ, comme un dossier. Trois droits : IMPRIMER ; GÉRER LES DOCUMENTS (suspendre, annuler ceux des autres) ; GÉRER CETTE IMPRIMANTE (la régler). On donne les droits à des GROUPES, jamais à une personne.',
  schema: () => flow([['🚫', 'Tout le monde', 'à retirer'], ['👥', 'GG_ du service', 'Imprimer'], ['🛠️', 'Administrateurs', 'tout']], 1),
  kid: () => 'Une imprimante partagée a une liste de droits, comme un dossier. Pour la réserver à un service, on retire « Tout le monde » et on ajoute le groupe du service. Les autres reçoivent alors un refus en essayant d’imprimer.',
  compare: () => [
    ['🖨️', 'Imprimer', 'Envoyer ses propres documents.'],
    ['📄', 'Gérer les documents', 'Suspendre ou annuler ceux des autres.'],
    ['🛠️', 'Gérer l’imprimante', 'Changer ses réglages, son partage, ses droits.'],
  ],
  paths: () => [PATHS.pm],
  notes: () => ['La file › Propriétés… › Sécurité.', 'Le groupe : GG_ + le code du service.'],
  start: () => 'Aller sur le serveur →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    return pmSim(v, S, [q(v.queue, v.ips[0], DRV[0], { location: v.svcName }), ...others(v)], {}, [{ id: 'sort', kind: 'sort', title: '🔐 Quel droit ?', cats: [{ id: 'p', label: '🖨️ Imprimer' }, { id: 'd', label: '📄 Gérer les documents' }, { id: 'm', label: '🛠️ Gérer l’imprimante' }], items: [
      { t: 'Envoyer un courrier à l’imprimante', cat: 'p', why: 'C’est imprimer.' }, { t: 'Annuler le document bloqué d’un collègue', cat: 'd', why: 'Gérer les documents des autres.' },
      { t: 'Changer le pilote de la file', cat: 'm', why: 'Régler l’imprimante.' }, { t: 'Suspendre les gros travaux d’un collègue', cat: 'd', why: 'Gérer les documents.' },
      { t: 'Partager la file sous un autre nom', cat: 'm', why: 'Régler l’imprimante.' }] }]);
  },
  react(e, v, st, S) {
    if (pmCoach(e, v, st, S)) return;
    if (hello(e, v, st, S, `Voici la console. ${PROPS_H}`)) return;
    if (e.type === 'pm-props-tab' && e.tab === 'Sécurité') S.coach(`Touche « Tout le monde » › Supprimer. Puis tape GG_${v.code} › Ajouter… et coche « Imprimer ». Enfin OK.`);
    if (e.type === 'pm-props-saved') {
      const P = e.printer.perms || [];
      if (P.some((x) => x.who === 'Tout le monde')) S.coach('« Tout le monde » est encore là : tout le monde peut imprimer.');
      else if (!P.some((x) => x.who.toLowerCase() === `gg_${v.code}`.toLowerCase() && x.print)) S.coach(`Il manque le groupe GG_${v.code} avec « Imprimer ».`);
      else S.coach('Seul le service (et les administrateurs) peuvent imprimer ✓');
    }
  },
  objectives: [exObj('sort', 'Range les actions : quel droit ?', 'Imprimer / Gérer les documents / Gérer l’imprimante.'), openPm(),
    propsObj('Sécurité : retire « Tout le monde », ajoute le groupe du service avec « Imprimer ».', (v) => `${v.queue} › Propriétés… › Sécurité › Tout le monde › Supprimer › GG_${v.code} › Ajouter… › Imprimer ✓ › OK.`, [PROPS_H, (v) => `Onglet Sécurité. Le groupe : GG_${v.code}.`],
      (p, v) => p.name === v.queue && !(p.perms || []).some((x) => x.who === 'Tout le monde') && (p.perms || []).some((x) => x.who.toLowerCase() === `gg_${v.code}`.toLowerCase() && x.print))],
  lesson: () => ['Sécurité d’une file : Imprimer, Gérer les documents, Gérer l’imprimante.', 'Des droits à des groupes, jamais à « Tout le monde » pour une file sensible.'],
  flemme: () => 'Sécurité › − Tout le monde › + GG_.',
});

// ========== 3. Deux files, une imprimante ==========
const priorite = mission({
  id: 'imprimantes-z4-priorite', island: 'imprimantes', zone: 4, n: 3, minutes: 11,
  title: 'La file de la direction passe devant',
  words: ['priofile'],
  variant: () => { const v = plVariant(); v.queue = `IMP-${v.code}-1`; v.dir = `IMP-${v.code}-1-DIR`; return v; },
  ticket: (v) => ({ from: 'La direction', service: 'Direction', host: 'SRV-PRINT01', category: 'Imprimantes › Réglages', subject: 'Nos documents attendent', message: `On partage la même imprimante que le service ${v.svcName}. Nos documents urgents attendent derrière leurs gros fichiers ! On a notre propre file : ${v.dir}.`, short: 'Mettre la file de la direction en priorité 99.', solved: 'Les documents de la direction passent devant.' }),
  intro: () => '🧭 Deux FILES peuvent viser la MÊME imprimante (le même port). Chaque file a une PRIORITÉ de 1 à 99 : quand les deux ont des documents en attente, ceux de la file 99 sortent d’abord.',
  schema: () => flow([['🐢', 'File normale', 'priorité 1'], ['🚀', 'File direction', 'priorité 99'], ['🖨️', 'Une imprimante', 'même port']], 2),
  kid: () => 'On peut créer deux files sur le serveur pour une seule imprimante, avec des priorités différentes. Les documents de la file la plus prioritaire passent devant ceux qui attendent. Un document déjà en cours d’impression, lui, n’est pas interrompu.',
  compare: () => [
    ['🧾', 'Deux files', 'Deux noms, le même port, donc la même imprimante. On réserve l’une des deux à la direction avec les droits.'],
    ['🔢', 'Priorité 99', 'La plus haute. 1 est la plus basse, et la valeur par défaut.'],
  ],
  paths: () => [PATHS.pm],
  notes: () => ['Propriétés de la file › Avancé › Priorité (1 = la plus basse, 99 = la plus haute).'],
  start: () => 'Aller sur le serveur →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    return pmSim(v, S, [q(v.queue, v.ips[0], DRV[0], { location: v.svcName }), q(v.dir, v.ips[0], DRV[0], { location: 'Direction' }), ...others(v, 1)], {}, [{ id: 'ask', kind: 'ask', title: '🛒 Deux files', questions: [{ q: 'Les deux files impriment sur quel port (adresse) ?', a: [v.ips[0]], ph: 'x.x.x.x', why: 'Colonne ou propriétés › Ports : le même.' }] }]);
  },
  react(e, v, st, S) {
    if (pmCoach(e, v, st, S)) return;
    if (hello(e, v, st, S, `Regarde les deux files ${v.queue} et ${v.dir} : même imprimante. ${PROPS_H}`)) return;
    if (e.type === 'pm-props-tab' && e.tab === 'Avancé') S.coach('La priorité : 99 pour la direction.');
    if (e.type === 'pm-props-saved') S.coach(e.printer.name === v.dir && e.printer.priority === 99 ? 'Priorité 99 ✓ La direction passe devant.' : e.printer.name !== v.dir ? 'Ce n’est pas la file de la direction.' : 'Mets 99, la plus haute.');
  },
  objectives: [openPm(), exObj('ask', 'Vérifie : les deux files visent la même imprimante.', (v) => v.ips[0]),
    propsObj('Mets la file de la direction en priorité 99.', (v) => `${v.dir} › Propriétés… › Avancé › Priorité : 99 › OK.`, [PROPS_H, 'Onglet Avancé, la case Priorité.'], (p, v) => p.name === v.dir && p.priority === 99)],
  lesson: () => ['Deux files, une imprimante : même port.', 'Priorité 99 = passe devant.'],
  flemme: () => 'Avancé › Priorité 99.',
});

// ========== 4. Les horaires ==========
const horaires = mission({
  id: 'imprimantes-z4-horaires', island: 'imprimantes', zone: 4, n: 4, minutes: 10,
  title: 'Les gros travaux, la nuit',
  words: ['fileattente'],
  variant: () => { const v = plVariant(); v.queue = 'IMP-GROS-TRAVAUX'; v.from = pick(['19:00', '20:00', '21:00']); v.to = pick(['06:00', '07:00']); return v; },
  ticket: (v) => ({ from: 'Logistique', service: 'Logistique', host: 'SRV-PRINT01', category: 'Imprimantes › Réglages', subject: 'Les catalogues bloquent tout', message: `Nos catalogues de 400 pages bloquent le copieur toute la journée. On a une file à part, ${v.queue} : qu’elle n’imprime que la nuit, de ${v.from} à ${v.to}.`, short: 'Avancé : « Disponible de … à … ».', solved: 'Les catalogues sortent la nuit.' }),
  intro: () => '🧭 Une file peut n’être DISPONIBLE qu’à certaines heures. En dehors, les documents ATTENDENT dans la file, puis sortent tout seuls à l’heure dite. Parfait pour les très gros travaux.',
  schema: (v) => flow([['📚', 'Catalogue', 'envoyé à 10 h'], ['⏳', 'File', 'attend'], ['🌙', `${v.from}`, 'il sort']], 2),
  kid: () => 'On peut limiter une file d’impression à certaines heures. Les gros documents envoyés dans la journée attendent sur le serveur, puis sortent la nuit. L’imprimante reste ainsi libre pour tout le monde aux heures de bureau.',
  compare: () => [
    ['🕘', 'Disponible de … à …', 'Onglet « Avancé » de la file. Hors de ces heures, les documents attendent sans erreur.'],
  ],
  paths: () => [PATHS.pm],
  notes: () => ['Propriétés › Avancé › « Disponible de » … « À » …'],
  start: () => 'Aller sur le serveur →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return pmSim(v, S, [q(v.queue, v.ips[1], DRV[3], { location: 'Logistique' }), ...others(v)]); },
  react(e, v, st, S) {
    if (pmCoach(e, v, st, S)) return;
    if (hello(e, v, st, S, `${PROPS_H} (la file ${v.queue})`)) return;
    if (e.type === 'pm-props-tab' && e.tab === 'Avancé') S.coach(`Choisis « Disponible de », puis ${v.from} et ${v.to}.`);
    if (e.type === 'pm-props-saved') S.coach(!e.printer.hours?.always && e.printer.hours.from === v.from && e.printer.hours.to === v.to ? 'Horaires réglés ✓' : `Il faut : disponible de ${v.from} à ${v.to}.`);
  },
  objectives: [openPm(), propsObj('Rends la file disponible seulement la nuit.', (v) => `${v.queue} › Propriétés… › Avancé › Disponible de ${v.from} à ${v.to} › OK.`, [PROPS_H, 'Onglet Avancé : « Disponible de ».'], (p, v) => p.name === v.queue && !p.hours.always && p.hours.from === v.from && p.hours.to === v.to)],
  quizzes: [{ after: 1, q: () => 'Quelqu’un envoie un catalogue à 10 h. Que se passe-t-il ?', options: () => [{ t: 'Il attend dans la file et sort à l’heure dite', ok: true, f: 'Oui : rien n’est perdu.' }, { t: 'Il est refusé', f: 'Non : il attend.' }] }],
  lesson: () => ['Avancé › Disponible de … à … : la file n’imprime qu’à ces heures.', 'Les documents attendent, rien n’est perdu.'],
  flemme: () => 'Avancé › Disponible de.',
});

// ========== 5. Le pool ==========
const pool = mission({
  id: 'imprimantes-z4-pool', island: 'imprimantes', zone: 4, n: 5, minutes: 11,
  title: 'Deux imprimantes, une seule file',
  words: ['pool'],
  variant: () => { const v = plVariant(); v.queue = `IMP-${v.code}-1`; v.a = v.ips[0]; v.b = v.ips[1]; return v; },
  ticket: (v) => ({ from: `Responsable ${v.svcName}`, service: v.svcName, host: 'SRV-PRINT01', category: 'Imprimantes › Réglages', subject: 'Deuxième imprimante identique', message: `On a reçu une 2ᵉ Kyocera ECOSYS P3145dn, identique, posée à côté de la 1ʳᵉ (${v.a}). Sa place : ${v.b}. Les gens ne veulent pas choisir : ${v.queue} doit envoyer à celle qui est libre.`, short: 'Ports : activer le pool, cocher les deux ports.', solved: 'La file envoie à l’imprimante libre.' }),
  intro: () => '🧭 Un POOL d’imprimantes : plusieurs imprimantes IDENTIQUES (même pilote) derrière UNE file. Le serveur envoie chaque document à celle qui est libre. Les deux doivent être côte à côte : les gens vont chercher leur feuille dans l’une ou l’autre.',
  schema: (v) => flow([['📄', v.queue, 'une file'], ['🖨️', v.a, 'libre ?'], ['🖨️', v.b, 'libre ?']], 0),
  kid: () => 'Un pool regroupe plusieurs imprimantes identiques derrière une seule file. Le serveur envoie chaque document à la première qui est libre. Si l’une tombe en panne, les autres continuent. Elles doivent accepter le même pilote et être côte à côte.',
  compare: () => [
    ['🖨️', 'Pool d’imprimantes', 'Onglet Ports : on coche « Activer le pool d’imprimante », puis un port par imprimante.'],
  ],
  paths: () => [PATHS.pm],
  notes: () => ['Propriétés › Ports › ☑ Activer le pool d’imprimantes › cocher les deux ports.', 'Seulement des imprimantes identiques (même pilote) !'],
  start: () => 'Aller sur le serveur →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return pmSim(v, S, [q(v.queue, v.a, DRV[0], { location: v.svcName }), ...others(v)], { ports: [v.b] }); },
  react(e, v, st, S) {
    if (pmCoach(e, v, st, S)) return;
    if (hello(e, v, st, S, `${PROPS_H} (la file ${v.queue})`)) return;
    if (e.type === 'pm-props-tab' && e.tab === 'Ports') S.coach(`Coche « Activer le pool d’imprimantes » (en bas), puis coche aussi le port ${v.b}.`);
    if (e.type === 'pm-props-saved') S.coach(e.printer.pool && e.printer.ports.includes(v.a) && e.printer.ports.includes(v.b) ? 'Pool activé ✓ La file envoie à celle qui est libre.' : `Il faut le pool ET les deux ports (${v.a} et ${v.b}).`);
  },
  objectives: [openPm(), propsObj('Active le pool avec les deux imprimantes.', (v) => `${v.queue} › Propriétés… › Ports › ☑ Activer le pool › ☑ ${v.a} › ☑ ${v.b} › OK.`, [PROPS_H, 'Onglet Ports : la case du pool est en bas.'], (p, v) => p.name === v.queue && p.pool && p.ports.includes(v.a) && p.ports.includes(v.b))],
  quizzes: [{ after: 1, q: () => 'Peut-on mettre une HP et une Kyocera dans le même pool ?', options: () => [{ t: 'Non : un pool = des imprimantes identiques (un seul pilote)', ok: true, f: 'Oui : la file n’a qu’un pilote.' }, { t: 'Oui, si elles sont côte à côte', f: 'Non : une file = un pilote. La HP sortirait des symboles.' }] }],
  lesson: () => ['Pool : une file, plusieurs imprimantes identiques.', 'Ports › Activer le pool › cocher les ports.'],
  flemme: () => 'Ports › pool › 2 ports.',
});

// ========== 6. 👑 Migration vers SRV-PRINT02 ==========
const boss = mission({
  id: 'imprimantes-z4-boss', island: 'imprimantes', zone: 4, n: 6, minutes: 14, boss: true,
  title: 'Déménagement vers SRV-PRINT02',
  words: ['migration', 'serveurimp'],
  variant: () => plVariant(),
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: 'SRV-PRINT01', category: 'Projet › Migration', subject: 'Le vieux serveur part à la retraite', message: 'SRV-PRINT01 est trop vieux. Le nouveau SRV-PRINT02 est prêt (vide). Recopie toutes les files : mêmes noms, mêmes pilotes, mêmes droits. Pas à la main : avec la migration d’imprimantes.', short: 'Exporter depuis SRV-PRINT01, importer sur SRV-PRINT02, vérifier, page de test.', solved: 'SRV-PRINT02 a toutes les files, à l’identique.' }),
  intro: () => '🧭 La MIGRATION D’IMPRIMANTES (Gestion de l’impression › clic sur le haut de l’arbre) EXPORTE les files, les pilotes, les ports et les droits dans un fichier, puis les IMPORTE sur le nouveau serveur. Tout est identique, sans rien retaper.',
  schema: (v, st) => flow([['🗄️', 'SRV-PRINT01', st.exp ? 'exporté ✓' : 'les files'], ['💾', 'Fichier', '.printerExport'], ['🗄️', 'SRV-PRINT02', st.imp ? 'importé ✓' : 'vide']], st.imp ? 2 : st.exp ? 1 : 0),
  kid: () => 'Pour remplacer un serveur d’impression, on ne recrée pas tout à la main. Windows sait exporter les files, les ports et les pilotes dans un fichier, puis les importer sur le nouveau serveur. On finit par une page de test et la mise à jour des PC.',
  compare: () => [
    ['📦', 'Migrer les imprimantes', 'printmanagement.msc › clic droit › Exporter / Importer. Le chemin change : \\\\SRV-PRINT02\\…'],
  ],
  paths: () => [PATHS.pm],
  notes: () => ['Gestion de l’impression › touche deux fois « Gestion de l’impression » (en haut de l’arbre) › Migrer des imprimantes…'],
  start: () => 'Aller sur les serveurs →',
  where: () => 'SRV-PRINT01 et SRV-PRINT02',
  state: () => ({}),
  sim(v, S) {
    const mig = { file: null };
    const list = [q(`IMP-${v.code}-1`, v.ips[0], DRV[0], { location: v.svcName, perms: [{ who: `GG_${v.code}`, print: true, docs: false, manage: false }, { who: 'Administrateurs', print: true, docs: true, manage: true }] }), ...others(v, 3)];
    const m1 = srvModel(v, list, { migrate: mig }), m2 = srvModel(v, [], { server: 'SRV-PRINT02', migrate: mig, drivers: ['Microsoft Print To PDF'] });
    S.st.m2 = m2; S.st.n = list.length;
    const s1 = printServer({ S, model: m1 }), s2 = printServer({ S, model: m2 });
    return machines(S, [{ id: 'srv1', label: '🗄️ SRV-PRINT01 (ancien)', el: s1.el }, { id: 'srv2', label: '🗄️ SRV-PRINT02 (nouveau)', el: s2.el }], 'srv1').el;
  },
  react(e, v, st, S) {
    if (pmCoach(e, v, st, S)) return;
    if (hello(e, v, st, S, 'Touche « Gestion de l’impression » tout en haut de l’arbre, puis encore : « Migrer des imprimantes… ».')) return;
    if (e.type === 'pm-export') { st.exp = e.server === 'SRV-PRINT01'; S.coach(st.exp ? 'Export ✓ Passe sur l’onglet « SRV-PRINT02 », ouvre sa console, et importe le fichier.' : 'Tu as exporté le nouveau serveur (vide) : c’est l’ANCIEN qu’on exporte.'); }
    if (e.type === 'pm-import') { st.imp = e.server === 'SRV-PRINT02' && e.count > 0; S.coach(st.imp ? `${e.count} file(s) importée(s) ✓ Vérifie dans « Imprimantes », puis une page de test sur une file.` : 'Rien d’importé.'); }
    if (e.type === 'machine' && e.m === 'srv2' && !st.exp) S.coach('D’abord l’export, sur l’ANCIEN serveur (SRV-PRINT01).');
  },
  objectives: [openPm(),
    { text: 'Sur SRV-PRINT01 : exporte les files dans un fichier.', solution: 'Arbre › Gestion de l’impression (deux fois) › Migrer des imprimantes… › Exporter › Suivant.', hints: ['Tout en haut de l’arbre : « Gestion de l’impression ». Touche-le deux fois.', '« Migrer des imprimantes… », choix « Exporter ».'], done: (e) => e.type === 'pm-export' && e.server === 'SRV-PRINT01' },
    { text: 'Sur SRV-PRINT02 : importe le fichier.', solution: 'Onglet SRV-PRINT02 › Gestion de l’impression › Migrer des imprimantes… › Importer › Suivant.', hints: ['L’onglet « SRV-PRINT02 » en haut, puis sa console.', 'Même menu, choix « Importer ».'], done: (e, v, st) => e.type === 'pm-import' && e.server === 'SRV-PRINT02' && e.count >= st.n },
    { text: 'Sur SRV-PRINT02 : une page de test sur une file importée.', solution: 'Imprimantes › une file (deux fois) › Imprimer une page de test.', hints: ['Dans la console de SRV-PRINT02, « Imprimantes ».', 'Le menu de la file › « Imprimer une page de test ».'], done: (e, v, st) => e.type === 'pm-test' && st.m2.printers.includes(e.printer) }],
  quizzes: [{ after: 3, q: () => 'Pourquoi garder exactement les mêmes noms de partage ?', options: () => [{ t: 'Pour que la GPO et les PC n’aient presque rien à changer (juste le nom du serveur)', ok: true, f: 'Oui : \\\\SRV-PRINT02\\IMP-… au lieu de \\\\SRV-PRINT01\\IMP-…' }, { t: 'C’est obligatoire pour Windows', f: 'Non, mais ça évite de tout reconfigurer.' }] }],
  lesson: () => ['Migrer des imprimantes : exporter (ancien) puis importer (nouveau).', 'Files, pilotes, ports et droits suivent.'],
  flemme: () => 'Migrer › Exporter, puis Importer.',
});

export const IMPR_Z4 = [droits, priorite, horaires, pool, boss];
