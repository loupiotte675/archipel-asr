// Île Sauvegarde · Zone 7 · Tester et préparer la reprise : le test de restauration, l'image testée dans une VM,
// l'ordre de redémarrage, le temps de restauration (RTO), le serveur mort, et le boss « l'incendie ».
import { pick, flow, exObj, bmission, bkSim, bkModel, openNj, evt, state, tk, paths, somePeople, devOf, DAYS } from './bk-common.js';

const CAT = 'Tester et préparer la reprise';
const v6 = () => ({ people: somePeople(6) });
const SRVF = ['D:\\Partages', 'Commun'];

// ========== 1. Le test de restauration ==========
const test = bmission({
  id: 'bk-z7-test', zone: 7, n: 1, minutes: 11,
  title: 'Une sauvegarde jamais testée…',
  words: ['testrestau'],
  variant: () => ({ ...v6(), f: pick([['Compta', 'Factures 2026.xlsx'], ['RH', 'Planning congés.xlsx'], ['Commercial', 'Tarifs 2027.xlsx']]) }),
  ticket: (v) => tk(v, CAT, 'Test de restauration mensuel', `C’est le test mensuel : restaure « ${v.f[1]} » (SRV-FIC01, D:\\Partages\\Commun\\${v.f[0]}) depuis la copie de la nuit dernière, dans le dossier D:\\TestRestauration — surtout PAS à sa place.`, 'Restaurer dans un dossier de test.', 'On sait que la sauvegarde marche.'),
  intro: () => '🧭 Une sauvegarde jamais testée n’est qu’un espoir : la copie peut être vide, illisible, incomplète. Chaque mois, on restaure un fichier pour de vrai, dans un dossier de TEST (jamais à sa place : on ne touche pas aux fichiers en service), puis on vérifie qu’il s’ouvre. On note la date du test.',
  schema: () => flow([['📅', 'Chaque mois', ''], ['↩', 'Restaurer', 'dans un dossier test'], ['✔', 'Vérifier', 'il s’ouvre']], -1),
  kid: () => 'Une sauvegarde jamais testée peut être inutilisable le jour où on en a besoin. On fait donc régulièrement un test : restaurer un fichier dans un dossier à part, l’ouvrir, noter la date et la durée. « Réussie » dans le tableau dit que la copie est faite, pas qu’elle se restaure bien.',
  compare: () => [
    ['🧪', 'Test de restauration', 'Au moins quelques fois par an.'],
    ['📂', 'Dossier de test', 'Pour ne rien écraser.'],
    ['📝', 'Noter', 'Date, durée, résultat.'],
  ],
  paths: (v) => paths('nj', ['SRV-FIC01', '↩ Restaurer des fichiers', `${DAYS[1]} 22:00`, `D:\\Partages › Commun › ${v.f[0]} › ${v.f[1]}`, 'Un autre dossier : D:\\TestRestauration', 'Restaurer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(), state((v) => `Restaure « ${v.f[1]} » de la nuit dernière dans D:\\TestRestauration.`, `SRV-FIC01 › ↩ Restaurer › ${DAYS[1]} 22:00 › le fichier › Un autre dossier : D:\\TestRestauration.`, (st, v) => (devOf(st.B, 'SRV-FIC01').restored || []).some((r) => r.date === `${DAYS[1]} 22:00` && r.files.includes(`D:\\Partages\\Commun\\${v.f[0]}\\${v.f[1]}`) && r.dest === 'alt' && /^d:\\testrestauration\\?$/i.test(r.alt)), 'Pas à sa place : choisis « Un autre dossier ».')],
  lesson: () => ['Tester chaque mois.', 'Dans un dossier de test.', 'Vérifier et noter.'],
  flemme: () => 'Restaurer à part, ouvrir, noter.',
});

// ========== 2. L'image dans une VM ==========
const vm = bmission({
  id: 'bk-z7-vm', zone: 7, n: 2, minutes: 10,
  title: 'Tester l’image sans rien casser',
  words: ['imagebk', 'testrestau'],
  variant: () => ({ ...v6(), srv: pick(['SRV-DC01', 'SRV-FIC01']) }),
  ticket: (v) => tk(v, CAT, `Tester l’image de ${v.srv}`, `L’assurance veut la preuve que l’image de ${v.srv} se restaure. Restaure la dernière image dans une nouvelle machine virtuelle (Hyper-V), SANS toucher au vrai serveur.`, 'Restaurer l’image dans une VM.', 'L’image est prouvée.'),
  intro: () => '🧭 Restaurer une image « sur le même serveur » l’écraserait : jamais pour un test ! On la restaure dans une NOUVELLE machine virtuelle : on démarre la copie à côté (débranchée du réseau, pour éviter deux serveurs identiques), on vérifie qu’elle démarre, puis on la supprime.',
  schema: () => flow([['💽', 'Image', 'la plus récente'], ['🖥', 'Nouvelle VM', 'Hyper-V'], ['✔', 'Elle démarre', 'preuve']], -1),
  kid: () => 'Pour tester l’image d’un serveur, on la restaure dans une machine virtuelle (VM) : un ordinateur simulé par logiciel. Le vrai serveur n’est pas touché. On coupe le réseau de la VM. Deux serveurs identiques sur le même réseau créeraient des conflits.',
  compare: () => [
    ['🖥️', 'Le vrai serveur', 'Continue de travailler.'],
    ['🧪', 'La VM de test', 'Démarre à partir de l’image, sans réseau.'],
    ['⚠️', 'Même serveur', 'Restaurer dessus effacerait son contenu actuel.'],
  ],
  paths: (v) => paths('nj', [v.srv, 'onglet Sauvegarde', '🖴 Restaurer l’image', 'le point le plus récent', 'Une nouvelle machine virtuelle', 'Lancer la restauration']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(), evt('Ouvre la restauration d’image du serveur.', 'Fiche du serveur › Sauvegarde › 🖴 Restaurer l’image.', 'bk-image-open', (e, v) => e.id === (v.srv === 'SRV-DC01' ? 's1' : 's2')),
    evt('Restaure la dernière image dans une nouvelle VM.', `Point du ${DAYS[1]} 22:00 › Restaurer sur : Une nouvelle machine virtuelle › Lancer.`, 'bk-image-restore', (e, v) => e.id === (v.srv === 'SRV-DC01' ? 's1' : 's2') && e.target === 'vm' && e.date === `${DAYS[1]} 22:00`, '« Le même serveur » écraserait le vrai : choisis une nouvelle VM.')],
  lesson: () => ['Tester une image : dans une VM.', 'Jamais sur le vrai serveur.', 'Vérifier qu’elle démarre.'],
  flemme: () => 'Image vers une VM isolée, jamais sur le vrai.',
});

// ========== 3. L'ordre de redémarrage ==========
const ordre = bmission({
  id: 'bk-z7-ordre', zone: 7, n: 3, minutes: 10,
  title: 'Qui redémarre en premier ?',
  words: ['pra'],
  variant: v6,
  ticket: () => tk({}, CAT, 'Écrire l’ordre de reprise', 'On écrit le plan de reprise (PRA). Range dans l’ordre ce qu’on remet en route après une panne totale, puis vérifie dans NinjaOne que le contrôleur de domaine a bien une image récente.', 'L’ordre de reprise.', 'Le PRA a son ordre de redémarrage.'),
  intro: () => '🧭 Après une panne totale, l’ordre compte : sans réseau, rien ne communique ; sans contrôleur de domaine (comptes, DNS), personne ne se connecte et les autres serveurs ne trouvent rien ; ensuite les données (serveur de fichiers), puis les logiciels métier, et enfin les postes. Le PRA écrit cet ordre à l’avance, pour ne pas réfléchir sous la panique.',
  schema: () => flow([['🌐', 'Réseau', ''], ['🔑', 'Contrôleur de domaine', ''], ['📁', 'Fichiers', ''], ['🧮', 'Logiciels', ''], ['🖥', 'Postes', '']], -1),
  kid: () => 'Après une panne totale, l’ordre compte. D’abord le réseau. Ensuite le contrôleur de domaine, le serveur qui vérifie les comptes. Puis les fichiers et les applications, enfin les postes. Si on commence par les applications, personne ne peut s’y connecter.',
  compare: () => [
    ['🌐', 'Réseau', 'Passerelle, switchs, Internet.'],
    ['🔑', 'Contrôleur de domaine', 'Comptes, mots de passe et souvent DNS.'],
    ['💻', 'Postes', 'En dernier.'],
  ],
  paths: () => paths('nj', ['Appareils', 'SRV-DC01', 'onglet Sauvegarde']),
  sim(v, S) { return bkSim(S, { model: bkModel(v), exs: [{ id: 'q', kind: 'order', title: '🔢 L’ordre de reprise', items: ['Le réseau (box, passerelle, switchs)', 'Le contrôleur de domaine (comptes, DNS)', 'Le serveur de fichiers (les données)', 'Les logiciels métier (compta, paie)', 'Les postes des utilisateurs'] }] }); },
  objectives: [exObj('q', 'Range l’ordre de reprise.', 'Réseau › DC › Fichiers › Logiciels › Postes'), openNj(), evt('Vérifie la sauvegarde de SRV-DC01.', 'Appareils › SRV-DC01 › onglet Sauvegarde.', 'nj-tab', (e) => e.id === 's1' && e.tab === 'backup')],
  lesson: () => ['Réseau, DC, fichiers, logiciels, postes.', 'Écrit à l’avance.', 'Pas de réflexion sous la panique.'],
  flemme: () => 'Réseau, domaine, fichiers, applications, postes.',
});

// ========== 4. Le temps de restauration ==========
const rto = bmission({
  id: 'bk-z7-rto', zone: 7, n: 4, minutes: 11,
  title: 'Combien de temps pour tout remettre ?',
  words: ['rto', 'nas'],
  variant: () => ({ ...v6(), cl: pick([50, 100]), nas: pick([200, 400]) }),
  ticket: (v) => tk(v, CAT, 'Le RTO de SRV-FIC01', `La direction veut savoir combien de temps il faudrait pour restaurer SRV-FIC01 (412 Go). Depuis le cloud, on restaure à environ ${v.cl} Go/h ; depuis le NAS du bureau, à ${v.nas} Go/h. Vérifie d’abord que le plan des serveurs a bien une copie locale, puis calcule.`, 'Calculer le temps de restauration.', 'La direction connaît le RTO réel.'),
  intro: () => '🧭 Temps de restauration ≈ taille ÷ vitesse. Depuis le cloud, on est limité par Internet : 412 Go à 100 Go/h ≈ 4 h. Depuis un NAS au bureau : 412 Go à 400 Go/h ≈ 1 h. C’est pour ça qu’on garde une copie locale (hybride) : le cloud sert si le bureau a brûlé, le NAS sert à repartir vite le reste du temps.',
  schema: () => flow([['📦', '412 Go', ''], ['☁️', 'Cloud', 'lent (Internet)'], ['🏢', 'NAS', 'rapide (réseau local)']], -1),
  kid: () => 'Le temps de remise en route dépend surtout du volume et de la vitesse. Le NAS est sur le réseau du bureau : rapide. Le cloud passe par Internet : 500 Go à 100 Mbit/s demandent environ 11 heures. On fait ce calcul avant la panne, pas pendant.',
  compare: () => [
    ['📦', 'NAS', 'Rapide, si le bureau existe encore.'],
    ['☁️', 'Cloud', 'Plus lent, mais toujours disponible.'],
    ['⏱️', 'RTO', 'Le temps d’arrêt accepté.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Serveurs - Image', 'lire la destination']),
  sim(v, S) { const c = Math.round((412 / v.cl) * 10) / 10; const n = Math.round((412 / v.nas) * 10) / 10; v.c = c; v.n = n; const fmt = (x) => [String(x), String(x).replace('.', ','), `${x} h`, `${String(x).replace('.', ',')} h`, `${x}h`, `${String(x).replace('.', ',')}h`];
    return bkSim(S, { model: bkModel(v), exs: [{ id: 'q', kind: 'ask', title: '⏱️ Le calcul (arrondi au dixième)', questions: [{ q: `Depuis le cloud : 412 ÷ ${v.cl} = ? heures`, a: fmt(c), ph: 'heures', why: `${c} h` }, { q: `Depuis le NAS : 412 ÷ ${v.nas} = ? heures`, a: fmt(n), ph: 'heures', why: `${n} h` }] }] }); },
  objectives: [openNj(), evt('Vérifie la destination du plan des serveurs.', 'Sauvegarde › Plans › Serveurs - Image.', 'bk-plan-open', (e) => e.name === 'Serveurs - Image'), exObj('q', 'Calcule les deux temps.', (v) => `${v.c} h · ${v.n} h`)],
  lesson: () => ['Temps ≈ taille ÷ vitesse.', 'Cloud lent, NAS rapide.', 'L’hybride réduit le RTO.'],
  flemme: () => 'Volume ÷ vitesse = durée.',
});

// ========== 5. Le serveur mort ==========
const mort = bmission({
  id: 'bk-z7-mort', zone: 7, n: 5, minutes: 11,
  title: 'Le disque du serveur a lâché',
  words: ['imagebk', 'pra'],
  variant: v6,
  ticket: () => tk({}, CAT, 'SRV-FIC01 ne démarre plus', 'Le disque système de SRV-FIC01 est mort cette nuit. Le prestataire a remplacé le disque (vide). Restaure la dernière image complète sur le serveur lui-même pour tout remettre comme hier soir.', 'Restaurer l’image sur le même serveur.', 'Le serveur est reconstruit.'),
  intro: () => '🧭 Cette fois, le serveur est vraiment perdu (disque neuf, vide) : on restaure l’image sur le même serveur (« bare metal ») avec la copie la plus récente. Tout revient : Windows, partages, droits, données — dans l’état de la dernière sauvegarde. Ce qui a été fait après est perdu (le RPO).',
  schema: () => flow([['💥', 'Disque mort', 'remplacé'], ['💽', 'Image', 'la plus récente'], ['🖥', 'Même serveur', 'tout revient']], -1),
  kid: () => 'Le disque système d’un serveur est mort. On le remplace, puis on restaure la dernière image réussie. Le serveur revient comme il était à cette date. Le travail fait depuis est perdu, sauf s’il est ailleurs. On vérifie les services avant de prévenir les gens.',
  compare: () => [
    ['💽', 'Disque neuf', 'Au moins aussi grand que l’ancien.'],
    ['💾', 'L’image', 'La dernière réussie.'],
    ['↩', 'Restauration', 'Sur le même serveur, cette fois.'],
  ],
  paths: () => paths('nj', ['SRV-FIC01', 'onglet Sauvegarde', '🖴 Restaurer l’image', 'le plus récent', 'Le même serveur', 'Lancer la restauration']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (m) => { const d = devOf(m, 'SRV-FIC01'); d.alerts.push('Disque système en panne'); } }) }); },
  objectives: [openNj(), evt('Restaure la dernière image sur SRV-FIC01 lui-même.', `Restaurer l’image › ${DAYS[1]} 22:00 › Le même serveur › Lancer.`, 'bk-image-restore', (e) => e.id === 's2' && e.target === 'same' && e.date === `${DAYS[1]} 22:00`, 'La plus récente : le moins de travail perdu.')],
  lesson: () => ['Serveur perdu : image sur lui-même.', 'La plus récente.', 'Après la copie : perdu (RPO).'],
  flemme: () => 'Disque neuf, dernière image, vérifier.',
});

