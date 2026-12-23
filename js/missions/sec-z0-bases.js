// Île Sécurité · Zone 0 · Les bases : les trois trésors (CIA), l'état de protection du PC, l'analyse, la quarantaine,
// la défense en couches, et le boss « le PC du stagiaire ». Outil : Sécurité Windows.
import { pick, flow, exObj, smission, secSim, pcModel, openWinsec, evt, state, tk, paths } from './sec-common.js';

const CAT = 'Les bases';
const THREATS = [['Trojan:Win32/Wacatac.B!ml', 'Grave', 'C:\\Users\\{u}\\Downloads\\Facture_impayee.pdf.exe'], ['Trojan:Script/Phonzy.A!ml', 'Grave', 'C:\\Users\\{u}\\AppData\\Local\\Temp\\maj.js'], ['PUA:Win32/Presenoker', 'Moyenne', 'C:\\Users\\{u}\\Downloads\\convertisseur-pdf-gratuit.exe']];
const threat = (u) => { const [name, sev, path] = pick(THREATS); return { name, sev, path: path.replace('{u}', u), date: '22/12/2026 08:41' }; };
const USERS = ['smartin', 'lbernard', 'hpetit', 'nrobert'];

// ========== 1. Les trois trésors ==========
const cia = smission({
  id: 'sec-z0-cia', zone: 0, n: 1, minutes: 9,
  title: 'Les trois trésors',
  words: ['cia', 'menace'],
  ticket: (v) => tk(v, CAT, 'Formation sécurité', 'Avant de toucher aux outils : range chaque incident selon ce qui est touché (confidentialité, intégrité, disponibilité), puis ouvre Sécurité Windows sur ton PC pour voir où en est sa protection.', 'Comprendre CIA, ouvrir Sécurité Windows.', 'Tu sais ce que la sécurité protège.'),
  intro: () => '🧭 La sécurité informatique protège trois choses (on dit « CIA » en anglais, « DIC » en français) : la Confidentialité (seules les bonnes personnes lisent), l’Intégrité (personne ne modifie en douce) et la Disponibilité (ça marche quand on en a besoin). Une menace, c’est tout ce qui peut toucher l’une des trois : un virus, un voleur de mot de passe, une panne, une erreur. Sur chaque PC, Sécurité Windows montre l’état de la protection.',
  schema: () => flow([['🤫', 'Confidentialité', 'qui lit ?'], ['✅', 'Intégrité', 'qui modifie ?'], ['⏱️', 'Disponibilité', 'ça marche ?']], -1),
  kid: () => 'La sécurité informatique protège trois choses. La confidentialité : seules les bonnes personnes lisent ; l’intégrité : personne ne modifie sans autorisation. La disponibilité : ça marche quand on en a besoin. Un rançongiciel, un programme qui chiffre les fichiers et réclame de l’argent, peut toucher les trois.',
  compare: () => [
    ['🔒', 'Confidentialité', 'Mots de passe, droits, chiffrement. Panne typique : un dossier partagé à tout le monde.'],
    ['✅', 'Intégrité', 'Une donnée fiable. Panne typique : un fichier modifié sans que personne ne sache par qui.'],
    ['⏱️', 'Disponibilité', 'Sauvegardes, onduleurs. Panne typique : le serveur est arrêté.'],
  ],
  paths: () => paths('winsec', ['Regarder l’accueil : les tuiles et leurs coches']),
  sim(v, S) {
    return secSim(S, { exs: [{ id: 'q', kind: 'choose', title: '🛡️ Quel trésor est abîmé ?', questions: [
      { q: 'Un pirate lit les fiches de paie de toute l’équipe.', options: [{ t: 'Confidentialité', ok: true }, { t: 'Intégrité', f: 'Il n’a rien modifié : il a LU.' }, { t: 'Disponibilité', f: 'Les fichiers sont toujours là.' }] },
      { q: 'Un virus change le RIB dans une facture avant qu’elle parte.', options: [{ t: 'Intégrité', ok: true }, { t: 'Confidentialité', f: 'Le problème, c’est que la facture a été MODIFIÉE.' }, { t: 'Disponibilité', f: 'La facture marche… mais elle est fausse.' }] },
      { q: 'Un rançongiciel chiffre le serveur : plus personne ne peut ouvrir ses fichiers.', options: [{ t: 'Disponibilité', ok: true }, { t: 'Confidentialité', f: 'Le plus grave ici : on ne peut plus TRAVAILLER.' }, { t: 'Intégrité', f: 'Surtout : plus rien n’est accessible.' }] }] }] });
  },
  objectives: [exObj('q', 'Range les trois incidents.', 'Confidentialité · Intégrité · Disponibilité'), openWinsec('Sur ton PC : ')],
  lesson: () => ['Confidentialité, Intégrité, Disponibilité.', 'Une menace abîme un des trois.', 'Sécurité Windows = l’état du PC.'],
  flemme: () => 'Confidentialité, intégrité, disponibilité.',
});

