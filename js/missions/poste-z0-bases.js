// Île Poste de travail · Zone 0 · Les bases : la vie d'un PC, master et pilotes, l'agent RMM,
// domaine / Entra / les deux, lire la fiche d'un PC dans NinjaOne, et le boss « premier jour à l'établi ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { SAM, devObj, devCoach } from './support-common.js';
import { h, flow, exObj, de2, ptVariant, ptModel, ptDesk, newPC, entraModel, openNj, njCoach, openApp, winCoach, wayOk, PATH_NJ, PATH_DM, PATH_WORK, PATH_DSREG, W_TECH } from './poste-common.js';

const sim2 = (v, S, o, ex) => { const d = ptDesk({ S, v, ...o }); return ex ? h('div', {}, d.el, exercises(S, ex).el) : d.el; };
const tech = (v, o = {}) => newPC(v, { host: 'PC-TECH-01', entra: { joined: true, domain: true, user: 'technicien@entreprise.fr', deviceId: '7d1f0c2e-5b6a-4e3d-9a8b-1c2d3e4f5a6b' }, ...o });
const samTk = (subject, message, short, solved) => () => ({ from: SAM, service: 'Équipe technique', host: 'PC-TECH-01', category: 'Formation › Poste de travail', subject, message, short, solved });
// Vérifier la jonction : Paramètres (clic) ou dsregcmd /status (raccourci).
const joinLook = {
  text: (v) => (v.route === 'clic' ? 'Sur ton PC, regarde la jonction dans Paramètres › Comptes › Accès professionnel ou scolaire.' : 'Sur ton PC, regarde la jonction avec la commande dsregcmd /status (⊞ Windows + R › cmd).'),
  solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Paramètres › Comptes › Accès professionnel ou scolaire.' : '⊞ Windows + R › cmd › dsregcmd /status.'),
  hints: [(v) => (v.route === 'clic' ? 'Les Paramètres sont dans le menu Démarrer. Puis « Comptes ».' : 'Dans l’invite de commandes : dsregcmd /status'), (v) => (v.route === 'clic' ? '« Accès professionnel ou scolaire » est dans Comptes.' : 'Regarde les lignes AzureAdJoined et DomainJoined.')],
  done: (e, v) => (v.route === 'clic' ? e.type === 'set-page' && e.page === 'work' && wayOk(e.via, 'clic') : e.type === 'dsreg'),
};

