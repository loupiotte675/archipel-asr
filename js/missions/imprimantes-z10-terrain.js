// Île Imprimantes · « Comme au travail » : les vraies procédures, sur les vrais écrans. Noms, adresses et mots de passe inventés.
import { mission } from '../engine.js';
import { scene } from '../scenes.js';
import { sharp, usbDeux, serveurImp, brother, macNet, essai } from '../sim/copieurs.js';
import { machines } from './telephonie-common.js';
import { people, plain } from './common.js';
import { pick, rint } from '../ui.js';

const SAM = 'Sam Durand (ton chef d’équipe)', hex = (n) => Array.from({ length: n }, () => '0123456789ABCDEF'[rint(0, 15)]).join('');
const mac = () => `02:5E:10:${hex(2)}:${hex(2)}:${hex(2)}`, reseau = () => pick(['192.168.30', '192.168.40', '172.16.8']), MOD = 'Brother MFC-L8730CDW';
const T = (n, d) => mission({ island: 'imprimantes', zone: 10, n, ...d });
const maj = (p) => `${p.last} ${p.first}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const mdp = () => `${pick(['Voile', 'Phare', 'Cabane'])}-${rint(100, 999)}`;

// ========== 1. Sharp : le nom de la personne ==========
const nomSharp = T(1, {
  id: 'imprimantes-z10-sharp', minutes: 10, title: 'Le nom de la personne sur le copieur', words: ['archivagedoc'], recherche: 'sharp gestion travaux archivage de document maintien uniquement dossier personnalisé options d’impression préférences',
  variant: () => { const p = people(6); return { p: p[0], autres: p.slice(1), manque: Math.random() < 0.5 }; },
  ticket: (v) => ({ from: v.p.full, service: 'Accueil', host: 'COPIEUR SHARP ETAGE', category: 'Impression › Copieur', subject: 'Mes impressions sortent devant tout le monde', message: 'Bonjour, mes documents sortent directement du copieur et mes collègues les prennent avec les leurs. Mes voisins, eux, ont leur nom dessus et les lancent quand ils arrivent. Je peux avoir pareil ?', short: 'Garder ses impressions dans son dossier sur le copieur Sharp.', solved: 'Ses documents l’attendent dans son dossier.' }),
  intro: () => 'Le réglage se fait sur son PC, dans sa session Windows, puis on vérifie sur le copieur.',
  schema: (v, st) => scene('imprimante', { ok: !!st.ok }),
  kid: () => 'Le copieur Sharp a un disque avec des dossiers, un par personne. Dans le pilote, l’onglet « Gestion travaux » décide si le document sort tout de suite ou s’il attend dans un dossier. Ce réglage est propre à chaque session Windows : il faut le refaire pour chaque personne, et sur chaque PC où elle se connecte.',
  compare: () => [['📁', 'Maintien uniquement', 'Rien ne sort. La personne lance son document depuis le copieur.'], ['🖨️', 'Maintien après impression', 'Le document sort, et une copie reste dans le dossier.'], ['🔄', 'Mise à jour', 'Recharge la liste des dossiers. Nom toujours absent : le dossier n’existe pas encore sur le copieur.']],
  notes: () => ['Laisse « Code PIN » décoché.', 'Les dossiers sont au format NOM PRÉNOM.'], start: () => 'Aller sur son PC →', where: (v) => `Le PC de ${v.p.first} et le copieur`,
  sim(v, S) { const x = sharp({ S, m: { nom: maj(v.p), moi: v.p.login, dossiers: [...v.autres.map(maj), ...(v.manque ? [] : [maj(v.p)])].sort() } }); return machines(S, [{ id: 'pc', label: `💻 PC de ${v.p.first}`, el: x.pc }, { id: 'cop', label: '🖨️ Le copieur', el: x.cop }], 'pc').el; },
  react(e, v, st, S) {
    if (e.type === 'sh-tab' && e.tab === 'Gestion travaux') S.coach('« Archivage de document » : choisis ce qui se passe, puis où le document attend.');
    if (e.type === 'sh-maj') S.coach(e.trouve ? 'Son nom est dans la liste.' : 'Toujours absent : le dossier n’existe pas sur le copieur. Va le créer là-bas (Archivage de documents), puis reviens cliquer sur « Mise à jour ».');
    if (e.type === 'sh-cree') S.coach(e.nom === maj(v.p) ? 'Dossier créé ✓ Sur le PC, clique sur « Mise à jour » dans la fenêtre « Enregistré sur ».' : `Le dossier doit porter son nom : ${maj(v.p)}.`);
    if (e.type === 'sh-save') { st.reg = e.arch === 'Maintien uniquement' && e.dossier === maj(v.p); S.coach(st.reg ? 'Réglé ✓ Imprime une page de test, puis va voir le copieur.' : e.arch === 'Maintien après impression' ? 'Avec ce choix, le document sort quand même devant tout le monde.' : e.arch === 'Maintien uniquement' ? `Le bon mode, mais pas le bon dossier : ${maj(v.p)}.` : 'Il faut « Maintien uniquement ».'); }
    if (e.type === 'sh-test') { st.t = st.reg && !e.sort; S.coach(e.sort ? 'La page est sortie tout de suite : le réglage n’est pas en place.' : 'Rien ne sort : c’est voulu. Ouvre son dossier sur le copieur.'); }
    if (e.type === 'sh-ouvre' && st.t && e.nom === maj(v.p) && e.docs) { st.ok = true; S.coach('Le document l’attend dans son dossier ✓'); }
  },
  objectives: [{ type: 'cmd', text: (v) => `Fais attendre les impressions dans le dossier ${de(v)}.`, solution: (v) => `Préférences d’impression › Gestion travaux › Archivage de document : Maintien uniquement › Enregistré sur : Dossier personnalisé › ${maj(v.p)} › OK › Appliquer${v.manque ? ' (dossier à créer d’abord sur le copieur, puis « Mise à jour »)' : ''}`, hints: ['Préférences d’impression, onglet « Gestion travaux ».', 'Nom absent ? « Mise à jour », sinon le dossier est à créer sur le copieur.'], done: (e, v, st) => e.type === 'sh-save' && !!st.reg },
    { text: 'Imprime une page de test.', solution: 'Paramètres › Imprimer une page de test', hints: ['Ferme la fenêtre avec OK, puis « Imprimer une page de test ».'], done: (e, v, st) => e.type === 'sh-test' && !!st.t }, { text: 'Retrouve-la sur le copieur.', solution: (v) => `🖨️ Archivage de documents › ${maj(v.p)}`, hints: ['Onglet 🖨️, « Archivage de documents ».'], done: (e, v, st) => e.type === 'sh-ouvre' && !!st.ok }],
  quizzes: [{ after: 1, q: () => 'Demain, cette personne ouvre sa session sur un autre PC. Que se passe-t-il ?', options: () => [{ t: 'Ses impressions sortent directement : le réglage est à refaire là-bas', ok: true, f: 'Oui : il est rangé dans sa session, sur ce PC.' }, { t: 'Le copieur se souvient de tout', f: 'Non : c’est le pilote du PC qui décide.' }] }],
  lesson: () => ['Préférences d’impression › Gestion travaux.', 'Maintien uniquement + Dossier personnalisé.', 'À refaire par personne et par PC.'], flemme: () => 'Gestion travaux › Maintien uniquement › son dossier.',
});
function de(v) { return `${/^[AEIOUYHÉ]/i.test(v.p.first) ? 'd’' : 'de '}${v.p.first}`; }

// ========== 2. USB : deux bacs, deux imprimantes ==========
const usb = T(2, {
  id: 'imprimantes-z10-usb', minutes: 14, title: 'Une imprimante USB, deux icônes', words: ['bac', 'portlocal'], recherche: 'usb001 local port localhost partage reçus feuilles blanches bac paramètres par défaut périphériques et imprimantes',
  variant: () => ({ p: people(1)[0], pc: 'PC-ACCUEIL', a: 'Imprimante - Reçus', b: 'Imprimante - Feuilles blanches' }),
  ticket: (v) => ({ from: v.p.full, service: 'Accueil', host: v.pc, category: 'Impression › Deux bacs', subject: 'Je me trompe toujours de papier', message: 'Bonjour, mon imprimante USB a des reçus dans le bac 1 et du papier blanc dans le bac 2. Je dois changer le bac à chaque fois, et je me trompe. Un collègue a déjà créé une deuxième imprimante, mais je n’en vois qu’une !', short: 'Deux imprimantes séparées, chacune avec son bac.', solved: 'Deux icônes, chacune avec le bon papier.' }),
  intro: () => 'Les deux imprimantes existent déjà. Elles sont rangées sous une seule icône, parce qu’elles sortent par le même port USB.',
  schema: (v, st) => scene('bacs', { ok: !!st.ok }),
  kid: () => 'Dans Windows, une « imprimante » est une file avec ses réglages. On peut en avoir deux pour un seul appareil. Mais un appareil USB n’a qu’un port, USB001, et Windows regroupe ce qui sort par le même port. L’astuce : la deuxième file envoie ses pages au partage de la première. Le chemin \\\\localhost\\NOM veut dire « l’imprimante partagée NOM, sur ce PC-ci ».',
  compare: () => [['⚙️', 'Paramètres par défaut', 'Onglet Avancé. Valable pour tous les comptes. « Options d’impression » ne vaut que pour ta session.'], ['🔌', 'Local Port', 'Un port qui peut être un chemin : \\\\localhost\\RECUS.'], ['🌐', 'Et en réseau ?', 'Plus simple : un deuxième port TCP/IP, avec la même adresse et un autre nom.']],
  notes: () => ['Bac 1 = reçus, bac 2 = feuilles blanches.', 'Jamais « Sélection automatique » : l’appareil choisirait seul.'], start: () => 'Aller sur le PC →', where: (v) => `Le PC ${v.pc}, compte administrateur`,
  sim(v, S) { const x = usbDeux({ S, m: { a: v.a, b: v.b, pc: v.pc } }); S.st.x = x; return x.el; },
  react(e, v, st, S) {
    const F = st.x.F; st.bacs = F[v.a].bac === 'Bac 1' && F[v.b].bac === 'Bac 2';
    if (e.type === 'us-bac') S.coach(st.bacs ? 'Chacune a son bac ✓ Partage maintenant « Reçus » (onglet Partage).' : e.bac === 'Sélection automatique' ? 'Avec « Sélection automatique », l’appareil choisit tout seul.' : (e.file === v.a) === (e.bac === 'Bac 1') ? 'Bien. Fais pareil avec l’autre imprimante.' : 'C’est l’inverse : reçus dans le bac 1, blanc dans le bac 2.');
    if (e.type === 'us-partage') S.coach(e.file === v.b ? 'C’est « Reçus » qu’il faut partager : elle seule parle à l’USB.' : e.nom ? 'Partagée ✓ Onglet « Ports » de « Feuilles blanches » › Ajouter un port… › Local Port.' : 'Le partage est coupé.');
    if (e.type === 'us-portko') S.coach('Deux \\ au début, un seul au milieu, et le nom exact du partage.');
    if (e.type === 'us-port') { st.port = F[v.b].port.startsWith('\\\\') && F[v.a].port === 'USB001'; S.coach(st.port ? 'Le port est bon ✓ Referme et regarde : deux icônes. Imprime une page de test sur chacune.' : e.file === v.a && e.port !== 'USB001' ? '« Reçus » doit rester sur USB001 : c’est elle qui parle à l’appareil.' : '« Feuilles blanches » est encore sur le port USB.'); }
    if (e.type === 'us-test') { st.tests ||= {}; st.tests[e.file] = e.ok && e.bac; st.ok = st.port && st.tests[v.a] === 'Bac 1' && st.tests[v.b] === 'Bac 2' && st.bacs; S.coach(st.ok ? 'Un reçu, puis une feuille blanche ✓' : e.ok ? 'Page sortie. Teste aussi l’autre imprimante.' : 'Document en erreur : vérifie le nom du partage et du port.'); }
  },
  objectives: [{ type: 'cmd', text: 'Donne son bac à chaque imprimante, pour tous les comptes.', solution: 'Propriétés › Avancé › Paramètres par défaut… : Reçus = Bac 1, Feuilles blanches = Bac 2', hints: ['Onglet « Avancé », bouton « Paramètres par défaut… ».', 'Deux fois : une par imprimante.'], done: (e, v, st) => e.type === 'us-bac' && !!st.bacs },
    { type: 'cmd', text: 'Partage « Reçus ».', solution: 'Propriétés de « Imprimante - Reçus » › Partage › ☑ Partager › RECUS › Appliquer', hints: ['Onglet « Partage ».', 'Un nom court : RECUS.'], done: (e, v) => e.type === 'us-partage' && e.file === v.a && !!e.nom },
    { type: 'cmd', text: 'Branche « Feuilles blanches » sur ce partage.', solution: 'Propriétés de « Feuilles blanches » › Ports › Ajouter un port… › Local Port › Nouveau port… › \\\\localhost\\RECUS', hints: ['Onglet « Ports », puis « Local Port ».', 'localhost = ce PC-ci.'], done: (e, v, st) => e.type === 'us-port' && !!st.port },
    { text: 'Imprime une page de test sur chacune.', solution: 'Propriétés › Général › Imprimer une page de test, deux fois', hints: ['Onglet « Général ».', 'Une par imprimante.'], done: (e, v, st) => e.type === 'us-test' && !!st.ok }],
  quizzes: [{ after: 2, q: () => 'L’imprimante est éteinte. Laquelle est en panne ?', options: () => [{ t: 'Les deux : « Feuilles blanches » passe par « Reçus »', ok: true, f: 'Oui, c’est normal.' }, { t: 'Seulement « Reçus »', f: 'Non : l’autre a besoin d’elle.' }] }],
  lesson: () => ['Même port = une seule icône.', 'Bac : Avancé › Paramètres par défaut.', 'Local Port \\\\localhost\\PARTAGE.'], flemme: () => 'Bacs, partage, port local.',
});

// ----- Le serveur d'impression -----
const vSrv = () => { const b = reseau(), n = rint(20, 29); return { ip: `${b}.${n}`, base: b, mac: mac(), macW: mac(), fixe: Math.random() < 0.4, pris: [`${b}.${n + 1}`, `${b}.${n + 2}`], gpo: 'GPO Imprimantes', piege: 'GPO Antivirus' }; };
const mSrv = (v, o = {}) => ({ ip: v.ip, mac: v.mac, macW: v.macW, modele: MOD, serveur: 'SRV-PRINT01', gpo: v.gpo, piege: v.piege, pris: v.pris, fixe: v.fixe, ...o });
const TABS = (x) => [{ id: 'srv', label: '🖥️ SRV-PRINT01', el: x.el }, { id: 'pr', label: '🖨️ L’imprimante', el: x.pr }, { id: 'pc', label: '💻 PC-ACCUEIL', el: x.poste }];
function coachSrv(e, v, st, S) {
  if (e.type === 'si-res') { st.res = e.ok; S.coach(e.ok ? 'Réservation créée ✓ Éteins et rallume l’imprimante (onglet 🖨️) pour qu’elle la prenne.' : e.wifi ? 'C’est la MAC WLAN (Wi-Fi). L’imprimante est branchée en câble : prends la MAC LAN.' : e.err ? e.err : 'L’adresse ou la MAC n’est pas la bonne : l’imprimante ne la prendra jamais. Refais la réservation.'); }
  if (e.type === 'si-reboot') { st.on = e.enligne; S.coach(e.enligne ? 'Elle a pris son adresse ✓ Vérifie avec un ping depuis le serveur.' : e.fixe ? 'Elle garde une adresse fixe, réglée dans son menu : repasse-la en DHCP (Réseau › Méthode IP).' : 'Pas la bonne adresse. As-tu fait la réservation, avec la MAC LAN ?'); }
  if (e.type === 'si-ping') S.coach(e.ok ? '4 envoyés, 4 reçus ✓ Tu peux installer l’imprimante.' : 'Pas de réponse : réservation, DHCP dans l’imprimante, redémarrage.');
  if (e.type === 'si-imp') S.coach('Installée et partagée ✓ Imprime une page de test.');
  if (e.type === 'si-voirdep') S.coach(`L’ancienne imprimante est déployée par « ${v.gpo} » : c’est cette GPO qu’on reprend.`);
  if (e.type === 'si-dep') { st.dep = e.ok && e.u && e.o; S.coach(st.dep ? 'Deux lignes, bonne GPO ✓ Teste sur le PC de l’accueil : gpupdate /force, puis redémarre-le.' : !e.ok ? 'Mauvaise GPO : reprends celle qui sert déjà aux imprimantes (« Imprimantes déployées »).' : 'La consigne du ticket demande les deux cases : par utilisateur et par ordinateur.'); }
  if (e.type === 'si-pc') { st.pc = e.ok && st.dep; S.coach(st.pc ? 'L’imprimante est arrivée toute seule ✓' : 'Rien de nouveau sur le poste : le déploiement n’est pas complet.'); }
}
const oRes = { type: 'cmd', text: (v) => `Réserve l’adresse ${v.ip} pour l’imprimante.`, solution: (v) => `DHCP › Réservations › Nouvelle réservation… › ${v.ip} › ${macNet(v.mac)}`, hints: ['L’adresse MAC est sur l’étiquette (onglet 🖨️).', 'Câble = MAC LAN.'], done: (e) => e.type === 'si-res' && e.ok };
const oOn = { text: 'Fais prendre l’adresse à l’imprimante, puis vérifie avec un ping.', solution: (v) => `🖨️ Réseau › Méthode IP : Auto, éteindre et rallumer, puis « ping ${v.ip} »`, hints: ['Elle doit être en DHCP, et redémarrée.', 'Invite de commandes du serveur.'], done: (e) => e.type === 'si-ping' && e.ok };
const oImp = { type: 'cmd', text: 'Installe-la sur le serveur, avec le pilote du fabricant, et partage-la.', solution: (v) => `Gestion de l’impression › Imprimantes › Ajouter… › TCP/IP › ${v.ip}, détection décochée › Disque fourni… › BRPRC23A.INF › ${MOD} Printer › partage court › Installer`, hints: ['Méthode TCP/IP, et décoche la détection automatique du pilote.', 'Disque fourni… : le fichier qui commence par BRPRC.'], done: (e) => e.type === 'si-imp' };
const oDep = { type: 'cmd', text: 'Déploie-la avec la GPO des imprimantes, par utilisateur et par ordinateur.', solution: (v) => `Clic droit › Déployer avec la stratégie de groupe… › Parcourir… › Entreprise › ${v.gpo} › les deux cases › Ajouter › OK`, hints: ['« Imprimantes déployées » montre la GPO déjà utilisée.', 'Les deux cases, puis « Ajouter » avant OK.'], done: (e, v, st) => e.type === 'si-dep' && !!st.dep };
const oPc = { text: 'Vérifie sur le PC de l’accueil.', solution: '💻 gpupdate /force, puis Redémarrer le poste', hints: ['Onglet 💻.', 'La partie « par ordinateur » arrive au redémarrage.'], done: (e, v, st) => e.type === 'si-pc' && !!st.pc };

// ========== 3. Installer sur le serveur ==========
const installer = T(3, {
  id: 'imprimantes-z10-installer', minutes: 16, title: 'Une imprimante neuve sur le serveur', words: ['porttcp', 'pilote'], recherche: 'brother dhcp réservation mac lan wlan ping gestion de l’impression disque fourni inf partage assistant installation d’imprimante réseau',
  variant: vSrv, ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-PRINT01', category: 'Impression › Installation', subject: 'Nouvelle Brother à l’accueil', message: `La ${MOD} est livrée et branchée en câble à l’accueil. Le client veut l’adresse ${v.ip}. Réserve-la, installe l’imprimante sur SRV-PRINT01 avec le pilote du fabricant, partage-la et sors une page de test. Le pilote est déjà téléchargé et décompressé.`, short: 'Réserver l’adresse, installer et partager l’imprimante sur le serveur.', solved: 'L’imprimante est sur le serveur, partagée, et elle imprime.' }),
  intro: () => 'Toujours le même ordre : l’adresse, le ping, le pilote, l’installation. Chaque étape prouve que la précédente est bonne.',
  schema: (v, st) => scene('imprimante', { ok: !!st.ok }), kid: () => 'Une réservation DHCP donne toujours la même adresse à l’imprimante, grâce à sa MAC. Une imprimante a deux MAC : LAN pour le câble, WLAN pour le Wi-Fi. Sur le serveur, on crée une file avec cette adresse et le pilote exact du fabricant. Un pilote générique imprime, mais oublie souvent les bacs et le recto verso.',
  compare: () => [['🏷️', 'MAC LAN ou WLAN', 'Sur l’étiquette au dos. Câble = LAN.'], ['📄', 'Fichier .inf', 'Il dit à Windows quel pilote installer. « Disque fourni… » sert à le choisir.'], ['🔤', 'Nom de partage', 'Court et sans espace : BROTHER-ACCUEIL.']],
  notes: () => ['Regarde les baux avant de réserver : l’adresse est-elle libre ?', 'Le mot de passe de l’imprimante va dans la note privée du ticket, jamais ailleurs.'], start: () => 'Aller au serveur →', where: () => 'Le serveur, l’imprimante, un poste',
  sim(v, S) { return machines(S, TABS(serveurImp({ S, m: mSrv(v) })).slice(0, 2), 'srv').el; },
  react(e, v, st, S) { coachSrv(e, v, st, S); if (e.type === 'si-test') { st.ok = true; S.coach('Page sortie ✓ Il restera à la déployer sur les postes.'); } },
  objectives: [oRes, oOn, oImp, { text: 'Sors une page de test.', solution: 'Clic droit sur l’imprimante › Imprimer une page de test', hints: ['Le menu de l’imprimante, dans « Imprimantes ».'], done: (e) => e.type === 'si-test' }],
  quizzes: [{ after: 1, q: () => 'Le ping ne répond pas après la réservation. Que vérifier ?', options: () => [{ t: 'La MAC saisie, et si l’imprimante est bien en DHCP', ok: true, f: 'Oui : ce sont les deux causes habituelles.' }, { t: 'Le pilote', f: 'Non : le ping n’utilise pas de pilote.' }] }],
  lesson: () => ['Réservation avec la MAC LAN, puis redémarrer l’imprimante.', 'Ping : 4 sur 4 avant d’installer.', 'TCP/IP › Disque fourni… › modèle exact.'], flemme: () => 'Adresse, ping, pilote, partage.',
});

// ========== 4. Déployer par GPO ==========
const deployer = T(4, {
  id: 'imprimantes-z10-gpo', minutes: 11, title: 'Les deux cases de la GPO', words: ['gpoimp', 'gpo'], recherche: 'déployer avec la stratégie de groupe par utilisateur par ordinateur gpupdate imprimantes déployées 800706ba rpc',
  variant: vSrv, ticket: () => ({ from: SAM, service: 'Support informatique', host: 'SRV-PRINT01', category: 'Impression › Déploiement', subject: 'La Brother doit arriver sur tous les postes', message: 'La nouvelle Brother est installée sur SRV-PRINT01. Déploie-la avec la GPO qui sert déjà aux imprimantes. Notre règle d’équipe : on coche les deux cases, par utilisateur ET par ordinateur. Vérifie sur le PC de l’accueil.', short: 'Déployer l’imprimante par GPO, puis tester sur un poste.', solved: 'L’imprimante arrive toute seule sur les postes.' }),
  intro: () => 'Ne crée pas une nouvelle GPO : regarde d’abord laquelle sert déjà aux imprimantes, et reprends-la.',
  schema: (v, st) => scene('imprimante', { ok: !!st.pc }), kid: () => 'Une GPO peut donner l’imprimante à la personne (à l’ouverture de session) ou au PC (au redémarrage, pour toutes les sessions). Certaines équipes font les deux. Dans la fenêtre, cocher ne suffit pas : il faut « Ajouter », et voir deux lignes dans le tableau. Les postes relisent leurs GPO environ toutes les 90 minutes.',
  compare: () => [['👤', 'Par utilisateur', 'Arrive à l’ouverture de session.'], ['💻', 'Par ordinateur', 'Arrive au redémarrage du poste.'], ['📡', 'Erreur RPC 800706ba', 'Mise à jour forcée à distance bloquée par le pare-feu du poste. Sans gravité : la GPO passera à la prochaine session.']],
  notes: () => ['Ne prends pas une GPO qui sert à autre chose.'], start: () => 'Aller au serveur →', where: () => 'Le serveur, puis un poste',
  sim(v, S) { const t = TABS(serveurImp({ S, m: mSrv(v, { installee: true, enligne: true, fixe: false }) })); return machines(S, [t[0], t[2]], 'srv').el; }, react: coachSrv,
  objectives: [{ text: 'Trouve la GPO qui sert déjà aux imprimantes.', solution: 'Gestion de l’impression › Imprimantes déployées', hints: ['Dans l’arbre de gauche, tout en bas.'], done: (e) => e.type === 'si-voirdep' || e.type === 'si-dep' }, oDep, oPc],
  quizzes: [{ after: 1, q: () => 'Mise à jour forcée à distance : tous les postes répondent « 800706ba ». Que fais-tu ?', options: () => [{ t: 'Rien de grave : la GPO passera à la prochaine session', ok: true, f: 'Oui : c’est le pare-feu des postes qui bloque l’ordre à distance.' }, { t: 'Je coupe le pare-feu partout', f: 'Non : on n’affaiblit pas la sécurité pour gagner une heure.' }] }],
  lesson: () => ['Imprimantes déployées : le nom de la GPO.', 'Deux cases, Ajouter, deux lignes, OK.', 'gpupdate /force, puis redémarrer.'], flemme: () => 'Même GPO, deux cases, Ajouter.',
});

// ----- Brother : profils de scan -----
const vBr = () => { const b = reseau(), p = people(3), ini = p.map((x) => plain(x.first[0] + x.last.slice(0, 2)).toUpperCase()); return { p: p[0], ini, ip: `${b}.23`, fs: `${b}.5`, pwd: `Pwd${rint(1000, 9999)}`, pass: mdp() }; };
const vide = () => ({ type: 'FTP', nom: '', chemin: '', user: '', pass: '' }), plein = (v, nom, ch, o = {}) => ({ type: 'Réseau', nom, chemin: `${v.fs}\\${ch}`, user: 'scanner', pass: v.pass, q: 'Couleur 200 ppp', f: 'PDF multipage', ...o });
const mBr = (v, profils, o = {}) => ({ ip: v.ip, modele: MOD, pwd: v.pwd, fs: { ip: v.fs, nom: 'SRV-FS01', partages: { Scans: ['poste1', 'poste2', 'poste3', 'poste5'], Dossiers: v.ini } }, compte: 'scanner', pass: v.pass, profils, ...o });
const TBR = (x) => [{ id: 'web', label: '🌐 Page web', el: x.web }, { id: 'srv', label: '🗄️ SRV-FS01', el: x.srv }, { id: 'ecr', label: '🖨️ L’écran', el: x.ecr }];
const erreurs = { STATUS_LOGON_FAILURE: 'Compte ou mot de passe faux. Recopie le mot de passe du coffre. Pas trop d’essais : le compte pourrait se bloquer.', STATUS_BAD_NETWORK_NAME: 'Le nom du partage est faux : compare avec la liste des partages, lettre par lettre.', DOSSIER: 'Le partage existe, pas ce dossier : vérifie sur le serveur.', HOST: 'L’adresse du serveur est fausse : ipconfig sur SRV-FS01.', PATH: 'IP\\partage\\dossier : sans \\\\ au début, et sans /.' };

// ========== 5. Les profils de scan ==========
const profils = T(5, {
  id: 'imprimantes-z10-profils', minutes: 16, title: 'Un bouton de scan par personne', words: ['profilscan', 'smb'], recherche: 'brother profil réseau numérisation ftp sftp sharepoint chemin d’accès au dossier réseau scanner test ok pdf multipage',
  variant: vBr, ticket: (v) => ({ from: SAM, service: 'Support informatique', host: MOD, category: 'Impression › Scan', subject: 'Le scan vers les dossiers', message: `La nouvelle Brother (${v.ip}) doit scanner vers SRV-FS01. ${v.p.first} travaille sur poste1. Il lui faut deux boutons sur l’écran : « ${v.ini[0]} » vers Scans\\poste1, et « Dossier ${v.ini[0]} » vers Dossiers\\${v.ini[0]}. Couleur 200 ppp, un seul PDF pour toutes les pages. C’est la première connexion à la page web.`, short: 'Créer deux profils de scan réseau et les tester.', solved: 'Les deux boutons marchent.' }),
  intro: () => 'Un profil = un bouton sur l’écran de l’imprimante, qui envoie vers un dossier précis. Récupère d’abord l’adresse du serveur, le nom exact du partage et le compte.',
  schema: (v, st) => scene('scan', { ok: !!st.ok }), kid: () => 'La Brother dépose elle-même le PDF dans un dossier partagé, avec un compte du domaine réservé au scan. Il faut trois choses exactes : l’adresse du serveur, le partage et le dossier, puis le compte. Chez Brother, le chemin s’écrit sans les deux barres du début : 192.168.30.5\\Scans\\poste1.',
  compare: () => [['🔀', 'Type de profil', 'FTP au départ. À passer sur « Réseau » avant de le remplir.'], ['📚', 'PDF multipage', 'Toutes les pages dans un seul PDF.'], ['✅', 'Test OK', 'Le bouton « Test » vérifie le chemin et le compte. Toujours avant le profil suivant.']],
  notes: () => ['Première connexion : l’imprimante oblige à changer son mot de passe. Il va dans le coffre et la note privée.', 'Envoyer d’abord, Test ensuite.'], start: () => 'Commencer →', where: () => 'La page web, le serveur et l’écran',
  sim(v, S) { const x = brother({ S, m: mBr(v, Array.from({ length: 5 }, vide), { neuf: true, etiq: true }) }); S.st.P = x.P; return machines(S, TBR(x), 'web').el; },
  react(e, v, st, S) {
    if (e.type === 'bw-login') S.coach(e.ok ? 'Connecté. À la première connexion, il faut un nouveau mot de passe.' : 'Le mot de passe est sur l’étiquette : onglet 🗄️ › Compte de scan.');
    if (e.type === 'bw-pwd') S.coach('Mot de passe changé ✓ Range-le dans le coffre. Menu « Numérisation » : passe deux profils sur « Réseau ».');
    if (e.type === 'bw-types') S.coach(st.P.filter((x) => x.type === 'Réseau').length >= 2 ? 'Envoi OK ✓ Ouvre maintenant « Numérisation vers profil… », puis Profil 1.' : 'Il en faut deux sur « Réseau ».');
    if (e.type === 'bw-save') S.coach('Enregistré. Clique sur « Test ».');
    if (e.type === 'bw-test') { const c = e.p.chemin.split('\\').slice(1).join('\\').toLowerCase(), k = c === 'scans\\poste1' ? 'a' : c === `dossiers\\${v.ini[0].toLowerCase()}` ? 'b' : null, reg = e.p.q === 'Couleur 200 ppp' && e.p.f === 'PDF multipage'; if (e.ok && k && reg) (st.bons ||= {})[k] = e.p.nom; S.coach(!e.ok ? erreurs[e.code] || 'Relis le réglage.' : !k ? 'Le test passe, mais ce n’est pas un dossier demandé dans le ticket.' : !reg ? 'Le test passe, mais regarde la qualité (Couleur 200 ppp) et le type (PDF multipage).' : st.bons.a && st.bons.b ? 'Les deux profils sont bons ✓ Fais un vrai scan depuis l’écran.' : 'Test OK ✓ Passe au profil suivant.'); }
    if (e.type === 'bw-scan') { st.ok = e.ok && !!st.bons?.a && !!st.bons?.b; S.coach(st.ok ? 'Le PDF est arrivé dans le bon dossier ✓' : 'Termine d’abord les deux profils.'); }
  },
  objectives: [{ text: 'Connecte-toi et change le mot de passe de l’imprimante.', solution: (v) => `Page web › ${v.pwd} (étiquette, onglet 🗄️ › Compte de scan), puis un mot de passe solide`, hints: ['Le mot de passe d’usine est la ligne « Pwd » de l’étiquette.', '8 caractères, majuscule, minuscule, chiffre.'], done: (e) => e.type === 'bw-pwd' },
    { type: 'cmd', text: 'Crée les deux profils, avec « Test OK » sur chacun.', solution: (v) => `Numérisation › types : Réseau × 2 › Envoyer ; Profil 1 : ${v.ini[0]}, ${v.fs}\\Scans\\poste1 ; Profil 2 : Dossier ${v.ini[0]}, ${v.fs}\\Dossiers\\${v.ini[0]} ; Couleur 200 ppp, PDF multipage, scanner, ${v.pass}`, hints: ['Type « Réseau » d’abord, puis le profil. L’adresse et le compte sont sur SRV-FS01.', 'IP\\partage\\dossier, sans \\\\ au début.'], done: (e, v, st) => e.type === 'bw-test' && !!st.bons?.a && !!st.bons?.b },
    { text: 'Fais un vrai scan depuis l’écran.', solution: '🖨️ Numériser › vers FTP/SFTP/Réseau/SharePoint › un profil', hints: ['Pas « vers PC » : il faudrait un logiciel sur le poste.'], done: (e, v, st) => e.type === 'bw-scan' && !!st.ok }],
  quizzes: [{ after: 1, q: () => 'Pourquoi un compte « scanner » qui n’expire jamais ?', options: () => [{ t: 'Sinon tous les scans s’arrêtent le jour où son mot de passe expire', ok: true, f: 'Oui. En échange, on lui donne le moins de droits possible.' }, { t: 'Pour que tout le monde l’utilise', f: 'Non : il est réservé à l’imprimante.' }] }],
  lesson: () => ['Type Réseau, puis nom, chemin, qualité, compte.', 'IP\\partage\\dossier, sans \\\\ au début.', 'Test OK, puis un vrai scan.'], flemme: () => 'Réseau, chemin sans \\\\, compte, Test OK.',
});

// ========== 6. Le test du profil échoue ==========
const CAUSES = ['partage', 'mdp', 'type', 'dossier'];
const panneScan = T(6, {
  id: 'imprimantes-z10-erreur', minutes: 9, title: 'Test du profil : erreur', words: ['profilscan'], recherche: 'status_bad_network_name status_logon_failure brother test profil scan échec',
  variant: () => { const v = vBr(), f = new URLSearchParams(location.search).get('cause'); return { ...v, cause: CAUSES.includes(f) ? f : pick(CAUSES) }; },
  ticket: (v) => ({ from: v.p.full, service: 'Accueil', host: MOD, category: 'Impression › Scan', subject: 'Mon bouton de scan ne marche plus', message: `Bonjour, quand j’appuie sur mon bouton « ${v.ini[0]} », l’imprimante dit « Échec de l’envoi ». Celui de ma collègue marche très bien.`, short: 'Réparer un seul profil de scan.', solved: 'Le bouton marche de nouveau.' }),
  intro: () => 'Le bouton de la collègue marche : le serveur, le réseau et l’imprimante vont bien. Compare les deux profils.',
  schema: (v, st) => scene('scan', { ok: !!st.ok }), kid: () => 'Le bouton « Test » donne un code précis. STATUS_BAD_NETWORK_NAME : le nom du partage est faux. STATUS_LOGON_FAILURE : le compte ou le mot de passe est refusé. Un profil resté en « FTP » n’essaie même pas le dossier réseau. Comparer avec un profil qui marche est le chemin le plus court.',
  compare: () => [['🔤', 'STATUS_BAD_NETWORK_NAME', 'Partage mal écrit, / au lieu de \\, ou espace en trop.'], ['🔑', 'STATUS_LOGON_FAILURE', 'Compte ou mot de passe. Trop d’essais bloquent le compte.'], ['👀', 'Profil invisible', 'Fais défiler l’écran : il n’en montre que trois à la fois.']],
  notes: () => ['Le mot de passe de la page web est dans le coffre (onglet 🗄️).'], start: () => 'Commencer →', where: () => 'La page web, le serveur et l’écran',
  sim(v, S) { const c = v.cause, a = plein(v, v.ini[0], 'Scans\\poste1'); if (c === 'partage') a.chemin = `${v.fs}\\Scan\\poste1`; if (c === 'mdp') a.pass = 'ancien-mdp'; if (c === 'type') a.type = 'FTP'; if (c === 'dossier') a.chemin = `${v.fs}\\Scans\\poste4`; const x = brother({ S, m: mBr(v, [a, plein(v, v.ini[1], 'Scans\\poste2'), plein(v, v.ini[2], 'Scans\\poste3'), vide()]) }); S.st.P = x.P; return machines(S, TBR(x), 'web').el; },
  react(e, v, st, S) {
    if (e.type === 'bw-login' && !e.ok) S.coach('Le mot de passe est dans le coffre : onglet 🗄️ › Compte de scan.');
    if (e.type === 'bw-page' && e.page === 'profil' && e.i === 0) { st.vu = true; S.coach(v.cause === 'type' ? 'Tiens, ce profil n’est pas en « Réseau »…' : 'Clique sur « Test » pour lire l’erreur exacte.'); }
    if (e.type === 'bw-test' && e.i === 0) { if (e.ok) { st.rep = /scans\\poste1$/i.test(e.p.chemin); S.coach(st.rep ? 'Test OK ✓ Vérifie sur l’écran de l’imprimante.' : 'Ça marche, mais son poste est poste1 : ses scans iraient chez quelqu’un d’autre.'); } else S.coach(e.code === 'DOSSIER' ? 'Ce dossier n’existe pas. Son PC est poste1.' : erreurs[e.code] || 'Relis le réglage.'); }
    if (e.type === 'bw-types') S.coach('Envoi OK. Retourne tester le profil.');
    if (e.type === 'bw-scan' && e.nom === v.ini[0]) { st.ok = e.ok && !!st.rep; S.coach(st.ok ? 'Son bouton marche ✓' : 'Toujours en échec.'); }
  },
  objectives: [{ text: 'Ouvre son profil dans la page web.', solution: (v) => `Page web (${v.pwd}) › Numérisation › Numérisation vers profil… › Profil 1`, hints: ['Son bouton est le premier de la liste.'], done: (e, v, st) => e.type === 'bw-page' && !!st.vu },
    { type: 'cmd', text: 'Corrige-le jusqu’à « Test OK ».', solution: (v) => ({ partage: `Chemin : ${v.fs}\\Scans\\poste1 (« Scan » n’existe pas)`, mdp: `Mot de passe du compte scanner : ${v.pass}, dans les deux champs`, type: 'Numérisation vers FTP/SFTP/réseau/SharePoint › Profil 1 : Réseau › Envoyer', dossier: `Chemin : ${v.fs}\\Scans\\poste1` }[v.cause]) + ' › Envoyer › Test', hints: ['Compare avec le Profil 2, qui marche.', 'Le code d’erreur dit où regarder : partage, compte ou dossier.'], done: (e, v, st) => e.type === 'bw-test' && !!st.rep },
    { text: 'Essaie le bouton sur l’écran.', solution: (v) => `🖨️ Numériser › vers FTP/SFTP/Réseau/SharePoint › ${v.ini[0]}`, hints: ['Onglet 🖨️.'], done: (e, v, st) => e.type === 'bw-scan' && !!st.ok }],
  quizzes: [{ after: 1, q: () => 'STATUS_LOGON_FAILURE, et tu n’es pas sûr du mot de passe. Tu…', options: () => [{ t: 'Le copies depuis le coffre, un seul essai propre', ok: true, f: 'Oui : à force d’essais, le compte se bloque, et tous les scans s’arrêtent.' }, { t: 'En essaies dix au hasard', f: 'Non : le compte serait bloqué pour toute l’entreprise.' }] }],
  lesson: () => ['Un seul bouton en panne : comparer avec un bouton qui marche.', 'BAD_NETWORK_NAME : partage. LOGON_FAILURE : compte.'], flemme: () => 'Test, lire le code, comparer.',
});

// ========== 7. 👑 De la boîte au premier scan ==========
const boss = T(7, {
  id: 'imprimantes-z10-boss', boss: true, minutes: 25, title: 'De la boîte au premier scan', words: ['gpoimp', 'profilscan'], recherche: 'installation complète imprimante réseau brother dhcp gpo scan',
  variant: () => { const b = vBr(), s = vSrv(), n = rint(20, 29), base = b.ip.split('.').slice(0, 3).join('.'); return { ...b, ...s, base, ip: `${base}.${n}`, pris: [`${base}.${n + 1}`, `${base}.${n + 2}`] }; },
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'SRV-PRINT01', category: 'Impression › Installation complète', subject: 'Nouvelle imprimante, du début à la fin', message: `Une ${MOD} neuve remplace celle de l’accueil, en câble. Adresse voulue : ${v.ip}. Installe-la sur le serveur, déploie-la avec la GPO des imprimantes (les deux cases), puis crée le bouton de scan « ${v.ini[0]} » vers Scans\\poste1, sur SRV-FS01. Couleur 200 ppp, PDF multipage.`, short: 'Réserver, installer, déployer, configurer un scan.', solved: 'L’imprimante est sur les postes, et le scan arrive.' }),
  intro: () => 'Tout ce que tu viens d’apprendre, dans l’ordre. Prends ton temps : une étape prouvée vaut mieux que cinq étapes à refaire.',
  schema: (v, st) => scene('imprimante', { ok: !!st.ok }), kid: () => 'Une installation propre suit toujours la même chaîne : adresse, ping, pilote, partage, GPO, poste, scan. Si une étape échoue, la cause est dans celle d’avant. Avant de fermer le ticket : une vraie page depuis un poste, un vrai scan, et les anciennes imprimantes retirées, avec l’accord du client.',
  compare: () => [['📝', 'Dans le ticket', 'Modèle, numéro de série, IP, MAC, nom du partage, GPO.'], ['🔒', 'En note privée et au coffre', 'Le mot de passe de l’imprimante et celui du compte de scan.'], ['🧹', 'L’ancienne imprimante', 'À retirer du serveur et de la GPO, avec l’accord du client.']],
  notes: () => ['La page web n’est utile qu’une fois l’imprimante en ligne.'], start: () => 'Aller au serveur →', where: () => 'Serveurs, imprimante et poste',
  sim(v, S) { const a = serveurImp({ S, m: mSrv(v) }), b = brother({ S, m: mBr(v, Array.from({ length: 4 }, vide), { neuf: true, etiq: true }) }), t = TABS(a); S.st.P = b.P; return machines(S, [...t, { id: 'web', label: '🌐 Page web', el: b.web }, { id: 'fs', label: '🗄️ SRV-FS01', el: b.srv }], 'srv').el; },
  react(e, v, st, S) { coachSrv(e, v, st, S); if (e.type === 'bw-login') S.coach(e.ok ? 'Change le mot de passe d’usine.' : 'Étiquette : onglet 🗄️ › Compte de scan.'); if (e.type === 'bw-save') S.coach('Enregistré. Clique sur « Test ».'); if (e.type === 'bw-test') { st.ok = e.ok && st.pc && /scans\\poste1$/i.test(e.p.chemin) && e.p.q === 'Couleur 200 ppp' && e.p.f === 'PDF multipage'; S.coach(!e.ok ? erreurs[e.code] || 'Relis le réglage.' : !st.pc ? 'Le scan marche ✓ Termine d’abord le déploiement, puis refais ce test.' : st.ok ? 'Test OK ✓ Installation terminée !' : 'Le test passe. Vérifie le dossier, la qualité et le type de fichier.'); } },
  objectives: [oRes, oOn, oImp, oDep, oPc, { type: 'cmd', text: 'Crée le bouton de scan, avec « Test OK ».', solution: (v) => `Page web (${v.pwd}, à changer) › Profil 1 : Réseau › Envoyer › ${v.ini[0]}, ${v.fs}\\Scans\\poste1, Couleur 200 ppp, PDF multipage, scanner, ${v.pass} › Envoyer › Test`, hints: ['Type « Réseau », puis le profil.', 'Adresse, partage et compte : onglet 🗄️.'], done: (e, v, st) => e.type === 'bw-test' && !!st.ok }],
  quizzes: [{ after: 4, q: () => 'Où notes-tu le mot de passe du compte de scan ?', options: () => [{ t: 'Au coffre de l’équipe et en note privée', ok: true, f: 'Oui : jamais dans la partie que voit le client.' }, { t: 'Dans la description du ticket', f: 'Non : elle part par e-mail.' }] }],
  lesson: () => ['Adresse, ping, pilote, partage, GPO, poste, scan.', 'Une étape prouvée avant la suivante.', 'Mots de passe : coffre et note privée.'], flemme: () => 'Adresse, ping, pilote, GPO, scan : dans l’ordre.',
});
export const IMP_Z10 = [nomSharp, usb, installer, deployer, profils, panneScan, boss];
export { essai };