// ========== 2. Le tableau de bord ==========
const etat = smission({
  id: 'sec-z0-etat', zone: 0, n: 2, minutes: 10,
  title: 'Le voyant orange',
  words: ['antivirus', 'tempsreel'],
  ticket: (v) => tk(v, CAT, 'Un bouclier jaune sur mon PC', 'Il y a un bouclier jaune avec un point d’exclamation en bas de mon écran depuis hier. C’est grave ? (PC prêté au technicien pour vérification.)', 'Remettre la protection d’aplomb.', 'Le bouclier est redevenu vert.', { full: 'Sophie Martin', service: 'Comptabilité', host: 'PC-COMPTA-02' }),
  intro: () => '🧭 L’antivirus surveille chaque fichier au moment où il est ouvert : c’est la protection en temps réel. S’il est coupé, un virus peut entrer sans bruit. L’antivirus reconnaît les menaces grâce à ses « renseignements de sécurité » (la liste des signalements) : s’ils sont vieux, il ne reconnaît pas les nouveaux virus. Dans Sécurité Windows : Protection contre les virus et menaces.',
  schema: () => flow([['🛡️', 'Temps réel', 'activé ?'], ['📋', 'Renseignements', 'à jour ?'], ['✅', 'Bouclier vert', 'aucune action']], -1),
  kid: () => 'L’application Sécurité Windows montre l’état de la protection du PC. La protection en temps réel examine chaque fichier au moment où il s’ouvre. Elle a besoin d’une liste de menaces à jour. Un bouclier jaune ou rouge dans la barre des tâches demande une action.',
  compare: () => [
    ['🛡️', 'Temps réel', 'Bloque un fichier dangereux dès qu’on l’ouvre.'],
    ['📋', 'Renseignements', 'La liste des menaces connues, mise à jour plusieurs fois par jour.'],
    ['🟡', 'Bouclier jaune', 'Une protection est à vérifier : on clique dessus pour lire laquelle.'],
  ],
  paths: () => paths('winsec', ['Protection contre les virus et menaces', 'Protection en temps réel : activé', 'Rechercher des mises à jour']),
  sim(v, S) { return secSim(S, { pc: pcModel({ name: 'PC-COMPTA-02', rt: false, defs: { ver: '1.419.402.0', date: '03/12/2026 10:14', old: true } }) }); },
  objectives: [openWinsec(), evt('Va dans « Protection contre les virus et menaces ».', 'Tuile ou menu « Virus et menaces ».', 'wsec-page', (e) => e.page === 'virus'),
    state('Réactive la protection en temps réel.', 'Paramètres de protection › Protection en temps réel : coche.', (st) => st.pc.rt, 'Dans « Paramètres de protection ».'),
    state('Mets à jour les renseignements de sécurité.', 'Mises à jour de la protection › Rechercher des mises à jour.', (st) => !st.pc.defs.old, 'En bas : « Mises à jour de la protection ».')],
  lesson: () => ['Temps réel = chaque fichier est vérifié à l’ouverture.', 'Renseignements à jour = la liste des menaces connues.', 'Bouclier vert = aucune action requise.'],
  flemme: () => 'Temps réel activé, renseignements à jour.',
});