// ========== 1. La vie d'un PC ==========
const vie = mission({
  id: 'poste-z0-vie', island: 'poste', zone: 0, n: 1, minutes: 9,
  title: 'La vie d’un PC',
  words: ['cyclevie', 'rmm'],
  variant: () => ptVariant(),
  ticket: samTk('Bienvenue à l’établi', 'Ici, on prépare les PC, on les suit pendant des années, puis on les remplace. Range les étapes dans l’ordre, puis va voir la fiche d’un vrai PC dans NinjaOne.', 'Ranger les étapes de la vie d’un PC, puis ouvrir une fiche dans NinjaOne.', 'Tu connais le chemin d’un PC, du carton à la benne.'),
  intro: () => '🧭 Un PC d’entreprise vit environ 4 à 5 ans : on le PRÉPARE (Windows, nom, pilotes, mises à jour), on le LIVRE, on l’ENTRETIENT à distance (NinjaOne : logiciels, correctifs, scripts), puis on le REMPLACE et on l’EFFACE.',
  schema: () => flow([['📦', 'Préparer', 'nom, pilotes'], ['🚚', 'Livrer', 'à l’utilisateur'], ['🔧', 'Entretenir', 'NinjaOne'], ['♻️', 'Remplacer', 'effacer l’ancien']], 2),
  kid: () => 'Un PC d’entreprise sert 4 à 5 ans et passe par quatre étapes : on le prépare, on le livre, on l’entretient, puis on l’efface et on le remplace. Un PC oublié en route n’a plus de mises à jour, ou part à la casse avec des données dessus.',
  compare: () => [
    ['💻', 'Le PC', 'Il appartient à l’entreprise et a une fiche dans l’inventaire.'],
    ['🔄', 'Les mises à jour', 'Installées pendant toute sa vie, pour corriger bugs et failles.'],
    ['📒', 'NinjaOne', 'L’outil qui suit tous les PC : état, logiciels, alertes.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['Un PC qui a plus de 5 ans ou dont la garantie est finie : on prévoit son remplacement.', 'On n’oublie jamais d’effacer un PC avant de le donner ou de le recycler.'],
  start: () => 'Aller à l’établi →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { pc: tech(v), model: ptModel(v), njStart: 'devices' }, [{ id: 'sort', kind: 'sort', title: '🚗 La vie du PC', cats: [{ id: 'a', label: '📦 Avant la livraison' }, { id: 'b', label: '🔧 Pendant sa vie' }, { id: 'c', label: '♻️ À la fin' }], items: [
      { t: 'Donner un nom au PC (PC-COMPTA-07)', cat: 'a', why: 'Le nom se donne à la préparation.' }, { t: 'Installer les pilotes manquants', cat: 'a', why: 'Avant de le livrer, tout le matériel doit marcher.' },
      { t: 'Installer les correctifs du mois', cat: 'b', why: 'Tous les mois, pendant toute sa vie.' }, { t: 'Dépanner un logiciel qui plante', cat: 'b', why: 'C’est l’entretien courant.' },
      { t: 'Effacer complètement le disque', cat: 'c', why: 'Avant de recycler ou de donner le PC.' }, { t: 'Retirer le PC de NinjaOne et d’Entra', cat: 'c', why: 'Sinon il traîne dans les listes.' },
      { t: 'Joindre le PC à Microsoft Entra', cat: 'a', why: 'Fait pendant la préparation.' }, { t: 'Déployer un nouveau logiciel à distance', cat: 'b', why: 'NinjaOne installe à distance pendant sa vie.' }] }]);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Voici la liste « Appareils » : tout le parc. Touche une ligne pour ouvrir la fiche d’un PC.')) return;
    if (e.type === 'ex-done' && e.id === 'sort') S.coach('Bien rangé ! Maintenant, va voir le carnet d’entretien : NinjaOne.');
    if (e.type === 'nj-device') S.coach(`Voici la fiche de ${e.name} : son système, sa mémoire, son numéro de série, ses alertes. Tout est à jour, sans aller voir le PC.`);
  },
  objectives: [exObj('sort', 'Range les 8 étapes de la vie d’un PC.', 'Nom, pilotes, Entra = avant ; correctifs, dépannage, logiciels = pendant ; effacer, retirer = à la fin.'), openNj('Sur ton PC : '), { text: 'Ouvre la fiche de n’importe quel PC.', solution: 'Appareils › une ligne de la liste.', hints: ['La liste « Appareils » est affichée.', 'Touche le nom d’un PC.'], done: (e) => e.type === 'nj-device' }],
  lesson: () => ['Préparer › livrer › entretenir › remplacer.', 'Environ 4 à 5 ans par PC.', 'NinjaOne = le carnet d’entretien de tout le parc.'],
  flemme: () => 'Préparer, livrer, entretenir, effacer.',
});