// ========== 6. Boss ==========
const boss = bmission({
  id: 'bk-z7-boss', zone: 7, n: 6, minutes: 15, boss: true,
  title: '👑 L’incendie',
  words: ['pra', 'rto', 'imagebk'],
  variant: v6,
  ticket: () => tk({}, CAT, 'INCENDIE dans la salle serveur', 'Incendie cette nuit : les serveurs ET le NAS sont détruits. Les postes vont bien. On a loué un serveur Hyper-V en attendant. Applique le PRA : range l’ordre de reprise, puis restaure les images de SRV-DC01 puis de SRV-FIC01 (copie d’hier soir) dans de nouvelles machines virtuelles.', 'Le PRA, pour de vrai.', 'L’entreprise repart.'),
  intro: () => '🧭 Boss ! Le NAS a brûlé avec les serveurs : seule la copie CLOUD reste (c’est tout l’intérêt du « 1 » de 3-2-1). On suit le PRA : d’abord le contrôleur de domaine, puis le serveur de fichiers, dans des machines virtuelles sur le serveur loué.',
  schema: () => flow([['🔥', 'Tout a brûlé', 'NAS compris'], ['☁️', 'Cloud', 'la dernière copie'], ['🔑', 'DC d’abord', 'en VM'], ['📁', 'Puis fichiers', 'en VM']], -1),
  kid: () => 'Le bureau a brûlé, avec le serveur et le NAS. Seule la copie du cloud reste. On restaure d’abord le contrôleur de domaine, puis le serveur de fichiers. C’est la situation où l’on comprend l’intérêt d’une copie hors du bureau.',
  compare: () => [
    ['☁️', 'Le cloud', 'La seule copie encore disponible.'],
    ['🔑', 'DC d’abord', 'Le contrôleur de domaine : sans lui, pas de connexion.'],
    ['📁', 'Fichiers ensuite', 'Les droits ont besoin des comptes du domaine.'],
  ],
  paths: () => paths('nj', ['SRV-DC01 › 🖴 Restaurer l’image › hier soir › Nouvelle VM', 'SRV-FIC01 › 🖴 Restaurer l’image › hier soir › Nouvelle VM']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (m) => { ['SRV-DC01', 'SRV-FIC01'].forEach((n) => { const d = devOf(m, n); d.online = false; d.lastSeen = 'cette nuit 02:14'; }); } }), exs: [{ id: 'q', kind: 'order', title: '🔢 Le PRA', items: ['Le réseau provisoire', 'Le contrôleur de domaine', 'Le serveur de fichiers', 'Les logiciels métier', 'Vérifier les postes'] }] }); },
  objectives: [exObj('q', 'Range le PRA.', 'Réseau › DC › Fichiers › Logiciels › Postes'), openNj(),
    evt('SRV-DC01 restauré en VM (copie d’hier soir) en premier.', `SRV-DC01 › Restaurer l’image › ${DAYS[1]} 22:00 › Nouvelle VM.`, 'bk-image-restore', (e) => e.id === 's1' && e.target === 'vm' && e.date === `${DAYS[1]} 22:00`, 'Le contrôleur de domaine d’abord : sans lui, personne ne peut se connecter.'),
    evt('Puis SRV-FIC01 en VM (copie d’hier soir).', `SRV-FIC01 › Restaurer l’image › ${DAYS[1]} 22:00 › Nouvelle VM.`, 'bk-image-restore', (e) => e.id === 's2' && e.target === 'vm' && e.date === `${DAYS[1]} 22:00`, 'Le serveur de fichiers vient après le contrôleur de domaine. Si tu l’as fait en premier, refais-le maintenant.')],
  lesson: () => ['Le cloud sauve tout quand le bureau brûle.', 'Suivre le PRA : DC d’abord.', 'Restaurer en VM.'],
  flemme: () => 'Cloud, domaine d’abord, fichiers ensuite.',
});

export const BK_Z7 = [test, vm, ordre, rto, mort, boss];