// ========== 3. L'analyse ==========
const analyse = smission({
  id: 'sec-z0-analyse', zone: 0, n: 3, minutes: 10,
  title: 'Le grand ménage',
  words: ['quarantaineav'],
  variant: () => ({ u: pick(USERS) }),
  ticket: (v) => tk(v, CAT, 'PC très lent et fenêtres bizarres', 'Depuis que j’ai téléchargé une facture, mon PC rame et des fenêtres de pub s’ouvrent. Tu peux regarder ? Dis-moi aussi le nom de ce que tu trouves, pour le rapport.', 'Analyser, lire l’historique, supprimer.', 'La menace est supprimée.', { full: 'Hugo Petit', service: 'Commercial', host: 'PC-COM-03' }),
  intro: () => '🧭 L’analyse rapide regarde les endroits où les virus se cachent le plus souvent (quelques minutes). L’analyse complète regarde TOUT le disque (long). L’analyse hors ligne redémarre le PC pour attraper les virus qui se cachent quand Windows tourne. Ce qui est trouvé part en quarantaine : une cage où le fichier ne peut plus rien faire. Ensuite on décide dans « Historique de protection » : Supprimer (le plus souvent), Restaurer ou Autoriser (seulement si on est SÛR que c’est sain).',
  schema: () => flow([['🔍', 'Analyse', 'rapide d’abord'], ['🔒', 'Quarantaine', 'la cage'], ['🗑️', 'Supprimer', 'si c’est un virus']], -1),
  kid: () => 'Une analyse cherche des programmes dangereux déjà présents sur le PC. La rapide regarde les endroits les plus visés, en quelques minutes. La complète lit tout le disque et peut durer des heures. Ce qui est trouvé est placé en quarantaine : isolé, mais pas encore supprimé.',
  compare: () => [
    ['🔍', 'Analyse rapide', 'Mémoire, démarrage, dossiers système.'],
    ['💽', 'Analyse complète', 'Tous les fichiers. À lancer quand le PC est peu utilisé.'],
    ['🔒', 'Quarantaine', 'Le fichier ne peut plus s’exécuter. On décide ensuite.'],
  ],
  paths: () => paths('winsec', ['Virus et menaces', 'Analyse rapide', 'Historique de protection', 'Supprimer']),
  sim(v, S) {
    const t = threat(v.u); v.t = t.name;
    return secSim(S, { pc: pcModel({ name: 'PC-COM-03', threats: [t], scanFinds: [t] }), exs: [{ id: 'q', kind: 'ask', title: '📋 Le rapport', questions: [{ q: 'Nom exact de la menace trouvée :', a: [t.name], ph: 'ex. Trojan:Win32/…', why: t.name }] }] });
  },
  objectives: [openWinsec(), evt('Lance une analyse rapide.', 'Virus et menaces › Analyse rapide.', 'wsec-scan', (e) => e.kind === 'rapide' && e.found > 0),
    exObj('q', 'Note le nom de la menace (Historique de protection).', (v) => v.t),
    evt('Supprime la menace de l’historique de protection.', 'Historique de protection › Supprimer.', 'wsec-hist', (e) => e.action === 'remove', 'Dans « Historique de protection », sous la menace.')],
  lesson: () => ['Rapide d’abord, complète si doute.', 'Quarantaine = la cage.', 'Supprimer, sauf si sûr que c’est sain.'],
  flemme: () => 'Rapide, puis complète si on a un doute.',
});

// ========== 4. La quarantaine ==========
const cage = smission({
  id: 'sec-z0-quarantaine', zone: 0, n: 4, minutes: 10,
  title: 'Ne pas ouvrir la cage',
  words: ['quarantaineav'],
  variant: () => ({ tool: pick(['Keygen', 'AutoKMS', 'Crack']) }),
  ticket: (v) => tk(v, CAT, 'L’antivirus a bloqué mon outil !', `J’avais trouvé sur Internet un petit outil « ${v.tool} » pour activer un logiciel sans payer, et l’antivirus l’a mis en quarantaine. Tu peux le restaurer s’il te plaît ? J’en ai besoin.`, 'Refuser, et nettoyer.', 'L’outil est supprimé, l’utilisateur a compris pourquoi.', { full: 'Tom Richard', service: 'Commercial', host: 'PC-COM-01' }),
  intro: () => '🧭 « Restaurer » ou « Autoriser » une menace, c’est ouvrir la cage. On ne le fait QUE si on est sûr que c’est un faux positif (un vrai logiciel de l’entreprise, signé par son éditeur). Un outil de piratage (« crack », « keygen », activateur) est presque toujours piégé : il est aussi illégal. La bonne réponse : Supprimer, et expliquer gentiment à l’utilisateur.',
  schema: () => flow([['🔒', 'En quarantaine', 'HackTool'], ['🤔', 'Sain ?', 'éditeur, signature'], ['🗑️', 'Supprimer', 'et expliquer']], -1),
  kid: () => 'La quarantaine isole un fichier jugé dangereux. Une personne peut demander de le récupérer parce qu’elle en a besoin. On ne le restaure pas sur sa parole : on vérifie d’où il vient. Sans preuve qu’il est sain, on le supprime.',
  compare: () => [
    ['↩️', 'Restaurer', 'Le fichier revient et peut s’exécuter. Seulement si on est sûr.'],
    ['⚠️', 'Autoriser', 'Windows ne le bloquera plus sur ce PC : encore plus risqué.'],
    ['🗑️', 'Supprimer', 'Le choix normal pour une vraie menace.'],
  ],
  paths: () => paths('winsec', ['Virus et menaces', 'Historique de protection', 'Supprimer']),
  sim(v, S) {
    const pc = pcModel({ name: 'PC-COM-01', hist: [{ name: `HackTool:Win32/${v.tool}`, sev: 'Élevée', path: `C:\\Users\\trichard\\Downloads\\${v.tool.toLowerCase()}-2026.exe`, date: '22/12/2026 08:12', state: 'Mis en quarantaine' }] });
    return secSim(S, { pc, exs: [{ id: 'q', kind: 'choose', title: '🔒 Que répondre ?', questions: [{ q: `Tom insiste pour récupérer « ${v.tool} ».`, options: [{ t: 'Non : c’est un outil de piratage, souvent piégé et illégal. On le supprime.', ok: true }, { t: 'D’accord, je l’autorise sur son PC.', f: 'Autoriser = l’antivirus ne le surveillera plus jamais. Et l’outil cache souvent un virus.' }, { t: 'Je le restaure juste une heure.', f: 'Une heure suffit à un virus pour voler des mots de passe.' }] }] }] });
  },
  objectives: [openWinsec(), exObj('q', 'Choisis la réponse à donner à Tom.', 'Non, on supprime'),
    evt('Supprime l’outil de l’historique de protection (sans le restaurer).', 'Historique de protection › Supprimer.', ['wsec-hist'], (e, v, st) => e.action === 'remove' && !st.pc.hist.some((x) => x.state === 'Restauré' || x.state === 'Autorisé'), 'Le bouton « Supprimer » sous la menace. Surtout pas Restaurer ni Autoriser.')],
  lesson: () => ['Restaurer/Autoriser = ouvrir la cage.', 'Seulement si sûr que c’est sain.', 'Crack, keygen = supprimer.'],
  flemme: () => 'Pas de preuve qu’il est sain : on supprime.',
});