// ========== 2. Master et pilotes ==========
const master = mission({
  id: 'poste-z0-master', island: 'poste', zone: 0, n: 2, minutes: 10,
  title: 'Le moule et les pilotes',
  words: ['master', 'pilote', 'devmgmt'],
  variant: () => ptVariant(),
  ticket: samTk('Le master et les pilotes', 'Un PC neuf arrive avec Windows d’usine. Certaines choses sont pareilles sur tous les PC, d’autres sont propres à chacun. Et va voir le matériel de ton PC : quelle est sa carte graphique ?', 'Trier ce qui est commun et ce qui est propre à chaque PC, puis lire la carte graphique dans le Gestionnaire de périphériques.', 'Tu sais ce que contient un master et où voir le matériel.'),
  intro: () => '🧭 Un MASTER (ou image) : un Windows modèle recopié sur plusieurs PC. Ce qui est pareil partout va dedans. Ce qui change d’un PC à l’autre (le nom, les PILOTES du modèle, le compte de l’utilisateur) se fait après. Le matériel et ses pilotes se voient dans le GESTIONNAIRE DE PÉRIPHÉRIQUES.',
  schema: () => flow([['🧁', 'Le moule', 'Windows commun'], ['🍓', 'La déco', 'nom, pilotes, compte'], ['🖥️', 'Le PC prêt', '']], 1),
  kid: () => 'Un master est une installation de Windows déjà prête : système, logiciels communs, réglages. On la copie sur chaque PC neuf. Ensuite, chaque PC reçoit ce qui lui est propre : son nom et ses pilotes. S’il manque un pilote, un composant ne marche pas.',
  compare: () => [
    ['💿', 'Master (image)', 'Le même pour tous. On le met à jour une fois, pas PC par PC.'],
    ['🏷️', 'Nom, compte, pilotes', 'Propres à chaque PC.'],
    ['🔌', 'Pilote', 'Le logiciel qui permet à Windows d’utiliser un composant. On le voit dans devmgmt.msc.'],
  ],
  paths: () => [PATH_DM],
  notes: () => ['Un ⚠️ jaune dans le Gestionnaire de périphériques = un pilote manquant.', 'Raccourci : ⊞ + R › devmgmt.msc.'],
  start: () => 'Aller à l’établi →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { pc: tech(v), apps: ['settings', 'devmgmt'] }, [
      { id: 'sort', kind: 'sort', title: '🧁 Le moule ou la déco ?', cats: [{ id: 'm', label: '🧁 Dans le master (commun)' }, { id: 'p', label: '🍓 Propre à chaque PC' }], items: [
        { t: 'Windows 11 Professionnel', cat: 'm', why: 'Le même partout.' }, { t: 'Le nom du PC', cat: 'p', why: 'Deux PC ne peuvent pas avoir le même nom.' },
        { t: 'Microsoft 365 et Edge', cat: 'm', why: 'Les logiciels de tout le monde.' }, { t: 'Les pilotes du modèle (réseau, son)', cat: 'p', why: 'Ils dépendent du matériel de CE modèle.' },
        { t: 'Le compte de l’utilisatrice', cat: 'p', why: 'Chaque personne a son compte.' }, { t: 'Les réglages de sécurité de l’entreprise', cat: 'm', why: 'Les mêmes pour tous.' }] },
      { id: 'ask', kind: 'ask', title: '🖥️ Le matériel', questions: [{ q: 'La carte graphique de ton PC :', a: ['Intel(R) Iris(R) Xe Graphics', 'Intel Iris Xe Graphics', 'Iris Xe'], ph: 'son nom', why: 'Gestionnaire de périphériques › Cartes graphiques.' }] }]);
  },
  react(e, v, st, S) {
    if (winCoach(e, v, st, S, 'devmgmt', PATH_DM, 'Le Gestionnaire de périphériques est dans le menu du CLIC DROIT sur ⊞ Démarrer (appui long sur téléphone). Ferme ce menu et fais un clic droit sur ⊞.')) return;
    if (e.type === 'app-open' && e.id === 'devmgmt') S.coach('Chaque catégorie s’ouvre en la touchant. Ouvre « Cartes graphiques ».');
  },
  objectives: [exObj('sort', 'Range : le moule ou la déco ?', 'Windows, Microsoft 365, sécurité = master ; nom, pilotes, compte = propre au PC.'), openApp('devmgmt', 'le Gestionnaire de périphériques', PATH_DM), exObj('ask', 'Note le nom de la carte graphique.', 'Intel(R) Iris(R) Xe Graphics')],
  lesson: () => ['Master = ce qui est commun à tous les PC.', 'Nom, pilotes, compte : propres à chaque PC.', 'Gestionnaire de périphériques : clic droit sur ⊞, ou devmgmt.msc.'],
  flemme: () => 'Un master commun, puis nom et pilotes par PC. devmgmt.msc.',
});

