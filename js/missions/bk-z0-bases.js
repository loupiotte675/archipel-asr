// Île Sauvegarde · Zone 0 · Les bases : pourquoi sauvegarder (et pourquoi OneDrive ne suffit pas), la règle 3-2-1,
// complète / incrémentale / différentielle, RPO et RTO, lire le tableau de bord, et le boss « l'audit ».
import { pick, flow, exObj, bmission, bkSim, bkModel, openNj, bkPage, evt, state, tk, paths, somePeople, devOf, DAYS } from './bk-common.js';

const CAT = 'Les bases';
const v6 = () => { const people = somePeople(6); return { people, who: people[0], who2: people[1] }; };

// ========== 1. Pourquoi ==========
const pourquoi = bmission({
  id: 'bk-z0-pourquoi', zone: 0, n: 1, minutes: 9,
  title: 'OneDrive, ce n’est pas une sauvegarde ?',
  words: ['sauvegarde', 'synchro'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Pourquoi payer une sauvegarde ?', `${v.who.full} (direction) demande : « On a déjà OneDrive et deux disques en miroir dans le serveur. Pourquoi payer en plus une sauvegarde ? » Prépare tes arguments, puis ouvre le tableau de bord Sauvegarde de NinjaOne pour lui montrer.`, 'Comprendre ce qu’est une vraie sauvegarde.', 'La direction a compris.'),
  intro: () => '🧭 Une sauvegarde, c’est une copie des données rangée AILLEURS, avec plusieurs dates, qu’on peut remettre en place. OneDrive synchronise : si on supprime ou si un virus chiffre un fichier, la suppression ou le chiffrement est recopié partout. Deux disques en miroir (RAID) protègent d’une panne de disque, pas d’une erreur humaine ni d’un vol. Seule une sauvegarde permet de revenir à « hier midi ».',
  schema: () => flow([['🗑️', 'Erreur', 'fichier effacé'], ['🔁', 'OneDrive', 'recopie l’erreur'], ['💾', 'Sauvegarde', 'garde hier']], -1),
  kid: () => 'OneDrive synchronise : un fichier supprimé ou chiffré sur le PC l’est aussi en ligne. Une sauvegarde garde des copies datées, à part, et permet de revenir en arrière. Le RAID, plusieurs disques qui travaillent ensemble, protège seulement contre la panne d’un disque.',
  compare: () => [
    ['🔄', 'Synchronisation', 'Le même contenu partout, erreurs comprises.'],
    ['💾', 'Sauvegarde', 'Des copies datées, gardées à part.'],
    ['💽', 'RAID', 'Le serveur continue si un disque lâche. Ne protège ni d’un effacement ni d’un vol.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Tableau de bord']),
  sim(v, S) { return bkSim(S, { model: bkModel(v), exs: [{ id: 'q', kind: 'choose', title: '💬 Les arguments', questions: [
    { q: 'Un virus chiffre les fichiers de OneDrive. Que fait la synchronisation ?', options: [{ t: 'Elle recopie les fichiers chiffrés partout.', ok: true }, { t: 'Elle garde les bons fichiers à l’abri.', f: 'Elle recopie tout, tout de suite, même le mal.' }] },
    { q: 'Deux disques en miroir (RAID 1) protègent de…', options: [{ t: 'La panne d’un disque, seulement.', ok: true }, { t: 'Une suppression par erreur.', f: 'L’effacement est fait sur les deux disques à la fois.' }, { t: 'Un vol ou un incendie.', f: 'Les deux disques sont dans le même serveur, au même endroit.' }] }] }] }); },
  objectives: [exObj('q', 'Prépare tes arguments.', 'Synchro recopie le mal · RAID = panne de disque'), openNj(), bkPage('overview', 'Tableau de bord')],
  lesson: () => ['Sauvegarde = copie ailleurs, datée.', 'OneDrive recopie les erreurs.', 'RAID ≠ sauvegarde.'],
  flemme: () => 'Synchroniser n’est pas sauvegarder.',
});

// ========== 2. 3-2-1 ==========
const regle = bmission({
  id: 'bk-z0-regle', zone: 0, n: 2, minutes: 10,
  title: 'La règle 3-2-1',
  words: ['regle321', 'nas'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Nos serveurs respectent-ils 3-2-1 ?', 'L’assurance demande si nos serveurs respectent la règle 3-2-1. Regarde dans NinjaOne où partent leurs sauvegardes (le plan « Serveurs - Image »), puis réponds.', 'Lire la destination du plan.', 'La réponse est donnée à l’assurance.'),
  intro: () => '🧭 La règle 3-2-1 : 3 copies (l’original + 2 sauvegardes), sur 2 supports différents (le disque du serveur, un NAS), dont 1 hors du bureau (le cloud). Avec une destination « Hybride : local + cloud », on a l’original, la copie sur le NAS (rapide à restaurer) et la copie dans le cloud (si le bureau brûle ou est cambriolé).',
  schema: () => flow([['3️⃣', '3 copies', 'original + 2'], ['2️⃣', '2 supports', 'disque, NAS'], ['1️⃣', '1 ailleurs', 'le cloud']], -1),
  kid: () => 'La règle 3-2-1 : 3 copies des données, sur 2 supports différents, dont 1 en dehors du bureau. Si une copie est au même endroit que l’original, un incendie ou un vol emporte les deux. L’original compte comme une des trois copies.',
  compare: () => [
    ['🖥️', 'L’original', 'Sur le PC ou le serveur.'],
    ['📦', 'Le NAS', 'Un boîtier de stockage sur le réseau du bureau. Restauration rapide.'],
    ['☁️', 'Le cloud', 'Hors du bureau : reste disponible après un incendie.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Serveurs - Image']),
  sim(v, S) { return bkSim(S, { model: bkModel(v), exs: [{ id: 'q', kind: 'choose', title: '🏦 Réponse à l’assurance', questions: [
    { q: 'Où partent les sauvegardes des serveurs ?', options: [{ t: 'Sur le NAS du bureau ET dans le cloud.', ok: true }, { t: 'Seulement dans le cloud.', f: 'Ouvre le plan « Serveurs - Image » et lis « Destination ».' }, { t: 'Seulement sur le NAS.', f: 'Lis bien la destination : Hybride.' }] },
    { q: 'Alors, 3-2-1 respecté pour les serveurs ?', options: [{ t: 'Oui : original + NAS + cloud (hors du bureau).', ok: true }, { t: 'Non : il manque une copie hors du bureau.', f: 'Le cloud EST hors du bureau.' }] }] }] }); },
  objectives: [openNj(), evt('Ouvre le plan des serveurs.', 'Sauvegarde › Plans › « Serveurs - Image ».', 'bk-plan-open', (e) => e.name === 'Serveurs - Image'), exObj('q', 'Réponds à l’assurance.', 'NAS + cloud · oui')],
  lesson: () => ['3 copies, 2 supports, 1 ailleurs.', 'Hybride = NAS + cloud.', 'Le cloud protège de l’incendie.'],
  flemme: () => '3 copies, 2 supports, 1 ailleurs.',
});

// ========== 3. Les types ==========
const types = bmission({
  id: 'bk-z0-types', zone: 0, n: 3, minutes: 10,
  title: 'Complète, incrémentale, différentielle',
  words: ['complete', 'incrementale', 'differentielle'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Pourquoi la sauvegarde de nuit est si rapide ?', 'Le serveur de fichiers a 1 To de données, mais sa sauvegarde de cette nuit n’a duré que 9 minutes. Regarde la taille de la dernière sauvegarde de SRV-FIC01, puis explique pourquoi (et ce qu’il faut pour restaurer).', 'Comprendre les types de sauvegarde.', 'Le collègue a compris.'),
  intro: () => '🧭 Complète : on copie tout (long, lourd, simple à restaurer). Incrémentale : seulement ce qui a changé depuis la DERNIÈRE sauvegarde (très rapide ; pour restaurer il faut la complète + toutes les incrémentales suivantes, dans l’ordre). Différentielle : ce qui a changé depuis la dernière COMPLÈTE (grossit chaque jour ; restaurer = complète + la dernière différentielle). Les outils modernes font une complète au début, puis des incrémentales « intelligentes ».',
  schema: () => flow([['📦', 'Complète', 'dimanche : tout'], ['➕', 'Incrémentale', 'lundi : les changements'], ['➕', 'Incrémentale', 'mardi : les changements']], -1),
  kid: () => 'Une complète copie tout. Une incrémentale copie ce qui a changé depuis la dernière sauvegarde. Une différentielle copie ce qui a changé depuis la dernière complète. L’incrémentale est rapide et légère, mais pour restaurer, il faut toute la suite : s’il manque un maillon, la suite est inutilisable.',
  compare: () => [
    ['📦', 'Complète', 'Longue et lourde, simple à restaurer.'],
    ['📄', 'Incrémentale', 'Restaurer = la complète + toutes les incrémentales.'],
    ['📚', 'Différentielle', 'Restaurer = la complète + la dernière différentielle.'],
  ],
  paths: () => paths('nj', ['Appareils', 'SRV-FIC01', 'onglet Sauvegarde']),
  sim(v, S) {
    const m = bkModel(v, { setup: (mm) => { const d = devOf(mm, 'SRV-FIC01'); d.backup.jobs.forEach((j, i) => { j.size = i === 4 ? '412 Go' : `${[3.1, 2.8, 4.6, 1.9][i]} Go`; j.type = i === 4 ? 'Image (complète)' : 'Image (incrémentale)'; }); } });
    return bkSim(S, { model: m, exs: [{ id: 'q', kind: 'ask', title: '📏 La taille', questions: [{ q: 'Taille de la dernière sauvegarde de SRV-FIC01 (ex. 3,1 Go) :', a: ['3,1 Go', '3,1', '3.1 Go', '3.1', '3,1go'], ph: 'x,x Go', why: '3,1 Go : seulement les changements' }] },
      { id: 'q2', kind: 'order', title: '🧩 Restaurer jeudi (complète dimanche, incrémentales ensuite)', items: ['La complète de dimanche', 'L’incrémentale de lundi', 'L’incrémentale de mardi', 'L’incrémentale de mercredi'] }] });
  },
  objectives: [openNj(), evt('Ouvre la fiche de SRV-FIC01, onglet Sauvegarde.', 'Appareils › SRV-FIC01 › Sauvegarde.', 'nj-tab', (e) => e.id === 's2' && e.tab === 'backup'), exObj('q', 'Note la taille de la dernière sauvegarde.', '3,1 Go'), exObj('q2', 'Range ce qu’il faut pour restaurer.', 'Complète › lundi › mardi › mercredi')],
  lesson: () => ['Complète = tout.', 'Incrémentale = depuis la dernière.', 'Différentielle = depuis la complète.'],
  flemme: () => 'Tout, depuis la dernière, ou depuis la complète.',
});

// ========== 4. RPO / RTO ==========
const rpo = bmission({
  id: 'bk-z0-rpo', zone: 0, n: 4, minutes: 10,
  title: 'Combien on peut perdre ?',
  words: ['rpo', 'rto'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Combien de travail on perdrait ?', `${v.who.full} demande : « Si mon PC meurt cet après-midi à 17 h, combien d’heures de travail je perds ? » Regarde l’heure de sauvegarde des postes dans NinjaOne, puis réponds.`, 'Lire la planification, calculer le RPO.', 'La personne sait ce qu’elle risque.'),
  intro: () => '🧭 Deux chiffres guident une sauvegarde. RPO = combien de travail on accepte de PERDRE (en temps) : sauvegarde à 12 h 30, panne à 17 h → 4 h 30 de travail perdu. RTO = en combien de TEMPS tout doit remarcher. Plus le RPO est petit, plus il faut sauvegarder souvent ; plus le RTO est petit, plus il faut une copie proche et rapide (NAS) et un plan prêt.',
  schema: () => flow([['💾', 'Dernière copie', '12:30'], ['💥', 'Panne', '17:00'], ['⏪', 'RPO', '4 h 30 perdues'], ['⏱️', 'RTO', 'temps pour repartir']], -1),
  kid: () => 'Deux durées guident le choix d’une sauvegarde. Le RPO est la quantité de travail qu’on accepte de perdre. Le RTO est le temps accepté pour tout remettre en marche. Une sauvegarde chaque nuit donne un RPO de 24 heures : une panne à 18 h fait perdre la journée.',
  compare: () => [
    ['⏪', 'RPO', 'Le travail perdu, mesuré en temps.'],
    ['⏳', 'RTO', 'La durée de l’arrêt.'],
    ['🔁', 'Fréquence', 'Sauvegarder plus souvent réduit le RPO.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Postes - Documents']),
  sim(v, S) { return bkSim(S, { model: bkModel(v), exs: [{ id: 'q', kind: 'ask', title: '⏰ Le calcul', questions: [{ q: 'Heure de la sauvegarde des postes (hh:mm) :', a: ['12:30', '12h30'], ph: 'hh:mm', why: '12:30' }, { q: 'Panne à 17:00 : heures de travail perdues au maximum (ex. 4h30) :', a: ['4h30', '4 h 30', '4:30', '4,5', '4.5', '4h30min'], ph: 'xhxx', why: '17:00 − 12:30 = 4 h 30' }] },
    { id: 'q2', kind: 'choose', title: '🎯 Les deux chiffres', questions: [{ q: '« La compta doit pouvoir retravailler 2 h après une panne. » C’est…', options: [{ t: 'Le RTO (temps pour repartir).', ok: true }, { t: 'Le RPO (travail perdu).', f: 'RPO = combien on perd ; ici on parle du temps pour repartir.' }] }] }] }); },
  objectives: [openNj(), evt('Ouvre le plan des postes.', 'Sauvegarde › Plans › « Postes - Documents ».', 'bk-plan-open', (e) => e.name === 'Postes - Documents'), exObj('q', 'Fais le calcul.', '12:30 · 4h30'), exObj('q2', 'RPO ou RTO ?', 'RTO')],
  lesson: () => ['RPO = travail perdu.', 'RTO = temps pour repartir.', 'Plus souvent = moins de perte.'],
  flemme: () => 'RPO = ce qu’on perd. RTO = le temps d’arrêt.',
});

// ========== 5. Le tableau de bord ==========
const tableau = bmission({
  id: 'bk-z0-tableau', zone: 0, n: 5, minutes: 10,
  title: 'Le tableau de bord du matin',
  words: ['planbk', 'pointrestau'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Le point sauvegarde du matin', 'Chaque matin, on regarde le tableau de bord des sauvegardes. Combien d’appareils sont en échec ? Lequel n’a jamais été sauvegardé ?', 'Lire le tableau de bord.', 'Le point du matin est fait.'),
  intro: () => '🧭 Le tableau de bord Sauvegarde montre, pour chaque appareil, le statut de la dernière sauvegarde : ✔ Réussie, ⚠ Avertissement (des fichiers ont été ignorés), ✖ Échec (rien n’a été copié), — Jamais sauvegardé (aucun plan, ou jamais lancée). On traite d’abord les échecs et les « jamais » : ce sont des appareils sans filet.',
  schema: () => flow([['✔', 'Réussie', ''], ['⚠', 'Avertissement', 'à lire'], ['✖', 'Échec', 'à traiter'], ['—', 'Jamais', 'sans filet !']], -1),
  kid: () => 'Chaque matin, on ouvre le tableau de bord des sauvegardes. On regarde d’abord les échecs, puis les appareils jamais sauvegardés. Un appareil « jamais » n’envoie aucune alerte, puisqu’il n’a pas de plan. C’est le plus dangereux, car personne ne le remarque.',
  compare: () => [
    ['✔', 'Réussie', 'Une copie récente existe.'],
    ['✖', 'Échec', 'Aucune nouvelle copie : lire la raison.'],
    ['—', 'Jamais', 'Aucun plan, ou jamais lancé.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Tableau de bord']),
  sim(v, S) {
    const nf = pick([1, 2]);
    v.nf = nf;
    const m = bkModel(v, { setup: (mm) => {
      v.people.slice(1, 1 + nf).forEach((p) => { devOf(mm, p.host).backup.jobs.unshift({ date: `${DAYS[0]} 12:30`, type: 'Fichiers', status: 'fail', size: '—', err: 'Le PC était éteint ou en veille à l’heure prévue.' }); });
      const d = devOf(mm, v.people[5].host); d.backup = { plan: null, jobs: [], points: [] }; mm.backup.plans[0].devices = mm.backup.plans[0].devices.filter((x) => x !== d.id);
    } });
    return bkSim(S, { model: m, exs: [{ id: 'q', kind: 'ask', title: '📋 Le point du matin', questions: [{ q: 'Nombre d’appareils en échec :', a: [String(nf)], ph: 'nombre', why: String(nf) }, { q: 'Nom de l’appareil jamais sauvegardé :', a: [v.people[5].host, v.people[5].host.toLowerCase()], ph: 'PC-…', why: v.people[5].host }] }] });
  },
  objectives: [openNj(), bkPage('overview', 'Tableau de bord'), exObj('q', 'Fais le point.', (v) => `${v.nf} · ${v.people[5].host}`)],
  lesson: () => ['Échecs et « jamais » d’abord.', 'Avertissement = à lire.', 'Chaque matin.'],
  flemme: () => 'Les échecs et les « jamais » d’abord.',
});

// ========== 6. Boss ==========
const boss = bmission({
  id: 'bk-z0-boss', zone: 0, n: 6, minutes: 13, boss: true,
  title: '👑 L’audit',
  words: ['regle321', 'rpo', 'synchro'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Audit sauvegarde avant l’assurance', 'L’assureur passe demain. Fais l’audit : 1) quel appareil n’a aucun plan ? 2) les postes (plan « Postes - Documents ») respectent-ils 3-2-1 ? 3) quel RPO pour les serveurs (sauvegarde chaque nuit) ? Ouvre la fiche Sauvegarde de l’appareil sans plan pour le montrer.', 'Un audit complet.', 'L’audit est prêt.'),
  intro: () => '🧭 Boss ! Un audit, c’est tout vérifier : chaque appareil a un plan, les destinations respectent 3-2-1, la fréquence colle au travail qu’on accepte de perdre. Le tableau de bord et la page Plans contiennent toutes les réponses.',
  schema: () => flow([['📋', 'Tableau de bord', 'qui n’a rien ?'], ['📑', 'Plans', 'où ça va ?'], ['⏪', 'RPO', 'quelle perte ?']], -1),
  kid: () => 'Un audit vérifie que chaque appareil est protégé. On cherche ceux qui n’ont pas de plan, on contrôle la règle 3-2-1, et on calcule ce qu’on perdrait en cas de panne. Un assureur peut demander ces preuves après une attaque.',
  compare: () => [
    ['🔍', 'Audit', 'Comparer ce qui est prévu et ce qui est fait.'],
    ['3️⃣', '3-2-1', '3 copies, 2 supports, 1 hors du bureau.'],
    ['⏪', 'RPO', 'Le temps entre deux sauvegardes.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Tableau de bord', 'Plans', 'La fiche de l’appareil sans plan']),
  sim(v, S) {
    const m = bkModel(v, { setup: (mm) => { const d = devOf(mm, v.people[3].host); d.backup = { plan: null, jobs: [], points: [] }; mm.backup.plans[0].devices = mm.backup.plans[0].devices.filter((x) => x !== d.id); } });
    return bkSim(S, { model: m, exs: [{ id: 'q', kind: 'ask', title: '📋 L’audit', questions: [{ q: 'Appareil sans aucun plan :', a: [v.people[3].host, v.people[3].host.toLowerCase()], ph: 'PC-…', why: v.people[3].host }] },
      { id: 'q2', kind: 'choose', title: '📑 Les plans', questions: [
        { q: 'Les postes (destination « Cloud » seulement) respectent-ils 3-2-1 ?', options: [{ t: 'Non : original + cloud = 2 copies, sur 2 supports, il manque une 3ᵉ copie.', ok: true }, { t: 'Oui, le cloud suffit.', f: 'Compte les copies : l’original et le cloud. Ça fait 2.' }] },
        { q: 'Serveurs sauvegardés chaque nuit à 22 h : RPO ?', options: [{ t: 'Jusqu’à 1 jour de travail perdu.', ok: true }, { t: '1 heure.', f: 'Une seule copie par jour : on peut perdre toute une journée.' }, { t: 'Zéro.', f: 'Ce qui est fait après 22 h n’est copié que la nuit suivante.' }] }] }] });
  },
  objectives: [openNj(), exObj('q', 'Trouve l’appareil sans plan.', (v) => v.people[3].host), exObj('q2', 'Juge les plans.', 'Non · 1 jour'), evt((v) => `Ouvre la fiche Sauvegarde de ${v.people[3].host}.`, 'Tableau de bord › clic sur l’appareil (ou Appareils › … › onglet Sauvegarde).', ['bk-dev', 'nj-tab'], (e, v) => (e.type === 'bk-dev' ? e.name === v.people[3].host : e.tab === 'backup' && e.id === 'p4'))],
  lesson: () => ['Chaque appareil a un plan.', '3-2-1 : compter les copies.', 'Fréquence = RPO.'],
  flemme: () => 'Plan, 3-2-1, RPO.',
});

export const BK_Z0 = [pourquoi, regle, types, rpo, tableau, boss];