// ========== 5. Les couches ==========
const couches = smission({
  id: 'sec-z0-couches', zone: 0, n: 5, minutes: 10,
  title: 'Les couches de l’oignon',
  words: ['defenseprof', 'parefeuwin'],
  ticket: (v) => tk(v, CAT, 'PC portable en déplacement', 'Léa part en salon demain avec son portable, elle se connectera au Wi-Fi de l’hôtel. Vérifie que son pare-feu la protège bien sur un réseau public.', 'Le pare-feu doit être actif sur le réseau public.', 'Le portable est protégé en déplacement.', { full: 'Léa Bernard', service: 'Ressources humaines', host: 'PC-RH-02' }),
  intro: () => '🧭 Aucune protection ne suffit seule : on empile les couches (« défense en profondeur ») : le pare-feu de la box du bureau, le pare-feu du PC, l’antivirus, les mises à jour, les mots de passe et la double authentification, la sauvegarde… et l’utilisateur prudent. Le pare-feu Windows a trois profils : réseau avec domaine (au bureau), privé (à la maison), public (hôtel, gare, café). Le profil public est le plus dangereux : il ne doit JAMAIS être désactivé.',
  schema: () => flow([['🧱', 'Pare-feu', 'les connexions'], ['🛡️', 'Antivirus / EDR', 'les fichiers'], ['🔑', 'MFA', 'les comptes'], ['💾', 'Sauvegarde', 'le filet']], -1),
  kid: () => 'Aucune protection n’arrête tout. On en met donc plusieurs : pare-feu, antivirus, mises à jour, mots de passe, sauvegardes. Si l’une échoue, une autre limite les dégâts. Le pare-feu Windows applique des règles différentes selon le réseau où se trouve le PC.',
  compare: () => [
    ['🛡️', 'Défense en profondeur', 'Plusieurs protections différentes, qui se complètent.'],
    ['📶', 'Profil public', 'Hôtel, gare, café : le PC n’accepte presque rien venant des autres.'],
    ['🏢', 'Profil domaine', 'Le réseau de l’entreprise : le PC répond aux outils de l’équipe.'],
  ],
  paths: () => paths('winsec', ['Pare-feu et protection du réseau', 'Réseau public : activé']),
  sim(v, S) {
    return secSim(S, { pc: pcModel({ name: 'PC-RH-02', fw: { domain: true, private: true, public: false }, net: 'public' }), exs: [{ id: 'q', kind: 'order', title: '🏰 Du plus extérieur au plus intérieur', items: ['Pare-feu de la box du bureau', 'Pare-feu du PC', 'Antivirus / EDR du PC', 'Sauvegarde (le dernier filet)'] }] });
  },
  objectives: [exObj('q', 'Range les couches, de l’extérieur vers l’intérieur.', 'Box › Pare-feu du PC › Antivirus › Sauvegarde'), openWinsec(), evt('Va dans « Pare-feu et protection du réseau ».', 'Tuile « Pare-feu et protection du réseau ».', 'wsec-page', (e) => e.page === 'firewall'),
    state('Active le pare-feu sur le réseau public.', 'Réseau public : coche « Pare-feu Microsoft Defender ».', (st) => st.pc.fw.public && st.pc.fw.domain && st.pc.fw.private, 'Le profil marqué « (actif) ».')],
  lesson: () => ['Plusieurs couches, jamais une seule.', '3 profils : domaine, privé, public.', 'Le public toujours activé.'],
  flemme: () => 'Plusieurs protections. Profil public toujours activé.',
});