// ========== 3. L'agent RMM ==========
const agent = mission({
  id: 'poste-z0-agent', island: 'poste', zone: 0, n: 3, minutes: 10,
  title: 'Le carnet de santé',
  words: ['agent', 'rmm'],
  variant: () => ptVariant(),
  ticket: (v) => samTk('À quoi sert l’agent ?', `Sur chaque PC, on installe l’agent NinjaOne. Trie ce qu’il sait faire, puis trouve dans NinjaOne l’adresse IP du PC ${de2(v.u.first)}.`, 'Trier ce que fait l’agent, puis lire une adresse IP dans NinjaOne.', 'Tu sais à quoi sert l’agent et où il range ses informations.')(),
  intro: () => '🧭 L’AGENT est un petit programme installé sur chaque PC. Il envoie à NinjaOne la santé du PC (disque, mémoire, logiciels, mises à jour) et il exécute ce qu’on lui demande à distance (installer, redémarrer, lancer un script). Sans agent, le PC est invisible.',
  schema: (v, st) => flow([['💻', 'Le PC', 'avec l’agent'], ['📡', 'Il envoie', 'sa santé'], ['📒', 'NinjaOne', st.ok ? 'IP trouvée' : '']], st.ok ? 2 : 1),
  kid: () => 'L’agent est un petit programme installé sur chaque PC. Il envoie son état à NinjaOne et exécute les actions demandées à distance : installer, redémarrer, lancer un script. Si l’agent est arrêté, le PC paraît hors ligne même s’il est allumé.',
  compare: () => [
    ['⚙️', 'L’agent', 'Un service Windows, NinjaRMMAgent. Il démarre avec le PC.'],
    ['📒', 'NinjaOne', 'Le site web où l’on voit tous les PC et leurs alertes.'],
    ['🖱️', 'Une action à distance', 'Le technicien clique dans NinjaOne, l’agent exécute sur le PC.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['Le service Windows de l’agent s’appelle « NinjaRMMAgent ».', 'Un PC « Hors ligne » : éteint, ou l’agent ne parle plus.'],
  start: () => 'Aller à l’établi →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { pc: tech(v), model: ptModel(v) }, [
      { id: 'sort', kind: 'sort', title: '🩺 L’agent sait faire ?', cats: [{ id: 'y', label: '✅ Oui' }, { id: 'n', label: '❌ Non' }], items: [
        { t: 'Dire combien de place il reste sur le disque', cat: 'y', why: 'Il surveille les disques.' }, { t: 'Installer un logiciel à distance', cat: 'y', why: 'Il exécute ce que NinjaOne demande.' },
        { t: 'Réparer un écran cassé', cat: 'n', why: 'Le matériel cassé, il faut y aller.' }, { t: 'Lister les correctifs manquants', cat: 'y', why: 'Onglet « Correctifs ».' },
        { t: 'Voir un PC débranché depuis une semaine', cat: 'n', why: 'Éteint : l’agent ne parle plus. Il est « Hors ligne ».' }, { t: 'Redémarrer le PC la nuit', cat: 'y', why: 'Il exécute les ordres.' }] },
      { id: 'ask', kind: 'ask', title: '📡 L’adresse IP', questions: [{ q: `L’adresse IP du PC ${de2(v.u.first)} :`, a: [v.u.ip], ph: 'ex. 192.168.1.20', why: 'Fiche du PC › Vue d’ensemble › Adresse IP.' }] }]);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)} : ${v.route === 'clic' ? 'menu « Appareils »' : 'la recherche en haut'}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) S.coach('La « Vue d’ensemble » montre l’adresse IP : c’est l’agent qui l’a envoyée.');
    if (e.type === 'ex-done' && e.id === 'ask') st.ok = true;
  },
  objectives: [exObj('sort', 'Trie ce que l’agent sait faire.', 'Disque, logiciels, correctifs, redémarrage = oui ; écran cassé, PC éteint = non.'), openNj('Sur ton PC : '), devObj(), exObj('ask', 'Note l’adresse IP du PC.', (v) => v.u.ip)],
  lesson: () => ['L’agent : un programme sur chaque PC.', 'Il envoie la santé et exécute les ordres à distance.', 'Sans agent (ou PC éteint) : rien ne remonte.'],
  flemme: () => 'L’agent sur le PC, NinjaOne pour tout voir.',
});

// ========== 4. Domaine, Entra ou les deux ==========
const joint = mission({
  id: 'poste-z0-joint', island: 'poste', zone: 0, n: 4, minutes: 10,
  title: 'Trois badges',
  words: ['domaine', 'entra', 'hybride', 'dsregcmd'],
  variant: () => ptVariant(),
  ticket: samTk('Domaine, Entra ou les deux ?', 'Un PC peut être joint au domaine (Active Directory, au bureau), à Microsoft Entra (dans le cloud), ou aux deux. Trie les exemples, puis regarde comment est joint TON PC.', 'Trier les trois jonctions, puis vérifier celle de son PC.', 'Tu sais lire la jonction d’un PC.'),
  intro: () => '🧭 JOINT AU DOMAINE : le PC est connu du serveur Active Directory du bureau. JOINT À ENTRA : il est connu de Microsoft Entra ID, l’annuaire en ligne de Microsoft 365. HYBRIDE : les deux. On le voit dans Paramètres › Comptes › Accès professionnel, ou avec dsregcmd /status.',
  schema: () => flow([['🏢', 'Domaine', 'serveur du bureau'], ['☁️', 'Entra', 'Microsoft 365'], ['🏢☁️', 'Hybride', 'les deux']], 2),
  kid: () => 'Un PC d’entreprise est relié à un annuaire de comptes. C’est celui du bureau, Active Directory (AD), ou celui de Microsoft en ligne, Entra ID. Les deux à la fois : on dit hybride. Cela décide des comptes qui peuvent s’y connecter et de qui gère ses réglages.',
  compare: () => [
    ['🏢', 'Domaine (AD)', 'Annuaire sur un serveur de l’entreprise. Réglages par GPO (règles automatiques).'],
    ['☁️', 'Entra ID', 'Annuaire en ligne. Marche aussi hors du bureau, sans VPN.'],
    ['🔗', 'Hybride', 'Le PC est connu des deux.'],
  ],
  paths: () => [PATH_DSREG],
  notes: () => ['AzureAdJoined : YES = joint à Entra. DomainJoined : YES = joint au domaine.', 'Les deux à YES : hybride.'],
  start: () => 'Aller à l’établi →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { pc: tech(v) }, [
      { id: 'sort', kind: 'sort', title: '🪪 Quel badge ?', cats: [{ id: 'd', label: '🏢 Domaine' }, { id: 'e', label: '☁️ Entra' }, { id: 'hy', label: '🏢☁️ Hybride' }], items: [
        { t: 'Un PC de télétravail qui ne vient jamais au bureau, entreprise sans serveur', cat: 'e', why: 'Pas de serveur : Entra seul.' }, { t: 'Un vieux PC d’atelier connu seulement du serveur SRV-DC01', cat: 'd', why: 'Seulement le serveur du bureau.' },
        { t: 'dsregcmd : AzureAdJoined YES, DomainJoined YES', cat: 'hy', why: 'Les deux à YES.' }, { t: 'dsregcmd : AzureAdJoined YES, DomainJoined NO', cat: 'e', why: 'Seulement Entra.' },
        { t: 'dsregcmd : AzureAdJoined NO, DomainJoined YES', cat: 'd', why: 'Seulement le domaine.' }, { t: 'Une entreprise qui garde son serveur et ajoute Microsoft 365', cat: 'hy', why: 'Souvent les deux.' }] },
      { id: 'ask', kind: 'ask', title: '🪪 Mon PC', questions: [{ q: 'Ton PC est joint : au domaine, à Entra, ou hybride ?', a: ['hybride', 'les deux', 'hybride (les deux)'], ph: 'domaine / entra / hybride', why: 'AzureAdJoined YES et DomainJoined YES : hybride.' }] }]);
  },
  react(e, v, st, S) {
    if (v.route === 'clic' && e.type === 'set-page' && e.page === 'work') S.coach('« Joint au domaine et à Entra » : ton PC est connu des deux annuaires.');
    if (e.type === 'dsreg') S.coach(`AzureAdJoined : ${e.joined ? 'YES' : 'NO'}, DomainJoined : ${e.domain ? 'YES' : 'NO'}. Les deux ? C’est hybride.`);
    if (v.route === 'clic' && e.type === 'sh-run-open') S.coach('Aujourd’hui on clique : ⊞ Démarrer › Paramètres › Comptes.');
  },
  objectives: [exObj('sort', 'Range les 6 exemples.', 'Les deux YES = hybride ; seulement Entra = Entra ; seulement le domaine = domaine.'), joinLook, exObj('ask', 'Dis comment ton PC est joint.', 'Hybride (les deux).')],
  lesson: () => ['Domaine = le serveur du bureau. Entra = l’annuaire de Microsoft 365. Hybride = les deux.', 'dsregcmd /status : AzureAdJoined et DomainJoined.', 'Ou : Paramètres › Comptes › Accès professionnel ou scolaire.'],
  flemme: () => 'dsregcmd /status.',
});