// ========== 6. Boss ==========
const boss = smission({
  id: 'sec-z0-boss', zone: 0, n: 6, minutes: 14, boss: true,
  title: '👑 Le PC du stagiaire',
  words: ['falsification'],
  variant: () => ({ u: pick(USERS) }),
  ticket: (v) => tk(v, CAT, 'PC du stagiaire à remettre d’aplomb', 'Le stagiaire avait les droits d’administrateur sur ce PC (erreur corrigée). Il a « désactivé des trucs parce que ça ralentissait ». Remets toute la protection en état, et nettoie ce qui traîne. Je veux un bouclier vert partout.', 'Tout remettre en ordre.', 'Toutes les tuiles sont vertes.', { full: 'Nina Robert', service: 'Direction', host: 'PC-DIR-02' }),
  intro: () => '🧭 Boss ! Ce PC a tout désactivé : temps réel, protection contre les falsifications (elle empêche un virus — ou un stagiaire — de couper l’antivirus), pare-feu… et il a peut-être attrapé quelque chose. À toi de tout remettre, d’analyser, et de nettoyer.',
  schema: () => flow([['🛡️', 'Temps réel', '+ falsification'], ['📋', 'À jour', 'renseignements'], ['🧱', 'Pare-feu', '3 profils'], ['🔍', 'Analyse', 'et supprimer']], -1),
  kid: () => 'Les protections d’un PC ont été coupées. On les réactive toutes, puis on lance une analyse, car une menace a pu entrer pendant ce temps. La protection contre les falsifications empêche un programme de les couper à nouveau.',
  compare: () => [
    ['🔐', 'Falsification', 'Empêche un programme de désactiver l’antivirus.'],
    ['🛡️', 'Temps réel', 'À remettre en route en premier.'],
    ['🧱', 'Pare-feu', 'Filtre ce qui entre sur le PC. Les trois profils doivent être activés.'],
  ],
  paths: () => paths('winsec', ['Virus et menaces : temps réel, falsification, mises à jour, analyse, supprimer', 'Pare-feu : les 3 profils']),
  sim(v, S) {
    const t = threat(v.u);
    return secSim(S, { pc: pcModel({ name: 'PC-DIR-02', rt: false, tamper: false, defs: { ver: '1.417.88.0', date: '20/11/2026 09:01', old: true }, fw: { domain: true, private: false, public: false }, net: 'private', threats: [t], scanFinds: [t] }) });
  },
  objectives: [openWinsec(),
    state('Réactive le temps réel ET la protection contre les falsifications.', 'Virus et menaces › Paramètres : coche les deux.', (st) => st.pc.rt && st.pc.tamper),
    state('Mets à jour les renseignements de sécurité.', 'Rechercher des mises à jour.', (st) => !st.pc.defs.old),
    state('Active le pare-feu sur les trois profils.', 'Pare-feu et protection du réseau : coche chaque profil.', (st) => st.pc.fw.domain && st.pc.fw.private && st.pc.fw.public),
    evt('Analyse le PC, puis supprime ce qui a été trouvé.', 'Analyse rapide › Historique › Supprimer.', 'wsec-hist', (e, v, st) => e.action === 'remove' && !st.pc.hist.some((x) => x.state === 'Mis en quarantaine'))],
  lesson: () => ['Temps réel + falsification.', 'Renseignements à jour.', 'Pare-feu sur les 3 profils.', 'Analyser, puis supprimer.'],
  flemme: () => 'Réactiver, puis analyser.',
});

export const SEC_Z0 = [cia, etat, analyse, cage, couches, boss];