// ========== 5. Lire la fiche d'un PC ==========
const fiche = mission({
  id: 'poste-z0-fiche', island: 'poste', zone: 0, n: 5, minutes: 11,
  title: 'La fiche d’identité du PC',
  words: ['rmm', 'garantie'],
  variant: () => ptVariant(),
  ticket: (v) => ({ from: SAM, service: 'Équipe technique', host: v.u.host, category: 'Formation › Poste de travail', subject: `La fiche du PC ${de2(v.u.first)}`, message: `Le fabricant va nous appeler pour le PC ${de2(v.u.first)}. Prépare-moi son modèle, son numéro de série et sa mémoire.`, short: 'Lire modèle, numéro de série et mémoire dans NinjaOne.', solved: 'Toutes les infos sont prêtes pour le fabricant.' }),
  intro: () => '🧭 La fiche d’un appareil dans NinjaOne a plusieurs onglets : « Vue d’ensemble » (système, IP, mémoire, disque, alertes), « Détails » (fabricant, modèle, numéro de série), « Logiciels », « Correctifs »… Le NUMÉRO DE SÉRIE identifie le PC chez le fabricant (garantie).',
  schema: (v, st) => flow([['🔍', 'Trouver le PC', st.dev ? '✓' : ''], ['📋', 'Détails', ''], ['📞', 'Prêt pour le fabricant', st.ok ? '✓' : '']], st.ok ? 2 : st.dev ? 1 : 0),
  kid: () => 'Chaque PC a un modèle et un numéro de série, donné par le fabricant. On en a besoin pour la garantie, pour trouver les bons pilotes et pour commander une pièce. NinjaOne les relève tout seul : pas besoin de retourner le PC.',
  compare: () => [
    ['🔢', 'Numéro de série', 'Unique. Sur l’étiquette du PC ou dans sa fiche.'],
    ['💻', 'Modèle', 'Le nom exact. Deux modèles proches n’ont pas les mêmes pilotes.'],
    ['📒', 'La fiche NinjaOne', 'Matériel, système, adresse IP, dernier utilisateur.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['Onglet « Détails » : fabricant, modèle, numéro de série.', 'Vue d’ensemble : mémoire, processeur, disque.'],
  start: () => 'Aller à l’établi →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const m = ptModel(v);
    S.st.dv = m.devices.find((d) => d.id === v.u.id);
    return sim2(v, S, { pc: tech(v), model: m }, [{ id: 'ask', kind: 'ask', title: '📞 Pour le fabricant', questions: [
      { q: 'Le modèle :', a: (t) => S.st.dv && t.toLowerCase().replace(/\s/g, '').includes(S.st.dv.model.toLowerCase().replace(/\s/g, '')), sol: S.st.dv?.model, ph: 'ex. OptiPlex 7010', why: 'Onglet « Détails » › Modèle.' },
      { q: 'Le numéro de série :', a: (t) => S.st.dv && t.trim().toUpperCase() === S.st.dv.serial, sol: S.st.dv?.serial, ph: 'ex. D12A3456', why: 'Onglet « Détails » › Numéro de série.' },
      { q: 'La mémoire (RAM) :', a: (t) => S.st.dv && t.replace(/\s/g, '').toLowerCase().startsWith(S.st.dv.ram.replace(/\s/g, '').toLowerCase().replace('go', '')), sol: S.st.dv?.ram, ph: 'ex. 16 Go', why: 'Vue d’ensemble › Mémoire.' }] }]);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) { st.dev = true; S.coach('La mémoire est dans la Vue d’ensemble. Le modèle et le numéro de série : onglet « Détails ».'); }
    if (e.type === 'ex-done') st.ok = true;
  },
  objectives: [openNj('Sur ton PC : '), devObj(), exObj('ask', 'Note le modèle, le numéro de série et la mémoire.', (v) => `Fiche du PC › Détails (modèle, série) et Vue d’ensemble (mémoire).`)],
  lesson: () => ['Détails : fabricant, modèle, numéro de série.', 'Vue d’ensemble : système, IP, mémoire, disque.', 'Le numéro de série sert pour la garantie.'],
  flemme: () => 'NinjaOne › le PC › Détails.',
});

// ========== 6. Boss : premier jour à l'établi ==========
const boss = mission({
  id: 'poste-z0-boss', island: 'poste', zone: 0, n: 6, minutes: 15, boss: true,
  title: 'Premier jour à l’établi',
  words: ['cyclevie', 'agent', 'hybride', 'devmgmt'],
  variant: () => ptVariant(),
  ticket: (v) => ({ from: SAM, service: 'Équipe technique', host: 'PC-TECH-01', category: 'Formation › Poste de travail', subject: 'Ton premier jour', message: `Bienvenue ! Avant de préparer ton premier PC, montre-moi que tu sais te repérer : 1) le système du PC ${de2(v.u2.first)} dans NinjaOne, 2) comment ton PC est joint, 3) le nom de ta carte réseau.`, short: 'Trois infos : NinjaOne, jonction, Gestionnaire de périphériques.', solved: 'Sam est rassuré : tu sais où chercher.' }),
  intro: () => '👑 Trois outils, trois réponses. Chaque fois, par le chemin du jour.',
  schema: (v, st) => flow([['📒', 'NinjaOne', st.a ? '✓' : ''], ['🪪', 'Jonction', st.b ? '✓' : ''], ['🔌', 'Carte réseau', st.c ? '✓' : '']], st.c ? 2 : st.b ? 1 : 0),
  kid: () => 'Avant de préparer un PC, il faut savoir trouver trois choses : sa fiche dans NinjaOne, la façon dont il est relié à l’annuaire, et l’état de ses composants. Ce sont aussi les trois vérifications de base en dépannage.',
  compare: () => [
    ['📒', 'NinjaOne', 'La fiche de chaque PC.'],
    ['🔗', 'La jonction', 'dsregcmd /status : domaine, Entra, ou les deux.'],
    ['🔌', 'Le Gestionnaire de périphériques', 'devmgmt.msc : un ⚠️ signale un pilote manquant.'],
  ],
  paths: () => [PATH_NJ, PATH_DSREG, PATH_DM],
  notes: () => ['Le système : fiche du PC › Vue d’ensemble.', 'La carte réseau : Gestionnaire de périphériques › Cartes réseau.'],
  start: () => 'Aller à l’établi →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { pc: tech(v), model: ptModel(v), apps: ['settings', 'devmgmt'] }, [{ id: 'ask', kind: 'ask', title: '👑 Les trois réponses', questions: [
      { q: `Le système du PC ${de2(v.u2.first)} :`, a: ['Windows 11 Pro 24H2', 'Windows 11 Pro', 'Windows 11'], ph: 'ex. Windows 10 Pro', why: 'NinjaOne › le PC › Vue d’ensemble › Système.' },
      { q: 'Ton PC est joint : domaine, Entra ou hybride ?', a: ['hybride', 'les deux'], ph: 'domaine / entra / hybride', why: 'AzureAdJoined YES et DomainJoined YES.' },
      { q: 'Le nom de ta carte réseau :', a: (t) => /i219/i.test(t), sol: 'Intel(R) Ethernet Connection (22) I219-LM', ph: 'son nom', why: 'Gestionnaire de périphériques › Cartes réseau.' }] }]);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Cherche le PC ${de2(v.u2.first)}.`)) return;
    if (devCoach(e, v, st, S, v.u2)) return;
    if (winCoach(e, v, st, S, 'devmgmt', PATH_DM, 'Pour le Gestionnaire de périphériques : clic droit (appui long) sur ⊞ Démarrer.')) return;
    if (e.type === 'nj-device' && e.id === v.u2.id) st.a = true;
    if (joinLook.done(e, v)) st.b = true;
    if (e.type === 'app-open' && e.id === 'devmgmt') { st.c = true; S.coach('Ouvre la catégorie « Cartes réseau ».'); }
  },
  objectives: [devObj((v) => v.u2), joinLook, openApp('devmgmt', 'le Gestionnaire de périphériques', PATH_DM), exObj('ask', 'Donne les trois réponses.', 'Windows 11 Pro 24H2 ; hybride ; Intel(R) Ethernet Connection (22) I219-LM.')],
  lesson: () => ['NinjaOne : la fiche de chaque PC.', 'Paramètres › Comptes, ou dsregcmd /status : la jonction.', 'devmgmt.msc : le matériel.'],
  flemme: () => 'NinjaOne, dsregcmd, devmgmt.',
});

export const POSTE_Z0 = [vie, master, agent, joint, fiche, boss];
